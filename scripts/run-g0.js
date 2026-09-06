'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { readG0Evidence } = require('./lib/g0-evidence');
const root = path.resolve(__dirname, '..');
const reportRoot = path.join(root, '.local', 'g0');
const checks = [
    ...['desktop', 'mobile', 'voting', 'achievements', 'calendar', 'deals'].map(name => ['scripts/verify-' + name + '.js']),
    ['--test', 'scripts/verify-build.js', 'scripts/verify-snapshot.js', 'scripts/verify-g0-evidence.js'],
    ['scripts/verify-http.js'],
    ['scripts/run-emulators.js', 'all'],
    ['scripts/capture-g0-inventory.js']
];
const results = [];
const started = new Date();
for (const args of checks) {
    const start = Date.now();
    const result = spawnSync(process.execPath, args, { cwd: root, env: process.env, stdio: 'inherit', windowsHide: true });
    results.push({ command: 'node ' + args.join(' '), exitCode: result.status, elapsedMs: Date.now() - start });
    if (result.status !== 0) { process.exitCode = result.status || 1; break; }
}
fs.mkdirSync(reportRoot, { recursive: true });
const evidence = readG0Evidence(root);
const summary = {
    kind: 'g0-local-checks', startedAt: started.toISOString(), endedAt: new Date().toISOString(),
    localChecksPassed: results.length === checks.length && results.every(row => row.exitCode === 0),
    results, g0Complete: results.length === checks.length && results.every(row => row.exitCode === 0) && evidence.requiredExternalEvidence.length === 0,
    ...evidence,
    publicationPerformed: false
};
fs.writeFileSync(path.join(reportRoot, 'checks-summary.json'), JSON.stringify(summary, null, 2) + '\n');
console.log(summary.localChecksPassed ? 'G0 local checks passed. See requiredExternalEvidence in the report for pending G0 evidence.' : 'G0 local checks failed; see .local/g0/checks-summary.json.');
