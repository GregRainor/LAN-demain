'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { startTestServer } = require('./lib/test-server');
const originalFetch = global.fetch;

(async () => {
    const savedSteamKey = process.env.STEAM_API_KEY;
    process.env.STEAM_API_KEY = 'local-test-key';
    let emptySteam = false, privateSteam = false;
    let upstreamCalls = 0;
    const upstreamHosts = [];
    global.fetch = async (input, init) => {
        const url = new URL(typeof input === 'string' ? input : input.url || input.href);
        if (url.hostname === '127.0.0.1') return originalFetch(input, init);
        upstreamCalls++;
        upstreamHosts.push(url.hostname);
        if (url.hostname === 'api.steampowered.com') {
            const data = url.pathname.includes('GetOwnedGames')
                ? { response: privateSteam ? {} : emptySteam ? { game_count: 0 } : { game_count: 1, games: [{ appid: 42, name: 'Fixture Steam Game' }] } }
                : { response: { players: [{ personaname: 'Fixture Player' }] } };
            return Response.json(data);
        }
        if (url.hostname === 'catalog.gamepass.com') {
            return new Response('[]', { status: 200, headers: { 'Content-Type': 'application/json' } });
        }
        throw new Error('External traffic is disabled in the HTTP/API test.');
    };
    const server = await startTestServer({ apiMode: 'real' });
    const errors = [];
    server.server.on('testError', error => errors.push(error.message));
    try {
        const desktop = await fetch(server.origin + '/');
        assert.equal(desktop.status, 200);
        assert((await desktop.text()).includes('newScript.js?v='));
        const mobile = await fetch(server.origin + '/', { headers: { 'user-agent': 'Android Mobile' } });
        assert((await mobile.text()).includes('mobile.js?v='));
        const manifest = await (await fetch(server.origin + '/build-manifest.json')).json();
        for (const row of manifest.files) {
            const response = await fetch(server.origin + '/' + row.path);
            assert.equal(response.status, 200, row.path);
            assert.equal((await response.arrayBuffer()).byteLength, row.bytes, row.path);
            assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
        }
        for (const resource of [
            '/database.rules.json', '/config.example.js', '/build-config.js',
            '/docs/plans/2026-09-lancement/02-securite.md', '/scripts/verify-http.js',
            '/.env', '/.git/config', '/api/steam-library.js', '/api/not-a-function'
        ]) assert.equal((await fetch(server.origin + resource, { redirect: 'manual' })).status, 404, resource);
        for (const resource of ['/api/_guard.js', '/package.json']) {
            const response = await fetch(server.origin + resource, { redirect: 'manual' });
            assert.equal(response.status, 302); assert.equal(response.headers.get('location'), '/');
        }
        const rejected = await fetch(server.origin + '/api/gamepass-catalog', { headers: { origin: 'https://untrusted.example' } });
        assert.equal(rejected.status, 403);
        assert.equal(upstreamCalls, 0, 'Rejected origins must not consume an upstream call.');
        const accepted = await fetch(server.origin + '/api/gamepass-catalog', { headers: { origin: 'https://lan-demain.vercel.app' } });
        assert.equal(accepted.status, 200);
        assert.deepEqual(await accepted.json(), { games: [], count: 0 });
        assert.equal(upstreamCalls, 1);
        const steamUrl = server.origin + '/api/steam-library?profile=76561198000000999';
        const steamHeaders = { origin: 'https://lan-demain.vercel.app' };
        const cachedSteam = await fetch(steamUrl, { headers: steamHeaders });
        assert.match(cachedSteam.headers.get('cache-control'), /s-maxage=3600/);
        assert.equal((await cachedSteam.json()).games[0].name, 'Fixture Steam Game');
        const freshSteam = await fetch(steamUrl + '&refresh=1', { headers: steamHeaders });
        assert.equal(freshSteam.headers.get('cache-control'), 'no-store');
        emptySteam = true;
        const empty = await (await fetch(steamUrl + '&refresh=1', { headers: steamHeaders })).json();
        assert.equal(empty.privateProfile, false); assert.deepEqual(empty.games, []);
        privateSteam = true;
        const hidden = await (await fetch(steamUrl + '&refresh=1', { headers: steamHeaders })).json();
        assert.equal(hidden.privateProfile, true);
        if (savedSteamKey === undefined) delete process.env.STEAM_API_KEY; else process.env.STEAM_API_KEY = savedSteamKey;
        assert.deepEqual(errors, []);
        const report = {
            kind: 'local-http-and-real-handler-with-mocked-upstream',
            buildId: server.buildId, publicAssetsChecked: manifest.files.length,
            privatePathsRejected: 9, upstreamHostsMocked: upstreamHosts,
            rootDesktopMobileRouting: true, sourcesServedAsStatic: false,
            limitations: ['Local adapter smoke test; Vercel packaging and a deployed URL remain separate verification.']
        };
        const reportRoot = path.resolve(__dirname, '..', '.local', 'g0');
        fs.mkdirSync(reportRoot, { recursive: true });
        fs.writeFileSync(path.join(reportRoot, 'http-report.json'), JSON.stringify(report, null, 2) + '\n');
        console.log(JSON.stringify(report, null, 2));
    } finally { await server.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; }).finally(() => { global.fetch = originalFetch; });
