'use strict';
const assert = require('node:assert/strict');
const { test } = require('node:test');
const { createGamepassCatalog, createSessionScope } = require('../runtime');
const response = (games, status = 200) => ({ ok: status === 200, json: async () => ({ games }) });
const store = value => {
    let saved = value;
    return { getItem: () => saved, setItem: (_, next) => { saved = next; }, value: () => saved };
};

test('concurrent demand shares one request; valid empty results are cached until expiry', async () => {
    let finish, calls = 0, now = 1000;
    const storage = store(null), transitions = [];
    const service = createGamepassCatalog({ now: () => now, ttl: 50, storage, fetcher: () => {
        calls++; return new Promise(resolve => { finish = resolve; });
    } });
    service.subscribe(value => transitions.push(value.status));
    const first = service.ensure(), second = service.ensure({ force: true });
    assert.equal(first, second);
    await Promise.resolve();
    assert.equal(calls, 1);
    finish(response([])); await first;
    assert.equal(service.state().status, 'empty');
    await service.ensure(); assert.equal(calls, 1);
    now += 51;
    const expired = service.ensure(); await Promise.resolve();
    assert.equal(calls, 2); finish(response([{ name: 'Deep Rock Galactic' }])); await expired;
    assert.deepEqual(transitions, ['loading', 'empty', 'loading', 'ready']);
    assert.equal(JSON.parse(storage.value()).games[0].name, 'Deep Rock Galactic');
});

test('an API failure preserves usable stale games and is retried only on explicit demand', async () => {
    let now = 1000, calls = 0, failing = true;
    const cached = JSON.stringify({ ts: now, games: [{ name: 'Known game' }] });
    const storage = store(cached);
    const service = createGamepassCatalog({ storage, now: () => now, ttl: 50, fetcher: async () => {
        calls++; return response([{ name: 'Fresh game' }], failing ? 503 : 200);
    } });
    now += 51;
    await service.ensure();
    assert.equal(service.state().status, 'error');
    assert.equal(service.state().games[0].name, 'Known game');
    assert.equal(storage.value(), cached);
    await service.ensure(); assert.equal(calls, 1);
    failing = false;
    await service.ensure({ force: true });
    assert.equal(calls, 2); assert.equal(service.state().status, 'ready');
});

test('bad caches are ignored, network schema failures are errors and storage denial is harmless', async () => {
    for (const cached of ['broken JSON', '{"games":[]}', '{"ts":999999,"games":[]}', '{"ts":10,"games":"bad"}']) {
        const service = createGamepassCatalog({ storage: store(cached), now: () => 20,
            fetcher: async () => ({ ok: true, json: async () => ({ games: false }) }) });
        assert.equal(service.state().status, 'idle');
        await service.ensure(); assert.equal(service.state().status, 'error');
    }
    const service = createGamepassCatalog({ storage: { getItem() { throw Error(); }, setItem() { throw Error(); } },
        fetcher: async () => response(['  Game Pass title  ']) });
    await service.ensure();
    assert.equal(service.state().status, 'ready');
    assert.equal(service.state().games[0].name, 'Game Pass title');
});

test('a stalled request times out and releases its slot for a manual retry', async () => {
    let calls = 0;
    const service = createGamepassCatalog({ timeoutMs: 15, fetcher: (_, { signal }) => {
        calls++;
        if (calls > 1) return Promise.resolve(response([]));
        return new Promise((_, reject) => signal.addEventListener('abort', () => reject(Error('aborted')), { once: true }));
    } });
    await service.ensure(); assert.equal(service.state().status, 'error');
    await service.ensure({ force: true }); assert.equal(service.state().status, 'empty');
});

test('session stop removes listeners, events and timers and invalidates late callbacks', async () => {
    const scope = createSessionScope(), target = new EventTarget();
    let refListener, detached = 0, calls = 0;
    const ref = { on(_, handler) { refListener = handler; }, off(_, handler) { if (handler === refListener) detached++; } };
    scope.start();
    scope.listen(ref, () => calls++);
    scope.on(target, 'update', () => calls++);
    scope.interval(() => calls++, 10);
    scope.timeout(() => calls++, 10);
    const late = scope.guard(() => calls++);
    scope.stop();
    refListener(); late(); target.dispatchEvent(new Event('update'));
    await new Promise(resolve => setTimeout(resolve, 25));
    assert.equal(calls, 0); assert.equal(detached, 1);
    scope.start(); late(); assert.equal(calls, 0);
    scope.guard(() => calls++)(); assert.equal(calls, 1);
    scope.stop();
});

