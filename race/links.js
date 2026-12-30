import * as T from 'three';
import {Parts} from './parts.js';
import {cogs,chainLine,teeth,pitch,radius,tau} from './transmission.js';
const {sin,cos,abs}=Math;
const V=T.Vector3;
// In the YZ plane the two upper chain wheels turn clockwise. The upper
// jockey runs on the outside of the chain, hence its negative radius.
export function route(i,tilt){
 const x=chainLine(i),r=radius(cogs[i]),p=radius(10);
 const guide=new V(x,.35-r-.034,-.535);
 const tension=guide.clone().add(new V(0,-.099*cos(tilt),.099*sin(tilt)));
 const hubs=[new V(x,.35,-.52),new V(.044,.28,-.05),tension,guide];
 const radii=[r,radius(teeth),p,-p],paths=[];
 const at=(j,a)=>hubs[j].clone().add(new V(0,radii[j]*cos(a),radii[j]*sin(a)));
 const exits=hubs.map((h,j)=>{
  const k=(j+1)%4,v=hubs[k].clone().sub(h);
  return Math.atan2(-v.y,v.z)+Math.asin((radii[j]-radii[k])/Math.hypot(v.y,v.z));
 });
 let length=0;
 for(let j=0;j<4;j++){
  const k=(j+1)%4,a=exits[j],b=exits[k],s=Math.sign(radii[k]);
  const from=at(j,a),to=at(k,a),span=from.distanceTo(to);
  paths.push({end:length+=span,span,from,to});
  const turn=((b-a)*s+tau)%tau,arc=turn*abs(radii[k]);
  paths.push({end:length+=arc,span:arc,h:hubs[k],r:radii[k],a,turn:turn*s});
 }
 return {guide,tension,tilt,length,paths};
}

export const links=120;
export const runs=cogs.map((_,i)=>{
 let min=-.8,max=1.04;
 for(let j=0;j<28;j++){
  const a=(min+max)/2;
  if(route(i,a).length>links*pitch)min=a;else max=a;
 }
 return route(i,(min+max)/2);
});
export function sample(loop,d,out){
 d=((d%loop.length)+loop.length)%loop.length;
 const s=loop.paths.find(s=>s.end>=d);
 const t=1-(s.end-d)/s.span;
 if(!s.h)return out.lerpVectors(s.from,s.to,t);
 const a=s.a+s.turn*t;
 return out.set(s.h.x,s.h.y+s.r*cos(a),s.h.z+s.r*sin(a));
}
// One draw across nearby bikes. The chain is sampled in metres, so the
// same number of links pays out on every turn, even in the easiest gear.
export function chainBatch(scene){
 const p=new Parts();
 for(const k of [-1,1])p.append(new T.BoxGeometry(.0012,.006,.013),0xa7aab1,[k*.003,0,0]);
 p.rod([-.004,0,.00635],[.004,0,.00635],.0034,0x535460,5);
 const mesh=new T.InstancedMesh(p.geometry(),new T.MeshStandardMaterial({vertexColors:true,metalness:.48,roughness:.31}),48*links);
 mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(mesh);
 const a=new V(),b=new V(),z=new V(0,0,1),obj=new T.Object3D();
 return {
  reset(){mesh.count=0},
  add(frame,angle,gear=5){
   if(mesh.count>=mesh.instanceMatrix.count)return;
   const run=runs[gear],step=run.length/links,start=angle/tau*teeth*step;
   sample(run,start,a);
   for(let i=1;i<=links;i++){
    sample(run,start+i*step,b);
    obj.position.copy(a).lerp(b,.5);
    obj.quaternion.setFromUnitVectors(z,a.subVectors(b,a).normalize());
    obj.updateMatrix();mesh.setMatrixAt(mesh.count++,obj.matrix.premultiply(frame));
    a.copy(b);
   }
  },
  finish(){
   mesh.visible=mesh.count>0;
   mesh.instanceMatrix.clearUpdateRanges();
   if(mesh.visible)mesh.instanceMatrix.addUpdateRange(0,mesh.count*16);
   mesh.instanceMatrix.needsUpdate=true;
  }
 };
}
