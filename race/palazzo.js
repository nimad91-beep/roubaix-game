import {optics} from './optics.js';
import * as T from 'three';
import {rng} from './art.js';

// Route the four facade photographs around real window reveals. Each
// discontinuity in depth has its own UV-matched jamb, head and sill.
export function palazzo(style){
 const positions=[],uv=[],index=[],glass=[];
 function wall(side){
  const cell=(style+(side>=2?1:0))%4;
  function point(u,v,depth,pane){
   const t=u-.5,w=.5+depth;
   const [x,z]=[[w,-t],[-w,t],[t,w],[-t,-w]][side];
   positions.push(x,v-.5,z);
   uv.push((cell%2+.013+.974*u)/2,(1-(cell>>1)+.007+.986*v)/2);
   glass.push(+pane);
  }
  function quad(a,b,c,d,pane=false){
   const n=glass.length;
   for(const p of [a,b,c,d])point(...p,pane);
   index.push(n,n+1,n+2,n,n+2,n+3);
  }
  const X=[0],Y=[0,.075,.274,.417,.609,.741,.935,1];
  for(const u of [.199,.5,.801])X.push(u-.127,u-.062,u+.062,u+.127);
  X.push(1);
  function offset(i,j){
   if(j===1)return i===2||i===10?-.026:0;
   if(j!==3&&j!==5)return 0;
   return [0,.013,-.024,.013][i%4];
  }
  for(let i=0;i<X.length-1;i++)for(let j=0;j<Y.length-1;j++){
   const x=X[i],y=Y[j],u=X[i+1],v=Y[j+1];
   const depth=offset(i,j),left=offset(i-1,j),bottom=offset(i,j-1);
   quad([x,y,depth],[u,y,depth],[u,v,depth],[x,v,depth],depth<0);
   if(i&&left!==depth)quad([x,y,left],[x,y,depth],[x,v,depth],[x,v,left]);
   if(j&&bottom!==depth)quad([x,y,bottom],[u,y,bottom],[u,y,depth],[x,y,depth]);
  }
 }
 for(let k=0;k<4;k++)wall(k);
 const g=new T.BufferGeometry();
 for(const [key,data,size] of [['position',positions,3],['uv',uv,2],['pane',glass,1]])
  g.setAttribute(key,new T.Float32BufferAttribute(data,size));
 g.setIndex(index);g.computeVertexNormals();g.userData.solidBlock=true;return g;
}
export function glazing(material,air,images){
 material.customProgramCacheKey=()=>'arched-window';
 material.onBeforeCompile=shader=>{
  shader.uniforms.windowSun=air.sunRay;
  shader.uniforms.glassSky={value:images.day};
  shader.uniforms.overcastWindow=air.skyMix;
  shader.vertexShader='attribute float pane;varying float windowGlass;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   windowGlass=pane;
  `);
  shader.fragmentShader=optics+'varying float windowGlass;uniform sampler2D glassSky;uniform vec3 windowSun;uniform float overcastWindow;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 viewDir=normalize(vViewPosition);
   if(windowGlass>.5){
    vec3 ref=inverseTransformDirection(reflect(-viewDir,normal),viewMatrix);
    vec3 sky=skyProbe(glassSky,ref,windowSun,overcastWindow,.136);
    float paneF=reflectance(dot(normal,viewDir),.043);
    float glint=pow(max(0.,dot(ref,windowSun)),160.)*(1.-overcastWindow)*1.2;
    outgoingLight=mix(outgoingLight*.58,sky,.18+.74*paneF)+vec3(1.,.91,.76)*glint;
   }else{
    // Each palazzo atlas packs 2x2 facade styles; use local cell coordinates.
    float wallY=fract(vMapUv.y*2.);
    float wallX=fract(vMapUv.x*2.);
    float baseAO=.73+.27*smoothstep(0.,.18,wallY);
    float eavesAO=.80+.20*(1.-smoothstep(.86,1.,wallY));
    float cornerAO=.88+.12*smoothstep(0.,.06,min(wallX,1.-wallX));
    float patina=.94+.06*sin(wallX*38.+sin(wallY*14.)*1.7);
    outgoingLight*=baseAO*eavesAO*cornerAO*patina;
   }
   #include <opaque_fragment>
  `);
 };
}

// Bake the balcony and geraniums into a small set of reusable meshes.
// Local +X faces the street. Attachments are scaled in metres.
export function balcony(style,compact=false){
 const p=[],col=[],indices=[],random=rng(619+style*89);
 const block=new T.BoxGeometry(),bud=new T.IcosahedronGeometry(1,0);
 function add(g,x,y,z,w,h,d,c){
  const a=g.attributes.position,b=p.length/3,colour=new T.Color(c);
  for(let i=0;i<a.count;i++){
   p.push(x+w*a.getX(i),y+h*a.getY(i),z+d*a.getZ(i));col.push(colour.r,colour.g,colour.b);
  }
  if(g.index)for(const i of g.index.array)indices.push(i+b);
  else for(let i=0;i<a.count;i++)indices.push(i+b);
 }
 const iron=0x293736;
 add(block,.43,0,0,.98,.14,2.38,0xe6cfab);
 for(const side of [-1,1]){
  add(block,.42,.99,side*1.14,.91,.05,.05,iron);
  for(let i=1;i<5;i+=compact?2:1)add(block,i*.176,.51,side*1.14,.023,.95,.023,iron);
  add(block,.24,-.19,side*.84,.51,.29,.15,0xc2b295);
 }
 for(let i=-8;i<=8;i+=compact?2:1)add(block,.88,.51,i*.141,.026,.97,.026,iron);
 for(const y of [.22,.88,1])add(block,.88,y,0,.064,.046,2.35,iron);
 const petal=[0xd81c47,0xff658a,0xf5ebca][style];
 for(const z of [-.61,.61]){
  add(block,.98,.91,z,.25,.23,.87,0x964626);
  add(block,.98,1.016,z,.29,.043,.93,0xd78b56);
  for(let i=0;i<(compact?4:16);i++){
   const u=z+(random()-.5)*.88,y=1.1-.48*random()**3,x=1.11+random()*.11;
   add(bud,x,y,u,.119,.13,.106,i%2?0x386832:0x507025);
   add(bud,x+.069,y+.084,u,.073,.075,.082,petal);
  }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));
 g.userData.architecture=true;
 g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(indices);g.computeVertexNormals();
 return g;
}
export function fascia(i){
 const c=document.createElement('canvas');c.width=1024;c.height=128;
 const g=c.getContext('2d');
 g.fillStyle=['#134841','#813331','#233952'][i];g.fillRect(0,0,1024,128);
 g.strokeStyle='#c9a675';g.lineWidth=4;g.strokeRect(9,8,1006,112);
 g.fillStyle='#ffebc5';g.textAlign='center';g.font='bold 64px serif';
 g.fillText(['CAFFÈ   LIGURIA','PANIFICIO','GELATERIA'][i],512,86,940);
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;return map;
}
