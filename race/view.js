import * as T from 'three';
import {createCyclist} from './bike.js';
import {landscape} from './world.js';


function bunch(scene,world,course){
 const kit=0x2299ff,trim=0xff9933;
 const model=createCyclist(kit,trim),parts=[];
 const shadow=new T.Mesh(new T.PlaneGeometry(1.23,2.58),new T.MeshBasicMaterial({map:world.images.shadow,transparent:true,depthWrite:false,opacity:.73}));
 shadow.rotation.x=-Math.PI/2;shadow.position.y=.013;model.group.add(shadow);
 const meshes=new Map(),plates=new Map();
 function number(r){
  if(plates.has(r.bib))return plates.get(r.bib);
  const c=document.createElement('canvas');c.width=192;c.height=124;
  const g=c.getContext('2d');
  g.fillStyle='#fffcf2';g.fillRect(0,0,192,124);
  g.fillStyle='#113867';g.fillRect(0,0,192,27);
  g.textAlign='center';g.fillStyle='white';g.font='bold 20px Arial';g.fillText(course.event.finish===259700?'ROUBAIX':'RONDE',96,21);
  g.fillStyle='#10141d';g.font='900 96px Arial';g.fillText(r.bib,96,111,182);
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  const plate=new T.Mesh(new T.PlaneGeometry(.17,.13),new T.MeshStandardMaterial({map}));
  plate.matrixAutoUpdate=false;scene.add(plate);plates.set(r.bib,plate);return plate;
 }
 const local=new T.Matrix4().makeRotationY(Math.PI).setPosition(0,-.055,-.141);
 model.group.traverse(o=>{
  if(!o.isMesh)return;
  const key=JSON.stringify(o.geometry.parameters)+o.geometry.type+o.material.id;
  const color=o.material.color.getHex(),channel=color===kit?'color':color===trim?'accent':null;
  if(!meshes.has(key)){
   const mat=o.material.clone();if(channel)mat.color.set(0xffffff);
   const inst=new T.InstancedMesh(o.geometry,mat,channel?256:48);inst.castShadow=o.castShadow;inst.frustumCulled=false;
   scene.add(inst);meshes.set(key,inst);
  }
  const inst=meshes.get(key);
  parts.push({o,inst,channel});
 });
 const col=new T.Color();
 return function draw(race,preview){
  for(const inst of meshes.values())inst.count=0;
  for(const p of plates.values())p.visible=false;
  let count=0;
  for(const r of [race.player,...race.pack.filter(r=>r!==race.player).reverse()]){
   const gap=r.x-race.player.x;
   if(gap<(preview?-1.2:-1.6)||gap>100||count>=35||r.done&&r!==race.player)continue;
   count++;
   const {pos,a,bank}=world.at(r.x,r.lane);
   const angle=-r.x*.69-r.bib;
   model.group.position.copy(pos);
   model.group.rotation.set(-Math.atan2(world.at(r.x+1,r.lane).pos.y-pos.y,1),a,-Math.atan(bank)+Math.sin(angle)*(r.sprint?.082:.023),'YXZ');
   model.update(angle,r.v);model.group.updateMatrixWorld(true);
   if(gap<22){
    const plate=number(r);plate.visible=true;
    plate.matrix.multiplyMatrices(model.torso.matrixWorld,local);plate.matrixWorldNeedsUpdate=true;
   }
   for(const {o,inst,channel} of parts){
    const j=inst.count++;
    if(j>=inst.instanceMatrix.count){
     const bigger=new T.InstancedBufferAttribute(new Float32Array(j*32),16);
     bigger.array.set(inst.instanceMatrix.array);inst.instanceMatrix=bigger;
    }
    inst.setMatrixAt(j,o.matrixWorld);
    if(channel)inst.setColorAt(j,col.set(r.bib===1?(channel==='color'?'#ffffff':'#18924b'):r.team[channel]));
   }
  }
  for(const inst of meshes.values()){
   inst.instanceMatrix.needsUpdate=true;
   if(inst.instanceColor)inst.instanceColor.needsUpdate=true;
  }
 };
}
export function display(canvas){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
 renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.55));
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 let lastRace,lastView;
 const camera=new T.PerspectiveCamera(54,1,.09,500);
 function resize(){
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);
  if(lastRace)render(lastRace,lastView);
 }
 resize();addEventListener('resize',resize);
 let scene,world,draw,sun,course;
 function setup(c){
  if(scene){
   const garbage=new Set();
   scene.traverse(o=>{
    if(o.isInstancedMesh)garbage.add(o);
    if(o.geometry)garbage.add(o.geometry);
    if(o.material){garbage.add(o.material);if(o.material.map)garbage.add(o.material.map)}
   });
   garbage.forEach(o=>o.dispose());sun.shadow.dispose();
  }
  course=c;scene=new T.Scene();scene.fog=new T.FogExp2(0xc6ced1,.0085);
  scene.add(new T.HemisphereLight(0xf6faff,0xa69b85,1.96));
  sun=new T.DirectionalLight(0xfff2de,1.58);scene.add(sun,sun.target);
  sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);
  Object.assign(sun.shadow.camera,{left:-22,right:22,top:22,bottom:-22,near:.5,far:115});
  sun.shadow.normalBias=.019;sun.shadow.bias=-.00015;
  world=landscape(scene,c);draw=bunch(scene,world,c);
 }
 function render(race,view=0){
  lastRace=race;lastView=view;
  if(course!==race.course)setup(race.course);
  const p=race.player,s=p.x,l=p.lane,preview=view===-1;
  const shake=course.event.sector(p.m)?.stars&&p.v>3?.018*Math.sin(race.time*72):0;
  const [back,height,look,aim]=preview?[4.3,1.43,1,1.02]:view===1?[-.52,1.39,12,1.06]:view===2?[7,4.6,6,.45]:[3.95,1.96,4.3,.86];
  camera.position.copy(world.at(s-back,preview?-1.33:l*.92,height+shake).pos);
  camera.lookAt(world.at(s+look,preview?-.76:l*.66,aim).pos);
  camera.fov=preview?31:view===1?73:54;camera.updateProjectionMatrix();
  const focus=world.at(s+7).pos;
  sun.target.position.copy(focus);sun.position.copy(focus).add(new T.Vector3(-24,36,16));
  world.update(s,camera);draw(race,preview);
  renderer.render(scene,camera);
 }
 return render;
}
