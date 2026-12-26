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
const source={pave,relief,grass,wall,roof,bark,depth,tarmac,sky,earth};
const photos={};
await Promise.all(Object.entries(source).map(async ([name,url])=>{
 const im=new Image();im.src=url;await im.decode();photos[name]=im;
}));
function scan(name){
 const t=new T.Texture(photos[name]);
 if(!['relief','depth'].includes(name))t.colorSpace=T.SRGBColorSpace;
 t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=6;t.needsUpdate=true;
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
 const tree=paint(768,1024,g=>{
  function branch(x,y,a,l,d){
   const X=x+Math.sin(a)*l,Y=y-Math.cos(a)*l;
   g.strokeStyle=d>4?'#41392b':'#504431';g.lineWidth=.7+d**2*.52;
   g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke();
   if(d>0){
    for(let i of [-1,0,1])branch(X,Y,a*.84+i*(.29+rand()*.54),l*(.61+rand()*.18),d-1);
   }else{
    for(let n=0;n<18;n++){
     g.fillStyle='hsl('+(72+rand()*24)+' 39% '+(12+rand()*24+X*.016-Y*.011)+'%)';
     g.beginPath();g.ellipse(X+rand()*55-26,Y+rand()*52-33,2+rand()*8,2+rand()*6,rand()*3,0,7);g.fill();
    }
   }
  }
  g.translate(384,1024);g.scale(.65,.84);branch(0,0,0,270,7);
 },21);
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
 return {road,turf,tree,crown,concrete,shadow,...Object.fromEntries(Object.keys(source).map(k=>[k,scan(k)]))};
}
export function label(text,bg='#123c72',fg='#ffffff'){
 return paint(1024,128,g=>{
  rect(g,bg,0,0,1024,128);g.textAlign='center';g.fillStyle=fg;g.font='900 72px sans-serif';g.fillText(text,512,90,974);
 });
}
