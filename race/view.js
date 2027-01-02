import {frameController,profile} from './performance.js';
import {t} from './language.js';
import {canvasRace} from './canvas-race.js';
import {compatibilityScale,forceCanvas,xboxContext,firstFrame} from './compatibility.js';
import {gpuTimer} from './gpu-timer.js';
import {upload} from './uploads.js';
import {expression} from './portraits.js';
import {celebration,salute} from './festa.js';
import {sunlight} from './sunlight.js';
import {convoy} from './convoy.js';
import {chainBatch} from './links.js';
import {director} from './director.js';
import {roadMirror,needsMirror} from './reflections.js';
import {pelotonAngle,pelotonRadius} from './road-space.js';
import {peloton} from './peloton.js';
import {kneeFlex,finish,polish} from './equipment.js';
import {cascades,shadowLead,shadowVolume,shadowQuality} from './shadows.js';
import {atmosphere} from './weather.js';
import {wake} from './dust.js';
import {lens} from './lens.js';
import {jersey,bibShorts} from './tailor.js';
import * as T from 'three';
import {createCyclist} from './bike.js';
import {landscape,pavingHeight} from './world.js';


function bunch(scene,world,course){
 const chains=chainBatch(scene),dust=wake(scene,world,course),pack=peloton(scene,world,course);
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
 function number(r,hero,ultra){
  if(plates.has(r.bib))return plates.get(r.bib);
  const bib=new T.Mesh(model.pelvis.geometry,finish(model.fabric(0xffffff,bibShorts(r,hero&&ultra?2:1),true),world.climate,1.08));
  if(world.climate.extreme.value)sunlight(bib.material,world.climate,world.images);
  bib.receiveShadow=bib.castShadow=true;bib.matrixAutoUpdate=false;scene.add(bib);shorts.set(r.bib,bib);
  const map=jersey(r,course.event.finish!==259700,hero&&ultra?2:ultra?1:.5);
  const plate=new T.Mesh(model.torso.geometry,finish(model.fabric(0xffffff,map),world.climate,.91));
  if(world.climate.extreme.value)sunlight(plate.material,world.climate,world.images);
  plate.receiveShadow=plate.castShadow=true;
  plate.matrixAutoUpdate=false;scene.add(plate);plates.set(r.bib,plate);return plate;
 }
 model.group.traverse(o=>{
  if(!o.isMesh||o===model.pelvis||o===model.torso)return;
  const key=(o.geometry.parameters?JSON.stringify(o.geometry.parameters):o.geometry.uuid)+o.geometry.type+o.material.id;
  const color=o.material.color.getHex(),channel=o.material.userData.skin?'skin':o.material.userData.frame?'frame':color===kit?'color':color===trim?'accent':null;
  if(!meshes.has(key)){
   const mat=o.material.clone();if(channel)mat.color.set(0xffffff);
   const inst=new T.InstancedMesh(o.geometry,mat,channel?256:48);inst.receiveShadow=o.receiveShadow??o.castShadow;inst.castShadow=o.castShadow&&!o.userData.small;inst.frustumCulled=false;
   if(mat.userData.surface==='face'){
    mat.map=world.images.cyclists;
    const attr=new T.InstancedBufferAttribute(new Float32Array(inst.instanceMatrix.count*4),4);
    inst.geometry.setAttribute('expression',attr);
    inst.userData.expression=attr;
   }
   if(o.userData.upper)inst.userData.flex=kneeFlex(inst);
   if(mat.isMeshStandardMaterial&&o.geometry.type==='BufferGeometry'){
    finish(mat,world.climate,channel==='skin'?.89:mat.userData.sleeve?.94:mat.vertexColors?.28:1.04,inst.userData.flex);
   }
   if(mat.userData.spokeBlur){
    mat.customProgramCacheKey=()=>'spoke-blur';
    mat.onBeforeCompile=shader=>{
     shader.vertexShader='varying vec3 spokePos;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nspokePos=position;');
     shader.fragmentShader='varying vec3 spokePos;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float sr=length(spokePos.yz);
      float ang=atan(spokePos.z,spokePos.y);
      float rimFade=smoothstep(.028,.055,sr)*(1.-smoothstep(.248,.276,sr));
      float radial=.52+.28*cos(ang*24.)+.20*sin(ang*12.+sr*26.);
      float glint=pow(max(0.,.5+.5*cos(ang*6.+sr*18.)),4.);
      diffuseColor.rgb=mix(vec3(.09,.10,.12),vec3(.58,.62,.68),glint*.55);
      diffuseColor.a*=rimFade*(.45+.55*radial);
     `);
    };
   }
   if(mat.userData.polish)polish(mat,world.images,world.climate,mat.userData.polish);
   scene.add(inst);meshes.set(key,inst);
  }
  const inst=meshes.get(key);
  parts.push({o,inst,channel});
 });
 const skinTones=[0xd89972,0xca8861,0xe6b28b,0xb87755,0xd99872];
 const frames=[0x172333,0xe2e4df,0x263646,0x141518];
 const col=new T.Color(),rotation=new T.Quaternion(),vPos=new T.Vector3(),vTmp=new T.Vector3();
 return function draw(race,preview,photo,wide,eye,reverse,mirror){
  for(const inst of meshes.values())inst.count=0;
  for(const p of plates.values())p.visible=false;
  for(const b of shorts.values())b.visible=false;
  chains.reset();dust.reset();pack.reset();
  const compact=race.compatibility||(race.handheld&&!photo);
  const detail=race.graphics?.riderDetail;
  const reduced=detail==='low'||(detail!=='high'&&compact);
  let wakes=0;
  for(const r of race.pack){
   const gap=r.x-race.player.x,d=Math.abs(gap);
   if(gap<(reverse?-155:wide?-116:photo?-24:preview?-1.2:-18)||gap>(reverse?22:160)||r.done&&r!==race.player)continue;
   const reach=9+13*world.climate.wetness.value;
   if(d<reach&&wakes<35){
    dust.wheel(r,race.time,1-T.MathUtils.smoothstep(d,reach*.65,reach));wakes++;
   }
   const {pos,a,bank}=world.at(r.x,r.lane,0,vPos);
   // An orbital photo can pass through another rider. Skip only models
   // intersecting the lens, using the bike's local axes on bends.
   if(photo&&r!==race.player&&Math.abs(eye.y-pos.y)<1.9){
    const dx=eye.x-pos.x,dz=eye.z-pos.z;
    const side=dx*Math.cos(a)-dz*Math.sin(a),along=dx*Math.sin(a)+dz*Math.cos(a);
    if(Math.abs(side)<.52&&Math.abs(along)<1.05)continue;
   }
   const angle=r.crank??(r.x*.69+r.bib);
   model.group.position.copy(pos);
   let rise=world.at(r.x+1,r.lane,0,vTmp).pos.y-pos.y;
   if(course.event.sector(r.m)?.stars){
    const half=course.event.width(r.m)*.5;
    const front=pavingHeight(r.x+.52,r.lane,half),rear=pavingHeight(r.x-.52,r.lane,half);
    model.group.position.y+=.5*(front+rear)+.003*Math.sin(29*r.x);
    rise+=(front-rear)/1.04;
   }
   // Aim the frame into the corner around the tyre contact, including
   // the two right turns before the left-hand laps.
   const turn=(world.at(r.x+3,0,0,vTmp).a-world.at(r.x-3,0,0,vTmp).a)/6;
   const lean=turn?T.MathUtils.clamp(Math.atan(turn*r.v*r.v/9.81),-.43,.43):Math.atan(bank);
   const roll=-lean+Math.sin(angle)*(.021+.087*(r.stand||0)+.017*(r.fatigue||0));
   model.group.rotation.set(-Math.atan(rise),a,roll,'YXZ');
   const contactRoll=-Math.atan(bank)-roll;
   model.group.updateMatrix();
   if(mirror&&d<(compact?29:44))pack.reflect(r,model.group.matrix,angle);
   if(r!==race.player && (wide||(!photo&&!reverse&&gap< -9)||d>(reduced?4:photo?11:(race.deck||!race.ultra)?8:12))){
    pack.add(r,model.group.matrix,angle,d>(reduced?15:30),contactRoll);
    continue;
   }
   for(const footprint of footprints)footprint.rotation.set(-Math.PI/2,0,contactRoll,'ZXY');
   model.update(angle,r.v,r.x,r.sprint,r.bib%13,r.stand,r.fatigue,r.gear,r.hub,race.time,turn,salute(race,r),r.pedalling);
   if(r===race.player||!reduced)chains.add(model.group.matrix,angle,r.gear);
   model.group.updateMatrixWorld(true);
   {
    const plate=number(r,r===race.player,race.ultra);plate.visible=true;
    const bib=shorts.get(r.bib);bib.visible=true;bib.matrix.copy(model.pelvis.matrixWorld);bib.matrixWorldNeedsUpdate=true;
    plate.matrix.copy(model.torso.matrixWorld);plate.matrixWorldNeedsUpdate=true;
   }
   for(const {o,inst,channel} of parts){
    if(o.userData.small&&!photo&&gap>((race.handheld||race.deck)?9:17))continue;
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
    if(inst.userData.expression)expression(inst.userData.expression,j,r,race.time);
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
  chains.finish();dust.finish();pack.finish();
  if(plates.size>64)for(const [id,p] of plates){
   if(!p.visible){const b=shorts.get(id);scene.remove(b);b.material.map.dispose();b.material.dispose();shorts.delete(id);scene.remove(p);p.material.map.dispose();p.material.dispose();plates.delete(id)}
  }
  world.climate.wheelBlur.value=preview||photo?0:T.MathUtils.smoothstep(race.player.v,4.5,13.5);
  for(const inst of meshes.values()){
   if(inst.material.userData.spokeBlur){
    const blur=world.climate.wheelBlur.value;
    inst.material.opacity=.44*blur;
    inst.visible=inst.count>0&&blur>.01;
   }else inst.visible=inst.count>0;
   if(!inst.visible)continue;
   upload(inst.userData.flex?.q,inst.count);
   upload(inst.userData.expression,inst.count);
   upload(inst.instanceMatrix,inst.count);
   upload(inst.instanceColor,inst.count);
  }
 };
}
function desktopContext(canvas){
 const attrs={alpha:true,depth:true,stencil:true,antialias:true,powerPreference:'high-performance'};
 for(const options of [attrs,{alpha:false,antialias:false,stencil:false},undefined]){
  for(const api of ['webgl2','webgl','experimental-webgl']){
   try{
    const gl=canvas.getContext(api,options);
    if(gl)return gl;
   }catch{continue}
  }
 }
 return null;
}
export function display(canvas,labels,startup){
 const direct=document.getElementById('quality')?.value==='compat';
 // Request the context on the race canvas itself, without reserving a second GPU context.
 if(forceCanvas(location.search))return canvasRace(canvas,labels);
 if(direct)startup??=xboxContext(canvas);
 const context=startup?startup.gl:desktopContext(canvas);
 if(!context){
  const fallback=canvasRace(canvas,labels);
  fallback.graphicsStatus=startup?.reason;
  return fallback;
 }
 if(startup){
  canvas.addEventListener('webglcontextlost',()=>{render.graphicsStatus='WebGL 2 · '+t('Context lost')});
  canvas.addEventListener('webglcontextrestored',()=>{render.graphicsStatus=''});
 }
 const renderer=new T.WebGLRenderer({canvas,context,antialias:!direct});
 if(!direct)renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.55));
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 renderer.info.autoReset=false;
 const timer=gpuTimer(renderer);
 const panel=document.getElementById('performance');
 let timing=frameController(),lastSample=null,panelAt=0;
 let expose,reflect;
 let lastRace,lastView;
 const follow=director();
 const camera=new T.PerspectiveCamera(54,1,.09,500);
 function resize(){
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
  if(lastRace?.compatibility??direct){
   renderer.setDrawingBufferSize(innerWidth,innerHeight,compatibilityScale(innerWidth,innerHeight,lastRace?.resolution));
  }else renderer.setSize(innerWidth,innerHeight,false);
  if(lastRace&&document.getElementById('menu')?.hidden!==false)render(lastRace,lastView);
 }
 resize();addEventListener('resize',resize);
 let scene,world,draw,traffic,celebrate,sun,course,light;
 let extreme=false,deck=false,broadFrame=0;
 function setup(c,quality,shadows,isDeck=false){
  extreme=!!quality;deck=!!isDeck;broadFrame=0;lastSample=null;
  if(scene){
   world.close();
   const garbage=new Set(Object.values(world.images));
   function retire(material){
    if(garbage.has(material))return;
    garbage.add(material);
    for(const key of ['map','normalMap','roughnessMap','displacementMap','bumpMap'])if(material[key])garbage.add(material[key]);
   }
   world.materials.forEach(retire);
   scene.traverse(o=>{
    if(o.isInstancedMesh)garbage.add(o);
    if(o.customDepthMaterial)garbage.add(o.customDepthMaterial);
    if(o.geometry)garbage.add(o.geometry);
    if(o.material)retire(o.material);
   });
   garbage.forEach(o=>o.dispose());sun.shadow.dispose();world.nearSun?.shadow.dispose();
  }
  course=c;scene=new T.Scene();scene.fog=new T.FogExp2(0xc6ced1,.0085);
  const hemi=new T.HemisphereLight(0xf6faff,0xa69b85,2.12);scene.add(hemi);
  scene.add(new T.DirectionalLight(0xd8ebff,.31).translateX(7).translateY(4).translateZ(-8));
  sun=new T.DirectionalLight(0xfff2de,1.58);scene.add(sun,sun.target);
  for(const light of scene.children)if(light.isLight)light.layers.enable(1);
  shadowVolume(sun);
  world=landscape(scene,c,renderer,extreme,deck);
  if(extreme&&shadows!=='off'&&shadows!=='low'){
   world.nearSun=cascades(scene,sun,renderer.capabilities.maxTextureSize,deck?3072:4096,2048);
   sun.shadow.autoUpdate=false;
   sun.shadow.needsUpdate=true;
  }
  light=atmosphere(scene,world,hemi,sun);draw=bunch(scene,world,c);traffic=convoy(scene,world.at,c);celebrate=celebration(scene,world,c);
  if(extreme)scene.traverse(o=>{
   if(o.material?.isMeshStandardMaterial)sunlight(o.material,world.climate,world.images);
  });
 }
 function render(race,view=0){
  renderer.info.reset();
  const options=race.graphics||{};
  timer.active=true;
  const gpu=timer.poll();
  const budget=options.profile||profile(race.compatibility?'compat':race.deck?'deck':'desktop');
  const photo=typeof view==='object',target=+options.targetFPS||budget.fps;
  if(course!==race.course){timing=frameController();lastSample=null}
  const now=performance.now();
  const sample=!photo&&view!==-1?timing.sample(now,target,+options.targetFPS>0):null;
  if(sample)lastSample=sample;
  lastRace=race;lastView=view;
  const compact=race.compatibility||(race.handheld&&typeof view!=='object');
  // Target 1080p on Desktop and 800p on Steam Deck by default.
  // Explicit resolution choices override Auto.
  const limit=renderer.capabilities.maxTextureSize/Math.max(innerWidth,innerHeight);
  const ceiling=race.compatibility?Math.min(limit,compatibilityScale(innerWidth,innerHeight,race.resolution)):
   race.resolution?Math.min(limit,race.resolution/innerHeight):race.deck?Math.min(1,800/innerHeight):
   Math.min(window.devicePixelRatio,1080/innerHeight);
  const cap=race.resolution?ceiling:Math.min(ceiling,Math.sqrt(budget.pixels/(innerWidth*innerHeight)));
  const ratio=Math.min(cap,limit)*(photo?1:timing.scale);
  if(renderer.getPixelRatio()!==ratio)renderer.setPixelRatio(ratio);
  if(course!==race.course||extreme!==!!race.extreme||deck!==!!race.deck)setup(race.course,race.extreme,options.shadowLevel,race.deck);
  sun.shadow.radius=extreme?2.1:1;
  const shadows=options.shadowLevel;
  if(world.nearSun)renderer.shadowMap.enabled=sun.castShadow=true;
  else shadowQuality(renderer,sun,!race.compatibility&&shadows!=='off'&&
   (shadows==='high'||shadows==='low'||!compact||!!race.shadows),
   shadows==='low'||(compact&&shadows!=='high'),race.ultra);
  world.climate.compact.value=compact?1:0;
  world.climate.deck.value=race.deck&&!photo?1:0;
  const underpass=course.event.italy&&race.player.m>275996&&race.player.m<276178;
  const wide=(view===3||!!view.peloton)&&!underpass;
  const p=race.player,s=p.x,l=p.lane,preview=view===-1;
  const closeUp=typeof view==='object'&&!view.high&&!underpass&&view.radius<1.3;
  const reverse=view===4,live=!preview&&!wide&&typeof view==='number';
  const {shake,roll,lane,zoom,turn}=follow(race,view,world.at);
  const [back,height,look,aim]=preview?[4.3,1.43,1,1.02]:view===1?[-.52,1.39,12,1.06]:view===2?[7,world.highEye(s-7),6,.45]:[5.2,2.58,3.2,.77];
  camera.position.copy(world.at(s-back,preview?-1.33:lane*.92,height+(live?shake:0)).pos);
  camera.lookAt(world.at(s+look,preview?-.76:lane*.66+turn*5,aim).pos);
  camera.fov=preview?31:view===1?73:view===2?54:47;
  if(live){
   if(reverse||view===5){
    // Tracking motorbike and long-lens quarter view. Stay below the arches
    // and inside the actual width of the road, including the gate.
    const d=reverse?5.3:-9.2;
    const edge=course.event.width(course.metres(s+d))*.5-.46;
    const offset=(reverse?-1:1)*Math.min(edge,1.68+.46*Math.sin(.31*race.time));
    camera.position.copy(world.at(s+d,offset,reverse?2.73:Math.min(3.27,world.highEye(s+d)-.16)).pos);
    camera.lookAt(world.at(s,lane,1.05).pos);
    camera.fov=reverse?39:29;
   }
   camera.fov+=zoom;
   camera.rotateZ(roll);
  }
  if(wide){
   const angle=(view.angle||0)+pelotonAngle,radius=pelotonRadius*(view.radius||1);
   camera.position.copy(world.at(s-radius*Math.cos(angle),radius*Math.sin(angle),17*(view.eye||1)).pos);
   camera.lookAt(world.at(s+4,0,.8).pos);
   camera.fov=52;
  }else if(typeof view==='object'&&!underpass){
   const {angle,radius,eye}=view;
   const laneLimit=view.high?radius+2:course.event.width(p.m)/2+.21;
   const side=Math.max(-laneLimit,Math.min(laneLimit,l+radius*Math.sin(angle)));
   const along=Math.cos(angle)*radius;
   camera.position.copy(world.at(s-along,side,eye).pos);
   camera.lookAt(closeUp?world.at(s+.31,l,1.27).pos:world.at(s,l,.889).pos);
   camera.fov=Math.min(84,(closeUp?32:46)/Math.min(1,camera.aspect));
  }
  if(view===6){
   const line=course.goal;
   camera.position.copy(world.at(line+1.5,-course.event.width(course.end)*.5-.55,2.38).pos);
   camera.lookAt(world.at(s,l,1).pos);
   camera.fov=52;
  }
  // Measure to the rider after limiting the camera to the available road width.
  const portrait=typeof view==='object'&&!view.high&&!wide;
  const distance=portrait?camera.position.distanceTo(closeUp?world.at(s+.31,l,1.27).pos:world.at(s,l,1.08).pos):wide?30:typeof view==='object'?Math.hypot(view.radius,view.eye-.89):reverse?5.7:view===5?9.6:view===2?8:preview?4.2:5.4;
  const focus=world.at(s+2).pos;
  const speed=preview||typeof view==='object'?0:p.v;
  world.climate.velocity.value.subVectors(world.at(s+1).pos,world.at(s-1).pos).multiplyScalar(speed*.5);
  // The same instant must give the same projection in every camera.
  // Leave room behind the rider for the approaching bunch on TV shots.
  const cadence=race.deck?3:2;
  const updateBroad=!world.nearSun||!sun.shadow.map||photo||preview||broadFrame%cadence===0;
  if(world.nearSun){
   sun.shadow.needsUpdate=updateBroad;
   broadFrame=(broadFrame+1)%cadence;
  }
  light(race,focus,world.at(s+(extreme?42:shadowLead)).pos,updateBroad);
  // At 2.4 fog lengths, direct light has fallen to ~0.3%. Keep
  // streaming behind the rain so clearing weather reveals prepared assets.
  const horizon=world.stream(budget,timing.pressure,p.v,scene.fog.density,options,s,race.time);
  // Blend toward the shorter streaming horizon without a fog step at 312 m.
  const fade=T.MathUtils.smoothstep(312-horizon,0,85);
  scene.fog.density+=fade*Math.max(0,2.4/horizon-scene.fog.density);
  camera.far=Math.min(horizon,2.4/scene.fog.density);
  camera.updateProjectionMatrix();
  const mode=options.reflections;
  const wetOnly=mode==='wet'||(mode!=='high'&&(compact||extreme));
  const mirror=mode!=='off'&&needsMirror(race.compatibility,wetOnly,world.climate.wetness.value);
  world.climate.mirror=mirror;
  race.ringside=world.update(s,camera,wide||!!view.high,sun.castShadow,reverse,race.pack);
  draw(race,preview,typeof view==='object',wide,camera.position,reverse,mirror);
  traffic(race);celebrate(race);
  if(race.compatibility){
   // A previous preset may have left a mirror attached. Use sky only.
   world.climate.reflectionMap.value=null;
   world.climate.reflectionVP.value.elements.fill(0);
  }else{
   reflect??=roadMirror(renderer);
   if(mirror)timer.begin('Mirror');
   reflect(scene,camera,world,s,compact,race.ultra,mirror,!!race.deck&&!photo);
   if(mirror)timer.end();
  }
  if(compact){
   timer.begin('Scene');
   renderer.render(scene,camera);
   timer.end();
  }else{
   expose??=lens(renderer);
   const sprintFocus=preview||photo?0:T.MathUtils.clamp(T.MathUtils.smoothstep(speed,13.5,17.5)+(p.sprint?.35:0),0,1);
   expose(scene,camera,distance,portrait,race.ultra,extreme?sun:null,world.climate,world.nearSun,timer,{deck:!!race.deck,motion:!preview&&!photo&&speed>.5,sprintFocus});
  }
  if(startup&&!render.graphicsStatus){
   render.graphicsStatus='WebGL 2 · '+startup.name+' · '+firstFrame(context);
  }
  if(panel&&(sample||(gpu&&now-panelAt>=250)||panel.textContent==='FPS …')&&options.monitor&&options.monitor!=='off'){
   panelAt=now;
   const info=renderer.info,stats=world.stats,cur=lastSample;
   const lines=[cur?Math.round(cur.fps)+' FPS  ·  '+cur.mean.toFixed(1)+' ms':'FPS …'];
   if(options.monitor==='full'){
    lines.push(
     canvas.width+' × '+canvas.height+'  ·  '+(+options.targetFPS?t('Target')+' '+target:t('Fixed resolution')),
     cur?'P95 '+cur.p95.toFixed(1)+' ms':'P95 …',
     t('Draw calls')+' '+info.render.calls+'  ·  '+t('Triangles')+' '+Math.round(info.render.triangles/1000)+'k',
     t('GPU textures')+' '+info.memory.textures+'  ·  '+budget.name,
     t('Scenery')+' '+((stats.bytes+stats.staged)/1048576).toFixed(1)+' / '+budget.mib+' MiB',
     stats.ahead*40+' m  ·  '+t('Occluded')+' '+stats.hidden);
    const passes=timer.results;
    if(passes&&Object.keys(passes).length){
     const parts=['Mirror','Scene','Post'].filter(k=>passes[k]!=null).map(k=>t(k)+' '+passes[k].toFixed(1));
     if(parts.length)lines.push(t('GPU')+' ms · '+parts.join(' · '));
    }
   }
   panel.textContent=lines.join('\n');
  }
  if(!preview&&!race.player.done&&typeof view!=='object')labels?.(race,camera,world.at);
 }
 render.snapshot=()=>{
  const race=lastRace;
  if(!race||!world)return 'No frame rendered yet.';
  const options=race.graphics||{},budget=options.profile||profile(race.compatibility?'compat':race.deck?'deck':'desktop');
  const info=renderer.info,stats=world.stats,passes=timer.results||{};
  const msaa=race.compatibility?'off':(canvas.width*canvas.height<=1200000?Math.min(4,renderer.capabilities.maxSamples||4):2)+'×';
  const target=+options.targetFPS||budget.fps;
  const lines=[
   `Route: ${race.course.title} · ${(race.player.m/1000).toFixed(1)} km · ${race.weather||'dynamic'}`,
   `Preset: ${budget.name} · ${canvas.width} × ${canvas.height} · MSAA ${msaa} · ${+options.targetFPS?'Target '+target+' FPS ('+Math.round(timing.scale*100)+'%)':'Fixed resolution'}`,
   `Frame: ${lastSample?Math.round(lastSample.fps)+' FPS · mean '+lastSample.mean.toFixed(1)+' ms · P95 '+lastSample.p95.toFixed(1)+' ms':'gathering… (ride 1 s)'}`,
  ];
  const gpuParts=['Mirror','Scene','Post'].filter(k=>passes[k]!=null);
  if(gpuParts.length){
   const total=gpuParts.reduce((a,k)=>a+passes[k],0);
   lines.push(`GPU ms: ${gpuParts.map(k=>k+' '+passes[k].toFixed(1)).join(' · ')} · Total ${total.toFixed(1)}`);
  }else lines.push('GPU ms: unavailable on this browser/driver');
  lines.push(
   `Scene: ${info.render.calls} draw calls · ${Math.round(info.render.triangles/1000)}k triangles`,
   `Memory: ${info.memory.textures} textures · ${info.memory.geometries} geometries · ${info.programs?.length??0} programs`,
   `Scenery: ${((stats.bytes+stats.staged)/1048576).toFixed(1)} / ${budget.mib} MiB · ${stats.ahead*40} m horizon · ${stats.hidden} occluded`,
   `Shadows: ${world.nearSun?`broad ${sun.shadow.mapSize.x} (every ${race.deck?3:2} frames) + near ${world.nearSun.shadow.mapSize.x}`:sun.castShadow?`single ${sun.shadow.mapSize.x}`:'off'}`
  );
  return lines.join('\n');
 };
 return render;
}
