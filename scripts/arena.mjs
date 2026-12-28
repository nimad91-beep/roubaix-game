import assert from 'node:assert/strict';
import * as T from 'three';
import {Course,modes} from '../race/sim.js';
import {bell,lap} from '../race/velodrome.js';

// Test the built venue itself, including transitions from streamed chunks
// and direct restores. Only canvas painting and image decoding are stubbed.
globalThis.Image=class {width=1536;height=1024;decode(){}};
const context=new Proxy({
 getImageData(){return {data:new Uint8Array(0)}},
 createRadialGradient(){return {addColorStop(){}}}
},{get:(o,k)=>o[k]??(()=>{})});
globalThis.document={createElement:()=>({getContext:()=>context})};
const {landscape}=await import('../race/world.js');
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
 // At field and handlebar heights no signs, solid walls or gate posts
 // may intersect the riding corridor on either pass through the opening.
 const obstacles=[];
 for(const o of stadium.children){
  if(!o.isInstancedMesh||!['BoxGeometry','PlaneGeometry'].includes(o.geometry.type))continue;
  const m=new T.Matrix4(),p=new T.Vector3(),eye=at(ring).pos;
  for(let i=0;i<o.count;i++){
   o.getMatrixAt(i,m);
   p.setFromMatrixPosition(m);
   if(p.distanceTo(eye)>85)continue;
   const scale=new T.Vector3().setFromMatrixScale(m);
   if(scale.x>100||p.y+scale.y/2<eye.y+.31||p.y-scale.y/2>eye.y+2.2)continue;
   obstacles.push({inv:m.clone().invert(),type:o.geometry.type,p:p.clone()});
  }
 }
 let checked=0;
 const point=new T.Vector3();
 for(const [a,b] of [[-98,4],[lap-40,lap+4]])for(let d=a;d<=b;d+=.25){
  const half=c.event.width(c.metres(ring+d))/2;
  for(const lane of [0,half-.1,.5*half,-half+.1,-.5*half])for(const h of [.48,1.2,1.74]){
   const rider=at(ring+d,lane,h).pos;
   for(const {inv,type,p} of obstacles){
    if(p.distanceToSquared(rider)>225)continue;
    point.copy(rider).applyMatrix4(inv);
    assert(Math.abs(point.x)>.5||Math.abs(point.y)>.5||Math.abs(point.z)>(type==='PlaneGeometry'?.035:.5),
      'Course '+index+' obstacle '+type+' at '+d+' m, '+lane+' lane, '+h+' m high');
   }
   checked++;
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
 console.log(c.title,{trackSegments:points.count/4,obstacles:obstacles.length,clearanceChecks:checked});
}
