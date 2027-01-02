import * as T from 'three';
import {rng} from './art.js';

// Source rectangles include the trunk anchor. A coppice, a flowering
// fruit tree and a woodland oak do not share the same crown proportions.
const crowns=[
 [44,3,690,523,391,1.26], [844,0,622,519,1169,1.07],
 [18,550,747,472,402,1.52], [784,529,729,494,1154,1.41]
];
const shrubs=[
 [4,21,756,330,375], [778,2,752,342,1152],
 [3,388,759,309,380], [778,353,751,344,1155],
 [8,735,752,274,380], [777,727,754,281,1152]
];

function leaves(map){
 const m=new T.MeshBasicMaterial({map,vertexColors:true,side:T.DoubleSide,
  alphaTest:.40,alphaToCoverage:true});
 m.customProgramCacheKey=()=>'spring-planting';
 return m;
}

// Keep wind phase and solar response in world space so the trees do not
// rotate towards the camera or change colour when a chunk is streamed.
export function planting(images,air,at){
 const trees=leaves(images.canopy),brush=leaves(images.hedgerow);
 for(const material of [trees,brush]){
  material.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,air);
   shader.vertexShader=`
    attribute vec3 crown;
    uniform vec3 sunRay;
    uniform float elapsed,skyMix,wetness,amber,wind;
   `+shader.vertexShader
    .replace('#include <begin_vertex>',`
     #include <begin_vertex>
     float t=elapsed*1.28+crown.y;
     float drift=sin(t)+.38*sin(2.42*t+crown.x*1.6)+.19*sin(t*.43);
     float gust=1.+min(1.6,abs(wind)*.2);
     transformed.xz+=vec2(.73,.41)*crown.z*drift*(1.+.38*cos(elapsed*1.14)+.24*wetness)*gust;
    `)
    .replace('#include <color_vertex>',`
     #include <color_vertex>
     float diffuseSun=clamp(dot(normal,sunRay)*.57+.53,.13,1.);
     vec3 cool=vec3(.51,.62,.65);
     vec3 key=mix(vec3(1.09,1.04,.91),vec3(1.33,.89,.53),amber);
     vec3 light=mix(cool,key,diffuseSun);
     vColor.rgb*=mix(light,vec3(.86,.91,.94),skyMix)*(1.-wetness*.21);
    `);
  };
 }
 return function start(seed,site){
  const random=rng(seed*7151+119);
  const patches=new Map();
  // Bow each layer in depth. Offset, mirror and lean the crown relative to
  // its original trunk, with a second layer seen around the first in turns.
  function layer(material,rect,base,angle,width,height,lean,tint,reverse,phase){
   // Consume the same two variation samples even if a tight bend leaves
   // no room to plant here. Later trees must not reshuffle.
   const depth=width*(.073+.064*random()),bias=(random()-.5)*.11;
   if(!base)return;
   if(!patches.has(material))patches.set(material,{p:[],uv:[],normal:[],colour:[],motion:[],idx:[]});
   const {p,uv,normal,colour,motion,idx}=patches.get(material);
   const [atlasX,y,w,h,foot]=rect;
   const co=Math.cos(angle),si=Math.sin(angle);
   const tree=material===trees,n=tree?6:4,rows=tree?5:3;
   for(let j=0;j<=rows;j++)for(let i=0;i<=n;i++){
    const u=i/n,v=j/rows;
    const lateral=(u-(foot-atlasX)/w)*(reverse?-1:1);
    // Taper just one flank of some crowns. Never expand the clearance envelope.
    const taper=tree?1-.32*v*v*(.5+.5*Math.sin(phase+2.7*u)):1;
    const dx=lateral*width*taper+v*v*lean,round=(.77-3*lateral*lateral)*v;
    const dz=depth*round,dy=(v+v*v*(bias*lateral+.021*Math.sin(phase+i*1.34)))*height;
    const a=p.length/3;
    const x=dx*co+dz*si,z=-dx*si+dz*co;
    p.push(base.x+x,base.y+dy,base.z+z);
    uv.push((atlasX+w*u)/1536,1-(y+h*(1-v))/1024);
    // Radiating virtual normals model the leafy envelope on both sides.
    const tip=2*v-.63,nx=lateral*1.74,nz=.16*Math.sin(phase+i+j*.6);
    const length=Math.hypot(nx,nz,tip)||1;
    normal.push((nx*co+nz*si)/length,tip/length,(-nx*si+nz*co)/length);
    const occlusion=((tree?.54:.41)+v*(tree?.70:.81))*(.91+.14*Math.sin(phase+u*5+v*3));
    const copper=tree&&Math.cos(phase)>.78;
    if(copper){colour.push(tint.r*occlusion*1.52,tint.g*occlusion*.78,tint.b*occlusion*.62)}
    else colour.push(tint.r*occlusion,tint.g*occlusion,tint.b*occlusion);
    motion.push(u,phase,v*v*Math.min(.152,height*(tree?.006:.041)));
    if(i&&j)idx.push(a-n-2,a-n-1,a,a-n-2,a,a-1);
   }
  }
  function tree(d,l,h,angle,kind,y=-.42,along=0){
   const rect=crowns[kind],w=h*rect[5]*(.73+.35*random());
   const tone=new T.Color().setRGB(.83+.31*random(),.88+.20*random(),.73+.39*random());
   if(kind===0)tone.multiply(new T.Color(.75,.99,.85));
   if(kind===2)tone.multiply(new T.Color(1.09,1.02,1.19));
   const phase=random()*Math.PI*2,lean=(random()-.5)*h*.114;
   // Enclose the off-centre trunk anchor, lean, bowed layers and wind.
   const spot=site(d,l,y,along,.545*w+Math.abs(lean)+.21);
   const {pos,a}=spot?at(d,spot.l,spot.y):{pos:null,a:0};
   if(along&&pos){pos.x+=along*Math.sin(a);pos.z+=along*Math.cos(a)}
   layer(trees,rect,pos,a+angle,w,h,lean,tone,random()<.5,phase);
   layer(trees,rect,pos,a+angle+1.4+.34*random(),w*(.62+random()*.29),h*.965,-lean*.48,tone,true,phase);
   return spot;
  }
  function hedge(d,l,y,w,h,kind,yaw=Math.PI/2){
   const tone=new T.Color().setRGB(.73+.36*random(),.77+.22*random(),.72+.41*random());
   if(kind===5)tone.multiply(new T.Color(1.24,1.17,.77));
   const lean=(random()-.5)*h*.21;
   const spot=site(d,l,y,0,.106*w+.21,.52*w+Math.abs(lean),yaw);
   const {pos,a}=spot?at(d,spot.l,spot.y):{pos:null,a:0};
   layer(brush,shrubs[kind],pos,a+yaw,w,h,lean,tone,random()<.5,random()*6.28);
  }
  function finish(group){
   for(const [material,data] of patches){
    const geometry=new T.BufferGeometry();
    for(const [name,src,n] of [['position','p',3],['uv','uv',2],['normal','normal',3],['color','colour',3],['crown','motion',3]]){
     geometry.setAttribute(name,new T.Float32BufferAttribute(data[src],n));
    }
    geometry.setIndex(data.idx);
    const mesh=new T.Mesh(geometry,material);
    mesh.name=material===trees?'Canopy':'Hedgerow';
    mesh.layers.enable(1);mesh.castShadow=true;mesh.receiveShadow=true;mesh.userData.plants=true;
    group.add(mesh);
   }
  }
  return {tree,hedge,finish};
 };
}
