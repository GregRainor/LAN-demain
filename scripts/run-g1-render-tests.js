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
        for (const mode of ['desktop', 'mobile']) {
            const fixture = makeLan({ admin: admin.uid, player: player.uid });
            assert.equal((await databaseRequest('', { method: 'PUT', data: fixture, owner: true })).status, 200);
            const client = await open(mode);
            try {
                await client.login(player);
                const page = client.page;
                if (mode === 'mobile') await page.evaluate(() => goto('defis'));
                else await page.locator('[data-desktop-target="lan-defis"]').first().click();
                await page.waitForTimeout(200);
                await page.evaluate(() => window.__g0PrepareReplay(['lan/claims', 'lan/economy', 'lan/xp']));
                const replay = await page.evaluate(async mode => {
                    let renders = 0, mutations = 0;
                    const original = mode === 'mobile' ? renderAll : null;
                    if (original) renderAll = (...args) => { renders++; return original(...args); };
                    const observer = new MutationObserver(records => { mutations += records.length; });
                    observer.observe(document.body, { subtree: true, childList: true, attributes: true, characterData: true });
                    const errors = window.__g0Replay();
                    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
                    mutations += observer.takeRecords().length; observer.disconnect();
                    if (original) renderAll = original;
                    return { renders, mutations, errors };
                }, mode);
                assert.equal(replay.renders, 0); assert.ok(replay.mutations <= 72, 'At least 80% fewer mutations than the 363-record G0 baseline.');
                const cardSelector = mode === 'mobile' ? '#m-challenge-list .m-sitem' : '#challenge-list .shop-item';
                const card = page.locator(cardSelector).filter({ hasText: 'Le dernier survivant' });
                await card.getByRole('button', { name: "Je l'ai fait", exact: true }).click();
                const textarea = page.locator(mode === 'mobile' ? '#m-sheet textarea' : '#form-modal textarea');
                await textarea.fill('Mon brouillon reste intact');
                await textarea.focus();
                await page.evaluate(({ mode, selector }) => {
                    const cards = [...document.querySelectorAll(selector)];
                    window.__eng03Card = cards.find(node => node.textContent.includes('Le dernier survivant'));
                    window.__eng03Input = document.activeElement;
                    window.__eng03TcgCount = 0;
                    const original = tcgReplay;
                    tcgReplay = (...args) => { window.__eng03TcgCount++; return original(...args); };
                    window.__eng03Unrelated = 0;window.__validationLong=[];window.__validationStart=performance.now();new PerformanceObserver(list=>{for(const entry of list.getEntries())if(entry.startTime>=window.__validationStart&&entry.duration>50)window.__validationLong.push(entry.duration);}).observe({type:'longtask'});
                    const mount = document.getElementById(mode === 'mobile' ? 'm-history' : 'lan-library');
                    window.__eng03Observer = new MutationObserver(records => { window.__eng03Unrelated += records.length; });
                    if (!mount) throw Error('Missing observed unrelated view');
                    window.__eng03Observer.observe(mount, { childList: true, subtree: true, attributes: true });
                }, { mode, selector: cardSelector });
                // Three real snapshots from one authorized update by a second account.
                const update = require('../runtime').claimResolutionUpdate('pending', fixture.lan.claims.pending, 'granted', admin, { '.sv': 'timestamp' });
                assert.equal((await databaseRequest('', { method: 'PATCH', data: update, token: admin.token })).status, 200);
                await page.waitForTimeout(250);
                const state = await page.evaluate(() => ({
                    cardPreserved: window.__eng03Card.isConnected,
                    inputPreserved: document.activeElement === window.__eng03Input && window.__eng03Input.value === 'Mon brouillon reste intact',
                    tcgReplays: window.__eng03TcgCount, unrelatedMutations: window.__eng03Unrelated, longTasks:window.__validationLong
                }));
                assert.equal(state.cardPreserved, true); assert.equal(state.inputPreserved, true);
                assert.deepEqual(state.longTasks,[],'Validation must not create a long task over 50 ms');assert.equal(state.tcgReplays, 0); assert.equal(state.unrelatedMutations, 0);
                assert.deepEqual(client.errors, []);
                results.push({ mode, replay, concurrentValidation: state, errors: client.errors });
                console.log(JSON.stringify(results.at(-1)));
                await page.screenshot({ path: path.join(reportRoot, mode + '-eng03-form.png') });
            } finally { await client.context.close(); }
        }
        fs.writeFileSync(path.join(reportRoot, 'eng03-browser-report.json'), JSON.stringify({ at: new Date().toISOString(), results }, null, 2));
    } finally { await browser.close(); await server.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
