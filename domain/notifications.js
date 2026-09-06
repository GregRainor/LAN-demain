/* Notification ordering and unread state are independent of the interface. */
const LanNotifications=(()=>{
 const list=value=>Object.entries(value||{}).filter(([,v])=>v&&typeof v==='object').map(([id,v])=>({...v,id})).sort((a,b)=>(Number(b.timestamp)||0)-(Number(a.timestamp)||0)||a.id.localeCompare(b.id));
 const unread=value=>list(value).filter(n=>!n.read).length;
 const readPatch=value=>Object.fromEntries(list(value).filter(n=>!n.read).map(n=>[n.id+'/read',true]));
 return {list,unread,readPatch};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=LanNotifications;
