import {wall,visibility} from './visibility.js';
import {streamPlan,sectionBytes} from './performance.js';
import {makeDoorway} from './doorway.js';
import {monuments} from './monuments.js';
import {flandersFlag} from './barrier.js';
import {festival,chalk,paintCell} from './festa.js';
import {optics} from './optics.js';
import {anchorage} from './anchorage.js';
import {garden,groundCover} from './botany.js';
import {raceCloth} from './coast-detail.js';
import {riviera} from './riviera.js';
import {town} from './poggio.js';
import {lightMask,sunlight,skyUniforms} from './sunlight.js';
import {planting} from './planting.js';
import {roadSpace} from './road-space.js';
import {arena} from './arena.js';
import {approachHeading,approachBlend,bend,banking,runIn,lap,bell} from './velodrome.js';
import {textureOrigin,smoothRows} from './ribbons.js';
import {reliefBand,buildStones,relief} from './relief.js';
import {pavingType,stoneMaterials,asphalt} from './pavement.js';
import {chips,vergeMaterial} from './shoulder.js';
import {service} from './service.js';
import {supporters,fanRow} from './supporters.js';
import {barrier,galvanized,raceFlags} from './barrier.js';
import {climate,surface,daylight} from './weather.js';
import {plot,farms,stations,profile} from './farms.js';
import {spring} from './spring.js';
import {verge,branchwork,meadow,grassPatch,grassMaterial,camper,frontage,silo} from './roadside.js';
import * as T from 'three';
import {inlandAxis,hills,horizon as seaView} from './liguria.js';
import {pyrenees,alpinePine} from './pyrenees.js';
import {paris} from './events.js';
import {clamp} from './sim.js';
import {art,label,rng} from './art.js';

