/* Private API transport: bounded concurrent work, shared requests, cancellation per session. */
const LanApi=(()=>{
    const inFlight=new Map(),cache=new Map(),controllers=new Set();let generation=0;
    async function fetchPrivate(relative,options={}){
        const url=new URL(relative,location.origin);if(url.origin!==location.origin||!/^\/api\/[a-z-]+$/.test(url.pathname))throw new Error('API destination rejected.');
        const user=firebase.auth().currentUser;if(!user)throw new Error('Connexion requise.');
        const stamp=generation,key=user.uid+':'+url.href,cacheable=!url.searchParams.has('refresh')&&!options.signal;
        const hit=cacheable?cache.get(key):null;if(hit&&hit.until>Date.now())return new Response(hit.text,{status:200,headers:{'content-type':'application/json'}});
        if(inFlight.has(key))return (await inFlight.get(key)).clone();
        if(inFlight.size>=48)throw new Error('Trop de recherches simultanées. Réessaie dans un instant.');
        const controller=new AbortController();controllers.add(controller);const stop=()=>controller.abort();options.signal?.addEventListener('abort',stop,{once:true});if(options.signal?.aborted)stop();const timer=setTimeout(stop,30000);
        const task=(async()=>{
            const token=await user.getIdToken();if(generation!==stamp||firebase.auth().currentUser?.uid!==user.uid)throw new Error('Session terminée.');
            const response=await fetch(url,{...options,headers:{...options.headers,"accept-language":LanLocale.language,authorization:'Bearer '+token},signal:controller.signal});
            if(generation!==stamp)throw new Error('Session terminée.');
            if(cacheable&&response.ok){const text=await response.clone().text();if(text.length<512000){if(cache.size>=64)cache.delete(cache.keys().next().value);cache.set(key,{text,until:Date.now()+300000});}}
            return response;
        })().finally(()=>{clearTimeout(timer);options.signal?.removeEventListener('abort',stop);controllers.delete(controller);if(inFlight.get(key)===task)inFlight.delete(key);});
        inFlight.set(key,task);return (await task).clone();
    }
    function reset(){generation++;controllers.forEach(c=>c.abort());controllers.clear();inFlight.clear();cache.clear();}
    return {fetch:fetchPrivate,reset};
})();
