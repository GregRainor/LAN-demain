/* Shared membership entry point. Reads only the signed-in user's role before admission. */
const LanAccess=(()=>{
    const roles=['member','mixologist','gamemaster','admin'];let gate=null,privacyWorking=false;
    const node=(tag,text)=>{const el=document.createElement(tag);if(text)el.textContent=text;return el;};
    async function request(user,command){
        if(!user)throw new Error('Connexion requise.');
        const response=await fetch('/api/access',{method:'POST',headers:{'content-type':'application/json','accept-language':LanLocale.language,authorization:'Bearer '+await user.getIdToken()},body:JSON.stringify(command),signal:AbortSignal.timeout(15000)});
        const data=await response.json();if(!response.ok)throw new Error(data.error||'Accès indisponible.');return data;
    }
    function reset(){if(gate){gate.finish(false);gate=null;}}
    function modal(title){const root=node('dialog');root.className='lan-account-dialog';const heading=node('h2',title);root.appendChild(heading);document.body.appendChild(root);root.setAttribute('aria-label',title);return root;}
    async function ensure(user,db){
        const snapshot=await db.ref('lan/access/members/'+user.uid).once('value');
        if(roles.includes(snapshot.val()))return true;
        return new Promise(resolve=>{
            const root=modal('Rejoindre cette LAN');root.appendChild(node('p','Demande une invitation à un organisateur. Ton compte Google seul ne donne pas accès aux souvenirs du groupe.'));
            const label=node('label','Code d’invitation');const input=node('input');input.autocomplete='off';input.maxLength=43;label.appendChild(input);root.appendChild(label);
            const form=node('form');form.appendChild(label);const submit=node('button','Rejoindre');submit.type='submit';form.appendChild(submit);root.appendChild(form);
            const status=node('p');status.setAttribute('role','status');root.appendChild(status);
            const cancel=node('button','Changer de compte');cancel.type='button';root.appendChild(cancel);
            let settled=false;const finish=result=>{if(settled)return;settled=true;root.close();root.remove();if(gate?.root===root)gate=null;resolve(result);};gate={root,finish};
            cancel.onclick=()=>{finish(false);user.auth?.signOut?.();firebase.auth().signOut();};
            root.addEventListener('cancel',event=>{event.preventDefault();cancel.click();});
            form.onsubmit=async event=>{event.preventDefault();submit.disabled=true;try{await request(user,{kind:'redeem',token:input.value.trim()});finish(true);}catch(error){status.textContent=error.message;}finally{submit.disabled=false;}};
            const resume=node('button','Reprendre ma demande de suppression');resume.type='button';root.appendChild(resume);
            resume.onclick=async()=>{resume.disabled=true;try{await privacyRequest(user,{kind:'delete-account',resume:true});finish(false);await firebase.auth().signOut();}catch(error){status.textContent=error.message;}finally{resume.disabled=false;}};
            root.showModal();input.focus();
        });
    }
    function watch(session,db,user){
        session.listen(db.ref('lan/access/members/'+user.uid),snap=>{if(!roles.includes(snap.val())&&!privacyWorking){session.stop();reset();location.reload();}},()=>{session.stop();reset();location.reload();});
    }

    async function privacyRequest(user,command){
        privacyWorking=true;
        const operationKey='lan-privacy:'+user.uid+':'+command.kind;
        if(command.kind!=='export'&&!command.resume){let operationId;try{operationId=sessionStorage.getItem(operationKey);}catch{}operationId||=crypto.randomUUID();try{sessionStorage.setItem(operationKey,operationId);}catch{}command={...command,operationId};}
        try{const response=await fetch('/api/privacy',{method:'POST',headers:{'content-type':'application/json','accept-language':LanLocale.language,authorization:'Bearer '+await user.getIdToken()},body:JSON.stringify(command),signal:AbortSignal.timeout(60000)});const data=await response.json();if(!response.ok)throw new Error(data.error||'Demande interrompue. Reprends la même demande.');try{sessionStorage.removeItem(operationKey);}catch{}return data;}finally{privacyWorking=false;}
    }
    function privacyPanel(root,user,admin,status){
        const section=node('section');section.appendChild(node('h3','Mes données et mes souvenirs'));
        section.appendChild(node('p','Quitter retire ton accès. Anonymiser retire tes noms, avatars et coordonnées des souvenirs enregistrés. Supprimer ton compte ajoute la suppression de ton compte de connexion sur cette instance. Les identifiants techniques nécessaires aux tirages et aux totaux restent conservés. Des noms cités dans les textes d’autres membres peuvent nécessiter une correction par un organisateur.'));
        section.appendChild(node('p',"Conservation : les souvenirs et identifiants techniques restent sans expiration automatique. Les invitations expirent après sept jours. Les exports sont téléchargés sans copie conservée par cette application. Le registre privé d’effacement doit accompagner les sauvegardes jusqu’à leur expiration ; demande à ton organisateur leurs durées de conservation."));
        const run=async(command,button)=>{button.disabled=true;try{const result=await privacyRequest(user,command);if(command.kind==='export'){const url=URL.createObjectURL(new Blob([JSON.stringify(result,null,2)],{type:'application/json'}));const link=node('a');link.href=url;link.download='lan-demain-'+command.scope+'-'+new Date().toISOString().slice(0,10)+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);status.textContent='Export téléchargé. Garde-le dans un espace privé.';}else{status.textContent='Demande terminée.';await firebase.auth().signOut();location.reload();}}catch(error){status.textContent=error.message;button.textContent='Reprendre cette demande';}finally{button.disabled=false;}};
        for(const [scope,label]of [['own','Exporter mes données'],...(admin?[['group','Exporter les souvenirs du groupe']]:[])]){const button=node('button',label);button.type='button';button.onclick=()=>run({kind:'export',scope},button);section.appendChild(button);}
        for(const [kind,label]of [['anonymize','Anonymiser mes souvenirs'],['delete-account','Supprimer mon compte']]){const button=node('button',label);button.type='button';button.onclick=()=>{if(confirm(label+' ? Exporte tes données avant de continuer. Cette action ne peut pas être annulée depuis l’application.'))run({kind},button);};section.appendChild(button);}
        root.appendChild(section);
    }

    function attach(session,db,user){
        watch(session,db,user);
        const mount=document.querySelector('[data-screen="plus"]')||document.querySelector('.desktop-sidebar');if(!mount)return;
        const button=node('button','Membres et invitations');button.type='button';button.className='lan-account-button';mount.appendChild(button);session.defer(()=>button.remove());
        button.onclick=async()=>{
            const root=modal('Membres et invitations');const status=node('p');status.setAttribute('role','status');const close=node('button','Fermer');close.type='button';const content=node('div');root.append(content,status,close);const dispose=()=>{root.close();root.remove();button.focus();};close.onclick=dispose;root.addEventListener('cancel',event=>{event.preventDefault();dispose();});root.showModal();
            session.defer(()=>{if(root.isConnected){root.close();root.remove();}});
            async function action(command){try{const result=await request(user,command);status.textContent='Enregistré.';await render();return result;}catch(error){status.textContent=error.message;return null;}}
            async function render(){
                const members=(await db.ref('lan/access/members').once('value')).val()||{};if(!root.isConnected)return;
                content.replaceChildren();const admin=members[user.uid]==='admin';
                const profiles=(await db.ref('lan/users').once('value')).val()||{};
                if(admin){
                    const invite=node('button','Créer une invitation');invite.type='button';content.appendChild(invite);
                    invite.onclick=async()=>{invite.disabled=true;const result=await action({kind:'invite'});if(result){const label=node('label','Invitation valable sept jours · une personne');const field=node('input');field.readOnly=true;field.value=result.token;label.appendChild(field);content.prepend(label);field.focus();field.select();}else invite.disabled=false;};
                    const invitations=(await db.ref('lan/access/invites').once('value')).val()||{};
                    for(const [id,invitation] of Object.entries(invitations).filter(([,v])=>!v.revokedAt&&!v.usedBy&&v.expiresAt>Date.now())){const revoke=node('button','Révoquer l’invitation du '+new Date(invitation.createdAt).toLocaleDateString());revoke.type='button';revoke.onclick=()=>action({kind:'revoke-invite',id});content.appendChild(revoke);}
                }
                for(const [uid,role] of Object.entries(members).filter(([,r])=>roles.includes(r))){const row=node('p');row.appendChild(node('span',(profiles[uid]?.name||'Membre')+' · '+role));if(admin&&uid!==user.uid){const remove=node('button','Retirer l’accès');remove.type='button';remove.onclick=()=>{if(confirm('Retirer l’accès de ce membre ? Ses souvenirs restent dans le groupe.'))action({kind:'remove',uid});};row.appendChild(remove);}content.appendChild(row);}
                const leave=node('button','Quitter le groupe');leave.type='button';leave.onclick=()=>{if(confirm('Quitter le groupe ? Tes souvenirs partagés seront conservés ; ton accès sera retiré.'))action({kind:'leave'});};content.appendChild(leave);privacyPanel(content,user,admin,status);
            }
            render().catch(error=>{status.textContent=error.message;});
        };
    }
    return {request,ensure,attach,reset};
})();
