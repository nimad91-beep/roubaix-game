import * as T from 'three';
import {label,rng} from './art.js';

// Individual stems, leaves and petal fans share one draw per bed colour.
function border(seed,petals){
 const p=[],col=[],r=rng(seed);
 function tri(a,b,c,h){
  p.push(...a,...b,...c);
  const rgb=new T.Color(h).toArray();col.push(...rgb,...rgb,...rgb);
 }
 for(let i=0;i<172;i++){
  const x=r()-.5,z=r()-.5,y=.52+r()*.48;
  tri([x-.013,0,z],[x+.013,0,z],[x,y,z],0x528334);
  for(let k=0;k<5;k++){
   const a=k*1.257+z;
   const tip=(angle,rad,h)=>[x+rad*Math.sin(angle),y+h,z+.078*rad*Math.cos(angle)];
   tri([x,y,z],tip(a,.13,.084),tip(a+1.26,.14,.071),k%2?petals:petals.clone().multiplyScalar(.7+.24*r()));
   tri([x,y*.24,z],tip(a,.23,-.12),tip(a+.36,.18,-.34),0x467c32);
  }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));
 g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.computeVertexNormals();return g;
}
export function primavera({doorway,space,box,mat,stone,cream,white,dark,greenhouse,terra,rail,stud,lamp,cap,faces,blocks,cafe,stripes}){
 const pane=new T.PlaneGeometry();
 const gable=new T.BufferGeometry();
 gable.setAttribute('position',new T.Float32BufferAttribute([-.5,0,0,.5,0,0,0,1,0],3));
 gable.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,.5,.5],2));
 gable.computeVertexNormals();
 const stems=mat('florist',0xffffff,null,{vertexColors:true});
 const flowers=[0xff3763,0xffbd20,0xfff0ce,0xbd487e].map((c,i)=>border(37+i,new T.Color(c)));
 const terracotta=mat('planter',0x9b5032),red=mat('booth',0xb61927);
 const shaded=mat('kiosk',0x63878a,null,{metalness:.48,roughness:.18});
 for(const m of [terracotta,red,shaded])m.userData.liguria=true;
 const names=new Map();
 function sign(name,bg='#fff7e6',fg='#112739'){
  if(!names.has(name))names.set(name,mat('local'+name,0xffffff,label(name,bg,fg)));
  return names.get(name);
 }
 return function detail(obj,s,k,edge,inland,city,fans,plant,pitch,yaw,len){
  const front=x=>k*(edge+x);
  function put(m,x,y,z,w,h,d,tilt=0,rot=0,g=box){
   obj(g,m,s,front(x),y,w,h,d,0,tilt,rot,z);
  }
  function board(m,x,y,z,w,h,angle=Math.PI){
   obj(pane,m,s,front(x),y,w,h,1,angle,0,0,z);
  }
  const available=(x,r,d)=>space.place(s,front(x),0,r,d,Math.PI/2)===front(x);
  if(s<260700&&city&&!inland){
   // A continuous sea-facing walk with a stone cap, two rails and
   // recessed benches. Leave gaps in the furniture at dense barriers.
   obj(box,cream,s,front(4.5),-.24,5.63,.37,len+.18,yaw,0,pitch);
   obj(box,stone,s,front(6.88),-2.6,.59,5.6,len+.14,yaw,0,pitch);
   for(const h of [.46,.99])obj(box,dark,s,front(6.88),h,.052,.059,len+.2,yaw,0,pitch);
   put(dark,6.88,.5,0,.082,1.08,.082);
   if(s%20===0){
    plant(front(5.35),8.1+Math.sin(s),1);
    put(dark,6.38,1.87,1.28,.087,3.98,.087);
    put(lamp,6.38,3.96,1.28,.23,.26,.23,0,0,stud);
   }else if(!fans&&s%12===0){
    for(let i=0;i<5;i++)put(terracotta,5.17+.115*i,.43,0,.099,.063,2.14);
    for(const z of [-.8,.8])put(dark,5.43,.19,z,.51,.51,.087);
    put(terracotta,5.12,.73,0,.09,.38,2.12);
   }
   return true;
  }
  if(s>=260780&&s<266144&&inland&&s%120<84){
   if(s%12!==4)return true;
   if(!available(9.4,6.4,6.3))return false;
   // Two pitched spans set into the hillside. Greenhouse frame and
   // flower terraces are separate from the reflective glass.
   put(stone,9.5,-1,0,12.58,5.5,12.06);
   for(let j=0;j<2;j++){
    const x=8.5+j*4.68;
    put(greenhouse,x,3.12,0,4.59,2.76,11.67);
    for(const a of [-1,1]){
     put(greenhouse,x+a*1.16,4.99,0,2.55,.09,11.86,k*a*.414);
     for(let q=-3;q<=3;q++)put(white,x+a*1.16,5.07,q*1.94,2.58,.075,.061,k*a*.414);
    }
    for(const z of [-5.838,5.838]){
     put(greenhouse,x,4.49,z,4.62,1.02,1,0,0,gable);
     put(dark,x,4.95,z,.054,.99,.065);
     put(white,x,4.5,z,4.63,.085,.078);
    }
    put(white,x,5.57,0,.14,.116,11.94);
    // Raised vent panes along alternating bays.
    for(const z of [-3.88,1.94]){
     put(greenhouse,x-.58,5.49,z,1.22,.058,1.83,.082*k);
     put(white,x-1.18,5.42,z,.055,.06,1.84);
    }
   }
   for(let i=-3;i<=3;i++)put(white,6.14,3.14,i*1.94,.09,2.81,.074);
   for(let i=0;i<3;i++){
    const x=3.93+i*.78;
    put(terracotta,x,1.68+.21*i,0,.79,.43+.39*i,11.92);
    put(stems,x,1.88+.4*i,0,.68,.69,11.74,0,0,flowers[(i+Math.floor(s/12))%4]);
   }
   return true;
  }
  if(Math.abs(s-282400)<18&&k===1){
   put(stone,5.33,-1.23,0,6.11,2.47,4.2,0,pitch);
   if(s===282404&&available(10,4.7,6)){
    put(stone,10,-1,0,9,5.5,12);
    put(faces,10,5.92,0,8.96,8.34,11.9,0,0,blocks[1]);
    put(terra,10,11.04,0,9.37,2.14,12.34,0,0,cap);
    doorway(obj,s,front(5.52),1.75,.78);
    put(cream,5.31,4.52,0,.54,.23,12);
    put(cream,5.21,3.98,0,1.16,.13,7.44,0,-.24);
    board(sign('BAR  •  POGGIO','#274332','#fffbe1'),4.98,4.52,0,5.2,.72,k*Math.PI/2);
   }
   if(s===282396){
    const x=3.24;
    put(stone,4.8,.69,0,.51,1.39,12.2);
    put(shaded,x,1.23,0,1.12,2.42,1.12);
    for(const a of [-1,1])for(const b of [-1,1])put(white,x+a*.56,1.29,b*.56,.058,2.59,.058);
    put(red,x,2.48,0,1.23,.31,1.23);put(white,x,2.69,0,1.28,.104,1.28);
    put(red,x-.585,.38,0,.062,.76,1.09);
    board(sign('TELEFONO','#ad1923','#ffffff'),x,2.48,-.623,1.17,.23);
    put(dark,x,3.29,0,.083,1.19,.083);
    put(cream,x,3.79,0,.43,.43,.12,0,0,stud);
    put(red,x,3.79,-.127,.53,.13,.04,0,.42);
    plant(front(5.35),8.7,1);
   }
   if(s===282392||s===282412)plant(front(7.7),6.43,0);
   if(s===282388){
    for(const a of [-1,1])put(rail,2.82+a*.84,1.33,0,.068,2.79,.069);
    put(dark,2.82,2.75,0,2.82,.91,.107);
    board(sign('POGGIO'),2.82,2.86,-.064,2.71,.56);
    board(sign('DI SANREMO'),2.82,2.46,-.064,2.71,.28);
   }
   return true;
  }
  if(s>282520&&s<285695&&s%48<24){
   const x=9.16;
   if(s%48===12&&available(x,5.46,6.74)){
    const h=6.9+Math.cos(s)*1.12;
    put(stone,x,-1.52,0,8.48,5.78,11.4);
    put(faces,x,1.28+h/2,0,7.89,h,10.15,0,0,blocks[(s/12)%4]);
    put(terra,x,h+2.42,0,8.69,2.36,11.17,0,0,cap);
    doorway(obj,s,front(x-3.945),1.38,.88);
    put(cream,x-4.38,3.92,0,1.34,.23,8.79);
    for(let i=-9;i<=9;i++)put(dark,x-5,4.48,i*.47,.055,1.08,.055);
    put(dark,x-5,5.05,0,.095,.08,8.55);
    for(const a of [-1,1]){
     put(cream,x-4.96,2.59,a*3.93,.23,2.67,.24);
     put(terracotta,x-4.37,4.19,a*2,.51,.47,2.09);
     put(stems,x-4.37,4.36,a*2,.43,.49,2.08,0,0,flowers[a+1]);
    }
   }else if(s%48===4||s%48===20)plant(front(5.73),8.62,2);
   else if(s%48===12)return false;
   return true;
  }
  if(s>=287640&&s<288064&&s%12===0&&available(8.13,5.2,6)){
   const h=14.42+1.81*Math.sin(s*.42);
   put(faces,8.13,h/2-.17,0,8.64,h,11.96,0,0,blocks[(s/12+4+k)%4]);
   put(cream,8.13,h-.08,0,9.32,.42,12);
   put(terra,8.13,h+1.24,0,9.53,2.45,12.17,0,0,cap);
   put(cream,3.57,4.17,0,.86,.27,12);
   // Three glazed bays with transoms, awning braces and occasional
   // hanging baskets. Shop fronts face inwards from both pavements.
   doorway(obj,s,front(3.58),0,.907);
   board(cafe,3.58,1.89,0,11.82,3.78,k*Math.PI/2);
   const fabric=stripes[Math.abs(s/12+k)%2];
   if((s/12+k)%3!==0){
    for(let i=-9;i<=9;i++){
     const colour=i%2?fabric:cream;
     put(colour,2.93,3.04,i*.603,1.28,.071,.604,-.26*k);
     put(colour,2.33,2.77,i*.603,.054,.23,.604);
    }
   }
   for(const z of [-4,0,4]){
    put(shaded,3.73,1.84,z,.26,3.8,3.76);
    put(cream,3.46,1.89,z-1.82,.61,4,.34);
    put(dark,3.54,2.51,z,.077,.091,3.73);
    for(const side of [-1,1])put(dark,3.54,1.51,z+side*.96,.096,3.06,.062);
    if((s/12+z+k)%3===0){
     put(terracotta,2.91,h*.68+.71,z,.28,.3,1.73);
     put(stems,2.91,h*.68+.8,z,.29,.45,1.62,0,0,flowers[Math.abs(z+k)%4]);
    }
    put(cream,3.42,h*.68,z,.92,.16,3.38);
    for(const side of [-1,1]){
     put(dark,3.39,h*.68+1,z+side*1.56,.86,.08,.07);
     put(dark,3.39,h*.68+.51,z+side*1.56,.055,.99,.055);
     put(cream,3.54,h*.68-.25,z+side*1.21,.59,.37,.22);
    }
    for(let i=-4;i<=4;i++)put(dark,2.99,h*.68+.51,z+i*.39,.062,1,.05);
    put(dark,2.99,h*.68+1,z,.082,.08,3.41);
   }
   const name=['VIA ROMA','FIORI','CAFFÈ','GELATERIA','SANREMO','PASTICCERIA'][(s/12+k+6)%6];
   board(sign(name,['#243b43','#6a2421','#27513b'][Math.abs(s/12+k)%3],'#ffdfa0'),3.49,3.62,0,8.66,.77,k*Math.PI/2);
   return true;
  }
  return false;
 };
}
