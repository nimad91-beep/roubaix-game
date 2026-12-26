import * as T from 'three';
import {paris} from './events.js';
import {clamp} from './sim.js';
import {art,label,rng} from './art.js';

const tau=2*Math.PI;
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const mix=(a,b,t)=>a+(b-a)*t;
const V=T.Vector3;
export function path(c){
 const {heading,slope,track}=c.event;
 const start=Math.floor(c.at(c.start))-160,ring=c.at(track);
 let x=0,y=0,z=0,a=-heading(c.start),h=0;
 const pts=[];
 for(let i=start;i<c.goal+320;i++){
  const m=c.metres(i),d=i-ring;
  // Bound corner radius where the express mode compresses many GPS turns.
  if(d<0){
   const wanted=-heading(m+12);
   a+=clamp(wrap(wanted-a)*.078,-.048,.048);
   h=m>track-60?0:mix(h,slope(m),.08);
  }else{
   const lap=Math.floor(d)%250;
   if(lap>=45&&lap<195)a+=Math.PI/150;
   h=0;
  }
  let bend=0;
  if(c.event===paris&&m>164300&&m<164400) bend=.57*Math.sin(tau*(m-164300)/100);
  if(m>164400&&m<166700)bend=0;
  const ang=a+bend;
  pts.push([x,y,z,ang]);
  x+=Math.sin(ang);y+=h;z+=Math.cos(ang);
 }
 return (s,l=0,up=0)=>{
  const t=clamp(s-start,0,pts.length-1.001),i=Math.floor(t),u=t-i,p=pts[i],q=pts[i+1];
  const a=mix(p[3],q[3],u),d=s-ring;
  const bank=d<0?0:Math.min(1,d/22)*(.05+.22*clamp((75-Math.abs(d%250-120))/26,0,1));
  return {a,bank,pos:new V(mix(p[0],q[0],u)-Math.cos(a)*l,mix(p[1],q[1],u)+up+(l+3.5)*bank,mix(p[2],q[2],u)+Math.sin(a)*l)};
 };
}
export function landscape(scene,c){
 const {track,sector,width,features:SECTORS}=c.event;
 const at=path(c),images=art(),chunks=new Map(),mats={},plane=new T.PlaneGeometry(),box=new T.BoxGeometry();
 function mat(id,color,map,extra={}){
  return mats[id]??=new T.MeshStandardMaterial({color,map:map||null,side:T.DoubleSide,...extra});
 }
 images.sky.repeat.x=-1;
 const sky=new T.Mesh(new T.SphereGeometry(390,40,24),new T.MeshBasicMaterial({map:images.sky,side:T.BackSide,fog:false}));
 scene.add(sky);
 const banner=t=>mats[t]||mat(t,0xffffff,label(t));
 const stone=mat('stone',0xfffafa,images.pave,{normalMap:images.relief,normalScale:new T.Vector2(.82,.82),roughness:.79});
 // Keep tracks pale and dirty the margins. Sample in road space to avoid
 // repeating the same colour variation at each texture seam.
 stone.onBeforeCompile=shader=>{
  shader.uniforms.seams={value:images.depth};shader.uniforms.dirt={value:images.earth};
  shader.fragmentShader='uniform sampler2D seams; uniform sampler2D dirt;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   vec2 st=vMapUv;
   float gap=1.-texture2D(seams,st).r;
   float x=abs(st.x-1.0);
   vec3 mud=texture2D(dirt,st*vec2(.55,.28)).rgb;
   float edge=smoothstep(.72,1.06,x+.075*sin(st.y*3.1));
   float dust=.065+.16*smoothstep(.21,.5,x)-.15*smoothstep(.65,.83,x);
   diffuseColor.rgb*=vec3(1.05,1.09,1.18)*(.68+mud.g*1.15);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.56,.47),dust*(1.-gap));
   diffuseColor.rgb=mix(diffuseColor.rgb,mud,clamp(.65*gap*gap+edge*.85,0.,1.));
  `);
 };
 const road=mat('road',0xfffdfa,images.road,{bumpMap:images.tarmac,bumpScale:.022});
 const trackMat=mat('track',0xffffff,images.concrete);
 const rail=mat('rail',0x999b97),white=mat('white',0xfffdf1),black=mat('black',0x202428);
 const trees=mat('tree',0xffffff,images.tree,{alphaTest:.41});
 const people=mat('crowd',0xffffff,images.crowd,{alphaTest:.46});
 const brick=mat('brick',0xffffff,images.house);
 const field=color=>mat('grass'+color,new T.Color(color).multiplyScalar(2.55),images.turf);
 const shoulder=mat('earth',0xe8dfce,images.earth);
 function make(n){
  const begin=n*40,end=begin+40,r=rng(n+895),group=new T.Group(),batches=new Map(),ribbons=new Map();
  function obj(geo,m,s,l,h,w,height,depth=1,angle=0,tilt=0){
   const {pos,a}=at(s,l,h),key=geo.id+'_'+m.id;
   if(!batches.has(key))batches.set(key,{geo,m,ms:[]});
   batches.get(key).ms.push(new T.Matrix4().compose(pos,new T.Quaternion().setFromEuler(new T.Euler(0,a+angle,tilt,'YXZ')),new V(w,height,depth)));
  }
  function strip(m,s,t,left,right,u,v,repeat=5,low=0,high=0,from=0,to=Math.max(1,Math.abs(right-left)/repeat)){
   if(!ribbons.has(m))ribbons.set(m,{p:[],uv:[],i:[]});
   const {p,uv,i}=ribbons.get(m),j=p.length/3;
   for(let [d,l,b] of [[s,left,right],[t,u,v]]){
    p.push(...at(d,l,low).pos.toArray(),...at(d,b,high).pos.toArray());
    uv.push(from,d/repeat,to,d/repeat);
   }
   i.push(j,j+1,j+2,j+2,j+1,j+3);
  }
  function arch(s,title,w){
   for(let k of [-1,1])obj(box,black,s,k*w/2,2,.22,4,.32);
   obj(plane,banner(title),s,0,4,w+.3,1);
  }
  const cuts=[begin,end,...SECTORS.flatMap(s=>[c.at(s.start),c.at(s.end)]),c.at(track)].filter(s=>s>=begin&&s<=end);
  for(let i=begin+2;i<end;i+=2)cuts.push(i);
  cuts.sort((a,b)=>a-b);
  for(let j=1;j<cuts.length;j++){
   const s=cuts[j-1],t=cuts[j];if(t-s<.0001)continue;
   const m=c.metres((s+t)/2),sec=sector(m),stadium=m>=track;
   const a=width(c.metres(s))/2,b=width(c.metres(t))/2;
   if(!stadium&&sec?.stars){
    for(let i=0;i<8;i++){
     const x=i/4-1,y=x+.25;
     strip(stone,s,t,x*a,y*a,x*b,y*b,1.48,-.045*x*x,-.045*y*y,i/4,i/4+.25);
    }
   }else strip(stadium?trackMat:road,s,t,-a,a,-b,b,9);
   for(let k of [-1,1]){
    strip(shoulder,s,t,k*a,k*(a+.44),k*b,k*(b+.44),2,sec?.stars?-.045:0,-.05,0,.24);
    const edge=stadium?12:9;
    strip(field(stadium?0x719454:0x86a143),s,t,k*(a+.44),k*edge,k*(b+.44),k*edge,7,-.05,-.28);
    if(stadium&&k<0){
     strip(field(0x77975a),s,t,-12,-62,-12,-62,9,-.28,-.35);
    }
    if(!stadium){
     const shade=[0xb8c656,0xacc562,0xffe128,0xad8157,0x90b766][Math.abs(Math.floor(m/320)+k*17)%5];
     strip(field(shade),s,t,k*edge,k*115,k*edge,k*115,16,-.28,-2.3);
    }
   }
  }
  for(let s=begin;s<end;s+=4){
   const m=c.metres(s),sec=sector(m),stadium=m>=track,edge=width(m)/2;
   const forest=c.event===paris&&m>164190&&m<166850,city=(c.event!==paris&&m>225450&&m<225760)||m<1600||m>c.event.finish-4700||(!sec&&m%8700<510);
   if(c.event!==paris&&m>=225600&&m<226200){
    for(const side of [-1,1]){
     obj(box,field(0x415427),s,side*3.4,.51,1.22,1.1+r()*.65,4.2);
     if(r()<.45)obj(plane,trees,s,side*5,4.62,8,10,1,1.2);
    }
   }
   const fans=stadium||forest||sec&&(m-sec.start<140||sec.end-m<120||Math.sin(m*.031)>.58)||city;
   for(let k of [-1,1]){
    if(stadium&&k<0)continue;
    if(fans){
     const l=k*(edge+.51);
     if(!stadium){
      for(let y of [.23,1.08])obj(box,rail,s,l,y,.05,.06,4.15);
      for(let i=-2;i<2;i+=.29)obj(box,rail,s+i,l,.62,.026,.92,.026);
     }else obj(plane,banner('ROUBAIX    ◆    HAUTS-DE-FRANCE'),s,l,.52,4.1,1,1,Math.PI/2);
     if(s%8===0){
      obj(plane,people,s,l+k*.66,.93,8.35,2.04,1,Math.PI/2);
      if(stadium)obj(plane,people,s,l+1.5,1.64,8.3,2.2,1,Math.PI/2);
     }
     if(r()<.105){
      obj(box,black,s,l+k*.93,1.75,.035,3.8,.035);
      const colors=c.event===paris&&r()<.5?[0x173b87,0xffffff,0xdf2836]:[0x181818,0xffd433,0xdf2836];
      colors.forEach((v,i)=>obj(plane,mat('flag'+v,v),s,l+k*(1.15+i*.39),3.37,.405,.78,1,.22,.07));
     }
    }
    if(!stadium&&city&&s%8===0){
     const height=5.9+r()*2;
     obj(box,brick,s,k*10,height/2-.2,7,height,7.86);
     obj(box,black,s,k*10,height,7.5,.46,8);
     obj(box,brick,s+2,k*9,height+.66,.65,1.45,.64);
    }else if(!stadium&&(forest||r()<.12)){
     const count=forest?3:1;
     for(let q=0;q<count;q++){
      const l=k*(forest?5+q*5+r()*3:7+r()*28),h=9+r()*10;
      obj(plane,trees,s+r()*3,l,h/2-.45,h*.95,h,1,(r()-.5)*1.6);
     }
    }
    if(!city&&!stadium&&s%8===0){
     const height=9+r()*10;
     obj(plane,trees,s,k*(54+r()*43),height/2-2,height,height,1,Math.PI/2);
    }
   }
   if(stadium&&s%8===0){
    obj(box,mat('stands',0x435467),s,8,.35,5,1,8.3);
    obj(plane,people,s,7,1.82,8.4,2.4,1,Math.PI/2);
    obj(plane,trees,s,17,3+r()*2,16,9+r()*5,1,Math.PI/2);
   }
  }
  for(const sec of SECTORS){
   const s=c.at(sec.start)-3;
   if(s>=begin&&s<end)arch(s,'N° '+sec.num+'    '+sec.name.toUpperCase()+'    '+'★'.repeat(sec.stars),6.4);
  }
  if(c.event!==paris){
   const sign=c.at(225700);
   if(sign>=begin&&sign<end){
    const yellow=mat('kop',0xffffff,label('KOPPENBERG   500 m   /   MAX 22%','#ffdc25','#111820'));
    obj(box,black,sign,-2.8,1,.08,2,.08);
    obj(plane,yellow,sign,-2.8,1.84,2.4,.47,1,-.15);
   }
  }else{
   const mill=c.at(226650);
   if(mill>=begin&&mill<end){
    obj(box,brick,mill,14,4.5,6,9,6);
    obj(box,black,mill,14,9.3,6.6,.7,6.6);
    for(const a of [.55,.55+Math.PI/2]){
     obj(box,white,mill-3.3,14,8,.56,13,.12,0,a);
     obj(box,black,mill-3.4,14,8,.13,13,.12,0,a);
    }
   }
  }
  if(begin<=0&&end>0)arch(0,c.event===paris?'COMPIÈGNE   /   DÉPART':'ANTWERPEN   /   START',8);
  if(c.end===259700&&c.goal-500>=begin&&c.goal-500<end){
   arch(c.goal-500,'ROUBAIX     /     CLOCHE',8);
   obj(box,white,c.goal-500,0,.03,7,.035,.28,0,-at(c.goal-500).bank);
  }
  const line=c.goal;
  if(line>=begin&&line<end){
   arch(line,c.end===259700?'ROUBAIX     /     ARRIVÉE':c.end===270800?'OUDENAARDE    /    FINISH':'FINISH',8);
   obj(box,white,line,0,.03,7,.035,.28,0,-at(line).bank);
  }
  for(const [m,{p,uv,i}] of ribbons){
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(i);g.computeVertexNormals();
   const mesh=new T.Mesh(g,m);mesh.receiveShadow=true;group.add(mesh);
  }
  for(const {geo,m,ms} of batches.values()){
   const mesh=new T.InstancedMesh(geo,m,ms.length);ms.forEach((a,i)=>mesh.setMatrixAt(i,a));
   mesh.castShadow=m===trees||m===brick||m===people;group.add(mesh);
  }
  scene.add(group);chunks.set(n,group);
 }
 function update(s,cam){
  sky.position.copy(cam.position);sky.position.y-=8;sky.rotation.y=.72;
  const n=Math.floor(s/40);
  for(let j=n-1;j<=n+6;j++)if(!chunks.has(j))make(j);
  for(const [j,g] of chunks)if(j<n-1||j>n+6){
   scene.remove(g);g.children.forEach(o=>o.isInstancedMesh?o.dispose():o.geometry.dispose());chunks.delete(j);
  }
 }
 return {update,at,images};
}
