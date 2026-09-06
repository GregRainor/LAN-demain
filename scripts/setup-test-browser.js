'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { spawnSync } = require('node:child_process');
const root = path.resolve(__dirname, '..');
const vendor = path.join(root, '.local', 'vendor');
const browserPath = path.join(root, '.local', 'tools', 'playwright');

(async () => {
    fs.mkdirSync(vendor, { recursive: true });
    const html = fs.readFileSync(path.join(root, 'desktop.html'), 'utf8');
    const scripts = [...html.matchAll(/<script[^>]+src="(https:\/\/www\.gstatic\.com\/firebasejs\/8\.10\.1\/([^"]+))"[^>]+integrity="sha384-([^"]+)"/g)];
    if (scripts.length !== 3) throw new Error('Expected the three pinned Firebase 8.10.1 scripts and SRI hashes.');
    for (const [, url, name, expected] of scripts) {
        if (!/^firebase-(app|auth|database)\.js$/.test(name)) throw new Error('Unexpected vendor filename.');
        const destination = path.join(vendor, name);
        const valid = bytes => crypto.createHash('sha384').update(bytes).digest('base64') === expected;
        if (fs.existsSync(destination) && valid(fs.readFileSync(destination))) continue;
        const response = await fetch(url, { signal: AbortSignal.timeout(30000) });
        if (!response.ok) throw new Error('Vendor download failed: ' + response.status);
        const bytes = Buffer.from(await response.arrayBuffer());
        if (!valid(bytes)) throw new Error('Firebase script integrity mismatch: ' + name);
        fs.writeFileSync(destination, bytes);
    }
    const cli = path.join(path.dirname(require.resolve('@playwright/test/package.json')), 'cli.js');
    const install = spawnSync(process.execPath, [cli, 'install', 'chromium', '--only-shell'], {
        cwd: root, stdio: 'inherit', windowsHide: true,
        env: { ...process.env, PLAYWRIGHT_BROWSERS_PATH: browserPath }
    });
    if (install.status !== 0) throw new Error('Playwright browser installation did not complete.');
    console.log('Pinned browser and SRI-verified Firebase SDK ready in .local/.');
})().catch(error => { console.error(error.message); process.exitCode = 1; });
