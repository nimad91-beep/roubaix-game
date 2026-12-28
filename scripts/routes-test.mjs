import assert from 'node:assert/strict';
import {Course,modes,Race} from '../race/sim.js';
import {paris,ronde} from '../race/events.js';
globalThis.Image=class {decode(){}};
const {path}=await import('../race/world.js');
for(const mode of modes){
 const c=new Course(mode),at=path(c);
 let yaw=0,gradeError=0;
 const gate=c.at(c.event.track);
 // Use the simulator's one-metre sampling grid (fractional where earlier
 // sectors were compressed). Only the two mapped gates use a tighter radius.
 const off=isFinite(gate)?gate-Math.floor(gate):0;
 for(let s=Math.ceil(c.at(c.start)-off)+off;s<c.goal-1e-8;s++){
  const p=at(s),q=at(s+1);
  const turn=Math.abs(p.a-q.a);
  if(s<gate-67||s>=gate)assert(turn<=.048001);
  else assert(turn<.079&&q.a<=p.a+1e-9);
  yaw=Math.max(yaw,turn);
  assert(Math.abs(Math.hypot(p.pos.x-q.pos.x,p.pos.z-q.pos.z)-1)<1e-6);
  if(c.scale===1&&c.metres(s)<c.event.track-60){
   gradeError=Math.max(gradeError,Math.abs(q.pos.y-p.pos.y-c.event.slope(c.metres(s))));
  }
 }

 assert(gradeError<1e-6);
 if(c.scale>2){
  // Nearby returning roads need space for verges and spectators. Exclude the oval.
  const points=[];
  for(let d=Math.ceil(c.at(c.start));d<Math.min(c.goal,gate-350);d++)points.push(at(d).pos);
  for(let a=0;a<points.length;a++)for(let b=a+70;b<Math.min(points.length,a+440);b++){
   const p=points[a],q=points[b];
   assert((p.x-q.x)**2+(p.z-q.z)**2>25**2,c.title+' road folds back at '+a+' / '+b);
  }
 }
 if(c.end===paris.finish){
  assert(Math.abs(c.at(paris.track-300)+1100-c.goal)<1e-7);
  for(const [a,b,degrees] of [[-67,-42,94],[-42,-23,0],[-23,0,84]]){
   const angle=(at(gate+a).a-at(gate+b).a)*180/Math.PI;
   assert(Math.abs(angle-degrees)<1e-5);
  }
  for(let d=0;d<=300;d++){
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

// The menu sprint must include the avenue, both right turns, a crossing
// at the bell and a full lap. Check the live speed through each apex.
const race=new Race(modes[1],21,true);
assert.equal(race.player.m,paris.track-200);
let first=false,second=false,sawBell=false,passedGateAgain=false;
while(!race.player.done&&race.time<130){
 race.tick(.04,{steer:0,pedal:true,sprint:race.time<12||race.player.m>259535});
 const p=race.player;
 if(Math.abs(p.m-paris.track+53)<1){first=true;assert(p.v<=8)}
 if(Math.abs(p.m-paris.track+13)<1){second=true;assert(p.v<=8)}
 if(p.m>=paris.finish-500&&p.m<paris.finish-499){sawBell=true;assert(!p.done)}
 if(p.m>=paris.track+500)passedGateAgain=true;
}
assert(first&&second&&sawBell&&passedGateAgain&&race.player.done);
console.log('Approach turns, apex speeds, gate return and final lap verified.');

// Check every metre around the express save migration, on both sides of
// the gate, and make sure newly saved positions never migrate a second time.
for(const mode of modes){
 const c=new Course(mode),gate=c.at(paris.track);
 for(let d=-340;d<801;d+=.25){
  const x=c.at(paris.track+d);
  const old=c.event!==paris||d<=-300?x:gate-300+(300+Math.min(0,d))/c.scale+Math.max(0,d);
  assert(Math.abs(c.checkpoint(old,false)-x)<1e-8);
  assert.equal(c.checkpoint(x,true),x);
 }
}
console.log('Roubaix 11 checkpoint continuity verified across all modes.');