const tau=2*Math.PI;
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const mix=(a,b,t)=>a+(b-a)*t;
const V=T.Vector3;
export {pavingHeight} from './relief.js';
export function path(c){
 const {heading,slope,track}=c.event;
 const ring=c.at(track),first=Math.floor(Math.min(c.at(c.start),ring-560))-160;
 // Put the tangent point on an exact sample, including when the preceding
 // express section ends between two physical metres.
 const start=Number.isFinite(ring)?ring-Math.ceil(ring-first):first;
 const n=Math.ceil(c.goal+320-start),entry=Math.min(n,Math.ceil(ring-start));
 const angles=new Float64Array(n),grades=new Float64Array(n);
 const limit=.048;
 for(let j=0;j<entry;j++){
  const m=c.metres(start+j);
  let a=-heading(m);
  // March GPX predates the Arenberg chicane. Approximate the late diversion
  // with a smooth right-left excursion returning to the forest axis.
  if(c.event===paris&&m>164300&&m<164400){
   const u=(m-164300)/100;
   a-=.74*Math.sin(tau*u)*Math.sin(Math.PI*u);
  }
  angles[j]=a;
  grades[j]=slope(m);
 }
 if(!c.event.italy&&(!c.event.mountain||c.scale>2)){
 if(c.scale>2){
  // Express skips entire turns. Follow the shortest arc and average grade
  // over several physical metres to avoid rapid camera oscillations.
  // The repeated Kwaremont loops cross their own approach if the GPS
  // switchbacks are taken at the usual 21 m radius after compression.
  // Widen just those bends, preserving race metres and grades.
  const returns=c.event.features.filter(f=>f.name==='Oude Kwaremont').slice(1).map(f=>c.at(f.start));
  for(let j=1;j<entry;j++){
   const prev=angles[j-1],turn=returns.some(d=>Math.abs(start+j-d)<60)?1/30:limit;
   angles[j]=prev+clamp(.078*wrap(angles[j]-prev),-turn,turn);
   grades[j]=mix(grades[j-1],grades[j],.08);
  }
 }else{
  // Bound yaw without moving the apex down the road. Average the upper
  // and lower rate-limited envelopes, each propagated in both directions.
  const upper=angles.slice(0,entry);
  for(let j=1;j<entry;j++){
   upper[j]=Math.max(upper[j],upper[j-1]-limit);
   angles[j]=Math.min(angles[j],angles[j-1]+limit);
  }
  for(let j=entry-2;j>=0;j--){
   upper[j]=Math.max(upper[j],upper[j+1]-limit);
   angles[j]=Math.min(angles[j],angles[j+1]+limit);
  }
  for(let j=0;j<entry;j++)angles[j]=(upper[j]+angles[j])*.5;
 }
 // Filter abrupt changes in curvature symmetrically over the wheel path.
 // Keep the end tangent for a smooth transition to the track.
 const raw=angles.slice(0,entry);
 for(let j=0;j<entry;j++){
  let sum=0;
  for(let k=-5;k<=5;k++)sum+=(6-Math.abs(k))*raw[clamp(j+k,0,entry-1)];
  angles[j]=sum/36;
 }
 }
 if(entry<n){
  // Keep the access turns independent of GPS smoothing. Use the same
  // unwrapped orientation branch as the incoming street.
  const ref=angles[entry-72];
  const yaw=ref+wrap(-heading(track+25)+Math.PI-ref)-Math.PI;
  for(let j=entry-98;j<entry;j++){
   const d=j-entry;
   angles[j]=mix(angles[j],approachHeading(d,yaw),approachBlend(d));
   grades[j]*=clamp((-d-25)/35,0,1);
  }
  angles[entry]=yaw;
  for(let j=entry+1;j<n;j++)angles[j]=angles[j-1]+Math.PI/150*bend(j-entry-.5);
 }
 let x=0,y=(c.event.italy||c.event.mountain)?c.event.altitude(start):0,z=0;
 const pts=[];
 for(let j=0;j<n;j++){
  pts.push([x,y,z,angles[j]]);
  const a=(angles[j]+(angles[j+1]??angles[j]))*.5;
  x+=Math.sin(a);z+=Math.cos(a);y+=grades[j];
 }
 return (s,l=0,up=0,out)=>{
  const t=clamp(s-start,0,pts.length-1.001),i=Math.floor(t),u=t-i,p=pts[i],q=pts[i+1];
  const a=mix(p[3],q[3],u),d=s-ring;
  const bank=banking(d);
  const px=mix(p[0],q[0],u)-Math.cos(a)*l,py=mix(p[1],q[1],u)+up+clamp(l+3.5,0,7)*bank,pz=mix(p[2],q[2],u)+Math.sin(a)*l;
  return {a,bank,pos:out?out.set(px,py,pz):new V(px,py,pz)};
 };
}
export function landscape(scene,c,renderer,extreme=false,deck=false){
 const {track,sector,width,features:SECTORS}=c.event;
 const at=path(c),images=art(),chunks=new Map(),mats={},plane=new T.PlaneGeometry(),box=new T.BoxGeometry();
 function mat(id,color,map,extra={}){
  return mats[id]??=new T.MeshStandardMaterial({color,map:map||null,side:T.DoubleSide,...extra});
 }
 const italy=c.event.italy,mountain=c.event.mountain;

 const ring=c.at(track),venue=Number.isFinite(ring)&&ring<c.goal+260;
 // The high chase eye travels seven metres behind the bike. Lower it
 // smoothly *before the camera* meets each banner or bridge and hold
 // until the whole gantry is behind it, including the bell lap.
 const clearance=SECTORS.map(sec=>[c.at(sec.start)-3,2.99,2]);
 clearance.push([0,2.99,2]);if(italy)for(const f of SECTORS)clearance.push([f.end,2.99,2]);
 if(c.end!==259700)clearance.push([c.goal,2.99,2]);
 if(c.event===paris)clearance.push([c.at(164690),3.83,4]);
 if(venue)clearance.push([ring-34,2.98,2],[ring+bell,3.8,2],[ring+bell+lap,3.8,2]);
 function highEye(d){
  let h=4.6;
  for(const [centre,low,radius] of clearance){
   const delta=Math.abs(d-centre);
   if(delta<radius+17)h=Math.min(h,mix(low,4.6,T.MathUtils.smoothstep(delta,radius,radius+17)));
  }
  return h;
 }
 const air=climate();air.extreme.value=+extreme;
 const boats=italy&&anchorage(scene,at,c,air);
 if(italy)air.landAxis={value:new T.Vector2(0,1)};
 air.sunRay={value:new V()};air.hazeColor={value:scene.fog?.color||new T.Color()};
 images.lightMask=lightMask();
 Object.assign(air,skyUniforms(air,images));
 const tiles=italy&&hills(scene,at,images,c,extreme?air:null);
 const alpine=mountain&&pyrenees(scene,at,images,c,extreme?air:null);
 const pine=mountain&&alpinePine();
 const pineMat=mountain&&sunlight(mat('pine',0xffffff,null,{vertexColors:true,roughness:.92}),air,images);

 images.wall.repeat.set(4.5,4.7);images.roof.repeat.set(2.6,2.1);
 images.bark.repeat.set(.92,3.8);
 images.brickN.repeat.copy(images.wall.repeat);images.tileN.repeat.copy(images.roof.repeat);
 const sky=new T.Mesh(new T.SphereGeometry(390,40,24),new T.MeshBasicMaterial({map:images.sky,side:T.BackSide,fog:false,depthWrite:false}));
 sky.material.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,air,{day:{value:images.day},bay:{value:images.bay},seaSlope:{value:images.swellData}});
  shader.vertexShader='varying vec3 skyView;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   skyView=mat3(modelMatrix)*position;
  `).replace('#include <project_vertex>',`
   #include <project_vertex>
   gl_Position.z=gl_Position.w;
  `);
  shader.fragmentShader=`
   varying vec3 skyView;
   uniform vec2 landAxis;
   uniform vec3 sunRay,hazeColor;
   uniform sampler2D day,bay,seaSlope;
   uniform float skyMix,elapsed,amber;
   ${daylight}
  `+shader.fragmentShader.replace('#include <map_fragment>',`
   diffuseColor.rgb=skyRadiance(normalize(skyView),day,map,0.);
   vec2 waveTilt=vec2(0.);
   float depthLeft=100.;
   ${italy?seaView:''}
  `);
 };
 sky.renderOrder=10;scene.add(sky);
 const banner=t=>mats[t]||mat(t,0xffffff,label(t));
 const stones=stoneMaterials(images,air);
 const party=festival(italy,air);images.chalk=chalk(italy);
 const road=asphalt(images,air),drive=asphalt(images,air,false);
 const trackMat=mat('track',0xeee8df,images.concrete,{roughness:.43,normalMap:images.tarN,normalScale:new T.Vector2(.11,.11)});
 surface(trackMat,images,air,false,'concrete');
 const flags=raceFlags(air);
 const panel=barrier(),distantPanel=barrier(true),zinc=galvanized();
 const rail=mat('rail',0x999b97),white=mat('white',0xfffdf1),black=mat('black',0x202428);
 const {tree,boughs,viewers,stand,standDepth,seats}=spring(images,air);
 const animateFans=supporters(scene,images,air);
 const people=mat('people',0xffffff,null,{vertexColors:true,side:T.FrontSide});
 const branch=branchwork(),trunk=new T.CylinderGeometry(.61,1,1,8);
 const plant=planting(images,air,at),space=roadSpace(c,at);
 const wood=mat('wood',0x948e87,images.bark);
 const grasses=[330,112,222].map(meadow),tufts=grasses.map(g=>g[0]),van=camper(),supportCar=service(),motorbike=service(true);
 const rape=verge(83,true);
 const blade=new T.MeshBasicMaterial({color:0xadc28c,side:T.DoubleSide,vertexColors:true});
 const grass=grassMaterial(blade,air);
 const canopies=[0,1,2].map(frontage),grainStore=silo();
 const bale=new T.CylinderGeometry(.76,.76,1.47,12).rotateX(Math.PI/2);
 bale.name='Straw bale';grainStore.name='Grain silo';
 const hay=mat('hay',0xffda96,images.withered_grass,{roughness:.93});
 hay.color.multiplyScalar(2.95);
 const brick=mat('brick',0xffffff,images.wall,{normalMap:images.brickN});
 if(extreme){
  brick.customProgramCacheKey=()=>'weathered-masonry';
  brick.onBeforeCompile=shader=>{
   shader.uniforms.wallWet=air.wetness;
   shader.fragmentShader='uniform float wallWet;\n'+shader.fragmentShader
    .replace('#include <map_fragment>',`
     #include <map_fragment>
     // A second scale of staining leaves the scanned mortar intact.
     float stain=texture2D(cloudTexture,vMapUv*vec2(.38,.095)).r;
     float fired=smoothstep(.01,.13,diffuseColor.r-diffuseColor.g);
     diffuseColor.rgb*=mix(vec3(.72,.76,.81),vec3(1.23,1.12,1.),stain);
     diffuseColor.rgb*=1.-wallWet*(.16+.21*fired);
    `).replace('#include <roughnessmap_fragment>',`
     #include <roughnessmap_fragment>
     roughnessFactor=mix(.92,.44,wallWet*fired*stain);
    `);
  };
 }
 function wallPlaster(){
  const s=256,c=document.createElement('canvas');c.width=c.height=s;
  const nc=document.createElement('canvas');nc.width=nc.height=s;
  const g=c.getContext('2d'),ng=nc.getContext('2d');
  let seed=4123;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  g.fillStyle='#dfd7c2';g.fillRect(0,0,s,s);
  ng.fillStyle='#8080ff';ng.fillRect(0,0,s,s);
  for(let i=0;i<900;i++){
   const x=rand()*s,y=rand()*s,r=2+rand()*16,v=Math.round((rand()-.5)*28);
   g.fillStyle=`rgba(${205+v},${196+v},${176+v},${.14+rand()*.16})`;
   g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();
   ng.fillStyle=`rgba(${128+Math.round((rand()-.5)*24)},${128+Math.round((rand()-.5)*24)},248,.22)`;
   ng.beginPath();ng.arc(x,y,r*.8,0,Math.PI*2);ng.fill();
  }
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(2,2);
  const normalMap=new T.CanvasTexture(nc);normalMap.wrapS=normalMap.wrapT=T.RepeatWrapping;normalMap.repeat.set(2,2);
  return {map,normalMap};
 }
 function slateCourses(){
  const s=256,c=document.createElement('canvas');c.width=c.height=s;
  const nc=document.createElement('canvas');nc.width=nc.height=s;
  const g=c.getContext('2d'),ng=nc.getContext('2d');
  let seed=9081;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  g.fillStyle='#343c46';g.fillRect(0,0,s,s);
  ng.fillStyle='#8080ff';ng.fillRect(0,0,s,s);
  const rows=8,cols=6,rh=s/rows,cw=s/cols;
  for(let r=0;r<rows;r++){
   const off=(r%2)*cw*.5;
   for(let col=-1;col<=cols;col++){
    const x=col*cw+off,y=r*rh,t=Math.round((rand()-.5)*26);
    g.fillStyle=`rgb(${64+t},${72+t},${82+t})`;g.fillRect(x+1,y+1,cw-2,rh-2);
    g.fillStyle='rgba(20,24,30,.55)';g.fillRect(x,y+rh-2,cw,2);
    ng.fillStyle='rgb(128,158,242)';ng.fillRect(x+1,y+rh-3,cw-2,2);
    ng.fillStyle='rgb(106,128,246)';ng.fillRect(x+1,y+1,1,rh-2);
   }
  }
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(3,3);
  const normalMap=new T.CanvasTexture(nc);normalMap.wrapS=normalMap.wrapT=T.RepeatWrapping;normalMap.repeat.set(3,3);
  return {map,normalMap};
 }
 const plasterMaps=wallPlaster(),slateMaps=slateCourses();
 const weatherMasonry=(m,kind='brick')=>{
  if(!extreme)return m;
  m.customProgramCacheKey=()=>'weathered-'+kind;
  m.onBeforeCompile=shader=>{
   shader.uniforms.wallWet=air.wetness;
   shader.fragmentShader='uniform float wallWet;\n'+shader.fragmentShader
    .replace('#include <map_fragment>',`
     #include <map_fragment>
     float stain=texture2D(cloudTexture,vMapUv*vec2(.38,.095)).r;
     float streak=texture2D(cloudTexture,vMapUv*vec2(2.3,.16)).r;
     float vy=fract(vMapUv.y);
     ${kind==='roof'?`
     float ridge=.84+.16*smoothstep(0.,.75,vy);
     diffuseColor.rgb*=mix(vec3(.78,.82,.84),vec3(1.14,1.08,1.),stain)*ridge;
     diffuseColor.rgb*=1.-wallWet*.28;
     `:`
     float fired=${kind==='brick'?'smoothstep(.01,.13,diffuseColor.r-diffuseColor.g)':'0.35'};
     float wallBase=.75+.25*smoothstep(0.,.18,vy);
     float wallEaves=.83+.17*(1.-smoothstep(.85,1.,vy));
     float drip=1.-.09*smoothstep(.58,.86,streak)*smoothstep(.35,.95,vy);
     diffuseColor.rgb*=mix(vec3(.76,.79,.83),vec3(1.18,1.10,1.),stain)*wallBase*wallEaves*drip;
     diffuseColor.rgb*=1.-wallWet*(.16+.20*fired);
     `}
    `).replace('#include <roughnessmap_fragment>',`
     #include <roughnessmap_fragment>
     ${kind==='roof'?`
     roughnessFactor=mix(roughnessFactor,.24,wallWet*(.55+.45*stain));
     `:`
     roughnessFactor=mix(.92,.44,wallWet*fired*stain);
     `}
    `);
  };
  return m;
 };
 const slab=weatherMasonry(mat('slab',0x9a9181,plasterMaps.map,{roughness:.92}),'plaster'),glass=mat('glass',0x3c4651);
 const cream=weatherMasonry(mat('cream',0xece3cc,plasterMaps.map,{normalMap:plasterMaps.normalMap,normalScale:new T.Vector2(.45,.45),roughness:.92}),'plaster');
 const redBrick=weatherMasonry(mat('red',0xc28371,images.wall,{normalMap:images.brickN,roughness:.9}),'brick');
 // Glazing picks up the sky, with recessed frames, casement mullions, and parallax rooms.
 glass.customProgramCacheKey=()=>'village-glass';
 glass.onBeforeCompile=shader=>{
  shader.uniforms.windowCloud=air.skyMix;
  shader.uniforms.windowSky={value:images.day};shader.uniforms.paneSun=air.sunRay;
  shader.vertexShader='varying float windowSeed; varying vec3 winView;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   windowSeed=fract(sin(dot(mod(instanceMatrix[3].xyz,173.),vec3(3.71,1.27,5.63)))*431.7);
  `).replace('#include <project_vertex>',`
   #include <project_vertex>
   winView=mvPosition.xyz;
  `);
  shader.fragmentShader=optics+'uniform vec3 paneSun; uniform sampler2D windowSky; uniform float windowCloud; varying float windowSeed; varying vec3 winView;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 viewDir=normalize(vViewPosition);
   vec3 ref=inverseTransformDirection(reflect(-viewDir,normal),viewMatrix);
   // Recessed frame, top lintel drop shadow, and European casement mullions.
   float bx=min(vUv.x,1.-vUv.x),by=min(vUv.y,1.-vUv.y);
   float frame=1.-smoothstep(.045,.065,min(bx,by));
   float mullion=max(1.-smoothstep(.018,.032,abs(vUv.x-.5)),1.-smoothstep(.018,.032,abs(vUv.y-.62)));
   float sill=1.-smoothstep(.04,.065,vUv.y);
   float lintelShade=.52+.48*smoothstep(0.,.22,1.-vUv.y);
   // Subtle parallax interior room shift as the rider passes.
   vec2 roomUV=vUv+clamp(ref.xy*.11,vec2(-.12),vec2(.12));
   float curtain=smoothstep(.17,.44,abs(roomUV.x-.5));
   float roomDepth=.55+.45*smoothstep(.1,.85,roomUV.y);
   vec3 pane=mix(vec3(.012,.022,.034),vec3(.18,.28,.38),smoothstep(-.05,.28,ref.y))*roomDepth;
   pane*=.52+.64*windowSeed;
   pane=mix(pane,vec3(.82,.46,.17),smoothstep(.80,.87,windowSeed)*(.34+.58*windowCloud));
   vec3 interior=mix(pane,pane*1.32+.045,curtain*.72)*lintelShade;
   vec3 glassLight=skyProbe(windowSky,ref,paneSun,windowCloud,.155);
   float sunGlint=pow(max(0.,dot(ref,paneSun)),180.)*(1.-windowCloud)*1.35;
   vec3 glazed=mix(interior,glassLight,.16+.74*reflectance(dot(normal,viewDir),.041))+vec3(1.,.92,.78)*sunGlint;
   vec3 woodFrame=mix(vec3(.22,.20,.18),vec3(.68,.64,.56),smoothstep(.25,.75,windowSeed))*(.68+.32*lintelShade);
   woodFrame=mix(woodFrame,vec3(.78,.74,.67),sill*.45);
   outgoingLight=mix(glazed,woodFrame,max(frame,mullion*.85));
   #include <opaque_fragment>
  `);
 };
 glass.defines={USE_UV:''};
 const roof=weatherMasonry(mat('roof',0xb09f94,images.roof,{normalMap:images.tileN,normalScale:new T.Vector2(.85,.85),roughness:.88}),'roof');
 const slate=weatherMasonry(mat('slate',0x58626e,slateMaps.map,{normalMap:slateMaps.normalMap,normalScale:new T.Vector2(.65,.65),roughness:.74}),'roof');
 const plinth=weatherMasonry(mat('plinth',0x6c6052,plasterMaps.map,{roughness:.92}),'plaster');
 const tower=new T.CylinderGeometry(.76,1,1,22);
 const cone=new T.ConeGeometry(1,1,20);
 const field=color=>mat('grass'+color,new T.Color(color).multiplyScalar(2.4),images.turf);
 const fieldBand=farms(images,air);
 const rows=mat('rows',0xe8fbd4,images.leafy_grass,{vertexColors:true,normalMap:images.leafy_grassN,normalScale:new T.Vector2(.55,.55)});
 const wire=mat('wire',0x64594c);
 const rubble=chips(),margin=vergeMaterial(images,air);
 const shoulder=mat('earth',0xe8dfce,images.earth);
 for(const material of [shoulder,margin,rows,brick,redBrick,cream,slab,plinth,roof,slate,wood])sunlight(material,air,images);
 const grove=garden(images,air,mat);
 const vergeRock=mat('scree',0xfffdf7,images.grassRock,{normalMap:images.grassRockN,normalScale:new T.Vector2(.7,.7)});
 groundCover(vergeRock,images,air);
 const curb=mat('edging',0xddd5c5,images.earth,{normalMap:images.farm_soilN,normalScale:new T.Vector2(.22,.22)});
 const walk=mat('promenade',0xa7a6a1,images.italystone,{normalMap:images.italystoneN,normalScale:new T.Vector2(.4,.4)});
 const board=italy&&[0,1,2,3].map(i=>mat('trim'+i,0xffffff,raceCloth(i)));
 const doorway=makeDoorway(box,mat,images);
 const localSites=monuments({doorway,c,box,plane,cone,trunk,mat,brick,glass,slate,cream,black,rail,images});
 const lion=!italy&&c.event!==paris?flandersFlag(flags):null;
 const villages=lion?SECTORS.filter(f=>f.name==='Oude Kwaremont').map(f=>c.at(f.start+.48*(f.end-f.start))):[];
 const shore=italy&&riviera({doorway,grove,at,space,images,mat,box,white,slate,cream,rail,boughs,air,deck});
 function* build(key){
  const stadium=key==='oval',n=stadium?7811:key;
  const begin=stadium?ring:n*40,end=stadium?ring:Math.min(begin+40,ring);
  const r=rng(n+895),group=new T.Group(),batches=new Map(),ribbons=new Map();
  group.userData.walls=[];
  function obj(geo,m,s,l,h,w,height,depth=1,angle=0,tilt=0,pitch=0,along=0){
   const {pos,a}=at(s,l,h),key=geo.id+'_'+m.id;
   if(along){pos.x+=along*Math.sin(a);pos.z+=along*Math.cos(a)}
   if(!batches.has(key))batches.set(key,{geo,m,ms:[]});
   const rotation=new T.Quaternion().setFromEuler(new T.Euler(pitch,a+angle,tilt,'YXZ'));
   if(geo.userData.solidBlock||geo===box&&w>=6&&height>4&&depth===7.94)
    group.userData.walls.push(wall(pos,rotation,height,depth));
   batches.get(key).ms.push(new T.Matrix4().compose(pos,rotation,new V(w,height,depth)));
  }
  const plants=rng(113*n+251),flora=plant(n,site),habitat=rng(n*709+815);
  const variants=rng(n*3187+9819);
  // The park and avenues have their own level aprons. Farmland follows
  // the same sampled cross section as the field mesh, also on tight bends.
  const crossSections=[new Map(),new Map()];
  function ground(d,k,half){
   const cache=crossSections[k>0?1:0];
   if(!cache.has(d))cache.set(d,profile(d,k,at,space.fieldLimit(d,k)-half-.44));
   return cache.get(d);
  }
  function soil(s,l){
   if(italy||stadium||s>=ring-runIn)return 0;
   const half=width(c.metres(s))/2;
   return ground(s,Math.sign(l),half).height(Math.abs(l)-half-.44);
  }
  function site(s,l,y,along,radius,span,yaw){
   const next=space.place(s,l,along,radius,span,yaw);
   if(next===null)return null;
   if(next!==l){
    // Re-anchor all layers on the new patch of soil, never in mid-air.
    const base=soil(s,next);
    if(base===null)return null;
    y+=base-(soil(s,l)??0);
   }
   return {l:next,y};
  }
  function plantTree(s,l,h,angle,kind){
   const y=soil(s,l);
   if(y!==null)flora.tree(s,l,h,angle,kind,y-.24);
  }
  function sapling(s,l,h,angle,kind=0,along=0){
   // Leave poplars in small groups. Mix mature specimens with the more
   // open spring forms and use independent placement and detailing seeds.
   const big=habitat(),base=soil(s,l);
   if(base===null)return;
   if(big>.49&&kind!==1){
    const type=big<.68?0:big<.88?1:3;
    flora.tree(s,l,h*(type===1?.92:.72),angle,type,base-.29,along);
    return;
   }
   const w=[.54,.285,.78][kind]*h*(.8+.43*habitat());
   const col=boughs[Math.floor(variants()*3)];
   const spot=site(s,l,base,along,w*.514);
   if(!spot)return;
   if(kind!==1){grove.tree(obj,s,spot.l,spot.y-.16,w,h,angle,3,along);return}
   obj(tree(kind),col,s,spot.l,spot.y+h/2-.33,w,h,1,angle,0,0,along);
   obj(tree(kind),col,s,spot.l,spot.y+h/2-.33,w*.92,h,1,angle+Math.PI*.5,0,0,along);
  }
  group.userData.fans=[];
  group.userData.section=begin;
  if(stadium)group.userData.lap=lap;
  const audience=[];
  function fansAt(s,l,k,y,grand=false){
   const pitch=k*Math.PI/2;
   const first=Math.abs(Math.floor(s/4)+k*5+(grand?3:0))%4;
   if(!grand&&variants()<.16)y+=.034;
   const count=2;
   for(let j=0;j<count;j++){
    const row=(first+j*2+Math.floor(variants()*2))%4;
    const h=(grand?1.73:1.72)+variants()*.24;
    const d=s+(j-.5)*2+(variants()-.5)*.11;
    audience.push([row,Math.sin(s*27+j+k)<=0,Math.floor(variants()*4)]);
    obj(viewers,stand,d,l+k*(grand?.1:-.038),y+h/2-.03,2.38,h,1,pitch+k*(variants()-.5)*.064);
   }
  }
  function oak(s,l,h){
   const w=.4*h,theta=r()*3,base=soil(s,l);
   if(base===null)return;
   const tilt=.014*(r()-.5);
   let spot;
   if(habitat()<.46){
    spot=flora.tree(s,l,h,theta,habitat()<.55?1:0,base-.31);
    if(spot)spot.y+=.31;
   }else{
    const widths=[h*(.36+r()*.13),h*(.36+r()*.13)];
    spot=site(s,l,base,0,.514*Math.max(...widths));
    if(spot)grove.tree(obj,s,spot.l,spot.y-.19,Math.max(...widths),h,theta,3);
    return;
   }
   if(!spot)return;
   obj(trunk,wood,s,spot.l,spot.y+h*.228-.4,h*.014,h*.49,h*.015,theta,tilt);
   obj(branch,people,s,spot.l,spot.y-.28,w*.65,h*.66,w*.65,theta);
  }
  function building(s,k,l,height,style,pub=false){
   // Keep trim on the wall's local axes through bends and gradients.
   function put(geo,m,d,off,y,w,h,depth=1,yaw=0,roll=0,pitch=0){
    obj(geo,m,s,off,y,w,h,depth,yaw,roll,pitch,d);
   }
   const half=pub?4.65:3.37,front=l-half;
   const face=italy?mat('villa'+style,[0xf1c68e,0xe59873,0xffe6bc][style%3],images.wall):style===0?cream:style===1?redBrick:brick;
   const cap=italy?mat('terra',0xcf7050,images.roof):style%2?roof:slate;
   if(style===1||pub){
    for(const k2 of [-1,1]){
     put(box,brick,k2*2.51,k*(front+.94),height+.41,1.92,1.49,1.88);
     put(box,cream,k2*2.51,k*(front-.06),height+.51,.097,1.24,1.15);
     put(box,glass,k2*2.51,k*(front-.13),height+.51,.073,1.09,.92);
     put(box,slate,k2*2.51,k*(front+.89),height+1.23,2.38,.21,2.26);
    }
   }
   put(box,face,0,k*l,height*.5-.23,half*2,height+.38,7.94);
   put(box,plinth,0,k*front,.29,.15,.65,7.98);
   put(box,cream,0,k*front,height-.24,.29,.18,8);
   for(const side of [-1,1]){
    put(box,cap,0,k*(l+side*half*.5),height+.92,Math.hypot(half,2)+.45,.17,8.14,0,k*side*Math.atan(2/half));
   }
   for(let i=0;i<8;i++)put(box,face,0,k*l,height+i*.245,half*(2-i*.25),.26,7.92);
   put(box,face,-2.7,k*(l+.56),height+1.97,.78,1.71,.78);
   put(box,plinth,-2.7,k*(l+.56),height+2.84,.93,.14,.93);
   put(box,slate,-3.85,k*(front-.1),height/2,.095,height,.1);
   // Eaves, gutter, terra cotta flues, stone courses.
   put(box,slate,0,k*(front-.22),height-.14,.13,.14,8.17);
   put(box,cap,0,k*l,height+1.94,.27,.15,8.15);
   for(const z of [-.21,.21])put(tower,mat('flue',0x90412b),-2.7+z,k*(l+.56),height+3.06,.124,.41,.124);
   const shutter=mat('shutter'+style,[0x485749,0x4d635e,0x5c3231,0x344c65][style%4]);
   const count=height>7.5?3:2;
   for(let j=1;j<count;j++)put(box,plinth,0,k*(front-.03),.33+j*(height-3.25)/(count-1),.115,.092,7.94);
   for(let j=0;j<count;j++){
    for(let i=-1;i<=1;i++){
     if(i===0&&j===0){doorway(obj,s,k*front);continue}
     const d=i*2.52,y=1.75+j*(height-3.25)/(count-1),h=1.52;
     put(box,glass,d,k*(front-.05),y,.128,h,1.23);
     put(box,cream,d,k*(front-.13),y+.26,.069,.057,1.25);
     put(box,cream,d,k*(front-.13),y,.071,h,.057);
     put(box,slab,d,k*(front-.18),y-h/2-.078,.4,.14,1.62);
     put(box,cream,d,k*(front-.12),y+h/2+.065,.28,.14,1.54);
     for(const sign of [-1,1]){
      put(box,cream,d+sign*.661,k*(front-.08),y,.209,h,.109);
      if(style%2===0){
       put(box,shutter,d+sign*.94,k*(front-.15),y,.084,h,.4);
       for(const dy of [-.51,.51])put(box,slate,d+sign*.94,k*(front-.205),y+dy,.044,.055,.4);
      }
     }
    }
   }
   // Keep shop awnings above the spectators and away from the velodrome approach.
   if(!pub&&s<ring-runIn-40&&front>6&&Math.sin(s*.563+1.6*k)>.48)
    put(canopies[Math.floor(Math.abs(Math.cos(s*.84))*2.99)],people,0,k*front,0,1,1,1,k>0?0:Math.PI);
   if(pub)put(plane,banner("L’ARBRE     •     RESTAURANT"),0,k*(front-.23),3.12,6.5,.78,1,k*Math.PI/2);
  }
  group.userData.ends=new Map();
  function mark(data,d,count){
   (data.edges??=[]).push([data.p.length/3,count,d===begin||d===end]);
  }
  function strip(m,s,t,left,right,u,v,repeat=5,low=0,high=0,from=0,to=Math.max(1,Math.abs(right-left)/repeat)){
   if(!ribbons.has(m))ribbons.set(m,{p:[],uv:[],i:[]});
   const {p,uv,i}=ribbons.get(m),j=p.length/3;
   if(m===road){
    const cell=Math.floor((s+t)/20)*10;
    const phrase=paintCell(c,cell+5);
    (ribbons.get(m).slogans??=[]).push(s-cell,phrase,s-cell,phrase,t-cell,phrase,t-cell,phrase);
   }
   const origin=textureOrigin(s,repeat);
   for(let [d,l,b] of [[s,left,right],[t,u,v]]){
    mark(ribbons.get(m),d,2);
    const bottom=typeof low==='function'?low(d):low,top=typeof high==='function'?high(d):high;
    p.push(...at(d,l,bottom).pos.toArray(),...at(d,b,top).pos.toArray());
    uv.push(from,d/repeat-origin,to,d/repeat-origin);
   }
   i.push(j,j+1,j+2,j+2,j+1,j+3);
  }
  function cutHeight(d,k){
   const m=c.metres(d);
   return (1.85+.36*Math.cos(d*.089+k)+.14*Math.sin(d*.91))*T.MathUtils.smoothstep(m,225765,225790)*(1-T.MathUtils.smoothstep(m,226120,226150));
  }
  function paving(s,t,a,b,stone){
   if(!ribbons.has(stone))ribbons.set(stone,{vertices:0,triangles:0,bands:[],edges:[]});
   reliefBand(ribbons.get(stone),at((s+t)*.5).pos,s,t,a,b,rowsPerMetre);
  }
  function arch(s,title,w){
   // In express races the final cobbled sector may flare from 4.5 to
   // 7 metres within the span of the gantry. Clear its whole footprint.
   w=Math.max(w,...[-.6,0,.6].map(d=>width(c.metres(s+d))+.86));
   for(let k of [-1,1])obj(box,black,s,k*w/2,2,.22,4,.32);
   if(italy&&s===c.goal){
    obj(box,black,s,0,4.38,w+.58,1.53,.61);
    obj(plane,board[0],s,0,4.38,w+.61,1.51,1,Math.PI,0,0,-.315);
    for(const k of [-1,1]){
     obj(box,cream,s,k*w*.5,1.91,.54,3.82,.57);
     for(const i of [1,2,3])obj(box,board[i],s,k*w*.5,i-.17,.555,.79,.59);
    }
   }else obj(plane,banner(title),s,0,4,w+.3,1,1,Math.PI);
   if(title.includes('ROUBAIX')){
    for(const k of [-1,1]){
     obj(box,white,s,k*w/2,1.89,.5,3.78,.53);
     obj(box,slate,s,k*w/2,4.94,.76,.76,.56,0,.785);
     for(const y of [.53,1.65,2.77])obj(box,mat('navy',0x16385f),s,k*w/2,y,.51,.5,.56);
    }
   }
  }
  if(!stadium&&!italy)localSites(obj,begin,end,ring);
  if(stadium)arena({ring,at,obj,strip,box,plane,trunk,mat,flags,trackMat,images,
    fans:group.userData.fans,fansAt,sapling,r,slate,white,brick,glass,cream,rail});
  const cuts=[begin,end,ring-runIn,ring-24,...SECTORS.flatMap(s=>[c.at(s.start),c.at(s.end)]),c.at(track)].filter(s=>s>=begin&&s<=end);
  for(let i=begin+2;i<end;i+=2)cuts.push(i);
  cuts.sort((a,b)=>a-b);
  for(let j=1;j<cuts.length;j++){
   if(j%4===0)yield;
   const s=cuts[j-1],t=cuts[j];if(t-s<.0001)continue;
   const m=c.metres((s+t)/2),sec=sector(m),approach=s>=ring-runIn;
   const a=width(c.metres(s))/2,b=width(c.metres(t))/2;
   if(sec?.stars){
    paving(s,t,a,b,stones[pavingType(sec,c.event.finish)]);
   }else{
    // At the last corner the asphalt runs underneath the open concrete
    // apron. Both are level here. A small vertical separation prevents
    // coplanar faces at the oblique junction.
    const inset=s>=ring-24?-.018:0;
    strip(approach?drive:road,s,t,-a,a,-b,b,9,inset,inset);
   }
   for(let k of [-1,1]){
    if(approach){
     if(s<ring-24){
      strip(shoulder,s,t,k*a,k*(a+.45),k*b,k*(b+.45),2,0,-.021,0,.24);
      strip(mat('service',0xd1caba,images.tarmac),s,t,k*(a+.45),k*(a+5.9),k*(b+.45),k*(b+5.9),4,-.021,-.085,0,1.35);
      strip(field(0x788f56),s,t,k*(a+5.9),k*(a+10),k*(b+5.9),k*(b+10),4,-.085,-.62);
     }else{
      strip(mat('service',0xd1caba,images.tarmac),s,t,k*a,k*(a+4.4),k*b,k*(b+4.4),4,-.021,-.085);
     }
     continue;
    }
    if(italy){
     const paved=town(m)||m>=276000&&m<276144;
     strip(curb,s,t,k*a,k*(a+.58),k*b,k*(b+.58),2,0,-.055,0,.29);
     strip(paved?walk:vergeRock,s,t,k*(a+.58),k*(a+5),k*(b+.58),k*(b+5),4,-.055,-.17,0,1.1);
     strip(brick,s,t,k*(a+5),k*(a+5.25),k*(b+5),k*(b+5.25),5,-.17,-6);
     continue;
    }
    if(mountain){
     const paved=c.event.town(m)>.25;
     strip(curb,s,t,k*a,k*(a+.55),k*b,k*(b+.55),2,0,-.05,0,.28);
     if(k<0){
      strip(paved?walk:vergeRock,s,t,k*(a+.55),k*(a+4.2),k*(b+.55),k*(b+4.2),4,-.05,paved?.08:1.8,0,1.1);
     }else{
      strip(paved?walk:vergeRock,s,t,k*(a+.55),k*(a+2.2),k*(b+.55),k*(b+2.2),3,-.05,-.16,0,.7);
      strip(plinth,s,t,k*(a+2.2),k*(a+2.45),k*(b+2.2),k*(b+2.45),5,-.16,-8);
     }
     continue;
    }
    if(sec?.name==='Koppenberg'&&m>=225760&&m<226160){
     const soil=mat('cut',0xa98c68,images.earth),grass=mat('mossBank',0xe8edbe,images.grassRock,{normalMap:images.grassRockN});
     const toe=d=>cutHeight(d,k)*.27,crest=d=>cutHeight(d,k),back=d=>cutHeight(d,k)*1.17;
     strip(soil,s,t,k*(a+.06),k*(a+.55),k*(b+.06),k*(b+.55),2.1,-.078,toe,0,.4);
     strip(grass,s,t,k*(a+.55),k*(a+1.53),k*(b+.55),k*(b+1.53),2.1,toe,crest,0,.83);
     strip(grass,s,t,k*(a+1.53),k*(a+3.45),k*(b+1.53),k*(b+3.45),2.1,crest,back,0,1.1);
     strip(grass,s,t,k*(a+3.45),k*(a+6.46),k*(b+3.45),k*(b+6.46),2.1,back,-.36,0,1.7);
    }
    // Underlap the displaced outer stones so daylight cannot leak through the verge.
    if(sec?.stars)strip(shoulder,s,t,k*(a-.23),k*(a+.06),k*(b-.23),k*(b+.06),2,-.091,-.045,0,.15);
    // Connect differently displaced cobble and asphalt cross sections
    // with an apron just beneath the transition.
    if(k===1&&sec?.stars){
     for(const d of [c.at(sec.start),c.at(sec.end)]){
      if(d!==s&&d!==t)continue;
      const half=width(c.metres(d))/2;
      strip(shoulder,d-.12,d+.12,-half,half,-half,half,2,-.10,-.10);
     }
    }
    strip(sec?.stars?margin:shoulder,s,t,k*a,k*(a+.44),k*b,k*(b+.44),2,sec?.stars?-.045:0,-.05,0,.24);
    {
     // Use the same height function on both sides of each 40 m boundary.
     // Keep the road level independent of the surrounding drainage banks.
     if(!ribbons.has(rows))ribbons.set(rows,{p:[],uv:[],i:[],colors:[]});
     const data=ribbons.get(rows),lines=[];
     for(const [d,half] of [[s,a],[t,b]]){
      const cross=ground(d,k,half);
      mark(data,d,7);
      const swale=[0x8c9248,0x717e39,0x788e3e,0x617b34,0x423e22,0x49642b,0x82934a];
      const line=[];lines.push(line);
      for(let j=0;j<stations.length;j++){
       const x=stations[j],l=half+.44+cross.offset(x);
       const ripple=cross.ripple(x),y=cross.y(j);
       const {pos}=at(d,k*l,y);
       if(x>=3.8)line.push({pos,d,x:l-half-.44});
       if(x>3.8)continue;
       data.p.push(...pos.toArray());
       data.uv.push(l/1.53,d/1.8-textureOrigin(s,1.8));
       const col=new T.Color(swale[j]).multiplyScalar(3.43*(.94+.14*ripple+.08*Math.sin(2.9*x+d*.077)));
       data.colors.push(col.r,col.g,col.b);
       const h=data.p.length/3-1,n=7;
       if(d===t&&j)data.i.push(h-n-1,h-n,h-1,h-1,h-n,h);
      }
     }
     fieldBand(ribbons,plot((s+t)*.5,k,c),lines,mark);
    }
   }
  }
  for(let s=begin;s<end;s+=4){
   yield;
   const m=c.metres(s),sec=sector(m),approach=s>=ring-runIn,edge=width(m)/2;
   if(s>=ring-24)continue;
   const forest=c.event===paris&&m>164190&&m<166850,city=italy?town(m):mountain?c.event.town(m)>.25:(c.event!==paris&&m>225450&&m<225760)||m<1600||m>c.event.finish-4700||(!sec&&m%8700<510);
   if(sec?.name==='Koppenberg'&&(m<225770||m>=226140)){
    for(const side of [-1,1]){
     obj(box,field(0x415427),s,side*3.4,.51,1.22,1.1+r()*.65,4.2);
     if(r()<.45)sapling(s,side*5,10,1.2,0);
    }
   }
   if(sec?.stars&&c.event===paris&&m>184000&&m<252900&&Math.sin(s*1.72)>.04){
    obj(tufts[0],blade,s,.024*Math.sin(s),-.008,.21,.048,2.4);
   }
   const village=villages.some(x=>Math.abs(s-x)<38);
   const kop=sec?.name==='Koppenberg'&&m>225770&&m<226140;
   const pater=sec?.name==='Paterberg';
   const fans=kop?false:village||pater?true:mountain?(city||m>c.event.finish-2200||Math.sin(s*.055)>.84):italy?(!(m>=276000&&m<276144)&&!(m>=265820&&m<265844)&&(city||Math.sin(s*.042)>.83||SECTORS.some(f=>Math.abs(f.end-m)<100))):forest||sec&&(m-sec.start<140||sec.end-m<120||Math.sin(m*.031)>.58)||city;
   for(let k of [-1,1]){
    if(kop){
     // Layer the tree line behind the crest. Root the front hedge in
     // the cut itself instead of the field underneath it.
     if(s%8===0)oak(s,k*(edge+4.24),11.6+2*Math.cos(s));
     if(s%12===0)sapling(s,k*(edge+9),12+2*Math.sin(s),s*.13,2);
     if(k<0||Math.sin(s*.081)>.27){
      flora.hedge(s,k*(edge+2.35),cutHeight(s,k)-.46,5.61,1.63+.43*Math.cos(s*1.41),Math.abs(s/4)%5);
     }
     flora.hedge(s,k*(edge+4.14),cutHeight(s,k)*.54,6.17,2.38+.63*Math.sin(s*.57+k),Math.abs(s/4+k)%6);
     const h0=cutHeight(s,k);
     const pitch=-Math.atan((at(s+2).pos.y-at(s-2).pos.y)/4);
     // Shorter ground clumps track the grade without hanging over
     // the vertical face of the bank.
     grove.grass(obj,s,k*(edge+2.26),h0-.36,.91,.93,0,pitch);
     if(k===1){
      obj(box,wood,s,k*(edge+1.74),h0+.38,.095,1.55,.09,0,-.074);
      for(const y of [.44,.89]){
       const diff=(cutHeight(s+2,k)-cutHeight(s-2,k))/4;
       obj(box,wire,s,k*(edge+1.74),h0+y,.019,.019,4.24,0,0,pitch-Math.atan(diff));
      }
     }
     for(const i of [-1,1]){
      const h=cutHeight(s+i,k);
      obj(tufts[Math.abs(s/4)%3],blade,s+i,k*(edge+.68),h*.25,.68,.41,2.18);
      obj(tufts[Math.abs(s/4+1)%3],blade,s+i,k*(edge+1.58),h-.2,.83,.62,2.27);
     }
     continue;
    }
    if(fans){
     const l=k*(edge+.51);
     // Keep the entire span above the audience and behind the barrier.
     const festive=forest||city||sec||c.goal-s<400;
     if(festive&&!approach&&Math.sin(.067*s+k*2)>.28&&Math.abs(c.goal-s)>6){
      const a=at(s-2,l+k*1.35,3.54).pos,b=at(s+2,l+k*1.35,3.54).pos;
      for(const end of [-2,2])obj(box,wood,s+end,l+k*1.35,1.77,.046,3.54,.046);
      const delta=b.clone().sub(a);
      const q=new T.Quaternion().setFromUnitVectors(new V(1,0,0),delta.clone().normalize());
      const key='festival';
      if(!batches.has(key))batches.set(key,{geo:party.festoon,m:party.silk,ms:[]});
      batches.get(key).ms.push(new T.Matrix4().compose(a.lerp(b,.5),q,new V(delta.length()/4,1,1)));
     }
     for(const d of [s-1,s+1]){
       // Fit both ends to the actual verge, including flared sector entrances.
       const offset=x=>k*(edge+clamp(width(c.metres(x))*.5-edge,-.09,.09)+.52+.025*Math.sin(x*1.4+k));
       const p=at(d-1,offset(d-1)).pos,q=at(d+1,offset(d+1)).pos;
       const delta=q.sub(p);
       const yaw=Math.atan2(delta.x,delta.z)-at(d).a;
       const foot=approach?-.012:city?.091:-.05;
       const pitch=-Math.atan2(delta.y,Math.hypot(delta.x,delta.z));
       const lean=.016*Math.sin(d+k);
       obj(panel,zinc,d,offset(d),foot,1,1,delta.length()/2,yaw,lean,pitch);
       const bay=Math.abs((Math.floor(s/4)*137+k*31)%89);
       const poster=d<s&&bay%4===0&&(!italy||m<287250);
       if(poster)obj(party.cloth,party.sign(Math.floor(bay/4)%6),d,offset(d)-k*.145,foot+.65,1.82,.74,1,yaw+k*Math.PI/2,k*pitch);
       if(italy&&m>287250&&s%32!==0){
        const print=board[1+(Math.floor((d+2)/12)+(k===1?0:1))%3];
        obj(plane,print,d,offset(d)-k*.085,foot+.60,delta.length()-.009,.818,1,yaw+k*Math.PI/2,k*pitch);
       }
       if(!poster&&d>s&&sec&&(forest||Math.sin(s*.023)>.38)&&Math.sin(s*.191+1.15*k)>.77){
        obj(flags.draped[italy?2:Math.cos(s+k)>0?0:1],flags.railCloth,d,offset(d),foot,1,1,1,yaw+(k<0?Math.PI:0),lean*k,pitch*k);
       }
     }
     const ground=city&&!approach?.09:-.045;
     // Two or three independent ranks. Offset feet by half a place to
     // give the riders a moving view between shoulders on a bend.
     const rows=group.userData.fans;
     rows.push(...fanRow(at,s,l,k,ground,0,italy));
     rows.push(...fanRow(at,s+.34,l+k*.79,k,ground-.012,1,italy));
     if(pater){
      if((s/4+k)%3===0){
       obj(box,rail,s,l+k*1.59,2.38,.05,4.93,.05);
       obj(...lion,s,l+k*1.59,4.37,1.82,1.73,1,(k===1?Math.PI:0)+.78+.34*Math.cos(s));
      }
      for(let j=0;j<3;j++){
       const off=l+k*(3.25+j*1.08),y=.26+j*.43;
       obj(box,wood,s,off,y*.5-.3,1.15,y+.61,4.38);
       fansAt(s,off,k,y,true);
      }
     }
     const extra=pater||forest||r()<.32;
     if(extra||city||sec&&sec.end-m<85)
      rows.push(...fanRow(at,s-.13,l+k*1.62,k,ground+.036,2,italy));
     if(r()<.105){
      obj(box,black,s,l+k*.93,1.75,.035,3.8,.035);
      const nation=italy?2:(c.event===paris||mountain)&&r()<.75?1:0;
      obj(flags.flying[nation],flags.poleCloth,s,l+k*.93,3.37,1,1,1,(k===1?Math.PI:0)+.23);
     }
    }
    if(italy){
     shore(obj,fansAt,s,k,edge,fans);
     continue;
    }
    if(mountain){
     const alt=c.event.altitude(m);
     const pitch=-Math.atan((at(s+2).pos.y-at(s-2).pos.y)/4);
     const inTown=c.event.town(m)>.25;
     // Low Pyrenean stone parapet wall along the valley drop (k>0) and rock retaining toe uphill (k<0).
     if(k>0&&!inTown){
      obj(box,plinth,s,edge+.55,.36,.42,.86,4.15,0,0,pitch);
      if(s%12===0)obj(box,cream,s,edge+.55,.82,.52,.12,.65,0,0,pitch);
     }else if(k<0&&!inTown&&alt>1150){
      obj(box,plinth,s,-(edge+.95),1.15,1.1,2.8,4.15,0,0,pitch);
     }
     // Stone Pyrenean chalets with dark slate roofs in Luz-Saint-Sauveur and Barèges.
     if(inTown&&s%12===0){
      const w=6.2+(Math.abs(s)%3)*.9,h=5.6+(Math.abs(s)%2)*1.4,lOff=k*(edge+4.4);
      obj(box,slab,s,lOff,h*.5-.3,w,h,8.6);
      obj(box,slate,s,lOff,h+.65,w+.8,1.5,9.2);
      for(const dz of [-2.4,0,2.4])obj(plane,glass,s+dz,lOff-k*(w*.5+.03),2.8,1.1,1.35,1,k>0?Math.PI/2:-Math.PI/2);
     }
     // Pyrenean conifers: dense in lower valley (<1350 m), thinning to 1690 m treeline, open alpine above.
     const treeline=1-T.MathUtils.smoothstep(alt,1320,1690);
     if(!inTown&&treeline>.04){
      const step=treeline>.55?4:8;
      if(s%step===0&&r()<.75*treeline+.12){
       const dist=edge+3.2+r()*14;
       const scale=(.75+.55*r())*(.55+.45*treeline);
       const yOff=k<0?dist*.38:-dist*.34;
       obj(pine,pineMat,s+(r()-.5)*3,k*dist,yOff-.6,scale,scale*(1.05+.25*r()),scale,r()*6.28);
      }
     }
     continue;
    }
    if(village){
     const x=s-villages.find(centre=>Math.abs(s-centre)<38);
     // A gently sloped apron connects the terraces across the drainage
     // ditch. Its outer edge stays on this arm of the course.
     const square=T.MathUtils.smoothstep(38-Math.abs(x),0,13);
     const reach=Math.min(space.fieldLimit(s,k),5.68+square*(k<0?8.32:13.32));
     const start=edge+.39,pitch=-Math.atan((at(s+2).pos.y-at(s-2).pos.y)/4);
     if(reach>start+1){
      // Tile the paving across the platform in small, stone-faced spans.
      const bays=Math.ceil((reach-start)/3.45),w=(reach-start)/bays;
      for(let j=0;j<bays;j++)
       obj(box,walk,s,k*(start+(j+.5)*w),-.59,w+.005,1.18,4.23,0,0,pitch);
      if(Math.abs(x)>23){
       flora.hedge(s,k*reach,-.44,6.14,1.95,2);
       if(34-Math.abs(x)>0&&Math.abs(x)>29){
        sapling(s,k*(reach+1),8.35,1.27,0);
       }
      }
      obj(box,cream,s,k*start,.033,.15,.13,4.21,0,0,pitch);
     }
     if(s%8===0){
      sapling(s,k*(k>0?27:21),10+1.55*Math.cos(s),s*.41,2);
      if(k>0&&x< -12||k<0&&x>12)sapling(s,k*10.15,8.44+s%3,.12*s,0);
     }
     if(k>0&&Math.abs(x)<12){
      obj(box,brick,s,8.18,.34,.45,1.18,4.26,0,0,pitch);
      obj(box,cream,s,8.18,.97,.56,.14,4.26,0,0,pitch);
      flora.hedge(s,8.87,.32,4.49,1.34,2);
     }else if(Math.abs(x)>28)flora.hedge(s,k*6.28,0,4.95,1.4,1);
     if((s/4+k)%4===0){
      obj(box,rail,s,k*4.74,2.27,.065,4.7,.065);
      obj(...lion,s,k*4.74,4.12,1.42,1.41,1,(k===1?Math.PI:0)+.41);
     }
     continue;
    }
    if(pater||c.event===paris&&Math.abs(s-c.at(244564))<15&&k===1)continue;
    if(approach){
     // The last avenue opens into the sports park. No terraces or street
     // furniture may continue through the oval or close off its entrance.
     if(s<ring-75&&s%12===0)sapling(s,k*(7.3+r()*2.9),9+r()*6,r()*3,Math.floor(r()*3));
     if(s<ring-116&&s%32===0){
      obj(box,black,s,k*5.45,3.55,.09,7.23,.09);
      obj(box,black,s,k*4.86,7.1,1.21,.084,.093);
      obj(box,cream,s,k*4.14,7.03,.75,.13,.36);
     }
     if(s<ring-185&&s%8===0&&k<0)building(s,k,13,6.53,2);
     if(s<ring-98&&s%16===0&&k>0){
      obj(box,slate,s,8.94,.85,.059,2.1,16.15);
      for(const sign of [-1,1])obj(box,rail,s+sign*7.9,8.91,.83,.082,2.52,.083);
     }
    }else if(city){
     obj(box,slab,s,k*(edge+1.55),-.08,3.05,.34,4.14);
     if(s%8===0&&!(c.event===paris&&k>0&&s>ring-485&&s<ring-313)){
      const formal=m<390&&c.event===paris;
      building(s,k,9.94,formal?9.3:5.72+Math.floor(r()*3)*1.5,formal?0:Math.floor(r()*5));
     }
     if(s%32===0){
      obj(box,black,s,k*5.45,2.7,.095,5.43,.095);
      obj(box,black,s,k*4.86,5.4,1.21,.084,.093);
      obj(box,cream,s,k*4.14,5.33,.75,.13,.36);
     }
    }else{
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
      const stop=!landmark&&s%128===32&&k===(s%256===32?1:-1);
      const bay=k*(edge+4.1);
      if(stop&&space.place(s,bay,0,1.25,2.4,Math.PI/2)===bay){
       const motorcycle=s%256===32;
       obj(motorcycle?motorbike:supportCar,people,s,bay,-.115,1,1,1,k<0?Math.PI:0);
       group.userData.fans.push(...fanRow(at,s+4,k*(edge+2.6),k,-.1).slice(0,2));
      }else if(campsite&&s%16===0&&Math.cos(.132*s+k)>.015){
       const stretch=.89+plants()*.21;
       obj(van,people,s,k*(edge+6.6),-.14,1,stretch,stretch,(Math.sin(s)>.1?Math.PI:0)+.48*plants()-.24);
       if(plants()>.45){
        obj(box,mat('shade'+k,k===1?0x275487:0xa62627),s,k*(edge+4.72),2.36*stretch,1.69,.06,3.54,0,k*.19);
        for(const z of [-1.69,1.69])obj(box,rail,s+z,k*(edge+3.89),1.04*stretch,.048,2.49*stretch,.048);
       }
       const post=k*(edge+5.25);
       obj(box,rail,s-2,post,2.4,.046,5.05,.046);
       obj(flags.flying[plants()<.5?1:0],flags.poleCloth,s-2,post,4.47,1.1,1,1,(k===1?Math.PI:0)+.53);
       group.userData.fans.push(...fanRow(at,s+3,k*(edge+3.46),k,-.14));
       fansAt(s+3,k*(edge+4.38),k,-.14);
      }else if(!sec&&Math.cos(s*.021+1.81*k)>.29){
       const l=k*(edge+4.47);
       obj(box,wood,s,l,.39,.11,1.39,.11,.17,.039*Math.sin(s));
       for(const y of [.42,.87])obj(box,wire,s,l,y,.018,.018,4.19);
      }
     }
     if(forest){
      const glade=Math.sin(.039*s+k*1.1)+.46*Math.cos(.14*s+2.3*k);
      if(habitat()>.15+.32*Math.max(0,glade))oak(s+habitat()*2.9,k*(5+habitat()*2.5),12+habitat()*9);
      flora.hedge(s,k*(6.7+habitat()*2),-.53,6+habitat()*3,1.68+habitat()*2,habitat()<.56?0:3,1.27+habitat()*.64);
      sapling(s+habitat()*3,k*(10+habitat()*6),13+habitat()*7,habitat()*3,Math.floor(habitat()*3));
      if(glade<.75)sapling(s,k*(20+habitat()*6),16+habitat()*7,habitat()*3,2);
      if(habitat()<.46)plantTree(s-1,k*(13+habitat()*6),10+habitat()*6,habitat()*3,habitat()<.66?1:3);
     }else{
      const parcel=plot(s,k,c),gold=parcel.type==='flower';
      if(!fans&&!sec&&!parcel.orchard&&s%16===0&&(parcel.type==='straw'||parcel.type==='pasture')){
       // Scatter across the interior only. Keep the RNG sequence of trees intact.
       const farm=rng(311*s+k);
       if(farm()>.37){
        const off=k*(12+farm()*14),base=soil(s,off);
        if(base!==null&&space.place(s,off,0,1.12)===off)
         obj(bale,hay,s,off,base+.66,1,1,1,parcel.angle+farm()*.51);
       }
      }
      if(!fans&&!city&&Math.sin(s*.041+k)>.03){
       const l=k*(edge+1.23),y=soil(s,l);
       if(y!==null)grove.grass(obj,s,l,y-.026,1.12,.87,0,-Math.atan(c.event.slope(m)));
      }
      const vergeHeight=.36+habitat()*.33;
      if(habitat()<.74)flora.hedge(s+habitat()*2,k*(edge+1.6+habitat()*.28),-.21,2.4+habitat()*2.7,vergeHeight,4,1.15+habitat()*.74);
      if(gold&&!(sec&&m>212040&&m<212275)&&!(m>244510&&m<244605)){
       obj(rape,blade,s,k*8,-.25,4.1,.98,4.08);
       obj(rape,blade,s,k*12.7,-.34,5.6,.89,4.27);
       obj(rape,blade,s,k*17.8,-.4,5.6,.81,4.26);
       flora.hedge(s,k*(edge+4.92),-.28,5.9,1.07+habitat()*.28,5,1.38+habitat()*.42);
      }
      const protectedView=(m>244510&&m<244613)||(m>226580&&m<226700);
      const hedgeLine=Math.sin(s*.023+k*14)+.51*Math.sin(s*.051+1.53*k)+.21*Math.sin(s*.095+k*2);
      if(hedgeLine>.56&&!gold&&!protectedView&&!fans){
       const form=parcel.n%3===0?2:habitat()<.61?1:0;
       flora.hedge(s+habitat()*.98,k*(edge+3.26+habitat()*.77),-.47,4.62+habitat()*2.4,1.2+habitat()*1.61,form,1.16+habitat()*.8);
       if(habitat()<.67)flora.hedge(s-.75,k*(edge+3.51),-.37,3.5,1.1+habitat()*.81,habitat()<.43?2:0,.14+habitat()*.7);
      }
      if(!protectedView&&!gold){
       if(parcel.orchard&&s%12===0){
        // Rows of fruit trees recede across selected parcels only.
        for(let j=0;j<3;j++)plantTree(s+j*2+habitat()*1.7,k*(13+j*7.5+habitat()),4.4+habitat()*2.1,habitat()*3,2);
       }else if(habitat()<.095)oak(s+habitat()*1.7,k*(11+habitat()*17),8+habitat()*9);
      }
      if(s%40===0&&k===1){
       // Put the post in the same casting and reflecting set as its
       // crossarm. A floating rectangular shadow used to cross the road.
       obj(box,wood,s,5.6,3.42,.155,7.07,.15);
       obj(box,slate,s,5.6,6.42,1.29,.108,.13);
       for(const side of [-1,1])obj(box,slate,s,5.6+side*.49,6.55,.069,.17,.082);
      }
     }
     if(s%8===0){
      if(!forest){
       const boundary=plot(s,k,c);
       const line=edge+.44+3.8+boundary.edge+Math.sin(.046*s+k)*1.46;
       const base=soil(s,k*line);
       if(habitat()<.8&&base!==null)flora.hedge(s,k*line,base-.65,8+habitat()*8,3.75+habitat()*3.05,habitat()<.49?3:1,1.24+habitat()*.7);
       // Patchy windbreaks behind the crop give depth beyond the nearest
       // hedge, with intermittent rows of Lombardy poplars in the distance.
       const rear=plants()*19+82+Math.sin(.022*s+k)*8;
       const contour=soil(s,k*rear);
       if(contour!==null){
        const canopy=.35+.45*Math.sin(.014*s+k)+.14*Math.sin(.123*s+2.7*k);
        if(canopy>-.04)flora.hedge(s,k*rear,contour-.67,20+plants()*10,6.1+plants()*5,3,1.13+plants()*.92);
        if(canopy>.47||plants()<.24)plantTree(s,k*(rear-3),11+plants()*9,plants()*3,canopy>.74?1:3);
       }
       if(s%112===0&&habitat()<.48){
        const off=k*(27+r()*7),foot=soil(s,off);
        if(foot===null||space.place(s,off,0,9.7)!==off)continue;
        const barn=rng(s+373*k),eave=3.63+barn()*1.75,style=barn();
        const walls=style<.28?cream:brick,top=style>.48?roof:slate;
        obj(box,walls,s,off,foot+eave*.5-.55,10,eave+1.1,15);
        // Keep the roof and the gables on the same local axes at bends.
        for(let i=0;i<8;i++)obj(box,walls,s,off,foot+eave+.125+i*.25,10-i*1.25,.27,14.98);
        for(const slope of [-1,1]){
         obj(box,top,s,off+slope*2.52,foot+eave+1,5.83,.21,15.6,0,slope*.39);
         obj(box,wood,s,off+slope*2.07,foot+1.76,.18,3.8,.19,0,0,0,-7.59);
         obj(box,slate,s,off+slope*.97,foot+1.69,1.93,3.49,.12,0,0,0,-7.56);
         for(let j=-2;j<=2;j++)obj(box,glass,s,off+slope*5.04,foot+eave-.92,.09,.92,1.62,0,0,0,j*2.68);
        }
        // The sliding doors sit behind their track and timber bracing.
        obj(box,wood,s,off,foot+3.54,4.87,.21,.46,0,0,0,-7.68);
        for(const a of [-1,1]){
         obj(box,wood,s,off+a*.97,foot+1.69,.13,3.83,.11,0,a*.48,0,-7.65);
         obj(box,wood,s,off+a*5.12,foot+eave-1.43,.34,.12,13.16);
        }
        obj(box,cream,s,off,foot+eave+.47,1.02,.66,.08,0,0,0,-7.55);
        const adjacent=off+8.65*k,base=soil(s,adjacent);
        if(style>.34&&base!==null&&space.place(s,adjacent,0,2.55)===adjacent)
         obj(grainStore,people,s,adjacent,base,1,.92+barn()*.4,1);
       }
      }
      const horizon=Math.sin(s*.027+1.4*k)-.29*Math.sin(s*.053+k);
      if(horizon>-.54||habitat()<.24){
       const height=8+habitat()*10;
       sapling(s+habitat()*4,k*(46+habitat()*26),height,habitat()*3,Math.floor(habitat()*3));
       if(horizon>.42)plantTree(s+4,k*(41+habitat()*16),10+habitat()*9,habitat()*3,habitat()<.57?1:0);
      }
     }
    }
   }
  }
  for(const sec of SECTORS){
   const s=c.at(sec.start)-3;
   if(s>=begin&&s<end&&!mountain)arch(s,italy?sec.name.toUpperCase()+' / '+((sec.end-sec.start)/1000).toFixed(1)+' km': 'N° '+sec.num+'    '+sec.name.toUpperCase()+'    '+'★'.repeat(sec.stars),6.4);
  }
  if(mountain){
   // Classic French col kilometre borne markers on the ascent to Col du Tourmalet.
   for(const kmLeft of [15,12,10,8,5,3,2,1]){
    const mMark=c.event.finish-kmLeft*1000,d=c.at(mMark);
    if(d>=begin&&d<end){
     const grade=(c.event.slope(mMark)*100).toFixed(1);
     const borne=mat('col'+kmLeft,0xffffff,label(`TOURMALET  ${kmLeft} km  /  ${grade}%`,'#ffdc25','#141920'));
     obj(box,cream,d,-(width(mMark)*.5+1.05),.75,.28,1.5,.28);
     obj(plane,borne,d,-(width(mMark)*.5+1.05),1.72,2.1,.46,1,-.15);
    }
   }
  }else if(c.event!==paris&&!italy){
   const sign=c.at(225700);
   if(sign>=begin&&sign<end){
    const yellow=mat('kop',0xffffff,label('KOPPENBERG   500 m   /   MAX 22%','#ffdc25','#111820'));
    obj(box,black,sign,-2.8,1,.08,2,.08);
    obj(plane,yellow,sign,-2.8,1.84,2.4,.47,1,-.15);
   }
  }else if(!italy){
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
    for(let i of [-4,0,4]){
     audience.push([1+i/4,false,1]);
     obj(viewers,stand,d,i,6.1,4,1.82,1,Math.PI);
    }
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
   if(onChunk(212177)){
    const d=c.at(212177);
    for(const k of [-1,1]){
     obj(box,cream,d,k*2.9,.45,1.02,1.13,5.8);
     obj(plane,banner('PÉVÈLE'),d,k*2.36,.51,4,.59,1,k*Math.PI/2);
    }
   }
  }
  if(begin<=0&&end>0)arch(0,mountain?'LUZ-SAINT-SAUVEUR   /   COL DU TOURMALET':c.event===paris?'PARIS–ROUBAIX    DÉPART    COMPIÈGNE':'ANTWERPEN   /   START',8);
  if(italy)for(const f of SECTORS)if(begin<=f.end&&end>f.end)arch(f.end,f.name.toUpperCase()+' / '+f.height+' m',7);
  const line=c.goal;
  if(c.end!==259700&&line>=begin&&line<end){
   arch(line,mountain?'COL DU TOURMALET   /   2115 m':italy?'SANREMO    /    VIA ROMA':c.end===259700?'ROUBAIX     /     ARRIVÉE':c.end===270800?'OUDENAARDE    /    FINISH':'FINISH',8);
   obj(box,white,line,0,.03,7,.035,.28,0,-at(line).bank);
   if(mountain){
    // Jacques Goddet stone stele at the Tourmalet summit.
    obj(box,plinth,line-2,-4.6,1.25,1.6,2.5,1.1);
    obj(box,cream,line-2,-4.6,2.75,1.1,1.1,.7);
   }
  }
  flora.finish(group);
  yield;
  for(const [m,data] of ribbons){
   const {p,uv,i,colors,plot:coords,tint,edges,bands}=data;
   const g=new T.BufferGeometry();
   if(bands)yield* buildStones(g,data,at,c,c.event===paris,begin,end);
   else{
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setIndex(i);g.computeVertexNormals();
   }
   const neighbors=[n-1,n+1].map(j=>chunks.get(j)?.userData.ends.get(m));
   group.userData.ends.set(m,smoothRows(g,edges,neighbors));
   if(data.slogans)g.setAttribute('slogan',new T.Float32BufferAttribute(data.slogans,2));
   if(tint)g.setAttribute('fieldTint',new T.Float32BufferAttribute(tint,2));
   if(coords)g.setAttribute("fieldPosition",new T.Float32BufferAttribute(coords,3));
   if(colors)g.setAttribute("color",new T.Float32BufferAttribute(colors,3));
   const mesh=new T.Mesh(g,m);
   if(bands)mesh.userData.relief=relief(g,bands);
   mesh.receiveShadow=true;group.add(mesh);
  }
  yield;
  for(const {geo,m,ms} of batches.values()){
   const variant=tufts.indexOf(geo);
   if(variant>=0){
    for(const layer of grasses[variant])group.add(grassPatch(layer,grass,ms));
    continue;
   }
   if(geo.userData.sward){
    // Share the layered northern grass batches, including near-field
    // blades, sub-metre gusts and their smooth reduction with distance.
    const patches=ms.map((matrix,i)=>matrix.clone().multiply(new T.Matrix4().makeScale(.77,.19+(i%3)*.039,3.98)));
    for(const layer of grasses[n%3])group.add(grassPatch(layer,grass,patches));
   }
   const mesh=new T.InstancedMesh(geo===viewers?seats(audience):geo,m,ms.length);
   ms.forEach((a,i)=>mesh.setMatrixAt(i,a));
   mesh.computeBoundingSphere();
   if(geo===viewers){
    mesh.customDepthMaterial=standDepth;
    mesh.userData.ownGeometry=true;
   }
   mesh.castShadow=!!geo.userData.architecture||!!m.userData.liguria||(mountain&&m===pineMat)||m===mats.kiln||m===mats.clay||(stadium&&(m===mats.navy||m===mats.canopy))||m===hay||m===zinc||boughs.includes(m)||m===stand||m===brick||m===redBrick||m===people||m===wood||m===roof||m===slate||
     m===black||m===cream||m===slab||m===white||m===plinth||m===mats.terra||m===mats.flue||m===mats.villa0||m===mats.villa1||m===mats.villa2||m===mats.shutter0||m===mats.shutter1||m===mats.shutter2||m===mats.shutter3;
   mesh.receiveShadow=m!==blade;
   // Leave the ground, grass blades, fine barrier bars and road itself
   // out of the planar pass. They contribute little at its resolution.
   if(geo.userData.architecture||m.userData.liguria||m===mats.kiln||m===mats.clay||(stadium&&m===mats.navy)||boughs.includes(m)||m===stand||geo===plane||m===brick||m===wood||m===slate||
      canopies.includes(geo)||m===glass||m===cream||m===roof||m===black||geo===van||geo===motorbike||geo===supportCar||m===flags.poleCloth||
      geo===party.cloth||geo===party.festoon||m===flags.railCloth)mesh.layers.enable(1);
   mesh.userData.reflect=mesh.layers.isEnabled(1);mesh.userData.source=geo;group.add(mesh);
  }
  return group;
 }
 // Construct the next 40 m while it is still outside the visible range.
 // A restart, jump or orbit can still request a section synchronously.
 // Never display half a road, and do not depend on idle callbacks firing.
 const materials=new Set(),sight=visibility(),stats={bytes:0,ahead:8,hidden:0};
 let rowsPerMetre=22,ahead=8,slice=1.4,pending,details={},station,scheduled,closed=false,range;
 function stream(budget,pressure,speed,fog,options,s,time){
  details=options;rowsPerMetre=budget.rows;
  const n=Math.floor(s/40);
  const plan=streamPlan(budget,stats.bytes+(pending?.bytes||0),pressure,speed,fog,station==null?0:ahead);
  slice=plan.slice;
  // Fade the horizon before retiring a section. Only grow when the
  // next one has finished building, avoiding a double build at a boundary.
  const limit=k=>k===8?312:k*40-24;
  if(station==null)ahead=plan.ahead;
  const dt=Math.max(0,Math.min(.25,time-(stats.time??time)));
  stats.time=time;
  if(plan.ahead>ahead&&pending?.key===n+ahead+1&&pending.result?.done&&!pending.warm?.length
    &&range>=limit(ahead))ahead++;
  const target=limit(Math.min(ahead,plan.ahead));
  range=range==null?target:range+Math.max(-dt*30,Math.min(dt*26,target-range));
  if(plan.ahead<ahead&&range<=target&&station!==n)ahead--;
  station=n;stats.ahead=ahead;
  return range;
 }
 function close(){
  closed=true;
  if(scheduled!=null)globalThis.cancelIdleCallback?.(scheduled);
  alpine?.close();
 }
 function warm(job){
  if(!job.warm?.length||scheduled!=null)return;
  if(!globalThis.requestIdleCallback){job.warm.shift()();return}
  scheduled=requestIdleCallback(()=>{
   scheduled=null;
   if(!closed&&pending===job)job.warm.shift()?.();
  },{timeout:120});
 }
 function make(key){
  const job=pending?.key===key?pending:{iterator:build(key)};
  if(job===pending)pending=null;
  while(!job.result?.done)job.result=job.iterator.next();
  const group=job.result.value;
  for(const mesh of group.children)materials.add(mesh.material);
  group.userData.bytes=sectionBytes(group);
  stats.bytes+=group.userData.bytes;
  scene.add(group);chunks.set(key,group);
 }
 function prepare(key,cam){
  if(chunks.has(key)||key*40>=ring)return;
  if(pending?.key!==key)pending={key,iterator:build(key)};
  if(pending.result?.done){
   // The decoded maps are shared. Upload one new map or compile one
   // new material at a time before its section joins the live scene.
   warm(pending);
   return;
  }
  const start=performance.now();
  do{
   pending.result=pending.iterator.next();
  }while(!pending.result.done&&performance.now()-start<slice);
  if(pending.result.done)pending.bytes=sectionBytes(pending.result.value);
  if(pending.result.done&&renderer){
   const queue=pending.warm=[];
   for(const mesh of pending.result.value.children){
    const material=mesh.material;
    if(materials.has(material))continue;
    materials.add(material);
    for(const map of [material.map,material.normalMap,material.displacementMap]){
     if(map)queue.push(()=>renderer.initTexture(map));
    }
    queue.push(()=>{
     // Three uses KHR_parallel_shader_compile when present. Do not
     // await completion on the render path. Normal rendering is the fallback.
     if(renderer.compileAsync&&renderer.extensions?.has('KHR_parallel_shader_compile'))
      renderer.compileAsync(mesh,cam,scene).catch(()=>materials.delete(material));
     else renderer.compile(mesh,cam,scene);
    });
   }
  }
 }

 function update(s,cam,aerial=false,shadows=true,reverse=false,pack){
  cam.updateMatrixWorld();

  sky.position.copy(cam.position);if(tiles){boats(cam.position);tiles(cam.position);air.landAxis.value.copy(inlandAxis(at,s))}else if(alpine)alpine.update(cam.position);
  const n=Math.floor(s/40);
  // Keep the low sun's up-light casters even after the rider has passed.
  // Three culls against the light camera, independently of the view camera.
  const first=n-(reverse?8:aerial?3:shadows?3:1);
  if(venue&&s>=ring-550&&!chunks.has('oval'))make('oval');
  // One lap later the riders pass the open gate. Keep its asphalt,
  // barriers and spectators, even when resuming from a saved final lap.
  if(venue&&s>=ring-180){
   for(let j=Math.ceil((ring-120)/40);j*40<ring;j++)if(!chunks.has(j))make(j);
  }
  for(let j=first;j<=n+ahead&&j*40<ring;j++)if(!chunks.has(j))make(j);
  prepare(n+ahead+1,cam);
  const frustum=sight.begin(cam,chunks);
  const sparse=details.vegetation==='low'||(details.battery&&details.vegetation==='auto');
  for(const [j,g] of chunks){
   if(j==='oval')continue;
   const distance=j*40-s;
   for(const mesh of g.children){
    if(mesh.userData.grass){
     mesh.userData.grass(cam.position,frustum,sparse,sight);
     continue;
    }
    if(mesh.userData.relief){
     mesh.visible=mesh.userData.relief(cam.position,frustum);
     continue;
    }
    if(mesh.userData.plants||mesh.userData.reflect){
     if(distance<64&&distance>-92)mesh.layers.enable(1);else mesh.layers.disable(1);
    }
    const src=mesh.userData.source;
    if(!src)continue;
    const isDeck=air.deck?.value>.5;
    if(src.userData.architecture)mesh.visible=Math.abs(distance)<((air.compact.value||isDeck)?110:155);
    if(src===panel)mesh.geometry=distance>(mesh.geometry===panel?(isDeck?18:37):(isDeck?14:30))?distantPanel:panel;
    // Bare branches cast well past the visible crown at low sun.
    if(src===branch)mesh.visible=distance<(sparse?45:90)||(shadows&&mesh.castShadow);
    if(src===rubble||src===rape)mesh.visible=distance<(sparse?54:90);
   }
  }
  flags.position.value.copy(at(s).pos);
  const audience=animateFans(chunks,s,cam,pack,details,sight,shadows);
  stats.hidden=sight.hidden;stats.staged=pending?.bytes||0;
  for(const [j,g] of chunks)if(j!=='oval'&&!(venue&&j*40>=ring-120)&&(j<first||j>n+ahead)){
   stats.bytes-=g.userData.bytes;scene.remove(g);
   for(const o of g.children){
    if(o.isInstancedMesh)o.dispose();
    if(!o.isInstancedMesh||o.userData.ownGeometry)o.geometry.dispose();
   }
   chunks.delete(j);
  }
  return audience;
 }
 return {update,stream,close,stats,at,highEye,images,materials,climate:air,cards:[stand,...boughs,blade,grass]};
}
