/* Summary subscriptions keep attendance exact; full archives load only by selected key. */
const LanHistory=(()=>{
 function create({db,session}){let index={},handler=()=>{},stamp=0;const loaded=new Map(),pending=new Map(),pins=new Set();
 const fingerprint=e=>JSON.stringify([e?.timestamp,e?.revision,e?.phase,!!e?.tcgArchive]);
 function publish(){if(session.active)handler(Object.fromEntries(Object.entries(index).map(([id,entry])=>[id,loaded.get(id)?.value||entry])));}
 async function load(id,{notify=false,pin=false}={}){if(!/^[A-Za-z0-9_-]{1,128}$/.test(id||''))throw Error('Archive invalide.');if(pin)pins.add(id);const cached=loaded.get(id);if(cached){if(notify)publish();return cached.value;}if(pending.has(id)){const result=await pending.get(id);if(notify)publish();return result;}
 const generation=stamp;const task=db.ref('lan/history/'+id).once('value').then(snapshot=>{if(!session.active||generation!==stamp)throw Error('Session terminée.');const value=snapshot.val();if(value){if(loaded.size>=8){const evict=[...loaded.keys()].find(key=>!pins.has(key));if(evict)loaded.delete(evict);}loaded.set(id,{value,fingerprint:fingerprint(index[id])});}if(notify)publish();return value;}).finally(()=>{if(pending.get(id)===task)pending.delete(id);});pending.set(id,task);return task;}
 function start(callback,onError){handler=callback;session.defer(()=>{stamp++;index={};loaded.clear();pending.clear();pins.clear();handler=()=>{};});session.listen(db.ref('lan/historyIndex'),snapshot=>{index=snapshot.val()||{};for(const [id,row]of loaded)if(!index[id]||row.fingerprint!==fingerprint(index[id]))loaded.delete(id);publish();for(const id of pins)if(index[id]&&!loaded.has(id))load(id,{notify:true}).catch(onError||(()=>{}));},onError);}
 function remove(id,onlyCards=false){if(!/^[A-Za-z0-9_-]{1,128}$/.test(id||''))return Promise.reject(Error('Archive invalide.'));const suffix=onlyCards?'/tcgArchive':'';return db.ref('lan').update({['history/'+id+suffix]:null,['historyIndex/'+id+suffix]:null});}
 return {start,load,remove};
 }
 return {create};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=LanHistory;
