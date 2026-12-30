import assert from 'node:assert/strict';
import * as T from 'three';
import {cadence,cogs,pitch,teeth,tau} from '../race/transmission.js';
import {runs,links,sample,chainBatch} from '../race/links.js';
import {raceWaves,passingWave,tifosi} from '../race/tifosi.js';
import {convoy} from '../race/convoy.js';
import {Race,modes} from '../race/sim.js';
const scene=new T.Scene(),v=new T.Vector3(),w=new T.Vector3(),matrix=new T.Matrix4();
const batch=chainBatch(scene);
batch.reset();
for(const [gear,run] of runs.entries()){
 assert(Math.abs(run.length-links*pitch)<1e-8);
 assert(Math.abs(run.guide.distanceTo(run.tension)-.099)<1e-8);
 for(const seg of run.paths){
  sample(run,seg.end-1e-7,v);sample(run,seg.end+1e-7,w);
  assert(v.distanceTo(w)<3e-7);
 }
 for(let j=0;j<links;j++){
  const d=(j+.37)*pitch;
  const span=sample(run,d,v).distanceTo(sample(run,d+pitch,w));
  assert(span<pitch*1.001&&span>pitch*.98);
 }
 batch.add(matrix,1.3,gear);
}
batch.finish();assert.equal(scene.children[0].count,links*runs.length);
const r={bib:31,x:0,stand:0,fatigue:0,crank:0,hub:0};
for(let i=0;i<120;i++){
 const a=r.crank,b=r.hub;
 cadence(r,true,(i<60?4:14)*.04,.04);
 assert(Math.abs((r.crank-a+tau)%tau*teeth-(r.hub-b)*cogs[r.gear])<1e-9);
 if(i===59)assert.equal(r.gear,0);
}
assert(r.gear>=6);
const saved={...r};cadence(r,false,.8,.04);assert.deepEqual(saved,r);
console.log('Eight constant-length chain runs, pitch, ratio, shifts and freewheel passed.');
const heads=raceWaves([103,102,100,62,60,55,50,37].map(x=>({x})));
assert.deepEqual(heads,[103,62,37]);
const reactions=[106,65,136].map(d=>passingWave({d,delay:0},heads,20));
assert.equal(reactions[0].focus,103);assert.equal(reactions[1].focus,62);
assert(reactions[0].pulse>reactions[1].pulse&&reactions[1].pulse>reactions[2].pulse);
const crowd=tifosi(scene);
function capture(t){
 crowd.reset(t);
 for(const style of ['banner','flare'])crowd.hold({style,k:1,side:1,yaw:1,phase:2},{reach:.9,wave:.4},matrix,new T.Vector3(1,2,3));
 crowd.finish();
 return scene.children.slice(1).map(m=>{
  assert(m.count>0);
  const a=Array.from(m.instanceMatrix.array.slice(0,m.count*16));assert(a.every(Number.isFinite));return a;
 });
}
assert.deepEqual(capture(17),capture(17));assert.notDeepEqual(capture(18),capture(17));
console.log('Leader, separate chase, flags, smoke and paused poses passed.');
for(const mode of [0,5,7,9,11]){
 const race=new Race(modes[mode],mode>8?111:21),sc=new T.Scene();
 const at=(s,l=0,h=0)=>({pos:new T.Vector3(-l,h,s),a:0,bank:0});
 const draw=convoy(sc,at,race.course),lead=race.pack[0],tail=race.pack.at(-1);
 race.pack=[lead,race.player,tail];
 lead.x=race.player.x+8;tail.x=race.player.x-8;
 function places(){
  draw(race);sc.updateMatrixWorld(true);
  const [heli,moto,car,next]=sc.children;
  assert(sc.children.every(m=>m.visible));
  assert(moto.position.z-lead.x>=17&&tail.x-car.position.z>11&&car.position.z-next.position.z>8);
  assert(heli.position.y>16);
  const all=[];
  sc.traverse(m=>all.push(...m.matrixWorld.elements));
  assert(all.every(Number.isFinite));return all;
 }
 assert.deepEqual(places(),places());
 const prev=places();race.time+=.06;
 for(const rider of race.pack)rider.x+=.6;
 assert.notDeepEqual(prev,places());
 for(const rider of race.pack)rider.x=race.course.goal-1;
 draw(race);assert(!sc.children[1].visible);
}
console.log('Five convoy routes, rider clearance, movement, frozen poses and finish passed.');
