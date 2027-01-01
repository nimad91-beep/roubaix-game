import {upload} from './uploads.js';
import {printKit} from './tailor.js';
import {tuck} from './posture.js';
import * as T from 'three';

// Each distant rider uses the same bib, colours, cadence and wheel travel as
// the detailed rig. Batch by moving part, rather than by rider or team.
const V=T.Vector3, Y=new V(0,1,0), X=new V(1,0,0);
const SKIN=1,KIT=2,ACCENT=3,FRAME=4,JERSEY=5;
const DARK=0x171922,BLACK=0x121314,LIGHT=0xf5f2e9;
const tones=[0xd89972,0xca8861,0xe6b28b,0xb87755,0xd99872];
const frames=[0x172333,0xe2e4df,0x263646,0x141518];
export function riderColours(r,paris){
 return {
  color:r.bib===1?'#ffffff':r.bib===21&&paris?'#1460a7':r.team.color,
  accent:r.bib===1?'#18924b':r.team.accent,
  skin:tones[r.bib%tones.length],frame:frames[r.bib%5]??r.team.color
 };
}

// Low-resolution race numbers and team markings survive the handover to
// the middle rig. One padded atlas avoids a material swap per jersey.
export function kitAtlas(field,ronde){
 const canvas=document.createElement('canvas'),g=canvas.getContext('2d');
 canvas.width=1024;canvas.height=1024;
 for(const [index,r] of field.entries()){
  g.save();g.translate((index%16)*64,(index>>4)*64);
  g.beginPath();g.rect(0,0,64,64);g.clip();
  g.scale(64/768,64/512);printKit(g,r,ronde,false);
  g.restore();
 }
 const atlas=new T.CanvasTexture(canvas);atlas.colorSpace=T.SRGBColorSpace;
 return atlas;
}

// Sweep cross sections into one indexed buffer per rigid part. Section
// coordinates are [fraction along axis, width, depth, forward offset].
function sections(){
 const vertices=[],rgb=[],uv=[],channel=[],faces=[];
 function shape(a,b,profile,n,kind=0,color=0xffffff){
  const origin=new V(...a),d=new V(...b).sub(origin);
  const q=new T.Quaternion().setFromUnitVectors(Y,d.clone().normalize());
  const c=new T.Color(color);
  // Duplicate the seam only where texture coordinates must wrap.
  const count=kind===JERSEY?n+1:n;
  for(let j=0;j<profile.length;j++){
   const [t,w,h=w,z=0]=profile[j],start=vertices.length/3;
   for(let i=0;i<count;i++){
    const u=i/n,angle=(u-.5)*Math.PI*2;
    const p=new V(-w*Math.sin(angle),0,z-h*Math.cos(angle)).applyQuaternion(q).add(origin).addScaledVector(d,t);
    vertices.push(p.x,p.y,p.z);rgb.push(c.r,c.g,c.b);uv.push(u,t);channel.push(kind);
    if(j&&i<n){
     const x=start+i,y=start+(i+1)%count;
     faces.push(x-count,y-count,y,x-count,y,x);
    }
   }
  }
 }
 function tube(a,b,r,n,kind,color){shape(a,b,[[0,r],[1,r]],n,kind,color)}
 function finish(){
  const g=new T.BufferGeometry();
  for(const [name,data,size] of [['position',vertices,3],['color',rgb,3],['uv',uv,2],['panel',channel,1]])
   g.setAttribute(name,new T.Float32BufferAttribute(data,size));
  g.setIndex(faces);g.computeVertexNormals();return g;
 }
 return {shape,tube,finish};
}

