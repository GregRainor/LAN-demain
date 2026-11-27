'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const esbuild = require('esbuild');
const {translateJs,translateHtml}=require('./scripts/lib/localize');
const {split}=require('./scripts/lib/split-features');

// Only these browser resources may enter the public output. api/ remains at
// the project root for Vercel's function builder; it is never a static asset.
const PUBLIC_ASSETS = Object.freeze([
    'desktop.html', 'm.html', 'style.css', 'desktop-v2.css', 'mobile.css', 'Zima.jpg',
    "services/session.js", "services/catalogs.js", "state/render.js", "ui/rows.js", "services/commands.js", "ui/archive.js", 'services/presence.js', 'domain/notifications.js', 'services/history.js', 'features.js', 'locale.js', 'time.js', 'core.js', 'api-client.js', 'runtime.js', 'access.js', 'presentation.js', 'presentation.css', 'card-effects.js', 'booster.js', 'preparation.js', 'preparation.css', 'newScript.js', 'mobile.js', 'sound.js', 'favicon.png'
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
    'FIREBASE_PROJECT_ID', 'FIREBASE_APP_ID'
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
    if(env.LAN_SUPPORT_URL){const support=new URL(env.LAN_SUPPORT_URL);if(support.protocol!=='https:'||support.username||support.password)throw new Error('LAN_SUPPORT_URL must be an HTTPS link without credentials.');}
    if (!['fr','en'].includes(env.LAN_LANGUAGE || 'fr')) throw new Error('LAN_LANGUAGE must be fr or en.');
    try { new Intl.DateTimeFormat('en',{timeZone:env.LAN_TIME_ZONE || 'Europe/Paris'}).format(); } catch { throw new Error('LAN_TIME_ZONE must be an IANA timezone.'); }
    if ((env.ADMIN_UID || '').length > 128) throw new Error('ADMIN_UID exceeds the Firebase UID length limit.');
    const config = Object.fromEntries(Object.entries(CONFIG_KEYS).map(([key, variable]) => [key, env[variable] || '']));
    // These values are public browser configuration, not server credentials.
    // JSON serialization prevents quotes/newlines from becoming JavaScript.
    const serialize = value => JSON.stringify(value, null, 2)
        .replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
    return 'const firebaseConfig = ' + serialize(config) + ';\n'
        + 'const instanceConfig = ' + serialize({language:env.LAN_LANGUAGE || 'fr',timeZone:env.LAN_TIME_ZONE || 'Europe/Paris',supportUrl:env.LAN_SUPPORT_URL||''}) + ';\n'
        + 'const ADMIN_UID = ' + serialize('') + ';\n';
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
    const english=JSON.parse(fs.readFileSync(path.join(root,'locales/en.json'),'utf8'));
    const optimise=(name,source)=>Buffer.from(env.LAN_BUILD_DEBUG === 'true'?source:esbuild.transformSync(source,{loader:name.endsWith('.css')?'css':'js',target:'es2020',minify:true,charset:'utf8',legalComments:'inline'}).code);
    for (const name of PUBLIC_ASSETS) {
        const source = path.join(root, name);
        if (!fs.lstatSync(source).isFile() || fs.lstatSync(source).isSymbolicLink()) {
            throw new Error('Public asset must be a regular source file: ' + name);
        }
        const bytes=fs.readFileSync(source);
        if(name.endsWith('.js') && name!=='locale.js')resources.set(name.replace('.js','.en.js'),optimise(name,translateJs(bytes.toString('utf8'),english)));
        if(name.endsWith('.html')) {let html=translateHtml(bytes.toString('utf8'),english);for(const asset of PUBLIC_ASSETS.filter(file=>file.endsWith('.js')&&file!=='locale.js'))html=html.replaceAll('src="'+asset,'src="'+asset.replace('.js','.en.js'));resources.set(name.replace('.html','.en.html'),Buffer.from(html));}
        resources.set(name, /\.(?:js|css)$/.test(name) && env.LAN_BUILD_DEBUG !== 'true' ? Buffer.from(esbuild.transformSync(bytes.toString('utf8'), {loader:name.endsWith('.css')?'css':'js',target:'es2020',minify:true,charset:'utf8',legalComments:'inline'}).code) : bytes);
    }
    const featurePaths={fr:{},en:{}};
    for(const [asset,key,global]of [['booster.js','booster','LanBooster'],['card-effects.js','card-effects','LanCardEffects'],['preparation.js','preparation','LanPreparation'],['ui/archive.js','archive','LanArchive']])for(const lang of ['fr','en']){const file=asset.replace('.js',lang==='en'?'.en.js':'.js');let raw=fs.readFileSync(path.join(root,asset),'utf8');if(lang==='en')raw=translateJs(raw,english);raw=raw.replace(new RegExp('const '+global+'\\s*='),'const '+global+'Module=');const bytes=optimise(file,raw+'\nLanFeatures.register('+JSON.stringify(key)+',{api:'+global+'Module});');resources.set(file,bytes);featurePaths[lang][key]='/'+file+'?v='+sha256(bytes).slice(0,16);}
    for(const lang of ['fr','en']){const file=lang==='en'?'core.en.js':'core.js';let raw=fs.readFileSync(path.join(root,'core.js'),'utf8');if(lang==='en')raw=translateJs(raw,english);const ast=require('acorn').parse(raw,{ecmaVersion:'latest'}),names=['SHOP_STARTER','SHOP_STARTER_ADDITIONS','CHALLENGE_STARTER','EXERCISE_BANK','CHALLENGE_FARM_STARTER','CHALLENGE_REPEATABLE_ADDITIONS'],nodes=ast.body.filter(n=>n.type==='VariableDeclaration'&&names.includes(n.declarations[0].id.name));if(nodes.length!==names.length)throw Error('Deferred catalogue declarations changed.');const chunk='(()=>{'+nodes.map(n=>raw.slice(n.start,n.end)).join('\n')+';LanFeatures.register("catalogs",{api:{'+names.join(',')+'}});})();';for(const n of nodes.sort((a,b)=>b.start-a.start))raw=raw.slice(0,n.start)+'let '+n.declarations[0].id.name+';'+raw.slice(n.end);raw+='\nLanFeatures.bind("catalogs",data=>{'+names.map(n=>n+'=data.'+n).join(';')+';});';resources.set(file,optimise(file,raw));const target='features/catalogs'+(lang==='en'?'.en':'')+'.js',bytes=optimise(target,chunk);resources.set(target,bytes);featurePaths[lang].catalogs='/'+target+'?v='+sha256(bytes).slice(0,16);}
    for(const [asset,mode] of [['mobile.js','mobile'],['newScript.js','desktop']])for(const lang of ['fr','en']){const file=asset.replace('.js',lang==='en'?'.en.js':'.js');let raw=fs.readFileSync(path.join(root,asset),'utf8');if(lang==='en')raw=translateJs(raw,english);const result=split(raw,mode),chunkFile='features/'+result.chunk+(lang==='en'?'.en':'')+'.js',chunk=optimise(chunkFile,result.chunkSource);resources.set(file,optimise(file,result.source));resources.set(chunkFile,chunk);featurePaths[lang][result.chunk]='/'+chunkFile+'?v='+sha256(chunk).slice(0,16);}
    resources.set('config.js', Buffer.from(config+'\nconst featureConfig = location.pathname.includes(".en.html") ? '+JSON.stringify(featurePaths.en)+' : '+JSON.stringify(featurePaths.fr)+';\n'));
    for(const htmlFile of ['desktop.html','m.html','desktop.en.html','m.en.html']){let html=resources.get(htmlFile).toString('utf8');const names=[...html.matchAll(/<script defer src="([^"?]+)(?:\?[^"]*)?"><\/script>/g)].map(m=>m[1]).filter(name=>name!=='config.js'&&resources.has(name));const entry=names.at(-1),parts=names.map(name=>Buffer.concat([Buffer.from(name===entry?'\n/* @lan-entry-controller */\n':'\n;\n'),resources.get(name)]));resources.set(entry,Buffer.concat(parts));html=html.replace(/<script defer src="([^"?]+)(?:\?[^"]*)?"><\/script>/g,(tag,name)=>names.includes(name)&&name!==entry?'':tag);resources.set(htmlFile,Buffer.from(html));}
    const hashes = new Map([...resources].map(([name, bytes]) => [name, sha256(bytes)]));
    for (const name of ['desktop.html', 'm.html', 'desktop.en.html', 'm.en.html']) {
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
        for (const [name, bytes] of resources) { fs.mkdirSync(path.dirname(path.join(stage,name)),{recursive:true}); fs.writeFileSync(path.join(stage, name), bytes); }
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
