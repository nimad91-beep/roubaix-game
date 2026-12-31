// CPU-only stream regression. Pass a v12 checkout for the reference timing.
// This checks the actual generators and geometry, with image decoding and
// GPU uploads stubbed. Timings are descriptive, never pass/fail thresholds.
import assert from 'node:assert/strict';
import * as T from 'three';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
globalThis.Image=class {width=1536;height=1024;decode(){}};
const context=new Proxy({
 measureText(){return {width:500}},
 createLinearGradient(){return {addColorStop(){}}},
 getImageData(){return {data:new Uint8Array(0)}},
 createRadialGradient(){return {addColorStop(){}}}
},{get:(o,k)=>o[k]??(()=>{})});
globalThis.document={createElement:()=>({getContext:()=>context})};
const reference=process.argv[2];
const path=file=>reference?pathToFileURL(resolve(reference,'race',file)):new URL('../race/'+file,import.meta.url);
const {Course,modes}=await import(path('sim.js'));
const {landscape}=await import(path('world.js'));
await (await import(path('art.js'))).loadTextures?.();
const c=new Course(modes[0]),scene=new T.Scene(),camera=new T.PerspectiveCamera(47,1.6,.09,500);
scene.fog=new T.FogExp2(0x99a9b5,.0131);
const programs=[],textures=new Set();
const world=landscape(scene,c,{
 initTexture(t){textures.add(t)},
 compile(o,cam,active){
  assert.equal(o.parent.parent,null);
  assert.equal(cam,camera);assert.equal(active,scene);
  programs.push(o.material);
 }
});
const {at,climate}=world;
climate.compact.value=climate.wetness.value=1;
function frame(s,back=5.2,height=2.58){
 camera.position.copy(at(s-back,.1,height).pos);camera.lookAt(at(s+3.2,.1,.77).pos);
 const time=performance.now();
 world.update(s,camera,back>15,false);
 return performance.now()-time;
}
frame(164040);
for(let i=1;i<100;i++)frame(164040+.4*i);
if(!reference){
 assert(textures.has(world.images.setts),'Prepare the approaching forest cobbles before activation');
 assert(programs.some(m=>m.map===world.images.setts));
}
frame(164080);
const road=()=>scene.children.flatMap(g=>g.children).filter(m=>m.material?.map===world.images.setts);
if(!reference)assert.equal(road().length,1);
frame(164650);
const frames=[],boundary=[];
for(let i=1;i<=600;i++){
 const s=164650+i*.6;climate.elapsed.value=i*.05;
 const ms=frame(s);
 if(Math.floor(s/40)!==Math.floor((s-.6)/40))boundary.push(ms);
 else frames.push(ms);
 assert(road().some(m=>m.visible&&m.geometry.drawRange.count>0));
}
for(const [back,h] of [[27,17],[-.52,1.39],[7,4.6],[5.2,2.58]]){
 for(const s of [164690,166299,164800,164400,164441]){
  frame(s,back,h);
  for(const g of road().map(m=>m.geometry)){
   const count=Math.min(g.index.count,g.drawRange.count);
   assert(count%3===0);
   for(let j=0;j<count;j+=127)assert(g.index.array[j]<g.attributes.position.count);
  }
  assert(road().some(m=>m.visible&&m.geometry.drawRange.count>0));
 }
}
const percentile=(a,p)=>+a.sort((x,y)=>x-y)[Math.floor(p*(a.length-1))].toFixed(2);
console.log({prepared:programs.length,frames:600,boundaries:boundary.length,
 regularMedianMs:percentile(frames,.5),regularP95Ms:percentile(frames,.95),
 boundaryMedianMs:percentile(boundary,.5),boundaryMaxMs:percentile(boundary,1)});
