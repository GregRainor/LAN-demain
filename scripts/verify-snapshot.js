'use strict';

const assert = require('node:assert/strict');
const { test } = require('node:test');
const { createSnapshot, openSnapshot, readRestoreInput } = require('./lib/snapshot');
const { makeLan } = require('./fixtures/lan');
const passphrase = 'fictional-test-passphrase-only';
test('encrypted snapshots round-trip the full fictional LAN', () => {
    const data = makeLan();
    data.lan.note = 'Égalité : Alex et Sam 🎲';
    const envelope = createSnapshot(data, passphrase);
    assert(!JSON.stringify(envelope).includes('Camille'));
    assert.deepEqual(openSnapshot(envelope, passphrase), data);
});
test('each encryption uses a fresh salt and nonce', () => {
    const first = createSnapshot(makeLan(), passphrase), second = createSnapshot(makeLan(), passphrase);
    assert.notEqual(first.salt, second.salt);
    assert.notEqual(first.iv, second.iv);
    assert.notEqual(first.ciphertext, second.ciphertext);
});
test('wrong passphrases and modified ciphertext cannot restore', () => {
    const envelope = createSnapshot(makeLan(), passphrase);
    assert.throws(() => openSnapshot(envelope, 'another-fictional-passphrase'), /integrity or passphrase/);
    const tampered = Buffer.from(envelope.ciphertext, 'base64');
    tampered[0] ^= 1;
    assert.throws(() => openSnapshot({ ...envelope, ciphertext: tampered.toString('base64') }, passphrase), /integrity or passphrase/);
    assert.throws(() => openSnapshot({ ...envelope, N: 1 }, passphrase), /Unsupported/);
});
test('unrelated JSON, short passphrases and malformed envelopes are rejected', () => {
    assert.throws(() => createSnapshot({ unrelated: true }, passphrase), /lan root/);
    assert.throws(() => createSnapshot(makeLan(), 'short'), /16 characters/);
    const envelope = createSnapshot(makeLan(), passphrase);
    assert.throws(() => openSnapshot({ ...envelope, iv: 'bad' }, passphrase), /field length/);
});

test('restore accepts plain exports without a secret and never bypasses encrypted verification', () => {
    const data = makeLan();
    const plain = Buffer.from('\uFEFF' + JSON.stringify(data));
    assert.deepEqual(readRestoreInput(plain, '.json'), { data, snapshotFormat: 'plain-json' });
    const encrypted = Buffer.from(JSON.stringify(createSnapshot(data, passphrase)));
    assert.deepEqual(readRestoreInput(encrypted, '.lansnapshot', passphrase), { data, snapshotFormat: 'encrypted' });
    assert.throws(() => readRestoreInput(encrypted, '.lansnapshot'), /16 characters/);
    assert.throws(() => readRestoreInput(encrypted, '.json'), /lan root/);
    assert.throws(() => readRestoreInput(Buffer.from('invalid private text'), '.json'), /^Error: Invalid snapshot JSON\.$/);
    assert.throws(() => readRestoreInput(Buffer.from('{"rules":{}}'), '.json'), /lan root/);
    assert.throws(() => readRestoreInput(plain, '.txt'), /Use a .json/);
});
