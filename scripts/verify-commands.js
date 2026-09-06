'use strict';
const fs = require('fs'), path = require('path'), assert = require('node:assert/strict');
const { databaseRequest, signInUser } = require('./lib/emulator');
const { makeLan } = require('./fixtures/lan');
const { claimQuote, claimResolutionUpdate, resolveClaim } = require('../runtime');
const stamp = { '.sv': 'timestamp' };
function client(user, { loseReply = false } = {}) {
    let writes = 0;
    return {
        get writes() { return writes; },
        ref(path = '') {
            return {
                async once() {
                    const result = await databaseRequest(path, { token: user.token });
                    if (result.status !== 200) throw Error('Read denied');
                    return { val: () => result.body };
                },
                async update(data) {
                    writes++;
                    const result = await databaseRequest(path, { method: 'PATCH', data, token: user.token });
                    if (result.status !== 200) throw Object.assign(Error('Write denied'), { code: 'PERMISSION_DENIED' });
                    if (loseReply) { loseReply = false; throw Error('Simulated lost acknowledgement'); }
                }
            };
        }
    };
}
(async () => {
    const admin = await signInUser('commands-admin'), second = await signInUser('commands-second'), player = await signInUser('commands-player');
    const fixture = makeLan({ admin: admin.uid, player: player.uid });
    fixture.lan.access.members[second.uid] = 'admin';
    await databaseRequest('', { method: 'PUT', data: fixture, owner: true });
    const claim = { ...fixture.lan.claims.pending, ...claimQuote(fixture.lan.challenges.team), ts: stamp };
    const putClaim = (id, data = claim) => databaseRequest('lan/claims/' + id, { method: 'PUT', data, token: player.token });
    assert.equal((await putClaim('race')).status, 200);
    assert.equal((await putClaim('forged', { ...claim, zl: 9999 })).status, 401);
    assert.equal((await putClaim('forged-version', { ...claim, rewardVersion: 10 })).status, 401);
    const clients = [client(admin), client(second), client(admin), client(second)];
    const all = await Promise.all(Array.from({ length: 20 }, (_, index) =>
        resolveClaim(clients[index % 4], 'race', 'granted', index % 2 ? second : admin, stamp)));
    const live = (await databaseRequest('lan', { owner: true })).body;
    const entries = Object.values(live.economy.ledger).filter(entry => entry.refId === 'race');
    const awards = Object.values(live.xp.awards).filter(entry => entry.refId === 'race');
    assert.equal(entries.length, 1); assert.equal(awards.length, 1);
    assert.equal(entries[0].delta, 100); assert.equal(awards[0].delta, 80);
    assert.equal(live.claims.race.status, 'granted');
    assert.equal(all.filter(result => !result.replayed).length, 1);
    const forbidden = [
        ['terminal-transition', '', 'PATCH', claimResolutionUpdate('race', live.claims.race, 'refused', admin, stamp)],
        ['delete-terminal', 'lan/claims/race', 'DELETE'],
        ['delete-parent', 'lan/claims', 'DELETE'],
        ['delete-ledger', 'lan/economy/ledger', 'DELETE'],
        ['delete-economy', 'lan/economy', 'DELETE'],
        ['delete-xp', 'lan/xp', 'DELETE'],
        ['random-credit-key', 'lan/economy/ledger/random-key', 'PUT', { ...entries[0] }],
        ['change-credit', 'lan/economy/ledger/claim__race/delta', 'PUT', 9000],
        ['change-award', 'lan/xp/awards/' + player.uid + '__claim__race/delta', 'PUT', 9000]
    ];
    for (const [name, relative, method, data] of forbidden) assert.equal((await databaseRequest(relative, { method, data, token: admin.token })).status, 401, name);
    assert.equal((await putClaim('invalid-payment')).status, 200);
    const invalid = claimResolutionUpdate('invalid-payment', claim, 'granted', admin, stamp);
    invalid['lan/economy/ledger/claim__invalid-payment'].delta = 1000;
    assert.equal((await databaseRequest('', { method: 'PATCH', data: invalid, token: admin.token })).status, 401);
    assert.equal((await databaseRequest('lan/claims/invalid-payment/status', { token: player.token })).body, 'pending');
    delete invalid['lan/economy/ledger/claim__invalid-payment'];
    assert.equal((await databaseRequest('', { method: 'PATCH', data: invalid, token: admin.token })).status, 401, 'Missing payment must reject status and XP atomically.');
    assert.equal((await putClaim('lost-response')).status, 200);
    const flaky = client(admin, { loseReply: true });
    assert.equal((await resolveClaim(flaky, 'lost-response', 'granted', admin, stamp)).replayed, true);
    await resolveClaim(flaky, 'lost-response', 'granted', admin, stamp);
    assert.equal(flaky.writes, 1);
    // A newer authorized challenge price never rewrites a previously quoted claim.
    assert.equal((await putClaim('old-quote')).status, 200);
    assert.equal((await databaseRequest('lan/challenges/team', { method: 'PATCH', token: admin.token, data: { zl: 150, xp: 90, updatedAt: stamp } })).status, 200);
    await resolveClaim(client(admin), 'old-quote', 'granted', admin, stamp);
    assert.equal((await databaseRequest('lan/economy/ledger/claim__old-quote/delta', { token: admin.token })).body, 100);
    const report = { at: new Date().toISOString(), twoAdmins: true, clients: 4, replays: 20, credits: entries.length, awards: awards.length, forbiddenCases: forbidden.map(row => row[0]), lostResponseRecovered: true, oldQuotePreserved: true, rules: 'working-tree' };
    fs.mkdirSync(path.join(__dirname, '../.local/g1'), { recursive: true });
    fs.writeFileSync(path.join(__dirname, '../.local/g1/eng04-claims-report.json'), JSON.stringify(report, null, 2));
    console.log(JSON.stringify(report));
})().catch(error => { console.error(error); process.exitCode = 1; });
