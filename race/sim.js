import {paris,ronde} from './events.js';
const {finish}=paris;

export const modes=[
 ['Arenberg challenge',164100,167000,1],
 ['Velodrome sprint',258900,finish,1],
 ['Carrefour to Roubaix',242200,finish,6],
 ['Mons-en-Pévèle',210900,214300,1],
 ['Full route · express',0,finish,38],
 ['Full route · real distance',0,finish,1],
 ['Flanders · final climbs',251800,258000,2,ronde],
 ['Flanders · Koppenberg',225450,226400,1,ronde],
 ['Flanders · full express',0,270800,38,ronde]
];
export const clamp=(v,l,h)=>Math.max(l,Math.min(v,h));
export class Course {
 constructor([title,start,end,scale,event=paris]){
  this.event=event;
  const {features:SECTORS,sector,track,finish}=event;
  Object.assign(this,{title,start,end,scale});
  // Physical gaps stay in metres even in express races. Ease off the
  // compression for pavé and restore real distance inside the stadium.
  this.parts=[];
  let x=0;
  const cuts=[0,...SECTORS.flatMap(s=>[s.start,s.end]),...(isFinite(track)?[track]:[]),finish];
  for(let i=1;i<cuts.length;i++){
   let m=cuts[i-1],k=m>=track?1:sector(m)?Math.max(1,scale/2):scale;
   this.parts.push({m,x,k});
   x+=(cuts[i]-m)/k;
  }
  this.goal=this.at(end);
 }
 at(m){const p=this.parts.findLast(p=>p.m<=m)||this.parts[0];return p.x+(m-p.m)/p.k}
 metres(x){const p=this.parts.findLast(p=>p.x<=x)||this.parts[0];return p.m+(x-p.x)*p.k}
}
export function shelter(gap,dx){
 return clamp((12-gap)/9,0,1)*clamp(1-Math.abs(dx)/.82,0,1);
}
export class Race{
 constructor(mode,bib,assist=true){
  const c=this.course=new Course(mode);
  this.assist=assist;this.time=0;this.results=[];
  const {field}=c.event;
  const starters=field.filter(r=>r.bib!==bib).sort((a,b)=>b.stones+b.stamina-a.stones-a.stamina);
  // Road stages roll off inside the peloton. Reserve the front rows for
  // a sprint in the stadium. Distances are physical, even in express mode.
  const start=c.at(c.start),sprint=c.start>=c.event.track;
  const narrow=!sprint&&c.start!==0;
  const lanes=sprint?5:narrow?3:4;
  const place=sprint?8:narrow?51:60;
  starters.splice(place,0,field.find(r=>r.bib===bib));
  this.pack=starters.map((r,i)=>{
   const rank=i-place,row=Math.floor(rank/lanes),slot=rank-row*lanes;
   const file=(lanes===4?[.5,-.5,1.5,-1.5]:[0,1,-1,2,-2])[slot]*(Math.sin(row*14)>0?-1:1);
   const shift=slot===0?0:slot*.31+.12*Math.sin(i*2.39);
   const x=start-row*2.72-shift;
   const lane=lanes===4?file*.78+.04*Math.sin(i*81):file*1.03+.09*Math.sin(i*81)+.113*Math.sin(.82*row);
   return {...r,x,before:x,m:c.metres(x),lane,v:11.5,energy:100,kickLeft:100,draft:0};
  });
  this.player=this.pack[place];this.place=place+1;
 }
 tick(dt,input){
  const {player,pack,course:c}=this;
  if(player.done)return;
  const {sector,width,slope}=c.event;
  this.time+=dt;
  for(let i=0;i<pack.length;i++){
   const r=pack[i],me=r===player;
   // The front of the pack has already advanced. Only the positions at
   // the start of this step are guaranteed to be sorted.
   r.before=r.x;
   if(r.done)continue;
   const s=sector(r.m),stars=s?.stars||0,margin=(width(r.m)-.78)/2;
   let wheel,block,gap=Infinity,draft=0;
   for(let j=i-1;j>=0;j--){
    const a=pack[j],g=a.x-r.x;
    if(a.before-r.x>12)break;
    if(a.done)continue;
    const dx=Math.abs(a.lane-r.lane);
    if(dx<.68&&!block){block=a;gap=g}
    const benefit=shelter(g,dx);
    if(benefit>draft){draft=benefit;wheel=a}
   }
   r.draft=draft;
   const left=c.goal-r.x;
   const auto=me?this.assist:true;
   const steer=me?input.steer:0;
   const sprint=me?input.sprint:left<135+r.kick*9||((this.time+r.bib*3)%66<4&&i<14);
   const pedal=me?(input.pedal||sprint||auto)&&!input.brake:true;
   r.sprint=!!(sprint&&pedal&&r.kickLeft>1&&r.energy>4);
   const chase=auto&&!steer;
   let target=r.lane;
   if(chase&&wheel&&draft>.2)target=wheel.lane;
   if(chase&&block&&gap<3.6&&(r.sprint||r.v>block.v+.4)){
    target=block.lane+(block.lane>0?-.92:.92);
   }
   const side=steer?steer*1.95:clamp((target-r.lane)*3,-1.45,1.45);
   const lane=clamp(r.lane+side*dt,-margin,margin);
   let clear=true;
   for(let j=i-1;j>=0;j--){
    if(pack[j].before-r.x>1.94)break;
    if(!pack[j].done&&Math.abs(pack[j].lane-lane)<.68)clear=false;
   }
   for(let j=i+1;j<pack.length&&r.x-pack[j].x<1.94;j++)
    if(Math.abs(pack[j].lane-lane)<.68)clear=false;
   if(clear)r.lane=lane;
   const hill=slope(r.m);
   const effort=pedal?(r.sprint?1.7:me&&input.pedal?1.06:1):0;
   const base=11.15+r.stamina*.22+(me&&auto?.28:0);
   let speed=base*effort**.52+draft*.56-stars*(.94-.045*r.stones)-hill*48;
   if(r.sprint)speed+=.32*(r.kick-7);
   if(!pedal)speed=0;
   if(r.energy<20)speed*=.74+.013*r.energy;
   if(pedal)speed=Math.max(2.4,speed);
   if(c.event===paris&&r.m>164290&&r.m<164400)speed=Math.min(speed,7.6);
   if(me&&input.brake)speed=0;
   r.v+=clamp(speed-r.v,-(me&&input.brake?5:pedal?2.3:.85)*dt,(r.sprint?2.3:1.05)*dt);
   r.v=Math.max(0,r.v);
   // Front wheels cannot pass through a rider occupying the same lane.
   let x=r.x+r.v*dt;
   for(let j=i-1;j>=0;j--){
    const a=pack[j];
    if(a.before-x>1.91)break;
    if(!a.done&&Math.abs(a.lane-r.lane)<.68){
     x=Math.min(x,Math.max(r.x,a.x-1.91));
    }
   }
   r.v=(x-r.x)/dt;
   // Forward wheel travel and pedalling are independent when freewheeling.
   r.crank=((r.crank??(r.x*.69+r.bib))+(pedal?Math.min(r.v*.96,r.sprint?12.4:9.55)*dt:0))%(2*Math.PI);
   const cost=(.14+(10-r.stamina)*.018+stars*.034+Math.max(0,hill)*4)*(1-draft*.85);
   const load=r.v/Math.max(1,base-stars*.5);
   r.energy=clamp(r.energy+dt*(!pedal?1.8:r.sprint?-1.25:.12+draft*.19-cost*load**3),0,100);
   r.kickLeft=clamp(r.kickLeft+dt*(r.sprint?-9.2+(.18*r.kick):sprint?0:1.6+draft*3),0,100);
   r.x=x;r.m=c.metres(x);
   if(x>=c.goal){r.done=this.time-(x-c.goal)/Math.max(.1,r.v);this.results.push(r)}
  }
  pack.sort((a,b)=>b.x-a.x);
  this.results.sort((a,b)=>a.done-b.done);
  this.place=1+(player.done?this.results:pack).indexOf(player);
 }
}
