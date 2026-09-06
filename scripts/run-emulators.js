'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const root = path.resolve(__dirname, '..');
const projectId = 'demo-lan-demain';
const local = path.join(root, '.local', 'emulators');

function portableJava() {
    const base = path.join(root, '.local', 'tools', 'java');
    if (!fs.existsSync(base)) return null;
    for (const entry of fs.readdirSync(base, { withFileTypes: true })) {
        const home = path.join(base, entry.name);
        if (entry.isDirectory() && fs.existsSync(path.join(home, 'bin', 'java.exe'))) return home;
    }
    return null;
}

fs.mkdirSync(local, { recursive: true });
const config = {
    database: { rules: path.join(root, 'database.rules.json') },
    emulators: {
        auth: { host: '127.0.0.1', port: 9099 },
        database: { host: '127.0.0.1', port: 9000 },
        hub: { host: '127.0.0.1', port: 4400 },
        logging: { host: '127.0.0.1', port: 4500 },
        ui: { enabled: false },
        singleProjectMode: true
    }
};
const configPath = path.join(local, 'firebase.json');
fs.writeFileSync(configPath, JSON.stringify(config, null, 2) + '\n');
const javaHome = portableJava();
const env = {
    ...process.env,
    CI: 'true',
    FIREBASE_CLI_DISABLE_UPDATE_CHECK: 'true',
    FIREBASE_EMULATORS_PATH: path.join(local, 'cache')
};
if (javaHome) {
    env.JAVA_HOME = javaHome;
    env.PATH = path.join(javaHome, 'bin') + path.delimiter + (process.env.PATH || '');
}
const commands = {
    verify: 'node scripts/verify-emulator.js',
    browser: 'node scripts/run-browser-tests.js',
    restore: 'node scripts/verify-private-restore.js',
    all: 'node scripts/run-emulated-tests.js',
    g1: 'node scripts/run-g1-tests.js',
    render: 'node scripts/run-g1-render-tests.js',
    commands: 'node scripts/verify-commands.js',
    commerce: 'node scripts/verify-commerce.js',
    commandBrowser: 'node scripts/run-g1-command-tests.js',
    lifecycle: 'node scripts/verify-lifecycle.js',
    cycleBrowser: 'node scripts/run-g1-cycle-tests.js',
    g1full: 'node scripts/run-g1-suite.js'
};
const mode = process.argv[2] || 'verify';
if (process.argv.length > 3 || !Object.hasOwn(commands, mode)) throw new Error('Use verify, browser, restore, all or g1; custom commands and real project IDs are not accepted.');
const cli = require.resolve('firebase-tools/lib/bin/firebase.js');
const args = [
    cli, 'emulators:exec', '--only', 'auth,database', '--project', projectId,
    '--config', configPath, '--non-interactive', commands[mode]
];
const child = spawn(process.execPath, args, { cwd: root, env, stdio: 'inherit', windowsHide: true });
child.on('error', error => { console.error(error.message); process.exitCode = 1; });
child.on('exit', (code, signal) => { process.exitCode = signal ? 1 : (code ?? 1); });
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => child.kill(signal));
