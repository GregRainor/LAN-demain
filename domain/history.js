/* Compact archive index: no snapshots, images, journals or card instances. */
const LanHistoryDomain=(()=>{
 function summary(entry,id){if(!entry||typeof entry!=='object')return null;const out={_summary:true,_id:id,name:entry.name||'LAN',date:entry.date||'',timestamp:Number(entry.timestamp)||0,phase:entry.phase||'archived',votes:entry.votes||{},topGames:entry.topGames||[],revision:Number(entry.snapshot?.revision)||0};if(entry.tcgArchive?.setCards)out.tcgArchive={setName:entry.tcgArchive.setName||'Set archivé',setCards:{},cardCount:Object.keys(entry.tcgArchive.setCards).length};return out;}
 const index=history=>Object.fromEntries(Object.entries(history||{}).map(([id,entry])=>[id,summary(entry,id)]).filter(([,v])=>v));
 return {summary,index};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=LanHistoryDomain;
