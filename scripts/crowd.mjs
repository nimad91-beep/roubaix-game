import assert from 'node:assert/strict';
import * as T from 'three';
import {supporters,fanRow} from '../race/supporters.js';
import {spring,crowdReach} from '../race/spring.js';
import {climate} from '../race/weather.js';

const images={supporters:new T.Texture(),grove:new T.Texture()},air=climate();
const scene=new T.Scene(),camera=new T.PerspectiveCamera(54,1.6,.09,500);
camera.lookAt(0,0,1);
const update=supporters(scene,images,air),at=(s,l,h)=>({a:0,pos:new T.Vector3(-l,h,s)});
const group=new T.Group(),chunks=new Map([[0,group]]);
const f=fanRow(at,15,2,1,0)[0];f.pos.x=0;f.phase=0;
group.userData.fans=[f];
const far=scene.getObjectByName('Distant supporters'),mid=scene.getObjectByName('Ringside supporters');
const mirror=scene.getObjectByName('Reflected supporters');
const faces=scene.children.find(x=>x.geometry.attributes.portrait);
assert(mirror.layers.isEnabled(1)&&!mirror.layers.isEnabled(0));
assert(far.castShadow&&mid.castShadow&&faces.castShadow);
const visible=()=>far.count/3+mid.count/9+faces.count;
function check(d,expected){
 f.pos.z=d;
 update(chunks,0,camera);
 assert.equal(visible(),expected?1:0);
 if(expected)assert(expected.count>0);
 assert.equal(mirror.count,d>0&&d<84?3:0);
}
for(const compact of [1,0]){
 air.compact.value=compact;
 const near=compact?23:36,middle=compact?61:81;
 check(crowdReach+4,null);check(crowdReach-15,far);check(175,far);check(122,far);
 check(middle+1,far);check(middle-1,mid);check(middle+4,mid);check(middle+7,far);
 check(near+1,mid);check(near-1,faces);check(near+3,faces);check(near+5,mid);
 // Objects just outside the image can still throw a shadow into frame.
 check(-3,far);check(-12,null);
}
let n=0;
for(let d=0;d<190;d+=4){
 for(const k of [-1,1]){
  const fans=fanRow(at,d,k*2.7,k,0);
  if(!d&&k===-1)group.userData.fans=[];
  group.userData.fans.push(...fans);n+=fans.length;
 }
}
for(const t of [0,.5,1,20,45,91]){
 air.elapsed.value=t;update(chunks,0,camera);
 assert.equal(visible(),n,'A batch silently dropped fans');
 for(const b of scene.children)if(b.count){
  assert(b.count<=b.instanceMatrix.count);
  assert(b.instanceMatrix.array.subarray(0,b.count*16).every(Number.isFinite));
 }
}
// All four atlas cells, mirror cases and clothing variants share one
// instanced colour draw and one matching alpha-tested shadow draw.
const {seats,stand,standDepth}=spring(images,air);
const rows=[];
for(let i=0;i<4;i++)for(let j=0;j<4;j++)for(const flip of [true,false])rows.push([i,flip,j]);
const geom=seats(rows);
for(const [i,[,flip,dye]] of rows.entries()){
 const {coat,crowdRect:r}=geom.attributes;
 assert.equal(r.getZ(i)<0,flip);
 assert.equal(coat.getW(i),dye);
 assert(r.getX(i)+r.getZ(i)>=0&&r.getX(i)+r.getZ(i)<=1.00001);
}
for(const [m,source] of [[stand,'basic'],[standDepth,'depth'],[far.material,'lambert']]){
 const shader={...T.ShaderLib[source],uniforms:{}};
 m.onBeforeCompile(shader);
 if(m!==far.material)assert.match(shader.vertexShader,/vMapUv=crowdRect.xy/);
 if(m!==standDepth)assert.match(shader.fragmentShader,/gl_FragColor.a\*=crowdWeight/);
}
console.log({fans:n,atlasVariants:rows.length,crowdReach,hysteresis:true});
// Three dense, independently posed ranks must all fit, including props.
group.userData.fans=[];
for(let d=0;d<190;d+=4)for(const k of [-1,1])for(let row=0;row<3;row++)
 group.userData.fans.push(...fanRow(at,d+row*.16,k*(3+row*.8),k,0,row,true));
air.compact.value=0;
for(let t of [0,.82,13]){
 air.elapsed.value=t;update(chunks,0,camera);
 assert.equal(visible(),group.userData.fans.length);
 for(const b of scene.children)if(b.count){
  assert(b.count<=b.instanceMatrix.count,b.name);
  assert(b.instanceMatrix.array.subarray(0,b.count*16).every(Number.isFinite));
 }
}
assert(group.userData.fans.some(f=>f.row&&f.style==='cheer'));
console.log({threeRows:visible(),articulated:faces.count,mid:mid.count/9});
