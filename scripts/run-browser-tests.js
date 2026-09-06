'use strict';

const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const root = path.resolve(__dirname, '..');
process.env.PLAYWRIGHT_BROWSERS_PATH = path.join(root, '.local', 'tools', 'playwright');
const { chromium } = require('@playwright/test');
const { startTestServer } = require('./lib/test-server');
const { makeLan } = require('./fixtures/lan');
const { databaseRequest, signInUser } = require('./lib/emulator');
const reportRoot = path.join(root, '.local', 'g0');

(async () => {
    const admin = await signInUser('g0-admin');
    const player = await signInUser('g0-player');
    const fixture = makeLan({ admin: admin.uid, player: player.uid });
    assert.equal((await databaseRequest('', { method: 'PUT', data: fixture, owner: true })).status, 200);
    fs.mkdirSync(reportRoot, { recursive: true });
    const testServer = await startTestServer({ emulator: true });
    const browser = await chromium.launch({ headless: true });
    const results = [];
    try {
        for (const mode of ['desktop', 'mobile']) {
            const viewport = mode === 'mobile' ? { width: 390, height: 844 } : { width: 1440, height: 1000 };
            const context = await browser.newContext({ viewport, reducedMotion: 'reduce', serviceWorkers: 'block' });
            const page = await context.newPage();
            page.setDefaultTimeout(12000);
            const errors = [], blockedHosts = new Set(), allowedOrigins = new Set([
                testServer.origin, 'http://127.0.0.1:9000', 'http://127.0.0.1:9099'
            ]);
            page.on('pageerror', error => errors.push(error.message));
            await page.addInitScript(() => {
                const intervals = new Set(), nativeSet = window.setInterval, nativeClear = window.clearInterval;
                window.setInterval = function (...args) { const id = nativeSet.apply(this, args); intervals.add(id); return id; };
                window.clearInterval = function (id) { intervals.delete(id); return nativeClear.call(this, id); };
                window.__g0Intervals = () => intervals.size;
                const NativeWebSocket = window.WebSocket;
                window.WebSocket = class extends NativeWebSocket {
                    constructor(url, protocols) {
                        const target = new URL(url);
                        if (target.hostname !== '127.0.0.1' || target.port !== '9000') {
                            throw new Error('External WebSocket blocked by G0 test harness.');
                        }
                        super(url, protocols);
                    }
                };
            });
            await page.route('**/*', async route => {
                const request = route.request(), url = new URL(request.url());
                const vendorMatch = /^\/firebasejs\/8\.10\.1\/(firebase-(?:app|auth|database)\.js)$/.exec(url.pathname);
                if (url.hostname === 'www.gstatic.com' && vendorMatch) {
                    return route.fulfill({ contentType: 'application/javascript', path: path.join(root, '.local', 'vendor', vendorMatch[1]) });
                }
                if (allowedOrigins.has(url.origin)) return route.continue();
                blockedHosts.add(url.hostname);
                if (request.resourceType() === 'stylesheet') return route.fulfill({ contentType: 'text/css', body: '' });
                if (request.resourceType() === 'image') return route.fulfill({
                    contentType: 'image/svg+xml',
                    body: '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"><rect width="32" height="32" fill="#333"/></svg>'
                });
                return route.abort('blockedbyclient');
            });
            try {
                await page.goto(testServer.origin + (mode === 'mobile' ? '/m.html' : '/desktop.html'), { waitUntil: 'load' });
                await page.waitForFunction(() => typeof firebase !== 'undefined' && firebase.apps.length === 1);
                await page.evaluate(async ({ email, password }) => {
                    await firebase.auth().signInWithEmailAndPassword(email, password);
                }, { email: admin.email, password: admin.password });
                if (mode === 'mobile') {
                    await page.waitForFunction(() => typeof state !== 'undefined' && state.ready && state.settings.lanName === 'LAN de test G0');
                } else {
                    await page.locator('#app-container').waitFor({ state: 'visible' });
                    await page.waitForFunction(() => document.getElementById('app-container')?.textContent.includes('Deep Rock Galactic'));
                }
                // Let initial subscriptions/animations settle before the baseline.
                await page.waitForTimeout(1500);
                let replay = null;
                if (mode === 'mobile') {
                    await page.evaluate(() => goto('defis'));
                    await page.waitForTimeout(150);
                    await page.evaluate(() => window.__g0PrepareReplay(['lan/claims', 'lan/economy', 'lan/xp']));
                    replay = await page.evaluate(() => {
                        let calls = 0;
                        const original = renderAll;
                        renderAll = function (...args) { calls++; return original.apply(this, args); };
                        const observer = new MutationObserver(() => {});
                        observer.observe(document.body, { childList: true, subtree: true });
                        const firstCard = document.querySelector('#m-challenge-list')?.firstElementChild;
                        const start = performance.now();
                        let replayErrors;
                        try { replayErrors = window.__g0Replay(); }
                        finally { renderAll = original; }
                        const result = {
                            kind: 'synthetic-replay-of-three-current-snapshots',
                            renderAllCalls: calls, mutationRecords: observer.takeRecords().length,
                            syncMs: Math.round((performance.now() - start) * 100) / 100,
                            firstChallengeNodePreserved: firstCard ? firstCard.isConnected : null,
                            replayErrors
                        };
                        observer.disconnect();
                        return result;
                    });
                }
                const measures = await page.evaluate(() => {
                    const entries = performance.getEntriesByType('resource');
                    const scripts = entries.filter(entry => entry.initiatorType === 'script');
                    return {
                        domNodes: document.querySelectorAll('*').length,
                        logicalFirebaseListeners: window.__g0Subscriptions?.().length ?? null,
                        activeIntervals: window.__g0Intervals(),
                        scriptResources: scripts.map(entry => ({ path: new URL(entry.name).pathname, encodedBytes: entry.encodedBodySize, decodedBytes: entry.decodedBodySize })),
                        horizontalOverflowPx: Math.max(0, document.documentElement.scrollWidth - window.innerWidth)
                    };
                });
                await page.screenshot({ path: path.join(reportRoot, mode + '-baseline.png'), fullPage: false });
                results.push({ mode, viewport, authenticated: true, loadedLanFixture: true, errors: [...new Set(errors)], blockedExternalHosts: [...blockedHosts].sort(), ...measures, replay });
                console.log(JSON.stringify({ mode, errors: [...new Set(errors)], logicalFirebaseListeners: measures.logicalFirebaseListeners, replay }));
            } catch (error) {
                console.error(JSON.stringify({ mode, pageErrors: [...new Set(errors)], failure: error.message }));
                await page.screenshot({ path: path.join(reportRoot, mode + '-failure.png') }).catch(() => {});
                throw error;
            } finally { await context.close(); }
        }
        const sourceHashes = Object.fromEntries(['mobile.js', 'newScript.js', 'core.js', 'database.rules.json'].map(name => [
            name, crypto.createHash('sha256').update(fs.readFileSync(path.join(root, name))).digest('hex')
        ]));
        const report = {
            kind: 'local-browser-emulator-baseline', createdAt: new Date().toISOString(),
            browser: browser.version(), buildId: testServer.buildId, sourceHashes, results,
            limitations: [
                'Desktop Chromium with two viewport sizes, not a physical phone.',
                'Firebase SDK bytes match production SRI but are served from a local cache.',
                'Fonts, remote images and third-party API payloads are replaced locally.',
                'Replay measures synthetic callbacks; it is not a real challenge command or a production benchmark.',
                'Observed pre-existing runtime errors remain for G1; baseline capture is not a clean bill of health.'
            ]
        };
        fs.writeFileSync(path.join(reportRoot, 'browser-report.json'), JSON.stringify(report, null, 2) + '\n');
        assert.equal(results.length, 2);
    } finally { await browser.close(); await testServer.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
