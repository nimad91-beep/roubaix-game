// Treat crown cards as solid when testing the camera sightline. A clear
// result also covers every transparent cutout, independent of atlas mip.
import assert from 'node:assert/strict';
import * as T from 'three';
import {Course,modes} from '../race/sim.js';
globalThis.Image=class {width=1536;height=1024;decode(){}};
const context=new Proxy({
 getImageData(){return {data:new Uint8Array(0)}},
 createRadialGradient(){return {addColorStop(){}}}
},{get:(o,k)=>o[k]??(()=>{})});
globalThis.document={createElement:()=>({getContext:()=>context})};
const {landscape}=await import('../race/world.js');
const cam=new T.PerspectiveCamera(54,1.6,.09,500),ray=new T.Raycaster(),direction=new T.Vector3();
const c=new Course(modes[0]),scene=new T.Scene(),world=landscape(scene,c),{at}=world;
const hits={};
let checks=0;
for(const step of [164230,164350,164470,164590,164710,164830]){
 cam.position.copy(at(step-7,0,4.6).pos);
 cam.lookAt(at(step).pos);
 world.update(step,cam);scene.updateMatrixWorld();
 const trees=scene.children.flatMap(g=>g.children).filter(o=>o.name==='Canopy'||o.material?.map===world.images.grove);
 for(let s=step;s<step+120;s+=.5){
  const half=Math.min(1.7,c.event.width(s)*.5-.32);
  for(const [back,height] of [[7,world.highEye(s-7)],[5.2,2.58]])for(const lane of [-half,0,half]){
   const origin=at(s-back,.92*lane,height).pos;
   direction.subVectors(at(s,lane,1.47).pos,origin);
   ray.far=direction.length();ray.set(origin,direction.normalize());
   for(const hit of ray.intersectObjects(trees,false)){
    const key=hit.object.name||'Grove';
    const entry=hits[key]??={count:0,first:s,lane,height};
    entry.count++;
   }
   checks++;
  }
 }
}
console.log({checks,hits});
assert.deepEqual(hits,{});
