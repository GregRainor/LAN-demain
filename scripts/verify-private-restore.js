'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { isDeepStrictEqual } = require('node:util');
const { readRestoreInput } = require('./lib/snapshot');
const { assertEmulatorEnvironment, databaseRequest } = require('./lib/emulator');

// Realtime Database may return dense numeric children as arrays. Compare the
// stored tree, preserving priorities, instead of that JSON presentation choice.
function storedTree(value) {
    if (!value || typeof value !== 'object') return value;
    const entries = Object.entries(value).map(([name, child]) => [name, storedTree(child)])
        .filter(([, child]) => child !== null);
    return entries.length ? Object.fromEntries(entries) : null;
}

(async () => {
    assertEmulatorEnvironment();
    const input = process.env.LAN_G0_SNAPSHOT;
    if (!input) throw new Error('Set LAN_G0_SNAPSHOT to a .json export or encrypted .lansnapshot path.');
    const bytes = fs.readFileSync(path.resolve(input));
    const { data, snapshotFormat } = readRestoreInput(bytes, path.extname(input).toLowerCase(), process.env.LAN_SNAPSHOT_PASSPHRASE);
    const namespace = 'demo-lan-demain-private-restore';
    const started = Date.now();
    let restoredDataWritten = false;
    try {
        const write = await databaseRequest('', { namespace, method: 'PUT', data, owner: true });
        if (write.status !== 200) throw new Error('Local restore write failed with status ' + write.status);
        restoredDataWritten = true;
        const restored = await databaseRequest('', { namespace, owner: true, exportFormat: true });
        if (restored.status !== 200) throw new Error('Local restore read failed with status ' + restored.status);
        // Never emit an assertion diff containing private player data.
        if (!isDeepStrictEqual(storedTree(restored.body), storedTree(data))) throw new Error('The restored database tree differs from the source export.');
        const report = {
            kind: 'export-restored-to-loopback-emulator',
            sourceType: process.env.LAN_G0_SOURCE_TYPE === 'synthetic' ? 'synthetic' : 'operator-provided-unverified',
            createdAt: new Date().toISOString(), restoreStoredTreeEqual: true,
            restoreMs: Date.now() - started,
            snapshotFormat, snapshotSha256: crypto.createHash('sha256').update(bytes).digest('hex'),
            limitations: ['The source export date, origin and completeness must be checked separately.', 'No Firebase Authentication accounts or hosted media are restored by a Realtime Database JSON export.']
        };
        const directory = path.resolve(__dirname, '..', '.local', 'private');
        fs.mkdirSync(directory, { recursive: true, mode: 0o700 });
        fs.writeFileSync(path.join(directory, 'restore-report.json'), JSON.stringify(report, null, 2) + '\n', { mode: 0o600 });
    } finally {
        // Clear only the dedicated loopback namespace, also after a comparison
        // failure. The wrapper shuts down the emulators when this script exits.
        if (restoredDataWritten) {
            const clear = await databaseRequest('', { namespace, method: 'DELETE', owner: true });
            if (clear.status !== 200) throw new Error('Could not clear the private restore namespace.');
        }
    }
    console.log('Snapshot restored and compared successfully in the loopback emulator; report contains no player data.');
})().catch(error => { console.error(error.message); process.exitCode = 1; });
