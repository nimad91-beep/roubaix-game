import canopy from './maps/canopy.js';
import hedgerow from './maps/hedgerow.js';
import * as surfaces from './maps/surfaces.js';
import day from './maps/day.js';
import farm_furrows from './maps/farm_furrows.js';
import farm_furrowsN from './maps/farm_furrowsN.js';
import farm_soil from './maps/farm_soil.js';
import farm_soilN from './maps/farm_soilN.js';
import leafy_grass from './maps/leafy_grass.js';
import leafy_grassN from './maps/leafy_grassN.js';
import sparse_grass from './maps/sparse_grass.js';
import sparse_grassN from './maps/sparse_grassN.js';
import withered_grass from './maps/withered_grass.js';
import withered_grassN from './maps/withered_grassN.js';
import supportersaa from './maps/supportersaa.js';
import supportersab from './maps/supportersab.js';
import supportersac from './maps/supportersac.js';
const supporters='data:image/webp;base64,'+supportersaa+supportersab+supportersac;
import groveaa from './maps/groveaa.js';
import groveab from './maps/groveab.js';
import groveac from './maps/groveac.js';
import grovead from './maps/grovead.js';
import groveae from './maps/groveae.js';
import groveaf from './maps/groveaf.js';
const grove='data:image/webp;base64,'+groveaa+groveab+groveac+grovead+groveae+groveaf;
import pave from './maps/pave.js';
import relief from './maps/relief.js';
import grass from './maps/grass.js';
import wall from './maps/wall.js';
import roof from './maps/roof.js';
import bark from './maps/bark.js';
import depth from './maps/depth.js';
import tarmac from './maps/tarmac.js';
import sky from './maps/sky.js';
import earth from './maps/earth.js';
import * as T from 'three';
export function rng(seed){
 let x=seed|0;
 return ()=>((x=Math.imul(x,1664525)+1013904223>>>0)/4294967296);
}

function paint(w,h,draw,grain=0){
 const c=document.createElement('canvas');c.width=w;c.height=h;
 const g=c.getContext('2d',{willReadFrequently:true});draw(g,w,h);
 if(grain){
  const rand=rng(141);
  const img=g.getImageData(0,0,w,h),p=img.data;
  for(let i=0;i<p.length;i+=4){
   const d=(rand()+rand()-1)*grain;
   for(let j=0;j<3;j++)p[i+j]+=d;
  }
  g.putImageData(img,0,0);
 }
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;
 t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t;
}
const rect=(g,c,...args)=>{g.fillStyle=c;g.fillRect(...args)};

