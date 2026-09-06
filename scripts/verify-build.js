'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const vm = require('node:vm');
const cp = require('node:child_process');
const { test } = require('node:test');
const { build, generateConfig, PUBLIC_ASSETS, REQUIRED } = require('../build-config');
const fixtureEnv = require('./fixtures/build-env');
const sourceRoot = path.resolve(__dirname, '..');
const temporaryRoots = [];

function createRoot() {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'lan-g0-build-'));
    temporaryRoots.push(root);
    for (const name of [...PUBLIC_ASSETS, 'build-config.js', 'vercel.json', 'package.json', '.gitignore', 'database.rules.json']) {
        fs.mkdirSync(path.dirname(path.join(root,name)),{recursive:true});
        fs.copyFileSync(path.join(sourceRoot, name), path.join(root, name));
    }
    fs.cpSync(path.join(sourceRoot, 'locales'), path.join(root, 'locales'), {recursive:true});
    fs.mkdirSync(path.join(root, 'docs'));
    fs.mkdirSync(path.join(root, 'api'));
    fs.writeFileSync(path.join(root, 'docs', 'private.md'), 'PRIVATE_DOCUMENT_SENTINEL');
    fs.writeFileSync(path.join(root, 'api', '_guard.js'), 'PRIVATE_API_SOURCE_SENTINEL');
    fs.writeFileSync(path.join(root, '.env'), 'STEAM_API_KEY=PRIVATE_SERVER_SECRET_SENTINEL');
    fs.writeFileSync(path.join(root, 'config.js'), 'LOCAL_CONFIGURATION_MUST_SURVIVE');
    cp.execFileSync('git', ['init', '--quiet', root], { stdio: 'ignore' });
    return root;
}
function fingerprint(root, relative = '') {
    const result = {};
    for (const entry of fs.readdirSync(path.join(root, relative), { withFileTypes: true })) {
        if (entry.name === '.git' || entry.name === 'dist' || entry.name.startsWith('.dist-build-')) continue;
        const name = path.join(relative, entry.name);
        if (entry.isDirectory()) Object.assign(result, fingerprint(root, name));
        else result[name] = crypto.createHash('sha256').update(fs.readFileSync(path.join(root, name))).digest('hex');
    }
    return result;
}
function gitStatus(root) {
    return cp.execFileSync('git', ['-C', root, 'status', '--porcelain', '--untracked-files=all'], { encoding: 'utf8' });
}

test('two builds preserve every source hash and the Git status', () => {
    const root = createRoot(), before = fingerprint(root), status = gitStatus(root);
    const first = build({ root, env: fixtureEnv });
    const firstManifest = fs.readFileSync(path.join(root, 'dist', 'build-manifest.json'), 'utf8');
    const second = build({ root, env: fixtureEnv });
    assert.equal(first.buildId, second.buildId);
    assert.equal(firstManifest, fs.readFileSync(path.join(root, 'dist', 'build-manifest.json'), 'utf8'));
    assert.deepEqual(fingerprint(root), before);
    assert.equal(gitStatus(root), status);
    assert.equal(fs.readFileSync(path.join(root, 'config.js'), 'utf8'), 'LOCAL_CONFIGURATION_MUST_SURVIVE');
});

test('only the explicit public resources enter dist', () => {
    const root = createRoot();
    build({ root, env: { ...fixtureEnv, STEAM_API_KEY: 'PRIVATE_SERVER_SECRET_SENTINEL' } });
    const expected = [...PUBLIC_ASSETS, ...PUBLIC_ASSETS.filter(n=>n.endsWith('.html')||(n.endsWith('.js')&&n!=='locale.js')).map(n=>n.replace(/\.(html|js)$/,'.en.$1')), 'features/catalogs.js','features/catalogs.en.js','features/mobile-workspace.js','features/mobile-workspace.en.js','features/desktop-workspace.js','features/desktop-workspace.en.js','config.js', 'build-manifest.json'].sort();
    assert.deepEqual(fs.readdirSync(path.join(root, 'dist'),{recursive:true}).filter(n=>fs.statSync(path.join(root,'dist',n)).isFile()).map(n=>n.replaceAll('\\','/')).sort(), expected);
    for (const file of expected) {
        const content = fs.readFileSync(path.join(root, 'dist', file), 'utf8');
        assert(!/PRIVATE_(?:DOCUMENT|API_SOURCE|SERVER_SECRET)_SENTINEL/.test(content));
    }
    assert(fs.existsSync(path.join(root, 'api', '_guard.js')));
    assert.equal(JSON.parse(fs.readFileSync(path.join(root, 'vercel.json'), 'utf8')).outputDirectory, 'dist');
});

