import assert from 'node:assert/strict';
import {Race,modes,separation} from '../race/sim.js';
function setup(assist,x,side){
 const race=new Race(modes[1],21,assist),p=race.player,other=race.pack[0];
 Object.assign(p,{lane:0,v:11});
 Object.assign(other,{x:p.x+x,lane:side,v:11,m:p.m+x});
 race.pack=[other,p];
 return {race,p,other};
}
for(const dir of [-1,1]){
 // Even a rider sitting exactly at minimum wheel gap must be able to
 // steer out. The following assist must not undo the manoeuvre.
 const {race,p,other}=setup(true,separation(0),0);
 for(let i=0;i<80;i++){
  race.tick(.04,{steer:i<8?dir:0,sprint:true});
  if(i===0)assert(p.lane*dir>0);
  assert(Math.abs(p.x-other.x)+1e-6>=separation(Math.abs(p.lane-other.lane)));
 }
 assert(p.x>other.x&&race.place===1);
}
for(const assist of [true,false]){
 const {race,p,other}=setup(assist,1.81,0);
 for(let i=0;i<100;i++)race.tick(.04,{sprint:true});
 assert.equal(p.x>other.x,assist);
 assert(p.kickLeft<90);
}
const pair=setup(false,.1,.59);
pair.race.tick(.04,{steer:1,sprint:true});
assert(pair.other.lane-pair.p.lane>=.56-1e-7);
console.log('Pass on either side, assisted sprint, manual wheel stop and handlebar clearance passed.');
// The rolling start should allow an assisted launch before the chicane.
const launch=new Race(modes[0],21,true),place=launch.place;
for(let i=0;i<100;i++)launch.tick(.04,{sprint:true});
assert(launch.place<place);
console.log('Arenberg sprint after four seconds',place,'to',launch.place);
for(const sign of [-1,1]){
 const {race,p,other}=setup(false,separation(0),0);
 other.stamina=1;
 let crank=p.crank;
 for(let i=0;i<100;i++){
  race.tick(.04,{steer:i<9?sign:0,pedal:true});
  assert.notEqual(p.crank,crank);
  crank=p.crank;
 }
 assert(p.lane*sign>.56&&p.x>other.x);
}
console.log('Continuous pedalling through left and right passes verified.');

// A 96 cm gap (< 2 * 56 cm) between two riders must open as they ease outward
// across left/right passes, assist on/off, and four simulation rates, without
// ever violating wheel or handlebar clearance.
for(const assist of [true,false])for(const dir of [-1,1])for(const hz of [20,25,30,60]){
 const race=new Race(modes[6],11,assist),p=race.player;
 const a=race.pack[0],b=race.pack[1];
 Object.assign(p,{lane:dir*.02,v:11});
 Object.assign(a,{x:p.x+2.5,before:p.x+2.5,m:race.course.metres(p.x+2.5),lane:-.48,v:10.5});
 Object.assign(b,{x:p.x+2.5,before:p.x+2.5,m:race.course.metres(p.x+2.5),lane:.48,v:10.5});
 race.pack=[a,b,p];
 for(let i=0;i<4*hz;i++){
  race.tick(1/hz,{sprint:true,pedal:true,steer:0});
  for(let u=0;u<race.pack.length;u++)for(let v=u+1;v<race.pack.length;v++){
   const r1=race.pack[u],r2=race.pack[v];
   assert(r1.x-r2.x+1e-5>=separation(Math.abs(r1.lane-r2.lane)));
  }
 }
 assert(p.x>Math.max(a.x,b.x),`96 cm gap blocked (${assist},${dir},${hz})`);
}
console.log('96 cm gap yielding passed across all 16 runs with zero clearance violations.');

// Sprinting from inside a tight Flanders pack should move up through open channels.
for(const [id,minGain] of [[6,10],[8,18]]){
 const race=new Race(modes[id],11,true);
 for(let i=0;i<125;i++)race.tick(.04,{pedal:true});
 const before=race.place;
 for(let i=0;i<150;i++)race.tick(.04,{pedal:true,sprint:true});
 assert(before-race.place>=minGain,`${modes[id][0]} gained ${before-race.place} (< ${minGain})`);
}
console.log('Tight Flanders pack sprinting passed.');
