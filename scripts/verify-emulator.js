'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { makeLan } = require('./fixtures/lan');
const { databaseRequest, signInUser } = require('./lib/emulator');
const reportRoot = path.resolve(__dirname, '..', '.local', 'g0');

(async () => {
    const started = Date.now();
    const admin = await signInUser('g0-admin');
    const player = await signInUser('g0-player');
    const outsider = await signInUser('g0-outsider');
    const fixture = makeLan({ admin: admin.uid, player: player.uid });
    fixture.lan.history.previous['.priority'] = 7;
    assert.equal((await databaseRequest('', { method: 'PUT', data: fixture, owner: true })).status, 200);
    const source = await databaseRequest('', { owner: true, exportFormat: true });
    assert.equal(source.status, 200);

    fs.mkdirSync(reportRoot, { recursive: true });
    const snapshotPath = path.join(reportRoot, 'synthetic-snapshot.json');
    fs.writeFileSync(snapshotPath, JSON.stringify(source.body, null, 2) + '\n');
    const snapshotBytes = fs.readFileSync(snapshotPath);
    const snapshot = JSON.parse(snapshotBytes.toString('utf8'));
    const restoreStarted = Date.now();
    const restoredNamespace = 'demo-lan-demain-restored';
    assert.equal((await databaseRequest('', { namespace: restoredNamespace, method: 'PUT', data: snapshot, owner: true })).status, 200);
    const restored = await databaseRequest('', { namespace: restoredNamespace, owner: true, exportFormat: true });
    assert.equal(restored.status, 200);
    assert.deepEqual(restored.body, source.body);
    assert.equal(Object.keys(restored.body.lan.history.previous.standings).length, 2);
    assert.equal(restored.body.lan.history.previous['.priority'], 7);
    assert.equal(restored.body.lan.tcg.resetAt, fixture.lan.tcg.resetAt);
    const restoreMs = Date.now() - restoreStarted;

    const anonymous = await databaseRequest('lan/settings');
    assert.equal(anonymous.status, 401, 'Anonymous settings read must be rejected by the actual rules.');
    const ownRead = await databaseRequest('lan/settings', { token: player.token });
    assert.equal(ownRead.status, 200, 'An authenticated player can read the current settings.');
    const promotion = await databaseRequest('lan/roles/' + player.uid, { method: 'PUT', data: 'admin', token: player.token });
    assert.equal(promotion.status, 401, 'A regular player cannot promote their own role.');
    const settingsWrite = await databaseRequest('lan/settings/lanName', { method: 'PUT', data: 'Member tampering', token: player.token });
    assert.equal(settingsWrite.status, 401, 'A regular player cannot change administrative settings.');
    const adminWrite = await databaseRequest('lan/settings/lanName', { method: 'PUT', data: 'LAN fictive administrée', token: admin.token });
    assert.equal(adminWrite.status, 200, 'The fixture admin role is applied by the real rules.');
    // Record the current exposure without enshrining it as a desired contract:
    // SEC-01 will later make this a strict denial assertion.
    const outsiderRead = await databaseRequest('lan/settings', { token: outsider.token });
    assert([200, 401].includes(outsiderRead.status));
    const rulesPath = path.resolve(__dirname, '..', 'database.rules.json');
    const report = {
        kind: 'synthetic-emulator-only', createdAt: new Date().toISOString(),
        rulesSha256: crypto.createHash('sha256').update(fs.readFileSync(rulesPath)).digest('hex'),
        snapshotSha256: crypto.createHash('sha256').update(snapshotBytes).digest('hex'),
        snapshotBytes: snapshotBytes.length,
        restoreDeepEqual: true, restoreMs, totalMs: Date.now() - started,
        checks: { anonymousReadDenied: true, playerReadAllowed: true, selfPromotionDenied: true, playerSettingsWriteDenied: true, adminSettingsWriteAllowed: true },
        observations: { authenticatedNonMemberReadStatus: outsiderRead.status },
        limitations: ['Fictional data only; this is not a backup of production.', 'Rules loaded from the working tree; published Firebase rules were not inspected.']
    };
    fs.writeFileSync(path.join(reportRoot, 'emulator-report.json'), JSON.stringify(report, null, 2) + '\n');
    console.log(JSON.stringify(report, null, 2));
})().catch(error => { console.error(error); process.exitCode = 1; });
