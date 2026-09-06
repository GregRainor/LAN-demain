/* One presence lease per browser session; closing a phone cannot remove a PC. */
const LanPresence=(()=>{
 function create({db,session,user,device}){const ref=db.ref('/status/'+user.uid).push();session.defer(()=>{ref.remove().then(()=>ref.onDisconnect().cancel()).catch(()=>{});});
 function write(){if(!session.active)return;const value={state:'online',name:user.displayName||'Joueur',device};value[device==='bureau'?'avatar':'photo']=user.photoURL||null;ref.onDisconnect().remove();return ref.set(value);}
 function reassert(status,connected){if(!session.active||!connected)return;const current=status?.[user.uid];if(current?.[ref.key]||typeof current?.name==='string')return;return write();}
 return {ref,key:ref.key,write,reassert};
 }
 return {create};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=LanPresence;
