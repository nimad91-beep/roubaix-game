import {roadMirror} from './reflections.js';
import {peloton} from './peloton.js';
import {kneeFlex,finish,polish} from './equipment.js';
import {atmosphere} from './weather.js';
import {wake} from './dust.js';
import {lens} from './lens.js';
import {jersey,bibShorts} from './tailor.js';
import * as T from 'three';
import {createCyclist} from './bike.js';
import {landscape,pavingHeight} from './world.js';


function bunch(scene,world,course){
 const dust=wake(scene,world,course),pack=peloton(scene,world,course);
 const kit=0x2299ff,trim=0xff9933;
 const model=createCyclist(kit,trim),parts=[];
 const shadow=new T.Mesh(new T.PlaneGeometry(1.23,2.58),new T.MeshBasicMaterial({map:world.images.shadow,transparent:true,depthWrite:false,opacity:.73}));
 const footprints=[shadow];
 shadow.rotation.x=-Math.PI/2;shadow.position.y=.013;model.group.add(shadow);
 for(const z of [-.52,.52]){
  const contact=shadow.clone();contact.scale.set(.19,.28,1);
  contact.position.set(0,.022,z);model.group.add(contact);footprints.push(contact);
 }
 const meshes=new Map(),plates=new Map(),shorts=new Map();
 function number(r){
  if(plates.has(r.bib))return plates.get(r.bib);
  const bib=new T.Mesh(model.pelvis.geometry,finish(model.fabric(0xffffff,bibShorts(r),true),world.climate,1.08));
  bib.receiveShadow=bib.castShadow=true;bib.matrixAutoUpdate=false;scene.add(bib);shorts.set(r.bib,bib);
  const map=jersey(r,course.event.finish!==259700);
  const plate=new T.Mesh(model.torso.geometry,finish(model.fabric(0xffffff,map),world.climate,.91));
  plate.receiveShadow=plate.castShadow=true;
  plate.matrixAutoUpdate=false;scene.add(plate);plates.set(r.bib,plate);return plate;
 }
 model.group.traverse(o=>{
  if(!o.isMesh||o===model.pelvis||o===model.torso)return;
  const key=(o.geometry.parameters?JSON.stringify(o.geometry.parameters):o.geometry.uuid)+o.geometry.type+o.material.id;
  const color=o.material.color.getHex(),channel=o.material.userData.skin?'skin':o.material.userData.frame?'frame':color===kit?'color':color===trim?'accent':null;
  if(!meshes.has(key)){
   const mat=o.material.clone();if(channel)mat.color.set(0xffffff);
   const inst=new T.InstancedMesh(o.geometry,mat,channel?256:48);inst.receiveShadow=inst.castShadow=o.castShadow;inst.frustumCulled=false;
   if(o.userData.upper)inst.userData.flex=kneeFlex(inst);
   if(mat.isMeshStandardMaterial&&o.geometry.type==='BufferGeometry'){
    finish(mat,world.climate,channel==='skin'?.89:mat.userData.sleeve?.94:mat.vertexColors?.28:1.04,inst.userData.flex);
   }
   if(mat.userData.polish)polish(mat,world.images,world.climate,mat.userData.polish);
   scene.add(inst);meshes.set(key,inst);
  }
  const inst=meshes.get(key);
  parts.push({o,inst,channel});
 });
 const skinTones=[0xd89972,0xca8861,0xe6b28b,0xb87755,0xd99872];
 const frames=[0x172333,0xe2e4df,0x263646,0x141518];
 const col=new T.Color(),rotation=new T.Quaternion();
 return function draw(race,preview,photo,wide,eye){
  for(const inst of meshes.values())inst.count=0;
  for(const p of plates.values())p.visible=false;
  for(const b of shorts.values())b.visible=false;
  dust.reset();pack.reset();
  const compact=race.handheld&&!photo;
  let wakes=0;
  for(const r of race.pack){
   const gap=r.x-race.player.x,d=Math.abs(gap);
   if(gap<(wide?-116:photo?-24:preview?-1.2:-9)||gap>145||r.done&&r!==race.player)continue;
   if(d<9&&wakes<24){dust.wheel(r,race.time);wakes++}
   const {pos,a,bank}=world.at(r.x,r.lane);
   // An orbital photo can pass through another rider. Skip only models
   // intersecting the lens, using the bike's local axes on bends.
   if(photo&&r!==race.player&&Math.abs(eye.y-pos.y)<1.9){
    const dx=eye.x-pos.x,dz=eye.z-pos.z;
    const side=dx*Math.cos(a)-dz*Math.sin(a),along=dx*Math.sin(a)+dz*Math.cos(a);
    if(Math.abs(side)<.52&&Math.abs(along)<1.05)continue;
   }
   const angle=r.crank??(r.x*.69+r.bib);
   model.group.position.copy(pos);
   let rise=world.at(r.x+1,r.lane).pos.y-pos.y;
   if(course.event.sector(r.m)?.stars){
    const half=course.event.width(r.m)*.5;
    const front=pavingHeight(r.x+.52,r.lane,half),rear=pavingHeight(r.x-.52,r.lane,half);
    model.group.position.y+=.5*(front+rear)+.003*Math.sin(29*r.x);
    rise+=(front-rear)/1.04;
   }
   // Aim the frame into the corner around the tyre contact, including
   // the two right turns before the left-hand laps.
   const turn=r.m>=course.event.track-240?(world.at(r.x+1.5).a-world.at(r.x-1.5).a)/3:0;
   const lean=turn?T.MathUtils.clamp(Math.atan(turn*r.v*r.v/9.81),-.43,.43):Math.atan(bank);
   const roll=-lean+Math.sin(angle)*(r.sprint?.082:.023);
   model.group.rotation.set(-Math.atan(rise),a,roll,'YXZ');
   const contactRoll=-Math.atan(bank)-roll;
   model.group.updateMatrix();
   if(d<(compact?29:44))pack.reflect(r,model.group.matrix,angle);
   if(r!==race.player && (wide||d>(compact?4:photo?11:8))){
    pack.add(r,model.group.matrix,angle,d>(compact?15:30),contactRoll);
    continue;
   }
   for(const footprint of footprints)footprint.rotation.set(-Math.PI/2,0,contactRoll,'ZXY');
   model.update(angle,r.v,r.x,r.sprint,r.bib%13);model.group.updateMatrixWorld(true);
   {
    const plate=number(r);plate.visible=true;
    const bib=shorts.get(r.bib);bib.visible=true;bib.matrix.copy(model.pelvis.matrixWorld);bib.matrixWorldNeedsUpdate=true;
    plate.matrix.copy(model.torso.matrixWorld);plate.matrixWorldNeedsUpdate=true;
   }
   for(const {o,inst,channel} of parts){
    if(o.userData.small&&!photo&&gap>(race.handheld?9:17))continue;
    const j=inst.count++;
    if(j>=inst.instanceMatrix.count){
     const bigger=new T.InstancedBufferAttribute(new Float32Array(j*32),16);
     bigger.array.set(inst.instanceMatrix.array);inst.instanceMatrix=bigger;
     if(inst.instanceColor){
      const colors=new T.InstancedBufferAttribute(new Float32Array(j*6),3);
      colors.array.set(inst.instanceColor.array);inst.instanceColor=colors;
     }
    }
    inst.setMatrixAt(j,o.matrixWorld);
    if(inst.userData.flex){
     rotation.copy(o.quaternion).invert().multiply(o.userData.upper.quaternion);
     const sign=rotation.w<0?-1:1;
     inst.userData.flex.q.setXYZW(j,sign*rotation.x,sign*rotation.y,sign*rotation.z,sign*rotation.w);
    }
    if(channel==='skin')inst.setColorAt(j,col.set(skinTones[r.bib%5]));
    else if(channel==='frame')inst.setColorAt(j,col.set(frames[r.bib%5]??r.team.color));
    else if(channel)inst.setColorAt(j,col.set(r.bib===1?(channel==='color'?'#ffffff':'#18924b'):(r.bib===21&&course.event.finish===259700&&channel==='color'?'#1460a7':r.team[channel])));
   }
  }
  dust.finish();pack.finish();
  if(plates.size>42)for(const [id,p] of plates){
   if(!p.visible){const b=shorts.get(id);scene.remove(b);b.material.map.dispose();b.material.dispose();shorts.delete(id);scene.remove(p);p.material.map.dispose();p.material.dispose();plates.delete(id)}
  }
  for(const inst of meshes.values()){
   if(inst.userData.flex)inst.userData.flex.q.needsUpdate=true;
   inst.instanceMatrix.needsUpdate=true;
   if(inst.instanceColor)inst.instanceColor.needsUpdate=true;
  }
 };
}
// Single directional light. Blend back to unshadowed light over the
// outer quarter of the shadow map, including oblique approaches.
T.ShaderChunk.shadowmap_pars_fragment=T.ShaderChunk.shadowmap_pars_fragment.replace('return shadow;',`
 vec2 edge=abs(shadowCoord.xy-.5);
 return mix(shadow,1.,smoothstep(.375,.50,max(edge.x,edge.y)));`);

