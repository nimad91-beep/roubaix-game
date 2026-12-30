import assert from 'node:assert/strict';
import * as T from 'three';
import {solar} from '../race/day.js';
import {climate,conditions,atmosphere} from '../race/weather.js';
globalThis.Image=class {decode(){}};
const {palazzo,balcony}=await import('../race/palazzo.js');
import {seaTile} from '../race/breakers.js';
import {shadowVolume} from '../race/shadows.js';
import {asphalt} from '../race/pavement.js';
const scene=new T.Scene(),u=climate(),light=new T.DirectionalLight(),hemi=new T.HemisphereLight();
scene.fog=new T.FogExp2();
shadowVolume(light);
const change=atmosphere(scene,{climate:u,cards:[]},hemi,light);
const race={course:{event:{italy:true}},player:{m:284190},extreme:true};
const focus=new T.Vector3(430,30,1790);
for(const weather of ['day','dusk']){
 let prev=null;
 for(let time=0;time<=4200;time++){
  change({...race,weather,time},focus);
  const a=u.sunRay.value,c=conditions(weather,time);
  assert(Math.abs(a.length()-1)<1e-8&&a.y>.11&&u.extreme.value===1);
  assert.equal(c.wet+c.rain,0);
  assert(c.cloud>=0&&c.cloud<1&&Number.isFinite(light.intensity));
  if(prev)assert(a.distanceTo(prev)<.002);
  prev=a.clone();
 }
}
assert(solar('day',0).lift<solar('day',1650).lift);
assert(solar('day',3300).lift<solar('day',1650).lift);
assert.deepEqual(solar('dusk',1500),solar('dusk',6000));
function validate(g){
 for(const a of Object.values(g.attributes)){
  assert.equal(a.count,g.attributes.position.count);
  assert(a.array.every(Number.isFinite));
 }
 assert(g.index.array.every(i=>i<g.attributes.position.count));
}
for(let i=0;i<4;i++){
 const house=palazzo(i);validate(house);
 assert(house.attributes.pane.array.includes(1));
 if(i<3)validate(balcony(i));
}
const test=(x,z)=>2*Math.sin(x*.19)+3*Math.cos(z*.173);
function grid(s){
 const bottom=Array.from({length:289},(_,i)=>test(s+i%17*4,4*Math.floor(i/17)));
 const g=seaTile(s,0,bottom,16,null).geometry;
 validate(g);
 return g.attributes;
}
const a=grid(0),b=grid(64);
for(let z=0;z<=64;z++){
 const i=z*65;
 assert.equal(a.bed.getX(i+64),b.bed.getX(i));
 for(const k of ['getX','getY','getZ'])assert.equal(a.position[k](i+64),b.position[k](i));
}
const shader={...T.ShaderLib.standard,uniforms:{}};
asphalt({tarmac:new T.Texture(),tarN:new T.Texture()},u).onBeforeCompile(shader);
assert(shader.fragmentShader.includes('heightFilm'));
assert.equal(shader.uniforms.extreme,u.extreme);
for(const k of [.096*5,31,.06*5,.31*5])assert(Math.abs(200*k-Math.round(200*k))<1e-6);
console.log('8,402 solar samples, sea tile edges, facade geometry and wet asphalt checks passed.');
