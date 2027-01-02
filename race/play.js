import {profile} from './performance.js';
import {commonTeams,readCup,standings,classify,stages,key as cupKey} from './cup.js';
import {raceForm} from './form.js';
import {xboxMode,xboxContext,forceCanvas} from './compatibility.js';
let replay,results;
import {radio} from './broadcast.js';
import {soundtrack} from './sound.js';
const audio=soundtrack();
let report;
import {orders,order} from './tactics.js';
import {nameplates} from './names.js';
import {t,languages,decimal} from './language.js';
import {controller} from './controls.js';
import {runIn,bell} from './velodrome.js';
let chart,tourmaletChart,church,summit,aurelia,warning,conditions,Race;
const data=typeof __RACE_MENU__!=='undefined'?__RACE_MENU__:(await import('./catalog.js')).catalog();
const {foot,cipressa,tourmaletFinal}=data;
for(const entry of data.races){
 let index=0;
 entry.field=entry.teams.flatMap(team=>team.riders.map(([bib,name])=>{
  const [stones,climb,stamina,kick,punch,type]=entry.ratings[index++];
  return {bib,name,team,stones,climb,stamina,kick,punch,type};
 }));
}
let [paris,ronde,sanremo,tourmalet]=data.races;
let modes=data.modes.map(([name,start,i])=>[name,start,,,data.races[i]]);
let event=paris, {teams,field}=event,trace;



const $=id=>document.getElementById(id);
const keys=new Set();
const sprintKey=code=>['ShiftLeft','ShiftRight','Enter','NumpadEnter','Space'].includes(code);
let sprintTap=false,steerTap=0;
let race,render,playing=false,last=0,view=0,frame=0,savedAt=0,lastGelCount=-1;
const eligible=commonTeams(data.races.slice(0,3));
let cup=readCup(eligible),series=false,soloMode,volatile=false;
const testChannel=typeof __ROUBAIX_TEST__!=='undefined'&&__ROUBAIX_TEST__;
const storageKey=()=>series?cupKey+'-ride':(testChannel?'test-':'')+(event===sanremo?({9:'poggio',10:'cipressa',11:'capi'})[$('mode').value]+'-2024-v1':event===tourmalet?({12:'tourmalet-final',13:'tourmalet-express',14:'tourmalet-full'})[$('mode').value]+'-v1':'pave-full-2024-v1');
function saved(){
 try{return JSON.parse(localStorage.getItem(storageKey()))}catch{return null}
}
function checkpoint(){
 if(!race||race.course.start!==0&&event!==sanremo&&event!==tourmalet)return;
 try{
  if(race.player.done){
   if(saved()?.mode===$('mode').value)localStorage.removeItem(storageKey());
   return;
  }
  const state={difficulty:race.difficulty,stats:race.stats,setup:race.setup,strategy:race.strategy,runIn:true,weather:race.weather,mode:$('mode').value,time:race.time,bib:race.player.bib,assist:race.assist,
   pack:race.pack.map(({bib,x,lane,v,energy,kickLeft,gels,ready,form,load,crank,gear,hub,passUntil,passLane,stand,fatigue,strain,repair,exposure,limit,faults,fault,done})=>({bib,x,lane,v,energy,kickLeft,gels,ready,form,load,crank,gear,hub,passUntil,passLane,stand,fatigue,strain,repair,exposure,limit,faults,fault,done}))};
  localStorage.setItem(storageKey(),JSON.stringify(state));savedAt=race.time;
 }catch{/* Local storage may be disabled in private browsing. */}
}
function continueRide(){
 const state=saved();if(!state)return;
 $('race').value=raceKey(state.mode);modeList(state.mode);
 $('mode').value=state.mode;choose();
 const rider=field.find(r=>r.bib===state.bib);
 $('team').value=teams.indexOf(rider.team);riders();$('rider').value=state.bib;ratings();
 $('tyres').value=(state.setup?.width??32)+' mm';$('psi').value=(state.setup?.pressure??4)+' bar';
 $('failures').checked=!!state.setup?.failures;
 $('difficulty').value=state.difficulty==='easy'?'easy':'medium';
 $('weather').value=state.weather||'dynamic';$('assist').checked=state.assist;start();
 race.time=savedAt=state.time;
 Object.assign(race.stats,state.stats);
 Object.assign(race.strategy,state.strategy,{next:0});
 const roster=new Map(race.pack.map(r=>[r.bib,r]));
 const c=race.course;
 race.pack=state.pack.map(r=>{
  const x=c.checkpoint(r.x,state.runIn);
  return Object.assign(roster.get(r.bib),{form:0,load:0},r,{x,m:c.metres(x)});
 });
 // Older saves started with three gels and did not track consumption.
 if(state.stats?.gelsUsed==null)race.stats.gelsUsed=Math.max(0,3-race.player.gels);
 race.results=race.pack.filter(r=>r.done).sort((a,b)=>a.done-b.done);
}
$('continue').onclick=()=>launch(continueRide);
addEventListener('pagehide',()=>{if(playing)checkpoint()});
function fill(id,items){$(id).replaceChildren(...items.map(([name,value])=>new Option(name,value)))}
const durations=['4–5 min','1–2 min','6 min','5 min','12–15 min',t('6–8 hours'),'7 min','2 min','10–13 min','11–14 min','34–40 min','69–80 min','12–15 min','10–13 min','42–55 min'];
const raceKey=i=>{const ev=modes[i]?.[4];return ev===tourmalet?'tourmalet':ev===sanremo?'milano':ev===ronde?'flanders':'roubaix'};
const modeLabel=n=>t(n).replace(/^(?:Flanders|Flandern|Milano–Sanremo|Tourmalet)\s*·\s*/,'');
function modeList(preferred){
 const target=String(preferred??($('mode').value||'10'));
 const group=$('race').value=raceKey(target);
 const items=modes.map(([n],i)=>[modeLabel(n)+'  ·  '+t(durations[i]),i]).filter(([,i])=>raceKey(i)===group);
 fill('mode',items);
 $('mode').value=items.some(([,i])=>String(i)===target)?target:items[0][1];
}
languages($('language'),()=>{modeList();choose();cupMenu();syncQuality();instructions();continuation();setView(view)});
$('race').value='milano';
modeList('10');

