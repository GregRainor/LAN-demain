'use strict';
const assert=require('node:assert/strict'), fs=require('fs'), path=require('path');
const {databaseRequest,signInUser}=require('./lib/emulator');
const {makeLan}=require('./fixtures/lan');
const {executeCommand}=require('../server/commands.cjs');
const {createStore,emulatorConfig,verifyIdentity}=require('../server/firebase-rest.cjs');
const {economyBalance,availablePoints,tcgReplay}=require('../core.js');
process.env.LAN_COMMANDS_TEST='1';
(async()=>{
 const config=emulatorConfig(), stores=[createStore(config),createStore(config)];
 const admin=await signInUser('commerce-admin'), player=await signInUser('commerce-player'), other=await signInUser('commerce-other');
 const fixture=makeLan({admin:admin.uid,player:player.uid,other:other.uid});
 fixture.lan.access.members[other.uid]='admin';
 fixture.lan.economy.ledger.player={uid:player.uid,delta:400,type:'grant',ts:1};
 fixture.lan.economy.catalog.choice.price=300;fixture.lan.economy.catalog.choice.stock=1;
 await databaseRequest('',{method:'PUT',data:fixture,owner:true});
 assert.equal((await verifyIdentity(config,admin.token)).uid,admin.uid);
 await assert.rejects(()=>verifyIdentity(config,'not-a-token'),/Session invalide/);
 let serial=0;
 const command=(kind,payload,operationId='operation-'+(++serial))=>({kind,payload,operationId,lanId:'g0-round'});
 const run=(actor,cmd,index=0)=>executeCommand(stores[index],{uid:actor.uid},cmd);
 const pair=await Promise.allSettled([
  run(admin,command('buy',{itemId:'choice',quantity:1,expectedPrice:300}),0),
  run(player,command('buy',{itemId:'choice',quantity:1,expectedPrice:300}),1)
 ]);
 assert.equal(pair.filter(result=>result.status==='fulfilled').length,1);
 let economy=await stores[0].get('lan/economy');
 assert.equal(Object.keys(economy.purchases).length,1);
 assert.equal(Object.values(economy.ledger).filter(row=>row.type==='purchase').length,1);
 assert.ok([admin.uid,player.uid].every(uid=>economyBalance(economy,uid)>=0));
 // Same account, two devices, enough points for one purchase only.
 await databaseRequest('lan/economy',{method:'PUT',data:{...fixture.lan.economy,catalog:{...fixture.lan.economy.catalog,choice:{...fixture.lan.economy.catalog.choice,stock:0}}},owner:true});
 const accountPair=await Promise.allSettled([run(admin,command('buy',{itemId:'choice',quantity:1,expectedPrice:300}),0),run(admin,command('buy',{itemId:'choice',quantity:1,expectedPrice:300}),1)]);
 assert.equal(accountPair.filter(row=>row.status==='fulfilled').length,1);
 economy=await stores[0].get('lan/economy');assert.equal(economyBalance(economy,admin.uid),100);
 // Retrying the same purchase through another server instance returns its receipt.
 await databaseRequest('lan/economy',{method:'PUT',data:fixture.lan.economy,owner:true});
 const repeated=command('buy',{itemId:'choice',quantity:1,expectedPrice:300},'same-purchase');
 const attempts=await Promise.all(Array.from({length:20},(_,i)=>run(admin,repeated,i%2)));
 assert.equal(attempts.filter(row=>!row.replayed).length,1);
 assert.equal(Object.keys((await stores[0].get('lan/economy')).purchases).length,1);
 await assert.rejects(()=>run(admin,{...repeated,payload:{...repeated.payload,quantity:2}}),/autre contenu/);
 await assert.rejects(()=>run(player,command('buy',{itemId:'choice',quantity:1,expectedPrice:1})),/prix a changé/);
 // Reservations and purchase contend on the same authoritative state.
 await databaseRequest('lan/economy',{method:'PUT',data:fixture.lan.economy,owner:true});
 const duel=await run(admin,command('duel-create',{opponentUid:player.uid,game:'Jeu fictif',wager:250}));
 await assert.rejects(()=>run(admin,command('buy',{itemId:'choice',quantity:1,expectedPrice:300})),/solde disponible/);
 await run(player,command('duel-answer',{duelId:duel.duelId,accepted:true}));
 await assert.rejects(()=>run(player,command('buy',{itemId:'choice',quantity:1,expectedPrice:300})),/solde disponible/);
 const settlement=await Promise.allSettled([run(admin,command('duel-finish',{duelId:duel.duelId,winnerUid:player.uid}),0),run(other,command('duel-finish',{duelId:duel.duelId,winnerUid:admin.uid}),1)]);
 assert.equal(settlement.filter(row=>row.status==='fulfilled').length,1);
 economy=await stores[0].get('lan/economy');
 assert.equal(Object.values(economy.ledger).filter(row=>row.refId===duel.duelId).length,3);
 assert.equal(economyBalance(economy,admin.uid)+economyBalance(economy,player.uid),800);
 assert.equal(availablePoints(economy,admin.uid),economyBalance(economy,admin.uid));
 // Two accepted trades cannot transfer the same card twice.
 const tcg={currentSet:'set',sets:{set:{name:'Set fictif',ts:1,cards:{one:{name:'Carte test',rarity:'common'}}}},packs:{pack:{uid:player.uid,setId:'set',status:'opened',sealedAt:1,openedAt:2}}};
 const firstCard=tcgReplay(tcg).cards[0].id;
 tcg.trades={a:{fromUid:player.uid,toUid:admin.uid,offer:firstCard,request:'',status:'pending',ts:3},b:{fromUid:player.uid,toUid:other.uid,offer:firstCard,request:'',status:'pending',ts:4}};
 await databaseRequest('lan/tcg',{method:'PUT',data:tcg,owner:true});
 const exchanges=await Promise.allSettled([run(admin,command('trade-resolve',{tradeId:'a',status:'accepted'}),0),run(other,command('trade-resolve',{tradeId:'b',status:'accepted'}),1)]);
 assert.equal(exchanges.filter(row=>row.status==='fulfilled').length,1);
 const finalTcg=await stores[0].get('lan/tcg');
 assert.equal(tcgReplay(finalTcg).applied.size,1);
 const direct = [
  ['lan/economy/purchases/forged', {itemId:'choice',uid:player.uid,price:0,status:'granted',ts:1}],
  ['lan/economy/duels/forged', {challengerUid:player.uid,opponentUid:admin.uid,game:'test',wager:1,status:'accepted',createdAt:1}],
  ['lan/economy/ledger/forged', {uid:player.uid,delta:1000,type:'grant',ts:1}],
  ['lan/tcg/trades/forged', {fromUid:player.uid,toUid:admin.uid,offer:firstCard,request:'',status:'accepted',ts:1}]
 ];
 for(const [relative,data] of direct) for(const actor of [admin,player]) assert.equal((await databaseRequest(relative,{method:'PUT',data,token:actor.token})).status,401,relative);
 await assert.rejects(()=>run(player,command('adjust',{uid:player.uid,delta:100,reason:'forged'})),/maître du jeu/);
 const correction=await run(admin,command('adjust',{uid:player.uid,delta:10,reason:'Correction documentée'}));
 assert.ok(correction.adjustmentId);
 // A booster receipt keeps its set even when the catalogue rotates before sealing.
 await databaseRequest('lan/economy',{method:'PUT',data:{...fixture.lan.economy,catalog:{pack:{name:'Booster',kind:'pack',price:100,active:true}}},owner:true});
 await databaseRequest('lan/tcg/currentSet',{method:'PUT',data:'set',owner:true});
 const bought=await run(player,command('buy',{itemId:'pack',quantity:1,expectedPrice:100}));
 const receipt=(await stores[0].get('lan/economy/purchases'))[bought.purchaseIds[0]];assert.equal(receipt.setId,'set');
 await databaseRequest('lan/tcg/currentSet',{method:'PUT',data:'next-set',owner:true});
 const sealed={uid:player.uid,setId:receipt.setId,status:'sealed',sealedAt:{'.sv':'timestamp'},origin:'shop',label:'Booster'};
 assert.equal((await databaseRequest('lan/tcg/packs/'+bought.purchaseIds[0],{method:'PUT',data:sealed,token:player.token})).status,200);
 const report={at:new Date().toISOString(),instances:2,limitedStock:true,sameAccountBalance:true,purchaseReplays:20,singleDebitAndReceipt:true,wagerReservation:true,singleDuelSettlement:true,exclusiveCardOwnership:true,identityVerifiedWithAuthEmulator:true,directFinancialWritesDenied:true,loggedCorrections:true,purchasedSetPreserved:true};
 fs.writeFileSync(path.join(__dirname,'../.local/g1/eng04-commerce-report.json'),JSON.stringify(report,null,2));
 console.log(JSON.stringify(report));
})().catch(error=>{console.error(error);process.exitCode=1;});
