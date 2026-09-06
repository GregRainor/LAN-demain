'use strict';
const crypto = require('node:crypto');
const { CommandError } = require('./commands.cjs');
let cachedAccess = null, accessPending = null;
const problem = (code, message, status) => new CommandError(code, message, status);
function productionConfig(env = process.env) {
    const projectId = env.FIREBASE_PROJECT_ID, apiKey = env.FIREBASE_API_KEY;
    let account, database;
    try { account = JSON.parse(env.FIREBASE_SERVICE_ACCOUNT_JSON); database = new URL(env.FIREBASE_DATABASE_URL); } catch { throw problem('NOT_CONFIGURED','Commandes serveur non configurées.',503); }
    if (!projectId || !apiKey || account.project_id !== projectId || !account.client_email || !account.private_key || database.protocol !== 'https:' || !/\.(firebaseio\.com|firebasedatabase\.app)$/.test(database.hostname) || database.pathname !== '/' || database.search || database.username || database.password) throw problem('NOT_CONFIGURED','Configuration serveur invalide.',503);
    return { projectId, apiKey, account, database: database.origin, auth: 'https://identitytoolkit.googleapis.com/v1', access: () => accessToken(account) };
}
async function accessToken(account) {
    const now = Math.floor(Date.now()/1000);
    if (cachedAccess?.email === account.client_email && cachedAccess.until > now + 60) return cachedAccess.token;
    if (accessPending) return accessPending;
    accessPending = (async () => {
        const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url');
        const unsigned = encode({ alg:'RS256',typ:'JWT' }) + '.' + encode({ iss:account.client_email, scope:'https://www.googleapis.com/auth/firebase.database https://www.googleapis.com/auth/userinfo.email', aud:'https://oauth2.googleapis.com/token', iat:now, exp:now+3600 });
        const assertion = unsigned + '.' + crypto.sign('RSA-SHA256',Buffer.from(unsigned),account.private_key).toString('base64url');
        const response = await fetch('https://oauth2.googleapis.com/token', { method:'POST', headers:{'content-type':'application/x-www-form-urlencoded'}, body:new URLSearchParams({grant_type:'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion}), signal:AbortSignal.timeout(8000) });
        const data = await response.json();
        if (!response.ok || !data.access_token) throw problem('SERVER_AUTH','Accès serveur indisponible.',503);
        cachedAccess = {email:account.client_email,token:data.access_token,until:now+Math.min(Number(data.expires_in)||3600,3600)};
        return data.access_token;
    })().finally(()=>{accessPending=null;});
    return accessPending;
}
function emulatorConfig(env = process.env) {
    if (env.LAN_COMMANDS_TEST !== '1' || env.FIREBASE_DATABASE_EMULATOR_HOST !== '127.0.0.1:9000' || env.FIREBASE_AUTH_EMULATOR_HOST !== '127.0.0.1:9099' || env.VERCEL || env.NODE_ENV === 'production') throw problem('TEST_CONFIG','Invalid test configuration.',500);
    return { projectId:'demo-lan-demain', apiKey:'demo-key', database:'http://127.0.0.1:9000', namespace:'demo-lan-demain-default-rtdb', auth:'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1', access:async()=> 'owner' };
}
async function verifyIdentity(config, token) {
    if (typeof token !== 'string' || token.length > 12000) throw problem('AUTH','Connexion requise.',401);
    let claims;
    try { claims=JSON.parse(Buffer.from(token.split('.')[1],'base64url').toString()); } catch { throw problem('AUTH','Session invalide.',401); }
    const now=Math.floor(Date.now()/1000);
    if(claims.aud!==config.projectId || claims.iss!=='https://securetoken.google.com/'+config.projectId || claims.exp<=now || !claims.sub) throw problem('AUTH','Session expirée ou invalide.',401);
    const response=await fetch(config.auth+'/accounts:lookup?key='+encodeURIComponent(config.apiKey),{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({idToken:token}),signal:AbortSignal.timeout(8000)});
    const body=await response.json(), user=body.users?.[0];
    if(!response.ok || !user || user.localId!==claims.sub || user.disabled || (user.validSince && Number(claims.auth_time)<Number(user.validSince))) throw problem('AUTH','Session expirée ou révoquée.',401);
    return {uid:user.localId,idToken:token};
}
function createStore(config) {
    async function request(relative, options={}) {
        if(!/^(?:lan|status)(?:\/[A-Za-z0-9_-]+)*$/.test(relative)) throw problem('PATH','Invalid server path.',500);
        const url=new URL('/'+relative+'.json',config.database);
        if(config.namespace) url.searchParams.set('ns',config.namespace);
        const response=await fetch(url,{...options,headers:{authorization:'Bearer '+await config.access(),'content-type':'application/json',...options.headers},signal:AbortSignal.timeout(8000)});
        if(!response.ok && response.status!==412) throw problem('DATABASE','Base de données indisponible.',503);
        return response;
    }
    return {
        async get(relative) { return (await request(relative)).json(); },
        async updateAsUser(relative,value,idToken) {
            if(relative!=='lan'||typeof idToken!=='string')throw problem('AUTH','Session requise pour terminer la création.',401);
            const url=new URL('/lan.json',config.database);
            if(config.namespace)url.searchParams.set('ns',config.namespace);
            url.searchParams.set('auth',idToken);
            const response=await fetch(url,{method:'PATCH',headers:{'content-type':'application/json'},body:JSON.stringify(value),signal:AbortSignal.timeout(8000)});
            if(!response.ok)throw problem('CONFLICT','La nouvelle LAN a déjà été créée ou le cycle a changé.',409);
            return response.json();
        },
        async update(relative,value) { return (await request(relative,{method:'PATCH',body:JSON.stringify(value)})).json(); },
        async transaction(relative, transform) {
            const deadline=Date.now()+20000;
            for(let attempt=0;attempt<16 && Date.now()<deadline;attempt++) {
                const read=await request(relative,{headers:{'X-Firebase-ETag':'true'}});
                const current=await read.json(), etag=read.headers.get('etag');
                if(!etag) throw problem('DATABASE','Transaction indisponible.',503);
                const next=await transform(current);
                if(!Object.hasOwn(next,'value')) return next.result;
                const write=await request(relative,{method:'PUT',headers:{'if-match':etag},body:JSON.stringify(next.value)});
                if(write.ok) return next.result;
                await new Promise(resolve=>setTimeout(resolve,Math.min(10+attempt*10,100)));
            }
            throw problem('CONFLICT','Plusieurs actions simultanées. Réessayez.',409);
        }
    };
}
module.exports={productionConfig,emulatorConfig,verifyIdentity,createStore};
