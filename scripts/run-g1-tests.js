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
                api.steamCalls = (api.steamCalls || 0) + 1;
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
            fixture.lan.steamLibraries = {};
            assert.equal((await databaseRequest('', { method: 'PUT', data: fixture, owner: true })).status, 200);
            const env = await open(mode);
            try {
                await env.login();
                if (mode === 'mobile') {
                    await env.page.evaluate(() => {
                        window.__g1LibraryCalls = 0;
                        const original = renderLibraries;
                        renderLibraries = (...args) => {
                            if (++window.__g1LibraryCalls > 50) return; // A failing build must not hang the test renderer.
                            return original(...args);
                        };
                        goto('biblio');
                    });
                }
                await env.page.waitForTimeout(350);
                const empty = { mode, scenario: 'empty-library', gamepassCalls: env.api.calls, renderCalls: mode === 'mobile' ? await env.page.evaluate(() => window.__g1LibraryCalls) : null, errors: env.errors };
                results.push(empty); console.log(JSON.stringify(empty));
                if (!baseline) {
                    assert.equal(empty.gamepassCalls, 0, 'No Game Pass subscriber needs no catalog request.');
                    if (mode === 'mobile') assert(empty.renderCalls < 10, 'An empty library must not recurse through fulfilled promises.');
                    assert.deepEqual(env.errors, []);
                }
            } finally { await env.context.close(); }

            if (!baseline) for (const scenario of [
                { name: 'catalog-ready', status: 200, games: [{ id: 'g1', name: 'Deep Rock Galactic' }, { name: 'Game Pass Exclusive' }], expected: 'ready', calls: 1 },
                { name: 'catalog-empty', status: 200, games: [], expected: 'empty', calls: 1 },
                { name: 'catalog-without-steam-games', noSteamGames: true, status: 200, games: [{ name: 'Game Pass Exclusive' }], expected: 'ready', calls: 1 },
                { name: 'catalog-error', status: 503, games: [], expected: 'error', calls: 1 },
                { name: 'cached-empty', cache: { ts: Date.now(), games: [] }, expected: 'empty', calls: 0 },
                { name: 'expired-cache', cache: { ts: Date.now() - 172800000, games: [] }, status: 200, games: [{ name: 'Fresh Game' }], expected: 'ready', calls: 1 }
            ]) {
                const data = makeLan({ admin: admin.uid, player: player.uid });
                Object.values(data.lan.steamLibraries).forEach(lib => { lib.gamepass = true; if (scenario.noSteamGames) lib.games = []; });
                assert.equal((await databaseRequest('', { method: 'PUT', data, owner: true })).status, 200);
                const catalog = await open(mode, scenario);
                try {
                    await catalog.login();
                    if (mode === 'mobile') {
                        await catalog.page.locator('[data-goto="plus"]').first().click();
                        await catalog.page.locator('[data-goto="biblio"]').click();
                    } else {
                        await catalog.page.locator('[data-desktop-destination="games"]').click();
                        await catalog.page.locator('[data-desktop-target="lan-library"]').click();
                    }
                    const statusSelector = mode === 'mobile' ? '#m-gamepass-status' : '#lan-library .js-gamepass-status';
                    const searchSelector = mode === 'mobile' ? '#m-biblio-search' : '#lan-library .js-library-search';
                    const listSelector = mode === 'mobile' ? '#m-biblio-list' : '#lan-library .js-library-list';
                    if (scenario.calls) await catalog.page.waitForFunction(selector => document.querySelector(selector)?.dataset.state === 'loading', statusSelector);
                    await catalog.page.locator(searchSelector).fill('zzzz-no-game');
                    await catalog.page.waitForFunction(({ selector, expected }) => document.querySelector(selector)?.dataset.state === expected, { selector: statusSelector, expected: scenario.expected });
                    assert.equal(await catalog.page.locator(searchSelector).inputValue(), 'zzzz-no-game', 'Catalog completion preserves search input.');
                    await catalog.page.waitForTimeout(150);
                    assert.equal(catalog.api.calls, scenario.calls);
                    assert((await catalog.page.locator(listSelector).innerText()).includes('Aucun'), 'No search result remains a navigable empty state.');
                    await catalog.page.locator(searchSelector).fill('');
                    if (scenario.name === 'catalog-ready' || scenario.noSteamGames) {
                        assert((await catalog.page.locator(listSelector).innerText()).includes('Game Pass Exclusive'));
                    }
                    if (scenario.expected === 'error') {
                        assert.equal(await catalog.page.evaluate(() => localStorage.getItem('lan-demain:gamepass:v1')), null, 'An API error must not cache an empty success.');
                        catalog.api.status = 200; catalog.api.games = [{ name: 'Recovered Game' }]; catalog.api.delay = 0;
                        await catalog.page.locator(statusSelector).getByRole('button', { name: 'Réessayer Game Pass' }).click();
                        await catalog.page.waitForFunction(selector => document.querySelector(selector)?.dataset.state === 'ready', statusSelector);
                        assert.equal(catalog.api.calls, 2);
                        assert((await catalog.page.locator(listSelector).innerText()).includes('Recovered Game'));
                    }
                    assert.deepEqual(catalog.errors, []);
                    const record = { mode, scenario: scenario.name, finalState: await catalog.page.locator(statusSelector).getAttribute('data-state'), apiCalls: catalog.api.calls, searchPreserved: true, errors: catalog.errors };
                    results.push(record); console.log(JSON.stringify(record));
                    if (scenario.name === 'catalog-ready') await catalog.page.screenshot({ path: path.join(reportRoot, mode + '-library.png') });
                } finally { await catalog.context.close(); }
            }

            if (!baseline) {
                const importFixture = makeLan({ admin: admin.uid, player: player.uid });
                assert.equal((await databaseRequest('', { method: 'PUT', data: importFixture, owner: true })).status, 200);
                const importing = await open(mode);
                const steamId = '76561198000000999';
                try {
                    await importing.login();
                    if (mode === 'mobile') {
                        await importing.page.locator('[data-goto="plus"]').first().click();
                        await importing.page.locator('[data-goto="biblio"]').click();
                    } else {
                        await importing.page.locator('[data-desktop-destination="games"]').click();
                        await importing.page.locator('[data-desktop-target="lan-library"]').click();
                    }
                    await importing.page.locator(mode === 'mobile' ? '[data-screen="biblio"] .lan-library-manager > summary' : '#lan-library .lan-library-manager > summary').click();
                    await importing.page.locator(mode === 'mobile' ? '[data-screen="biblio"] .lan-library-manager > details > summary' : '#lan-library .link-steam > summary').click();
                    importing.api.steamReply = { steamId, personaName: 'Imported Fixture', gameCount: 1, games: [{ name: 'Imported Game', appId: 123, playtimeMinutes: 0 }] };
                    const input = importing.page.locator(mode === 'mobile' ? '#m-steam-input' : '#lan-library .js-steam-input');
                    const button = importing.page.locator(mode === 'mobile' ? '#m-steam-link' : '#lan-library .js-steam-add');
                    await input.fill(steamId); await button.click();
                    await importing.page.waitForFunction(({ mode, steamId }) => mode === 'mobile'
                        ? !!state.libraries[steamId]
                        : document.querySelector('#lan-library .js-linked-libraries')?.textContent.includes('Imported Fixture'), { mode, steamId });
                    const saved = await databaseRequest('lan/steamLibraries/' + steamId, { owner: true });
                    assert.equal(saved.body.addedBy, admin.uid, 'A current-session import must still succeed.');
                    const libraryPath = 'lan/steamLibraries/' + steamId;
                    await databaseRequest(libraryPath + '/gamepass', { method: 'PUT', data: true, owner: true });
                    importing.api.steamReply.games = [{ name: 'Refreshed Game', appId: 124, playtimeMinutes: 0 }];
                    const refreshButton = importing.page.locator((mode === 'mobile' ? '' : '#lan-library ') + '[data-steam-refresh="' + steamId + '"]');
                    const refreshed = importing.page.waitForResponse(response => response.url().includes('refresh=1'));
                    await refreshButton.click(); await refreshed;
                    await importing.page.waitForFunction(({ mode }) => (document.querySelector(mode === 'mobile' ? '#m-biblio-list' : '#lan-library')?.textContent || '').includes('Refreshed Game'), { mode });
                    let updated = await databaseRequest(libraryPath, { owner: true });
                    assert.equal(updated.body.gamepass, true); assert.equal(updated.body.addedBy, admin.uid);
                    // A second import must also preserve Game Pass.
                    await input.fill(steamId); await button.click();
                    await importing.page.waitForTimeout(300);
                    updated = await databaseRequest(libraryPath, { owner: true }); assert.equal(updated.body.gamepass, true);
                    // Expiry triggers one automatic refresh on the database snapshot.
                    importing.api.steamReply.games = [{ name: 'Automatic Game', appId: 125, playtimeMinutes: 0 }];
                    await databaseRequest(libraryPath + '/updatedAt', { method: 'PUT', data: 1, owner: true });
                    await importing.page.waitForFunction(({ mode }) => (document.querySelector(mode === 'mobile' ? '#m-biblio-list' : '#lan-library')?.textContent || '').includes('Automatic Game'), { mode });
                    updated = await databaseRequest(libraryPath, { owner: true }); assert.equal(updated.body.gamepass, true); assert(updated.body.updatedAt > 1);
                    importing.api.steamReply.privateProfile = true;
                    await refreshButton.click(); await importing.page.waitForTimeout(350);
                    updated = await databaseRequest(libraryPath, { owner: true }); assert.equal(updated.body.games[0].name, 'Automatic Game');
                    importing.api.steamReply.privateProfile = false;
                    await importing.page.screenshot({ path: path.join(reportRoot, mode + '-steam-refresh.png') });

                    assert.equal((await databaseRequest('lan/steamLibraries/' + steamId, { method: 'DELETE', owner: true })).status, 200);
                    importing.api.steamDelay = 1400;
                    await input.fill(steamId);
                    const requested = importing.page.waitForRequest(request => request.url().includes('/api/steam-library?'));
                    await button.click(); await requested;
                    await importing.page.evaluate(() => firebase.auth().signOut());
                    await importing.login(player);
                    await importing.page.waitForTimeout(1500);
                    assert.equal((await databaseRequest('lan/steamLibraries/' + steamId, { owner: true })).body, null, 'A response started in an old session cannot write under the new account.');
                    assert.deepEqual(importing.errors, []);
                    const record = { mode, scenario: 'in-flight-steam-import', currentSessionImportPassed: true, staleSessionWritePrevented: true, manualRefresh: true, automaticRefresh: true, gamepassPreserved: true, privateLibraryPreserved: true };
                    results.push(record); console.log(JSON.stringify(record));
                } finally { await importing.context.close(); }
            }

            const populated = makeLan({ admin: admin.uid, player: player.uid });
            assert.equal((await databaseRequest('', { method: 'PUT', data: populated, owner: true })).status, 200);
            const session = await open(mode);
            try {
                await session.login();
                const first = await session.sample(), cycles = [];
                for (let i = 0; i < (baseline ? 2 : 10); i++) {
                    await session.page.evaluate(() => firebase.auth().signOut());
                    await session.page.waitForFunction(mode => mode === 'mobile' ? !state.user : document.getElementById('app-container').style.display === 'none', mode);
                    const signedOut = await session.sample();
                    await session.login(i % 2 ? admin : player);
                    cycles.push({ signedOut, signedIn: await session.sample() });
                }
                const record = { mode, scenario: 'auth-cycles', first, cycles, errors: session.errors };
                results.push(record);
                console.log(JSON.stringify({ mode, scenario: record.scenario, first: { listeners: first.listeners.length, intervals: first.intervals.length }, last: { listeners: cycles.at(-1).signedIn.listeners.length, intervals: cycles.at(-1).signedIn.intervals.length }, signedOutListeners: cycles.at(-1).signedOut.listeners.length, errors: session.errors }));
                if (!baseline) {
                    for (const cycle of cycles) {
                        assert.equal(cycle.signedOut.listeners.length, 0, 'Sign-out must detach every Firebase value listener.');
                        assert.equal(cycle.signedOut.appIntervals.length, 0, 'No interval from the previous session survives sign-out.');
                        assert.equal(cycle.signedIn.listeners.length, first.listeners.length);
                        assert.equal(cycle.signedIn.appIntervals.length, first.appIntervals.length);
                        assert.ok(cycle.signedIn.intervals.length <= first.intervals.length, 'SDK transport timers may stop while reconnecting; total resources must not grow.');
                    }
                    await session.page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true })));
                    const paused = await session.sample();
                    assert.equal(paused.listeners.length, 0);
                    assert.equal(paused.appIntervals.length, 0);
                    await session.page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })));
                    await session.page.waitForFunction(count => window.__g0Subscriptions().length === count, first.listeners.length);
                    // Registered listeners can precede the first data delivery after pageshow.
                    // Disconnect only after the resumed UI has actually finished loading.
                    if (mode === 'mobile') await session.page.waitForFunction(() => state.ready && getComputedStyle(document.getElementById('m-content')).visibility === 'visible');
                    const resumed = await session.sample();
                    assert.equal(resumed.appIntervals.length, first.appIntervals.length);
                    // Exercise the real logout button while RTDB is offline.
                    await session.page.evaluate(() => firebase.database().goOffline());
                    if (mode === 'mobile') {
                        await session.page.locator('[data-goto="plus"]').first().click();
                        await session.page.locator('#m-logout').click();
                    } else await session.page.locator('#logout-btn').click();
                    await session.page.waitForFunction(() => firebase.auth().currentUser === null, undefined, { timeout: 3000 });
                    const offlineLogout = await session.sample();
                    assert.equal(offlineLogout.listeners.length, 0);
                    assert.equal(offlineLogout.appIntervals.length, 0);
                    record.pageCacheResume = true;
                    record.offlineLogout = true;
                    assert.deepEqual(session.errors, []);
                }
            } finally { await session.context.close(); }
        }
    } finally {
        fs.writeFileSync(path.join(reportRoot, baseline ? 'before-eng02.json' : 'eng02-browser-report.json'), JSON.stringify({ createdAt: new Date().toISOString(), baseline, results }, null, 2) + '\n');
        await browser.close(); await server.close();
    }
})().catch(error => { console.error(error); process.exitCode = 1; });
