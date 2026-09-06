'use strict';
const {CommandError}=require('./errors.cjs');const {requireMember,ROLES}=require('./access.cjs');const {scrubDomain,ownProjection}=require('../domain/privacy.cjs');
const DOMAINS=['users','votes','economy','tcg','xp','challenges','claims','suggestions','events','cocktails','polls','foodRuns','history','historyIndex','historyRevisions','checklists','checklistTemplates','steamLibraries','installed','notifications','cardArt'];
async function exportData(store,actor,scope){
    const role=await requireMember(store,actor);if(!['own','group'].includes(scope))throw new CommandError('INVALID','Export invalide.',400);
    if(scope==='group'&&role!=='admin')throw new CommandError('FORBIDDEN','Seul un admin exporte tout le groupe.',403);
    const domains=scope==='own'?DOMAINS:DOMAINS.filter(d=>d!=='notifications');const data={};
    for(const domain of domains){const value=await store.get(domain==='notifications'?'lan/notifications/'+actor.uid:'lan/'+domain);data[domain]=scope==='group'||domain==='notifications'?value:ownProjection(value,actor.uid);}
    return {schemaVersion:3,scope,exportedAt:Date.now(),data};
}
async function eraseData(store,actor,kind,{onStep=async()=>{},now=()=>Date.now(),operationId='legacy',resume=false}={}){
    if(!['anonymize','delete-account'].includes(kind))throw new CommandError('INVALID','Opération invalide.',400);
    const path='lan/privacy/jobs/'+actor.uid,old=await store.get(path);
    if(resume){if(!old||old.kind!==kind)throw new CommandError('INVALID','Aucune demande à reprendre.',400);operationId=old.operationId||'legacy';}
    if(!/^[A-Za-z0-9_-]{1,128}$/.test(operationId))throw new CommandError('INVALID','Demande invalide.',400);
    const same=job=>job?.kind===kind&&(job.operationId||'legacy')===operationId;
    const sameLease=lease=>lease?.uid===actor.uid&&(lease.operationId||'legacy')===operationId&&lease.kind===kind;
    const busy=()=>new CommandError('BUSY','Termine d’abord la demande précédente.',409);
    if(!old || old.status==='complete' && !same(old))await requireMember(store,actor);
    else if(!same(old))throw busy();
    const release=()=>store.transaction('lan/privacy/maintenance',current=>sameLease(current)?{value:null,result:true}:{result:true});
    const remember=at=>store.transaction('lan/privacy/erasures/'+actor.uid,current=>({value:{kind:current?.kind==='delete-account'?'delete-account':kind,at:Math.max(at,current?.at||0)},result:true}));
    const publicResult=job=>({kind:job.kind,status:job.status,requestedAt:job.requestedAt,completedAt:job.completedAt});
    // Recheck inside the transaction: another device may have reserved a new job
    // since the initial read. A different in-progress request is never replaced.
    const job=await store.transaction(path,current=>{
        if(current?.status!=='complete'&&current&&!same(current))throw busy();
        if(old?.status==='complete'&&same(old)&&!same(current))throw busy();
        const value=same(current)?current:{kind,operationId,status:'working',requestedAt:now(),steps:{}};
        return {value,result:value};
    });
    if(job.status==='complete'){await remember(job.completedAt);await release();return publicResult(job);}
    await store.transaction('lan/privacy/maintenance',current=>{if(current&&!sameLease(current))throw new CommandError('BUSY','Une autre demande est en cours.',409);return {value:{uid:actor.uid,kind,operationId,at:now()},result:true};});
    try{await store.transaction('lan/access',current=>{
        const value=structuredClone(current||{}),role=value.members?.[actor.uid];
        if(role==='admin'&&kind==='delete-account'&&Object.values(value.members).filter(r=>r==='admin').length<=1)throw new CommandError('LAST_ADMIN','Nomme un autre admin avant de supprimer ton compte.',409);
        if(!ROLES.includes(role)&&!old)throw new CommandError('MEMBERSHIP','Accès refusé.',403);
        if(kind==='delete-account')value.members[actor.uid]='revoked';
        return {value,result:true};
    });}catch(error){await release();await store.transaction(path,current=>same(current)&&!Object.keys(current.steps||{}).length?{value:null,result:true}:{result:true});throw error;}
    for(const domain of DOMAINS){if(job.steps?.[domain])continue;await store.transaction('lan/'+domain,current=>({value:scrubDomain(domain,current,actor.uid),result:true}));await onStep(domain);await store.update(path+'/steps',{[domain]:true});}
    await store.transaction('status/'+actor.uid,()=>({value:null,result:true}));
    const completedAt=now();await remember(completedAt);
    const completed=await store.transaction(path,current=>{if(!same(current))throw busy();const value=current.status==='complete'?current:{...current,status:'complete',completedAt};return {value,result:publicResult(value)};});
    await release();return completed;
}
async function replayErasures(snapshot,erasures){const result=structuredClone(snapshot);for(const uid of Object.keys(erasures||{})){for(const domain of DOMAINS)if(result.lan?.[domain])result.lan[domain]=scrubDomain(domain,result.lan[domain],uid);if(result.status)delete result.status[uid];if(erasures[uid].kind==='delete-account'&&result.lan?.access?.members)result.lan.access.members[uid]='revoked';}return result;}
module.exports={exportData,eraseData,replayErasures,DOMAINS};
