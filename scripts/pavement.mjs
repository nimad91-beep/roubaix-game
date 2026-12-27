import assert from 'node:assert/strict';
import {ShaderLib,Texture} from 'three';
import {asphalt,stoneMaterials} from '../race/pavement.js';
import {climate} from '../race/weather.js';

// world loads its bundled art at import time. No canvas is needed for heights.
globalThis.Image=class { async decode(){} };
const {pavingHeight}=await import('../race/world.js');
delete globalThis.Image;
for(const half of [1.63,2.25]){
 let left=0,right=0,both=0;
 for(let row=0;row<3520;row++){
  const d=8200+row/22;
  const bed=k=>pavingHeight(d,k*.59*half,half)<-.04;
  left+=bed(-1);right+=bed(1);both+=bed(-1)&&bed(1);
  assert.equal(Math.abs(pavingHeight(d,0,half)),0);
  for(let i=-36;i<=36;i++){
   const l=half*i/36,h=pavingHeight(d,l,half);
   assert(h>=-.068&&h<=0);
   assert(Math.abs(h-pavingHeight(d+1/22,l,half))<.006);
  }
 }
 // The beds should contain separate puddles and dry breaks in full rain.
 assert(left>both+200&&right>both+200&&left+right<3520);
}
const images=new Proxy({},{get:(target,key)=>target[key]??=new Texture()});
const air=climate(),stones=stoneMaterials(images,air);
const materials=[asphalt(images,air),...Object.values(stones)];
assert.equal(new Set(materials.map(m=>m.customProgramCacheKey())).size,5);
for(const material of materials){
 const shader={...ShaderLib.standard,uniforms:{}};
 material.onBeforeCompile(shader);
 assert.equal(shader.uniforms.wetness,air.wetness);
 assert.equal(shader.uniforms.elapsed,air.elapsed);
 assert.doesNotMatch(shader.fragmentShader,/undefined|NaN/);
 if(material.displacementMap){
  assert.equal(shader.uniforms.seams.value,material.displacementMap);
  assert.match(shader.vertexShader,/waterline=/);
  assert.match(shader.fragmentShader,/float flood=standing/);
 }else{
  assert.match(shader.fragmentShader,/float paint=/);
  assert.doesNotMatch(shader.fragmentShader,/standing|roadST/);
 }
}
console.log('Paving heights, independent drainage, shared wetness and five pavement shader variants passed.');

// Duplicate vertices at the join used to keep two different normals.
const {smoothRows,textureOrigin}=await import('../race/ribbons.js');
const {BufferGeometry,Float32BufferAttribute}=await import('three');
function edge(z){
 const g=new BufferGeometry();
 g.setAttribute('position',new Float32BufferAttribute([1,0,20],3));
 g.setAttribute('normal',new Float32BufferAttribute([0,.8,z],3));
 return g;
}
const a=edge(.6),b=edge(-.6);
const ends=smoothRows(a,[[0,1,true]],[]);
smoothRows(b,[[0,1,true]],[ends]);
for(const g of [a,b])assert.deepEqual([...g.attributes.normal.array],[0,1,0]);
for(const repeat of [1.49,1.8,2,7,9]){
 for(let d=-160;d<271000;d+=2){
  const u=Math.fround(d/repeat-textureOrigin(d-2,repeat));
  const v=Math.fround(d/repeat-textureOrigin(d,repeat));
  assert(Math.abs(u-v-200*Math.round((u-v)/200))<.00002);
  assert(u<202&&v>=0);
 }
}
console.log('Surface normals and wrapped coordinates passed through kilometre 271.');
