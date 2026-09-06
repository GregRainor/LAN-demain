'use strict';

const crypto = require('node:crypto');
const FORMAT = 'lan-demain-snapshot-v1';
const HEADER = Object.freeze({ format: FORMAT, cipher: 'aes-256-gcm', kdf: 'scrypt', N: 32768, r: 8, p: 1 });
const MAX_CIPHERTEXT_BYTES = 256 * 1024 * 1024;
function key(passphrase, salt) {
    if (typeof passphrase !== 'string' || passphrase.length < 16) throw new Error('Use a snapshot passphrase of at least 16 characters.');
    return crypto.scryptSync(passphrase, salt, 32, { N: HEADER.N, r: HEADER.r, p: HEADER.p, maxmem: 64 * 1024 * 1024 });
}
function assertLan(data) {
    if (!data || typeof data !== 'object' || Array.isArray(data) || !data.lan || typeof data.lan !== 'object') {
        throw new Error('Expected a complete Realtime Database export containing the lan root.');
    }
}
function createSnapshot(data, passphrase) {
    assertLan(data);
    const plaintext = Buffer.from(JSON.stringify(data));
    if (plaintext.length > MAX_CIPHERTEXT_BYTES) throw new Error('Snapshot exceeds the supported 256 MiB limit.');
    const salt = crypto.randomBytes(16), iv = crypto.randomBytes(12), derived = key(passphrase, salt);
    try {
        const cipher = crypto.createCipheriv(HEADER.cipher, derived, iv);
        cipher.setAAD(Buffer.from(JSON.stringify(HEADER)));
        const ciphertext = Buffer.concat([cipher.update(plaintext), cipher.final()]);
        return {
            ...HEADER, salt: salt.toString('base64'), iv: iv.toString('base64'),
            tag: cipher.getAuthTag().toString('base64'), ciphertext: ciphertext.toString('base64')
        };
    } finally { derived.fill(0); plaintext.fill(0); }
}
function openSnapshot(envelope, passphrase) {
    for (const [name, value] of Object.entries(HEADER)) {
        if (envelope?.[name] !== value) throw new Error('Unsupported snapshot format or encryption parameters.');
    }
    const decode = (field, length) => {
        const value = envelope[field];
        if (typeof value !== 'string' || !/^[A-Za-z0-9+/]*={0,2}$/.test(value)
            || value.length > Math.ceil(MAX_CIPHERTEXT_BYTES / 3) * 4) throw new Error('Invalid snapshot encoding.');
        const bytes = Buffer.from(value, 'base64');
        if ((length && bytes.length !== length) || (!length && !bytes.length)) throw new Error('Invalid snapshot field length.');
        return bytes;
    };
    const salt = decode('salt', 16), iv = decode('iv', 12), tag = decode('tag', 16), ciphertext = decode('ciphertext');
    const derived = key(passphrase, salt);
    let plaintext;
    try {
        const decipher = crypto.createDecipheriv(HEADER.cipher, derived, iv);
        decipher.setAAD(Buffer.from(JSON.stringify(HEADER)));
        decipher.setAuthTag(tag);
        plaintext = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
        const data = JSON.parse(plaintext.toString('utf8'));
        assertLan(data);
        return data;
    } catch { throw new Error('Snapshot integrity or passphrase check failed.'); }
    finally { derived.fill(0); if (plaintext) plaintext.fill(0); }
}
function readRestoreInput(bytes, extension, passphrase) {
    let value;
    try { value = JSON.parse(bytes.toString('utf8').replace(/^\uFEFF/, '')); }
    catch { throw new Error('Invalid snapshot JSON.'); }
    if (extension === '.lansnapshot') {
        return { data: openSnapshot(value, passphrase), snapshotFormat: 'encrypted' };
    }
    if (extension !== '.json') throw new Error('Use a .json export or an encrypted .lansnapshot file.');
    if (bytes.length > MAX_CIPHERTEXT_BYTES) throw new Error('Snapshot exceeds the supported 256 MiB limit.');
    assertLan(value);
    return { data: value, snapshotFormat: 'plain-json' };
}
module.exports = { createSnapshot, openSnapshot, readRestoreInput };
