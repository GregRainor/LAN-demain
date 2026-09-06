'use strict';

const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { pathToFileURL } = require('node:url');
const { build } = require('../../build-config');
const fixtureEnv = require('../fixtures/build-env');
const root = path.resolve(__dirname, '..', '..');
const API_NAMES = new Set(['game-deals', 'game-details', 'game-wiki', 'gamepass-catalog', 'get-game-image', 'steam-library']);
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png' };

// Local test server: explicit artifact paths only, no source-root fallback.
// Vercel remains the production router/function builder.
async function startTestServer({ apiMode = 'fixture', emulator = false, previewAccount = null } = {}) {
    if (previewAccount && (!emulator || apiMode !== 'fixture' || !/^[a-z0-9-]+@example\.test$/.test(previewAccount.email))) throw new Error('Preview requires an isolated emulator fixture account.');
    const built = build({ root, env: {...fixtureEnv,LAN_BUILD_DEBUG:process.env.LAN_BUILD_DEBUG} });
    const output = path.join(root, 'dist');
    const manifest = JSON.parse(fs.readFileSync(path.join(output, 'build-manifest.json'), 'utf8'));
    const allowed = new Set([...manifest.files.map(row => '/' + row.path), '/build-manifest.json']);
    const vercel = JSON.parse(fs.readFileSync(path.join(root, 'vercel.json'), 'utf8'));
    let commandHandler,accessHandler,privacyHandler;
    if (emulator) {
        const { createCommandHandler } = await import(pathToFileURL(path.join(root, 'api/commands.js')).href);
        const { emulatorConfig } = require('../../server/firebase-rest.cjs');
        const {createAccessHandler} = await import(pathToFileURL(path.join(root, 'api/access.js')).href);
        const {createPrivacyHandler} = await import(pathToFileURL(path.join(root, 'api/privacy.js')).href);
        privacyHandler=createPrivacyHandler({configFactory:()=>emulatorConfig({...process.env,LAN_COMMANDS_TEST:'1'}),originGuard:()=>false});
        accessHandler=createAccessHandler({configFactory:()=>emulatorConfig({...process.env,LAN_COMMANDS_TEST:'1'}),originGuard:()=>false});
        commandHandler = createCommandHandler({ configFactory: () => emulatorConfig({ ...process.env, LAN_COMMANDS_TEST: '1' }),
            originGuard(req, res) {
                const origin = req.headers.origin || req.headers.referer;
                if (origin && new URL(origin).host === req.headers.host) return false;
                res.status(403).json({ error: 'Test origin rejected' }); return true;
            }
        });
    }
    const server = http.createServer(async (req, res) => {
        try {
            const requestUrl = new URL(req.url, 'http://127.0.0.1');
            for (const header of vercel.headers[0].headers) {
                let value = header.value;
                if (emulator && header.key === 'Content-Security-Policy') {
                    value = value.replace("connect-src 'self'", "connect-src 'self' http://127.0.0.1:9000 http://127.0.0.1:9099 ws://127.0.0.1:9000")
                        .replace('frame-src ', 'frame-src http://127.0.0.1:9099 ');
                }
                res.setHeader(header.key, value);
            }
            res.setHeader('Cache-Control', 'no-store');
            if (emulator && ['/api/commands','/api/access','/api/privacy'].includes(requestUrl.pathname)) {
                res.status = code => { res.statusCode = code; return res; };
                res.json = value => { res.setHeader('Content-Type', MIME['.json']); res.end(JSON.stringify(value)); return res; };
                const chunks = []; let length = 0;
                for await (const chunk of req) { length += chunk.length; if (length > 8192) { res.status(413).json({error:'Body too large'}); return; } chunks.push(chunk); }
                req.body = Buffer.concat(chunks).toString();
                await (requestUrl.pathname === '/api/access' ? accessHandler : requestUrl.pathname === '/api/privacy' ? privacyHandler : commandHandler)(req,res); return;
            }
            if (req.method !== 'GET' && req.method !== 'HEAD') {
                res.writeHead(405); res.end('Method not allowed'); return;
            }
            let resource = requestUrl.pathname;
            const redirect = vercel.redirects.find(row => row.source === resource);
            if (redirect) { res.writeHead(302, { Location: redirect.destination }); res.end(); return; }
            if (resource === '/') {
                const mobile = /Android.*Mobile|iPhone|iPod|Windows Phone/.test(req.headers['user-agent'] || '');
                resource = mobile ? '/m.html' : '/desktop.html';
            }
            if (resource.startsWith('/api/')) {
                const name = resource.slice('/api/'.length);
                if (!API_NAMES.has(name)) { res.writeHead(404); res.end('Not found'); return; }
                if (apiMode === 'fixture') {
                    const body = name === 'gamepass-catalog'
                        ? { games: [{ id: 'g0-game', name: 'Fixture Game' }], count: 1 }
                        : {};
                    res.writeHead(200, { 'Content-Type': MIME['.json'] }); res.end(JSON.stringify(body)); return;
                }
                if (apiMode !== 'real') throw new Error('Unknown API test mode.');
                const { default: handler } = await import(pathToFileURL(path.join(root, 'api', name + '.js')).href);
                req.query = Object.fromEntries(requestUrl.searchParams);
                res.status = code => { res.statusCode = code; return res; };
                res.json = value => { res.setHeader('Content-Type', MIME['.json']); res.end(JSON.stringify(value)); return res; };
                await handler(req, res);
                return;
            }
            if (!allowed.has(resource)) { res.writeHead(404); res.end('Not found'); return; }
            const filename = path.join(output, resource.slice(1));
            let bytes = fs.readFileSync(filename);
            if (emulator && resource === '/config.js') {
                bytes = Buffer.concat([bytes, Buffer.from('\n' + emulatorBootstrap(previewAccount))]);
            }
            res.writeHead(200, { 'Content-Type': MIME[path.extname(resource)] || 'application/octet-stream' });
            res.end(req.method === 'HEAD' ? undefined : bytes);
        } catch (error) {
            if (!res.headersSent) res.writeHead(500, { 'Content-Type': MIME['.json'] });
            res.end(JSON.stringify({ error: 'Local test server failed' }));
            server.emit('testError', error);
        }
    });
    await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
    return {
        origin: 'http://127.0.0.1:' + server.address().port,
        buildId: built.buildId, server,
        close: () => new Promise(resolve => { server.close(resolve); server.closeAllConnections(); })
    };
}

