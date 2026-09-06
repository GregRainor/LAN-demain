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
        for (const mode of ['desktop','mobile']) {
            const fixture = makeLan({ admin:admin.uid, player:player.uid });
            fixture.lan.economy.ledger.player={uid:player.uid,delta:400,type:'grant',ts:1};
            await databaseRequest('',{method:'PUT',data:fixture,owner:true});
            const client=await open(mode);
            try {
                await client.login(player);
                const page=client.page;
                if(mode==='mobile') await page.evaluate(()=>goto('boutique'));
                else await page.locator('[data-desktop-target="lan-boutique"]').first().click();
                const selector=mode==='mobile'?'#m-shop-list .m-sitem':'#shop-catalog .shop-item';
                await page.locator(selector).filter({hasText:'Choisir le prochain jeu'}).getByRole('button',{name:/Acheter|Prendre|Choisir|150/}).first().click();
                const confirmation=page.waitForResponse(response=>response.url().endsWith('/api/commands'));
                if(mode==='desktop') await page.locator('#quantity-go').click();
                else await page.locator('#m-sheet').getByRole('button',{name:/Acheter/}).click();
                const response=await confirmation;
                assert.equal(response.status(),200,JSON.stringify(await response.json()));
                const economy=(await databaseRequest('lan/economy',{owner:true})).body;
                assert.equal(Object.values(economy.purchases).filter(row=>row.uid===player.uid).length,1);
                assert.equal(Object.values(economy.ledger).filter(row=>row.uid===player.uid && row.type==='purchase').length,1);
                assert.equal(require('../core.js').economyBalance(economy,player.uid),250);
                assert.deepEqual(client.errors,[]);
                results.push({mode,realButtonToAuthenticatedHttpToDatabase:true,receiptAndDebit:true,balance:250,errors:client.errors});
                console.log(JSON.stringify(results.at(-1)));
                await page.screenshot({path:path.join(reportRoot,mode+'-eng04-shop.png')});
            } finally { await client.context.close(); }
        }
        fs.writeFileSync(path.join(reportRoot,'eng04-browser-report.json'),JSON.stringify({at:new Date().toISOString(),results},null,2));
    } finally { await browser.close(); await server.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
