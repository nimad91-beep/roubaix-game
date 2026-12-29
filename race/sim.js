import {sanremo,coast,cipressa,foot,bendSpeed} from './poggio.js';
import {stats,record} from './broadcast.js';
import {standard,wind,wakeOffset,terrain,fatigue,incident} from './handling.js';
import {conditions} from './weather.js';
import {strategy,plan,accelerate} from './tactics.js';
import {runIn,gateSpeed} from './velodrome.js';
import {paris,ronde} from './events.js';
const {finish}=paris;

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
 ['Milano–Sanremo · Tre Capi',coast,sanremo.finish,1,sanremo]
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
 at(m){const p=this.parts.findLast(p=>p.m<=m)||this.parts[0];return p.x+(m-p.m)/p.k}
 metres(x){const p=this.parts.findLast(p=>p.x<=x)||this.parts[0];return p.m+(x-p.x)*p.k}
}
export function shelter(gap,dx){
 return clamp((12-gap)/9,0,1)*clamp(1-Math.abs(dx)/.82,0,1);
}
// A pair of overlapping handlebars needs more room than two offset wheels.
// Both movement axes use the same envelope, including its exact boundary.
const shoulder=.56,tyre=.22,length=1.81,parallel=.72;
export function separation(dx){
 return dx>=shoulder-1e-8?0:dx<=tyre?length:
  length-(length-parallel)*(dx-tyre)/(shoulder-tyre);
}
function passingLine(pack,i,r,block,margin){
 // Try the closer side and then the other. Avoid steering into a row of
 // riders abreast, or towards a gap narrower than the bars at the verge.
 const side=r.lane===block.lane?(block.lane>0?-1:1):Math.sign(r.lane-block.lane);
 for(const dir of [side,-side]){
  const target=clamp(block.lane+dir*(shoulder+.085),-margin,margin);
  if(Math.abs(target-block.lane)<shoulder)continue;
  let free=true;
  for(let j=i-1;j>=0&&pack[j].before-r.x<4;j--){
   const other=pack[j];
   if(!other.done&&other!==block&&Math.abs(other.lane-target)<shoulder){free=false;break}
  }
  for(let j=i+1;free&&j<pack.length&&r.x-pack[j].x<length;j++){
   if(Math.abs(pack[j].lane-target)<shoulder)free=false;
  }
  if(free)return target;
 }
 return r.lane;
}
export class Race{
 constructor(mode,bib,assist=true){
  const c=this.course=new Course(mode);
  this.stats=stats();this.film=[];this.setup=standard();this.strategy=strategy();this.assist=assist;this.time=0;this.results=[];
  const {field}=c.event;
  const ability=r=>(c.event.italy?r.climb:r.stones)+r.stamina;
  const starters=field.filter(r=>r.bib!==bib).sort((a,b)=>ability(b)-ability(a));
  // Road stages roll off inside the peloton. Reserve the front rows for
  // a sprint in the stadium. Distances are physical, even in express mode.
  const start=c.at(c.start),sprint=c.start>=c.event.track-runIn;
  const narrow=!sprint&&c.start!==0;
  const lanes=sprint?5:narrow?3:4;
  const place=c.event.italy?12:sprint?8:narrow?51:60;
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
   return {...r,kit:{width:30+2*(r.bib%3),pressure:3.5+.5*(r.bib%3)},strain:0,repair:0,exposure:0,faults:0,x,before:x,m:c.metres(x),lane,v:11.5,energy:100,kickLeft:100,draft:0};
  });
  this.player=this.pack[place];this.player.gels=3;this.player.ready=0;this.place=place+1;
 }
 useGel(){
  const p=this.player;
  if(p.done||!p.gels||this.time<p.ready||p.kickLeft>=99.5)return 0;
  const gain=Math.min(40,100-p.kickLeft);
  p.kickLeft+=gain;p.gels--;p.ready=this.time+20;
  return gain;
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
   r.sprint=!!(sprint&&pedal&&r.kickLeft>1&&r.energy>4);
   if(me&&steer)r.holdLine=this.time+1.15;
   const chase=auto&&!steer&&!(r.holdLine>this.time);
   let target=r.lane;
   const passing=r.sprint||(me&&input.pedal)||r.drive>.06;
   if(chase&&wheel&&draft>.2&&!passing)target=wheel.lane+offset*(me?1:clamp((this.time-3-r.bib%3)/3,0,1));
   if(!me&&r.target&&!r.sprint)target=r.target.lane;
   if(chase&&block&&gap<4.2&&(passing||r.v>block.v+.4)){
    target=me||passing?passingLine(pack,i,r,block,margin):block.lane+(block.lane>0?-.78:.78);
   }
   if(!me&&!wheel&&!passing&&stars&&Math.abs(r.lane)>.3)
    target=weather.wet<.32?Math.sign(r.lane)*margin*.88:0;
   const side=road.grip*(steer?steer*2.15:clamp((target-r.lane)*4,-1.55,1.55));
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
   const base=13.35-(10-r.stamina)*(coastRide?.11:.22)+(me&&auto?(coastRide?.055:.28):0);
   let speed=base*effort**.52+draft*.56-stars*(.94-.045*r.stones)-hill*48;
   speed+=road.gain-.009*cross*cross*(1-draft);
   if(r.sprint)speed+=.32*(r.kick-7)-2.15*r.strain;
   if(!pedal)speed=0;
   if(r.energy<20)speed*=.74+.013*r.energy;
   if(pedal)speed=Math.max(2.4,speed);
   if(c.event===paris&&r.m>164290&&r.m<164400)speed=Math.min(speed,7.6);
   if(c.event===paris&&r.m>c.event.track-150&&r.m<c.event.track)
    speed=Math.min(speed,gateSpeed(r.m-c.event.track));
   let cornerBrake=0;
   if(c.event.italy){
    // Gravity keeps a freewheel rolling. Use the same entry-speed
    // envelope for every rider and allow manual riders to brake earlier.
    const wet=weather.wet;
    if(hill>0&&pedal)speed-=hill*(15+(10-r.climb)*(coastRide?5:7));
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
   r.v+=clamp(speed-r.v,-(service?3.5:me&&input.brake?5:cornerBrake||(pedal?2.3:.85))*dt,(r.sprint?2.3:1.05)*dt);
   r.v=Math.max(0,r.v);
   // Front wheels cannot pass through a rider occupying the same lane.
   let x=r.x+r.v*dt;
   for(let j=i-1;j>=0;j--){
    const a=pack[j];
    if(a.before-x>length)break;
    const space=separation(Math.abs(a.lane-r.lane));
    if(!a.done&&space){
     x=Math.min(x,Math.max(r.x,a.x-space));
    }
   }
   r.v=(x-r.x)/dt;
   // Forward wheel travel and pedalling are independent when freewheeling.
   r.crank=((r.crank??(r.x*.69+r.bib))+(pedal?Math.min(r.v*1.12,(r.sprint?12.4:9.55)+.35*Math.sin(r.bib)-r.stand*(r.sprint?0:1.55)-r.fatigue*.74)*dt:0))%(2*Math.PI);
   const cost=(.14+(10-r.stamina)*.018+(stars*.014+road.rough*.10+cross*cross*.0014)+Math.max(0,hill)*4)*(1-draft*.85);
   const load=r.v/Math.max(1,base-stars*.5+(c.event.italy?Math.max(-3.2,-hill*63):0));
   r.energy=clamp(r.energy+dt*(!pedal?1.8:r.sprint?-1.25:(coastRide?.14:.12)+draft*.19-Math.max(0,r.drive)*(coastRide?.8:2.1)-cost*load**3*(coastRide?.76:1)),0,100);
   r.kickLeft=clamp(r.kickLeft+dt*(r.sprint?-9.2+(.18*r.kick):sprint?0:(1.6+draft*3)*(1-.64*r.strain)),0,100);
   if(this.setup.failures&&left>160&&r.m<c.event.track-150)
    incident(r,x-r.x,road.risk/Math.max(1,(c.goal-c.at(c.start))/26000),this.strategy.seed,this.time);
   r.x=x;r.m=c.metres(x);
   if(x>=c.goal){r.done=this.time-(x-c.goal)/Math.max(.1,r.v);this.results.push(r)}
  }
  pack.sort((a,b)=>b.x-a.x);
  this.results.sort((a,b)=>a.done-b.done);
  this.place=1+(player.done?this.results:pack).indexOf(player);
  if(!after)record(this,dt);
 }
}
