// Dieselbe redaktionelle Auswahl für lokale Vorschau und veröffentlichte Website.
const DeidiVinoPicks=(()=>{
 'use strict';
 const titles={fest:'Weine fürs Fest und Neujahr',spring:'Weine für den Frühling',
  summer:'Weine für den Sommer',autumn:'Weine für den Herbst',winter:'Weine für den Winter'};
 const fallback='Ausgewählte Weine';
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
 function season(day){
  const month=Number(day.slice(5,7)),d=Number(day.slice(8,10));
  if((month===12&&d>=15)||(month===1&&d<=6))return 'fest';
  if(month>=3&&month<=5)return 'spring';
  if(month>=6&&month<=8)return 'summer';
  if(month>=9&&month<=11)return 'autumn';
  return 'winter';
 }
 function heading(plan={},day=berlinDay()){
  if(!plan.enabled)return fallback;
  return plan.title_mode==='season' ? titles[season(day)]||fallback : plan.title||fallback;
 }
 function theme(plan={},day=berlinDay()){
  if(Object.hasOwn(titles,plan.theme))return plan.theme;
  if(plan.title_mode==='season')return season(day);
  const s=norm(plan.title);
  if(/\b(fest\b|festtag|weihnacht|silvester|neujahr|feier)/.test(s))return 'fest';
  if(/\b(fruhling|spargel|ostern)/.test(s))return 'spring';
  if(/\b(sommer|grill|terrasse|balkon)/.test(s))return 'summer';
  if(/\b(herbst|pilz)/.test(s))return 'autumn';
  if(/\b(winter|kamin)/.test(s))return 'winter';
  const boundary=new Date(epoch+cycle(day)*14*dayMs).toISOString().slice(0,10);
  return season(boundary);
 }
 function fits(w,key){
  const c=norm(w.category);
  if(key==='fest')return c==='prickelnd'?9:c==='rotwein'?7:c==='weisswein'?3:1;
  if(key==='spring')return c==='weisswein'?8:['rose','prickelnd'].includes(c)?5:0;
  if(key==='summer')return ['rose','weisswein','prickelnd'].includes(c)?8:1;
  if(key==='autumn')return c==='rotwein'?8:c==='weisswein'?4:0;
  return c==='rotwein'?8:c==='prickelnd'?5:1;
 }
 const winKey=w=>norm(w.winery).replace(/^weingut /,'');
 const textHits=(w,title)=>{
  if(!title)return 0;
  const t=' '+norm(title)+' ';
  const words=[...grapes(w),norm(w.category)].filter(x=>x&&x!=='wein');
  return words.some(x=>t.includes(' '+x+' '))?10:0;
 };
 function hash(s){let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);h=Math.imul(h^(h>>>16),0x85ebca6b);h=Math.imul(h^(h>>>13),0xc2b2ae35);return ((h^(h>>>16))>>>0)/4294967296}
 function select(wines,plan={},day=berlinDay()){
  const available=w=>['Direkt verfügbar','Nur noch wenige Flaschen','Nur noch 1 Flasche'].includes(w.availability);
  const accepted=(Array.isArray(wines)?wines:[]).filter(available);
  if(!plan.enabled)return accepted.filter(w=>w.featured).slice(0,6).map(w=>({wine:w,note:'',personal:false}));
  const map=new Map(accepted.map(w=>[w.id,w])),out=[],chosen=new Set();
  const add=(wine,note,personal)=>{if(!wine||chosen.has(wine.id))return;out.push({wine,note,personal});chosen.add(wine.id)};
  for(const p of (plan.pins||[]).slice(0,2))if(p&&(!p.until||day<=p.until))add(map.get(p.id),p.note||'',true);
  const pool=plan.pool_mode==='all'?accepted:[...new Set(plan.pool||[])].map(id=>map.get(id)).filter(Boolean);
  const segment=cycle(day),mood=theme(plan,day),title=plan.title_mode==='season'?'':plan.title;
  const required=new Set(out.map(x=>norm(x.wine.category)).filter(x=>x&&x!=='wein'));
  for(let i=0;i<4;i++){
   const wineries=new Set(out.map(x=>winKey(x.wine))),varieties=new Set(out.flatMap(x=>grapes(x.wine)));
   const categories=new Set(out.map(x=>norm(x.wine.category)));
   const bands=[0,0,0];for(const x of out)bands[band(x.wine)]++;
   let winner=null,max=-Infinity;
   const remaining=pool.filter(w=>!chosen.has(w.id));
   const comfortable=remaining.filter(w=>w.availability!=='Nur noch 1 Flasche');
   for(const w of (comfortable.length?comfortable:remaining)){
    const g=grapes(w),c=norm(w.category);
    const score=
      (winKey(w)&&!wineries.has(winKey(w))?10:0)+
      (g.length&&!g.some(x=>varieties.has(x))?6:0)+(bands[band(w)]<2?9:0)+
      fits(w,mood)+textHits(w,title)+(!categories.has(c)?4:0)+
      (required.size===1&&required.has(c)&&i===0?2:0)+hash(segment+'|'+i+'|'+w.id)*7;
    if(score>max||(score===max&&winner&&w.id<winner.id)){max=score;winner=w}
   }
   if(!winner)break;
   add(winner,'',false);
  }
  return out;
 }
 return {select,berlinDay,cycle,heading,theme};
})();

export default DeidiVinoPicks;
