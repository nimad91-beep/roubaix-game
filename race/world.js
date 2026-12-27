import {chips,vergeMaterial} from './shoulder.js';
import {barrier,galvanized,bunting} from './barrier.js';
import {climate,surface} from './weather.js';
import {plot,farms} from './farms.js';
import {spring} from './spring.js';
import {spectators,verge,branchwork,meadow,camper} from './roadside.js';
import * as T from 'three';
import {paris} from './events.js';
import {clamp} from './sim.js';
import {art,label,rng} from './art.js';

const tau=2*Math.PI;
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const mix=(a,b,t)=>a+(b-a)*t;
const V=T.Vector3;
// Shared by the road mesh and the two tyre contacts. The displacement
// texture adds sub-stone relief on top of this continuous profile.
export function pavingHeight(d,l,half){
 const x=l/half;
 const rut=.012*Math.sin(6*x)**2*(.64+.36*Math.sin(2.17*d));
 const rough=.007*x*x*Math.sin(l*18.1+d*11.7);
 return -.05*x*x-rut+rough;
}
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
  
  const ang=a+bend;
  pts.push([x,y,z,ang]);
  x+=Math.sin(ang);y+=h;z+=Math.cos(ang);
 }
 return (s,l=0,up=0)=>{
  const t=clamp(s-start,0,pts.length-1.001),i=Math.floor(t),u=t-i,p=pts[i],q=pts[i+1];
  const a=mix(p[3],q[3],u),d=s-ring;
  const bank=d<0?0:Math.min(1,d/22)*(.05+.22*clamp((75-Math.abs(d%250-120))/26,0,1));
  return {a,bank,pos:new V(mix(p[0],q[0],u)-Math.cos(a)*l,mix(p[1],q[1],u)+up+clamp(l+3.5,0,7)*bank,mix(p[2],q[2],u)+Math.sin(a)*l)};
 };
}
export function landscape(scene,c){
 const {track,sector,width,features:SECTORS}=c.event;
 const at=path(c),images=art(),chunks=new Map(),mats={},plane=new T.PlaneGeometry(),box=new T.BoxGeometry();
 function mat(id,color,map,extra={}){
  return mats[id]??=new T.MeshStandardMaterial({color,map:map||null,side:T.DoubleSide,...extra});
 }
 const air=climate();
 images.sky.repeat.x=-1;
 images.wall.repeat.set(4.5,4.7);images.roof.repeat.set(2.6,2.1);
 images.bark.repeat.set(.92,3.8);
 const sky=new T.Mesh(new T.SphereGeometry(390,40,24),new T.MeshBasicMaterial({map:images.sky,side:T.BackSide,fog:false}));
 sky.material.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,air,{day:{value:images.day}});
  shader.fragmentShader='uniform sampler2D day; uniform float skyMix,elapsed;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   vec2 drift=vec2(.00062*elapsed,0.);
   vec3 fair=texture2D(day,vMapUv+drift+vec2(.17,.019)).rgb;
   vec3 storm=texture2D(map,vMapUv+drift).rgb*.83;
   vec3 horizon=mix(vec3(.79,.81,.76),vec3(.39,.45,.51),skyMix);
   diffuseColor.rgb=mix(horizon,mix(fair,storm,skyMix),smoothstep(.505,.574,vMapUv.y));
  `);
 };
 scene.add(sky);
 const banner=t=>mats[t]||mat(t,0xffffff,label(t));
 const stone=mat('stone',0xfffefb,images.pave,{displacementMap:images.depth,displacementScale:.042,displacementBias:-.024,normalMap:images.relief,normalScale:new T.Vector2(.82,.82),roughness:.79});
 // Keep tracks pale and dirty the margins. Sample in road space to avoid
 // repeating the same colour variation at each texture seam.
 stone.onBeforeCompile=shader=>{
  shader.uniforms.moss={value:images.leafy_grass};
  shader.vertexShader='attribute float rural; varying float meadow;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n meadow=rural;');
  shader.uniforms.seams={value:images.depth};shader.uniforms.dirt={value:images.earth};
  shader.fragmentShader='varying float meadow; uniform sampler2D moss,seams; uniform sampler2D dirt;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   vec2 st=vMapUv;
   float gap=1.-texture2D(seams,st).r;
   float x=abs(st.x-1.0);
   vec3 mud=texture2D(dirt,st*vec2(.55,.28)).rgb;
   float edge=smoothstep(.72,1.06,x+.075*sin(st.y*3.1));
   float drift=.035*sin(st.y*2.35)+.12*(mud.g-.12);
   float tracks=1.-smoothstep(.105,.41,abs(x-.49+drift));
   float dust=.17+.09*smoothstep(.21,.49,x)-.13*smoothstep(.65,.87,x);
   diffuseColor.rgb*=vec3(1.05,1.09,1.18)*(1.02+mud.g*.95);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.56,.47),dust*(1.-gap));
   diffuseColor.rgb=mix(diffuseColor.rgb,mud,clamp(.32*gap*gap+edge*.78,0.,1.));
   float wear=tracks*(.28+.28*meadow+.44*mud.g)*(1.-gap*.75);
   vec3 chalk=vec3(.66,.606,.515);
   diffuseColor.rgb=mix(diffuseColor.rgb,chalk,wear);
   float crown=1.-smoothstep(.015,.19,abs(st.x-1.+drift));
   float weeds=smoothstep(.39,.8,gap+.42*mud.r)*(edge+crown*.54);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.106,.145,.041),min(.9,weeds));
   vec3 mossColor=texture2D(moss,st*vec2(2.8,1.3)).rgb;
   float broken=.47+.24*sin(st.y*4.68)+.17*sin(st.y*10.51)+1.4*mossColor.g;
   float tufts=smoothstep(.23,.71,crown*(.26+gap+mud.r*1.7)*broken);
   diffuseColor.rgb=mix(diffuseColor.rgb,mossColor*vec3(.69,.86,.37),tufts*meadow*.93);
   diffuseColor.rgb*=1.05+.77*mud.g;
  `);
 };
 const road=mat('road',0xfffdfa,images.road,{bumpMap:images.tarmac,bumpScale:.022});
 surface(stone,images,air,true);surface(road,images,air,false);
 const trackMat=mat('track',0xffffff,images.concrete);
 const flags=[bunting([0x171719,0xf4cb18,0xc5272d]),bunting([0x1e4181,0xf9f8ed,0xd02836])];
 const cloth=mat('cloth',0xffffff,null,{vertexColors:true});
 const panel=barrier(),distantPanel=barrier(true),zinc=galvanized();
 const rail=mat('rail',0x999b97),white=mat('white',0xfffdf1),black=mat('black',0x202428);
 const {trees,boughs,viewers,stands}=spring(images);
 const crowds=[3,46].map(seed=>spectators(seed));
 const background=spectators(223,true);
 const people=mat('people',0xffffff,null,{vertexColors:true,side:T.FrontSide});
 const branch=branchwork(),trunk=new T.CylinderGeometry(.61,1,1,8);
 const foliage=mat('crown',0xb6cf93,images.crown,{alphaTest:.47});
 const leaves=mat('leaves',0xb4cd8a,images.crown,{alphaTest:.38});
 const wood=mat('wood',0x948e87,images.bark);
 const tufts=[meadow(330),meadow(112),meadow(222)],van=camper();
 const rape=verge(83,true);
 const blade=new T.MeshBasicMaterial({color:0xadc28c,side:T.DoubleSide,vertexColors:true});
 const brick=mat('brick',0xffffff,images.wall);
 const slab=mat('slab',0xa19888),glass=mat('glass',0x3c4651),cream=mat('cream',0xf3ecd2);
 const roof=mat('roof',0x8e8380,images.roof);
 const slate=mat('slate',0x4c5560);
 const plinth=mat('plinth',0x726556);
 const hedge=mat('hedge',0x50602c,images.grass);
 const pole=mat('pole',0x635746);
 const tower=new T.CylinderGeometry(.76,1,1,22);
 const cone=new T.ConeGeometry(1,1,20);
 const field=color=>mat('grass'+color,new T.Color(color).multiplyScalar(2.4),images.turf);
 const fieldBand=farms(images);
 const rows=mat('rows',0xe8fbd4,images.leafy_grass,{vertexColors:true,normalMap:images.leafy_grassN,normalScale:new T.Vector2(.55,.55)});
 const wire=mat('wire',0x64594c);
 const rubble=chips(),margin=vergeMaterial(images,air);
 const shoulder=mat('earth',0xe8dfce,images.earth);
 function make(n){
  const begin=n*40,end=begin+40,r=rng(n+895),group=new T.Group(),batches=new Map(),ribbons=new Map();
  function obj(geo,m,s,l,h,w,height,depth=1,angle=0,tilt=0,pitch=0){
   const {pos,a}=at(s,l,h),key=geo.id+'_'+m.id;
   if(!batches.has(key))batches.set(key,{geo,m,ms:[]});
   batches.get(key).ms.push(new T.Matrix4().compose(pos,new T.Quaternion().setFromEuler(new T.Euler(pitch,a+angle,tilt,'YXZ')),new V(w,height,depth)));
  }
  const plants=rng(113*n+251);
  const variants=rng(n*3187+9819);
  function sapling(s,l,h,angle,kind=0){
   const w=[.54,.285,.78][kind]*h;
   const col=boughs[Math.floor(variants()*3)];
   obj(trees[kind],col,s,l,h/2-.63,w,h,1,angle);
   obj(trees[kind],col,s,l,h/2-.63,w*.92,h,1,angle+Math.PI*.5);
  }
  function fansAt(s,l,k,y,grand=false){
   const pitch=k*Math.PI/2;
   const first=Math.abs(Math.floor(s/4)+k*5+(grand?3:0))%4;
   if(!grand&&variants()<.16)obj(crowds[first%2],people,s,l+k*.48,y,.98,.98,1,pitch);
   const count=2;
   for(let j=0;j<count;j++){
    const row=(first+j*2+Math.floor(variants()*2))%4;
    const h=(grand?1.73:1.72)+variants()*.24;
    const d=s+(j-.5)*2+(variants()-.5)*.11;
    const mat=stands[Math.floor(variants()*stands.length)];
    obj(viewers[row][Math.sin(s*27+j+k)>.0?0:1],mat,d,l+k*(grand?.1:-.038),y+h/2-.03,2.38,h,1,pitch+k*(variants()-.5)*.064);
   }
  }
  function oak(s,l,h){
   const w=.4*h,theta=r()*3;
   obj(trunk,wood,s,l,h*.228-.4,h*.014,h*.49,h*.015,theta,.014*(r()-.5));
   obj(branch,people,s,l,-.28,w*.65,h*.66,w*.65,theta);
   for(let axis=0;axis<2;axis++){
    const angle=theta+axis*1.57;
    obj(trees[axis===0&&Math.cos(s*4)>.16?0:2],boughs[axis===0&&Math.sin(s)>.42?0:1+axis],s,l,h*.5-.47,h*(.45+r()*.12),h,1,angle);
   }
  }
  function building(s,k,l,height,style,pub=false){
   const half=pub?4.65:3.37,front=l-half;
   const face=style===0?cream:style===1?mat('red',0xc58a7a,images.wall):brick;
   const cap=style%2?roof:slate;
   if(style===1||pub){
    for(const k2 of [-1,1]){
     obj(box,brick,s+k2*2.51,k*(front+.94),height+.41,1.92,1.49,1.88);
     obj(box,cream,s+k2*2.51,k*(front-.06),height+.51,.097,1.24,1.15);
     obj(box,glass,s+k2*2.51,k*(front-.13),height+.51,.073,1.09,.92);
     obj(box,slate,s+k2*2.51,k*(front+.89),height+1.23,2.38,.21,2.26);
    }
   }
   obj(box,face,s,k*l,height*.5-.23,half*2,height+.38,7.94);
   obj(box,plinth,s,k*front,.29,.15,.65,7.98);
   obj(box,cream,s,k*front,height-.24,.29,.18,8);
   for(const side of [-1,1]){
    obj(box,cap,s,k*(l+side*half*.5),height+.92,Math.hypot(half,2)+.45,.17,8.14,0,k*side*Math.atan(2/half));
   }
   for(let i=0;i<8;i++)obj(box,face,s,k*l,height+i*.245,half*(2-i*.25),.26,7.92);
   obj(box,face,s-2.7,k*(l+.56),height+1.97,.78,1.71,.78);
   obj(box,plinth,s-2.7,k*(l+.56),height+2.84,.93,.14,.93);
   obj(box,slate,s-3.85,k*(front-.1),height/2,.095,height,.1);
   // Eaves, gutter, terra cotta flues, stone courses.
   obj(box,slate,s,k*(front-.22),height-.14,.13,.14,8.17);
   obj(box,cap,s,k*l,height+1.94,.27,.15,8.15);
   for(const z of [-.21,.21])obj(tower,mat('flue',0x90412b),s-2.7+z,k*(l+.56),height+3.06,.124,.41,.124);
   const shutter=mat('shutter'+style,[0x485749,0x4d635e,0x5c3231,0x344c65][style%4]);
   const count=height>7.5?3:2;
   for(let j=1;j<count;j++)obj(box,plinth,s,k*(front-.03),.33+j*(height-3.25)/(count-1),.115,.092,7.94);
   for(let j=0;j<count;j++){
    for(let i=-1;i<=1;i++){
     const d=s+i*2.52,door=i===0&&j===0;
     const y=door?1.29:1.75+j*(height-3.25)/(count-1),h=door?2.54:1.52;
     obj(box,cream,d,k*(front-.036),y,.135,h+.23,1.43);
     obj(box,door?mat('door',0x293f3c):glass,d,k*(front-.114),y,.079,h,1.19);
     obj(box,cream,d,k*(front-.156),y+.26,.069,.057,1.25);
     if(door){
      obj(box,glass,d,k*(front-.16),2.16,.045,.58,.96);
      for(const z of [-.26,.26])for(const h of [.46,1.22])
       obj(box,shutter,d+z,k*(front-.16),h,.066,.61,.41);
      obj(box,cream,d+.46,k*(front-.2),.99,.093,.05,.17);
      obj(box,slab,d,k*(front-.27),.06,.55,.13,1.59);
     }else{
      obj(box,cream,d,k*(front-.154),y,.071,h,.057);
      obj(box,slab,d,k*(front-.155),y-h/2-.078,.34,.118,1.52);
      if(style%2===0)for(let sign of [-1,1]){
       obj(box,shutter,d+sign*.94,k*(front-.15),y,.084,h,.4);
       for(const dy of [-.51,.51])obj(box,slate,d+sign*.94,k*(front-.205),y+dy,.044,.055,.4);
      }
     }
    }
   }
   if(pub)obj(plane,banner("L’ARBRE     •     RESTAURANT"),s,k*(front-.23),3.12,6.5,.78,1,k*Math.PI/2);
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
  // Sample the measured stone height at sub-stone intervals, separately
  // from the low-resolution field mesh. UVs remain continuous across chunks.
  function paving(s,t,a,b){
   if(!ribbons.has(stone))ribbons.set(stone,{p:[],uv:[],i:[]});
   const data=ribbons.get(stone),{p,uv,i}=data;
   data.rural??=[];
   const across=72,along=Math.ceil((t-s)*22);
   for(let row=0;row<=along;row++){
    const v=row/along,d=mix(s,t,v),half=mix(a,b,v);
    const {pos,a:turn}=at(d);
    const sin=Math.sin(turn),cos=Math.cos(turn);
    const m=c.metres(d);
    const rural=c.event===paris&&m>184000&&m<252900 ? 1:0;
    for(let j=0;j<=across;j++){
     const x=2*j/across-1,l=x*half,base=p.length/3;
     data.rural.push(rural);
     p.push(pos.x-l*cos,pos.y+pavingHeight(d,l,half),pos.z+l*sin);
     uv.push(1+x,d/1.49);
     if(j&&row)i.push(base-across-2,base-across-1,base,base-across-2,base,base-1);
    }
   }
  }
  function arch(s,title,w){
   for(let k of [-1,1])obj(box,black,s,k*w/2,2,.22,4,.32);
   obj(plane,banner(title),s,0,4,w+.3,1,1,Math.PI);
   if(title.includes('ROUBAIX')){
    for(const k of [-1,1]){
     obj(box,white,s,k*w/2,1.89,.5,3.78,.53);
     obj(box,slate,s,k*w/2,4.94,.76,.76,.56,0,.785);
     for(const y of [.53,1.65,2.77])obj(box,mat('navy',0x16385f),s,k*w/2,y,.51,.5,.56);
    }
   }
  }
  const cuts=[begin,end,...SECTORS.flatMap(s=>[c.at(s.start),c.at(s.end)]),c.at(track)].filter(s=>s>=begin&&s<=end);
  for(let i=begin+2;i<end;i+=2)cuts.push(i);
  cuts.sort((a,b)=>a-b);
  for(let j=1;j<cuts.length;j++){
   const s=cuts[j-1],t=cuts[j];if(t-s<.0001)continue;
   const m=c.metres((s+t)/2),sec=sector(m),stadium=m>=track;
   const a=width(c.metres(s))/2,b=width(c.metres(t))/2;
   if(!stadium&&sec?.stars){
    paving(s,t,a,b);
   }else strip(stadium?trackMat:road,s,t,-a,a,-b,b,9);
   for(let k of [-1,1]){
    // Underlap the displaced outer stones so daylight cannot leak through the verge.
    if(sec?.stars)strip(shoulder,s,t,k*(a-.23),k*(a+.06),k*(b-.23),k*(b+.06),2,-.091,-.045,0,.15);
    strip(sec?.stars?margin:shoulder,s,t,k*a,k*(a+.44),k*b,k*(b+.44),2,sec?.stars?-.045:0,-.05,0,.24);
    const edge=stadium?12:9;
    if(stadium){
     strip(field(0x719454),s,t,k*(a+.44),k*edge,k*(b+.44),k*edge,7,-.05,-.28);
     if(k<0)strip(field(0x77975a),s,t,-12,-62,-12,-62,9,-.28,-.35);
    }else{
     // Use the same height function on both sides of each 40 m boundary.
     // Keep the road level independent of the surrounding drainage banks.
     if(!ribbons.has(rows))ribbons.set(rows,{p:[],uv:[],i:[],colors:[]});
     const data=ribbons.get(rows),lines=[];
     const stations=[0,.42,1.05,1.48,2.1,2.74,3.8,5.4,7,9,12,16,21,28,37,48,62,81,104,132];
     for(const [d,half] of [[s,a],[t,b]]){
      const bend=Math.abs(at(d+12).a-at(d-12).a);
      const far=1-.86*clamp((bend-.09)*3.3,0,1);
      const level=Math.sin(d*.061+1.9*k)*.11+.074*Math.cos(d*.17);
      const depth=.35+.26*Math.sin(d*.027+k)**2;
      const shape=[-.05,.01+level*.24,.041+level*.55,-.11,-depth,-.13,-.055+level,-.14+level,-.16+level];
      const swale=[0x8c9248,0x717e39,0x788e3e,0x617b34,0x423e22,0x49642b,0x82934a];
      const line=[];lines.push(line);
      for(let j=0;j<stations.length;j++){
       const x=stations[j],l=half+.44+Math.min(x,9)+Math.max(0,x-9)*far;
       const ripple=.58*Math.sin(d*.023+k+x*.104)+.41*Math.cos(d*.056-x*.12);
       const y=shape[j]??(-.19+level+clamp((x-8)/28,0,1)*(ripple*1.6-.015*x));
       const {pos}=at(d,k*l,y);
       if(x>=3.8)line.push({pos,d,x:l-half-.44});
       if(x>3.8)continue;
       data.p.push(...pos.toArray());
       data.uv.push(l/1.53,d/1.8);
       const col=new T.Color(swale[j]).multiplyScalar(3.43*(.94+.14*ripple+.08*Math.sin(2.9*x+d*.077)));
       data.colors.push(col.r,col.g,col.b);
       const h=data.p.length/3-1,n=7;
       if(d===t&&j)data.i.push(h-n-1,h-n,h-1,h-1,h-n,h);
      }
     }
     fieldBand(ribbons,plot((s+t)*.5,k,c),lines);
    }
   }
  }
  for(let s=begin;s<end;s+=4){
   const m=c.metres(s),sec=sector(m),stadium=m>=track,edge=width(m)/2;
   const forest=c.event===paris&&m>164190&&m<166850,city=(c.event!==paris&&m>225450&&m<225760)||m<1600||m>c.event.finish-4700||(!sec&&m%8700<510);
   if(c.event!==paris&&m>=225600&&m<226200){
    for(const side of [-1,1]){
     obj(box,field(0x415427),s,side*3.4,.51,1.22,1.1+r()*.65,4.2);
     if(r()<.45)sapling(s,side*5,10,1.2,0);
    }
   }
   if(sec?.stars&&c.event===paris&&m>184000&&m<252900&&Math.sin(s*1.72)>.04){
    obj(tufts[0],blade,s,.024*Math.sin(s),-.008,.21,.048,2.4);
   }
   const fans=stadium||forest||sec&&(m-sec.start<140||sec.end-m<120||Math.sin(m*.031)>.58)||city;
   for(let k of [-1,1]){
    if(stadium&&k<0)continue;
    if(fans){
     const l=k*(edge+.51);
     if(!stadium){
      for(const d of [s-1,s+1]){
       // Fit both ends to the actual verge, including flared sector entrances.
       const offset=x=>k*(edge+clamp(width(c.metres(x))*.5-edge,-.09,.09)+.52+.025*Math.sin(x*1.4+k));
       const p=at(d-1,offset(d-1)).pos,q=at(d+1,offset(d+1)).pos;
       const delta=q.sub(p);
       const yaw=Math.atan2(delta.x,delta.z)-at(d).a;
       const foot=city?.091:-.05;
       const pitch=-Math.atan2(delta.y,Math.hypot(delta.x,delta.z));
       const lean=.016*Math.sin(d+k);
       obj(panel,zinc,d,offset(d),foot,1,1,delta.length()/2,yaw,lean,pitch);
       if(d>s&&sec&&(forest||Math.sin(s*.023)>.38)&&Math.sin(s*.191+1.15*k)>.77){
        obj(flags[Math.cos(s+k)>0?0:1],cloth,d,offset(d),foot,1,1,1,yaw+(k<0?Math.PI:0),lean*k,pitch*k);
       }
      }
     }else obj(plane,banner('ROUBAIX    ◆    HAUTS-DE-FRANCE'),s,l,.52,4.1,1,1,Math.PI/2);
     fansAt(s,l+k*.54,k,-.08);
     if(stadium||forest||r()<.32)fansAt(s+.21,l+k*1.19,k,stadium?.52:.075,true);
     if(r()<.105){
      obj(box,black,s,l+k*.93,1.75,.035,3.8,.035);
      const colors=c.event===paris&&r()<.5?[0x173b87,0xffffff,0xdf2836]:[0x181818,0xffd433,0xdf2836];
      colors.forEach((v,i)=>obj(plane,mat('flag'+v,v),s,l+k*(1.15+i*.39),3.37,.405,.78,1,.22,.07));
     }
    }
    if(city&&!stadium){
     obj(box,slab,s,k*(edge+1.55),-.08,3.05,.34,4.14);
     if(s%8===0){
      const formal=m<390&&c.event===paris;
      building(s,k,9.94,formal?9.3:5.72+Math.floor(r()*3)*1.5,formal?0:Math.floor(r()*5));
     }
     if(s%32===0){
      obj(box,black,s,k*5.45,2.7,.095,5.43,.095);
      obj(box,black,s,k*4.86,5.4,1.21,.084,.093);
      obj(box,cream,s,k*4.14,5.33,.75,.13,.36);
     }
    }else if(!stadium){
     const tuft=()=>tufts[Math.floor(plants()*3)];
     const height=.18+r()*.32;
     obj(tuft(),blade,s,k*(edge+.86),-.068,1.12,fans?.135:height,4.1);
     if(sec?.stars){
      obj(rubble,people,s,k*(edge+.012),-.05,.37,.76,4,Math.sin(s+k)>0?Math.PI:0);
      obj(tufts[Math.abs(s/4+k)%3],blade,s,k*(edge+.29),-.054,.57,fans?.155:.23,4);
     }
     obj(tuft(),blade,s,k*(edge+1.54),-.12,.94,.33+plants()*.38,4.1);
     if(!forest){
      obj(tuft(),blade,s,k*(edge+3.78),-.24,1.48,.46+plants()*.47,4.11);
      const landmark=(m>244490&&m<244620)||(m>226610&&m<226700);
      const campsite=sec&&!landmark&&(Math.sin(s*.024+2*k)>.48||m>212070&&m<212250);
      if(campsite&&s%16===0&&Math.cos(.132*s+k)>.015){
       const stretch=.89+plants()*.21;
       obj(van,people,s,k*(edge+6.6),-.14,1,stretch,stretch,(Math.sin(s)>.1?Math.PI:0)+.48*plants()-.24);
       if(plants()>.45){
        obj(box,mat('shade'+k,k===1?0x275487:0xa62627),s,k*(edge+4.72),2.36*stretch,1.69,.06,3.54,0,k*.19);
        for(const z of [-1.69,1.69])obj(box,rail,s+z,k*(edge+3.89),1.04*stretch,.048,2.49*stretch,.048);
       }
       const post=k*(edge+5.25);
       obj(box,rail,s-2,post,2.4,.046,5.05,.046);
       const flag=plants()<.5?[0x173b87,0xffffff,0xdf2836]:[0x181818,0xffd433,0xdf2836];
       flag.forEach((v,i)=>obj(plane,mat('flag'+v,v),s-2+i*.24,post+k*(.21+i*.4),4.47,.5,.75,1,-k*.53,.04));
       fansAt(s+3,k*(edge+4.38),k,-.14);
      }else if(!sec&&Math.cos(s*.021+1.81*k)>.29){
       const l=k*(edge+4.47);
       obj(box,wood,s,l,.39,.11,1.39,.11,.17,.039*Math.sin(s));
       for(const y of [.42,.87])obj(box,wire,s,l,y,.018,.018,4.19);
      }
     }
     if(forest){
      oak(s+r()*1.6,k*(4.4+r()*2),13+r()*8);
      obj(plane,leaves,s,k*(6+r()*3),.2+r()*.86,8,1.8+r()*1.7,1,1.25+r()*.7);
      sapling(s,k*(10+r()*6),14+r()*7,r()*2,Math.floor(r()*3));
      sapling(s,k*(18+r()*6),19+r()*5,.5,2);
      if(r()<.6)sapling(s,k*(12+r()*6),14+r()*2,1,1);
      sapling(s,k*23,17,r()*2,0);
     }else{
      const gold=plot(s,k,c).type==='flower';
      if(gold&&!(sec&&m>212040&&m<212275)&&!(m>244510&&m<244605)){
       obj(rape,blade,s,k*8,-.25,4.1,.98,4.08);
       obj(rape,blade,s,k*12.7,-.34,5.6,.89,4.27);
       obj(rape,blade,s,k*17.8,-.4,5.6,.81,4.26);
      }
      if(Math.sin(m*.013+k*14)>.69&&!gold){
       obj(plane,leaves,s,k*5,.48,6.5,2.43,1,Math.PI/2);
       obj(plane,foliage,s,k*5,.59,3.1,2.2,1,.56);
      }
      if(r()<.1&&!(m>244515&&m<244613)&&!(m>226610&&m<226700))oak(s,k*(11+r()*20),8+r()*8);
      if(s%40===0&&k===1){
       obj(box,pole,s,5.6,3.42,.155,7.07,.15);
       obj(box,slate,s,5.6,6.42,1.29,.108,.13);
      }
     }
     if(s%8===0){
      if(!forest){
       obj(plane,leaves,s,k*(38+r()*3),.95,12,4+r()*2,1,Math.PI/2);
       if(s%112===0){
        const off=k*(27+r()*7);
        obj(box,brick,s,off,1.9,10,4.35,15);
        for(const slope of [-1,1])obj(box,roof,s,off+slope*2.52,5,5.83,.21,15.6,0,slope*.39);
        obj(box,glass,s-7.55,off,1.68,3.8,3.45,.12);
       }
      }
      const height=8+r()*12;
      sapling(s,k*(46+r()*22),height,.4,Math.floor(r()*3));
     }
    }
   }
   if(stadium){
    // Repeat the same infield furniture on both passages of the finishing straight.
    const lap=(s-c.at(track)+200)%500;
    if(lap<44||lap>451){
     obj(box,slab,s,-9.6,-.15,12,.28,4.07);
     obj(plane,banner('PARIS   •   ROUBAIX'),s,-5.56,.52,4.06,.96,1,-Math.PI/2);
     if(s%8===0){
      obj(box,cream,s,-13.1,1.23,5.6,2.5,7.97);
      obj(box,white,s,-13.1,2.85,6.6,.27,8.05,0,.16);
      obj(box,glass,s,-10.25,1.69,.13,1.14,7.3);
      fansAt(s,-7.4,-1,0);
     }
     for(const k of [10.5,15]){
      obj(box,slate,s,k,4.25,.148,7.7,.148);
     }
     obj(box,slate,s,12,8.14,10.48,.33,4.16,0,.065);
     obj(box,mat('navy',0x16385f),s,6.94,8.44,.15,.61,4.18);
     fansAt(s,9.3,1,2.1,true);fansAt(s,10.34,1,2.59,true);
    }
    if(lap%124<4){
     obj(trunk,rail,s,12,8,.206,16,.21);
     obj(box,slate,s,12,16,2.4,1.34,.4);
     for(let i=-1;i<2;i++)obj(box,white,s-.24,12+i*.72,16,.61,1.16,.09);
    }
    obj(box,slate,s,7,.35,4.8,1,4.2);
    fansAt(s,6.9,1,1.12,true);
    fansAt(s,7.8,1,1.66,true);
    if(s%8===0)sapling(s,17,13+r()*6,.41,2);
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
   const onChunk=m=>c.at(m)>=begin&&c.at(m)<end;
   if(onChunk(164690)){
    const d=c.at(164690);
    for(const k of [-1,1]){
     obj(box,plinth,d,k*4.97,2.27,2.29,5.1,4.23);
     obj(box,brick,d,k*7,1.94,3.4,4.44,6.7);
     obj(box,wood,d,k*7,4.61,4,.32,5.63);
    }
    obj(box,slate,d,0,4.89,14,.62,3.74);
    for(let i=-6;i<=6;i+=.3)obj(box,rail,d-1.87,i,5.8,.052,1.38,.05);
    for(const y of [5.26,6.43])obj(box,rail,d-1.87,0,y,12.6,.076,.08);
    for(let i of [-4,0,4])obj(viewers[1+i/4][0],stands[1],d,i,6.1,4,1.82,1,Math.PI);
   }
   if(onChunk(226656)){
    const d=c.at(226656);
    obj(tower,brick,d,15,4.74,3.44,10.5,3.44);
    obj(cone,slate,d,15,11.24,3.41,3.62,3.41);
    obj(box,glass,d-2.95,15,4.62,.73,1.24,.15);
    for(let i=0;i<4;i++){
     const a=.54+i*Math.PI/2;
     const sail=(radius,dx,w,h,m)=>obj(box,m,d-3.74,15+Math.sin(a)*radius-Math.cos(a)*dx,9.87+Math.cos(a)*radius+Math.sin(a)*dx,w,h,.095,0,a);
     sail(3.75,0,.19,7.67,black);sail(4.72,.59,.092,5.5,black);
     for(let j=2;j<7.6;j+=.36)sail(j,.31,.8,.059,black);
    }
   }
   if(onChunk(244564)){
    const d=c.at(244564);
    building(d,1,9.69,5.94,1,true);
    obj(plane,banner("L’ARBRE"),d-4.1,9.69,3.64,6,.86,1,Math.PI);
    for(const k of [-1,1]){
     obj(box,cream,d-4.08,9.69+k*2.7,1.58,1.87,2.03,.12);
     obj(box,glass,d-4.16,9.69+k*2.7,1.58,1.64,1.88,.09);
    }
    obj(box,mat('red',0xc58a7a,images.wall),d-7.5,10.35,1.74,6.45,3.76,6.92);
    obj(box,slate,d-7.5,10.35,3.7,6.73,.26,7.12);
    obj(box,black,d-11.04,10.35,1.41,2.31,2.87,.13);
    obj(plane,banner("CARREFOUR DE L’ARBRE"),d-11.16,10.35,3.08,6.18,.66,1,Math.PI);
   }
   if(onChunk(212177)){
    const d=c.at(212177);
    for(const k of [-1,1]){
     obj(box,cream,d,k*2.9,.45,1.02,1.13,5.8);
     obj(plane,banner('PÉVÈLE'),d,k*2.36,.51,4,.59,1,k*Math.PI/2);
    }
   }
  }
  if(begin<=0&&end>0)arch(0,c.event===paris?'PARIS–ROUBAIX    DÉPART    COMPIÈGNE':'ANTWERPEN   /   START',8);
  if(c.end===259700&&c.goal-500>=begin&&c.goal-500<end){
   arch(c.goal-500,'ROUBAIX     /     CLOCHE',8);
   obj(box,white,c.goal-500,0,.03,7,.035,.28,0,-at(c.goal-500).bank);
  }
  const line=c.goal;
  if(line>=begin&&line<end){
   arch(line,c.end===259700?'ROUBAIX     /     ARRIVÉE':c.end===270800?'OUDENAARDE    /    FINISH':'FINISH',8);
   obj(box,white,line,0,.03,7,.035,.28,0,-at(line).bank);
  }
  for(const [m,{p,uv,i,colors,rural,plot:coords}] of ribbons){
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(i);g.computeVertexNormals();
   if(rural)g.setAttribute("rural",new T.Float32BufferAttribute(rural,1));
   if(coords)g.setAttribute("fieldPosition",new T.Float32BufferAttribute(coords,3));
   if(colors)g.setAttribute("color",new T.Float32BufferAttribute(colors,3));
   const mesh=new T.Mesh(g,m);mesh.receiveShadow=true;group.add(mesh);
  }
  for(const {geo,m,ms} of batches.values()){
   const mesh=new T.InstancedMesh(geo,m,ms.length);ms.forEach((a,i)=>mesh.setMatrixAt(i,a));
   mesh.castShadow=m===zinc||boughs.includes(m)||stands.includes(m)||m===brick||m===people||m===wood||m===foliage||m===roof||m===slate;mesh.receiveShadow=m!==blade;
   mesh.userData.source=geo;mesh.userData.shadow=mesh.castShadow;group.add(mesh);
  }
  scene.add(group);chunks.set(n,group);
 }
 function update(s,cam,aerial=false){
  sky.position.copy(cam.position);sky.position.y-=2;sky.rotation.y=.72;
  const n=Math.floor(s/40);
  const first=n-(aerial?3:1);
  for(let j=first;j<=n+6;j++)if(!chunks.has(j))make(j);
  for(const [j,g] of chunks){
   const distance=j*40-s;
   for(const mesh of g.children){
    const src=mesh.userData.source;
    if(!src)continue;
    mesh.castShadow=mesh.userData.shadow&&distance<36;
    if(src===panel)mesh.geometry=distance>28?distantPanel:panel;
    if(crowds.includes(src))mesh.geometry=distance>32?background:src;
    mesh.visible=distance<150&&(!(tufts.includes(src)||src===rubble||src===rape||src===branch)||distance<74);
   }
  }
  for(const [j,g] of chunks)if(j<first||j>n+6){
   scene.remove(g);g.children.forEach(o=>o.isInstancedMesh?o.dispose():o.geometry.dispose());chunks.delete(j);
  }
 }
 return {update,at,images,climate:air,cards:[...stands,...boughs,blade]};
}
