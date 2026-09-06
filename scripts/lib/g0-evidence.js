'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

function readG0Evidence(root) {
    const read = name => JSON.parse(fs.readFileSync(path.join(root, name), 'utf8'));
    const hash = name => crypto.createHash('sha256').update(fs.readFileSync(path.join(root, name))).digest('hex');
    let publishedRulesCompared = false, productionBackupVerified = false;
    try {
        const comparison = read('.local/g0/published-rules-comparison.json');
        publishedRulesCompared = comparison.kind === 'operator-supplied-published-rules-comparison'
            && comparison.structuralEqual === true && comparison.differenceCount === 0
            && comparison.localFileSha256 === hash('database.rules.json');
    } catch { /* Evidence absent, unreadable or stale stays pending. */ }
    try {
        const source = read('.local/g0/real-backup-evidence.json');
        const restore = read('.local/g0/real-restore-report.json');
        productionBackupVerified = source.kind === 'operator-confirmed-console-export'
            && restore.kind === 'export-restored-to-loopback-emulator'
            && restore.sourceType === 'operator-provided-unverified'
            && restore.restoreStoredTreeEqual === true
            && source.snapshotSha256 === restore.snapshotSha256
            && source.snapshotSha256 === hash('.local/private/rtdb-g0.json');
    } catch { /* Fictional restore reports alone cannot close G0. */ }
    return {
        publishedRulesCompared, productionBackupVerified,
        requiredExternalEvidence: [
            ...productionBackupVerified ? [] : ['Export of the real RTDB and restoration verification.'],
            ...publishedRulesCompared ? [] : ['Identification and comparison of actually published Firebase rules.']
        ]
    };
}
module.exports = { readG0Evidence };
