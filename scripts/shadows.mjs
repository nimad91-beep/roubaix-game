import assert from 'node:assert/strict';
import * as T from 'three';
import {cascades,blendStart,blendEnd,shadowLead,shadowVolume,shadowQuality} from '../race/shadows.js';
import {atmosphere,climate} from '../race/weather.js';

const sun=new T.DirectionalLight(),hemi=new T.HemisphereLight();
const renderer={shadowMap:{},capabilities:{maxTextureSize:4096}};
const scene=new T.Scene(),world={climate:climate(),cards:[]};
scene.fog=new T.FogExp2();
scene.add(sun,sun.target,hemi);
const light=atmosphere(scene,world,hemi,sun);
shadowVolume(sun);
assert.match(T.ShaderChunk.shadowmap_pars_fragment,/smoothstep\(\.36,\.49,max\(edge.z/);
const base=new T.Vector3(12630,73,125200),p=new T.Vector3(),v=new T.Vector3();
const {shadow}=sun;
let projections=0,minHold=Infinity,minReach=Infinity,worst=0;
for(const compact of [false,true]){
 shadowQuality(renderer,sun,true,compact);
 assert.equal(shadow.mapSize.x,compact?1536:3072);
 assert.equal(shadow.camera.right/shadow.mapSize.x,shadow.camera.top/shadow.mapSize.y);
 for(const weather of ['morning','sun','gold','rain','dynamic'])for(const time of [0,42,7800]){
  for(let angle=0;angle<6.28;angle+=Math.PI/18)for(const slope of [-.08,0,.08]){
   const forward=new T.Vector3(Math.sin(angle),slope,Math.cos(angle));
   const focus=base.clone().addScaledVector(forward,shadowLead);
   light({weather,time,player:{m:164659,v:12},course:{event:{finish:259700}}},base,focus);
   scene.updateMatrixWorld();shadow.updateMatrices(sun);
   const texel=shadow.camera.right*2/shadow.mapSize.x;
   for(const axis of [0,1]){
    v.setFromMatrixColumn(shadow.camera.matrixWorld,axis);
    const x=sun.target.position.dot(v)/texel;
    assert(Math.abs(x-Math.round(x))<.00001);
   }
   let previous=0;
   for(let s=-6;s<=210;s+=.5){
    p.copy(base).addScaledVector(forward,s).applyMatrix4(shadow.matrix).subScalar(.5);
    const edge=Math.max(Math.abs(p.x),Math.abs(p.y),Math.abs(p.z));
    const fade=T.MathUtils.smoothstep(edge,.36,.49);
    if(fade>0)minHold=Math.min(minHold,s);
    if(fade===1)minReach=Math.min(minReach,s);
    if(s<=91)assert.equal(fade,0);
    if(s>shadowLead)worst=Math.max(worst,Math.abs(fade-previous));
    previous=fade;
    projections++;
   }
  }
 }
}
assert(minHold>=93&&minReach>=112&&worst<.05);
shadowQuality(renderer,sun,false,true);
assert(!sun.castShadow&&!renderer.shadowMap.enabled);
let disposed=0;
shadow.map={dispose:()=>disposed++};
renderer.capabilities.maxTextureSize=2048;
shadowQuality(renderer,sun,true,false);
assert(sun.castShadow&&renderer.shadowMap.enabled);
assert.equal(shadow.mapSize.x,2048);
assert.equal(shadow.mapSize.y,1536);
assert.equal(disposed,1);
assert.equal(shadow.map,null);
console.log({projections,minHold,minReach,worstHalfMetreChange:worst});
for(const [limit,width] of [[8192,6144],[4096,4096],[2048,2048]]){
 renderer.capabilities.maxTextureSize=limit;
 shadowQuality(renderer,sun,true,false,true);
 assert.deepEqual(shadow.mapSize.toArray(),[width,width*.75]);
 assert.equal(shadow.normalBias,width>4096?.014:.025);
}

// Both maps must cover the transition across the road, including low sun.
world.nearSun=cascades(scene,sun,4096);
let maxStep=0;
for(const weather of ['morning','sun','gold'])for(let i=0;i<36;i++){
 const forward=new T.Vector3(Math.sin(i),.08,Math.cos(i));
 light({extreme:true,weather,time:0,player:{m:164659,v:12},course:{event:{finish:259700}}},
  base.clone().addScaledVector(forward,2),base.clone().addScaledVector(forward,42));
 scene.updateMatrixWorld();
 for(const lamp of [sun,world.nearSun])lamp.shadow.updateMatrices(lamp);
 const edge=(point,lamp)=>{
  v.copy(point).applyMatrix4(lamp.shadow.matrix).subScalar(.5);
  return Math.max(Math.abs(v.x),Math.abs(v.y),Math.abs(v.z));
 };
 let last=0;
 for(let j=0;j<=120;j++){
  p.copy(base).addScaledVector(forward,2+j*.25);
  const blend=T.MathUtils.smoothstep(edge(p,world.nearSun),blendStart,blendEnd);
  assert(edge(p,sun)<.36);
  if(j===0)assert.equal(blend,0);
  maxStep=Math.max(maxStep,Math.abs(blend-last));
  last=blend;
 }
}
assert(maxStep<.065);
console.log({maxStepPerQuarterMetre:maxStep});