export function display(canvas,labels){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
 renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.55));
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 const expose=lens(renderer),reflect=roadMirror(renderer);
 let lastRace,lastView;
 const camera=new T.PerspectiveCamera(54,1,.09,500);
 function resize(){
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);
  if(lastRace)render(lastRace,lastView);
 }
 resize();addEventListener('resize',resize);
 let scene,world,draw,sun,course,light;
 function setup(c){
  if(scene){
   const garbage=new Set(Object.values(world.images));
   scene.traverse(o=>{
    if(o.isInstancedMesh)garbage.add(o);
    if(o.customDepthMaterial)garbage.add(o.customDepthMaterial);
    if(o.geometry)garbage.add(o.geometry);
    if(o.material){garbage.add(o.material);for(const key of ["map","normalMap","roughnessMap","displacementMap","bumpMap"])if(o.material[key])garbage.add(o.material[key])}
   });
   garbage.forEach(o=>o.dispose());sun.shadow.dispose();
  }
  course=c;scene=new T.Scene();scene.fog=new T.FogExp2(0xc6ced1,.0085);
  const hemi=new T.HemisphereLight(0xf6faff,0xa69b85,2.12);scene.add(hemi);
  scene.add(new T.DirectionalLight(0xd8ebff,.31).translateX(7).translateY(4).translateZ(-8));
  sun=new T.DirectionalLight(0xfff2de,1.58);scene.add(sun,sun.target);
  for(const light of scene.children)if(light.isLight)light.layers.enable(1);
  sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
  Object.assign(sun.shadow.camera,{left:-42,right:42,top:42,bottom:-42,near:1,far:181});
  sun.shadow.normalBias=.025;sun.shadow.bias=-.000105;
  world=landscape(scene,c);light=atmosphere(scene,world,hemi,sun);draw=bunch(scene,world,c);
 }
 function render(race,view=0){
  lastRace=race;lastView=view;
  const compact=race.handheld&&typeof view!=='object';
  const ratio=compact?Math.min(.83,1080/innerWidth):Math.min(window.devicePixelRatio,1.55);
  if(renderer.getPixelRatio()!==ratio)renderer.setPixelRatio(ratio);
  if(course!==race.course)setup(race.course);
  renderer.shadowMap.enabled=!compact||!!race.shadows;
  // Retain the Handheld render scale and rider LOD with an optional
  // smaller shadow map. Photo mode keeps the full 2048 px map.
  const extent=compact?1024:2048;
  if(renderer.shadowMap.enabled&&sun.shadow.mapSize.x!==extent){
   sun.shadow.map?.dispose();sun.shadow.map=null;
   sun.shadow.mapSize.set(extent,extent);
  }
  world.climate.compact.value=compact?1:0;
  const wide=view===3||!!view.peloton;
  const p=race.player,s=p.x,l=p.lane,preview=view===-1;
  const shake=course.event.sector(p.m)?.stars&&p.v>3?.018*Math.sin(race.time*72):0;
  const [back,height,look,aim]=preview?[4.3,1.43,1,1.02]:view===1?[-.52,1.39,12,1.06]:view===2?[7,4.6,6,.45]:[5.2,2.58,3.2,.77];
  camera.position.copy(world.at(s-back,preview?-1.33:l*.92,height+shake).pos);
  camera.lookAt(world.at(s+look,preview?-.76:l*.66,aim).pos);
  camera.fov=preview?31:view===1?73:view===2?54:47;camera.updateProjectionMatrix();
  if(wide){
   const angle=(view.angle||0)+.17, radius=27*(view.radius||1);
   camera.position.copy(world.at(s-radius*Math.cos(angle),radius*Math.sin(angle),17*(view.eye||1)).pos);
   camera.lookAt(world.at(s+4,0,.8).pos);
   camera.fov=52;camera.updateProjectionMatrix();
  }else if(typeof view==='object'){
   const {angle,radius,eye}=view;
   const laneLimit=view.high?radius+2:course.event.width(p.m)/2+.21;
   const side=Math.max(-laneLimit,Math.min(laneLimit,l+radius*Math.sin(angle)));
   const along=Math.cos(angle)*radius;
   camera.position.copy(world.at(s-along,side,eye).pos);
   camera.lookAt(world.at(s,l,.889).pos);
   camera.fov=Math.min(84,46/Math.min(1,camera.aspect));camera.updateProjectionMatrix();
  }
  // Measure to the rider after limiting the camera to the available road width.
  const portrait=typeof view==='object'&&!view.high&&!wide;
  const distance=portrait?camera.position.distanceTo(world.at(s,l,1.08).pos):wide?30:typeof view==='object'?Math.hypot(view.radius,view.eye-.89):view===2?8:preview?4.2:5.4;
  const focus=world.at(s+7).pos;
  light(race,focus,world.at(s+20).pos);
  world.update(s,camera,wide||!!view.high);draw(race,preview,typeof view==='object',wide,camera.position);
  reflect(scene,camera,world,s,compact);
  if(compact)renderer.render(scene,camera);else expose(scene,camera,distance,portrait);
  if(!preview&&typeof view!=='object')labels?.(race,camera,world.at);
 }
 return render;
}
