'use strict';
const allowed=new Set(['api.steampowered.com','store.steampowered.com','api.isthereanydeal.com','catalog.gamepass.com','displaycatalog.mp.microsoft.com','fr.wikipedia.org','en.wikipedia.org']);
const cache=new Map(),pending=new Map();const MAX_CACHE_BYTES=16*1024*1024;let cacheBytes=0;
function validate(url){const parsed=new URL(url);if(parsed.protocol!=='https:'||parsed.username||parsed.password||parsed.port||!allowed.has(parsed.hostname))throw new Error('Upstream destination rejected');return parsed;}
async function boundedFetch(url,options={}){
    const parsed=validate(url);const method=options.method||'GET';const key=method+':'+parsed.href+':'+JSON.stringify(options.body||'');
    const hit=cache.get(key);if(hit&&hit.until>Date.now())return new Response(hit.body,{status:hit.status,headers:hit.headers});
    if(pending.has(key)){const row=await pending.get(key);return new Response(row.body,{status:row.status,headers:row.headers});}
    if(pending.size>=64)throw new Error('Upstream concurrency limit');
    const task=(async()=>{
        const controller=new AbortController();const stop=()=>controller.abort();options.signal?.addEventListener('abort',stop,{once:true});if(options.signal?.aborted)stop();
        const timer=setTimeout(stop,8000);
        try{
            const response=await fetch(parsed,{...options,redirect:'error',signal:controller.signal});
            const limit=4*1024*1024;if(Number(response.headers.get('content-length'))>limit)throw new Error('Upstream response too large');
            const chunks=[];let size=0;const reader=response.body?.getReader();
            if(reader)try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>limit){await reader.cancel();throw new Error('Upstream response too large');}chunks.push(value);}}finally{reader.releaseLock();}
            const body=Buffer.concat(chunks),row={body,status:response.status,headers:{'content-type':response.headers.get('content-type')||'application/octet-stream'},until:Date.now()+300000};
            if(response.ok&&method==='GET'){
                if(cache.has(key)){cacheBytes-=cache.get(key).body.length;cache.delete(key);}
                while(cache.size>=128||cacheBytes+size>MAX_CACHE_BYTES){const oldest=cache.keys().next().value;if(oldest===undefined)break;cacheBytes-=cache.get(oldest).body.length;cache.delete(oldest);}
                cache.set(key,row);cacheBytes+=size;
            }
            return row;
        }finally{clearTimeout(timer);options.signal?.removeEventListener('abort',stop);}
    })();pending.set(key,task);
    try{const row=await task;return new Response(row.body,{status:row.status,headers:row.headers});}finally{pending.delete(key);}
}
module.exports={boundedFetch,validate};
