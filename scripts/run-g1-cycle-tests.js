'use strict';
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
process.env.PLAYWRIGHT_BROWSERS_PATH = path.join(root, '.local', 'tools', 'playwright');
const { chromium } = require('@playwright/test');
const { startTestServer } = require('./lib/test-server');
const { makeLan } = require('./fixtures/lan');
const { databaseRequest, signInUser } = require('./lib/emulator');
const reportRoot = path.join(root, '.local', 'g1');
const baseline = process.env.LAN_G1_BASELINE === '1';

(async () => {
    fs.mkdirSync(reportRoot, { recursive: true });
    const admin = await signInUser('g1-admin'), player = await signInUser('g1-player');
    const server = await startTestServer({ emulator: true });
    const browser = await chromium.launch({ headless: true });
    const results = [];
    async function open(mode, scenario = {}) {
        const context = await browser.newContext({ viewport: mode === 'mobile' ? { width: 390, height: 844 } : { width: 1440, height: 1000 }, reducedMotion: 'reduce', serviceWorkers: 'block' });
        const page = await context.newPage();
        page.setDefaultTimeout(12000);
        const errors = [], api = { calls: 0, status: scenario.status || 200, games: scenario.games || [], delay: scenario.name ? 1600 : 0 };
        page.on('pageerror', e => errors.push(e.message));
        page.on('console',message=>{if(message.type()==='error')console.log('BROWSER',message.text());});
        if (scenario.cache) await page.addInitScript(cache => localStorage.setItem('lan-demain:gamepass:v1', JSON.stringify(cache)), scenario.cache);
        await page.addInitScript(() => {
            const ids = new Set(), appIds = new Set(), set = window.setInterval, clear = window.clearInterval;
            window.setInterval = function (...args) {
                const caller = new Error().stack.split('\n')[2] || '';
                const id = set.apply(this, args); ids.add(id);
                if (/\/(runtime|mobile|newScript)\.js/.test(caller)) appIds.add(id);
                return id;
            };
            window.clearInterval = function (id) { ids.delete(id); appIds.delete(id); return clear.call(this, id); };
            window.__g1Intervals = () => [...ids];
            window.__g1AppIntervals = () => [...appIds];
            const Native = window.WebSocket;
            window.WebSocket = class extends Native {
                constructor(url, protocols) {
                    const target = new URL(url);
                    if (target.hostname !== '127.0.0.1' || target.port !== '9000') throw Error('External WebSocket forbidden.');
                    super(url, protocols);
                }
            };
        });
        await page.route('**/*', async route => {
            const request = route.request(), url = new URL(request.url());
            if (url.origin === server.origin && url.pathname === '/api/steam-library' && api.steamReply) {
                if (api.steamDelay) await new Promise(resolve => setTimeout(resolve, api.steamDelay));
                return route.fulfill({ contentType: 'application/json', body: JSON.stringify(api.steamReply) }).catch(() => {});
            }
            if (url.origin === server.origin && url.pathname === '/api/gamepass-catalog') {
                api.calls++;
                if (api.delay) await new Promise(resolve => setTimeout(resolve, api.delay));
                return route.fulfill({ status: api.status, contentType: 'application/json', body: JSON.stringify({ games: api.games }) }).catch(() => {});
            }
            const sdk = /^\/firebasejs\/8\.10\.1\/(firebase-(?:app|auth|database)\.js)$/.exec(url.pathname);
            if (url.hostname === 'www.gstatic.com' && sdk) return route.fulfill({ contentType: 'application/javascript', path: path.join(root, '.local', 'vendor', sdk[1]) });
            if ([server.origin, 'http://127.0.0.1:9000', 'http://127.0.0.1:9099'].includes(url.origin)) return route.continue();
            if (request.resourceType() === 'stylesheet') return route.fulfill({ contentType: 'text/css', body: '' });
            if (request.resourceType() === 'image') return route.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"/>' });
            return route.abort('blockedbyclient');
        });
        await page.goto(server.origin + (mode === 'mobile' ? '/m.html' : '/desktop.html'));
        await page.waitForFunction(() => typeof firebase !== 'undefined' && firebase.apps.length === 1);
        async function login(user = admin) {
            await page.evaluate(async ({ email, password }) => firebase.auth().signInWithEmailAndPassword(email, password), user);
            await page.waitForFunction(mode => mode === 'mobile'
                ? typeof state !== 'undefined' && state.ready && !!state.user && state.settings.lanName === 'LAN de test G0'
                : document.getElementById('app-container')?.style.display === 'block' && window.__g0Subscriptions().length >= 20, mode);
            await page.waitForTimeout(200);
        }
        const sample = () => page.evaluate(() => ({ listeners: window.__g0Subscriptions(), intervals: window.__g1Intervals(), appIntervals: window.__g1AppIntervals() }));
        return { context, page, api, errors, login, sample };
    }
    try {
        const fixture=makeLan({admin:admin.uid,player:player.uid});
        await databaseRequest('',{method:'PUT',data:fixture,owner:true});
        const desktop=await open('desktop'),mobile=await open('mobile');
        try {
            await desktop.login(player);await mobile.login(player);
            await desktop.page.locator('#desktop-preparation').click();
            await mobile.page.getByRole('button',{name:/Préparer ma LAN/}).click();
            const dl=desktop.page.locator('.lan-preparation'),ml=mobile.page.locator('.lan-preparation');
            await dl.getByRole('status').filter({hasText:/éléments prêts/}).waitFor();
            await ml.getByRole('status').filter({hasText:/éléments prêts/}).waitFor();
            await ml.getByRole('textbox',{name:'Nouvel élément'}).fill('Ne pas perdre cette saisie');
            await dl.getByText('Comptes et connexions vérifiés',{exact:true}).locator('..').getByRole('checkbox').check();
            await ml.getByText('Comptes et connexions vérifiés',{exact:true}).locator('..').getByRole('checkbox').waitFor({state:'visible'});
            await mobile.page.waitForFunction(()=>[...document.querySelectorAll('.lan-check-row')].some(row=>row.textContent.includes('Comptes et connexions')&&row.querySelector('input').checked));
            assert.equal(await ml.getByRole('textbox',{name:'Nouvel élément'}).inputValue(),'Ne pas perdre cette saisie');
            await Promise.all([
                dl.getByText('Mises à jour terminées',{exact:true}).locator('..').getByRole('checkbox').check(),
                ml.getByText('Arrivée confirmée',{exact:true}).locator('..').getByRole('checkbox').check()
            ]);
            await mobile.page.waitForFunction(()=>[...document.querySelectorAll('.lan-check-row')].some(row=>row.textContent.includes('Mises à jour terminées')&&row.querySelector('input').checked));
            await desktop.page.waitForFunction(()=>[...document.querySelectorAll('.lan-check-row')].some(row=>row.textContent.includes('Arrivée confirmée')&&row.querySelector('input').checked));
            const collective=ml.locator('.lan-check-row').filter({hasText:'Réseau et connexion testés'});
            await collective.getByRole('button',{name:/Responsable/}).click();
            await collective.getByRole('combobox').selectOption(player.uid);
            await collective.getByRole('checkbox').check();
            await ml.getByRole('textbox',{name:'Nouvel élément'}).fill('Manette de secours');await ml.getByRole('button',{name:'Ajouter',exact:true}).click();
            await dl.getByText('Manette de secours',{exact:true}).waitFor();
            for(const [mode,client]of [['desktop',desktop],['mobile',mobile]]){
                assert.deepEqual(client.errors,[]);
                await client.page.screenshot({path:path.join(reportRoot,mode+'-eng06-checklist.png')});
            }
            await dl.getByRole('button',{name:'Fermer',exact:true}).click();await ml.getByRole('button',{name:'Fermer',exact:true}).click();
            const personal=(await databaseRequest('lan/checklists/g0-round/personal/'+player.uid,{owner:true})).body;
            assert.equal(personal.accounts.done,true);assert.equal(personal.updates.done,true);assert.equal(personal.arrival.done,true);
            // Another player cannot change private checks or an assigned collective task.
            const stranger=await signInUser('g1-checklist-stranger');
            const entry={label:'Comptes et connexions vérifiés',done:false,updatedAt:{'.sv':'timestamp'},updatedBy:stranger.uid};
            assert.equal((await databaseRequest('lan/checklists/g0-round/personal/'+player.uid+'/accounts',{method:'PUT',data:entry,token:stranger.token})).status,401);
            assert.equal((await databaseRequest('lan/checklists/g0-round/collective/network',{method:'PATCH',data:{done:false,updatedBy:stranger.uid,updatedAt:{'.sv':'timestamp'}},token:stranger.token})).status,401);
            await databaseRequest('lan/checklistTemplates/personal/cable',{method:'PUT',data:{label:'Câble réseau de secours'},token:admin.token});
            // Clôture réelle via le bouton mobile de l’admin.
            await mobile.page.evaluate(()=>firebase.auth().signOut());
            await mobile.page.waitForFunction(()=>state.user===null);
            try { await mobile.login(admin); } catch(error) { console.log(await mobile.page.evaluate(()=>({user:state.user?.uid,ready:state.ready,name:state.settings.lanName,settingsReady:state.settingsReady,sub:window.__g0Subscriptions()})),mobile.errors);console.log(await databaseRequest('lan/settings',{owner:true}));throw error; }
            await mobile.page.evaluate(()=>goto('admin'));
            await mobile.page.locator('#m-finish-lan').click();
            const closed=mobile.page.waitForResponse(r=>r.url().endsWith('/api/commands'));
            await mobile.page.locator('#m-sheet').getByRole('button',{name:'Clôturer',exact:true}).click();
            const response=await closed;assert.equal(response.status(),200,JSON.stringify(await response.json()));
            await mobile.page.evaluate(()=>goto('bilan'));
            try { await mobile.page.locator('#m-recap .lan-archive-details summary').click(); } catch(error) {console.log(await mobile.page.evaluate(()=>({settings:state.settings,historyKeys:Object.keys(state.history),snap:mobileRecapSnapshot(),screen:currentScreen,recap:document.querySelector('#m-recap').textContent.slice(0,100)})));throw error;}
            const snapshot=(await databaseRequest('lan/history/g0-round/snapshot',{owner:true})).body;
            assert.ok(snapshot.checklist.personal[player.uid].accounts.done);
            await mobile.page.locator('#m-recap .lan-archive-details').getByRole('heading',{name:'Les joueurs',exact:true}).waitFor();
            const before=await mobile.page.locator('#m-recap').innerText();
            await databaseRequest('lan/users/'+player.uid+'/name',{method:'PUT',data:'Nom changé après clôture',owner:true});
            await mobile.page.waitForTimeout(250);
            assert.equal(await mobile.page.locator('#m-recap .lan-archive-details').evaluate(e=>e.open),true, 'A live profile update must preserve the open archive');
            await mobile.page.waitForTimeout(50);
            assert.equal(await mobile.page.locator('#m-recap').innerText(),before);
            await mobile.page.screenshot({path:path.join(reportRoot,'mobile-eng05-recap.png')});
            await desktop.page.locator('#recap-archive-details summary').click();
            await desktop.page.screenshot({path:path.join(reportRoot,'desktop-eng05-recap.png')});
            assert.equal((await databaseRequest('lan/checklists/g0-round/personal/'+player.uid+'/accounts',{method:'PUT',data:{...entry,updatedBy:player.uid},token:player.token})).status,401);
            await mobile.page.evaluate(()=>goto('admin'));
            await mobile.page.locator('#m-new-lan-name').fill('LAN G1 suivante');await mobile.page.locator('#m-new-lan').click();
            const next=mobile.page.waitForResponse(r=>r.url().endsWith('/api/commands'));
            await mobile.page.locator('#m-sheet').getByRole('button',{name:'Démarrer',exact:true}).click();
            const nextResponse=await next;assert.equal(nextResponse.status(),200,JSON.stringify(await nextResponse.json()));
            await desktop.page.locator('#desktop-preparation').click();
            await dl.getByText('Câble réseau de secours',{exact:true}).waitFor();
            assert.equal(await dl.getByText('Comptes et connexions vérifiés',{exact:true}).locator('..').getByRole('checkbox').isChecked(),false);
            assert.equal(await dl.getByText('Manette de secours',{exact:true}).count(),0);
            assert.deepEqual((await databaseRequest('lan/history/g0-round/snapshot',{owner:true})).body,snapshot);
            await dl.getByRole('button',{name:'Fermer',exact:true}).click();
            await mobile.page.evaluate(()=>goto('admin'));
            const lock=mobile.page.waitForResponse(r=>r.url().endsWith('/api/commands'));
            await mobile.page.locator('#m-toggle-voting').click();assert.equal((await lock).status(),200);
            await mobile.page.evaluate(()=>goto('soiree'));await mobile.page.getByRole('button',{name:/Préparer ma LAN/}).click();
            await ml.getByRole('button',{name:'Démarrer la LAN',exact:true}).waitFor();
            assert.equal(await ml.getByRole('button',{name:'Démarrer la LAN',exact:true}).isDisabled(),false);
            const launched=mobile.page.waitForResponse(r=>r.url().endsWith('/api/commands'));
            await ml.getByRole('button',{name:'Démarrer la LAN',exact:true}).click();assert.equal((await launched).status(),200);
            assert.equal((await databaseRequest('lan/settings/phase',{owner:true})).body,'active');
            assert.deepEqual(desktop.errors,[]);assert.deepEqual(mobile.errors,[]);
            results.push({twoRealClients:true,concurrentDifferentItems:true,inputPreserved:true,ownerRightsEnforced:true,collectiveAssignment:true,mobileCloseAndNewLan:true,immutableRecapNames:true,templatesOnlyNextLan:true,readyToActiveWithUncheckedItems:true});
        }finally{await desktop.context.close();await mobile.context.close();}
        fs.writeFileSync(path.join(reportRoot,'eng05-06-browser-report.json'),JSON.stringify({at:new Date().toISOString(),results},null,2));
        console.log(JSON.stringify(results));
    } finally { await browser.close(); await server.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