function emulatorBootstrap(previewAccount = null) {
    // This code is served only by this loopback harness. It is not a source
    // asset, is absent from dist, and cannot select a real Firebase endpoint.
    return '(' + function (preview) {
        const initialize = firebase.initializeApp;
        firebase.initializeApp = function (...args) {
            const app = initialize.apply(firebase, args);
            app.auth().useEmulator('http://127.0.0.1:9099', { disableWarnings: true });
            const database = app.database();
            database.useEmulator('127.0.0.1', 9000);
            const records = [];
            let proto = Object.getPrototypeOf(database.ref());
            while (proto && !Object.hasOwn(proto, 'on')) proto = Object.getPrototypeOf(proto);
            if (proto) {
                const on = proto.on, off = proto.off;
                proto.on = function (event, callback, ...rest) {
                    records.push({ path: this.toString(), event, callback });
                    return on.call(this, event, callback, ...rest);
                };
                proto.off = function (event, callback, ...rest) {
                    const ref = this.toString();
                    for (let index = records.length - 1; index >= 0; index--) {
                        const row = records[index];
                        if (row.path === ref && (!event || row.event === event) && (!callback || row.callback === callback)) records.splice(index, 1);
                    }
                    return off.call(this, event, callback, ...rest);
                };
            }
            window.__g0PrepareReplay = async paths => {
                const snapshots = await Promise.all(paths.map(ref => database.ref(ref).once('value')));
                window.__g0Replay = () => {
                    const errors = [];
                    paths.forEach((ref, index) => {
                        records.filter(row => row.event === 'value' && new URL(row.path).pathname === '/' + ref)
                            .forEach(row => {
                                try { row.callback(snapshots[index]); }
                                catch (error) { errors.push({ path: ref, message: error.message }); }
                            });
                    });
                    return errors;
                };
            };
            window.__g0Subscriptions = () => records.map(({ path, event }) => ({ path, event }));
            if(preview) queueMicrotask(()=>app.auth().signInWithEmailAndPassword(preview.email,preview.password).catch(()=>{}));
            return app;
        };
        if(preview) document.addEventListener('DOMContentLoaded',()=>{document.title='G2 LOCAL · données fictives';const label=document.createElement('button');label.textContent='Aperçu local · données fictives ×';label.title='Fermer ce repère';Object.assign(label.style,{position:'fixed',right:'8px',bottom:'96px',zIndex:'9999',padding:'8px 12px',border:'1px solid #b99a43',borderRadius:'18px',background:'#151711',color:'#eed892',font:'12px system-ui'});label.onclick=()=>label.remove();document.body.appendChild(label);});
    }.toString() + ')(' + JSON.stringify(previewAccount ? {email:previewAccount.email,password:previewAccount.password} : null) + ');\n';
}

module.exports = { startTestServer };
