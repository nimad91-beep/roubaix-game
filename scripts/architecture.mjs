import assert from 'node:assert/strict';
import * as T from 'three';
import {Course,modes} from '../race/sim.js';

// Only canvas painting and image decoding are stubbed.
globalThis.Image=class {width=1536;height=1024;decode(){}};
const context=new Proxy({
 createLinearGradient(){return {addColorStop(){}}},
 measureText(){return {width:500}},
 getImageData(){return {data:new Uint8Array(0)}},
 createRadialGradient(){return {addColorStop(){}}}
},{get:(o,k)=>o[k]??(()=>{})});
globalThis.document={createElement:()=>({getContext:()=>context})};
const {landscape}=await import('../race/world.js');
await (await import('../race/art.js')).loadTextures();
const cam=new T.PerspectiveCamera(54,1.6,.09,500);
// Use the streamed instances to test both street sides and both detail levels.
// A reversed yaw would bury the projecting balcony in the building.
for(const extreme of [false,true]){
 const c=new Course(modes[9]),scene=new T.Scene(),world=landscape(scene,c,undefined,extreme);
 const s=c.at(287480);
 cam.position.copy(world.at(s-6,0,2.4).pos);cam.lookAt(world.at(s+8).pos);
 world.update(s,cam,false,true);
 const doors=new Set(),balconies=new Set(),matrix=new T.Matrix4();
 const samples=Array.from({length:391},(_,i)=>world.at(s+i-151).pos);
 let distant=0;
 scene.traverse(o=>{
  if(!o.isInstancedMesh||!o.geometry.userData.architecture)return;
  if(!o.visible){distant++;return}
  assert(o.castShadow);
  const door=o.material.map===world.images.doorway;
  const g=o.geometry;
  g.computeBoundingBox();
  assert(g.boundingBox.min.x<=0&&g.boundingBox.max.x>(door?.6:1));
  assert(g.index.array.every(i=>i<g.attributes.position.count));
  for(let i=0;i<o.count;i++){
   o.getMatrixAt(i,matrix);
   const p=new T.Vector3().setFromMatrixPosition(matrix);
   const road=samples.reduce((a,b)=>a.distanceToSquared(p)<b.distanceToSquared(p)?a:b);
   const toward=road.clone().sub(p);toward.y=0;
   const outward=new T.Vector3(1,0,0).transformDirection(matrix);
   const clearance=toward.dot(outward)-g.boundingBox.max.x;
   assert(clearance>c.event.width(287480)/2,'Door or balcony faces away from the street or enters the road');
   (door?doors:balconies).add(Math.sign(outward.x));
  }
 });
 assert.equal(doors.size,2);
 assert.equal(balconies.size,2);
 assert(distant>0);
}
console.log('Doorways and balconies face the street, clear the lane and cull beyond the near blocks.');
