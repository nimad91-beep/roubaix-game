// Sweep the actual streamed meshes against slabs across the road. This
// is deliberately independent of the planting code and its distance math.
import assert from 'node:assert/strict';
import * as T from 'three';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
globalThis.Image=class {width=1536;height=1024;decode(){}};
const context=new Proxy({
 measureText(){return {width:500}},
 getImageData(){return {data:new Uint8Array(0)}},
 createLinearGradient(){return {addColorStop(){}}},createRadialGradient(){return {addColorStop(){}}}
},{get:(o,k)=>o[k]??(()=>{})});
globalThis.document={createElement:()=>({getContext:()=>context})};
const from=name=>pathToFileURL(resolve(process.argv[2]||'.','race',name));
const {landscape}=await import(from('world.js'));
await (await import(from('art.js'))).loadTextures?.();
const {Course,modes}=await import(from('sim.js'));
const {branchwork}=await import(from('roadside.js'));
const {stations}=await import(from('farms.js'));
const limbs=branchwork().attributes.position.count;
const height=+(process.env.CLEAR_HEIGHT||22);
const sizeOf={Canopy:2*7*6,Hedgerow:5*4,Field:2*stations.filter(x=>x>=3.8).length};
const cam=new T.PerspectiveCamera(54,1.6,.09,500);
const box=new T.Box3(),tri=new T.Triangle(),matrix=new T.Matrix4(),point=new T.Vector3();
const totals={},samples=[],counts={};
let sections=0,plants=0,metres=0;
function audit(id){
 const c=new Course(modes[id]),scene=new T.Scene(),world=landscape(scene,c,undefined,!!process.env.EXTREME),{at}=world;
 const start=c.at(c.start),end=c.goal,ring=c.at(c.event.track);
 const bins=new Map(),visited=new WeakSet(),hits={};
 const key=(x,z)=>x*100000+z;
 // Overlapping one-metre slabs cover both paved edges and every rider
 // height, plus the high camera. Use the actual path and banking.
 for(let d=Math.floor(start)-28;d<end+3;d++){
  const {pos:p,a,bank}=at(d),r=c.event.width(c.metres(d))/2;
  const row={x:p.x,y:p.y,z:p.z,si:Math.sin(a),co:Math.cos(a),r,bank,d};
  const cell=key(Math.floor(p.x/12),Math.floor(p.z/12));
  if(!bins.has(cell))bins.set(cell,[]);
  bins.get(cell).push(row);
  metres++;
 }
 function test(o,kind,station){
  const g=o.geometry,src=g.attributes.position,indices=g.index.array;
  const count=o.isInstancedMesh?o.count:src.count/sizeOf[kind];
  assert(Number.isInteger(count));
  counts[kind]=(counts[kind]||0)+count;
  const size=src.count/(o.isInstancedMesh?1:count),stride=indices.length/(o.isInstancedMesh?1:count);
  const pts=Array.from({length:size},()=>new T.Vector3()),local=pts.map(()=>new T.Vector3());
  for(let i=0;i<count;i++){
   const first=o.isInstancedMesh?0:i*size,begin=o.isInstancedMesh?0:i*stride;
   if(o.isInstancedMesh)o.getMatrixAt(i,matrix);
   if(kind!=='Field')plants++;
   let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity;
   for(let j=0;j<size;j++){
    const p=pts[j].fromBufferAttribute(src,first+j);
    if(o.isInstancedMesh)p.applyMatrix4(matrix);
    x0=Math.min(x0,p.x);x1=Math.max(x1,p.x);z0=Math.min(z0,p.z);z1=Math.max(z1,p.z);
   }
   const wind=(kind==='Grove'||kind==='Leaf crown')?.013*point.setFromMatrixScale(matrix).x:kind==='Canopy'||kind==='Hedgerow'?.21:0;
   let closest=null;
   for(let x=Math.floor((x0-5)/12);x<=Math.floor((x1+5)/12);x++)
    for(let z=Math.floor((z0-5)/12);z<=Math.floor((z1+5)/12);z++){
     const rows=bins.get(key(x,z));
     if(!rows)continue;
     for(const row of rows){
      const {x:cx,z:cz,r,co,si,d,bank}=row;
      if(station!==null&&Math.abs(station-d)>410)continue;
      if(station===null&&d<ring-575)continue;
      const dx=Math.max(0,cx-x1,x0-cx),dz=Math.max(0,cz-z1,z0-cz);
      if(dx*dx+dz*dz>(r+wind+.35)**2)continue;
      const radius=r+wind+.1,front=.64+wind;
      let min=Infinity,max=-Infinity,back=Infinity,ahead=-Infinity;
      for(let j=0;j<size;j++){
       const p=pts[j],x=p.x-cx,z=p.z-cz;
       const l=z*si-x*co,s=x*si+z*co;
       local[j].set(l,p.y-row.y-l*bank,s);
       min=Math.min(min,l);max=Math.max(max,l);back=Math.min(back,s);ahead=Math.max(ahead,s);
      }
      if(min>radius||max<-radius||back>front||ahead<-front)continue;
      box.min.set(-radius,kind==='Field'?.015:-.05,-front);box.max.set(radius,height,front);
      for(let j=begin;j<begin+stride;j+=3){
       tri.a=local[indices[j]-first];tri.b=local[indices[j+1]-first];tri.c=local[indices[j+2]-first];
       if(!box.intersectsTriangle(tri))continue;
       const lateral=Math.max(0,Math.min(tri.a.x,tri.b.x,tri.c.x),-Math.max(tri.a.x,tri.b.x,tri.c.x));
       if(!closest||lateral<closest.lateral)closest={id,kind,station,m:Math.round(c.metres(d)),d,lateral,edge:r};
      }
     }
    }
   if(closest){
    hits[kind]=(hits[kind]||0)+1;
    totals[kind]=(totals[kind]||0)+1;
    samples.push(closest);
   }
  }
 }
 function update(d){
  cam.position.copy(at(d-7,0,4.6).pos);cam.lookAt(at(d+4).pos);
  world.update(d,cam,true);
  for(const g of scene.children){
   if(!g.userData.fans||visited.has(g))continue;
   visited.add(g);sections++;
   let station=g.userData.lap?null:g.userData.section+20;
   if(Number.isNaN(station)){
    // Earlier preview builds do not store the section on the group.
    const road=g.children.find(o=>o.material.map===world.images.tarmac||o.material.map===world.images.leafy_grass);
    const surface=g.children.find(o=>o.geometry?.attributes.uv&&!o.isInstancedMesh&&!o.userData.plants);
    const p=point.fromBufferAttribute((road&&!road.isInstancedMesh?road:surface).geometry.attributes.position,0);
    let best=Infinity;
    for(let k=Math.floor(d/40)-3;k<=Math.floor(d/40)+8;k++){
     const gap=at(k*40).pos.distanceToSquared(p);
     if(gap<best){best=gap;station=k*40+20}
    }
   }
   for(const o of g.children){
    if(['Straw bale','Grain silo','Leaf crown','Rooted tree'].includes(o.geometry.name))test(o,o.geometry.name,station);
    else if(o.userData.plants)test(o,o.name,station);
    else if((id===4||id===8||process.env.FIELDS)&&o.geometry.attributes.fieldPosition)test(o,'Field',station);
    else if(o.material.map===world.images.grove)test(o,'Grove',station);
    else if(o.material.map===world.images.bark&&o.geometry.type==='CylinderGeometry')test(o,'Trunk',station);
    else if(o.isInstancedMesh&&o.geometry.attributes.position.count===limbs)test(o,'Limb',station);
   }
  }
 }
 for(let d=start;d<Math.min(end,ring);d+=440)update(d);
 if(ring<end)update(ring+1);
 console.log(c.title,JSON.stringify(hits),'sections',sections,'plants',plants);
}
for(const i of (process.env.ROUTES||'0,1,2,3,4,6,7,8,5').split(','))audit(+i);
console.log({sections,metres,plants,height,counts,totals});
assert(plants>0&&metres>0&&height>=1);
if(process.env.REPORT){
 const {writeFileSync}=await import('node:fs');writeFileSync(process.env.REPORT,JSON.stringify(samples));
}
assert.deepEqual(totals,{},JSON.stringify(samples.slice(0,4)));
