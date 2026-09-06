import quota from '../server/quota.cjs';
import locale from '../server/locale.cjs';
import access from '../server/access.cjs';
import rest from '../server/firebase-rest.cjs';
import errors from '../server/errors.cjs';
import { guard } from './_guard.js';
export function createAccessHandler({configFactory=rest.productionConfig,originGuard=guard}={}){
    return async (req,res)=>{
        locale.localizeResponse(req,res);
        res.setHeader('Cache-Control','no-store');
        if(req.method!=='POST')return res.status(405).json({error:'Utilisez POST.'});
        if(originGuard(req,res,{strict:true}))return;
        try{
            const raw=typeof req.body==='string'?req.body:JSON.stringify(req.body||{});
            if(Buffer.byteLength(raw)>2048)return res.status(413).json({error:'Requête trop volumineuse.'});
            let command;try{command=JSON.parse(raw);}catch{return res.status(400).json({error:'Requête invalide.'});}
            const config=configFactory();
            const actor=await rest.verifyIdentity(config,/^Bearer (.+)$/.exec(req.headers.authorization||'')?.[1]);
            const store=rest.createStore(config);
            await quota.consumeQuota(store,actor.uid,1,{bucket:'access',userLimit:120,globalLimit:1200});
            return res.status(200).json(await access.executeAccess(store,actor,command));
        }catch(error){const known=error instanceof errors.CommandError;return res.status(known?error.status:503).json({code:known?error.code:'UNAVAILABLE',error:known?error.message:'Service indisponible.'});}
    };
}
export default createAccessHandler();
