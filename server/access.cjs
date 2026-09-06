'use strict';
const crypto = require('node:crypto');
const {CommandError}=require('./errors.cjs');
const ROLES=['member','mixologist','gamemaster','admin'];
const fail=(code,message,status=403)=>{throw new CommandError(code,message,status);};
const validId=value=>typeof value==='string' && /^[A-Za-z0-9_-]{1,128}$/.test(value);
const hash=token=>crypto.createHash('sha256').update(token).digest('hex');
async function requireMember(store,actor){
    if(!validId(actor?.uid))fail('AUTH','Connexion requise.',401);
    const role=await store.get('lan/access/members/'+actor.uid);
    if(!ROLES.includes(role))fail('MEMBERSHIP','Une invitation est nécessaire pour accéder à cette instance.');
    if(await store.get('lan/privacy/maintenance'))fail('MAINTENANCE','Une demande de confidentialité est en cours. Réessaie dans un instant.',503);
    return role;
}
async function executeAccess(store,actor,command,{now=()=>Date.now(),randomToken=()=>crypto.randomBytes(32).toString('base64url')}={}){
    if(!validId(actor?.uid))fail('AUTH','Connexion requise.',401);
    if(!command||!['invite','redeem','revoke-invite','role','remove','leave'].includes(command.kind))fail('INVALID','Opération invalide.',400);
    const at=now(), token=command.kind==='invite'?randomToken():null;
    return store.transaction('lan/access',current=>{
        const value=structuredClone(current||{});value.members||={};value.invites||={};
        const role=value.members[actor.uid],member=ROLES.includes(role),admin=role==='admin';
        if(command.kind==='redeem'){
            if(typeof command.token!=='string'|| !/^[A-Za-z0-9_-]{43}$/.test(command.token))fail('INVITATION','Invitation invalide ou expirée.');
            const invite=value.invites[hash(command.token)];
            if(member)return {result:{role,alreadyMember:true}};
            if(!invite || invite.revokedAt || invite.expiresAt<=at || invite.usedBy)fail('INVITATION','Invitation invalide, expirée ou déjà utilisée.');
            value.members[actor.uid]='member';invite.usedBy=actor.uid;invite.usedAt=at;
            return {value,result:{role:'member'}};
        }
        if(!member)fail('MEMBERSHIP','Accès réservé aux membres.');
        if(['leave','remove','role'].includes(command.kind)){
            const uid=command.kind==='leave'?actor.uid:command.uid;
            if(!validId(uid) || !ROLES.includes(value.members[uid]))fail('MISSING','Membre introuvable.',404);
            if(command.kind!=='leave'&&!admin)fail('FORBIDDEN','Seul un admin gère les membres.');
            const next=command.kind==='role'?(command.role||'member'):'revoked';
            if(command.kind==='role'&&!ROLES.includes(next))fail('INVALID','Rôle invalide.',400);
            if(value.members[uid]==='admin'&&next!=='admin'&&Object.values(value.members).filter(r=>r==='admin').length<=1)fail('LAST_ADMIN','Nommez un autre admin avant de retirer ce rôle.',409);
            value.members[uid]=next;
            value.audit||={};value.audit[crypto.randomBytes(12).toString('hex')]={kind:command.kind,by:actor.uid,uid,at};
            for(const [key] of Object.entries(value.audit).sort((a,b)=>b[1].at-a[1].at).slice(200))delete value.audit[key];
            return {value,result:{uid,role:next}};
        }
        if(!admin)fail('FORBIDDEN','Seul un admin gère les invitations.');
        if(command.kind==='revoke-invite'){
            if(!/^[a-f0-9]{64}$/.test(command.id||''))fail('INVALID','Invitation invalide.',400);
            const invite=value.invites[command.id];if(invite)invite.revokedAt=at;
            return {value,result:{revoked:true}};
        }
        for(const [key,invite] of Object.entries(value.invites))if(invite.expiresAt<at-30*86400000)delete value.invites[key];
        if(Object.values(value.invites).filter(i=>!i.revokedAt&&!i.usedBy&&i.expiresAt>at).length>=20)fail('QUOTA','Révoquez une invitation avant d’en créer une autre.',429);
        const id=hash(token),expiresAt=at+7*86400000;
        value.invites[id]={createdBy:actor.uid,createdAt:at,expiresAt};
        return {value,result:{id,token,expiresAt}};
    });
}
module.exports={requireMember,executeAccess,ROLES,validId};