const strengths={
 Sprinter:'Flat finishes',
 Climber:'Long climbs',
 Puncheur:'Short, steep attacks',
 Classics:'Cobbles and short climbs',
 Rouleur:'Steady efforts on the flat',
 'All-rounder':'Mixed terrain'
};
function ratings(){
 const r=field.find(r=>r.bib===+$('rider').value);
 $('riderType').textContent=t(r.type==='Classics'?'Classics specialist':r.type);
 $('strength').textContent=t(strengths[r.type]);
 const stats=[['Sprint',r.kick],['Short hills',r.punch],['Climbing',r.climb],['Cobbles',r.stones],['Endurance',r.stamina]];
 $('abilities').replaceChildren(...stats.map(([label,value])=>{
  const item=document.createElement('div'),score=document.createElement('strong');
  item.textContent=t(label);
  score.textContent=value;
  item.append(score);
  item.style.setProperty('--score',value*10+'%');
  return item;
 }));
 $('team').style.borderLeft='6px solid '+r.team.color;
}
function riders(){
 fill('rider',teams[$('team').value].riders.map(([n,r])=>[r+'  ·  #'+n,n]));ratings();
}
$('team').onchange=riders;$('rider').onchange=ratings;
function choose(){
 const f=modes[$('mode').value][4]===ronde;
 const previous=field.find(r=>r.bib===+$('rider').value)?.name||'Mads Pedersen';
 event=modes[$('mode').value][4]||paris;
 ({teams,field,trace}=event);
 $('edition').textContent=f?t('Ronde van Vlaanderen  /  31 March 2024'):t('Paris–Roubaix  /  07 April 2024');
 $('title').textContent=f?'RONDE':'ROUBAIX';
 $('routeName').textContent=f?t('Antwerp to Oudenaarde  ·  270.8 km  ·  17 climbs'):t('Compiègne to Roubaix  ·  259.7 km  ·  29 sectors');
 $('count').textContent=t('Place / ')+field.length;
 $('caption').innerHTML=f?'<small class="gold">'+t('Climb 16')+'</small>Oude Kwaremont':'<small class="gold">'+t('Sector 19')+' / ★★★★★</small>Trouée d’Arenberg';
 $('menu').dataset.region=event===sanremo?'italy':event===tourmalet?'france':f?'flanders':'france';
 $('relief').hidden=event!==sanremo&&event!==tourmalet;
 if(event===sanremo){
  $('edition').textContent='Milano–Sanremo  /  16.03.2024';
  $('title').textContent='SANREMO';
  const from=modes[$('mode').value][1];

  $('routeName').textContent=t(from===foot?'Poggio to Via Roma · 9.3 km · 136 m climb':from===cipressa?'Cipressa to Via Roma · 27.3 km · 2 climbs':'Laigueglia to Via Roma · 54.5 km · 5 climbs');
  $('caption').innerHTML='<small class="gold">Liguria   /   160 m</small>Poggio di Sanremo';
  if(chart){
  trace=chart(from);
  const points=trace.map(([x,y])=>[x,2+y*.24].join(',')).join(' ');
  $('ridge').setAttribute('points',points);
  $('area').setAttribute('points','0,44 '+points+' 465,44');
  }
 }
 if(event===tourmalet){
  $('edition').textContent='Pyrénées  /  Hors Catégorie  ·  2 115 m';
  $('title').textContent='TOURMALET';
  const from=modes[$('mode').value][1];
  $('routeName').textContent=t(from===tourmaletFinal?'Final 5 km to summit · 362 m climb · avg 7.3%':'Luz-Saint-Sauveur to Col du Tourmalet · 19.0 km · 1 404 m climb');
  $('caption').innerHTML='<small class="gold">Hors Catégorie   /   2 115 m</small>Col du Tourmalet';
  if(tourmaletChart){
   trace=tourmaletChart(from);
   const points=trace.map(([x,y])=>[x,2+y*.24].join(',')).join(' ');
   $('ridge').setAttribute('points',points);
   $('area').setAttribute('points','0,44 '+points+' 465,44');
  }
 }
 if(series)teams=teams.filter(team=>cup.team?team.name===cup.team:eligible.includes(team.name));
 fill('team',teams.map((t,i)=>[t.name+(t.world?'':'  ·  ProTeam'),i]));
 const rider=field.find(r=>r.name===previous&&teams.includes(r.team))||field.find(r=>teams.includes(r.team));
 $('team').value=teams.indexOf(rider.team);riders();$('rider').value=rider.bib;ratings();
 $('map').setAttribute('viewBox',(event===sanremo||event===tourmalet)?'-20 -10 505 200':f?'-40 -40 610 400':'-25 -20 550 1420');
 if(trace)$('trace').setAttribute('points',trace.map(p=>p.join(',')).join(' '));
}
function cupMenu(){
 const round=cup.rounds.length,complete=round===stages.length;
 $('race').disabled=series;
 $('mode').disabled=series;
 $('cupSwitch').textContent=t(series?'Single race':'Spring Classics');
 $('cupInfo').hidden=!series;
 $('cupNew').hidden=!(series&&complete);
 $('cupTable').hidden=!series||!round;
 $('start').disabled=series&&complete;
 if(!series||!round)$('cupBoard').hidden=true;
 if(!series)return;
 const rows=standings(cup.rounds,eligible);
 const position=rows.findIndex(r=>r.name===cup.team);
 const title=complete?t('Final standings'):t('Round')+' '+(round+1)+'/3';
 $('cupInfo').textContent='Spring Classics · '+title+' · Sanremo → Flanders → Roubaix'+
  (volatile?' · '+t('Session only'):'')+'\n'+(round?'#'+(position+1)+' '+cup.team+' · '+rows[position].total+' pts · 1. '+rows[0].name+' ('+rows[0].total+')':
  t('First rider per team at your finish. Ties use the latest round.')+' 25 / 18 / 15 / 12 / 10 / 8 / 6 / 4 / 2 / 1');
 $('cupBoard').replaceChildren(...rows.map(row=>{
  const li=document.createElement('li'),text=document.createElement(row.name===cup.team?'b':'span');
  text.textContent=row.name+' · '+row.total;
  li.append(text);return li;
 }));
}
function selectRound(){
 const target=series?stages[Math.min(cup.rounds.length,stages.length-1)]:soloMode;
 $('race').value=raceKey(target);modeList(target);
 $('mode').value=target;
 choose();cupMenu();continuation();
}
$('cupSwitch').onclick=()=>{
 if(!series)soloMode=$('mode').value;
 series=!series;selectRound();
};
$('cupTable').onclick=()=>{$('cupBoard').hidden=!$('cupBoard').hidden};
$('cupNew').onclick=()=>{
 cup={rounds:[]};
 try{localStorage.removeItem(cupKey)}catch{volatile=true}
 selectRound();
};
choose();cupMenu();
$('race').onchange=()=>{const first=modes.findIndex((_,i)=>raceKey(i)===$('race').value);modeList(first);choose();continuation()};
$('mode').onchange=()=>{choose();continuation()};
const difficultyName=value=>t(value==='easy'?'Easy':'Medium');
try{if(localStorage.getItem('roubaix-difficulty')==='easy')$('difficulty').value='easy'}catch{}
$('difficulty').onchange=()=>{
 try{localStorage.setItem('roubaix-difficulty',$('difficulty').value)}catch{}
 instructions();
};
function instructions(){
 $('balance').textContent=$('difficulty').value==='easy'?t('Energy and sprint drain 15% slower. Gels restore 45 energy and sprint points.'):t('Standard energy and sprint drain. Gels restore 40 energy and sprint points.');
 $('note').textContent=$('assist').checked?t('Steer into a gap, then hold Sprint to pass. Follow another rider to save energy.'):t('Hold Y, R2 or W to pedal while steering. Release to coast.');
}
$('assist').onchange=instructions;
for(const tab of document.querySelectorAll('#sections button')){
 tab.onclick=()=>{
  for(const button of document.querySelectorAll('#sections button')){
   const active=tab===button;
   button.setAttribute('aria-pressed',String(active));
   $(button.getAttribute('aria-controls')).hidden=!active;
  }
 };
}
const quality=$('quality'),resolution=$('resolution');
const migrateQuality=v=>v==='compat'?'compat':(v==='deck'||v==='extreme'||v==='plus'||v==='battery')?'deck':(v==='desktop'||v==='ultra'||v==='full')?'desktop':null;
for(const id of ['quality','resolution']){
 const key='roubaix-pwa-'+(id==='quality'?'graphics':id);
 try{
  const raw=localStorage.getItem(key);
  const value=id==='quality'?migrateQuality(raw):raw;
  if(value&&[...$(id).options].some(o=>o.value===value))$(id).value=value;
  else if(id==='quality'&&!raw)quality.value=screen.width<=1280?'deck':'desktop';
 }catch{}
 $(id).addEventListener('change',()=>{try{localStorage.setItem(key,$(id).value)}catch{}});
}
// Override even a saved Desktop/1440p selection on Xbox, without overwriting it.
if(xboxMode(navigator,location.search))quality.value='compat';
const detail=['shadowLevel','reflections','vegetation','crowds','riderDetail'];
const tuning=['targetFPS','monitor',...detail];
const choices={};
for(const id of tuning){
 const el=$(id);
 try{
  const v=localStorage.getItem('roubaix-graphics-'+id);
  if([...el.options].some(o=>o.value===v))el.value=v;
 }catch{}
 choices[id]=el.value;
 el.addEventListener('change',()=>{
  choices[id]=el.value;
  try{localStorage.setItem('roubaix-graphics-'+id,el.value)}catch{}
 });
}
const sizes=[...resolution.options];
let preferredSize=resolution.value;
resolution.addEventListener('change',()=>{preferredSize=resolution.value});
function syncQuality(){
 const direct=quality.value==='compat';
 const deck=quality.value==='deck';
 const limit=profile(quality.value);
 for(const id of ['shadowLevel','reflections']){
  $(id).disabled=direct;
  $(id).value=direct?'off':choices[id];
 }
 $('budgetNote').textContent=t('Scenery budget')+' · '+limit.mib+' MiB   /   '+t('Chosen resolution is the ceiling.')+
  (deck?'\n'+t('Steam Deck: targets 45 FPS at 90 Hz (OLED) or 40 Hz (LCD) for even frame pacing.'):'');
 $('scaleNote').hidden=direct;
 $('compatNote').hidden=!direct;
 resolution.replaceChildren(...sizes.filter(o=>!direct||Number(o.value)<=720));
 resolution.value=direct&&Number(preferredSize)>720?'720':preferredSize;
}
quality.addEventListener('change',syncQuality);
syncQuality();
quality.dispatchEvent(new Event('input'));
function graphics(r){
 const value=$('quality').value;
 r.resolution=+$('resolution').value;
 r.compatibility=value==='compat';
 r.deck=value==='deck';
 r.extreme=!r.compatibility;
 r.ultra=r.extreme;
 r.handheld=r.compatibility;
 r.shadows=false;
 r.graphics={...Object.fromEntries(tuning.map(id=>[id,$(id).value])),profile:profile(value),battery:false};
 $('performance').hidden=r.graphics.monitor==='off';
 $('performance').textContent='FPS …';
}
function showMenu(){
 audio.stop();
 playing=false;cancelAnimationFrame(frame);
 $('menu').hidden=false;$('hud').hidden=$('overlay').hidden=true;
 if(series&&race?.player.done){
  selectRound();
  document.querySelector('[aria-controls=entry]').click();
 }
 instructions();
 $(series?'rider':'mode').focus({preventScroll:true});
 continuation();
}
function continuation(){
 const state=saved();$('continue').hidden=!state||series&&(+state.mode!==stages[cup.rounds.length]||cup.rounds.length===stages.length);
 if(state)$('continue').textContent=t('Continue · ')+t(modes[state.mode][0])+' · '+Math.floor(state.time/60)+' min · '+difficultyName(state.difficulty);
}
function start(){
 report=radio();
 $('news').hidden=true;
 $('pausePage').classList.remove('finished');
 $('start').blur();keys.clear();setView(0);savedAt=0;lastGelCount=-1;
 race=new Race(modes[$('mode').value],+$('rider').value,$('assist').checked,$('difficulty').value);
 $('gelGuide').textContent=t('Gels · Press RB or G. Start with one gel. Get one every 20 km (max 3). Wait 20 s between gels. Use at {limit}% or less for all {points} energy and sprint points.')
  .replace('{limit}',100-race.gelPoints).replace('{points}',race.gelPoints);
 race.setup={width:parseInt($('tyres').value),pressure:parseInt($('psi').value),failures:$('failures').checked};
 race.strategy.seed=Math.random()*Math.PI*2;
 for(const rider of race.pack)rider.form=raceForm(race.strategy.seed,rider.bib);
 graphics(race);race.weather=$('weather').value;
 $('menu').hidden=true;$('hud').hidden=false;
 resume();
}
function resume(){
 audio.start($('sound').checked);
 sprintTap=false;steerTap=0;document.activeElement?.blur();$('overlay').hidden=true;playing=true;last=performance.now();cancelAnimationFrame(frame);frame=requestAnimationFrame(loop);
}
function pause(){
 if(!race||!playing)return;
 $('loading').hidden=true;
 $('statsPage').hidden=$('manual').hidden=true;$('pausePage').hidden=false;
 checkpoint();playing=false;keys.clear();cancelAnimationFrame(frame);
 const p=race.player,done=p.done;
 $('pausePage').classList.toggle('finished',!!done);
 $('replay').hidden=!done||race.film.length<2;
 $('summary').hidden=!done;
 $('restart').hidden=series&&!!done;
 if(done&&series&&!race.scored){
  race.scored=true;
  cup.team=p.team.name;
  cup.rounds.push(classify(race,eligible));
  try{localStorage.setItem(cupKey,JSON.stringify(cup))}catch{volatile=true}
 }
 if(done){audio.finish();results($,race)}else audio.stop();
 $('mute').textContent=t($('sound').checked?'Mute sound':'Enable sound');
 $('tag').textContent=t(race.course.title)+' · '+t(conditions(race.weather,race.time).label)+' · '+difficultyName(race.difficulty)
  +(render.canvas2d?' · Canvas 2D':'')+(render.graphicsStatus?' · '+render.graphicsStatus:'')
  +' · '+t('Form')+' '+(p.form>0?'+':'')+p.form+' · '+t('Fatigue')+' '+Math.round(100*p.load)+'%';
 $('heading').textContent=done?(race.place===1?t('Victory!'):t('Finished in place ')+race.place):t('Race paused');
 $('detail').textContent=done?p.name+' · '+Math.floor(done/60)+' min '+Math.floor(done%60)+' s · '+(race.place===1?t('First over the line'):decimal(done-race.results[0].done)+t(' s behind ')+race.results[0].name):
 (race.assist?t('Assist on · Your rider pedals and follows wheels automatically. Hold Y or R2 for extra effort.'):t('Assist off · Hold Y or R2 to ride. Release to coast and recover.'))+t(' Sprint uses the blue bar.');
 if(done&&series){
  const table=standings(cup.rounds,eligible),rank=table.findIndex(r=>r.name===cup.team);
  $('detail').textContent+=' · '+t('Team points')+' '+table[rank].total+' · #'+(rank+1)+' / '+table.length;
 }
 const [x,y]=trace[Math.max(0,Math.min(trace.length-1,(event===sanremo||event===tourmalet)?Math.round((p.m-race.course.start)/100):Math.round(p.m/500)))];
 $('dot').setAttribute('cx',x);$('dot').setAttribute('cy',y);
 $('overlay').hidden=false;$('resume').hidden=!!done;
 $(done?($('replay').hidden?'openPhoto':'replay'):'resume').focus({preventScroll:true});
 $('pausePage').scrollTop=0;
}
$('start').onclick=()=>launch(start);$('restart').onclick=start;$('resume').onclick=resume;$('quit').onclick=showMenu;
$('pause').onclick=pause;
$('replay').onclick=()=>replay($,render,race,view);
$('mute').onclick=()=>{
 $('sound').checked=!$('sound').checked;
 $('mute').textContent=t($('sound').checked?'Mute sound':'Enable sound');
};
const viewNames=['Chase','Rider','High','Peloton','TV front','TV chase'];
let lastView=0;
function setView(i){
 view=i;
 if(i!==3)lastView=i;
 $('viewName').textContent=t(viewNames[i]);
 $('camera').setAttribute('aria-label',t('View · ')+t(viewNames[i])+t('. Switch to ')+t(viewNames[(i+1)%viewNames.length]));
}
$('camera').onclick=()=>setView((view+1)%viewNames.length);
$('camera').addEventListener('peloton',()=>setView(view===3?lastView:3));
setView(0);
for(const b of document.querySelectorAll('[data-key]')){
 b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keys.add(b.dataset.key)};
 b.onlostpointercapture=b.onpointercancel=b.onpointerup=()=>keys.delete(b.dataset.key);
}
const photo=$('photo'),canvas=document.querySelector('canvas');
let shot,drag,queued=0;
function shoot(){
 if(!photo.hidden)render(race,shot);
}
function schedule(){
 if(!queued)queued=requestAnimationFrame(()=>{queued=0;shoot()});
}
function toggleWide(peloton){
 // Preserve a separate orbital composition while inspecting the whole field.
 const close=shot.previous||shot;
 const returnToRider=peloton?shot.peloton:shot.high&&!shot.peloton;
 shot=returnToRider?close:peloton
  ?{high:true,peloton:true,angle:0,radius:1,eye:1,previous:close}
  :{high:true,angle:close.angle+.54,radius:15,eye:13,previous:close};
 $('aerial').textContent=shot.high&&!shot.peloton?t('Rider'):t('Aerial');
 $('peloton').textContent=shot.peloton?t('Rider'):t('Peloton');
 shoot();
}
$('openPhoto').onclick=()=>{
 $('overlay').hidden=$('hud').hidden=true;photo.hidden=false;
 $('aerial').textContent=t('Aerial');$('peloton').textContent=t('Peloton');
 shot={angle:0,radius:3.85,eye:1.55};
 if(view===3)toggleWide(true);else shoot();
};
$('closePhoto').onclick=()=>{
 photo.hidden=true;drag=null;$('overlay').hidden=$('hud').hidden=false;render(race,view);
};
$('help').onclick=()=>{
 $('pausePage').hidden=true;$('manual').hidden=false;$('backHelp').focus();
};
$('backHelp').onclick=()=>{
 $('manual').hidden=true;$('pausePage').hidden=false;$('help').focus();
};
$('openStats').onclick=()=>{
 $('pausePage').hidden=true;$('statsPage').hidden=false;
 $('statsBody').textContent=render?.snapshot?render.snapshot():'Canvas 2D mode · '+(render?.graphicsStatus||'active');
 $('copyStats').textContent=t('Copy report');
 $('backStats').focus();
};
$('backStats').onclick=()=>{
 $('statsPage').hidden=true;$('pausePage').hidden=false;$('openStats').focus();
};
$('copyStats').onclick=async()=>{
 const text=$('statsBody').textContent;
 try{await navigator.clipboard.writeText(text);$('copyStats').textContent=t('Copied')}
 catch{$('copyStats').textContent=t('Copy report')}
};
$('gel').onclick=()=>{
 if(!playing)return;
 const gain=race.useGel();
 race.message=gain?'+'+Math.round(gain)+'% '+t('Energy & Sprint'):!race.player.gels?t('No gels'):race.player.ready>race.time?'':t('Full');
 race.messageUntil=race.time+2;
 $('gel').blur();
};
const padState=controller($,()=>!$('playback').hidden?'replay':!$('manual').hidden?'help':!$('statsPage').hidden?'stats':!photo.hidden?'photo':!$('menu').hidden?'menu':playing?'race':'pause',pause);
$('angle').addEventListener('reverse',()=>{shot.angle-=Math.PI/4;shoot()});
$('angle').onclick=()=>{shot.angle+=Math.PI/4;shoot()};
$('aerial').onclick=()=>toggleWide(false);
$('peloton').onclick=()=>toggleWide(true);
$('zoom').onclick=()=>{
 if(shot.peloton){shot.radius=shot.radius===1?.68:shot.radius<1?1.32:1;shoot();return}
 if(shot.high){shot.radius=shot.radius===15?9:shot.radius===9?21:15;shoot();return}
 shot.radius=shot.radius>3?2.45:shot.radius>2?1.8:shot.radius>1.3?1.05:4.7;shoot()};
