// Small, real WebGL test. Include the same materials and output passes as
// Desktop Extreme without needing to decode a full course of textures.
import * as T from 'three';
import {lens} from '../race/lens.js';
import {cascades,lockShadow} from '../race/shadows.js';
import {lightMask,sunlight} from '../race/sunlight.js';
import {climate,atmosphere} from '../race/weather.js';

const renderer=new T.WebGLRenderer({antialias:true});
renderer.setSize(192,120);renderer.shadowMap.enabled=true;
renderer.shadowMap.type=T.PCFSoftShadowMap;
const gl=renderer.getContext(),draw=lens(renderer);
const scene=new T.Scene(),camera=new T.PerspectiveCamera(48,1.6,.09,300);
const air=climate(),sun=new T.DirectionalLight(0xffffff,3);
sun.castShadow=true;
const hemi=new T.HemisphereLight(0xffffff,0x686868,.72);
scene.add(sun,sun.target,hemi);
scene.fog=new T.FogExp2();
const near=cascades(scene,sun,512);
const dir=new T.Vector3(.61,.8,.2).normalize(),u=new T.Vector3(dir.z,0,-dir.x).normalize();
const base=new T.Vector3(124,0,86172),v=new T.Vector3().crossVectors(dir,u);
atmosphere(scene,{climate:air,nearSun:near,cards:[]},hemi,sun)(
 {extreme:true,weather:'sun',time:0,player:{m:164659,v:12},course:{event:{finish:259700}}},base,base);
air.sunRay={value:dir};air.extreme.value=1;air.skyMix.value=1;
camera.position.copy(base).add(new T.Vector3(0,2.5,5));camera.lookAt(base);
lockShadow(near,base,dir,u,v);
lockShadow(sun,base.clone().add(new T.Vector3(0,0,-69)),dir,u,v);
const bg=scene.background=new T.Color();
const read=new Uint8Array(4);
function frame(t,intensity){
 bg.setRGB(intensity,intensity,intensity);
 air.elapsed.value=t;
 draw(scene,camera,4,false,true,sun,air,near);
 gl.readPixels(96,60,1,1,gl.RGBA,gl.UNSIGNED_BYTE,read);
 if(gl.getError())throw Error('WebGL failure');
 return read[1];
}
// At fixed scene brightness the iris should open gradually after a
// cut from bright daylight. The same timestamp must not advance it.
const first=frame(0,.98),dark=frame(.016,.086),pause=frame(.016,.086);
const adapt=frame(.32,.086),settled=frame(.98,.086),cut=frame(5,.086);
if(pause!==dark||!(first>settled&&dark<adapt&&adapt<settled&&Math.abs(settled-cut)<5))
 throw Error(JSON.stringify({first,dark,pause,adapt,settled,cut}));
const images={lightMask:lightMask()};
const floor=new T.Mesh(new T.PlaneGeometry(55,220),sunlight(new T.MeshStandardMaterial({color:0x969a94}),air,images));
floor.position.copy(base);floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);
const pole=new T.Mesh(new T.BoxGeometry(.42,2,.42),new T.MeshStandardMaterial({color:0x383844}));
pole.position.copy(base).y+=1;pole.castShadow=true;scene.add(pole);
const pixels=new Uint8Array(192*120*4);
function snapshot(){
 frame(8,.55);
 gl.readPixels(0,0,192,120,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
 return pixels.slice();
}
const shaded=snapshot();
pole.castShadow=false;
const lit=snapshot();
let changes=0;
for(let i=1;i<lit.length;i+=4)if(lit[i]-shaded[i]>16)changes++;
if(changes<5)throw Error('Missing shadow '+changes);
air.skyMix.value=.12;air.woods.value=1;
const forest=snapshot();
if(!forest.some((p,i)=>Math.abs(p-lit[i])>5))throw Error('No scattering or cloud response');
window.lightingReport={first,dark,pause,adapt,settled,cut,shadowPixels:changes};
