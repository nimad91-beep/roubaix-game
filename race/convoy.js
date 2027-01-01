import * as T from 'three';
import {Parts,assembled,finishType} from './parts.js';
import {service} from './service.js';
import {runIn} from './velodrome.js';

const {sin,cos,PI}=Math;
const ivory=0xf5f2e8,orange=0xfa541d,ink=0x1a212d,glass=0x233d50,alloy=0x92979e;
const cube=new T.BoxGeometry();
const paint=()=>finishType('vehicle',{side:T.DoubleSide,roughness:.36,metalness:.18});

function cameraCrew(parent,mat){
 const p=new Parts();
 for(const k of [1,-1]){
  const z=k>0?.02:-.48;
  p.ellipsoid([0,1.26,z+.095*k],[.231,.37,.174],k>0?ink:orange,[.28*k,0,0]);
  p.ellipsoid([0,1.72,z+.164*k],[.162,.184,.174],ivory);
  p.ellipsoid([0,1.74,z+.248*k],[.151,.092,.121],glass);
  for(const s of [-1,1]){
   const x=.201*s;
   p.sweep([[x,1.47,z+.14*k,.095],[x*1.41,1.22,z+.28*k,.078],[x,1.27,z+.51*k,.057]],ink);
   p.sweep([[.11*s,.99,z,.125],[.26*s,.83,z+.31*k,.102],[.26*s,.47,z+.11*k,.076]],ink);
   p.ellipsoid([.26*s,.45,z+.16*k],[.078,.075,.165],ink);
   p.rod([.13*s,1.29,z+.268*k],[.13*s,1.44,z+.225*k],.023,ivory);
  }
 }
 assembled(parent,p,mat);
 const rig=new Parts();
 rig.append(cube,ink,[0,0,0],[.26,.24,.46]);
 rig.append(cube,ivory,[0,.15,.1],[.21,.095,.15]);
 rig.rod([0,0,-.17],[0,0,-.43],.107,ink,16);
 rig.ellipsoid([0,0,-.43],[.099,.099,.017],glass);
 rig.rod([-.09,.06,.17],[-.09,.49,.18],.008,ink);
 const lens=assembled(parent,rig,mat);lens.position.set(.204,1.53,-.89);
 return lens;
}
function aircraft(scene){
 const mat=paint(),craft=new T.Group(),p=new Parts();
 scene.add(craft);craft.name='Television helicopter';
 p.ellipsoid([0,0,0],[1.08,1.01,2.38],ivory,undefined,24);
 p.ellipsoid([0,.13,.86],[1.05,.89,1.69],glass,undefined,22);
 p.ellipsoid([0,.82,-.67],[.76,.55,1.43],orange);
 p.sweep([[0,.01,-1.13,.77],[0,.25,-2.36,.41],[0,.83,-6.47,.14]],ivory);
 p.sweep([[0,.65,-6.36,.11,.44],[0,1.2,-6.58,.08,.37],[0,2.34,-6.92,.046,.16]],orange);
 p.append(cube,ink,[0,.79,-5.43],[2.77,.079,.32]);
 p.rod([0,1,0],[0,1.77,0],.078,ink);
 for(const k of [-1,1]){
  for(const z of [-1,.83])p.rod([k*.53,-.48,z],[k*1.05,-1.36,z],.05,ink);
  p.sweep([[k*1.05,-1.36,-1.74,.061],[k*1.05,-1.36,1.4,.061],[k*1.05,-1.21,1.81,.061]],ink);
  p.ellipsoid([.94*k,.11,-.54],[.15,.58,.67],glass);
  p.rod([k*.99,-.22,.58],[k*.98,.71,.37],.047,ivory);
  p.rod([k*1.03,-.31,-.71],[k*1.03,-.31,.84],.081,orange);
  p.rod([k*.18,.13,-2.53],[k*.18,.35,-3.47],.099,orange);
 }
 p.ellipsoid([0,-.79,1.47],[.35,.38,.35],ink);
 p.ellipsoid([0,-.94,1.23],[.25,.25,.19],glass);
 assembled(craft,p,mat,false);
 const blades=new Parts();
 for(let i=0;i<4;i++){
  const a=i*PI/2;
  for(const [d,r,color] of [[2.77,5.48,ink],[5.61,.23,orange],[5.84,.22,ivory]])
   blades.append(cube,color,[d*sin(a),0,d*cos(a)],[.222,.042,r],[0,a,0]);
 }
 const rotor=assembled(craft,blades,mat,false);rotor.position.y=1.73;
 const tail=assembled(craft,blades,mat,false);tail.scale.setScalar(.155);tail.position.set(.19,1.45,-6.67);
 tail.rotation.z=PI/2;
 const va=new T.Vector3(),vb=new T.Vector3(),vh=new T.Vector3();
 return (at,leader,t,visible)=>{
  craft.visible=visible;
  if(!visible)return;
  // Smooth the flight path over several bends instead of tracing each
  // switchback with the helicopter. Orbit is evaluated in race time.
  const s=leader+87+19*sin(.18*t),l=-31-14*sin(.123*t);
  const a=at(s-32,l,18,va).pos,b=at(s+32,l,18,vb).pos,h=at(s,l,18,vh).pos;
  craft.position.copy(a).lerp(b,.5).lerp(h,.45);
  craft.position.y=Math.max(a.y,b.y,h.y)+1.9*sin(t*.47);
  craft.rotation.set(.063,Math.atan2(b.x-a.x,b.z-a.z)+.49*sin(.13*t),.21*sin(.19*t),'YXZ');
  rotor.rotation.y=t*38;tail.rotation.x=t*163;
 };
}
function escort(scene,moto,team){
 const group=new T.Group(),wheels=[],mat=paint();
 group.name=moto?'Camera motorcycle':'Team car '+(team+1);scene.add(group);
 assembled(group,service(moto,wheels,team),mat);
 for(const w of wheels){
  w.mesh=assembled(group,w.part,mat);w.mesh.position.set(w.x,w.y,w.z);
 }
 const lens=moto?cameraCrew(group,mat):null;
 const vp=new T.Vector3(),vf=new T.Vector3(),vr=new T.Vector3(),vt=new T.Vector3();
 return (at,s,l,race,visible)=>{
  group.visible=visible;
  if(!visible)return;
  const {pos,a,bank}=at(s,l,0,vp),front=at(s+1,l,0,vf),rear=at(s-1,l,0,vr);
  const lean=moto?T.MathUtils.clamp((front.a-rear.a)*-5,-.35,.35):-Math.atan(bank);
  group.position.copy(pos);
  group.rotation.set(-Math.atan((front.pos.y-rear.pos.y)*.5),a,lean,'YXZ');
  for(const w of wheels)w.mesh.rotation.x=s/w.r;
  if(lens){
   const target=at(race.pack[0].x,race.pack[0].lane,1.1,vt).pos;
   group.updateMatrixWorld(true);
   const v=group.worldToLocal(target).sub(lens.position);
   lens.rotation.set(Math.atan2(v.y,Math.hypot(v.x,v.z)),Math.atan2(-v.x,-v.z),0,'YXZ');
  }
 };
}
export function convoy(scene,at,course){
 const fly=aircraft(scene),moto=escort(scene,true,0),cars=[0,1].map(i=>escort(scene,false,i));
 const end=Math.min(course.goal,course.at(course.event.track)-runIn);
 const start=course.at(course.start)-150;
 return race=>{
  const {time:t,pack,player}=race;
  const lead=pack[0].x,last=pack.at(-1).x;
  const near=s=>Math.abs(player.x-s)<190;
  fly(at,lead,t,near(lead)&&!pack[0].done);
  const front=lead+21+3*sin(.27*t);
  moto(at,front,-.72+.35*sin(.24*t),race,near(front)&&front<end-6&&!pack[0].done);
  for(let i=0;i<cars.length;i++){
   const s=last-14-12*i+1.6*sin(.24*t+i);
   cars[i](at,s,i?.26:-.26,race,near(s)&&s>start&&s<end-6);
  }
 };
}
