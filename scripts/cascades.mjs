import * as T from 'three';
import assert from 'node:assert/strict';
import {cascades,blendStart,blendEnd} from '../race/shadows.js';
import {climate,atmosphere} from '../race/weather.js';
const origin=new T.Vector3(129352,18,-230156);
const pos=new T.Vector3(),u=new T.Vector3();
let samples=0,overlap=0,maxStep=0;
for(const maxTextureSize of [2048,4096,8192]){
 const scene=new T.Scene(),sun=new T.DirectionalLight(),hemi=new T.HemisphereLight();
 scene.fog=new T.FogExp2();sun.castShadow=true;
 scene.add(sun,sun.target,hemi);
 const close=cascades(scene,sun,maxTextureSize);
 const world={climate:climate(),nearSun:close,cards:[]};
 const light=atmosphere(scene,world,hemi,sun);
 const broad=sun.shadow,near=close.shadow;
 assert.equal(near.mapSize.x,Math.min(maxTextureSize,4096));
 assert.equal(broad.mapSize.x,Math.min(maxTextureSize,5120));
 assert.equal(close.intensity,0);
 const edge=(shadow,d,forward)=>{
  pos.copy(origin).addScaledVector(forward,d).applyMatrix4(shadow.matrix).subScalar(.5);
  return Math.max(Math.abs(pos.x),Math.abs(pos.y),Math.abs(pos.z));
 };
 for(const weather of ['day','rain','morning','sun','gold','dusk'])for(const time of [0,117,1500,3270]){
  for(let j=0;j<32;j++)for(const slope of [-.09,.09]){
   const a=Math.PI*j/16,forward=new T.Vector3(Math.sin(a),slope,Math.cos(a));
   const focus=d=>origin.clone().addScaledVector(forward,d);
   light({time,weather,extreme:true,course:{event:{finish:259700}},player:{m:164660}},focus(2),focus(42));
   scene.updateMatrixWorld();
   for(const l of [sun,close]){
    const s=l.shadow;
    s.updateMatrices(l);
    const step=s.camera.right*2/s.mapSize.x;
    for(const axis of [0,1]){
     u.setFromMatrixColumn(s.camera.matrixWorld,axis);
     const x=l.target.position.dot(u)/step;
     assert(Math.abs(x-Math.round(x))<1e-5);
    }
   }
   assert(edge(near,0,forward)<blendStart);
   let prev=0;
   for(let i=0;i<=320;i++){
    const d=.5*i-27; // preserve the sweep relative to the broad map centre
    const nearEdge=edge(near,d,forward),broadEdge=edge(broad,d,forward);
    const farWeight=T.MathUtils.smoothstep(nearEdge,blendStart,blendEnd);
    if(farWeight>0&&farWeight<1){
     assert(broadEdge<.36);
     overlap++;
    }
    assert(broadEdge<.49);
    if(Math.abs(d-42)<79)assert(broadEdge<.36);
    if(i)maxStep=Math.max(maxStep,Math.abs(farWeight-prev));
    prev=farWeight;samples++;
   }
  }
 }
}
assert(overlap>0&&maxStep<.13);
console.log({samples,overlap,maxStep});
