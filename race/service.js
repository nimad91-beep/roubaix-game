import {Parts} from './parts.js';
import {BoxGeometry} from 'three';

// One indexed mesh per vehicle, repeated at the service points.
export function service(moto=false,wheels=null,team=0){
 const p=new Parts(),box=new BoxGeometry(),rubber=0x171b23,glass=0x294058,
 silver=0xadb7bd,white=0xf5f2e4,yellow=team?0xeee9da:0xffbc08,red=0xe3262d,blue=team?0x9c2026:0x1254a5;
 const block=(c,x,y,z,w,h,d,pitch=0)=>p.append(box,c,[x,y,z],[w,h,d],[pitch,0,0]);
 function wheel(x,y,z,r,w,bike=false){
  const rolling=wheels&&!bike,part=rolling?new Parts():p;
  if(rolling){
   wheels.push({x,y,z,r,part});
   x=y=z=0;
  }
  part.turn([x,y,z],[[-w,r*.73,silver],[-w,r*.93,rubber],[0,r,rubber],[w,r*.93,rubber],[w,r*.73,silver],[-w,r*.73,silver]],24);
  for(let i=0;i<5;i++){
   const a=i*Math.PI/5,b=r*.78*Math.cos(a),c=r*.78*Math.sin(a);
   part.rod([x,y+b,z+c],[x,y-b,z-c],bike?.006:.026,silver,4);
  }
 }
 if(moto){
  for(const z of [-.74,.74]){
   wheel(0,.325,z,.325,.083);
   for(const k of [-1,1])p.rod([k*.107,.325,z],[k*.107,.9,z*.53],.037,silver);
  }
  block(rubber,0,.54,0,.46,.54,1);
  p.ellipsoid([0,.85,.22],[.348,.29,.58],yellow);
  block(rubber,0,.88,-.43,.44,.14,.63);
  block(glass,0,1.22,.58,.52,.52,.055,-.47);
  block(white,0,.92,.79,.43,.14,.08);
  for(const k of [-1,1]){
   block(white,k*.35,.7,-.63,.24,.42,.64);
   block(blue,k*.35,.74,-.63,.25,.109,.65);
  }
  block(red,0,.9,-.88,.27,.11,.08);
  if(!wheels)p.ellipsoid([0,1.12,-.56],[.19,.21,.21],white);
  if(!wheels)block(glass,0,1.15,-.4,.33,.109,.1);
 }else{
  block(blue,0,.564,0,1.82,.64,4.35);
  block(yellow,0,.72,0,1.84,.177,4.37);
  block(glass,0,1.093,-.378,1.68,.52,2.95);
  block(glass,0,1.093,1.35,1.66,.08,.834,.723);
  block(white,0,1.385,-.376,1.73,.09,3.04);
  block(rubber,0,.468,2.18,.88,.25,.03);
  for(const k of [-1,1]){
   for(const z of [-1.4,1.4])wheel(.852*k,.337,z,.337,.11);
   block(blue,.84*k,1.103,-.2,.045,.505,.106);
   block(white,.61*k,.694,2.192,.43,.132,.052);
   block(red,.71*k,.672,-2.193,.29,.21,.049);
   block(rubber,0,1.48,k*.54,1.74,.076,.085);
  }
  for(const x of [-.55,0,.55]){
   for(const z of [-.52,.52])wheel(x,1.85,z,.35,.02,true);
   const a=[x,1.78,-.04],b=[x,2.25,-.23],c=[x,2.25,.35],d=[x,1.85,-.52];
   for(const [u,v] of [[a,b],[a,c],[b,c],[d,b],[d,a],[c,[x,1.85,.52]]])p.rod(u,v,.026,x?red:yellow);
   block(rubber,x,2.37,-.26,.105,.044,.23);
   p.rod(b,[x,2.37,-.26],.019,rubber);
   block(rubber,x,2.3,.35,.399,.046,.055);
  }
 }
 return p.geometry();
}
