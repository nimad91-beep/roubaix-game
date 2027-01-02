import {sunlight} from './sunlight.js';
import * as T from 'three';

// Continuous Pyrenean mountainside draped smoothly below the climbing road
// and its switchbacks. The uphill flank rises into granite crags while the
// opposite side drops away into the Bastan valley gorge.
export function pyrenees(scene,at,images,course,air=null){
 const cells=new Map(),key=(x,z)=>x*10000+z;
 const end=course.goal+240;
 for(let s=-160;s<=end;s+=8){
  const p=at(s).pos.clone();
  // Average over a wide 400 m window so switchbacks share one consistent mountain slope.
  const ahead=at(Math.min(end,s+400)).pos,behind=at(Math.max(-160,s-400)).pos;
  const vx=ahead.x-behind.x,vz=ahead.z-behind.z;
  const len=Math.hypot(vx,vz)||1;
  // Left of the overall climb rises into the massif; right drops into the valley.
  p.nx=-vz/len;p.nz=vx/len;
  const x=Math.floor(p.x/64),z=Math.floor(p.z/64);
  for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++){
   const k=key(x+i,z+j);
   if(!cells.has(k))cells.set(k,{x:x+i,z:z+j,points:[]});
   cells.get(k).points.push(p);
  }
 }

 const material=new T.MeshLambertMaterial({map:images.grassRock,vertexColors:true,side:T.DoubleSide});
 material.customProgramCacheKey=()=>'pyrenees-alpine';
 material.onBeforeCompile=shader=>{
  shader.uniforms.cragMap={value:images.cliff};
  shader.uniforms.meadowMap={value:images.leafy_grass};
  shader.vertexShader='varying vec3 alpinePos;\n'+shader.vertexShader.replace(
   '#include <begin_vertex>',
   '#include <begin_vertex>\nalpinePos=position;'
  );
  shader.fragmentShader='varying vec3 alpinePos;uniform sampler2D cragMap,meadowMap;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
   vec3 N=abs(normalize(cross(dFdx(alpinePos),dFdy(alpinePos))));
   vec3 W=pow(N,vec3(4.));W/=max(.001,W.x+W.y+W.z);
   vec3 rock=texture2D(cragMap,alpinePos.zy/14.).rgb*W.x
            +texture2D(cragMap,alpinePos.xy/14.).rgb*W.z
            +texture2D(cragMap,alpinePos.xz/15.).rgb*W.y;
   vec3 meadow=texture2D(map,vMapUv).rgb;
   float scrub=smoothstep(.04,.26,texture2D(meadowMap,alpinePos.xz/37.).g);
   meadow=mix(meadow,texture2D(meadowMap,alpinePos.xz/9.).rgb*1.18,.22+.52*scrub);
   float alt=alpinePos.y;
   // Biome progression: lush valley meadow -> alpine scree -> grey granite & snow patches.
   float highZone=smoothstep(1320.,1780.,alt);
   vec3 scree=mix(meadow*vec3(.92,.96,.84),rock*vec3(1.18,1.15,1.12),highZone*.78);
   vec3 surface=mix(rock*vec3(1.06,1.05,1.08),scree,smoothstep(.54,.88,N.y));
   float snowBand=smoothstep(1690.,2040.,alt+28.*sin(alpinePos.x*.023)+22.*cos(alpinePos.z*.027));
   float snowMask=snowBand*smoothstep(.48,.82,N.y)*smoothstep(.32,.66,scrub+.38*snowBand);
   vec3 snow=vec3(.91,.94,.98);
   diffuseColor.rgb*=mix(surface,snow,snowMask*.88);
  `);
 };
 if(air)sunlight(material,air,images);

 const tint=new T.Color();
 function height(x,z){
  const cell=cells.get(key(Math.floor(x/64),Math.floor(z/64)));
  let weight=0,h=0,dist=Infinity,cap=Infinity;
  for(const p of cell?.points||[]){
   const d=(p.x-x)**2+(p.z-z)**2;
   if(d<95)cap=Math.min(cap,p.y-.58);
   dist=Math.min(dist,d);
   const v=1/(d+30)**2;
   const side=p.nx*(x-p.x)+p.nz*(z-p.z);
   // Uphill flank climbs dramatically; valley side plunges steeply into the gorge.
   const rise=side>0?Math.min(185,side*.62+Math.max(0,side-40)*.28):Math.max(-165,side*.54);
   weight+=v;h+=v*(p.y+rise);
  }
  const base=(weight?h/weight:700)-1.1;
  const relief=Math.min(1,dist/1100);
  const crags=relief*(8.5*Math.sin(x*.029+z*.017)+5.2*Math.cos(z*.041-x*.022)+2.4*Math.sin(x*.095));
  return Math.min(cap,base+crags);
 }

 const tiles=new Map();
 function tile(tx,tz){
  const steps=12;
  const g=new T.PlaneGeometry(64,64,steps,steps).rotateX(-Math.PI/2);
  const pos=g.attributes.position,colors=[];
  for(let i=0;i<pos.count;i++){
   const wx=tx*64+pos.getX(i)+32,wz=tz*64+pos.getZ(i)+32;
   const wy=height(wx,wz);
   pos.setXYZ(i,wx,wy,wz);
   const altT=T.MathUtils.clamp((wy-750)/1350,0,1);
   tint.setRGB(
    .72+.22*altT+.04*Math.sin(wx*.05),
    .78+.14*altT+.04*Math.cos(wz*.05),
    .68+.26*altT
   );
   colors.push(tint.r,tint.g,tint.b);
  }
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.computeVertexNormals();
  const mesh=new T.Mesh(g,material);
  mesh.receiveShadow=true;
  scene.add(mesh);
  return mesh;
 }

 return {
  update(center){
   const cx=Math.floor(center.x/64),cz=Math.floor(center.z/64);
   const keep=new Set();
   for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++){
    if(i*i+j*j>20)continue;
    const tx=cx+i,tz=cz+j,k=key(tx,tz);
    keep.add(k);
    if(!tiles.has(k))tiles.set(k,tile(tx,tz));
   }
   for(const [k,m] of tiles){
    if(!keep.has(k)){scene.remove(m);m.geometry.dispose();tiles.delete(k)}
   }
  },
  close(){
   for(const m of tiles.values()){scene.remove(m);m.geometry.dispose()}
   tiles.clear();material.dispose();
  }
 };
}

// Tapered Pyrenean fir/spruce conifer with vertex-shaded tiers.
export function alpinePine(){
 const p=[],col=[],idx=[];
 function addCone(y0,h,r,segs,cBottom,cTop){
  const base=p.length/3;
  const cb=new T.Color(cBottom),ct=new T.Color(cTop);
  p.push(0,y0+h,0);col.push(ct.r,ct.g,ct.b);
  for(let i=0;i<=segs;i++){
   const a=i/segs*Math.PI*2;
   p.push(Math.cos(a)*r,y0,Math.sin(a)*r);
   col.push(cb.r,cb.g,cb.b);
  }
  for(let i=0;i<segs;i++)idx.push(base,base+1+i,base+2+i);
 }
 // Trunk
 addCone(0,3.2,.24,6,0x3b2c20,0x4a3829);
 // Four layered evergreen bough tiers
 addCone(1.8,3.6,2.35,8,0x1a301e,0x2e4e2e);
 addCone(3.9,3.4,1.90,8,0x1d3522,0x335733);
 addCone(5.9,3.1,1.42,8,0x213c26,0x3a6238);
 addCone(7.7,2.8,.88,8,0x25442b,0x426e3f);
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));
 g.setAttribute('color',new T.Float32BufferAttribute(col,3));
 g.setIndex(idx);g.computeVertexNormals();
 return g;
}
