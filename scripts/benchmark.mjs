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
import {profile} from '../race/performance.js';
const routes=[
 ['Arenberg',0,164654],['Carrefour',5,243100],['Velodrome',1,259480],
 ['Kwaremont',6,252942],['Poggio',9,282309],['Via Roma',9,287914]
];
const preset=process.argv[2]||'deck',tier=profile(preset);
const rows=[];
for(const [name,id,m] of routes){
 const c=new Course(modes[id]),scene=new T.Scene(),start=c.at(m);
 scene.fog=new T.FogExp2(0x99a9b5,.005);
 const world=landscape(scene,c,undefined,preset==='extreme');
 const air=world.climate;
 air.compact.value=+(tier!==profile('desktop'));
 air.mirror=!air.compact.value;
 const samples=[];
 for(let i=0;i<32;i++){
  const s=start+i*.6;
  cam.position.copy(world.at(s-5.2,.1,2.58).pos);cam.lookAt(world.at(s+3.2,.1,.77).pos);
  const from=performance.now();
  air.elapsed.value=i*.05;
  cam.far=world.stream(tier,0,12,.005,{battery:preset==='battery',crowds:'auto',vegetation:'auto'},s,air.elapsed.value);
  cam.updateProjectionMatrix();
  world.update(s,cam,false,!air.compact.value);
  if(i>=2)samples.push(performance.now()-from);
 }
 const {bytes,staged,ahead,hidden}=world.stats;
 assert(bytes>0&&ahead<=tier.ahead);
 samples.sort((a,b)=>a-b);
 rows.push({name,metres:m,sectionsAhead:ahead,streamMiB:+((bytes+staged)/1048576).toFixed(2),occluded:hidden,
  medianMs:+samples[15].toFixed(2),p95Ms:+samples[28].toFixed(2)});
 world.close();
}
console.log(JSON.stringify({preset,scope:'CPU scenery only, 30 samples per site, no GPU or image decoding',rows},null,2));
