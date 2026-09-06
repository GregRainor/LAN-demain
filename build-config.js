'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

// Only these browser resources may enter the public output. api/ remains at
// the project root for Vercel's function builder; it is never a static asset.
const PUBLIC_ASSETS = Object.freeze([
    'desktop.html', 'm.html', 'style.css', 'desktop-v2.css', 'mobile.css',
    'core.js', 'runtime.js', 'preparation.js', 'preparation.css', 'newScript.js', 'mobile.js', 'sound.js', 'favicon.png'
]);
const CONFIG_KEYS = Object.freeze({
    apiKey: 'FIREBASE_API_KEY',
    authDomain: 'FIREBASE_AUTH_DOMAIN',
    databaseURL: 'FIREBASE_DATABASE_URL',
    projectId: 'FIREBASE_PROJECT_ID',
    storageBucket: 'FIREBASE_STORAGE_BUCKET',
    messagingSenderId: 'FIREBASE_MESSAGING_SENDER_ID',
    appId: 'FIREBASE_APP_ID'
});
const REQUIRED = [
    'FIREBASE_API_KEY', 'FIREBASE_AUTH_DOMAIN', 'FIREBASE_DATABASE_URL',
    'FIREBASE_PROJECT_ID', 'FIREBASE_APP_ID', 'ADMIN_UID'
];

function sha256(bytes) {
    return crypto.createHash('sha256').update(bytes).digest('hex');
}

function generateConfig(env) {
    const missing = REQUIRED.filter(key => typeof env[key] !== 'string' || !env[key].trim());
    if (missing.length) throw new Error('Missing required build variables: ' + missing.join(', '));
    if (!/^[a-z0-9.-]+$/i.test(env.FIREBASE_AUTH_DOMAIN)) {
        throw new Error('FIREBASE_AUTH_DOMAIN must be a hostname, without a URL scheme or path.');
    }
    let database;
    try { database = new URL(env.FIREBASE_DATABASE_URL); }
    catch { throw new Error('FIREBASE_DATABASE_URL must be a valid HTTPS Firebase database URL.'); }
    if (database.protocol !== 'https:' || database.username || database.password
        || database.search || database.hash || (database.pathname !== '/' && database.pathname !== '')
        || !/\.(firebaseio\.com|firebasedatabase\.app)$/.test(database.hostname)) {
        throw new Error('FIREBASE_DATABASE_URL must identify an HTTPS Firebase database root.');
    }
    if (!/^[a-z][a-z0-9-]{4,61}[a-z0-9]$/.test(env.FIREBASE_PROJECT_ID)) {
        throw new Error('FIREBASE_PROJECT_ID is not a valid project identifier.');
    }
    if (env.ADMIN_UID.length > 128) throw new Error('ADMIN_UID exceeds the Firebase UID length limit.');
    const config = Object.fromEntries(Object.entries(CONFIG_KEYS).map(([key, variable]) => [key, env[variable] || '']));
    // These values are public browser configuration, not server credentials.
    // JSON serialization prevents quotes/newlines from becoming JavaScript.
    const serialize = value => JSON.stringify(value, null, 2)
        .replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
    return 'const firebaseConfig = ' + serialize(config) + ';\n'
        + 'const ADMIN_UID = ' + serialize(env.ADMIN_UID) + ';\n';
}

function assertGeneratedPath(root, target, kind) {
    const expectedParent = fs.realpathSync(root);
    const absolute = path.resolve(target);
    if (path.dirname(absolute) !== expectedParent
        || (kind === 'output' ? path.basename(absolute) !== 'dist'
            : !/^\.dist-build-[a-zA-Z0-9]+$/.test(path.basename(absolute)))) {
        throw new Error('Refusing to modify a path outside the generated build output.');
    }
    if (fs.existsSync(absolute) && fs.lstatSync(absolute).isSymbolicLink()) {
        throw new Error('Refusing a symbolic link as generated build output.');
    }
    return absolute;
}

function build({ root = __dirname, env = process.env } = {}) {
    root = fs.realpathSync(root);
    const config = generateConfig(env); // Fail before changing a previous output.
    const resources = new Map();
    for (const name of PUBLIC_ASSETS) {
        const source = path.join(root, name);
        if (!fs.lstatSync(source).isFile() || fs.lstatSync(source).isSymbolicLink()) {
            throw new Error('Public asset must be a regular source file: ' + name);
        }
        resources.set(name, fs.readFileSync(source));
    }
    resources.set('config.js', Buffer.from(config));
    const hashes = new Map([...resources].map(([name, bytes]) => [name, sha256(bytes)]));
    for (const name of ['desktop.html', 'm.html']) {
        const html = resources.get(name).toString('utf8').replace(
            /\b(src|href)="([^"#?]+)(?:\?[^"#]*)?"/g,
            (match, attribute, resource) => hashes.has(resource)
                ? attribute + '="' + resource + '?v=' + hashes.get(resource).slice(0, 16) + '"'
                : match
        );
        resources.set(name, Buffer.from(html));
    }
    const manifest = [...resources].map(([name, bytes]) => ({
        path: name, bytes: bytes.length, sha256: sha256(bytes)
    }));
    const buildId = sha256(JSON.stringify(manifest)).slice(0, 20);
    const output = assertGeneratedPath(root, path.join(root, 'dist'), 'output');
    const stage = assertGeneratedPath(root, fs.mkdtempSync(path.join(root, '.dist-build-')), 'stage');
    try {
        for (const [name, bytes] of resources) fs.writeFileSync(path.join(stage, name), bytes);
        fs.writeFileSync(path.join(stage, 'build-manifest.json'), JSON.stringify({ buildId, files: manifest }, null, 2) + '\n');
        // Both resolved paths are checked immediately before removing/moving
        // generated files. No repository source or API directory is touched.
        assertGeneratedPath(root, output, 'output');
        if (fs.existsSync(output)) fs.rmSync(output, { recursive: true });
        assertGeneratedPath(root, stage, 'stage');
        fs.renameSync(stage, output);
    } finally {
        assertGeneratedPath(root, stage, 'stage');
        if (fs.existsSync(stage)) fs.rmSync(stage, { recursive: true });
    }
    return { buildId, output, files: manifest.length + 1 };
}

if (require.main === module) {
    try {
        const result = build();
        console.log('Public build ' + result.buildId + ': ' + result.files + ' files in dist/. Sources preserved.');
    } catch (error) {
        console.error('Build failed: ' + error.message);
        process.exitCode = 1;
    }
}
module.exports = { build, generateConfig, PUBLIC_ASSETS, REQUIRED };
