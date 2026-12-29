import * as T from 'three';
import {foot,aurelia,finish} from './poggio.js';

// Distant slopes are scenery. Fit a shared carpet below the measured
// carriageway, including both arms of a hairpin, rather than extruding a
// full-width field from each arm through the opposite road.
export function hills(scene,at,images){
 const cells=new Map(),key=(x,z)=>x*10000+z;
 for(let s=foot-160;s<=finish+320;s+=5){
  const p=at(s).pos;
  const x=Math.floor(p.x/64),z=Math.floor(p.z/64);
  for(let i=-5;i<=5;i++)for(let j=-5;j<=5;j++){
   const k=key(x+i,z+j);
   if(!cells.has(k))cells.set(k,{x:x+i,z:z+j,points:[]});
   cells.get(k).points.push(p);
  }
 }
 const material=new T.MeshLambertMaterial({map:images.turf,vertexColors:true,side:T.DoubleSide});
 const tint=new T.Color();
 function height(x,z){
  const cell=cells.get(key(Math.floor(x/64),Math.floor(z/64)));
  let weight=0,h=0,dist=Infinity,cap=Infinity;
  for(const p of cell?.points||[]){
   const d=(p.x-x)**2+(p.z-z)**2;
   if(d<110)cap=Math.min(cap,p.y-.65);
   dist=Math.min(dist,d);
   const v=1/(d+25)**2;
   weight+=v;h+=v*(p.y+.285*(z-p.z));
  }
  return Math.min(cap,(weight?h/weight:0)-1.2+Math.min(1,dist/1600)*(3*Math.sin(x*.082)+2*Math.cos(z*.13)));
 }
 for(const tile of cells.values()){
  const x=tile.x*64,z=tile.z*64;
  if(!tile.points.some(p=>Math.hypot(p.x-x-32,p.z-z-32)<290))continue;
  const g=new T.PlaneGeometry(64,64,16,16).rotateX(-Math.PI/2);
  const a=g.attributes.position,colors=[];
  for(let i=0;i<a.count;i++){
   const u=x+32+a.getX(i),v=z+32+a.getZ(i);
   a.setXYZ(i,u,height(u,v),v);
   const plot=Math.sin(Math.floor(u/31)*9+Math.floor(v/18)*12);
   tint.set(0xa6af76).multiplyScalar(1.45+.32*plot);
   colors.push(tint.r,tint.g,tint.b);
   g.attributes.uv.setXY(i,u/9,v/9);
  }
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();
  const mesh=new T.Mesh(g,material);mesh.receiveShadow=true;scene.add(mesh);
 }
}
// South-facing breaks in the hillside overlook the Ligurian Sea.
export const horizon=`
 vec3 ray=normalize(skyView);
 float below=-ray.y-.0022*sqrt(max(0.,cameraPosition.y));
 float water=smoothstep(.15,.43,-ray.z)*smoothstep(0.,.019,below);
 vec3 sea=mix(hazeColor,vec3(.035,.255,.37),smoothstep(.0,.32,below)*(.95-.51*skyMix));
 sea+=.032*sin(225.*below+ray.x*6.+elapsed*.38)*smoothstep(.02,.2,below);
 diffuseColor.rgb=mix(diffuseColor.rgb,sea,water);
`;
