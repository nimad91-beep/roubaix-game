import * as T from 'three';
import {inlandAxis} from './liguria.js';
import {rng} from './art.js';

// Small yachts anchored offshore. Build a single coloured mesh for each
// hull and its two convex sails. Only the distant horizon belongs to the sky.
function sloop(trim){
 const p=[],col=[];
 function tri(a,b,c,colour){
  p.push(...a,...b,...c);
  const rgb=new T.Color(colour).toArray();
  col.push(...rgb,...rgb,...rgb);
 }
 function quad(a,b,c,d,colour){tri(a,b,c,colour);tri(c,d,a,colour)}
 const rim=(a,r,y)=>[Math.cos(a)*5*r,y,Math.sin(a)*(1.43-.45*Math.cos(a))*r];
 for(let i=0;i<18;i++){
  const a=i*Math.PI/9,b=(i+1)*Math.PI/9;
  for(const [lo,hi,r,s,c] of [[.01,.31,.85,.96,trim],[.31,.84,.96,1,0xf5f2e7]])
   quad(rim(a,r,lo),rim(b,r,lo),rim(b,s,hi),rim(a,s,hi),c);
  tri([0,.84,0],rim(a,1,.84),rim(b,1,.84),0xc7ab83);
 }
 quad([.46,.8,0],[.6,.8,0],[.6,13,0],[.46,13,0],0x55646b);
 for(const side of [-1,1]){
  const h=side<0?12.68:10.73;
  const sail=(u,v)=>[.55+side*(.14+u*4.27*(1-v)),h*v+(1-v)*(1.62+.16*u),Math.sin(u*Math.PI)*.79*(1-v)];
  for(let i=0;i<6;i++)for(let j=0;j<9;j++){
   const v=j/9,w=(j+1)/9,x=i/6,y=(i+1)/6;
   quad(sail(x,v),sail(y,v),sail(y,w),sail(x,w),side<0&&j===6?trim:side>0?0xcbdfe8:0xfffdf5);
  }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));
 g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.computeVertexNormals();
 return g;
}
export function anchorage(scene,at,course,air){
 const hulls=[],sails=[0x194681,0x972d26].map(sloop);
 const paint=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 // Haze reaches the shore laterally, well beyond the roadside fog.
 // Fade the silhouette itself before the normal camera clip plane.
 paint.transparent=true;paint.depthWrite=true;paint.fog=false;
 paint.onBeforeCompile=shader=>{
  shader.uniforms.skyMix=air.skyMix;
  shader.vertexShader='varying float rangeToBoat;\n'+shader.vertexShader.replace('#include <project_vertex>',`
   #include <project_vertex>
   rangeToBoat=distance(cameraPosition,modelMatrix[3].xyz);
  `);
  shader.fragmentShader='varying float rangeToBoat;uniform float skyMix;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   diffuseColor.a*=.96*(1.-smoothstep(196.,289.,rangeToBoat))*(1.-smoothstep(.45,.97,skyMix));
   outgoingLight=mix(outgoingLight,vec3(.43,.64,.78),.18+.26*skyMix);
   #include <opaque_fragment>
  `);
 };
 const contact=new T.CircleGeometry(1,20).rotateX(-Math.PI/2);
 const shadow=new T.MeshBasicMaterial({color:0x073545,transparent:true,opacity:.57,fog:false,depthWrite:false});
 shadow.onBeforeCompile=shader=>{
  shader.uniforms.skyMix=air.skyMix;
  shader.vertexShader='varying float poolDistance; varying vec2 poolUV;\n'+shader.vertexShader.replace('#include <project_vertex>',`
   #include <project_vertex>
   poolDistance=distance(cameraPosition,modelMatrix[3].xyz);
   poolUV=uv;
  `);
  shader.fragmentShader='varying float poolDistance;varying vec2 poolUV;uniform float skyMix;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   diffuseColor.a*=(1.-smoothstep(.2,.48,distance(vec2(.5),poolUV)))*(1.-smoothstep(196.,289.,poolDistance))*(1.-smoothstep(.45,.97,skyMix));
   #include <opaque_fragment>
  `);
 };
 const random=rng(75444);
 for(let s=233650;s<278250;s+=450+random()*580){
  if(s<course.start||s>260300&&s<269800)continue;
  for(const d of [s,s+64])place(d,129+random()*104);
 }
 // The two visible from the turn on Capo Cervo.
 if(course.start<240500){place(240522,179);place(240577,204)}
 function place(d,off){
  const pos=at(d).pos,axis=inlandAxis(at,d);
  pos.x-=axis.x*off;pos.z-=axis.y*off;pos.y=0;
  for(let j=d-720;j<d+720;j+=20){
   const q=at(j).pos;
   if(Math.hypot(q.x-pos.x,q.z-pos.z)<79)return;
  }
  if(hulls.some(m=>m.position.distanceTo(pos)<49))return;
  const boat=new T.Mesh(sails[random()<.68?0:1],paint);
  boat.position.copy(pos);boat.rotation.y=.56+random()*.72;
  boat.scale.setScalar(.71+.34*random());boat.userData.phase=random()*6.28;
  const pool=new T.Mesh(contact,shadow);
  pool.scale.set(6.7,1,3.54);pool.renderOrder=-2;boat.add(pool);
  scene.add(boat);hulls.push(boat);
 }
 return cam=>{
  for(const m of hulls){
   const phase=air.elapsed.value*1.41+m.userData.phase;
   m.visible=m.position.distanceToSquared(cam)<300*300&&air.skyMix.value<.97;
   if(!m.visible)continue;
   m.rotation.x=-.088+.036*Math.sin(phase);
   m.rotation.z=.023*Math.cos(.72*phase);
   m.position.y=.08*Math.sin(phase*.89);
  }
 };
}
