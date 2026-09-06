/* Checklist commune : écritures par item, écoute limitée à la fenêtre ouverte. */
const LanPreparation = (() => {
    const defaults = {
        personal: { updates: 'Mises à jour terminées', accounts: 'Comptes et connexions vérifiés', equipment: 'PC, casque, souris et câbles prêts', arrival: 'Arrivée confirmée' },
        collective: { network: 'Réseau et connexion testés', outlets: 'Prises et multiprises prévues', seats: 'Une place pour chacun', food: 'Repas et boissons organisés' }
    };
    const currentId = settings => String(settings.lanId || settings.voteRoundId || 'legacy-current');
    function definitions(settings, votes, templates) {
        const personal = { ...defaults.personal }, collective = { ...defaults.collective };
        calculateScores(votes || {}, settings).slice(0, settings.topGamesCount || 10).forEach(game => { personal['game-' + tcgHash(game.name).toString(36)] = 'Installer / vérifier ' + game.name; });
        for (const type of ['personal','collective']) for (const [id, row] of Object.entries(templates?.[type] || {})) (type === 'personal' ? personal : collective)[id] = row.label;
        return { personal, collective };
    }
    function attach({ button, session, db, getContext, toast }) {
        if (!button) return;
        let dialog = null, active = null;
        const close = () => { active?.stop(); active = null; dialog?.remove(); dialog = null; button.focus(); };
        session.defer(close);
        session.on(button, 'click', () => {
            if (dialog) return;
            const initial = getContext(); if (!initial.user) return;
            const uid = initial.user.uid;
            active = LanRuntime.createSessionScope(); active.start();
            const node = (tag, text, className) => { const e = document.createElement(tag); if (text !== undefined) e.textContent = text; if (className) e.className = className; return e; };
            dialog = node('dialog', undefined, 'lan-preparation'); dialog.setAttribute('aria-labelledby','lan-preparation-title');
            const header = node('header'), title = node('h2','Avant de jouer'); title.id='lan-preparation-title';
            const exit = node('button','Fermer'); exit.type='button'; exit.addEventListener('click',close); header.append(title,exit);
            const intro = node('p'), status = node('p'); status.setAttribute('role','status');
            const progress=node('progress'); progress.className='lan-preparation-progress'; progress.setAttribute('aria-label','Préparation de la LAN');
            const tabs = node('div',undefined,'lan-preparation-tabs');
            const panels = {}, maps = {personal:new Map(),collective:new Map()};
            for (const type of ['personal','collective']) {
                const panel = node('section'), heading = node('h3',type==='personal'?'Ma préparation':'Pour toute la table');
                const list = node('div',undefined,'lan-checklist'); panel.append(heading,list); panels[type]=list; tabs.appendChild(panel);
            }
            const form = node('form',undefined,'lan-preparation-add'), input = node('input'); input.placeholder='Une chose à ne pas oublier…'; input.maxLength=160; input.required=true; input.setAttribute('aria-label','Nouvel élément');
            const target = node('select'); target.setAttribute('aria-label','Liste');
            for (const [value,label] of [['personal','Ma liste'],['collective','Toute la table']]) { const option=node('option',label); option.value=value; target.appendChild(option); }
            target.hidden=!initial.isAdmin;
            const template = node('input'); template.type='checkbox'; template.id='lan-check-template';
            const templateLabel=node('label',' Réutiliser aux prochaines LAN'); templateLabel.prepend(template); templateLabel.hidden=!initial.isAdmin;
            const add = node('button','Ajouter'); add.type='submit'; form.append(input,target,templateLabel,add);
            const overview=node('details',undefined,'lan-preparation-overview'), overviewTitle=node('summary','Préparatifs des joueurs'), overviewRows=node('div'); overview.append(overviewTitle,overviewRows);
            const launch=node('button','Démarrer la LAN'), foot=node('p','Les cases servent à s’organiser. L’admin peut lancer la soirée même si tout n’est pas coché.'); launch.type='button';
            dialog.append(header,intro,status,progress,tabs,form,overview,launch,foot); document.body.appendChild(dialog); dialog.showModal();
            dialog.addEventListener('cancel',event=>{event.preventDefault();close();});
            let settings=initial.settings, votes=initial.votes, data={}, templates={}, lanId='', offRound=()=>{}, loaded=false;
            const context = () => ({ ...getContext(), settings, votes });
            const path = (type,id) => 'lan/checklists/'+lanId+'/'+type+'/'+(type==='personal'?uid+'/':'')+id;
            const save = (type,id,patch) => {
                const round=lanId, ctx=context();
                return db.ref(path(type,id)).update({...patch,updatedBy:uid,updatedAt:firebase.database.ServerValue.TIMESTAMP})
                    .catch(error=>{ if(active?.active && round===lanId) {render();status.textContent='Enregistrement refusé : '+error.message;} throw error; });
            };
            function render() {
                if(!dialog)return;
                const ctx=context(), locked=settings.lanClosing || settings.lanFinished;
                const defs=definitions(settings,ctx.votes,templates);
                intro.textContent=(settings.lanName||'LAN Demain')+' · '+({preparation:'En préparation',votes:'Votes ouverts',ready:'Prête à démarrer',active:'En cours',recap:'Terminée',archived:'Archivée'})[lanPhase(settings,ctx.votes)];
                launch.hidden=!ctx.isAdmin || lanPhase(settings,ctx.votes)!=='ready'; launch.disabled=!!locked;
                form.hidden=!!locked; target.hidden=!ctx.isAdmin;templateLabel.hidden=!ctx.isAdmin;
                let total=0,done=0;
                for(const type of ['personal','collective']) {
                    const saved=type==='personal'?(data.personal?.[uid]||{}):(data.collective||{});
                    const rows={...Object.fromEntries(Object.entries(defs[type]).map(([id,label])=>[id,{label}])),...saved};
                    for(const[id,row]of Object.entries(rows)) {
                        total++;if(row.done)done++;
                        let item=maps[type].get(id);
                        if(!item) {
                            const line=node('div',undefined,'lan-check-row'), label=node('label'), check=node('input'), text=node('span');check.type='checkbox';
                            label.append(check,text);line.appendChild(label);
                            const owner=node('select'); owner.setAttribute('aria-label','Responsable de '+row.label);
                            const ownerButton=node('button','Choisir un responsable'); ownerButton.type='button'; ownerButton.className='lan-check-owner'; owner.hidden=true;
                            ownerButton.addEventListener('click',()=>{owner.hidden=!owner.hidden;if(!owner.hidden)owner.focus();});
                            if(type==='collective') {
                                const empty=node('option','Personne pour le moment');empty.value='';owner.appendChild(empty);
                                for(const[playerId,profile]of Object.entries(ctx.profiles||{})) {const opt=node('option',profile.name||'Joueur');opt.value=playerId;owner.appendChild(opt);}
                                if(!owner.querySelector('option[value="'+CSS.escape(uid)+'"]')) {const opt=node('option','Moi');opt.value=uid;owner.appendChild(opt);}
                                line.append(ownerButton,owner);
                            }
                            check.addEventListener('change',()=>save(type,id,{label:item.label,done:check.checked}).catch(()=>{}));
                            owner.addEventListener('change',()=>save(type,id,{label:item.label,assigneeUid:owner.value||null}).then(()=>{owner.hidden=true;ownerButton.focus();}).catch(()=>{}));
                            const rename=node('button','Modifier');rename.type='button';rename.className='lan-check-rename';rename.setAttribute('aria-label','Modifier le libellé : '+row.label);
                            rename.hidden=type==='collective'&&!ctx.isAdmin;
                            rename.addEventListener('click',()=>{
                                if(line.querySelector('.lan-check-edit'))return;
                                const edit=node('form',undefined,'lan-check-edit'), field=node('input'), commit=node('button','Enregistrer');
                                field.value=item.label;field.maxLength=160;field.required=true;field.setAttribute('aria-label','Libellé de l’élément');commit.type='submit';
                                const cancel=node('button','Annuler');cancel.type='button';cancel.addEventListener('click',()=>{edit.remove();rename.focus();});edit.append(field,commit,cancel);line.appendChild(edit);field.focus();
                                edit.addEventListener('submit',async event=>{event.preventDefault();if(!field.value.trim())return;try{await save(type,id,{label:field.value.trim()});edit.remove();rename.focus();}catch{}});
                            });line.appendChild(rename);
                            item={line,check,text,owner,ownerButton,rename,label:row.label};maps[type].set(id,item);panels[type].appendChild(line);
                        }
                        item.label=row.label||defs[type][id]||'À préparer';item.text.textContent=item.label;item.check.checked=row.done===true;
                        item.rename.hidden=!!locked || (type==='collective'&&!ctx.isAdmin);
                        item.check.disabled=!loaded || !!locked || (type==='collective'&&!ctx.isAdmin&&row.assigneeUid!==uid);
                        item.owner.value=row.assigneeUid||'';item.owner.disabled=!!locked || (!ctx.isAdmin&&row.assigneeUid&&row.assigneeUid!==uid);
                        item.ownerButton.textContent='Responsable : '+(item.owner.selectedOptions[0]?.textContent||'à choisir'); item.ownerButton.disabled=item.owner.disabled;
                        for(const option of item.owner.options)option.disabled=!ctx.isAdmin&&option.value!==uid&&option.value!=='';
                    }
                    for(const[id,item]of maps[type])if(!rows[id]){item.line.remove();maps[type].delete(id);}
                }
                overview.hidden=!ctx.isAdmin;
                if(ctx.isAdmin) {
                    const existing=new Map([...overviewRows.children].map(row=>[row.dataset.uid,row]));
                    for(const [playerId,profile]of Object.entries(ctx.profiles||{})) {
                        const mine=data.personal?.[playerId]||{}, labels={...defs.personal,...Object.fromEntries(Object.entries(mine).map(([id,row])=>[id,row.label]))};
                        const missing=Object.entries(labels).filter(([id])=>!mine[id]?.done).map(([,label])=>label);
                        let row=existing.get(playerId);if(!row){row=node('p');row.dataset.uid=playerId;overviewRows.appendChild(row);}existing.delete(playerId);
                        const text=(profile.name||'Joueur')+' · '+(Object.keys(labels).length-missing.length)+' / '+Object.keys(labels).length+' prêts'+(missing.length?' · À faire : '+missing.join(', '):'');
                        if(row.textContent!==text)row.textContent=text;
                    }
                    existing.forEach(row=>row.remove());
                }
                progress.max=total || 1; progress.value=done; progress.hidden=!loaded;
                status.textContent=loaded?done+' / '+total+' éléments prêts'+(locked?' · Consultation seule':''):'Chargement…';
            }
            form.addEventListener('submit',async event=>{
                event.preventDefault();const label=input.value.trim();if(!label)return;
                const type=context().isAdmin?target.value:'personal',id='custom-'+crypto.randomUUID(), round=lanId;
                add.disabled=true;
                try {
                    if(template.checked&&context().isAdmin)await db.ref('lan/checklistTemplates/'+type+'/'+id).set({label});
                    else await save(type,id,{label,done:false});
                    if(active?.active&&round===lanId)input.value='';
                } catch(error) {if(active?.active)status.textContent=error.message;}
                finally {add.disabled=false;}
            });
            launch.addEventListener('click',async()=>{launch.disabled=true;try {await LanRuntime.sendCommand(context().user,settings,'set-phase',{phase:'active'});toast('La LAN est lancée.','success');}catch(error){status.textContent=error.message;}finally{launch.disabled=false;}});
            active.listen(db.ref('lan/settings'),snap=>{
                settings=snap.val()||{};const next=currentId(settings);
                if(next!==lanId){offRound();lanId=next;data={};loaded=false;for(const type of ['personal','collective']){maps[type].clear();panels[type].replaceChildren();}
                    offRound=active.listen(db.ref('lan/checklists/'+lanId),snapshot=>{data=snapshot.val()||{};loaded=true;render();},error=>{status.textContent='Checklist indisponible : '+error.message;});
                }
                render();
            });
            active.listen(db.ref('lan/votes'),snap=>{votes=snap.val()||{};render();});
            active.listen(db.ref('lan/checklistTemplates'),snap=>{templates=snap.val()||{};render();});
        });
    }
    return {attach,definitions};
})();
