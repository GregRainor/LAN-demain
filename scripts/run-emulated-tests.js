'use strict';

const path = require('node:path');
const { spawnSync } = require('node:child_process');
const root = path.resolve(__dirname, '..');
for (const script of ['verify-emulator.js', 'run-browser-tests.js']) {
    const result = spawnSync(process.execPath, [path.join(__dirname, script)], { cwd: root, env: process.env, stdio: 'inherit', windowsHide: true });
    if (result.status !== 0) { process.exitCode = result.status || 1; break; }
}
