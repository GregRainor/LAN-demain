import locale from '../server/locale.cjs';
import rest from '../server/firebase-rest.cjs';
import access from '../server/access.cjs';
import quota from '../server/quota.cjs';
import errors from '../server/errors.cjs';

export function hostAllowed(value,env=process.env){
    try{const url=new URL(value);if(url.username||url.password)return false;const configured=[...(env.APP_ORIGINS||'').split(','),env.VERCEL_URL?'https://'+env.VERCEL_URL:''].filter(Boolean).map(origin=>new URL(origin.trim()).origin);return configured.includes(url.origin);}catch{return false;}
}
export function guard(req,res,{strict=false}={}){
    locale.localizeResponse(req,res);
    const origin=req.headers.origin||req.headers.referer;
    if((!origin&&strict)||(origin&&!hostAllowed(origin))){res.status(403).json({error:'Origine non autorisée.'});return true;}
    return false;
}
export async function integrationGuard(req,res,{weight=1,configFactory=rest.productionConfig,env=process.env}={}){
    // Authenticated responses must never bypass membership through a CDN hit.
    const set=res.setHeader.bind(res);res.setHeader=(key,value)=>set(key,key.toLowerCase()==='cache-control'?'private, no-store':value);
    res.setHeader('Cache-Control','private, no-store');
    if(req.method!=='GET'){res.status(405).json({error:'Utilisez GET.'});return true;}
    if(guard(req,res,{strict:true}))return true;
    if(env.LAN_INTEGRATIONS_ENABLED!=='true'){res.status(503).json({code:'INTEGRATIONS_DISABLED',error:'Les intégrations sont désactivées sur cette instance.'});return true;}
    const query=req.query||{};
    if(Object.keys(query).length>8||Object.entries(query).some(([key,value])=>key.length>30||typeof value!=='string'||value.length>300)||String(req.url||'').length>2048){res.status(413).json({error:'Requête trop volumineuse.'});return true;}
    if(query.appid&&!/^\d{1,10}$/.test(query.appid)){res.status(400).json({error:'Identifiant de jeu invalide.'});return true;}
    if(query.market&&!/^[A-Z]{2}$/i.test(query.market)||query.language&&!/^[a-z]{2}-[a-z]{2}$/i.test(query.language)){res.status(400).json({error:'Langue ou marché invalide.'});return true;}
    try{
        const config=configFactory(),actor=await rest.verifyIdentity(config,/^Bearer (.+)$/.exec(req.headers.authorization||'')?.[1]),store=rest.createStore(config);
        await access.requireMember(store,actor);
        const policy=await store.get('lan/servicePolicy');if(policy?.integrationsEnabled!==true){res.status(503).json({error:'Intégrations temporairement arrêtées.'});return true;}
        await quota.consumeQuota(store,actor.uid,weight,{userLimit:Number(env.LAN_API_USER_QUOTA)||1200,globalLimit:Number(env.LAN_API_GLOBAL_QUOTA)||12000});
        return false;
    }catch(error){const known=error instanceof errors.CommandError;res.status(known?error.status:503).json({code:known?error.code:'UNAVAILABLE',error:known?error.message:'Intégration indisponible.'});return true;}
}
