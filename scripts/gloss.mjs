import assert from 'node:assert/strict';
import * as T from 'three';
import {roadMirror,needsMirror} from '../race/reflections.js';
import {climate,conditions,surface} from '../race/weather.js';
import {asphalt,stoneMaterials} from '../race/pavement.js';

const uniforms=climate();
let saved=new T.WebGLRenderTarget(17,19),target=saved,alpha=.72,clear=new T.Color('#002244');
let reflected=null,throwNow=false,calls=0;
const renderer={
 getRenderTarget:()=>target,
 setRenderTarget:t=>target=t,
 getClearColor:out=>out.copy(clear),
 getClearAlpha:()=>alpha,
 setClearColor:(c,a)=>{alpha=a;clear.set(c)},
 shadowMap:{autoUpdate:true},
 render(scene,camera){
  assert.equal(this.shadowMap.autoUpdate,false);
  assert.equal(alpha,0);
  assert.equal(camera.layers.mask,2);
  assert.equal(target.texture,uniforms.reflectionMap.value);
  assert(target.texture.generateMipmaps);
  calls++;
  if(throwNow)throw Error('recovery');
  reflected=camera;
 }
};
const render=roadMirror(renderer);
const images=new Proxy({},{get:(o,k)=>o[k]??=new T.Texture()});
const track=new T.MeshStandardMaterial({map:images.concrete});
surface(track,images,uniforms,false,'concrete');
const all=[asphalt(images,uniforms),asphalt(images,uniforms,false),track,...Object.values(stoneMaterials(images,uniforms))];
assert.equal(new Set(all.map(m=>m.customProgramCacheKey())).size,7);
for(const m of all){
 const shader={...T.ShaderLib.standard,uniforms:{}};
 m.onBeforeCompile(shader);
 for(const k of ['reflectionMap','reflectionVP','roadUp','elapsed','wetness','amber'])assert.equal(shader.uniforms[k],uniforms[k]);
 assert.match(shader.vertexShader,/filmClip=reflectionVP/);
 assert.match(shader.fragmentShader,/textureLod\(reflectionMap/);
 assert.doesNotMatch(shader.fragmentShader,/undefined|NaN/);
}
assert.equal(conditions('morning',14).wet,0);
assert(conditions('gold',14).wet>.7);
assert.equal(conditions('gold',14).rain,0);
// Flat asphalt, cobble grade, steep climb, banked track. Check the actual
// projection and clip tests in translated world space at riding speeds.
const camera=new T.PerspectiveCamera(47,1.6,.09,500);
const s=249900;
let checks=0;
function restored(){
 assert.equal(target,saved);assert.equal(alpha,.72);
 assert.equal(clear.getHex(),0x002244);
 assert.equal(renderer.shadowMap.autoUpdate,true);
}
for(const [grade,bank] of [[0,0],[.04,0],[-.12,0],[.22,0],[0,.267]]){
 const at=(d,l=0,h=0)=>({pos:new T.Vector3(12630-l,(d-s)*grade+bank*l+h+73,d-124700)});
 const world={climate:uniforms,at};
 for(const handheld of [true,false])for(const [back,h,look] of [[5.2,2.58,3.2],[-.52,1.39,12],[7,4.6,6],[24,17,4]]){
  for(const z of [0,.38,.76,8.5,31.2]){
   const d=s+z;
   camera.position.copy(at(d-back,.34,h).pos);
   camera.lookAt(at(d+look,.15,.77).pos);camera.updateMatrixWorld();
   render({},camera,world,d,handheld);
   restored();
   const n=new T.Vector3(bank,1,-grade).normalize();
   assert(n.distanceTo(uniforms.roadUp.value)<1e-8);
   const p=at(d+2).pos;
   const mirrored=camera.position.clone().sub(p).reflect(n).add(p);
   assert(reflected.position.distanceTo(mirrored)<1e-7);
   assert.equal(uniforms.reflectionMap.value.image.width,handheld?320:576);
   for(const [x,y] of [[0,0],[1,.86],[-1.3,1.92]]){
    const sample=at(d+4,x,y).pos;
    const projected=sample.clone().applyMatrix4(uniforms.reflectionVP.value);
    const expected=sample.clone().sub(p).reflect(n).add(p).project(camera);
    assert(Math.abs(projected.x+expected.x)<1e-7&&Math.abs(projected.y-expected.y)<1e-7);
    assert(projected.z>=-1.00001);
    checks++;
   }
   const buried=at(d+4,0,-.45).pos.applyMatrix4(uniforms.reflectionVP.value);
   assert(buried.z<-1);
  }
 }
 if(!bank&&!grade){
  throwNow=true;
  assert.throws(()=>render({},camera,world,s,false),/recovery/);
  throwNow=false;restored();
 }
}
console.log({variants:all.length,calls,projectedPoints:checks,rendererStateRestored:true});

throwNow=false;
const startCalls=calls;
const road={climate:uniforms,at:(x,z=0)=>({pos:new T.Vector3(-z,.04*x,x)})};
for(const [compat,compact,weather,expected] of [
 [false,true,'rain',true],[false,true,'sun',false],[false,false,'sun',true],
 [true,true,'rain',false],[false,true,'gold',true]
]){
 const enabled=needsMirror(compat,compact,conditions(weather,0).wet);
 assert.equal(enabled,expected);
 render({},camera,road,s,compact,false,enabled);
 assert.equal(!!uniforms.reflectionMap.value,enabled);
 if(!enabled)assert(uniforms.reflectionVP.value.elements.every(v=>v===0));
}
assert.equal(calls-startCalls,3);
console.log('Five preset transitions, three mirror passes');
