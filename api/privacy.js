import quota from '../server/quota.cjs';
import locale from '../server/locale.cjs';
import privacy from '../server/privacy.cjs';
import rest from '../server/firebase-rest.cjs';
import errors from '../server/errors.cjs';
import {guard} from './_guard.js';
export function createPrivacyHandler({configFactory=rest.productionConfig,originGuard=guard}={}){
    return async(req,res)=>{
        locale.localizeResponse(req,res);
        res.setHeader('Cache-Control','no-store');if(req.method!=='POST')return res.status(405).json({error:'Utilisez POST.'});if(originGuard(req,res,{strict:true}))return;
        try{
            const raw=typeof req.body==='string'?req.body:JSON.stringify(req.body||{});if(Buffer.byteLength(raw)>1024)return res.status(413).json({error:'Requête trop volumineuse.'});
            let input;try{input=JSON.parse(raw);}catch{return res.status(400).json({error:'Requête invalide.'});}
            if(!input||Object.keys(input).some(key=>!['kind','scope','operationId','resume'].includes(key)))return res.status(400).json({error:'Requête invalide.'});
            const config=configFactory(),actor=await rest.verifyIdentity(config,/^Bearer (.+)$/.exec(req.headers.authorization||'')?.[1]),store=rest.createStore(config);
            await quota.consumeQuota(store,actor.uid,input.kind==='export'?20:10,{bucket:'privacy',userLimit:120,globalLimit:1200});
            if(input.kind==='export')return res.status(200).json(await privacy.exportData(store,actor,input.scope));
            if(!['anonymize','delete-account'].includes(input.kind))return res.status(400).json({error:'Opération invalide.'});
            const result=await privacy.eraseData(store,actor,input.kind,{operationId:input.operationId||'legacy',resume:input.resume===true});
            if(input.kind==='delete-account'){
                const response=await fetch(config.auth+'/accounts:delete?key='+encodeURIComponent(config.apiKey),{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({idToken:actor.idToken}),signal:AbortSignal.timeout(8000)});
                if(!response.ok)throw new errors.CommandError('AUTH_DELETE_PENDING','Les données sont traitées. Reprends cette demande pour terminer la suppression du compte.',503);
            }
            return res.status(200).json(result);
        }catch(error){const known=error instanceof errors.CommandError;return res.status(known?error.status:503).json({code:known?error.code:'UNAVAILABLE',error:known?error.message:'Opération interrompue. Reprends la même demande.'});}
    };
}
export default createPrivacyHandler();