// Decode once. The same image sources back every stage and are bundled for offline use.
import italyfacade from './maps/italyfacade.js';
import italyleaves from './maps/italyleaves.js';
import italystone from './maps/italystone.js';
import italystoneN from './maps/italystoneN.js';
import italycrag from './maps/italycrag.js';
import italycragN from './maps/italycragN.js';
import cafe from './maps/cafe.js';
import bay from './maps/bay.js';
import cliff from './maps/cliff.js';
import cliffN from './maps/cliffN.js';
import grassRock from './maps/grassRock.js';
import grassRockN from './maps/grassRockN.js';
import trail from './maps/trail.js';
import trailN from './maps/trailN.js';
import wildwood from './maps/wildwood.js';
import wildwoodN from './maps/wildwoodN.js';
import herbs from './maps/herbs.js';
import swellData from './maps/swellData.js';
import cyclists from './maps/cyclists.js';
import spectators from './maps/spectators.js';
const source={cyclists,spectators,trail,trailN,wildwood,wildwoodN,herbs,swellData,cafe,bay,cliff,cliffN,grassRock,grassRockN,italyfacade,italyleaves,italystone,italystoneN,italycrag,italycragN,...surfaces,canopy,hedgerow,day,farm_furrows,farm_furrowsN,farm_soil,farm_soilN,leafy_grass,leafy_grassN,sparse_grass,sparse_grassN,withered_grass,withered_grassN,grove,supporters,pave,relief,grass,wall,roof,bark,depth,tarmac,sky,earth};
export let desktopMaps=typeof __HD_MAPS__ !== 'undefined' && __HD_MAPS__;
const photos={};
let activePack;
export async function loadTextures(pack=null){
 if(activePack===pack)return;
 const changes=activePack===undefined?{...source,...pack}:pack||
  Object.fromEntries(Object.keys(activePack).map(key=>[key,source[key]]));
 const images=await Promise.all(Object.entries(changes).map(async ([name,url])=>{
  const im=new Image();im.src=url;await im.decode();return [name,im];
 }));
 Object.assign(photos,Object.fromEntries(images));
 delete photos.coverage;
 activePack=pack;
 desktopMaps=!!pack||(typeof __HD_MAPS__ !== 'undefined' && __HD_MAPS__);
}
// Bake coverage before generating the mip chain. The botanical atlas
// contains a pale photographic matte between fine stems. With ordinary
// RGBA averaging the edges become opaque white clumps at riding distance.
function leafCoverage(im){
 const c=document.createElement('canvas');
 c.width=im.width;c.height=im.height;
 const g=c.getContext('2d');g.drawImage(im,0,0);
 const frame=g.getImageData(0,0,c.width,c.height),p=frame.data;
 for(let i=0;i<p.length;i+=4){
  const r=p[i],v=p[i+1],b=p[i+2];
  const white=Math.min(r,v,b);
  const a=Math.min(1,p[i+3]/220,Math.max(0,(211-white)/72));
  p[i+3]=255*a;
  // Extend leaf colour into antialiased boundary pixels.
  const blend=Math.min(1,a*1.6);
  p[i]=r*blend+88*(1-blend);p[i+1]=v*blend+99*(1-blend);p[i+2]=b*blend+48*(1-blend);
 }
 g.putImageData(frame,0,0);return c;
}
function scan(name){
 let image=photos[name];
 if(name==='herbs')image=photos.coverage??=leafCoverage(image);
 if(name.startsWith('farm_furrows')){
  // The scanned bed includes two cross-banks. Tile the long run only.
  const crop=document.createElement('canvas'),w=image.width;
  crop.width=Math.round(.64*w);crop.height=image.height;
  crop.getContext('2d').drawImage(image,.18*w,0,.64*w,image.height,0,0,crop.width,crop.height);
  image=crop;
 }
 const t=new T.Texture(image);
 if(!name.endsWith('N')&&!name.endsWith('Data')&&!['relief','depth'].includes(name))t.colorSpace=T.SRGBColorSpace;
 t.wrapT=T.RepeatWrapping;t.wrapS=name.startsWith("farm_furrows")?T.MirroredRepeatWrapping:T.RepeatWrapping;t.anisotropy=desktopMaps?16:6;
 // Keep anisotropic albedo in grazing road views. Filtering every
 // channel of a displaced stone six times costs more than its silhouette.
 if(name.endsWith('N')||name.endsWith('Data')||name==='relief'||name==='depth')t.anisotropy=desktopMaps?8:2;
 if(name==='swellData'||name==='herbs')t.anisotropy=4;
 if(name==='day'||name==='sky')t.anisotropy=1;
 if(name==='cyclists'||name==='spectators'||name==='herbs'||name==='cafe'||name==='bay'||name==='italyleaves'||name==='italyfacade')t.wrapS=t.wrapT=T.ClampToEdgeWrapping;
 if(name==='canopy'||name==='hedgerow'||name==='grove'){
  t.wrapS=t.wrapT=T.ClampToEdgeWrapping;t.anisotropy=2;
 }
 t.needsUpdate=true;
 return t;
}
export function art(){
 const turf=paint(512,512,g=>{
  g.drawImage(photos.grass,0,0);
  g.globalCompositeOperation='screen';g.globalAlpha=.48;g.drawImage(photos.earth,0,0);
 });
 const concrete=paint(512,512,g=>{
  rect(g,'#cabbaa',0,0,512,512);rect(g,'#75ceef',0,0,36,512);
  for(const [x,c] of [[54,'#262522'],[119,'#b63226'],[370,'#487abd']])rect(g,c,x,0,3,512);
  rect(g,'#0002',0,0,512,2);
 },22);
 const shadow=paint(128,128,g=>{
  const a=g.createRadialGradient(64,64,2,64,64,64);a.addColorStop(0,'#18120ddd');a.addColorStop(1,'#18120d00');rect(g,a,0,0,128,128);
 });
 return {turf,concrete,shadow,...Object.fromEntries(Object.keys(source).map(k=>[k,scan(k)]))};
}
export function label(text,bg='#123c72',fg='#ffffff'){
 return paint(1024,128,g=>{
  rect(g,bg,0,0,1024,128);g.textAlign='center';g.fillStyle=fg;g.font='900 72px sans-serif';g.fillText(text,512,90,974);
 });
}

// Thin unicode arrows can vanish in a distant camera or on a machine
// with fallback fonts. Draw the same right-turn chevrons on every device.
export function chevrons(){
 return paint(512,96,g=>{
  rect(g,'#ffbe29',0,0,512,96);
  g.fillStyle='#192641';
  for(let i=0;i<5;i++){
   const x=18+100*i;
   g.beginPath();
   for(const [a,b] of [[0,7],[37,7],[77,48],[37,89],[0,89],[40,48]])g.lineTo(a+x,b);
   g.closePath();g.fill();
  }
 });
}
