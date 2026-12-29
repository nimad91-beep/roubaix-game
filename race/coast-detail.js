import * as T from 'three';
import {rng} from './art.js';

// Folded W-beam, galvanised rolled top and lower lips. The profile is
// specified in metres about the post and mirrored for the opposite side.
export function guardrail(k){
 const pos=[],uv=[],index=[],colour=[];
 const profile=[[.08,.16],[.01,.16],[-.06,.105],[-.06,.07],[.011,0],[-.06,-.07],[-.06,-.105],[.01,-.16],[.07,-.16]];
 for(const [i,[x,y]] of profile.entries()){
  const tone=[.45,1.25,1.08,.53,.26,.84,.52,.33,.23][i];
  for(const z of [-.5,.5]){
   pos.push(-k*x,y,z);uv.push(z+.5,i/8);colour.push(.62*tone,.68*tone,.72*tone);
  }
  if(i)index.push(2*i-2,2*i,2*i+1,2*i-2,2*i+1,2*i-1);
 }
 const g=new T.BufferGeometry();
 for(const [id,arr,n] of [['position',pos,3],['uv',uv,2],['color',colour,3]])g.setAttribute(id,new T.Float32BufferAttribute(arr,n));
 g.setIndex(index);g.computeVertexNormals();return g;
}

// Fractured upper banks. Keep all faces off the road and taper ends into
// the next rock outcrop. UVs follow the bedrock scale, never a stretched box.
export function escarpment(seed){
 const g=new T.BoxGeometry(1,1,1,5,9,13),p=g.attributes.position;
 // BoxGeometry duplicates vertices at material seams. Assign a single
 // displacement per lattice coordinate so the top stays watertight.
 const r=rng(seed),offsets=new Map();
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
  const ledge=.036*Math.sin(y*17+z*4)+.053*Math.cos(z*14+seed);
  const toe=Math.pow(Math.abs(2*z),5);
  const key=[x,y,z].join();
  if(!offsets.has(key))offsets.set(key,[r(),r(),r()]);
  const [a,b,c]=offsets.get(key);
  p.setXYZ(i,x*(1.07+ledge+.13*a-.22*y-.33*toe),y*(.95+.13*b-.13*toe),z*(1+.11*c));
 }
 g.computeVertexNormals();return g;
}

// The same seed gives stable clumps after replay or a camera cut. Bend
// the blades and turn the groups so the verge has depth at rider height.
export function bank(seed){
 const r=rng(seed),p=[],c=[],idx=[];
 for(let j=0;j<20;j++){
  const z=(r()-.5)*3.9,x=(r()-.5)*.8,h=.1+.4*r()**2;
  for(let i=0;i<12;i++){
   const a=r()*6.283,d=.05+r()*.16,t=r()*.75+.55;
   const u=Math.cos(a),v=Math.sin(a),w=.012+.027*r(),n=p.length/3;
   const x0=x+u*.077,z0=z+v*.077;
   p.push(x0+v*w,0,z0-u*w,x0-v*w,0,z0+u*w,x0+u*d,h*t,z0+v*d);
   const tone=new T.Color([0x7d8f41,0x657d33,0xceb664,0x8d9851,0x50622c][j%5]).multiplyScalar(t);
   for(const f of [.28,.38,1.35])c.push(f*tone.r,f*tone.g,f*tone.b);
   idx.push(n,n+1,n+2);
  }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));
 g.setAttribute('color',new T.Float32BufferAttribute(c,3));
 g.setIndex(idx);g.computeVertexNormals();return g;
}

// Offset stone courses per instance and let runoff darken the foot of
// the wall. Keep tangent-space detail registered with the colour scan.
export function patina(m){
 m.customProgramCacheKey=()=> 'bank-weathering';
 m.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec2 patina;\n'+shader.vertexShader.replace('#include <uv_vertex>',`
   #include <uv_vertex>
   float s=fract(sin(dot(mod(instanceMatrix[3].xz,201.),vec2(1.34,.73)))*934.);
   patina=vec2(uv.y,s);
   vMapUv.x+=s;
   vNormalMapUv.x+=s;
  `);
  shader.fragmentShader='varying vec2 patina;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   float stain=texture2D(map,vMapUv*vec2(2.81,.68)).g;
   float wetEdge=1.-smoothstep(.0,.32,patina.x+.43*(stain-.18));
   diffuseColor.rgb*=mix(vec3(1.),vec3(.39,.5,.31),wetEdge);
   diffuseColor.rgb*=.84+.24*patina.y+.24*stain;
  `);
 };
}

// Bake lettering and tricolour borders into mipmapped fabric.
export function raceCloth(style){
 const c=document.createElement('canvas'),arch=style===0;
 c.width=arch?4096:1536;c.height=640;
 const g=c.getContext('2d'),w=c.width,h=c.height;
 const ground=['#092b41','#f9edda','#075c4f','#932d31'][style];
 g.fillStyle=ground;g.fillRect(0,0,w,h);
 for(let i=-1;i<25;i++){
  g.save();g.translate(w*i*.048,0);g.transform(1,0,-.52,1,0,0);
  g.fillStyle=i%2?'#ffffff08':'#0000000a';g.fillRect(0,0,w*.048,h);g.restore();
 }
 for(const [i,tint] of ['#008258','#fffefa','#dc3636'].entries()){
  g.fillStyle=tint;g.fillRect(i*w/3,0,w/3+1,36);
  g.fillRect(i*w/3,h-36,w/3+1,36);
 }
 g.textAlign='center';g.fillStyle=style===1?'#092b41':'#fff8e9';
 if(arch){
  g.font='bold 114px Arial';g.fillStyle='#ffcb73';
  g.fillText('V I A   R O M A     /     2 0 2 4',w/2,179);
  g.fillStyle='#fff9ed';g.font='italic 1000 354px Arial';
  g.fillText('MILANO  —  SANREMO',w/2,508,w-550);
  for(const x of [70,w-229]){
   for(let i=0;i<6;i++)for(let j=0;j<2;j++){
    if((i+j)%2===0)g.fillRect(x+80*j,81+80*i,80,80);
   }
  }
 }else{
  g.font='italic 900 203px Arial';g.fillText(['','SANREMO','LA CLASSICA','RIVIERA'][style],w/2,368,w-165);
  g.font='bold 72px Arial';g.fillText(['','CITTÀ DEI FIORI','D I   P R I M A V E R A','L I G U R E'][style],w/2,480,w-175);
 }
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=16;return t;
}
