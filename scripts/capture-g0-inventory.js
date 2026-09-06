'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const zlib = require('node:zlib');
const cp = require('node:child_process');
const root = path.resolve(__dirname, '..');
const { readG0Evidence } = require('./lib/g0-evidence');
const evidence = readG0Evidence(root);
const output = path.join(root, 'dist');
const reportRoot = path.join(root, '.local', 'g0');
const hash = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const manifest = JSON.parse(fs.readFileSync(path.join(output, 'build-manifest.json'), 'utf8'));
const publicAssets = manifest.files.map(row => {
    const bytes = fs.readFileSync(path.join(output, row.path));
    if (hash(bytes) !== row.sha256) throw new Error('Public manifest differs from current output: ' + row.path);
    return { ...row, gzip9Bytes: zlib.gzipSync(bytes, { level: 9 }).length };
});
const initialJavaScript = {};
for (const [mode, name] of [['desktop', 'desktop.html'], ['mobile', 'm.html']]) {
    const html = fs.readFileSync(path.join(output, name), 'utf8');
    const files = [...html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"/g)].map(([, src]) => {
        const url = new URL(src, 'http://fixture.local');
        const vendor = url.hostname === 'www.gstatic.com';
        if (!vendor && url.hostname !== 'fixture.local') throw new Error('Uninventoried script source.');
        const file = vendor ? path.join(root, '.local', 'vendor', path.basename(url.pathname)) : path.join(output, url.pathname.slice(1));
        const bytes = fs.readFileSync(file);
        return { path: vendor ? 'firebase-8.10.1/' + path.basename(file) : path.basename(file), bytes: bytes.length, gzip9Bytes: zlib.gzipSync(bytes, { level: 9 }).length };
    });
    initialJavaScript[mode] = {
        files, bytes: files.reduce((sum, item) => sum + item.bytes, 0),
        gzip9Bytes: files.reduce((sum, item) => sum + item.gzip9Bytes, 0)
    };
}
const sourceFiles = cp.execFileSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8' }).split('\0').filter(Boolean);
const sourceHashes = Object.fromEntries(sourceFiles.filter(name => fs.existsSync(path.join(root, name)))
    .map(name => [name, hash(fs.readFileSync(path.join(root, name)))]));
const rules = JSON.parse(fs.readFileSync(path.join(root, 'database.rules.json'), 'utf8')).rules;
const report = {
    kind: 'g0-working-tree-inventory',
    createdAt: new Date().toISOString(),
    baseCommit: cp.execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim(),
    branch: cp.execFileSync('git', ['branch', '--show-current'], { cwd: root, encoding: 'utf8' }).trim(),
    versions: {
        node: process.version, packageManager: JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).packageManager,
        firebaseTools: require('firebase-tools/package.json').version,
        playwright: require('@playwright/test/package.json').version
    },
    buildId: manifest.buildId, publicAssets, initialJavaScript, sourceHashes,
    dataRootsFromLocalRules: Object.keys(rules).filter(name => !name.startsWith('.')),
    lanCollectionsFromLocalRules: Object.keys(rules.lan).filter(name => !name.startsWith('.')),
    productionBackupVerified: evidence.productionBackupVerified,
    limitations: [
        'Hashes describe this working tree, not proof of published Firebase rules.',
        'JavaScript sizes use independent gzip level 9 compression, not measured production transfer bytes.',
        'Firebase Authentication records, external images and third-party catalogs are outside the RTDB export.'
    ]
};
fs.mkdirSync(reportRoot, { recursive: true });
fs.writeFileSync(path.join(reportRoot, 'inventory.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({
    buildId: report.buildId,
    publicFiles: report.publicAssets.length + 1,
    initialJavaScriptGzip9Bytes: Object.fromEntries(Object.entries(initialJavaScript).map(([mode, value]) => [mode, value.gzip9Bytes])),
    productionBackupVerified: evidence.productionBackupVerified
}, null, 2));
