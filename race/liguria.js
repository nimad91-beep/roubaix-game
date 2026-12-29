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
 const material=new T.MeshLambertMaterial({map:images.grassRock,vertexColors:true,side:T.DoubleSide});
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
   tint.set(0xc1cb91).multiplyScalar(1.45+.32*plot);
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
 float inland=dot(normalize(ray.xz+vec2(.0001)),landAxis);
 float below=-ray.y-.00068*sqrt(max(0.,cameraPosition.y));
 float water=smoothstep(-.46,.01,-inland)*smoothstep(-.002,.007,below);
 vec2 waves=(cameraPosition.xz+ray.xz*max(2.,cameraPosition.y)/max(.001,-ray.y));
 vec2 waveUV=mat2(.007,.012,-.013,.018)*waves;
 vec2 drift=vec2(elapsed*.009,elapsed*.013);
 float glare=texture2D(veil,waveUV+drift).r;
 float chop=texture2D(veil,waveUV*2.7-drift).r;
 float sheen=smoothstep(.02,.16,below);
 vec3 sea=mix(hazeColor,vec3(.014,.138,.248),smoothstep(.0,.109,below)*(.98-.55*skyMix));
 sea+=vec3(.04,.21,.23)*sheen*(.15+.7*glare);
 float sunStreak=pow(max(0.,dot(normalize(ray.xz+vec2(.0001)),normalize(sunRay.xz))),15.);
 sea+=vec3(1.,.92,.74)*(.3+1.9*sunStreak)*smoothstep(.63,.80,.6*chop+.4*glare)*sheen*(1.-skyMix);
 diffuseColor.rgb=mix(diffuseColor.rgb,sea,water);
 // Fixed horizon angle and level, independent of chase-camera pitch.
 // Sample the distant bay at angular resolution and fade back to the
 // lit sky and moving water above and below its distant shoreline.
 float u=clamp((asin(clamp(inland,-1.,1.))+.97)/1.44,.001,.999);
 float v=.303-2.27*below;
 vec3 coast=texture2D(bay,vec2(u,clamp(v,.001,.999))).rgb;
 float photo=1.-smoothstep(.75,.926,v);
 // Feather the open end of the bay into haze. Let the moving water
 // reach the distant beach without importing a second sea horizon.
 photo*=smoothstep(.055,.218,u)*(1.-smoothstep(.87,.999,u));
 photo*=smoothstep(.214,.304,v);
 float clearBlue=smoothstep(.73,.92,coast.b)*smoothstep(.26,.48,coast.b-coast.r);
 photo*=1.-clearBlue*smoothstep(.30,.39,v);
 coast*=mix(vec3(1.),vec3(1.2,.88,.68),amber);
 coast=mix(coast,hazeColor,.16+.75*skyMix);
 diffuseColor.rgb=mix(diffuseColor.rgb,coast,photo);
`;
