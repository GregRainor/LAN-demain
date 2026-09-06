'use strict';
const {CommandError}=require('./errors.cjs');
const DEFAULT_LIMITS={user:1200,global:12000};
async function consumeQuota(store,uid,weight=1,{now=Date.now(),userLimit=DEFAULT_LIMITS.user,globalLimit=DEFAULT_LIMITS.global,bucket='integrations'}={}){
    if(!Number.isInteger(weight)||weight<1||weight>100)throw new CommandError('INVALID','Quota invalide.',400);
    if(!['integrations','commands','access','privacy'].includes(bucket))throw new Error('Invalid quota bucket');
    const window=Math.floor(now/3600000),maxUser=Math.max(1,Math.min(5000,userLimit)),maxGlobal=Math.max(1,Math.min(50000,globalLimit));
    return store.transaction('lan/serviceState/'+(bucket==='integrations'?'quota':'quota_'+bucket),current=>{
        const value=current?.window===window?structuredClone(current):{window,total:0,users:{}};
        if((value.users[uid]||0)+weight>maxUser||value.total+weight>maxGlobal)throw new CommandError('QUOTA','Limite de requêtes atteinte. Réessaie plus tard.',429);
        if(!Object.hasOwn(value.users,uid)&&Object.keys(value.users).length>=1000)throw new CommandError('QUOTA','Limite de cette instance atteinte.',429);
        value.users[uid]=(value.users[uid]||0)+weight;value.total+=weight;
        return {value,result:{remainingUser:maxUser-value.users[uid],remainingGlobal:maxGlobal-value.total,resetAt:(window+1)*3600000}};
    });
}
module.exports={consumeQuota,DEFAULT_LIMITS};
