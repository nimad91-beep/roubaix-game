import * as T from 'three';
import {label} from './art.js';

// A site's local coordinates are frontage, height and setback. Keep every
// wall and window in one tangent frame even when the route turns beside it.
export function monuments({doorway,c,box,plane,cone,trunk,mat,brick,glass,slate,cream,black,rail,images}){
 const red=mat('kiln',0xc37d64,images.wall),tile=mat('clay',0xbd6042,images.roof);

 const ivy=mat('ivy',0x446132,images.turf),wine=mat('wine',0x871f24);
 const gold=mat('ochre',0xf3be46),iron=mat('oxidised',0x464339);
 const pyramid=new T.ConeGeometry(1,1,4).rotateY(Math.PI/4);
 const crown=new T.SphereGeometry(1,9,6);
 const disc=new T.CylinderGeometry(1,1,1,32).rotateZ(Math.PI/2);
 const faceClock=disc.clone().rotateY(Math.PI/2);
 const labels=new Map();
 function lettering(name,bg='#213036',fg='#ffebbd'){
  const id=name+bg;
  if(!labels.has(id))labels.set(id,mat(id,0xffffff,label(name,bg,fg)));
  return labels.get(id);
 }
 const half=Math.PI/2;
 function site(obj,s,k,l){
  function put(m,z,y,x,w,h,d,pitch=0,tilt=0,g=box){
   obj(g,m,s,k*(l+x),y,d,h,w,0,tilt,pitch,z);
  }
  function text(m,z,y,x,w,h){
   obj(plane,m,s,k*(l+x),y,w,h,1,k*half,0,0,z);
  }
  function windowAt(z,y,x,w=1.16,h=1.87){
   put(cream,z,y,x,w+.24,h+.24,.18);
   put(glass,z,y,x-.1,w,h,.073);
   put(rail,z,y,x-.15,.058,h,.067);
   put(cream,z,y+.2*h,x-.15,w,.065,.057);
   put(cream,z,y-h*.5-.07,x-.139,w+.43,.14,.41);
   put(cream,z,y+h*.5+.06,x-.11,w+.35,.12,.33);
   for(const a of [-1,1])put(cream,z+a*(w+.111)*.5,y,x-.13,.11,h,.19);
  }
  // Window perpendicular to the street, on a gable end.
  function endWindow(z,y,x,w=1.16,h=1.87){
   const out=Math.sign(z);
   put(cream,z,y,x,.21,h+.21,w+.22);
   put(glass,z+out*.12,y,x,.067,h,w);
   put(cream,z+out*.161,y,x,.06,h,.065);
   put(cream,z+out*.161,y+h*.17,x,.06,.073,w);
   put(cream,z+out*.139,y-h*.5-.07,x,.39,.146,w+.44);
   put(cream,z+out*.12,y+h*.5+.06,x,.32,.12,w+.31);
   for(const a of [-1,1])put(cream,z+out*.15,y,x+a*(w+.11)*.5,.16,h,.109);
  }
  function gable(z,y,x,w,depth,h){
   for(let j=0;j<12;j++)put(red,z,y+(j+.5)*h/12,x,w*(1-j/12),h/12+.002,depth);
   for(const a of [-1,1])put(tile,z+a*w*.25,y+h*.5,x,Math.hypot(w*.5,h)+.32,.16,depth+.44,a*Math.atan2(h,w*.5));
  }
  function parasol(z,x,color){
   put(rail,z,1.21,x,.05,2.52,.05);
   put(color,z,2.51,x,1.29,.57,1.29,0,0,cone);
   put(cream,z,.81,x,.54,.07,.54,0,0,trunk);
   for(const a of [-1,1]){
    put(iron,z+a*.69,.31,x,.43,.54,.44);
    put(wine,z+a*.87,.68,x,.073,.58,.45);
   }
  }
  return {put,text,windowAt,endWindow,gable,parasol};
 }
 function restaurant(obj,d){
  const {put,text,windowAt,gable,parasol}=site(obj,d,1,7.36);
  put(red,0,1.85,4,16,5.3,8);
  put(cream,0,.26,-.04,16,.22,.21);
  for(const a of [-1,1]){
   put(tile,0,5.74,4+a*2,16.58,.22,4.92,0,a*.54);
   put(red,a*6.96,6.42,4.38,.81,2.33,.81);
   put(cream,a*6.96,7.62,4.38,1.02,.16,1);
   const z=a*4.29;
   put(red,z,4.8,1.29,3.54,1.86,3.31);
   gable(z,5.64,1.29,3.6,3.33,1.78);
   windowAt(z,5.02,-.39,1.47,1.46);
   for(let j=0;j<2;j++)windowAt(a*(3.28+j*2.83),1.81,0,1.37,1.88);
  }
  doorway(obj,d,7.12);
  put(glass,0,1.58,-.16,2.4,3.21,.13);
  for(const a of [-1,1])put(cream,1.3*a,1.13,-.29,.27,2.34,.31);
  for(let i=0;i<13;i++){
   const t=Math.PI*(i+.5)/13;
   put(cream,1.31*Math.cos(t),2.24+1.24*Math.sin(t),-.29,.302,.35,.32,-t);
  }
  put(iron,0,3.95,-.31,5.38,.74,.2);
  text(lettering('L’ A R B R E','#2d2726','#ff8243'),0,3.95,-.43,5.26,.69);
  for(const a of [-1,1]){
   put(iron,a*1.72,.44,-.64,.64,.97,.64);
   put(ivy,a*1.72,1.33,-.64,.46,.59,.46,0,0,crown);
   parasol(a*4.71,-1.65,wine);
  }
  for(const h of [1.73,4.85])for(const x of [2,5.87]){
   put(cream,-8.07,h,x,.19,1.79,1.41);put(glass,-8.18,h,x,.08,1.57,1.19);
  }
  obj(plane,lettering('CARREFOUR DE L’ARBRE'),d,11.36,3.31,7.7,.88,1,Math.PI,0,0,-8.22);
 }
 function church(obj,d){
  const {put,windowAt,endWindow}=site(obj,d,1,12);
  put(brick,0,4,5,21,10,9);
  for(const a of [-1,1])put(slate,0,10.64,5+a*2.38,21.8,.26,6.32,0,a*.61);
  for(let j=-4;j<=4;j++)windowAt(j*2.36,5,.46,.85,4.23);
  for(let i=0;i<11;i++)put(brick,0,9.12+i*.27,5,21,.29,9*(1-i/11));
  for(const z of [-10.54,10.54]){
   for(const x of [3.7,6.3])endWindow(z,5.21,x,1.23,4.02);
   endWindow(z,9.47,5,.9,1.47);
  }
  for(let j=-2;j<=2;j++){
   put(brick,j*4.72+1.18,3.54,.08,.56,7.92,.98);
   put(cream,j*4.72+1.18,7.54,.08,.67,.23,1.02);
  }
  put(brick,-8,8,2,5.38,17,5.36);
  // Belfry and clock faces on the two visible sides.
  for(const [x,r,m] of [[-.73,1.24,cream],[-.82,1.1,iron]]){
   put(m,-8,10.11,x,r,r,.14,0,0,disc);
   put(m,-10+x-.02,10.11,2,.14,r,r,0,0,faceClock);
  }
  put(gold,-8,10.47,-.92,.069,.76,.072);
  put(gold,-7.76,10.06,-.92,.58,.085,.072,.16);
  put(gold,-10.93,10.47,2,.07,.77,.07);
  put(gold,-10.93,10.11,2.24,.07,.08,.59);
  put(cream,-10.8,2,2,.36,4.2,2.81);
  put(iron,-11,1.86,2,.13,3.85,2.31);
  put(cream,-11.08,1.86,2,.06,3.85,.093);
  for(const y of [8,12,16.5])put(cream,-8,y,2,5.89,.36,5.9);
  for(const i of [-1,1]){
   put(black,-8+i,14.31,-.74,.81,2.52,.23);
   put(black,-10.77,14.31,2+i,.23,2.52,.81);
  }
  put(slate,-8,21,2,4.54,9.12,4.54,0,0,pyramid);
  put(iron,-8,26,2,.09,2.55,.09);put(iron,-8,26.43,2,1.11,.1,.1);
 }
 function cafe(obj,d,k,name,color){
  const {put,text,parasol,windowAt,endWindow}=site(obj,d,k,8);
  put(brick,0,2.7,3.6,11.8,7.8,7.2);
  for(const a of [-1,1])put(tile,0,7.76,3.6+a*1.8,12.32,.21,4.79,0,k*a*.61);
  for(let j=0;j<10;j++)put(brick,0,6.71+j*.238,3.6,11.8,.26,7.2*(1-j/10));
  for(const side of [-1,1]){
   const z=5.91*side;
   endWindow(z,7.47,3.6,.94,1.12);
   for(const x of [1.71,5.49])for(const y of [1.83,5.14])endWindow(z,y,x);
   put(red,side*4.1,9.04,3.6,.72,1.92,.72);
   put(cream,side*4.1,10.06,3.6,.91,.17,.91);
  }
  put(cream,0,3.32,3.6,11.94,.18,7.38);
  put(cream,0,-.29,-1.92,12.2,.83,4.23);
  for(let i=-2;i<=2;i++){
   windowAt(i*2.34,5.06,0,1.21,1.64);
   if(!i)doorway(obj,d,k*8,.125);
   else windowAt(i*2.34,1.62,0,1.83,2.63);
  }
  text(lettering(name,color),0,3.64,-.25,10.89,.84);
  for(let j=-11;j<=11;j++)put(j%2?wine:cream,j*.49,2.97,-.96,.49,.11,1.82,0,-k*.21);
  for(let i=-1;i<=1;i++)parasol(i*3.47,-2.61,i===0?gold:cream);
 }
 function entrance(obj,s){
  for(const k of [-1,1]){
   obj(box,brick,s,k*5.36,1.08,1.21,2.68,1.22);
   obj(box,cream,s,k*5.36,2.48,1.41,.2,1.41);
   for(let i=0;i<16;i++)obj(box,iron,s,k*(6+i*.21),1.16,.045,2.48,.055);
   for(const y of [.36,2.13])obj(box,iron,s,k*7.61,y,3.35,.07,.07);
  }
  obj(plane,lettering('TROUÉE D’ARENBERG','#254735'),s,6.87,2.32,4.21,.65,1,Math.PI,0,0,-.7);
 }
 function bridge(obj,d){
  for(const a of [-1,1]){
   for(const y of [4.57,5.24])obj(box,iron,d,0,y,15.46,.11,.29,0,0,0,1.94*a);
   for(let i=-7;i<=7;i++){
    obj(box,iron,d,i,4.9,.09,.69,.19,0,0,0,1.97*a);
    obj(box,iron,d,i+.45,4.91,.067,1.05,.08,0,.91*a,0,1.971*a);
   }
   for(const k of [-1,1]){
    for(let i=0;i<5;i++)obj(box,plinthStone,d,k*(4.97+.19*i),.32+i*.92,2.29,.087,4.47,0,0,0,a*.12);
    obj(box,iron,d,k*5.55,3.83,.21,2.31,.24,0,k*.73,0,a*1.69);
   }
  }
  for(let i=-7;i<=7;i++)obj(box,iron,d,i,4.51,.21,.17,3.99);
 }
 const plinthStone=mat('wornStone',0x89857a);
 return function section(obj,begin,end,ring){
  const mark=(d,fn)=>{if(d>=begin&&d<end)fn(obj,d)};
  if(c.end===259700||c.event.finish===259700){
   mark(c.at(164357),entrance);mark(c.at(164690),bridge);
   mark(c.at(244564),restaurant);
   for(let j=0;j<10;j++){
    const d=ring-326-j*16;
    mark(d,(o,s)=>{
     const {put,windowAt,text}=site(o,s,1,6.7);
     put(red,0,3.21,3.56,15.98,7.92,7.12);
     for(const a of [-1,1])put(slate,0,8.15,3.56+a*1.78,16,.18,4.54,0,a*.52);
     for(let i=-3;i<=3;i++){
      windowAt(i*2.19,5.44,0,1.07,1.88);
      if(!i)doorway(o,s,6.7);
      else windowAt(i*2.19,1.62,0,1.42,2.36);
     }
     put(cream,0,4.1,-.09,16,.16,.23);
     put(red,-5,9.14,3.62,.65,1.82,.66);
     if(j%3===0)text(lettering(j===0?'PARC DES SPORTS  →':'ROUBAIX','#184371'),0,3.53,-.22,5.27,.83);
    });
   }
  }else if(!c.event.italy){
   for(const f of c.event.features)if(f.name==='Oude Kwaremont'){
    const d=c.at(f.start+.48*(f.end-f.start));
    mark(d,church);
    mark(d-18,(o,s)=>cafe(o,s,-1,'IN DE ZON','#4b2925'));
    mark(d+3,(o,s)=>cafe(o,s,-1,'KWAREMONT','#473122'));
    mark(d+22,(o,s)=>cafe(o,s,1,'CAFÉ  •  DE RONDE','#2f493c'));
   }
  }
 };
}