export function ridingParts(far){
 const body=sections(),bike=sections(),upper=sections(),lower=sections(),foot=sections(),wheel=sections();
 const n=far?6:10,d=far?4:7,t=far?3:5;
 const hip=[0,.948,-.25],shoulder=[0,1.158,.218];
 body.shape(hip,shoulder,[[0,.106,.085],[.14,.139,.129,-.01],[.39,.128,.116,-.015],[.71,.17,.13,-.014],[.91,.191,.11],[1.04,.132,.075],[1.085,.01]],n,JERSEY);
 body.shape([0,.84,-.25],[0,1.045,-.25],[[0,.035],[.28,.13,.115],[.62,.137,.122],[.9,.106,.083,.012],[1,.035]],n,0,0x232633);
 body.tube([0,1.16,.226],[0,1.27,.303],.056,d,SKIN);
 body.shape([0,1.192,.325],[0,1.382,.325],[[0,.035,.038,.045],[.29,.069,.076,.015],[.7,.082,.102],[1,.037]],n,SKIN);
 body.shape([0,1.287,.33],[0,1.338,.33],[[0,.086,.102],[.58,.092,.108],[1,.085,.097]],n,0,0x17202b);
 body.shape([0,1.317,.31],[0,1.452,.298],[[0,.09,.13],[.28,.107,.15],[.66,.092,.12],[.92,.053,.08],[1,.002,.003]],n,ACCENT);
 if(!far){
  for(const k of [-1,0,1])body.tube([.043*k,1.366,.169],[.043*k,1.43,.235],.009,4,0,DARK);
 }
 const bb=[0,.28,-.05],seat=[0,.79,-.238],head=[0,.72,.38],fork=[0,.55,.42];
 bike.tube(bb,seat,.02,t,FRAME);bike.tube(seat,head,.017,t,FRAME);
 bike.tube(bb,fork,.023,t,FRAME);bike.tube(fork,head,.024,t,FRAME);
 bike.tube(seat,[0,.895,-.272],.014,t,0,BLACK);
 bike.tube(head,[0,.74,.48],.014,t,0,BLACK);
 bike.tube([-.19,.74,.48],[.19,.74,.48],.013,t,0,BLACK);
 for(const k of [-1,1]){
  const arm=[k*.166,1.137,.218],elbow=[k*.191,.88,.289],hand=[k*.19,.76,.54];
  body.shape(arm,elbow,[[-.18,.012],[-.045,.055,.063],[.28,.061,.071],[.84,.045,.049]],d,KIT);
  body.tube([k*.185,.932,.274],[k*.186,.909,.281],.047,d,ACCENT);
  body.tube([k*.187,.909,.281],elbow,.041,d,SKIN);
  body.shape(elbow,hand,[[-.12,.024],[.05,.043],[.45,.039],[1,.023]],d,SKIN);
  body.shape([k*.19,.726,.54],[k*.19,.797,.54],[[0,.021],[.34,.036,.05],[.79,.035,.041],[1,.014]],d,0,BLACK);
  bike.tube([k*.018,.55,.42],[k*.044,.35,.52],.014,t,FRAME);
  bike.tube([k*.018,.694,-.199],[k*.055,.35,-.52],.01,t,FRAME);
  bike.tube([k*.02,.28,-.05],[k*.055,.35,-.52],.011,t,FRAME);
  bike.tube([k*.19,.74,.48],[k*.19,.74,.57],.015,t,0,BLACK);
  bike.tube([k*.19,.74,.57],[k*.19,.63,.54],.014,t,0,BLACK);
  if(!far)bike.tube([k*.19,.63,.54],[k*.19,.61,.442],.014,t,0,BLACK);
 }
 if(!far){
  bike.tube([0,.37,-.014],[0,.54,-.076],.036,d,ACCENT);
  bike.tube([0,.42,.055],[0,.556,.172],.036,d,ACCENT);
  bike.tube([.047,.397,-.52],[.047,.376,-.05],.0045,3,0,DARK);
  bike.tube([.047,.24,-.49],[.047,.194,-.05],.0045,3,0,DARK);
  bike.tube([.055,.35,-.52],[.055,.241,-.49],.013,t,0,DARK);
  bike.tube([.036,.28,-.05],[.048,.28,-.05],.09,12,0,BLACK);
 }
 // Leg coordinates are axial fractions from hip to knee to ankle.
 const base=[0,0,0],tip=[0,1,0];
 upper.shape(base,tip,[[-.06,.049,.052],[.12,.077,.095],[.43,.076,.088],[.7,.061,.066]],d,0,DARK);
 upper.tube([0,.686,0],[0,.73,0],.064,d,ACCENT);
 upper.shape(base,tip,[[.719,.054,.06],[.96,.05,.052],[1.06,.04]],d,SKIN);
 lower.shape(base,tip,[[-.061,.043],[.064,.047],[.24,.05,.061,.008],[.55,.036,.045,.007]],d,SKIN);
 lower.shape(base,tip,[[.53,.038,.046,.006],[.76,.028,.03],[1,.028,.032]],d,0,LIGHT);
 foot.shape([0,-.027,0],[0,.065,0],[[0,.04,.119],[.26,.045,.129],[.58,.039,.096,-.029],[1,.029,.045,-.062]],d,0,LIGHT);
 // Revolve the rim around the hub axis. The sidewall is a separate band.
 const a=[-.016,0,0],b=[.016,0,0],spokes=far?12:24;
 wheel.shape(a,b,[[0,.282],[0,.327],[.34,.35],[.66,.35],[1,.327],[1,.282],[0,.282]],spokes,0,BLACK);
 if(!far){
  for(const side of [-.017,.017])wheel.shape([side-.001,0,0],[side+.001,0,0],side<0?[[.5,.319],[.5,.332]]:[[.5,.332],[.5,.319]],spokes,0,0x9c7951);
  for(let i=0;i<5;i++){
   const y=.287*Math.cos(i*Math.PI/5),z=.287*Math.sin(i*Math.PI/5);
   wheel.tube([0,-y,-z],[0,y,z],.0017,3,0,0x383740);
  }
 }
 return {body:body.finish(),bike:bike.finish(),upper:upper.finish(),lower:lower.finish(),foot:foot.finish(),wheel:wheel.finish()};
}

