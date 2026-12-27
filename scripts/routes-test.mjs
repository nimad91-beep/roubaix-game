import assert from 'node:assert/strict';
import {Course,modes} from '../race/sim.js';
import {paris,ronde} from '../race/events.js';
globalThis.Image=class {decode(){}};
const {path}=await import('../race/world.js');
for(const mode of modes){
 const c=new Course(mode),at=path(c);
 let yaw=0,gradeError=0;
 for(let s=Math.ceil(c.at(c.start));s<c.goal;s++){
  const p=at(s),q=at(s+1);
  yaw=Math.max(yaw,Math.abs(p.a-q.a));
  assert(Math.abs(Math.hypot(p.pos.x-q.pos.x,p.pos.z-q.pos.z)-1)<1e-6);
  if(c.scale===1&&c.metres(s)<c.event.track-60){
   gradeError=Math.max(gradeError,Math.abs(q.pos.y-p.pos.y-c.event.slope(c.metres(s))));
  }
 }
 assert(yaw<=.048001);
 assert(gradeError<1e-6);
 if(c.end===paris.finish){
  for(let d=0;d<=260;d++){
   const p=at(c.goal-d,2),q=at(c.goal-500-d,2);
   assert(p.pos.distanceTo(q.pos)<1e-6);
   assert(Math.abs(p.a-q.a-Math.PI*2)<1e-6);
  }
  assert(Math.abs(at(c.goal).a-at(c.goal-39).a)<1e-8);
 }
 console.log(c.title,'max turn rad/m',yaw.toFixed(5));
}
for(const [m,target] of [[225600,14],[226200,74],[257240,31],[257600,67]]){
 assert(Math.abs(ronde.altitude(m)-target)<3);
}
for(const m of [211100,214100,244600]){
 const turn=Math.abs(paris.heading(m+25)-paris.heading(m-25));
 assert(turn>1,'Expected a junction at '+m);
}
for(const event of [paris,ronde]){
 let width=7;
 for(let m=0;m<=event.finish;m++){
  const next=event.width(m);
  assert(next>=3.25&&next<=7);
  assert(Math.abs(next-width)<.071);
  width=next;
 }
}
// Fixed-camera captures and custom checkpoints can start on the final bend.
const late=new Course(['Finish photo',259665,paris.finish,1]),sample=path(late);
assert(sample(late.goal).pos.distanceTo(sample(late.goal-500).pos)<1e-6);
