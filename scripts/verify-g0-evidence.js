'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const { test } = require('node:test');
const { readG0Evidence } = require('./lib/g0-evidence');

test('G0 needs matching real-export provenance and restore evidence; synthetic or stale evidence stays pending', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'lan-g0-evidence-'));
    const write = (name, value) => {
        const file = path.join(root, name);
        fs.mkdirSync(path.dirname(file), { recursive: true });
        fs.writeFileSync(file, JSON.stringify(value));
    };
    const hash = name => crypto.createHash('sha256').update(fs.readFileSync(path.join(root, name))).digest('hex');
    try {
        assert.equal(readG0Evidence(root).requiredExternalEvidence.length, 2);
        write('database.rules.json', { rules: { '.read': false } });
        write('.local/g0/published-rules-comparison.json', {
            kind: 'operator-supplied-published-rules-comparison', structuralEqual: true,
            differenceCount: 0, localFileSha256: hash('database.rules.json')
        });
        write('.local/private/rtdb-g0.json', { lan: { test: true } });
        const snapshotSha256 = hash('.local/private/rtdb-g0.json');
        write('.local/g0/real-backup-evidence.json', { kind: 'operator-confirmed-console-export', snapshotSha256 });
        const restore = { kind: 'export-restored-to-loopback-emulator', sourceType: 'synthetic', restoreStoredTreeEqual: true, snapshotSha256 };
        write('.local/g0/real-restore-report.json', restore);
        assert.equal(readG0Evidence(root).productionBackupVerified, false);
        write('.local/g0/real-restore-report.json', { ...restore, sourceType: 'operator-provided-unverified' });
        assert.deepEqual(readG0Evidence(root).requiredExternalEvidence, []);
        write('.local/private/rtdb-g0.json', { lan: { changed: true } });
        assert.equal(readG0Evidence(root).productionBackupVerified, false);
        write('database.rules.json', { rules: { '.read': true } });
        assert.equal(readG0Evidence(root).publishedRulesCompared, false);
    } finally {
        const resolved = fs.realpathSync(root);
        assert.equal(path.dirname(resolved), fs.realpathSync(os.tmpdir()));
        assert(path.basename(resolved).startsWith('lan-g0-evidence-'));
        fs.rmSync(resolved, { recursive: true });
    }
});
