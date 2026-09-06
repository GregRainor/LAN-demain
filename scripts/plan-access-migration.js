'use strict';
const crypto=require('node:crypto');
const fs=require('node:fs');
const key=value=>typeof value==='string'&&value.length>0&&value.length<=128&&!/[.#$\[\]/\u0000-\u001f\u007f]/.test(value);
const digest=value=>crypto.createHash('sha256').update(JSON.stringify(value)).digest('hex');
// Pure, additive preparation. No Firebase SDK, HTTP request, write or deployment.
function planAccessMigration(snapshot,{adminUid,memberUids}={}){
    if(!key(adminUid)||!Array.isArray(memberUids)||memberUids.some(uid=>!key(uid)))throw new Error('Explicit bootstrap admin and approved member UID list required.');
    const lan=snapshot?.lan;if(!lan||typeof lan!=='object')throw new Error('Expected an exported instance with a lan node.');
    const approved=new Set([adminUid,...memberUids]);
    const existing=lan.access?.members||{};
    if(Object.values(existing).some(role=>!['admin','member','mixologist','gamemaster','revoked'].includes(role)))throw new Error('Unknown membership format: review before migration.');
    const members={...existing};
    for(const uid of approved){
        // A re-run must never revive a revoked member or silently undo a role change.
        if(Object.hasOwn(existing,uid))continue;
        const old=lan.roles?.[uid];
        members[uid]=uid===adminUid?'admin':['admin','mixologist','gamemaster'].includes(old)?old:'member';
    }
    if(!Object.values(members).includes('admin'))throw new Error('No active administrator would remain.');
    const changes=Object.fromEntries(Object.entries(members).filter(([uid])=>!Object.hasOwn(existing,uid)).map(([uid,role])=>['access/members/'+uid,role]));
    return {schemaVersion:3,sourceHash:digest(snapshot),priorAccessHash:digest(lan.access||null),changes,
        counts:{approved:approved.size,added:Object.keys(changes).length,alreadyPresent:Object.keys(existing).length},
        excludedKnownUsers:Object.keys(lan.users||{}).filter(uid=>!approved.has(uid)&&!Object.hasOwn(existing,uid)),
        preconditions:['Protected full export verified','Exact approved UID list reviewed','Apply only if priorAccessHash still matches','Confirm administrator read before publishing membership rules'],
        rollback:'Retain the additive access node; restore the previous code and rules if validation fails. No gameplay data is modified.'};
}
if(require.main===module){
    const [input,selection]=process.argv.slice(2);
    if(!input||!selection||process.argv.length!==4)throw new Error('Usage: node scripts/plan-access-migration.js protected-export.json approved-members.json (prints a sensitive plan; redirect to protected storage).');
    process.stdout.write(JSON.stringify(planAccessMigration(JSON.parse(fs.readFileSync(input,'utf8')),JSON.parse(fs.readFileSync(selection,'utf8'))),null,2)+'\n');
}
module.exports={planAccessMigration};
