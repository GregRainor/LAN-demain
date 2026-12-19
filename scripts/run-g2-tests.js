'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');process.env.PLAYWRIGHT_BROWSERS_PATH=path.join(root,'.local/tools/playwright');
const {chromium}=require('@playwright/test');const {startTestServer}=require('./lib/test-server');const {makeLan}=require('./fixtures/lan');const {databaseRequest,signInUser}=require('./lib/emulator');
const output=path.join(root,'.local/g2/application');
(async()=>{
fs.mkdirSync(output,{recursive:true});const admin=await signInUser('g1-admin'),player=await signInUser('g1-player');const fixture=makeLan({admin:admin.uid,player:player.uid});
fixture.lan.economy.ledger.player={uid:player.uid,delta:500,type:'challenge',ts:Date.now()};fixture.lan.claims.granted={...fixture.lan.claims.pending,status:'granted',title:'Victoire précédente'};
assert.equal((await databaseRequest('',{method:'PUT',data:fixture,owner:true})).status,200);
const server=await startTestServer({emulator:true}),browser=await chromium.launch({headless:true});const results=[];
try{for(const mobile of [false,true]){
const context=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1440,height:1000},hasTouch:mobile,serviceWorkers:'block',reducedMotion:'no-preference'}),page=await context.newPage();page.setDefaultTimeout(10000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.addInitScript(()=>{const Native=window.WebSocket;window.WebSocket=class extends Native{constructor(url,protocols){const target=new URL(url);if(target.hostname!=='127.0.0.1'||target.port!=='9000')throw Error('External WebSocket forbidden.');super(url,protocols);}};});
await page.route('**/*',async route=>{const url=new URL(route.request().url());
const sdk=/^\/firebasejs\/8\.10\.1\/(firebase-(?:app|auth|database)\.js)$/.exec(url.pathname);
if(url.hostname==='www.gstatic.com'&&sdk)return route.fulfill({contentType:'application/javascript',path:path.join(root,'.local/vendor',sdk[1])});
if(url.origin===server.origin&&/^\/(?:newScript|mobile)\.js$/.test(url.pathname))return route.fulfill({contentType:'application/javascript',body:fs.readFileSync(path.join(root,'dist',url.pathname.slice(1)),'utf8').replace('/* @lan-entry-controller */','{const create=LanBooster.create;LanBooster.create=options=>{window.__g2Booster=create(options);return window.__g2Booster;};}')});
if([server.origin,'http://127.0.0.1:9000','http://127.0.0.1:9099'].includes(url.origin))return route.continue();
if(['fonts.googleapis.com','fonts.gstatic.com'].includes(url.hostname))return route.continue();
if(route.request().resourceType()==='image')return route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="460" height="600"><defs><linearGradient id="a" x2="1" y2="1"><stop stop-color="#164559"/><stop offset=".6" stop-color="#162333"/><stop offset="1" stop-color="#957e52"/></linearGradient></defs><rect width="460" height="600" fill="url(#a)"/><path d="M0 430 200 150 330 360 460 200V600H0" fill="#163738"/><circle cx="340" cy="110" r="45" fill="#f2d5a0"/></svg>'});
return route.abort('blockedbyclient');});
await page.goto(server.origin+(mobile?'/m.html':'/desktop.html'));await page.waitForFunction(()=>typeof firebase!=='undefined'&&firebase.apps.length===1);
await page.evaluate(async user=>firebase.auth().signInWithEmailAndPassword(user.email,user.password),admin);
await page.waitForFunction(mobile=>mobile?typeof state!=='undefined'&&state.ready&&!!state.user:document.getElementById('app-container')?.style.display==='block'&&window.__g0Subscriptions().length>=20,mobile);
await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(300);
const mode=mobile?'mobile':'desktop';async function go(screen){if(mobile)await page.evaluate(screen=>goto(screen),screen);else { if(screen==='biblio')await page.locator('.desktop-nav__item[data-desktop-destination="games"]').click(); await page.locator('[data-desktop-target="'+({soiree:'lan-dashboard',defis:'lan-defis',boutique:'lan-boutique',cartes:'lan-tcg',biblio:'lan-library'}[screen])+'"]').first().click(); } await page.waitForTimeout(500);}
await go('soiree');await page.screenshot({path:path.join(output,mode+'-soiree.png')});
await go('defis');await page.getByRole('tab',{name:/À valider/}).click();assert.equal(await page.locator(mobile?'#m-claims-queue':'#claims-queue').isVisible(),true);
await page.getByRole('tab',{name:/À relever/}).click();assert.equal(await page.locator(mobile?'#m-exercise-types':'#exercise-types').isVisible(),false);
assert.ok((await page.getByRole('tab',{name:/À relever/}).boundingBox()).height<=60);await page.waitForTimeout(350);await page.screenshot({path:path.join(output,mode+'-defis.png')});
await go('boutique');assert.equal(await page.locator(mobile?'#m-shop-list':'#shop-catalog').isVisible(),true);assert.equal(await page.locator(mobile?'#m-duels':'#shop-duels').isVisible(),false);
await page.getByRole('tab',{name:'Duels',exact:true}).click();assert.equal(await page.locator(mobile?'#m-duels':'#shop-duels').isVisible(),true);
await page.getByRole('tab',{name:'Catalogue',exact:true}).click();await page.waitForTimeout(350);await page.screenshot({path:path.join(output,mode+'-boutique.png')});
await go('biblio');const manager=page.locator('.lan-library-manager:visible');await manager.locator(':scope > summary').click();assert.equal(await manager.locator('[data-steam-refresh]').count(),1);await page.screenshot({path:path.join(output,mode+'-bibliotheques.png')});
// Width and overflow checks across every principal view; real movement and headings stay usable.
const widths=mobile?[320,390,768,844]:[320,390,720,768,1024,1440];const layouts=[];
for(const width of widths){await page.setViewportSize({width,height:width===844?390:844});for(const screen of ['defis','boutique','biblio']){await go(screen);const box=await page.evaluate(mobile=>{const main=document.querySelector(mobile?'#m-content':'.desktop-stage');return {page:document.documentElement.scrollWidth,viewport:innerWidth,main:main.scrollWidth,client:main.clientWidth};},mobile);assert.ok(box.page<=width+1,JSON.stringify({mode,width,screen,box}));assert.ok(box.main<=box.client+1,JSON.stringify({mode,width,screen,box}));layouts.push({width,screen,...box});}}
await page.setViewportSize(mobile?{width:390,height:844}:{width:1440,height:1000});
// The test captures the real controller at creation, with real app card builders, without exposing a debug API in shipped code.
const start=()=>page.evaluate(()=>{const rarities=['common','uncommon','rare','epic','showcase','signature'];window.__g2Cards=Array.from({length:14},(_,i)=>({gameKey:'fixture-'+i,name:['Deep Rock Galactic','Rocket League','Valheim'][i%3],appId:[548430,252950,892970][i%3],rarity:rarities[i===13?5:Math.floor(i/3)],foil:i%3===1,owner:firebase.auth().currentUser.uid,lineage:[firebase.auth().currentUser.uid]}));return window.__g2Booster.start({sealedAt:Date.now()},window.__g2Cards,new Set(),{label:'La nuit des joueurs'});});
const prefix=mobile?'m-reveal-':'reveal-',overlay=mobile?'#m-reveal':'#pack-reveal-overlay';
await start();await page.screenshot({path:path.join(output,mode+'-booster-sceau.png')});
const pack=page.locator('#'+prefix+'pack'),box=await pack.boundingBox();await page.mouse.move(box.x+box.width*.4,box.y+box.height*.4);await page.mouse.down();await page.mouse.move(box.x+box.width*.58,box.y+box.height*.4,{steps:4});await page.mouse.up();assert.equal(await page.locator(overlay).getAttribute('data-reveal-phase'),'pack');
await page.locator('#'+prefix+'next').click();await page.keyboard.press('Space');await page.waitForTimeout(100);assert.equal(await page.locator(overlay).getAttribute('data-reveal-phase'),'cards');
await page.locator('#'+prefix+'stage').click();await page.waitForFunction(p=>(document.getElementById(p+'seal').innerText||'').startsWith('2 / 14'),prefix);assert.match(await page.locator('#'+prefix+'seal').innerText(),/^2 \/ 14/);
await page.waitForTimeout(350);await page.screenshot({path:path.join(output,mode+'-booster-carte.png')});
await page.evaluate(prefix=>{for(let i=0;i<6;i++)document.getElementById(prefix+'next').click();},prefix);await page.locator('#'+prefix+'all').click();assert.equal(await page.locator('#'+prefix+'spread > article').count(),14);
await page.waitForTimeout(450);await page.screenshot({path:path.join(output,mode+'-booster-planche.png')});
await page.locator('#'+prefix+'spread > article').first().press('Enter');assert.equal(await page.locator(mobile?'#m-sheet':'#card-modal').isVisible(),true);await page.keyboard.press('Escape');assert.equal(await page.locator(overlay).isVisible(),true);
await page.keyboard.press('Escape');assert.equal(await page.locator(overlay).isVisible(),false);await page.waitForTimeout(500);assert.equal(await page.locator('#'+prefix+'flip > article').count(),0);
await start();await page.emulateMedia({reducedMotion:'reduce'});await page.locator('#'+prefix+'all').click();assert.equal(await page.locator('#'+prefix+'spread > article').count(),14);await page.locator('#'+prefix+'next').click();assert.equal(await page.locator(overlay).isVisible(),false);
assert.equal(await page.evaluate(()=>document.documentElement.dataset.lanMotion),'off');
// Stable local failure feedback keeps the real balance unchanged.
await go('boutique');
const failureRoute=route=>route.fulfill({status:503,contentType:'application/json',body:JSON.stringify({error:'Service temporairement indisponible. Réessaie.'})});
await page.route('**/api/commands',failureRoute);
await page.locator(mobile?'#m-shop-list [data-buy-item="choice"]':'#shop-catalog [data-buy-item="choice"]').click();
if(mobile)await page.locator('#m-sheet').getByRole('button',{name:/Acheter/}).click();else await page.locator('#quantity-go').click();
await page.locator('[data-feedback="purchase"][data-state="error"]').waitFor();
assert.equal(require('../core').economyBalance((await databaseRequest('lan/economy',{owner:true})).body,admin.uid),400);
await page.unroute('**/api/commands',failureRoute);await page.keyboard.press('Escape');
await page.evaluate(()=>{LanUI.toast(document.getElementById('m-toasts')||document.getElementById('toast-container'),'Erreur utile','error',!!document.getElementById('m-app'));for(let i=0;i<5;i++)LanUI.toast(document.getElementById('m-toasts')||document.getElementById('toast-container'),'Succès '+i,'success',!!document.getElementById('m-app'));});
assert.equal(await page.locator('.lan-toast').count(),2);assert.match(await page.locator('.lan-toast.error').innerText(),/Erreur utile/);
await page.evaluate(async()=>firebase.auth().signOut());await page.evaluate(async user=>firebase.auth().signInWithEmailAndPassword(user.email,user.password),player);await page.waitForTimeout(600);await go('defis');assert.equal(await page.getByRole('tab',{name:/À valider/}).count(),0);await page.getByRole('tab',{name:/Mes demandes/}).click();assert.match(await page.locator(mobile?'#m-myclaims':'#myclaims-list').innerText(),/validé/);
await page.emulateMedia({reducedMotion:'no-preference'});
if(mobile)await page.evaluate(()=>goto('plus'));
await page.locator('.lan-preferences > summary').click();
const soundBefore=await page.evaluate(()=>Sfx.isEnabled());await page.locator('select[data-lan-motion]').selectOption('discreet');
assert.equal(await page.evaluate(()=>document.documentElement.dataset.lanMotion),'discreet');assert.equal(await page.evaluate(()=>Sfx.isEnabled()),soundBefore);
await page.reload();await page.waitForFunction(()=>typeof LanUI!=='undefined');assert.equal(await page.evaluate(()=>document.documentElement.dataset.lanMotion),'discreet');
assert.deepEqual(errors,[]);results.push({mode,layouts,errors,booster:{cards:14,rapidInput:true,partialSwipe:true,keyboard:true,inspect:true,reduced:true,preferencePersisted:true,soundIndependent:true,failedPurchasePreservedBalance:true,toastBurstBounded:true},fonts:await page.evaluate(()=>({outfit:document.fonts.check('16px Outfit'),playfair:document.fonts.check('16px "Playfair Display"')}))});console.log(JSON.stringify(results.at(-1)));await context.close();
}fs.writeFileSync(path.join(output,'report.json'),JSON.stringify({at:new Date().toISOString(),results},null,2));}finally{await browser.close();await server.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
