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
// Probe lane and camera heights against actual streamed buildings and signs.
for(const [index,places] of [[0,[164357,164690]],[2,[244564,258490]],[5,[258493]],[6,[252956,257470]],[7,[225940]],[8,[135556,215356,252956]],[11,[238500,264016,263170,282400,283452,287914]]]){
 const c=new Course(modes[index]),scene=new T.Scene(),world=landscape(scene,c),{at}=world;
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
    const rec={inv:m.clone().invert(),type:geometry.type+" "+o.material.color?.getHexString(),lo:bounds.min.y,hi:bounds.max.y};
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

 for(const m of places){
  const ring=c.at(m),offset=-36,b=41;
  cam.position.copy(at(ring-15,0,2.4).pos);cam.lookAt(at(ring).pos);
  world.update(ring-12,cam,false,true);
  const groups=scene.children.filter(g=>g.userData.fans).map(indexGroup);
  for(let d=offset;d<Math.min(offset+80,b);d+=.25){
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
      assert(Math.abs(point.x)>.5||Math.abs(point.y)>.5||Math.abs(point.z)>(type.startsWith('PlaneGeometry')?.035:.5),
       'Course '+index+' obstacle '+type+' at '+d+' m, '+lane+' lane, '+h+' m high');
     }
     checked++;
    }
   }
  }
  console.log(index,m,checked);
 }
}
