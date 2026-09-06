'use strict';
const assert=require('node:assert/strict');const {pathToFileURL}=require('node:url');
const {signInUser,databaseRequest}=require('./lib/emulator');const {makeLan}=require('./fixtures/lan');const rest=require('../server/firebase-rest.cjs');const {consumeQuota}=require('../server/quota.cjs');
(async()=>{
    const a=await signInUser('g2-api-admin'),p=await signInUser('g2-api-member'),x=await signInUser('g2-api-outside');
    await databaseRequest('',{method:'PUT',owner:true,data:makeLan({admin:a.uid,player:p.uid})});
    const config=rest.emulatorConfig({...process.env,LAN_COMMANDS_TEST:'1'}),s1=rest.createStore(config),s2=rest.createStore(config);
    const attempts=await Promise.allSettled(Array.from({length:20},(_,i)=>consumeQuota(i%2?s1:s2,p.uid,1,{userLimit:7,globalLimit:10})));
    assert.equal(attempts.filter(r=>r.status==='fulfilled').length,7);
    await consumeQuota(s1,a.uid,3,{userLimit:7,globalLimit:10});await assert.rejects(consumeQuota(s2,a.uid,1,{userLimit:7,globalLimit:10}),e=>e.code==='QUOTA');
    process.env.APP_ORIGINS='https://fixture.example';
    const {integrationGuard,hostAllowed}=await import(pathToFileURL(require('node:path').resolve('api/_guard.js')).href);
    assert(hostAllowed('https://fixture.example/page'));assert(!hostAllowed('https://fixture.example.evil.test'));assert(!hostAllowed('https://lan-demain-any.vercel.app'));
    const run=async(user,extra={},env={LAN_INTEGRATIONS_ENABLED:'true'})=>{let status=200,body=null,headers={};const req={method:'GET',url:'/api/game-details?name=example',headers:{origin:'https://fixture.example',authorization:user?'Bearer '+user.token:''},query:{name:'Example'},...extra};const res={setHeader(k,v){headers[k]=v;},status(code){status=code;return this;},json(value){body=value;return this;}};const blocked=await integrationGuard(req,res,{configFactory:()=>config,env});return {blocked,status,body,headers};};
    assert.equal((await run(x)).status,403);assert.equal((await run(null)).status,401);
    assert.equal((await run(p,{query:{name:'x'.repeat(301)}})).status,413);
    assert.equal((await run(p,{query:{appid:'file:///etc/passwd'}})).status,400);
    assert.equal((await run(p,{},{})).status,503);
    await databaseRequest('lan/servicePolicy',{method:'PUT',owner:true,data:{integrationsEnabled:false}});assert.equal((await run(p)).status,503);
    await databaseRequest('lan/servicePolicy',{method:'PUT',owner:true,data:{integrationsEnabled:true}});assert.equal((await run(p)).blocked,false);
    const {boundedFetch,validate}=require('../server/http.cjs');
    for(const url of ['http://store.steampowered.com','https://127.0.0.1','https://store.steampowered.com.evil.test','https://user:pass@store.steampowered.com'])assert.throws(()=>validate(url));
    const native=global.fetch;let calls=0;
    try{
        global.fetch=async(url,options)=>{calls++;assert.equal(options.redirect,'error');return new Response('{"ok":true}',{headers:{'content-type':'application/json'}});};
        await Promise.all(Array.from({length:20},()=>boundedFetch('https://store.steampowered.com/api/test-dedupe')));assert.equal(calls,1);
        global.fetch=async()=>new Response('x'.repeat(4*1024*1024+1));await assert.rejects(boundedFetch('https://store.steampowered.com/api/test-big'),/too large/);
    }finally{global.fetch=native;}
    console.log({twoInstanceQuota:true,sharedNatIndependentMembers:true,globalCap:true,nonMemberDenied:true,oversizedDenied:true,killSwitch:true,upstreamAllowlist:true,upstreamSizeLimit:true,inflightDedupe:true});
})().catch(e=>{console.error(e);process.exitCode=1;});
