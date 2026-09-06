'use strict';
const assert=require('node:assert/strict');const fs=require('node:fs');
const {makeLan}=require('./fixtures/lan');const {databaseRequest,signInUser}=require('./lib/emulator');
const {emulatorConfig,createStore}=require('../server/firebase-rest.cjs');const {executeAccess,requireMember}=require('../server/access.cjs');
(async()=>{
    const [a,b,p,x,y]=await Promise.all(['g2-access-admin','g2-access-second','g2-access-member','g2-access-outside','g2-access-other'].map(signInUser));
    const data=makeLan({admin:a.uid,player:p.uid});data.lan.access.members[b.uid]='admin';
    assert.equal((await databaseRequest('',{method:'PUT',data,owner:true})).status,200);
    const persisted=(await databaseRequest('',{owner:true})).body;
    const config=emulatorConfig({...process.env,LAN_COMMANDS_TEST:'1'}),store=createStore(config),store2=createStore(config);
    for(const path of ['lan/settings','lan/users','lan/votes','lan/economy','lan/history','lan/tcg','lan/access/members','status']){
        assert.equal((await databaseRequest(path,{token:x.token})).status,401,path+' denies outsider');
        assert.equal((await databaseRequest(path,{token:p.token})).status,200,path+' allows member');
    }
    assert.equal((await databaseRequest('lan/access/members/'+x.uid,{token:x.token})).status,200);
    for(const path of ['lan/access/members/'+p.uid,'lan/access','lan/roles/'+p.uid])assert.equal((await databaseRequest(path,{token:p.token,method:'PUT',data:'admin'})).status,401);
    await assert.rejects(requireMember(store,x),e=>e.code==='MEMBERSHIP');
    await assert.rejects(executeAccess(store,p,{kind:'invite'}),e=>e.code==='FORBIDDEN');
    const invite=await executeAccess(store,a,{kind:'invite'});
    const results=await Promise.allSettled([executeAccess(store,x,{kind:'redeem',token:invite.token}),executeAccess(store2,y,{kind:'redeem',token:invite.token})]);
    assert.equal(results.filter(r=>r.status==='fulfilled').length,1);
    const admitted=results[0].status==='fulfilled'?x:y;
    assert.equal((await databaseRequest('lan/settings',{token:admitted.token})).status,200);
    await executeAccess(store,a,{kind:'remove',uid:admitted.uid});
    assert.equal((await databaseRequest('lan/settings',{token:admitted.token})).status,401);
    await assert.rejects(executeAccess(store,admitted,{kind:'redeem',token:invite.token}));
    const revoked=await executeAccess(store,a,{kind:'invite'});await executeAccess(store,a,{kind:'revoke-invite',id:revoked.id});
    await assert.rejects(executeAccess(store,admitted,{kind:'redeem',token:revoked.token}));
    const expired=await executeAccess(store,a,{kind:'invite'},{now:()=>1});
    await assert.rejects(executeAccess(store,admitted,{kind:'redeem',token:expired.token}));
    const removal=await Promise.allSettled([executeAccess(store,a,{kind:'remove',uid:b.uid}),executeAccess(store2,b,{kind:'remove',uid:a.uid})]);
    assert.equal(removal.filter(r=>r.status==='fulfilled').length,1);
    const members=await store.get('lan/access/members');assert.equal(Object.values(members).filter(r=>r==='admin').length,1);
    const last=members[a.uid]==='admin'?a:b;await assert.rejects(executeAccess(store,last,{kind:'leave'}),e=>e.code==='LAST_ADMIN');
    const current=await databaseRequest('',{owner:true});for(const key of Object.keys(data.lan).filter(k=>k!=='access'))assert.deepEqual(current.body.lan[key],persisted.lan[key]);
    const report={membershipMatrix:true,noSelfPromotion:true,concurrentInviteSingleUse:true,revocation:true,expiredAndRevokedInviteDenied:true,lastAdminConcurrentProtection:true,gameplayUnchanged:true};
    fs.mkdirSync('.local/g2',{recursive:true});fs.writeFileSync('.local/g2/access-report.json',JSON.stringify(report,null,2));console.log(report);
})().catch(error=>{console.error(error);process.exitCode=1;});
