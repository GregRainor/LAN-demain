'use strict';

// Offline only. Export acquisition remains a separate, explicitly authenticated
// read operation; this script has no Firebase/cloud client and no network calls.
const fs = require('node:fs');
const path = require('node:path');
const { createSnapshot, openSnapshot } = require('./lib/snapshot');
const { isDeepStrictEqual } = require('node:util');
try {
    const [input, output] = process.argv.slice(2);
    if (!input || !output || process.argv.length !== 4) throw new Error('Usage: node scripts/protect-snapshot.js input.json output.lansnapshot');
    const destination = path.resolve(output);
    if (path.extname(destination) !== '.lansnapshot') throw new Error('Use the .lansnapshot extension for the encrypted output.');
    const bytes = fs.readFileSync(path.resolve(input));
    let data;
    try { data = JSON.parse(bytes.toString('utf8')); }
    catch { throw new Error('The input is not a valid JSON export.'); }
    const passphrase = process.env.LAN_SNAPSHOT_PASSPHRASE;
    const envelope = createSnapshot(data, passphrase);
    if (!isDeepStrictEqual(openSnapshot(envelope, passphrase), data)) throw new Error('Snapshot verification failed.');
    fs.writeFileSync(destination, JSON.stringify(envelope) + '\n', { flag: 'wx', mode: 0o600 });
    bytes.fill(0);
    console.log('Encrypted snapshot created and decrypted in memory for verification. No existing file was overwritten.');
} catch (error) { console.error(error.message); process.exitCode = 1; }