function jerseyMaterial(atlas,air){
 const m=new T.MeshStandardMaterial({map:atlas,roughness:.72,vertexColors:true});
 m.customProgramCacheKey=()=>atlas?'bunch-shirt':'bunch';
 m.onBeforeCompile=shader=>{
  shader.uniforms.roadFilm=air.wetness;shader.uniforms.dirtLevel=air.kitDirt;
  shader.vertexShader=`
   attribute float panel;
   varying float soilBand;
   attribute vec3 skinTone,kitColor,trimColor,frameColor;
   attribute vec2 badge;
   varying float hasJersey;
  `+shader.vertexShader.replace('#include <color_vertex>',`
   #include <color_vertex>
   if(panel==1.)vColor.xyz*=skinTone;
   if(panel==2.)vColor.xyz*=kitColor;
   if(panel==3.)vColor.xyz*=trimColor;
   if(panel==4.)vColor.xyz*=frameColor;
   hasJersey=step(4.5,panel);
   soilBand=hasJersey>.5?.14+.36*(1.-smoothstep(.93,1.14,position.y)):.21*(1.-smoothstep(.28,1.19,position.y));
   #ifdef USE_MAP
    vMapUv=badge+(vMapUv*.90625+.046875)/16.;
   #endif
  `);
  shader.fragmentShader='varying float hasJersey,soilBand; uniform float roadFilm,dirtLevel;\n'+shader.fragmentShader
   .replace('#include <map_fragment>',`
    #ifdef USE_MAP
     if(hasJersey>.5) diffuseColor.rgb*=texture2D(map,vMapUv).rgb;
    #endif
    diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.18*roadFilm),vec3(.099,.068,.039),soilBand*dirtLevel);
   `);
 };
 return m;
}

