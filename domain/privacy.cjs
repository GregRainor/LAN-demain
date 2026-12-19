'use strict';
// Pure privacy projection. Immutable operation / pack IDs and numeric totals stay stable.
// UIDs stay readable on purpose: they are the join keys of the ledger, awards and trades,
// and hashing them would break referential integrity of the archive. Every free-text field
// authored or owned by the erased user is masked, including ledger/award "reason" and "title".
const LABEL='Ancien membre';
const LINKS={uid:['name','userName','playerName','avatar','photo','photoURL','email'],userId:['name','userName','avatar','photo','email'],createdBy:['createdByName'],creatorId:['creatorName'],addedBy:['addedByName'],by:['byName'],resolvedBy:['resolvedByName'],challengerUid:['challengerName'],opponentUid:['opponentName'],winnerUid:['winnerName'],targetUid:['targetName'],fromUid:['fromName'],toUid:['toName'],witnessUid:['witnessName'],ownerUid:['ownerName'],creatorUid:['creatorName'],mintedBy:['mintedByName'],sentBy:['sentByName'],sentToUid:['sentToName'],senderId:['senderName']};
const privateKeys=new Set(['avatar','photo','photoURL','email','profileUrl','steamId','lastSeen']);
function scrubDomain(domain,value,uid){
    if(value==null)return value;
    function visit(input,parentKey='',owner=false){
        if(Array.isArray(input))return input.map(v=>visit(v,parentKey,owner));
        if(!input||typeof input!=='object')return input;
        const out={},subject=owner||input.uid===uid||input.userId===uid;
        const author=['createdBy','creatorId','senderId'].some(key=>input[key]===uid);
        const masked=new Set();for(const [key,fields]of Object.entries(LINKS))if(input[key]===uid)fields.forEach(f=>masked.add(f));
        for(const [key,v]of Object.entries(input)){
            if(key===uid&&['notifications','installed','personal'].includes(parentKey))continue;
            if(key===uid&&['users','profiles','participants'].includes(parentKey)){out[key]={name:LABEL};continue;}
            if(subject&&privateKeys.has(key)||masked.has(key)&&privateKeys.has(key))continue;
            if(masked.has(key)||(subject&&['name','userName','playerName','displayName'].includes(key))){out[key]=LABEL;continue;}
            if((author||subject)&&['note','text','message','description','recipe','comment','bio','reason','title'].includes(key)){out[key]='Contenu retiré';continue;}
            if(author&&['title','name'].includes(key)){out[key]='Contenu retiré';continue;}
            out[key]=visit(v,key,owner||key===uid);
        }
        if((out.challengerUid===uid||out.opponentUid===uid)&&['pending','accepted'].includes(out.status))out.status='refused';
        return out;
    }
    if(domain==='cardArt')return Object.fromEntries(Object.entries(value).filter(([,v])=>v?.by!==uid));
    if(domain==='steamLibraries')return Object.fromEntries(Object.entries(value).filter(([,v])=>v?.addedBy!==uid));
    if(domain==='users'){const out=visit(value,'users');if(Object.hasOwn(value,uid))out[uid]={name:LABEL};return out;}
    if(domain==='notifications'){const out=visit(value,'notifications');delete out[uid];return out;}
    if(domain==='installed'){const out=structuredClone(value);delete out[uid];return out;}
    return visit(value,domain);
}
function ownProjection(value,uid){
    if(!value||typeof value!=='object')return null;
    if(Array.isArray(value))return value.map(v=>ownProjection(v,uid)).filter(Boolean);
    if(Object.keys(LINKS).some(key=>value[key]===uid))return structuredClone(value);
    const out={};for(const [key,v]of Object.entries(value)){if(key===uid)out[key]=structuredClone(v);else if(v&&typeof v==='object'){const projected=ownProjection(v,uid);if(projected&&Object.keys(projected).length)out[key]=projected;}}
    return Object.keys(out).length?out:null;
}
module.exports={scrubDomain,ownProjection};