test('the manifest verifies the bytes actually distributed', () => {
    const root = createRoot();
    build({ root, env: fixtureEnv });
    const manifest = JSON.parse(fs.readFileSync(path.join(root, 'dist', 'build-manifest.json'), 'utf8'));
    for (const row of manifest.files) {
        const bytes = fs.readFileSync(path.join(root, 'dist', row.path));
        assert.equal(bytes.length, row.bytes);
        assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'), row.sha256);
    }
});

test('asset fingerprints change with content; remote SRI scripts stay intact', () => {
    const root = createRoot();
    build({ root, env: fixtureEnv });
    const before = fs.readFileSync(path.join(root, 'dist', 'desktop.html'), 'utf8');
    const token = html => /src="newScript\.js\?v=([^"]+)"/.exec(html)[1];
    fs.appendFileSync(path.join(root, 'core.js'), '\nglobalThis.buildFixtureChanged = true;\n');
    build({ root, env: fixtureEnv });
    const after = fs.readFileSync(path.join(root, 'dist', 'desktop.html'), 'utf8');
    assert.notEqual(token(before), token(after));
    const remote = html => [...html.matchAll(/<script[^>]+src="https:[^>]+>/g)].map(m => m[0]);
    assert.deepEqual(remote(before), remote(after));
    assert(/src="config\.js\?v=[a-f0-9]{16}"/.test(after));
});

test('configuration serializes quotes, newlines and script-looking input as data', () => {
    const odd = 'key"; globalThis.injected = true; //\n</script>\u2028';
    const context = vm.createContext({});
    vm.runInContext(generateConfig({ ...fixtureEnv, FIREBASE_API_KEY: odd }), context);
    assert.equal(vm.runInContext('firebaseConfig.apiKey', context), odd);
    assert.equal(vm.runInContext('ADMIN_UID', context), '');
    assert.equal(context.injected, undefined);
});

test('each missing required variable fails before touching the previous build', () => {
    const root = createRoot();
    build({ root, env: fixtureEnv });
    const before = fs.readFileSync(path.join(root, 'dist', 'build-manifest.json'), 'utf8');
    for (const key of REQUIRED) {
        const env = { ...fixtureEnv };
        delete env[key];
        assert.throws(() => build({ root, env }), new RegExp(key));
    }
    assert.equal(fs.readFileSync(path.join(root, 'dist', 'build-manifest.json'), 'utf8'), before);
});

test('invalid database endpoints fail closed', () => {
    for (const endpoint of [
        'http://example.test', 'https://example.test',
        'https://user:password@test.firebaseio.com',
        'https://test.firebaseio.com/private', 'https://test.firebaseio.com?auth=secret'
    ]) assert.throws(() => generateConfig({ ...fixtureEnv, FIREBASE_DATABASE_URL: endpoint }), /FIREBASE_DATABASE_URL/);
});

test('a missing asset preserves the last successful output', () => {
    const root = createRoot();
    build({ root, env: fixtureEnv });
    const before = fs.readFileSync(path.join(root, 'dist', 'build-manifest.json'), 'utf8');
    fs.unlinkSync(path.join(root, 'mobile.js'));
    assert.throws(() => build({ root, env: fixtureEnv }));
    assert.equal(fs.readFileSync(path.join(root, 'dist', 'build-manifest.json'), 'utf8'), before);
});

test('a junction or symlink at dist cannot redirect cleanup to source data', () => {
    const root = createRoot();
    const target = path.join(root, 'precious');
    fs.mkdirSync(target);
    fs.writeFileSync(path.join(target, 'keep.txt'), 'keep');
    fs.symlinkSync(target, path.join(root, 'dist'), process.platform === 'win32' ? 'junction' : 'dir');
    assert.throws(() => build({ root, env: fixtureEnv }), /symbolic link/);
    assert.equal(fs.readFileSync(path.join(target, 'keep.txt'), 'utf8'), 'keep');
});

process.on('exit', () => {
    for (const root of temporaryRoots) {
        // Every disposable root was created by this test under the system temp
        // directory; never remove a computed or user-provided workspace path.
        if (path.dirname(root) !== fs.realpathSync(os.tmpdir()) || !path.basename(root).startsWith('lan-g0-build-')) continue;
        if (fs.existsSync(root) && !fs.lstatSync(root).isSymbolicLink()) fs.rmSync(root, { recursive: true, force: true });
    }
});
