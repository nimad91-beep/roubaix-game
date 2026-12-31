// Treat crown cards as solid when testing camera sightlines. A clear
// result also covers every transparent cutout, independent of atlas mip.
import assert from 'node:assert/strict';
import * as T from 'three';
import {Course,modes} from '../race/sim.js';
import {pelotonAngle,pelotonRadius} from '../race/road-space.js';
globalThis.Image=class {width=1536;height=1024;decode(){}};
const context=new Proxy({
 measureText(){return {width:500}},
 createLinearGradient(){return {addColorStop(){}}},
 getImageData(){return {data:new Uint8Array(0)}},
 createRadialGradient(){return {addColorStop(){}}}
},{get:(o,k)=>o[k]??(()=>{})});
globalThis.document={createElement:()=>({getContext:()=>context})};
const {landscape}=await import('../race/world.js');
await (await import('../race/art.js')).loadTextures();
const cam=new T.PerspectiveCamera(54,1.6,.09,500),ray=new T.Raycaster(),direction=new T.Vector3();
const hits={};
let checks=0;
const back=pelotonRadius*Math.cos(pelotonAngle),side=pelotonRadius*Math.sin(pelotonAngle);
// Include both ends of the forest and the folded fields on compressed
// courses. The old centre-to-rider ray missed trees on the other lanes.
for(const [id,locations] of [
 [0,Array.from({length:23},(_,i)=>164160+120*i)],
 [1,[258710,258830,259100]],
 [3,[212050,214000]],
 [4,[110670,144658,165273]],
 [8,[81472,155826,247708]]
]){
 const c=new Course(modes[id]),scene=new T.Scene(),world=landscape(scene,c),{at}=world;
 for(const location of locations){
  const step=Math.floor(c.at(location))-30;
  cam.position.copy(at(step-7,0,4.6).pos);
  cam.lookAt(at(step).pos);
  world.update(step,cam,true);scene.updateMatrixWorld();
  const trees=scene.children.flatMap(g=>g.children).filter(o=>o.userData.plants||o.material?.map===world.images.grove);
  for(let s=step;s<step+120;s+=.5){
   const half=c.event.width(c.metres(s))*.5-.32;
   for(const lane of [-half,0,half]){
    for(const [offset,lateral,height] of [[7,lane*.92,world.highEye(s-7)],[5.2,lane*.92,2.58],[back,side,17]]){
     const origin=at(s-offset,lateral,height).pos;
     direction.subVectors(at(s,lane,1.47).pos,origin);
     ray.far=direction.length();ray.set(origin,direction.normalize());
     for(const hit of ray.intersectObjects(trees,false)){
      const key=hit.object.name||'Grove';
      const entry=hits[key]??={count:0,route:c.title,first:c.metres(s),lane,height};
      entry.count++;
     }
     checks++;
    }
   }
  }
 }
}
console.log({checks,hits});
assert.deepEqual(hits,{});
