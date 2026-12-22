// Shared by the local preview and the public site. Only published data enters.
const DeidiVinoPicks=(()=>{
 'use strict';
 function berlinDay(now=new Date()){
  const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Berlin',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);
  const part=k=>parts.find(p=>p.type===k).value;
  return part('year')+'-'+part('month')+'-'+part('day');
 }
 const epoch=Date.UTC(2026,0,5),dayMs=86400000;
 const cycle=day=>Math.floor((Date.parse(day+'T00:00:00Z')-epoch)/(14*dayMs));
 const norm=s=>String(s||'').trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/ß/g,'ss').replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ');
 const grapes=w=>[...new Set(String(w.grape||'').split(/[,;\/&+]/).map(norm).filter(x=>x&&!['cuvee','nicht angegeben','unbekannt'].includes(x)))];
 const band=w=>w.price<=12?0:w.price<=20?1:2;
 function seasonal(w,month){
  const c=norm(w.category);
  if(month===12)return c==='prickelnd'||c==='rotwein';
  if(month>=5&&month<=8)return ['weisswein','rose','prickelnd'].includes(c);
  if(month>=9||month<=2)return c==='rotwein';
  return c==='weisswein'||c==='prickelnd';
 }
 const winKey=w=>norm(w.winery).replace(/^weingut /,'');
 function hash(s){let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);h=Math.imul(h^(h>>>16),0x85ebca6b);h=Math.imul(h^(h>>>13),0xc2b2ae35);return ((h^(h>>>16))>>>0)/4294967296}
 function select(wines,plan={},day=berlinDay()){
  const available=w=>['Direkt verfügbar','Nur noch wenige Flaschen','Nur noch 1 Flasche'].includes(w.availability);
  const accepted=(Array.isArray(wines)?wines:[]).filter(available);
  if(!plan.enabled)return accepted.filter(w=>w.featured).slice(0,6).map(w=>({wine:w,note:'',personal:false}));
  const map=new Map(accepted.map(w=>[w.id,w])),out=[],chosen=new Set();
  const add=(wine,note,personal)=>{if(!wine||chosen.has(wine.id))return;out.push({wine,note,personal});chosen.add(wine.id)};
  for(const p of (plan.pins||[]).slice(0,2))if(p&&(!p.until||day<=p.until))add(map.get(p.id),p.note||'',true);
  const pool=[...new Set(plan.pool||[])].map(id=>map.get(id)).filter(Boolean);
  const segment=cycle(day),month=new Date(epoch+segment*14*dayMs).getUTCMonth()+1;
  for(let i=0;i<4;i++){
   const wineries=new Set(out.map(x=>winKey(x.wine))),varieties=new Set(out.flatMap(x=>grapes(x.wine)));
   const bands=[0,0,0];for(const x of out)bands[band(x.wine)]++;
   let winner=null,max=-Infinity;
   for(const w of pool){
    if(chosen.has(w.id))continue;
    const g=grapes(w),score=(w.availability==='Nur noch 1 Flasche'?-28:0)+
      (winKey(w)&&!wineries.has(winKey(w))?11:0)+
      (g.length&&!g.some(x=>varieties.has(x))?7:0)+(bands[band(w)]<2?9:0)+
      (seasonal(w,month)?2:0)+hash(segment+'|'+i+'|'+w.id)*6;
    if(score>max||(score===max&&winner&&w.id<winner.id)){max=score;winner=w}
   }
   if(!winner)break;
   add(winner,'',false);
  }
  return out;
 }
 return {select,berlinDay,cycle};
})();

export default DeidiVinoPicks;
