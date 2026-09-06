'use strict';

const PROJECT_ID = 'demo-lan-demain';
const DATABASE_NAMESPACE = PROJECT_ID + '-default-rtdb';
const DATABASE_ORIGIN = 'http://127.0.0.1:9000';
const AUTH_ORIGIN = 'http://127.0.0.1:9099';

function assertEmulatorEnvironment() {
    if (process.env.FIREBASE_DATABASE_EMULATOR_HOST !== '127.0.0.1:9000'
        || process.env.FIREBASE_AUTH_EMULATOR_HOST !== '127.0.0.1:9099') {
        throw new Error('Run through scripts/run-emulators.js: expected loopback Auth and Database emulators.');
    }
}

async function databaseRequest(relative = '', { method = 'GET', data, token, owner = false, namespace = DATABASE_NAMESPACE, exportFormat = false } = {}) {
    assertEmulatorEnvironment();
    if (!/^demo-lan-demain(?:-[a-z0-9-]+)?$/.test(namespace)) throw new Error('Only this fictional demo namespace is allowed.');
    if (relative.includes('..') || /^[a-z]+:/i.test(relative)) throw new Error('Expected a database path, not a URL.');
    const clean = relative.replace(/^\/+|\/+$/g, '');
    const url = new URL('/' + clean + '.json', DATABASE_ORIGIN);
    url.searchParams.set('ns', namespace);
    if (exportFormat) url.searchParams.set('format', 'export');
    if (token) url.searchParams.set('auth', token);
    const headers = { 'content-type': 'application/json' };
    if (owner) headers.authorization = 'Bearer owner'; // Emulator-only administrative token.
    const response = await fetch(url, { method, headers, body: data === undefined ? undefined : JSON.stringify(data), signal: AbortSignal.timeout(15000) });
    const body = await response.json();
    return { status: response.status, body };
}

async function signInUser(name) {
    assertEmulatorEnvironment();
    if (!/^[a-z0-9-]+$/.test(name)) throw new Error('Fixture user name expected.');
    const payload = { email: name + '@example.test', password: 'g0-local-test-password', returnSecureToken: true };
    let response = await fetch(AUTH_ORIGIN + '/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-key', {
        method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload), signal: AbortSignal.timeout(10000)
    });
    let body = await response.json();
    if (!response.ok && body.error?.message === 'EMAIL_EXISTS') {
        response = await fetch(AUTH_ORIGIN + '/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-key', {
            method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload), signal: AbortSignal.timeout(10000)
        });
        body = await response.json();
    }
    if (!response.ok) throw new Error('Emulator fixture sign-in failed: ' + (body.error?.message || response.status));
    return { uid: body.localId, token: body.idToken, email: payload.email, password: payload.password };
}
module.exports = { PROJECT_ID, DATABASE_NAMESPACE, DATABASE_ORIGIN, AUTH_ORIGIN, assertEmulatorEnvironment, databaseRequest, signInUser };
