/* Pure calendar conversions; locale and the LAN's IANA zone are independent. */
const LanTime=(()=>{
    const defaultZone=()=>typeof instanceConfig!=='undefined'?instanceConfig.timeZone:Intl.DateTimeFormat().resolvedOptions().timeZone;
    function zone(value){const name=value||defaultZone();try{new Intl.DateTimeFormat('en',{timeZone:name}).format(0);return name;}catch{throw new Error('Fuseau horaire IANA invalide.');}}
    function parts(value,timeZone){const date=value instanceof Date?value:new Date(value);const p=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:zone(timeZone),year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).formatToParts(date).map(p=>[p.type,p.value]));return {year:+p.year,month:+p.month,day:+p.day,hour:+p.hour,minute:+p.minute,second:+p.second};}
    const pad=n=>String(n).padStart(2,'0');
    function day(value,timeZone){const p=parts(value,timeZone);return p.year+'-'+pad(p.month)+'-'+pad(p.day);}
    function clock(value,timeZone){const p=parts(value,timeZone);return pad(p.hour)+':'+pad(p.minute);}
    function fromWall(dayKey,time,timeZone,choice='earlier'){
        const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(dayKey||''),t=/^(\d{2}):(\d{2})$/.exec(time||'');
        if(!m||!t||+t[1]>23||+t[2]>59)throw new Error('Date ou heure invalide.');
        const target=Date.UTC(+m[1],+m[2]-1,+m[3],+t[1],+t[2]);const canonical=new Date(target);
        if(canonical.getUTCMonth()!==+m[2]-1||canonical.getUTCDate()!==+m[3])throw new Error('Date invalide.');
        const zoneName=zone(timeZone),offsets=new Set();
        for(const delta of [-36,0,36]){const instant=target+delta*3600000,p=parts(instant,zoneName);offsets.add(Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute,p.second)-instant);}
        const matches=[...offsets].map(offset=>target-offset).filter(instant=>day(instant,zoneName)===dayKey&&clock(instant,zoneName)===time).sort((a,b)=>a-b);
        if(!matches.length)throw new Error('Cette heure n’existe pas lors du changement d’heure. Choisis une autre heure.');
        return new Date(choice==='later'?matches[matches.length-1]:matches[0]);
    }
    function eventPatch(input,settings){const timeZone=zone(settings?.lanTimeZone),date=input.date||settings?.lanDate;return {...input,timeZone,scheduledAt:date&&input.time?fromWall(date,input.time,timeZone).getTime():null};}
    function schedulePatch(input){const out={...input,lanTimeZone:zone(input.lanTimeZone)};out.lanStartsAt=null;out.lanEndsAt=null;if(out.lanDate&&out.lanStartTime){out.lanStartsAt=fromWall(out.lanDate,out.lanStartTime,out.lanTimeZone).getTime();out.lanEndsAt=fromWall(out.lanEndDate||out.lanDate,out.lanStartTime,out.lanTimeZone).getTime()+6*3600000;}return out;}
    return {defaultZone,zone,parts,day,clock,fromWall,schedulePatch,eventPatch};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=LanTime;
