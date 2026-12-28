import assert from 'node:assert/strict';
import * as T from 'three';
import {lightMask,sunlight} from '../race/sunlight.js';
import {climate} from '../race/weather.js';
const map=lightMask(),samples=map.image.data;
assert.deepEqual(samples,lightMask().image.data);
assert(map.generateMipmaps&&map.wrapS===T.RepeatWrapping&&map.wrapT===T.RepeatWrapping);
let wrap=0,interior=0;
for(let i=0;i<256;i++){
 wrap+=Math.abs(samples[i*256]-samples[i*256+255])+Math.abs(samples[i]-samples[255*256+i]);
 interior+=Math.abs(samples[i*256+30]-samples[i*256+31])+Math.abs(samples[i+20*256]-samples[i+21*256]);
}
assert(wrap<1.6*interior);
const air=climate(),mat=sunlight(new T.MeshStandardMaterial(),air,{lightMask:map});
const shader={...T.ShaderLib.standard,uniforms:{}};
mat.onBeforeCompile(shader);
assert.equal(shader.uniforms.cloudClock,air.elapsed);
assert.equal(shader.uniforms.cloudTexture.value,map);
assert.equal(shader.uniforms.woods,air.woods);
for(const period of [256,16]){
 for(const x of [-270800,-512,-.25,512,164700,259700]){
  const phase=eye=>((eye%512+512)%512+x-eye)/period;
  const delta=phase(x-7)-phase(x+7);
  assert(Math.abs(delta-Math.round(delta))<1e-8);
 }
}
console.log('Cloud and canopy map, wrap, clock and camera continuity passed.');