// The instanced rigs have six moving component groups and one contact
// shadow per level of detail. Appending a rider never adds a draw call.
export function peloton(scene,world,course){
 const {field,finish}=course.event;
 const atlas=kitAtlas(field,finish!==259700),palettes=new Map();
 for(const [index,r] of field.entries()){
  const paint=riderColours(r,finish===259700);
  palettes.set(r.bib,[new T.Color(paint.skin),new T.Color(paint.color),new T.Color(paint.accent),new T.Color(paint.frame),index%16,15-(index>>4)]);
 }
 const shirt=jerseyMaterial(atlas,world.climate),flat=jerseyMaterial(null,world.climate);
 const shadow=new T.MeshBasicMaterial({map:world.images.shadow,transparent:true,opacity:.71,depthWrite:false});
 const batches=[];
 function rig(far,mirror=false){
  const parts=ridingParts(far),meshes={};
  for(const [key,g] of Object.entries(parts)){
   const size=field.length*(key==='body'||key==='bike'?1:2);
   const inst=new T.InstancedMesh(g,key==='body'?shirt:flat,size);
   inst.frustumCulled=false;inst.receiveShadow=true;
   if(mirror)inst.layers.set(1);
   inst.castShadow=!mirror&&key!=='foot'&&(!far||key==='body'||key==='bike');inst.count=0;
   for(const name of ['skinTone','kitColor','trimColor','frameColor','badge']){
    const dim=name==='badge'?2:3;
    g.setAttribute(name,new T.InstancedBufferAttribute(new Float32Array(size*dim),dim));
   }
   meshes[key]=inst;batches.push(inst);scene.add(inst);
  }
  if(mirror)return meshes;
  const shade=new T.InstancedMesh(new T.PlaneGeometry(1.35,2.52).rotateX(-Math.PI/2),shadow,field.length);
  shade.frustumCulled=false;shade.count=0;meshes.shade=shade;batches.push(shade);scene.add(shade);
  return meshes;
 }
 const middle=rig(false),far=rig(true),reflection=rig(true,true);
 const transform=new T.Matrix4(),local=new T.Matrix4(),root=new T.Matrix4();
 const pivot=new V(0,.76,.54),hip=new V(),offset=new V();
 function place(inst,palette){
  const j=inst.count++;
  inst.setMatrixAt(j,transform.multiplyMatrices(root,local));
  if(!palette)return;
  const {skinTone,kitColor,trimColor,frameColor,badge}=inst.geometry.attributes;
  palette[0].toArray(skinTone.array,j*3);palette[1].toArray(kitColor.array,j*3);
  palette[2].toArray(trimColor.array,j*3);palette[3].toArray(frameColor.array,j*3);
  badge.setXY(j,palette[4]/16,palette[5]/16);
 }
 function segment(mesh,palette,x0,y0,z0,x1,y1,z1){
  const dx=x1-x0,dy=y1-y0,dz=z1-z0,length=Math.hypot(dx,dy,dz);
  // Keep the sagittal plane fixed as the knee bends. The long axis is Y.
  const norm=Math.hypot(dy,dz)||1,cy=dy/norm,sz=dz/norm;
  local.set(norm/length,dx,0,x0,-dx*cy/length,dy,-sz,y0,-dx*sz/length,dz,cy,z0,0,0,0,1);
  place(mesh,palette);
 }
 function add(r,pose,angle,distant,contactRoll=0){
  const m=distant===reflection?reflection:distant?far:middle,p=palettes.get(r.bib);
  root.copy(pose);
  local.identity();place(m.bike,p);
  if(m.shade){local.makeRotationZ(contactRoll).setPosition(0,.017,0);place(m.shade)}
  const tilt=.006*Math.sin(2*angle)+(r.stand??(r.sprint?1:0))*(.151+.014*Math.sin(angle*2-.45));
  // Compress the one-piece distance rig about the hoods to match
  // the close rider’s silhouette. Solve the legs from the unscaled hip.
  local.makeRotationX(tilt);
  offset.copy(pivot).applyMatrix4(local).negate().add(pivot);
  local.setPosition(offset);
  hip.set(0,.898,-.25).applyMatrix4(local);
  const compression=tuck(r.bib%13,r.v,r.x,r.sprint,angle)+.066*(r.fatigue||0)-.048*(r.stand||0);
  const height=1-1.11*compression;
  local.elements[5]*=height;local.elements[6]*=height;
  offset.copy(pivot).applyMatrix4(local.setPosition(0,0,0)).negate().add(pivot);
  local.setPosition(offset);
  place(m.body,p);
  const sin=Math.sin(angle),cos=Math.cos(angle);
  for(const k of [-1,1]){
   local.makeRotationX(r.x/.35).setPosition(0,.35,k*.52);place(m.wheel,p);
   // The two-link solution matches the 170 mm crank and .42 m bones of
   // the close rig, so cyclists keep pedalling through LOD boundaries.
   const pedalY=.28+k*.17*cos,pedalZ=-.05+k*.17*sin;
   const pitch=.08-.15*k*cos,cp=Math.cos(pitch),sp=Math.sin(pitch);
   const y=pedalY+.039*cp+.04*sp,z=pedalZ+.039*sp-.04*cp;
   local.makeRotationX(pitch).setPosition(k*.094,y,z);place(m.foot,p);
   const ankleY=y+.052*cp+.057*sp,ankleZ=z+.052*sp-.057*cp;
   const dy=ankleY-hip.y,dz=ankleZ-hip.z,dist=Math.hypot(dy,dz);
   const bend=Math.sqrt(Math.max(0,.42*.42-(dist*dist+.024*.024)*.25))/dist;
   const kneeY=hip.y+.5*dy+bend*dz,kneeZ=hip.z+.5*dz-bend*dy;
   segment(m.upper,p,k*.07,hip.y,hip.z,k*.082,kneeY,kneeZ);
   segment(m.lower,p,k*.082,kneeY,kneeZ,k*.094,ankleY,ankleZ);
  }
 }
 return {
  reset(){for(const mesh of batches)mesh.count=0},
  add,
  reflect:(r,pose,angle)=>add(r,pose,angle,reflection),
  finish(){
   for(const mesh of batches){
    mesh.visible=mesh.count>0;
    if(!mesh.visible)continue;
    upload(mesh.instanceMatrix,mesh.count);
    for(const a of Object.values(mesh.geometry.attributes))if(a.isInstancedBufferAttribute)upload(a,mesh.count);
   }
  }
 };
}
