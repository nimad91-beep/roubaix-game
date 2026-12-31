import * as T from 'three';
import {rng} from './art.js';

// A single instanced assembly per doorway. Reserve a white border on the
// atlas for the stone, mouldings and hardware that use solid vertex colours.
export function makeDoorway(box,mat,images){
 const canvas=document.createElement('canvas');
 canvas.width=256;canvas.height=512;
 const g=canvas.getContext('2d'),rand=rng(848);
 function fill(color,...bounds){g.fillStyle=color;g.fillRect(...bounds)}
 fill('#fff',0,0,256,512);
 fill('#23413e',0,32,256,480);
 for(const x of [18,136]){
  for(const [y,h] of [[225,119],[360,122]]){
   fill('#0e2926',x,y,102,h);
   fill('#608078',x+3,y+3,99,h-3);
   fill('#203936',x+9,y+9,84,h-18);
   fill('#375951',x+15,y+15,72,h-30);
  }
 }
 for(let i=0;i<1100;i++){
  const y=40+rand()*465;
  fill(i%2?'#fadfbd0d':'#00121420',rand()*256,y,rand()*2,Math.min(504-y,rand()*88));
 }
 for(let i=0;i<4;i++)for(let j=0;j<2;j++){
  const x=17+i*57,y=54+j*76;
  fill('#0c201f',x,y,52,71);
  fill(j?'#6c8481':'#98b4bd',x+3,y+4,47,65);
  fill('#ffffff55',x+5,y+5,3,61);
  fill('#e7c992',x+1,y+70,51,2);
 }
 const map=images.doorway=new T.CanvasTexture(canvas);
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 const material=mat('doorway',0xffffff,map,{vertexColors:true});
 const positions=[],colors=[],uv=[],indices=[];
 const a=box.attributes;
 function block(x,y,z,w,h,d,color,paint=false){
  const first=positions.length/3,c=new T.Color(color);
  for(let i=0;i<a.position.count;i++){
   positions.push(x+w*a.position.getX(i),y+h*a.position.getY(i),z+d*a.position.getZ(i));
   colors.push(c.r,c.g,c.b);
   if(paint&&a.normal.getX(i)>0)uv.push(a.uv.getX(i),a.uv.getY(i)*.93);
   else uv.push(.5,.97);
  }
  for(const i of box.index.array)indices.push(first+i);
 }
 // Local +X points towards the pavement. Recess the leaf behind a stone
 // surround, with two projecting steps, a drip edge and paired corbels.
 const stone=0xead8b8,base=0xa79a86;
 block(.077,1.31,0,.125,2.29,1.23,0xffffff,true);
 block(.29,.048,0,.61,.104,1.92,base);
 block(.21,.134,0,.46,.085,1.72,stone);
 for(const side of [-1,1]){
  const z=side*.696;
  block(.14,1.29,z,.31,2.34,.174,stone);
  block(.174,.369,z,.389,.39,.237,base);
  block(.211,2.33,z,.44,.225,.21,base);
  block(.26,2.424,z,.55,.09,.253,stone);
 }
 block(.227,2.53,0,.51,.168,1.83,stone);
 block(.306,2.647,0,.655,.079,1.99,base);
 block(.157,1.12,-.49,.044,.23,.087,0xb8823b);
 block(.21,1.17,-.431,.085,.045,.184,0xf5c978);
 block(.159,.91,0,.047,.061,.41,0xd19c52);
 const mesh=new T.BufferGeometry();
 for(const [key,data,size] of [['position',positions,3],['color',colors,3],['uv',uv,2]])
  mesh.setAttribute(key,new T.Float32BufferAttribute(data,size));
 mesh.setIndex(indices);mesh.computeVertexNormals();
 mesh.userData.architecture=true;
 return (obj,s,front,base=0,scale=1)=>{
  obj(mesh,material,s,front,base,1,scale,1,front>0?0:Math.PI);
 };
}
