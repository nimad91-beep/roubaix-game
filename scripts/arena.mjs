import assert from 'node:assert/strict';
import * as T from 'three';
import {Course,modes} from '../race/sim.js';
import {bell,lap} from '../race/velodrome.js';

// Test the built venue itself, including transitions from streamed chunks
// and direct restores. Only canvas painting and image decoding are stubbed.
globalThis.Image=class {width=1536;height=1024;decode(){}};
const context=new Proxy({
 measureText(){return {width:500}},
 getImageData(){return {data:new Uint8Array(0)}},
 createRadialGradient(){return {addColorStop(){}}}
},{get:(o,k)=>o[k]??(()=>{})});
globalThis.document={createElement:()=>({getContext:()=>context})};
const {landscape}=await import('../race/world.js');
await (await import('../race/art.js')).loadTextures();
const cam=new T.PerspectiveCamera(54,1.6,.09,500);
for(const index of [1,2,4,5]){
 const c=new Course(modes[index]),ring=c.at(c.event.track);
 const scene=new T.Scene(),world=landscape(scene,c),{at}=world;
 function update(x){
  const s=ring+x;
  cam.position.copy(at(s-5,0,2.4).pos);cam.lookAt(at(s+6).pos);
  world.update(s,cam);
  const venues=scene.children.filter(g=>g.userData.lap);
  assert.equal(venues.length,1);
  return venues[0];
 }
 const stadium=update(index===4?lap-14:-125);
 const body=stadium.children.find(o=>o.material.map===world.images.concrete);
 assert.equal(body.geometry.index.count,6*lap);
 assert(body.receiveShadow&&!body.layers.isEnabled(1));
 const points=body.geometry.getAttribute('position');
 for(let d=0;d<lap;d++){
  for(const [j,l] of [[0,-3.5],[1,3.5]]){
   const a=new T.Vector3().fromBufferAttribute(points,d*4+j);
   const b=new T.Vector3().fromBufferAttribute(points,((d+lap-1)%lap)*4+j+2);
   assert(a.distanceTo(b)<.001);
   assert(a.distanceTo(at(ring+d,l).pos)<.01);
  }
 }
 const passage=at(ring+bell).pos;
 assert(passage.distanceTo(at(c.goal).pos)<1e-5);
 // Test the whole approach as it streams, including both gantries. The v12 terrace
 // sat 101 m outside the oval and blocked the road 143–164 m before it.
 // Bucket the actual instance volumes by position before testing rider,
 // handlebar, first-person and chase camera heights against them.
 let checked=0;
 const point=new T.Vector3(),cache=new WeakMap();
 function indexGroup(group){
  if(cache.has(group))return cache.get(group);
  const bins=new Map();
  for(const o of group.children){
   if(!o.isInstancedMesh||!['BoxGeometry','PlaneGeometry'].includes(o.geometry.type))continue;
   const m=new T.Matrix4(),bounds=new T.Box3(),geometry=o.geometry;
   if(!geometry.boundingBox)geometry.computeBoundingBox();
   for(let i=0;i<o.count;i++){
    o.getMatrixAt(i,m);
    bounds.copy(geometry.boundingBox).applyMatrix4(m).expandByScalar(.04);
    const rec={inv:m.clone().invert(),type:geometry.type,lo:bounds.min.y,hi:bounds.max.y};
    for(let x=Math.floor(bounds.min.x/12);x<=Math.floor(bounds.max.x/12);x++)
     for(let z=Math.floor(bounds.min.z/12);z<=Math.floor(bounds.max.z/12);z++){
      const key=x+','+z;
      if(!bins.has(key))bins.set(key,[]);
      bins.get(key).push(rec);
     }
   }
  }
  cache.set(group,bins);
  return bins;
 }
 for(const [a,b] of [[-550,10],[bell-15,bell+14],[lap-40,lap+4],[lap+bell-12,lap+bell]])for(let offset=a;offset<b;offset+=20){
  update(offset);
  const groups=scene.children.filter(g=>g.userData.fans).map(indexGroup);
  for(let d=offset;d<Math.min(offset+20,b);d+=.25){
   const eye=world.highEye(ring+d);
   assert(Math.abs(eye-world.highEye(ring+d+.25))<.037,'No sudden camera drops');
   const half=c.event.width(c.metres(ring+d))/2;
   for(const lane of [0,half-.1,.5*half,-half+.1,-.5*half]){
    const rider=at(ring+d,lane).pos,ground=rider.y;
    const key=Math.floor(rider.x/12)+','+Math.floor(rider.z/12);
    for(const h of [.48,1.2,1.39,1.74,2.58,eye]){
     rider.y=ground+h;
     for(const g of groups)for(const {inv,type,lo,hi} of g.get(key)||[]){
      if(rider.y<lo||rider.y>hi)continue;
      point.copy(rider).applyMatrix4(inv);
      assert(Math.abs(point.x)>.5||Math.abs(point.y)>.5||Math.abs(point.z)>(type==='PlaneGeometry'?.035:.5),
       'Course '+index+' obstacle '+type+' at '+d+' m, '+lane+' lane, '+h+' m high');
     }
     checked++;
    }
   }
  }
 }
 for(const d of [-110,-30,0,82,292,331,483,525,789]){
  assert.equal(stadium,update(d));
  if(d>260){
   const gate=scene.children.filter(g=>g.userData.fans&&!g.userData.lap);
   assert(gate.length>1&&gate.length<5,'Retain only the access lane');
   assert(gate.some(g=>g.children.some(o=>o.material.map===world.images.tarmac)));
  }
 }
 console.log(c.title,{trackSegments:points.count/4,clearanceChecks:checked});
}