test('renderer coalesces domains, defers hidden views and cancels session work', () => {
    const { createRenderer } = require('../runtime');
    const frames = new Map(); let id = 0, visible = false;
    const calls = [];
    const renderer = createRenderer({ frame: fn => { frames.set(++id, fn); return id; }, cancel: key => frames.delete(key) });
    renderer.add('wallet', ['economy', 'claims'], () => calls.push('wallet'));
    renderer.add('cards', ['tcg'], () => calls.push('cards'), () => visible);
    renderer.invalidate('economy'); renderer.invalidate('claims'); renderer.invalidate('tcg');
    assert.equal(frames.size, 1);
    renderer.reveal(); assert.deepEqual(calls, ['wallet']);
    assert.deepEqual(renderer.pendingKeys(), ['cards']);
    visible = true; renderer.reveal(); assert.deepEqual(calls, ['wallet', 'cards']);
    renderer.invalidate('claims'); renderer.stop();
    assert.equal(frames.size, 0); renderer.reveal(); assert.equal(calls.length, 2);
});

const { createSteamLibraryRefresh, steamLibraryRecord } = require('../runtime');
function steamHarness() {
    const id = '76561198000000999', user = { uid: 'owner', displayName: 'Owner' };
    let clock = 200000000, calls = 0, reply = { steamId: id, games: [{ name: 'New game' }], personaName: 'Steam name' };
    const libraries = { [id]: { addedBy: user.uid, gamepass: true, updatedAt: 1, games: [{ name: 'Old game' }] } };
    const session = createSessionScope(); session.start();
    let fetcher = async (url, options) => { assert(url.endsWith('&refresh=1')); assert.equal(options.cache, 'no-store'); return { ok: true, json: async () => reply }; };
    const service = createSteamLibraryRefresh({ session, getUser: () => user, getLibraries: () => libraries, stamp: clock, now: () => clock,
        fetcher: (...args) => { calls++; return fetcher(...args); },
        db: { ref: () => ({ transaction: async update => { const next = update(libraries[id] || null); if (next !== undefined) libraries[id] = next; return { committed: next !== undefined }; } }) } });
    return { id, user, libraries, session, service, calls: () => calls, setReply: value => reply = value, setFetcher: value => fetcher = value, advance: ms => clock += ms };
}
test('Steam automatically refreshes stale owned libraries once, preserves metadata and permits manual refresh', async () => {
    const h = steamHarness();
    await Promise.all([h.service.ensure(), h.service.ensure()]);
    assert.equal(h.calls(), 1); assert.equal(h.libraries[h.id].gamepass, true); assert.equal(h.libraries[h.id].addedBy, 'owner');
    assert.equal(h.libraries[h.id].games[0].name, 'New game');
    await h.service.ensure(); assert.equal(h.calls(), 1);
    await h.service.refresh(h.id, { force: true }); assert.equal(h.calls(), 2);
    h.libraries[h.id].addedBy = 'other'; h.advance(86400001);
    await h.service.ensure(); assert.equal(h.calls(), 2);
    h.session.stop();
});
test('Steam private/error responses preserve old games and automatic attempts back off', async () => {
    const h = steamHarness(); h.setReply({ privateProfile: true });
    await h.service.ensure(); await h.service.ensure(); assert.equal(h.calls(), 1);
    assert.equal(h.libraries[h.id].games[0].name, 'Old game'); assert.equal(h.libraries[h.id].updatedAt, 1);
    await assert.rejects(h.service.refresh(h.id, { force: true }), /privés/);
    h.advance(900001); await h.service.ensure(); assert.equal(h.calls(), 3); h.session.stop();
});
test('Steam late replies cannot resurrect a deleted library or write after sign-out', async () => {
    for (const action of ['delete', 'logout', 'newer']) {
        const h = steamHarness(); let finish;
        h.setFetcher(() => new Promise(resolve => { finish = resolve; }));
        const pending = h.service.refresh(h.id); await Promise.resolve();
        if (action === 'delete') delete h.libraries[h.id];
        if (action === 'logout') h.session.stop();
        if (action === 'newer') h.libraries[h.id].updatedAt = 100;
        finish({ ok: true, json: async () => ({ steamId: h.id, games: [{ name: 'Late game' }] }) });
        assert.equal(await pending, false);
        if (action === 'delete') assert.equal(h.libraries[h.id], undefined);
        else assert.equal(h.libraries[h.id].games[0].name, 'Old game');
        h.session.stop();
    }
});
test('Steam reimport retains owner and Game Pass; valid empty libraries can clear old games', () => {
    const data = { steamId: '76561198000000999', games: [] };
    const result = steamLibraryRecord(data, { gamepass: true, addedBy: 'original', addedByName: 'Original' }, { uid: 'admin' }, 123);
    assert.equal(result.gamepass, true); assert.equal(result.addedBy, 'original'); assert.deepEqual(result.games, []);
    assert.throws(() => steamLibraryRecord({ ...data, games: null }, null, { uid: 'user' }, 123), /invalide/);
});
