import * as T from 'three';
import {finish,town} from './poggio.js';

// Average both arms of a hairpin before deciding which side is inland.
// Positive lateral offsets point right. The coastal race runs clockwise
// around the gulf, with water on the left of the overall direction.
export function inlandAxis(at,s){
 const v=at(s+850).pos.sub(at(s-850).pos);
 const blend=1-T.MathUtils.smoothstep(s,260200,260700)
   +T.MathUtils.smoothstep(s,269600,270100)*(1-T.MathUtils.smoothstep(s,278200,278700));
 return new T.Vector2(-v.z,v.x).normalize().lerp(new T.Vector2(0,1),1-blend).normalize();
}
// Distant slopes are scenery. Fit a shared carpet below the measured
// carriageway, including both arms of a hairpin, rather than extruding a
// full-width field from each arm through the opposite road.
export function hills(scene,at,images,course){
 const cells=new Map(),key=(x,z)=>x*10000+z;
 for(let s=course.start-160;s<=finish+320;s+=8){
  const p=at(s).pos;
  p.exposed=s<260700||s>=269600&&s<278700;
  // A local coastline normal follows the long axis of each cape.
  // Never rotate the open water with a single switchback.
  const axis=inlandAxis(at,s);
  p.nx=axis.x;p.nz=axis.y;p.urban=town(s);
  const x=Math.floor(p.x/64),z=Math.floor(p.z/64);
  for(let i=-5;i<=5;i++)for(let j=-5;j<=5;j++){
   const k=key(x+i,z+j);
   if(!cells.has(k))cells.set(k,{x:x+i,z:z+j,points:[]});
   cells.get(k).points.push(p);
  }
 }
 const material=new T.MeshLambertMaterial({map:images.turf,vertexColors:true,side:T.DoubleSide});
 // The sky shader draws water beyond the natural shoreline.
 material.onBeforeCompile=shader=>{
  shader.vertexShader='attribute float shoreline; varying float landHeight;\n'+shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nlandHeight=min(position.y,shoreline);');
  shader.fragmentShader='varying float landHeight;\n'+shader.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\nif(landHeight<0.) discard;');
 };
 const tint=new T.Color();
 function height(x,z){
  const cell=cells.get(key(Math.floor(x/64),Math.floor(z/64)));
  let weight=0,h=0,dist=Infinity,cap=Infinity,coast=0;
  for(const p of cell?.points||[]){
   const d=(p.x-x)**2+(p.z-z)**2;
   if(d<110)cap=Math.min(cap,p.y-.65);
   dist=Math.min(dist,d);
   const v=1/(d+25)**2;
   const side=p.nx*(x-p.x)+p.nz*(z-p.z);
   const rise=p.urban?.08*side:p.exposed?Math.min(34,.5*side,side*1.35):.31*side;
   coast+=v*(p.exposed?side+13:100);
   weight+=v;h+=v*(p.y+rise);
  }
  const y=(weight?h/weight:0)-1.2-38*T.MathUtils.smoothstep(dist,145**2,230**2);
  const relief=Math.min(1,dist/1400);
  const level=y+relief*(2.5*Math.sin(x*.082)+1.4*Math.cos(z*.13));
  return [Math.min(cap,level-.74*relief*Math.sin(level*1.22)),weight?coast/weight:0];
 }
 // Generate only visible hillside cells. The point index remains stable
 // when the camera revisits a hairpin from a different direction.
 const visible=new Map();
 let last;
 return cam=>{
  const cx=Math.floor(cam.x/64),cz=Math.floor(cam.z/64);
  if(last===key(cx,cz))return;
  last=key(cx,cz);
  for(const [tile,mesh] of visible)if(Math.abs(tile.x-cx)>5||Math.abs(tile.z-cz)>5){
   scene.remove(mesh);mesh.geometry.dispose();visible.delete(tile);
  }
  for(let i=cx-5;i<=cx+5;i++)for(let j=cz-5;j<=cz+5;j++){
  const tile=cells.get(key(i,j));if(!tile||visible.has(tile))continue;
  const x=tile.x*64,z=tile.z*64;
  if(!tile.points.some(p=>Math.hypot(p.x-x-32,p.z-z-32)<290))continue;
  const g=new T.PlaneGeometry(64,64,10,10).rotateX(-Math.PI/2);
  const a=g.attributes.position,colors=[],shore=[];
  for(let i=0;i<a.count;i++){
   const u=x+32+a.getX(i),v=z+32+a.getZ(i);
   const [altitude,margin]=height(u,v);
   a.setXYZ(i,u,altitude,v);shore.push(margin);
   const plot=Math.sin(Math.floor(u/31)*9+Math.floor(v/18)*12);
   tint.set(0x91a36b).multiplyScalar(1.22+.25*plot);
   colors.push(tint.r,tint.g,tint.b);
   g.attributes.uv.setXY(i,u/9,v/9);
  }
  g.setAttribute('shoreline',new T.Float32BufferAttribute(shore,1));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();
  const mesh=new T.Mesh(g,material);mesh.receiveShadow=true;scene.add(mesh);visible.set(tile,mesh);
  }
 };
}
// South-facing breaks in the hillside overlook the Ligurian Sea.
export const horizon=`
 vec3 ray=normalize(skyView);
 float below=-ray.y-.0022*sqrt(max(0.,cameraPosition.y));
 float water=smoothstep(-.55,-.02,-dot(ray.xz,landAxis))*smoothstep(0.,.009,below);
 float az=atan(ray.x,-ray.z);
 float ridge=.001+.002*sin(221.*az)+.001*cos(435.*az)+.012*sin(az*12.)+.006*cos(az*32.)+.002*sin(az*89.)+.09*smoothstep(-.75,.65,ray.z);
 float coastMask=smoothstep(-.012,.001,ray.y)*smoothstep(-.002,.002,ridge-ray.y);
 diffuseColor.rgb=mix(diffuseColor.rgb,hazeColor*vec3(.39,.55,.63),coastMask*(.45+.13*sin(az*13.+ray.y*25.)));
 vec3 sea=mix(hazeColor,vec3(.017,.168,.285),smoothstep(.0,.068,below)*(.97-.48*skyMix));
 vec2 waves=cameraPosition.xz+ray.xz*max(2.,cameraPosition.y)/max(.001,-ray.y);
 float sparkle=sin(waves.y*1.94+waves.x*.63+elapsed*.56)+sin(waves.y*.7-waves.x*.22-elapsed*.69);
 sea+=vec3(.01,.13,.14)*smoothstep(.04,.36,below);
 sea+=(.024*sparkle+.25*smoothstep(1.8,2.,sparkle))*smoothstep(.01,.15,below)*(1.-smoothstep(.15,2.,length(fwidth(waves))));
 diffuseColor.rgb=mix(diffuseColor.rgb,sea,water);
`;
