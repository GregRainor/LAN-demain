'use strict';
// A reviewable application against throwaway local data. Never a production connection.
const fs=require('node:fs'),path=require('node:path');
const {startTestServer}=require('./lib/test-server');const {databaseRequest,signInUser}=require('./lib/emulator');const {makeLan}=require('./fixtures/lan');
(async()=>{
 const admin=await signInUser('g2-preview-admin'),player=await signInUser('g2-preview-player');const fixture=makeLan({admin:admin.uid,player:player.uid});
 const now=Date.now(),day=new Date().toISOString().slice(0,10);
 fixture.lan.settings={...fixture.lan.settings,lanName:'La nuit des joueurs · aperçu G2',lanDate:day,lanEndDate:day,lanId:'g2-local-preview',lanStartTime:'18:00',lanPlace:'Autour de la table'};
 fixture.lan.economy.ledger.starter.delta=1800;fixture.lan.economy.ledger.player={uid:player.uid,delta:800,type:'challenge',ts:now};
 Object.assign(fixture.lan.economy.catalog,{reroll:{name:'Une seconde chance',description:'Relance un choix du groupe, avec son accord.',price:90,category:'bonus',storable:true,active:true},host:{name:'Maître du prochain lobby',description:'Choisis la carte et prépare la prochaine partie.',price:130,category:'privilege',active:true}});
 fixture.lan.events={game:{title:'On descend dans les mines',game:'Deep Rock Galactic',date:day,time:'18:00',creatorId:admin.uid,creatorName:'Camille Test'}};
 const games=[['Deep Rock Galactic',548430],['Valheim',892970],['Portal 2',620],['Terraria',105600],['Left 4 Dead 2',550],['Risk of Rain 2',632360],['Helldivers 2',553850],['Baldur’s Gate 3',1086940],['Among Us',945360],['Counter-Strike 2',730],['Stardew Valley',413150],['No Man’s Sky',275850],['ELDEN RING',1245620],['Hades',1145360]];
 const rarities=['common','uncommon','rare','epic','showcase','signature'];const cards={};
 games.forEach(([name,appId],index)=>{cards['game-'+index]={name,appId,rarity:rarities[index===13?5:Math.floor(index/3)],owners:[admin.uid,player.uid],ownerCount:2};});
 cards['base-hades']={...cards['game-13'],rarity:'showcase'};
 fixture.lan.tcg={resetAt:now-86400000,currentSet:'g2-local',sets:{'g2-local':{name:'La nuit des joueurs',ts:now-1000,cards}},packs:{}};
 for(let i=0;i<5;i++)fixture.lan.tcg.packs['preview-pack-'+i]={uid:admin.uid,setId:'g2-local',status:'sealed',sealedAt:now-900+i,origin:'gift',label:'La nuit des joueurs'};
 const result=await databaseRequest('',{method:'PUT',data:fixture,owner:true});if(result.status!==200)throw Error('Cannot seed preview fixture.');
 const server=await startTestServer({emulator:true,previewAccount:admin});const file=path.resolve(__dirname,'../.local/g2/preview.json');fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,JSON.stringify({origin:server.origin,desktop:server.origin+'/desktop.html',mobile:server.origin+'/m.html',buildId:server.buildId,fixture:true},null,2));
 console.log('G2 local preview: '+server.origin+'/desktop.html');console.log('Mobile: '+server.origin+'/m.html');
 const close=async()=>{await server.close();process.exit(0);};process.once('SIGINT',close);process.once('SIGTERM',close);
})().catch(error=>{console.error(error);process.exitCode=1;});
