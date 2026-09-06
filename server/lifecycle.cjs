'use strict';
const crypto=require('node:crypto');
const core=require('../core.js');
const {CommandError}=require('./commands.cjs');
const fail=(code,message,status=409)=>{throw new CommandError(code,message,status);};
const currentId=settings=>String(settings?.lanId||settings?.voteRoundId||'legacy-current');
async function liveData(store) {
    const keys=['settings','users','votes','economy','tcg','xp','challenges','claims','suggestions','events','cocktails','polls','foodRuns','history','checklists'];
    return Object.fromEntries(await Promise.all(keys.map(async key=>[key,await store.get('lan/'+key)])));
}
function closureAwards(lan, lanId, at, actor) {
    const participants=core.snapshotParticipants(lan),uids=Object.keys(participants),out={};
    const data={...lan,profiles:lan.users||{},cards:core.tcgReplay(lan.tcg||{}).cards,quests:{challenges:lan.challenges||{},claims:lan.claims||{}},history:{...(lan.history||{})}};
    delete data.history[core.voteHistoryKey(lanId)];
    const add=(key,uid,delta,type,reason,refId)=>{out[key]={uid,delta,type,reason,refId,by:actor.uid,ts:at};};
    core.voterIds(lan.votes||{},lan.settings).forEach(uid=>add(core.attendanceAwardId(uid,lanId),uid,core.XP.LAN_ATTENDANCE,'attendance','Soirée '+(lan.settings.lanName||'LAN Demain'),lanId));
    const titles=core.lanTitles(data,uids);
    titles.forEach(({uid,title})=>add(uid+'__title__'+lanId+'__'+title.id,uid,title.xp,'title',title.label,lanId));
    uids.forEach(uid=>core.closureAchievements(data,uid).forEach(ach=>{
        const key=core.achievementAwardId(uid,ach.id);
        if(!core.isXpAwardRevoked(lan.xp,key))add(key,uid,ach.xp,'achievement',ach.label,ach.id);
    }));
    return {out,titles:titles.map(({uid,title,value})=>({uid,id:title.id,label:title.label,name:participants[uid].name,value}))};
}
async function closeLan(store, actor, lanId, {now,onStep}) {
    const settings=await store.transaction('lan/settings',current=>{
        if(currentId(current)!==lanId)fail('ROUND_CHANGED','Une autre LAN a déjà commencé.');
        if(current?.reopenOperation)fail('BUSY','Une réouverture doit être reprise.');
        if(current?.lanFinished && current.snapshotKey) return {result:current};
        const value={...(current||{}),lanId,lanClosing:true,lanClosingAt:current?.lanClosingAt||now(),closureRevision:Number(current?.closureRevision)||1};
        return {value,result:value};
    });
    if(settings.lanFinished && settings.snapshotKey)return store.get('lan/history/'+settings.snapshotKey);
    await onStep('closing');
    for(const domain of ['economy','tcg']) {
        await store.transaction('lan/'+domain,current=>{
            if(current?.lanId && current.lanId!==lanId)fail('ROUND_CHANGED','Une autre LAN a commencé.');
            return {value:{...(current||{}),lanId,frozenAt:current?.frozenAt||settings.lanClosingAt},result:true};
        });
        await onStep('frozen-'+domain);
    }
    const lan=await liveData(store);
    if(currentId(lan.settings)!==lanId || !lan.settings.lanClosing)fail('ROUND_CHANGED','Le cycle a changé pendant la clôture.');
    const {out,titles}=closureAwards(lan,lanId,settings.lanClosingAt,actor);
    lan.xp=await store.transaction('lan/xp',current=>{
        const value=structuredClone(current||{});value.awards||={};
        // The key preserves the first award and any explicit revocation.
        for(const [id,award] of Object.entries(out)) if(!value.awards[id])value.awards[id]=award;
        return {value,result:value};
    });
    await onStep('awards');
    const snapshot=core.buildLanSnapshot(lan,settings.lanClosingAt,settings.closureRevision);
    const key=core.voteHistoryKey(lanId);
    const entry={
        schemaVersion:2,lanId,roundId:lanId,name:snapshot.settings.lanName||'LAN Demain',
        date:new Date(snapshot.closedAt).toISOString().slice(0,10),timestamp:snapshot.closedAt,
        phase:'recap',topGames:snapshot.gameRanking.slice(0,snapshot.settings.topGamesCount||10),
        votes:snapshot.votes,events:snapshot.events,oneshotCocktails:snapshot.cocktails.oneshot||{},
        economyStandings:snapshot.highlights.rankings.earned.map(row=>({uid:row.uid,name:snapshot.participants[row.uid]?.name||'Joueur',balance:core.economyBalance(snapshot.economy,row.uid)})),
        tcgArchive:core.tcgArchiveSnapshot(snapshot.tcg),lanTitles:titles,snapshot
    };
    const existing=await store.get('lan/history/'+key);
    if(existing && existing.snapshot?.revision!==snapshot.revision) {
        const revision=String(existing.snapshot?.revision||'legacy');
        await store.transaction('lan/historyRevisions/'+key+'/'+revision,current=>({value:current||existing,result:true}));
    }
    const saved=await store.transaction('lan/history/'+key,current=>{
        if(current?.snapshot?.revision===snapshot.revision) return {result:current};
        return {value:entry,result:entry};
    });
    await store.update('lan/historyIndex',{[key]:require('../domain/history.js').summary(saved,key)});
    await onStep('snapshot');
    await store.transaction('lan/settings',current=>{
        if(currentId(current)!==lanId || current.reopenOperation || Number(current.closureRevision)!==Number(settings.closureRevision))fail('ROUND_CHANGED','Le cycle a changé pendant la clôture.');
        return {value:{...current,...core.lanPhaseFlags('recap'),lanClosing:false,lanClosedAt:snapshot.closedAt,snapshotKey:key},result:true};
    });
    await onStep('finished');
    return saved;
}
async function executeLifecycle(store, actor, command, {adminUid='',now=()=>Date.now(),onStep=async()=>{}}={}) {
    const role=await require('./access.cjs').requireMember(store,actor);
    if(role!=='admin')fail('FORBIDDEN','Seul un admin change le cycle de la LAN.',403);
    const p=command.payload,op=actor.uid+'__'+command.operationId;
    const fingerprint=crypto.createHash('sha256').update(JSON.stringify(command)).digest('hex');
    const recorded=await store.get('lan/lifecycleOperations/'+op);
    if(recorded) {
        if(recorded.fingerprint!==fingerprint)fail('OPERATION_REUSED','Cette opération a déjà un autre contenu.');
        return {...recorded.result,replayed:true};
    }
    let settings=await store.get('lan/settings');
    if(currentId(settings)!==command.lanId) {
        if(command.kind==='new-lan' && settings.previousLanId===command.lanId && settings.lastNewLanOperation) {
            const completed=await store.get('lan/lifecycleOperations/'+settings.lastNewLanOperation);
            if(completed)return {...completed.result,replayed:true};
        }
        fail('ROUND_CHANGED','Cette commande appartient à une autre LAN.');
    }
    let result;
    if(command.kind==='set-phase') {
        const votes = await store.get('lan/votes');
        if(!['preparation','votes','ready','active'].includes(p.phase))fail('INVALID','Phase invalide.',400);
        if(p.topGamesCount!==undefined && (!Number.isInteger(p.topGamesCount)||p.topGamesCount<1||p.topGamesCount>100))fail('INVALID','Nombre de jeux invalide.',400);
        result=await store.transaction('lan/settings',current=>{
            if(currentId(current)!==command.lanId || current?.lanClosing || current?.lanFinished || current?.newLanOperation)fail('CLOSED','Le cycle est en cours de clôture.');
            const from=core.lanPhase(current,votes);
            const allowed={preparation:['preparation','votes'],votes:['votes','ready'],ready:['ready','votes','active'],active:['active']}[from]||[];
            if(!allowed.includes(p.phase))fail('PHASE','Clôturez les votes avant de démarrer la LAN.');
            const value={...(current||{}),...core.lanPhaseFlags(p.phase),lanId:command.lanId};
            if(p.topGamesCount!==undefined)value.topGamesCount=p.topGamesCount;
            if(p.phase==='active'&&!value.lanStartedAt)value.lanStartedAt=now();
            return {value,result:{phase:p.phase}};
        });
    } else if(command.kind==='close') {
        const entry=await closeLan(store,actor,command.lanId,{now,onStep});
        result={phase:'recap',archiveKey:core.voteHistoryKey(command.lanId),games:entry.topGames||[]};
    } else if(command.kind==='reopen') {
        const plan=await store.transaction('lan/settings',current=>{
            if(currentId(current)!==command.lanId || !current?.lanFinished || current?.newLanOperation || current?.lanClosing)fail('PHASE','Cette LAN ne peut pas être rouverte.');
            if(current.reopenOperation)return {result:current};
            const value={...current,reopenOperation:op};return {value,result:value};
        });
        await onStep('reopen-reserved');
        await store.updateAsUser('lan',{
            'economy/frozenAt':null,'tcg/frozenAt':null,
            'settings/phase':'active','settings/isLanActive':true,'settings/isVotingOpen':false,
            'settings/lanFinished':false,'settings/lanClosing':false,'settings/lanClosingAt':null,
            'settings/lanClosedAt':null,'settings/reopenOperation':null,
            'settings/closureRevision':(Number(plan.closureRevision)||1)+1
        },actor.idToken);
        result={phase:'active'};
    } else if(command.kind==='new-lan') {
        if(typeof p.name!=='string'||p.name.length>100)fail('INVALID','Nom de LAN invalide.',400);
        if(p.timeZone)try{new Intl.DateTimeFormat('en',{timeZone:p.timeZone}).format();}catch{fail('INVALID','Fuseau horaire invalide.',400);}
        const entry=await closeLan(store,actor,command.lanId,{now,onStep});
        const plan=await store.transaction('lan/settings',current=>{
            if(currentId(current)!==command.lanId)fail('ROUND_CHANGED','Une autre LAN a déjà commencé.');
            if(!current.lanFinished || current.reopenOperation)fail('PHASE','La LAN a changé depuis sa clôture.');
            if(current.newLanOperation)return {result:current};
            const value={...current,newLanOperation:op,
                newLanTarget:'lan-'+crypto.createHash('sha256').update(op).digest('hex').slice(0,24),
                newLanName:p.name.trim()||'LAN Demain',newLanTimezone:p.timeZone||current.lanTimeZone||null,
                newLanFingerprint:fingerprint};
            return {value,result:value};
        });
        await onStep('reset-reserved');
        const nextId=plan.newLanTarget, finalOp=plan.newLanOperation;
        const reset=core.newLanResetUpdates(nextId,plan.newLanName);
        Object.assign(reset,{
            'economy/lanId':nextId,'tcg/lanId':nextId,
            'settings/lanId':nextId,'settings/phase':'votes','settings/lanTimeZone':plan.newLanTimezone||null,
            'settings/previousLanId':command.lanId,'settings/lastNewLanOperation':finalOp,
            'settings/lanClosing':false,'settings/lanClosingAt':null,'settings/snapshotKey':null,
            'settings/lanStartedAt':null,'settings/closureRevision':1,'settings/lanDate':null,
            'settings/lanEndDate':null,'settings/lanStartTime':null,'settings/lanEndTime':null,
            'settings/newLanOperation':null,'settings/newLanTarget':null,'settings/newLanName':null,
            'settings/newLanTimezone':null,'settings/newLanFingerprint':null,
            ['history/'+core.voteHistoryKey(command.lanId)+'/phase']:'archived'
        });
        result={lanId:nextId,phase:'votes',name:plan.newLanName,games:entry.topGames||[],operationId:finalOp};
        reset['lifecycleOperations/'+finalOp]={fingerprint:plan.newLanFingerprint,result};
        try {
            // The final multi-path reset deliberately uses the caller's token:
            // rules compare the old round and reservation. A late retry cannot
            // erase ballots written after the first reset, even from another API instance.
            await store.updateAsUser('lan',reset,actor.idToken);
        } catch(error) {
            const completed=await store.get('lan/lifecycleOperations/'+finalOp);
            if(completed)return {...completed.result,replayed:true};
            throw error;
        }
        await onStep('reset');
        return {...result,replayed:false};
    } else fail('INVALID','Commande de cycle invalide.',400);
    result.operationId=op;
    await store.transaction('lan/lifecycleOperations/'+op,current=>({value:current||{fingerprint,result},result:true}));
    return {...result,replayed:false};
}
module.exports={executeLifecycle,closeLan,closureAwards};
