import {t,decimal} from './language.js';
export function stats(){
 return {draft:0,sprint:0,top:0,front:0,stones:0,attacks:0,gelsUsed:0};
}
// Retain just the last eight seconds near the finish. Record the whole
// field so passing and overlapping riders survive a change of camera.
export function record(race,dt){
 const {player:p,course:c,time,pack,stats:s}=race;
 if(p.draft>.15)s.draft+=dt;
 if(p.sprint)s.sprint+=dt;
 if(p.rough)s.stones+=dt;
 if(race.place===1)s.front+=dt;
 s.top=Math.max(s.top,p.v);
 s.attacks=race.strategy.attacks;
 if(c.goal-p.x>250)return;
 const film=race.film;
 if(time-(film.at(-1)?.time??-1)<.064&&!p.done)return;
 const riders=pack.filter(r=>Math.abs(p.x-r.x)<145).map(r=>({
  bib:r.bib,x:r.x,lane:r.lane,crank:r.crank,gear:r.gear,hub:r.hub,pedalling:r.pedalling,v:r.v,stand:r.stand,
  fatigue:r.fatigue,sprint:r.sprint,done:r.done,rough:r.rough
 }));
 film.push({time,riders});
 while(film.length>2&&time-film[1].time>8)film.shift();
}
export function replayFrame(race,time){
 const f=race.film;
 let j=f.findIndex(a=>a.time>=time);
 if(j<0)j=f.length-1;
 const a=f[Math.max(0,j-1)],b=f[j],u=a===b?0:Math.max(0,(time-a.time)/(b.time-a.time));
 const right=new Map(b.riders.map(r=>[r.bib,r])),roster=new Map(race.pack.map(r=>[r.bib,r]));
 const pack=a.riders.map(r=>{
  const q=right.get(r.bib)||r;
  const blend=k=>r[k]+u*(q[k]-r[k]);
  const x=blend('x')+(r.done?Math.min(60,(time-r.done)*r.v):0);
  const phase=q.crank-r.crank;
  return {...roster.get(r.bib),...r,x,m:race.course.metres(x),lane:blend('lane'),
   v:blend('v'),hub:Number.isFinite(r.hub)?blend('hub'):undefined,stand:blend('stand'),crank:r.crank+u*Math.atan2(Math.sin(phase),Math.cos(phase)),done:undefined};
 });
 return {...race,time,pack,player:pack.find(r=>r.bib===race.player.bib)};
}
// Finish a private copy for podium places if the player crosses first or
// second. Keep the actual finish intact for photo mode and the replay.
export function podium(r){
 if(r.results.length>=3)return r.results.slice(0,3);
 const sim=Object.assign(Object.create(Object.getPrototypeOf(r)),r,{
  pack:r.pack.map(p=>({...p,target:null})),strategy:{...r.strategy,next:0}
 });
 sim.player=sim.pack.find(p=>p.bib===r.player.bib);
 sim.results=sim.pack.filter(p=>p.done).sort((a,b)=>a.done-b.done);
 // Bound post-finish simulation to two minutes for a long solo escape.
 for(let i=0;i<2400&&sim.results.length<Math.min(3,sim.pack.length);i++)sim.tick(.05,{},true);
 return sim.results.slice(0,3);
}
export function radio(){
 let lastMove=0,lastCount=0,nextSector,until=0,message='',final=false,update=0;
 const history=[],train=[];
 let groupSize=0;
 // Compare crossings at the same physical point. Avoid extrapolation when
 // a chase is just forming, the camera has resumed or a rider has stopped.
 function interval(samples,time,x,behind){
  if(!samples.length||samples.at(-1).x<x-.5)samples.push({time,x});
  while(samples.length>2&&samples[1].x<behind)samples.shift();
  if(samples.length>3600)samples.splice(0,600);
  const [a,b]=samples;
  if(!b||a.x>behind||b.x<behind)return '';
  return '+'+decimal(time-a.time-(b.time-a.time)*(behind-a.x)/(b.x-a.x))+' s';
 }
 return (race,cue)=>{
  const {time,player:p,strategy:d,course:c}=race;
  const lead=race.pack[0],x=lead.x;
  const split=lead===p?'':interval(history,time,x,p.x);
  if(lead===p)history.length=0;
  if(d.count!==groupSize){train.length=0;groupSize=d.count}
  const group=d.count&&!lead.done&&race.pack[d.count]?
   interval(train,time,race.pack[d.count-1].x,race.pack[d.count].x):'';
  const next=c.event.next(p.m),left=c.goal-p.x;
  let call='';
  if(final)return {split,group,news:time<until?message:''};
  if(left<190){final=true;call=t('Final sprint')+' · '+Math.round(left)+' m'}
  else if(next&&next.start<c.end&&next!==nextSector&&c.at(next.start)-p.x<145){
   nextSector=next;call=t('Sector ahead')+' · '+next.name;
  }else if(d.move&&lastMove!==d.move.start){
   lastMove=d.move.start;
   const rider=race.pack.find(r=>r.bib===d.move.bib);
   if(rider)call=t('Attack')+' · '+rider.name;
  }else if(time>update&&d.count&&(!lastCount||d.gap>12)){
   call=t('Breakaway')+' · '+d.count+' · '+Math.round(d.gap)+' m';
   update=time+14;lastCount=d.count;
  }else if(lastCount&&!d.count&&time>until){
   lastCount=0;call=t('Break caught');
  }
  if(call){message=call;until=time+4;cue(call)}
  return {split,group,news:time<until?message:''};
 };
}