canvas.onpointerdown=e=>{
 if(photo.hidden)return;
 canvas.setPointerCapture(e.pointerId);
 drag={x:e.clientX,y:e.clientY,a:shot.angle,h:shot.eye};
};
canvas.onpointermove=e=>{
 if(!drag||photo.hidden)return;
 shot.angle=drag.a+(e.clientX-drag.x)*6/innerWidth;
 const change=(e.clientY-drag.y)/innerHeight;
 shot.eye=shot.peloton?Math.max(.45,Math.min(1.6,drag.h+change*1.6)):shot.high?Math.max(7,Math.min(25,drag.h+change*23)):Math.max(.31,Math.min(5,drag.h+change*5));
 schedule();
};
canvas.onlostpointercapture=()=>drag=null;
$('savePhoto').onclick=()=>{
 shoot();
 canvas.toBlob(blob=>{
  if(!blob)return;
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);
  a.download=(event===tourmalet?'Tourmalet':event===sanremo?'Sanremo':race.course.event===paris?'Roubaix':'Flanders')+'-'+Math.round(race.player.m)+'.jpg';
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
 },'image/jpeg',.95);
};
addEventListener('keydown',e=>{
 if(!$('playback').hidden){
  e.preventDefault();
  if(['Escape','Enter','Space','KeyP'].includes(e.code)&&!e.repeat)$('endReplay').click();
  return;
 }
 if(!$('manual').hidden){
  if(e.code==='Escape'||e.code==='KeyP'){e.preventDefault();if(!e.repeat)$('backHelp').click()}
  return;
 }
 if(!$('statsPage').hidden){
  if(e.code==='Escape'||e.code==='KeyP'){e.preventDefault();if(!e.repeat)$('backStats').click()}
  return;
 }
 if(playing&&e.code==='KeyT'&&!e.repeat)$('order').click();
 if(playing&&e.code==='KeyG'&&!e.repeat)$('gel').click();
 if(!photo.hidden){
  if(e.repeat)return;
  if(e.code==='Escape')$('closePhoto').click();
  if(e.code==='KeyC')$('angle').click();
  if(e.code==='KeyV')$('peloton').click();
  return;
 }
 if(!$('menu').hidden)return;
 if(!e.repeat&&['Escape','KeyP'].includes(e.code)){
  if(playing)pause();else if(!race.player.done)resume();return;
 }
 if(!playing&&e.code==='KeyF'&&!e.repeat)$('openPhoto').click();
 if(!playing)return;
 if(e.code==='KeyC'&&!e.repeat)$('camera').click();
 if(e.code==='KeyV'&&!e.repeat)$('camera').dispatchEvent(new Event('peloton'));
 // Deck desktop layouts often translate the south button into Enter or
 // Space. Keep a short keydown through the next frame even at low FPS.
 if(sprintKey(e.code)){
  e.preventDefault();
  if(!e.repeat)sprintTap=true;
 }
 // Steam Input can deliver a complete key press between two race frames.
 if(!e.repeat){
  if(e.code==='KeyA'||e.code==='ArrowLeft')steerTap=-1;
  if(e.code==='KeyD'||e.code==='ArrowRight')steerTap=1;
 }
 keys.add(e.code);if(e.code.startsWith('Arrow'))e.preventDefault();
});
addEventListener('keyup',e=>keys.delete(e.code));
addEventListener('blur',pause);document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
const dist=m=>m>=1000?decimal(m/1000)+' km':Math.max(0,Math.round(m))+' m';
$('order').onclick=()=>{
 if(!playing)return;
 order(race);$('order').blur();
};
function readout(id,value){
 const node=$(id),text=String(value??'');
 if(node.textContent!==text)node.textContent=text;
}
function tactics(){
 const d=race.strategy;
 const helper=d.order&&race.pack.find(r=>r.bib===d.helper);
 const attacker=d.move&&race.pack.find(r=>r.bib===d.move.bib);
 readout('command',t(orders[d.order]));
 readout('mate',!d.order?'':!helper?t('No fresh teammate'):helper.name+'  '+(helper.x>=race.player.x?'+':'−')+Math.round(Math.abs(helper.x-race.player.x))+' m');
 if(d.splitSize)return t('Split')+' · '+d.splitSize+'  /  '+Math.round(d.splitGap)+' m';
 return d.count?t('Breakaway')+' · '+d.count+'  /  '+Math.round(d.gap)+' m':attacker?t('Attack')+' · '+attacker.name:t('Peloton');
}
const padButtons=[...document.querySelectorAll('[data-key]')];
function anySprintKey(){for(const k of keys)if(sprintKey(k))return true;return false}
function hud(input){
 const move=tactics(),weather=conditions(race.weather,race.time);
 const {sector,next,track,altitude}=event;
 const p=race.player,c=race.course,m=Math.max(c.start,Math.min(p.m,c.end)),s=sector(m),a=next(m);
 readout('place',race.place);readout('speed',Math.round(p.v*3.6));
 const gap=Math.max(0,race.pack[0].x-p.x);
 const live=report(race,msg=>audio.cue(msg));
 $('news').hidden=!live.news;
 readout('call',live.news);
 readout('splitTime',live.split);
 readout('move',live.group?move+' · '+live.group:move);
 audio.ride(race,weather);
 readout('gap',race.place===1?t('Leading'):Math.round(gap)+t(' m to leader'));
 const gradient=(event===sanremo||event===tourmalet)?Math.round(1000*event.slope(m))/10:Math.round(100*event.slope(m));
 readout('slope',(gradient>0?'+':'')+gradient+'%');
 let sectorLeft=s?dist(Math.max(0,s.end-m))+t(' in sector'):'';
 readout('energyValue',Math.round(p.energy)+'%');
 $('road').classList.toggle('pave',!!s);
 readout('stock',p.gels);
if(p.gels!==lastGelCount){
 lastGelCount=p.gels;
 const pips=$('gelPips');
 const svg=(empty)=>`<svg viewBox="0 0 12 16" aria-hidden="true" class="${empty?'empty':''}"><path d="M2 1h8l1 3v9.5A1.5 1.5 0 0 1 9.5 15h-7A1.5 1.5 0 0 1 1 13.5V4z" fill="${empty?'none':'#52d4f5'}" stroke="${empty?'#9bc8d8':'#0c1e2a'}" stroke-width="1.2"/><rect x="3" y="6.5" width="6" height="4" rx="1" fill="${empty?'none':'#ffdc48'}"/></svg>`;
 pips.innerHTML=Array.from({length:3},(_,i)=>svg(i>=p.gels)).join('');
}
 readout('reserve',Math.round(p.kickLeft)+'%');
 const wait=Math.ceil(p.ready-race.time);
 const nextGel=p.gels<3?race.nextGel:null;
 readout('effect',race.messageUntil>race.time&&race.message?race.message:
  race.gelPickupUntil>race.time?t('+1 gel'):
  wait>0&&p.gels?wait+' s':
  nextGel!=null?(p.gels?t('+1 in '):t('Next gel in '))+dist(nextGel):
  !p.gels?t('No gels'):t('Ready'));
 $('energy').style.width=p.energy+'%';$('kick').style.width=p.kickLeft+'%';
 $('progress').style.width=Math.min(100,Math.max(0,100*(m-c.start)/(c.end-c.start)))+'%';
 readout('draft',p.sprint?'Sprint!':p.draft>.15?t('Draft  ')+Math.round(p.draft*100)+'%':race.place===1?t('Leading'):t('In the wind'));
 readout('remaining',dist(c.end-m)+t(' left'));
 readout('conditions',t(weather.label));
 let zone=m>=track?(m>=track+bell?t('Velodrome · final lap'):t('Velodrome · bell ahead')):m>=track-42?t('Right onto the track'):m>=track-107?t('Right turn · velodrome gate'):m>=track-runIn?t('Avenue Fleming · run-in'):s?'#'+s.num+'  '+s.name+'  '+'★'.repeat(s.stars):a&&a.start<c.end?a.name+t(' in ')+dist(a.start-m):c.end===259700?t('Roubaix · velodrome ahead'):c.end===270800?'Oudenaarde':t('Finish ahead');
 readout('surface',t(p.line||'Tarmac'));
 readout('wind',(Math.abs(p.wind)<.5?'·':p.wind>0?'→':'←')+' '+Math.round(Math.abs(p.wind||0))+' m/s');
 readout('load',t('Strain')+'  '+Math.round(100*p.strain)+'%');
 let bend='';
 if(event===sanremo){
  $('beacon').setAttribute('cx',465*(m-c.start)/(c.end-c.start));
  $('beacon').setAttribute('cy',2+170*(1-altitude(m)/(c.start>=foot?170:250))*.24);
  zone=m<summit?'Poggio di Sanremo · '+dist(summit-m)+t(' to summit'):m<aurelia?t('Descent')+' · '+dist(aurelia-m)+' / SS1':m<287250?'Corso Cavallotti · Sanremo':'Via Roma · Sanremo';
  sectorLeft=m<summit?'↑ '+Math.round(160-altitude(m))+' m':m<aurelia?'↓ '+Math.round(altitude(m)-11)+' m':t('Finish ahead');
  if(m<foot){
   const down=m>=church&&m<269600;
   zone=s?s.name+' · '+dist(s.end-m)+t(' to summit'):down?t('Descent')+' · '+dist(269600-m)+' / SS1':m>=276000&&m<=276142?t('Tunnel')+' · '+dist(276142-m):'Via Aurelia · '+a.name+' / '+dist(a.start-m);
   sectorLeft=s?'↑ '+Math.round(s.height-altitude(m))+' m':down?'↓ '+Math.round(altitude(m)-11)+' m':a.height+' m';
  }
  const w=warning(m,p.v,weather.wet);
  if(w)bend=t(w.side)+'  '+w.d+' m   ·   '+w.speed+' km/h';
  if(p.wideUntil>race.time)bend=t('Wide exit · speed lost');
 }else if(event===tourmalet){
  const alt=altitude(m),minH=altitude(c.start),range=Math.max(100,2115-minH);
  $('beacon').setAttribute('cx',465*(m-c.start)/(c.end-c.start));
  $('beacon').setAttribute('cy',2+(170-(alt-minH)/range*150)*.24);
  zone=(s?s.name:'Col du Tourmalet')+' · '+Math.round(alt)+' m';
  sectorLeft='↑ '+Math.max(0,Math.round(2115-alt))+' m';
 }
 readout('zone',zone);readout('sectorLeft',sectorLeft);
 const hint=bend|| (p.repair>race.time?t(p.fault)+' · '+t('Repair')+' '+Math.ceil(p.repair-race.time)+' s':p.energy<12?t('Ease off and recover'):p.kickLeft<4?t('Release Sprint to recharge'):race.time<7?(race.assist?t('Pedalling for you • Steer to pass'):t('Hold Y, R2 or W to pedal')):event===paris&&p.m>164290&&p.m<164400?t('Arenberg chicane'):c.goal-p.x<185?t('Sprint for the line!'):'');
 readout('hint',hint);$('hint').hidden=!hint;
 const held={ArrowLeft:input.steer<0,ArrowRight:input.steer>0,ArrowUp:input.pedal,ArrowDown:input.brake,ShiftLeft:input.sprint};
 for(const b of padButtons)b.classList.toggle('on',keys.has(b.dataset.key)||!!held[b.dataset.key]);
}
function loop(t){
 if(!playing)return;
 const pad=padState();
 const down=(a,b)=>keys.has(a)||keys.has(b);
 const input={pedal:down('KeyW','ArrowUp')||pad.pedal,
 brake:down('KeyS','ArrowDown')||pad.brake,
 sprint:sprintTap||pad.sprint||anySprintKey(),
 steer:Number(down('KeyD','ArrowRight'))-Number(down('KeyA','ArrowLeft'))||steerTap||pad.steer};
 // The timestamp for this paint can predate the Start event. Do not
 // publish a HUD or audio frame until the physics clock advances.
 if(t-last<=.001){frame=requestAnimationFrame(loop);return}
 let dt=Math.min(.25,(t-last)/1000);last=t;
 sprintTap=false;steerTap=0;
 while(dt>1e-6){const step=Math.min(dt,.04);race.tick(step,input);dt-=step}
 if((race.course.start===0||event===sanremo||event===tourmalet)&&race.time-savedAt>=15)checkpoint();
 hud(input);render(race,view);
 if(!$('loading').hidden)$('loading').hidden=true;
 if(race.player.done)pause();else frame=requestAnimationFrame(loop);
}
showMenu();
async function launch(begin){
 if($('menu').inert)return;
 $('menu').inert=true;
 $('loading').hidden=false;
 $('error').hidden=true;
 try{
  const canvas=document.querySelector('canvas');
  const startup=!render&&quality.value==='compat'&&!forceCanvas(location.search)
   ?xboxContext(canvas):undefined;
  const engine=await import('./engine.js');
  if(!Race){
   ({results,replay,chart,tourmaletChart,church,summit,aurelia,warning,conditions,Race,paris,ronde,sanremo,tourmalet,modes}=engine);
   choose();
  }
  if(!render)render=engine.display(canvas,nameplates($('names')),startup);
  if(!render.canvas2d)await engine.loadTextures(quality.value==='compat'?null:await window.roubaixPack?.());
  begin();
 }catch(e){
  $('error').hidden=false;
  $('error').textContent=t('Unable to start 3D. Open in a WebGL-enabled browser. ')+e.message;
  console.error(e);
 }finally{
  if(!playing)$('loading').hidden=true;
  $('menu').inert=false;
 }
}
