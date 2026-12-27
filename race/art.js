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
const rand=rng(141);
function paint(w,h,draw,grain=0){
 const c=document.createElement('canvas');c.width=w;c.height=h;
 const g=c.getContext('2d',{willReadFrequently:true});draw(g,w,h);
 if(grain){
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
const source={...surfaces,day,farm_furrows,farm_furrowsN,farm_soil,farm_soilN,leafy_grass,leafy_grassN,sparse_grass,sparse_grassN,withered_grass,withered_grassN,grove,supporters,pave,relief,grass,wall,roof,bark,depth,tarmac,sky,earth};
const photos={};
await Promise.all(Object.entries(source).map(async ([name,url])=>{
 const im=new Image();im.src=url;await im.decode();photos[name]=im;
}));
function scan(name){
 let image=photos[name];
 if(name.startsWith('farm_furrows')){
  // The scanned bed includes two cross-banks. Tile the long run only.
  const crop=document.createElement('canvas'),w=image.width;
  crop.width=Math.round(.64*w);crop.height=image.height;
  crop.getContext('2d').drawImage(image,.18*w,0,.64*w,image.height,0,0,crop.width,crop.height);
  image=crop;
 }
 const t=new T.Texture(image);
 if(!name.endsWith('N')&&!name.endsWith('Data')&&!['relief','depth'].includes(name))t.colorSpace=T.SRGBColorSpace;
 t.wrapT=T.RepeatWrapping;t.wrapS=name.startsWith("farm_furrows")?T.MirroredRepeatWrapping:T.RepeatWrapping;t.anisotropy=6;t.needsUpdate=true;
 return t;
}
export function art(){
 const road=paint(1024,1024,(g,w,h)=>{
  g.drawImage(photos.tarmac,0,0,w,h);
  for(const x of [51,962])rect(g,'#f3efe0bb',x,0,12,h);
  rect(g,'#fdf7e4c9',504,0,16,392);
  for(let n=0;n<8000;n++)rect(g,'#34302c30',rand()*w,rand()*h,rand()*4,rand()*7);
 });
 const turf=paint(512,512,g=>{
  g.drawImage(photos.grass,0,0);
  g.globalCompositeOperation='screen';g.globalAlpha=.48;g.drawImage(photos.earth,0,0);
 });
 const concrete=paint(512,512,g=>{
  rect(g,'#cabbaa',0,0,512,512);rect(g,'#75ceef',0,0,36,512);
  for(const [x,c] of [[54,'#262522'],[119,'#b63226'],[370,'#487abd']])rect(g,c,x,0,3,512);
  rect(g,'#0002',0,0,512,2);
 },22);
 const crown=paint(512,512,g=>{
  for(let i=0;i<150;i++){
   const a=rand()*6.283,d=Math.sqrt(rand())*191;
   const x=256+d*Math.cos(a),y=256+d*Math.sin(a)*.89;
   const light=18+(512-y)*.054+rand()*12;
   for(let j=0;j<175;j++){
    const v=rand()*6.28,l=Math.sqrt(rand())*51;
    g.fillStyle='hsl('+(66+rand()*35)+' '+(34+rand()*32)+'% '+(light+rand()*18-8)+'%)';
    g.beginPath();g.ellipse(x+Math.sin(v)*l,y+Math.cos(v)*l,1+rand()*4,2+rand()*5,v,0,6.3);g.fill();
   }
  }
 },33);
 const shadow=paint(128,128,g=>{
  const a=g.createRadialGradient(64,64,2,64,64,64);a.addColorStop(0,'#18120ddd');a.addColorStop(1,'#18120d00');rect(g,a,0,0,128,128);
 });
 return {road,turf,crown,concrete,shadow,...Object.fromEntries(Object.keys(source).map(k=>[k,scan(k)]))};
}
export function label(text,bg='#123c72',fg='#ffffff'){
 return paint(1024,128,g=>{
  rect(g,bg,0,0,1024,128);g.textAlign='center';g.fillStyle=fg;g.font='900 72px sans-serif';g.fillText(text,512,90,974);
 });
}
