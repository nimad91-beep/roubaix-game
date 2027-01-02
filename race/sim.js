import {dayLoad} from './form.js';
import {ascentRating} from './specialties.js';
import {cadence} from "./transmission.js";
import {sanremo,coast,cipressa,foot,bendSpeed} from './poggio.js';
import {tourmalet,tourmaletFinal,tourmaletFinish} from './tourmalet.js';
import {stats,record} from './broadcast.js';
import {standard,wind,wakeOffset,terrain,fatigue,incident} from './handling.js';
import {conditions} from './weather.js';
import {strategy,plan,accelerate} from './tactics.js';
import {runIn,gateSpeed} from './velodrome.js';
import {paris,ronde} from './events.js';
const {finish}=paris;
const gelInterval=20000,maxGels=3;

export const modes=[
 ['Arenberg challenge',164100,167000,1],
 ['Velodrome sprint',258700,finish,1],
 ['Carrefour to Roubaix',242200,finish,6],
 ['Mons-en-Pévèle',210900,214300,1],
 ['Full route · express',0,finish,38],
 ['Full route · real distance',0,finish,1],
 ['Flanders · final climbs',251800,258000,2,ronde],
 ['Flanders · Koppenberg',225450,226400,1,ronde],
 ['Flanders · full express',0,270800,38,ronde],
 ['Milano–Sanremo · Poggio',foot,sanremo.finish,1,sanremo],
 ['Milano–Sanremo · Cipressa',cipressa,sanremo.finish,1,sanremo],
 ['Milano–Sanremo · Tre Capi',coast,sanremo.finish,1,sanremo],
 ['Tourmalet · Final 5 km',tourmaletFinal,tourmaletFinish,1,tourmalet],
 ['Tourmalet · Express',0,tourmaletFinish,4,tourmalet],
 ['Tourmalet · Full climb',0,tourmaletFinish,1,tourmalet]
];
export const clamp=(v,l,h)=>Math.max(l,Math.min(v,h));
export class Course {
 constructor([title,start,end,scale,event=paris]){
  this.event=event;
  const {features:SECTORS,sector,track,finish}=event;
  Object.assign(this,{title,start,end,scale});
  // Physical gaps stay in metres even in express races. Ease off the
  // compression for pavé. The final sector ends at the stadium run-in.
  this.parts=[];
  let x=0;
  const cuts=[0,...SECTORS.flatMap(s=>[s.start,s.end]),...(isFinite(track)?[track]:[]),finish];
  for(let i=1;i<cuts.length;i++){
   let m=cuts[i-1],k=m>=track-runIn?1:sector(m)?Math.max(1,scale/2):scale;
   this.parts.push({m,x,k});
   x+=(cuts[i]-m)/k;
  }
  this.goal=this.at(end);
 }
 // Roubaix 11 compressed the final avenue in express mode. Translate
 // old saves once while preserving exactly the same distance to the line.
 checkpoint(x,hasRunIn){
  if(hasRunIn||this.event!==paris||this.scale===1)return x;
  const gate=this.at(this.event.track),begin=gate-runIn;
  if(x<=begin)return x;
  const extra=x-begin;
  return extra<runIn/this.scale?begin+extra*this.scale:gate+extra-runIn/this.scale;
 }
 // Count route kilometres from this ride's start, even in compressed races.
 gelStops(m){
  return Math.max(0,Math.floor((Math.min(m,this.end)-this.start)/gelInterval));
 }
 at(m){const p=this.parts.findLast(p=>p.m<=m)||this.parts[0];return p.x+(m-p.m)/p.k}
 metres(x){const p=this.parts.findLast(p=>p.x<=x)||this.parts[0];return p.m+(x-p.x)*p.k}
}
export function shelter(gap,dx){
 return clamp((12-gap)/9,0,1)*clamp(1-Math.abs(dx)/.82,0,1);
}
// A pair of overlapping handlebars needs more room than two offset wheels.
// Both movement axes use the same envelope, including its exact boundary.
const shoulder=.56,tyre=.115,length=1.77,parallel=.52;
export function separation(dx){
 return dx>=shoulder-1e-8?0:dx<=tyre?length:
  length-(length-parallel)*(dx-tyre)/(shoulder-tyre);
}
function passingLine(pack,i,r,block,margin,time,isPlayer=false){
 // Search across the road for a clean passing channel (immediate sides,
 // gaps beside nearby riders, midpoints of tight yieldable gaps, and edges)
 // rather than giving up when the immediate neighbour of block is occupied.
 const committed=r.seekUntil>time;
 const side=r.lane===block.lane?(block.lane>0?-1:1):Math.sign(r.lane-block.lane);
 const start=r.x,look=isPlayer?(r.sprint?9.5:7.):(r.sprint?7.5:5.5);
 let best=Infinity,chosen=null;
 function consider(x){
  if(Math.abs(x)>margin+1e-6)return;
  const fromBlock=Math.abs(x-block.lane);
  if(fromBlock<shoulder-.14)return;
  let cost=.45*Math.abs(x-r.lane)+(committed?.25*Math.abs(x-r.seekLane):0);
  if(fromBlock<shoulder)cost+=isPlayer?1.15:1.35; // Prefer already-clear lanes over squeeze gaps.
  if(cost>=best)return;
  // Do not barge laterally through an adjacent rider already overlapping us.
  for(let j=i+1;j<pack.length&&start-pack[j].x<length;j++){
   const a=pack[j];
   if(!a.done&&Math.abs(a.lane-x)<shoulder)return;
  }
  for(let j=i-1;j>=0&&pack[j].before-start<look;j--){
   const a=pack[j];
   if(a.done||a===block)continue;
   const dist=a.before-start,dx=Math.abs(a.lane-x);
   if(dx>=shoulder)continue;
   if(dist<length&&dx<shoulder-.14)return;
   // Penalize channels that run straight into another slower rider ahead.
   cost+=dist<length?4.5:Math.max(0,3.2-dist*.42);
   if(cost>=best)return;
  }
  best=cost;chosen=x;
 }
 if(committed)consider(clamp(r.seekLane,-margin,margin));
 for(const dir of [side,-side]){
  consider(clamp(block.lane+dir*(shoulder+.085),-margin,margin));
  consider(dir*margin);
 }
 const ahead=[],scan=isPlayer?7.:5.5;
 for(let j=i-1;j>=0&&pack[j].before-start<scan;j--){
  const a=pack[j];
  if(a.done)continue;
  ahead.push(a);
  consider(clamp(a.lane+shoulder+.07,-margin,margin));
  consider(clamp(a.lane-shoulder-.07,-margin,margin));
 }
 // Also test midpoints of narrow gaps that will open via yielding.
 ahead.sort((a,b)=>a.lane-b.lane);
 const minSpan=isPlayer?.78:.84,maxSpan=isPlayer?1.45:1.35;
 for(let k=1;k<ahead.length;k++){
  const span=ahead[k].lane-ahead[k-1].lane;
  if(span>=minSpan&&span<=maxSpan)consider((ahead[k-1].lane+ahead[k].lane)*.5);
 }
 if(chosen===null)return r.lane;
 r.seekLane=chosen;r.seekUntil=time+.6;
 return chosen;
}
// Ease outward when a faster or sprinting rider noses into a tight gap behind
// us (e.g. two riders 96 cm apart), preserving wheel and handlebar clearances.
function yieldLine(pack,i,r,margin,player,input){
 if(r.sprint||input.brake||player.v<1.8)return null;
 let shift=0,urgency=0;
 for(let j=i+1;j<pack.length;j++){
  const b=pack[j],dz=r.before-b.x;
  if(dz>10.5)break;
  if(b.done||dz<-.8)continue;
  const playerPassing=b===player&&(input.sprint||input.pedal||input.steer);
  const passing=b.sprint||playerPassing||(b.drive>.06&&b.v>r.v+.4);
  if(!passing)continue;
  const dx=r.lane-b.lane,adx=Math.abs(dx);
  // Leave a rider sitting dead-straight on our rear wheel (<=12 cm) alone when
  // not steering so manual wheel-stop behaviour stays predictable.
  if((adx<=.12&&!(b===player&&input.steer))||adx>=3*shoulder+.24)continue;
  const dir=adx>.12?Math.sign(dx):-Math.sign(input.steer);
  let goal=null;
  if(adx<shoulder+.07){
   goal=clamp(b.lane+dir*(shoulder+.08),-margin,margin);
  }else{
   // Ripple outward across up to three abreast riders so wide walls part cleanly.
   let innerCount=0;
   for(let k=Math.max(0,i-10);k<Math.min(pack.length,j);k++){
    const m=pack[k];
    if(m===r||m.done||Math.abs(m.before-r.before)>length+.7)continue;
    const mdx=(m.lane-b.lane)*dir;
    if(mdx>.10&&mdx<adx-.05)innerCount++;
   }
   if(innerCount>0&&innerCount<=2){
    const need=(innerCount+1)*(shoulder+.07);
    if(adx<need+.06)goal=clamp(b.lane+dir*need,-margin,margin);
   }
  }
  if(goal===null)continue;
  const delta=goal-r.lane;
  if(delta*dir>.005){
   const weight=(b===player?1.4:1)/(1+Math.max(0,dz));
   if(weight>urgency){urgency=weight;shift=goal}
  }
 }
 return urgency?shift:null;
}
// Reserve an exit before the bunch reaches a slower wheel. Test open
// intervals between adjacent files instead of asking every rider to
// move towards the centre. Work only in physical metres.
function bypass(pack,i,r,margin,time,block,gap){
 const committed=r.passUntil>time;
 const emergency=block&&(block.v<4||r.v-block.v>1.7);
 const reach=emergency?Math.min(12,4+Math.max(0,r.v-block.v)*1.1):4.5;
 if(!block||gap>reach||!emergency){
  if(committed)return clamp(r.passLane,-margin,margin);
  return null;
 }
 const preference=committed?r.passLane:r.lane;
 const steer=r.lane-block.lane||((r.bib%2)*2-1)*.005;
 let best=Infinity,chosen=null;
 const start=r.x;
 function consider(x){
  if(steer*(x-block.lane)<0&&gap<length)return;
  if(Math.abs(x)>margin+1e-6||Math.abs(x-block.lane)<shoulder+.008)return;
  let cost=Math.abs(x-preference)+.36*Math.abs(x-r.lane);
  if((x-block.lane)*steer<0)cost+=.43;
  if(cost>=best)return;
  for(let j=i-1;j>=0&&pack[j].before-start<reach+1;j--){
   const a=pack[j];if(a.done||a===block)continue;
   const distance=a.before-start;
   const dx=Math.abs(a.lane-x);
   if(dx>=shoulder+.04)continue;
   // A through file moving past the obstruction is a good wheel.
   // Do not reject it unless we would barge into an adjacent rider.
   if(distance<length&&dx<shoulder)return;
   cost+=a.v<=block.v+.55?8:Math.max(0,1.9-distance*.29);
  }
  for(let j=i+1;j<pack.length&&start-pack[j].x<length+.8;j++){
   const a=pack[j];if(a.done||Math.abs(a.lane-x)>=shoulder)continue;
   if(start-a.x<length)return;
   cost+=.31;
  }
  if(cost<best){best=cost;chosen=x}
 }
 if(committed)consider(preference);
 for(const side of [-1,1]){
  consider(block.lane+side*(shoulder+.085));
  consider(block.lane+side*(shoulder+.015));
  consider(side*margin);
 }
 if(best>1)for(let j=i-1;j>=0&&pack[j].before-start<5;j--){
  consider(pack[j].lane+shoulder+.038);
  consider(pack[j].lane-shoulder-.038);
 }
 if(chosen===null)return committed?clamp(preference,-margin,margin):r.lane;
 r.passLane=chosen;r.passUntil=time+(emergency?1.12:.64);
 return chosen;
}
export class Race{
 constructor(mode,bib,assist=true,difficulty='medium'){
  this.difficulty=difficulty==='easy'?'easy':'medium';
  const c=this.course=new Course(mode);
  this.stats=stats();this.film=[];this.setup=standard();this.strategy=strategy();this.assist=assist;this.time=0;this.results=[];
  const {field}=c.event;
  const ability=r=>r.stamina+(c.event.italy||c.event.mountain?r.climb:c.start>=c.event.track-runIn?r.kick:r.stones);
  const starters=field.filter(r=>r.bib!==bib).sort((a,b)=>ability(b)-ability(a));
  // Road stages roll off inside the peloton. Reserve the front rows for
  // a sprint in the stadium. Distances are physical, even in express mode.
  const start=c.at(c.start),sprint=c.start>=c.event.track-runIn;
  const narrow=!sprint&&c.start!==0;
  const lanes=sprint?5:narrow?3:4;
  const place=(c.event.italy||c.event.mountain)?12:sprint?8:narrow?51:60;
  starters.splice(place,0,field.find(r=>r.bib===bib));
  this.pack=starters.map((r,i)=>{
   const rank=i-place,row=Math.floor(rank/lanes),slot=rank-row*lanes;
   const file=(lanes===4?[.5,-.5,1.5,-1.5]:[0,1,-1,2,-2])[slot]*(Math.sin(row*14)>0?-1:1);
   const shift=slot===0?0:slot*.31+.12*Math.sin(i*2.39);
   const x=start-row*2.72-shift;
   // Leave passing channels on wide approaches. Compress the files
   // gradually when the start is already on a narrow sector.
   const spacing=Math.min(sprint?1.24:1.32,(c.event.width(c.metres(x))-.88)/(lanes-1));
   const lane=file*spacing+.06*Math.sin(i*81)+.07*Math.sin(.82*row);
   return {...r,kit:{width:30+2*(r.bib%3),pressure:3.5+.5*(r.bib%3)},form:0,load:0,strain:0,repair:0,exposure:0,faults:0,x,before:x,m:c.metres(x),lane,v:11.5,energy:100,kickLeft:100,draft:0,wind:0,rough:0,pedalling:false};
  });
  this.player=this.pack[place];this.player.gels=1;this.player.ready=0;this.place=place+1;
 }
 get nextGel(){
  const {course:c,player:p}=this;
  const next=c.start+(c.gelStops(p.m)+1)*gelInterval;
  return next<=c.end?next-p.m:null;
 }
 get gelPoints(){return this.difficulty==='easy'?45:40}
 useGel(){
  const p=this.player;
  if(p.done||!p.gels||this.time<p.ready||(p.kickLeft>=99.5&&p.energy>=99.5))return 0;
  const sprintGain=Math.min(this.gelPoints,100-p.kickLeft);
  const energyGain=Math.min(this.gelPoints,100-p.energy);
  p.kickLeft+=sprintGain;p.energy+=energyGain;p.gels--;this.stats.gelsUsed++;p.ready=this.time+20;
  return Math.max(sprintGain,energyGain);
 }
 tick(dt,input,after=false){
  const {player,pack,course:c}=this;
  if(player.done&&!after)return;
  const {sector,width,slope}=c.event;
  this.time+=dt;plan(this);
  const weather=conditions(this.weather,this.time);
  for(let i=0;i<pack.length;i++){
   const r=pack[i],me=r===player;
   // The front of the pack has already advanced. Only the positions at
   // the start of this step are guaranteed to be sorted.
   r.before=r.x;
   if(r.done)continue;
   const s=sector(r.m),stars=s?.stars||0,margin=width(r.m)/2-.30;
   const cross=r.wind=wind(c.event,r.m,this.time,weather.rain);
   const road=terrain(r.lane,margin,stars,weather.wet,me?this.setup:r.kit);
   r.line=r.m>=c.event.track?'Track':road.line;r.rough=road.rough;
   const service=r.repair>this.time;
   let wheel,block,gap=Infinity,draft=0,offset=0;
   for(let j=i-1;j>=0;j--){
    const a=pack[j],g=a.x-r.x;
    if(a.before-r.x>12)break;
    if(a.done)continue;
    const dx=Math.abs(a.lane-r.lane);
    if(dx<shoulder&&a.before-r.x<gap){block=a;gap=a.before-r.x}
    const lateral=wakeOffset(g,cross,a.v);
    const benefit=shelter(g,r.lane-a.lane-lateral);
    if(benefit>draft){draft=benefit;wheel=a;offset=lateral}
   }
   r.draft=draft;
   const left=c.goal-r.x;
   const auto=me?this.assist:true;
   const steer=me?input.steer:0;
   const sprint=me?input.sprint:accelerate(r,left);
   const pedal=r.pedalling=!service&&(!me||(input.pedal||sprint||auto)&&!input.brake);
   r.sprint=!!(sprint&&pedal&&r.kickLeft>1&&r.energy>8);
   if(me&&steer)r.holdLine=this.time+1.15;
   const chase=auto&&!steer&&!(r.holdLine>this.time);
   let target=r.lane;
   const passing=r.sprint||(me&&input.pedal)||r.drive>.06;
   if(chase&&wheel&&draft>.2&&!passing)target=wheel.lane+offset*(me?1:clamp((this.time-3-r.bib%3)/3,0,1));
   if(!me&&r.target&&!r.sprint)target=r.target.lane;
   const passReach=r.sprint?6.5:4.2;
   if(me&&chase&&block&&gap<passReach&&(passing||r.v>block.v+.4)){
    target=passingLine(pack,i,r,block,margin,this.time,true);
   }
   if(!me&&!wheel&&!passing&&stars&&Math.abs(r.lane)>.3)
    target=weather.wet<.32?Math.sign(r.lane)*margin*.88:0;
   let yielding=false;
   if(!me){
    const escape=bypass(pack,i,r,margin,this.time,block,gap);
    if(escape!==null)target=escape;
    else{
     const give=yieldLine(pack,i,r,margin,player,input);
     if(give!==null){target=give;yielding=true}
     else if(block&&gap<passReach&&passing)target=passingLine(pack,i,r,block,margin,this.time);
    }
   }else if(input.brake&&!steer)target=r.lane;
   // Do not let the chase or a team order pull an overtaking file
   // back onto a braking wheel. Split early, maintaining the order of
   // riders abreast until each rear tyre is clear.
   if(!me&&(input.brake||player.v<5||player.repair>this.time||!player.pedalling&&r.v>player.v+1.1)){
    const dz=player.x-r.x;
    if(dz>=-2.15&&dz<Math.max(31,r.v*3)){
     const x=player.lane;
     let dir=r.lane<x?-1:1;
     if(Math.abs(r.lane-x)<.075)dir=x>.1?-1:x<-.1?1:(r.bib%2?1:-1);
     if(margin-dir*x<shoulder+.04)dir=-dir;
     const open=margin-dir*x;
     const clearance=Math.min(open,shoulder+.106);
     const slots=Math.max(1,Math.floor(open/(shoulder+.025)));
     const spacing=Math.min(open/slots,clearance);
     const natural=spacing*clamp(Math.round(dir*(r.lane-x)/spacing),1,slots);
     let next=natural;
     // Keep a channel between the stalled wheel and the outer file.
     for(let j=i+1;j<pack.length&&r.x-pack[j].x<2.8;j++){
      const a=pack[j],inner=(a.lane-x)*dir;
      if(dz<6&&inner>=0&&inner<natural&&dir*(r.lane-a.lane)>.015&&r.x-a.x<length+.25)
       next=Math.max(next,Math.max(inner,clearance)+shoulder+.04);
     }
     if(dz<6&&block&&gap<length+.32&&block!==player&&dir*(r.lane-block.lane)>.005)
      next=Math.max(next,dir*(block.lane-x)+shoulder+.04);
     target=clamp(x+dir*next,-margin,margin);
     r.passUntil=0;
    }
   }
   const maxSide=yielding?2.15:passing?1.95:1.55;
   const side=road.grip*(steer?steer*2.45:clamp((target-r.lane)*(yielding?5.2:passing?4.6:4),-maxSide,maxSide));
   let lane=clamp(r.lane+side*dt,-margin,margin);
   // Clip only movement towards another rider. Always allow separating,
   // even after a road narrows or while following at minimum wheel gap.
   if(lane!==r.lane){
    const limit=(a,dist)=>{
     if(a.done)return;
     const dz=Math.abs(dist-r.x);
     if(dz>=length-1e-8)return;
     const width=shoulder-(shoulder-tyre)*Math.max(0,dz-parallel)/(length-parallel);
     if(a.lane>r.lane)lane=Math.min(lane,Math.max(r.lane,a.lane-width));
     if(a.lane<r.lane)lane=Math.max(lane,Math.min(r.lane,a.lane+width));
    };
    for(let j=i-1;j>=0&&pack[j].before-r.x<length;j--)limit(pack[j],pack[j].before);
    for(let j=i+1;j<pack.length&&r.x-pack[j].x<length;j++)limit(pack[j],pack[j].x);
    r.lane=lane;
   }
   const hill=slope(r.m);
   // Blend the pose in simulation time so cameras and paused photos agree.
   const standing=pedal?(r.sprint?1:clamp((hill-.035)*14,0,.82)):0;
   r.stand=(r.stand||0)+(standing-(r.stand||0))*(1-Math.exp(-dt*5));
   r.fatigue=Math.max(r.strain,clamp((42-r.energy)/38,0,1));
   const effort=pedal?(r.sprint?1.7:me?(input.pedal?(c.event.italy&&c.start<foot?1.028:1.06):1):1+r.drive):0;
   r.strain=fatigue(r.strain,dt,r.sprint,effort,draft,road.rough,r.stamina);
   const coastRide=c.event.italy&&c.start<foot;
   // Endurance matters more on a climb than on a sheltered flat road.
   r.load=dayLoad(r,dt,effort,draft);
   const base=13.35+.065*r.form-.33*r.load-(10-r.stamina)*(coastRide?.11:.22)+(me&&auto?(coastRide?.055:.28):0);
   const terrainDrag=stars*(.94-.045*r.stones)-road.gain+.009*cross*cross*(1-draft);
   const gravity=(c.event.italy||c.event.mountain)&&hill>0?63:48;
   let speed=base*effort**.52+draft*.92-terrainDrag-hill*gravity;
   // High top speed on level roads need not translate to hill attacks.
   // From 1% to 6% grade, blend the rider's kick into their ascent rating.
   const ascent=hill>0?ascentRating(r,s,r.m):r.kick;
   const gradient=clamp((hill-.01)/.05,0,1);
   const burst=r.kick+(ascent-r.kick)*gradient;
   if(r.sprint)speed+=.58*(burst-7)-2.15*r.strain;
   // Scale against available speed so steep cobbled ramps still ride
   // differently without forcing every non-climber down to minimum pace.
   const climbFactor=1-(10-ascent)*Math.min(.045,Math.max(0,hill)*.59);
   speed*=climbFactor;
   if(!pedal)speed=0;
   if(r.energy<30)speed*=.62+.012667*r.energy;
   if(pedal)speed=Math.max(2.4,speed);
   if(c.event===paris&&r.m>164290&&r.m<164400)speed=Math.min(speed,7.6);
   if(c.event===paris&&r.m>c.event.track-150&&r.m<c.event.track)
    speed=Math.min(speed,gateSpeed(r.m-c.event.track));
   let cornerBrake=0;
   if(c.event.italy){
    // Gravity keeps a freewheel rolling. Use the same entry-speed
    // envelope for every rider and allow manual riders to brake earlier.
    const wet=weather.wet;
    if(hill<0){
     const roll=Math.sqrt(-hill*4250);
     speed=pedal?speed-hill*26:roll;
    }
    const safe=bendSpeed(r.m,wet);
    // In manual mode late braking costs exit speed. Retain the
    // safety limit so a missed input never ejects a rider off the road.
    if(!auto&&!input.brake&&r.v>safe+.58)r.wideUntil=this.time+1.8;
    if(r.wideUntil>this.time)speed*=.81;
    if(speed>safe||r.v>safe){
     speed=Math.min(speed,safe);
     cornerBrake=auto?3.65-wet:r.v>safe+.58?4.8:1.55;
    }
   }
   if(service)speed=Math.min(r.v,2);
   if(me&&input.brake)speed=0;
   r.v+=clamp(speed-r.v,-(service?3.5:me&&input.brake?5:cornerBrake||(pedal?2.3:.85))*dt,(r.sprint?2.3+.14*(burst-7):1.05)*dt);
   r.v=Math.max(0,r.v);
   // Front wheels cannot pass through a rider occupying the same lane.
   let x=r.x+r.v*dt;
   for(let j=i-1;j>=0;j--){
    const a=pack[j];
    if(a.before-x>length)break;
    const dx=Math.abs(a.lane-r.lane);
    // Leave room to steer around a stopped wheel before entering the taper.
    const merging=!me&&(input.brake||player.v<4)&&player.x>=a.x&&player.x-a.x<2*length;
    let space=separation(dx);
    if(merging){
     if(a===player&&dx<shoulder)space=length;
     else if(Math.abs(a.lane-player.lane)<shoulder+.025){
      // Check the space a merging rider will need when their bars
      // clear the player, keeping the outer passing file free to flow.
      const exit=player.lane+Math.sign(a.lane-player.lane)*(shoulder+.025);
      space=Math.max(space,separation(Math.abs(exit-r.lane)));
     }
    }
    if(!a.done&&space){
     x=Math.min(x,Math.max(r.x,a.x-space));
    }
   }
   r.v=(x-r.x)/dt;
   // Forward wheel travel and pedalling are independent when freewheeling.
   cadence(r,pedal,x-r.x,dt);
   // Compare effort to this rider's sustainable pace on this grade.
   // Gravity is not sheltered by a wheel. Bound short spikes in load on
   // steep entries, where momentum carries the rider above target speed.
   const shelterRate=draft*(1-.5*gradient);
   // Slower progress reduces the metres climbed and cobbles hit each second.
   const progress=clamp(1-5*Math.max(0,hill-.04),.55,1);
   const cost=(.24+(10-r.stamina)*.022+(stars*.018+road.rough*.12)*progress+cross*cross*.0018)*(1-draft*.91)
    +Math.max(0,hill)*progress*(3.0+.065*(10-ascent));
   const flat=base-stars*.5-(c.event.italy||c.event.mountain?hill*63:0);
   const pace=hill>0?Math.max(2.4,(base-terrainDrag-hill*gravity)*climbFactor):flat;
   const load=hill>0?Math.min(r.v/pace,1.12):r.v/pace;
   const energyRate=!pedal?1.8:r.sprint?-1.85:(coastRide?.13:.10)+shelterRate*.38-Math.max(0,r.drive)*(coastRide?.8:2.1)-cost*load**3*(coastRide?.76:1);
   const sprintRate=r.sprint?-9.2+(.18*r.kick):sprint?0:(1.35+draft*4.2)*(1-.64*r.strain)*(1-.18*r.load);
   // Keep both meters on a 0–100 scale. Ease losses only, so a
   // positive recovery rate, a coast and all rival efforts stay unchanged.
   const drainFactor=me&&this.difficulty==='easy' ? .85 : 1;
   r.energy=clamp(r.energy+dt*energyRate*(energyRate<0?drainFactor:1),0,100);
   r.kickLeft=clamp(r.kickLeft+dt*sprintRate*(sprintRate<0?drainFactor:1),0,100);
   if(this.setup.failures&&left>160&&r.m<c.event.track-150)
    incident(r,x-r.x,road.risk/Math.max(1,(c.goal-c.at(c.start))/26000),this.strategy.seed,this.time);
   // Crossing a stop is a one-time event. Saves restore both stock and
   // position, so resuming at or beyond a stop cannot award it again.
   const metres=c.metres(x);
   if(me){
    const gained=c.gelStops(metres)-c.gelStops(r.m);
    if(gained>0){
     const before=r.gels;
     r.gels=Math.min(maxGels,r.gels+gained);
     if(r.gels>before)this.gelPickupUntil=this.time+2;
    }
   }
   r.x=x;r.m=metres;
   if(x>=c.goal){r.done=this.time-(x-c.goal)/Math.max(.1,r.v);this.results.push(r)}
  }
  pack.sort((a,b)=>b.x-a.x);
  this.results.sort((a,b)=>a.done-b.done);
  this.place=1+(player.done?this.results:pack).indexOf(player);
  if(!after)record(this,dt);
 }
}
