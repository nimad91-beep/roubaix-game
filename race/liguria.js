import {breakers,seaTile} from './breakers.js';
import {sunlight} from './sunlight.js';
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
export function hills(scene,at,images,course,air=null){
 const ocean=air?breakers(images,air,horizon):null;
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
 if(ocean){
  material.customProgramCacheKey=()=>'eroded-coast';
  material.onBeforeCompile=shader=>{
   shader.uniforms.cragMap={value:images.cliff};
   shader.uniforms.beachMap={value:images.trail};
   shader.uniforms.groveMap={value:images.leafy_grass};
   shader.vertexShader='varying vec3 land;\n'+shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nland=position;');
   shader.fragmentShader='varying vec3 land;uniform sampler2D cragMap,beachMap,groveMap;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
    vec3 N=abs(normalize(cross(dFdx(land),dFdy(land))));
    vec3 W=pow(N,vec3(4.));W/=max(.001,W.x+W.y+W.z);
    vec3 rock=texture2D(cragMap,land.zy/11.).rgb*W.x+texture2D(cragMap,land.xy/11.).rgb*W.z+texture2D(cragMap,land.xz/12.).rgb*W.y;
    vec3 cover=texture2D(map,vMapUv).rgb;
    float scrub=smoothstep(.03,.24,texture2D(groveMap,land.xz/43.).g);
    cover=mix(cover,texture2D(groveMap,land.xz/7.).rgb*1.35,.17+.72*scrub);
    vec3 sand=texture2D(beachMap,land.xz*.19).rgb*vec3(2.2,1.66,1.35);
    cover=mix(sand,cover,smoothstep(.8,5.,land.y));
    cover=mix(rock*vec3(1.48,1.31,1.24),cover,smoothstep(.59,.94,N.y));
    diffuseColor.rgb*=cover*(.45+.55*smoothstep(-.06,.87,land.y));
   `);
  };
 }
 if(air)sunlight(material,air,images);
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
  const shore=weight?coast/weight:0;
  let bed=Math.min(cap,level-.74*relief*Math.sin(level*1.22));
  if(ocean&&shore<14){
   // Fold the former cut edge down to the sea, with irregular coves
   // and sloping shingle beaches between projecting rock shelves.
   const ledge=3.35*Math.sin(.124*x+.073*z)+1.62*Math.sin(z*.28-.31*x);
   const surf=shore+4+ledge;
   const limit=surf*(.88+.64*Math.cos(x*.023+z*.064))+.51*Math.sin(z*.61+x*.47);
   bed=Math.min(bed,limit+Math.max(shore,0)**2*.67);
  }
  return [bed,shore];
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
   scene.remove(mesh);mesh.traverse(o=>o.geometry.dispose());visible.delete(tile);
  }
  for(let i=cx-5;i<=cx+5;i++)for(let j=cz-5;j<=cz+5;j++){
  const tile=cells.get(key(i,j));if(!tile||visible.has(tile))continue;
  const x=tile.x*64,z=tile.z*64;
  if(!tile.points.some(p=>Math.hypot(p.x-x-32,p.z-z-32)<290))continue;
  const steps=ocean?16:10;
  const g=new T.PlaneGeometry(64,64,steps,steps).rotateX(-Math.PI/2);
  const a=g.attributes.position,colors=[],shore=[],bottom=[];
  for(let i=0;i<a.count;i++){
   const u=x+32+a.getX(i),v=z+32+a.getZ(i);
   const [altitude,margin]=height(u,v);
   a.setXYZ(i,u,altitude,v);shore.push(margin);bottom.push(altitude);
   const plot=Math.sin(Math.floor(u/31)*9+Math.floor(v/18)*12);
   tint.set(0xc1cb91).multiplyScalar(1.45+.32*plot);
   colors.push(tint.r,tint.g,tint.b);
   g.attributes.uv.setXY(i,u/9,v/9);
  }
  g.setAttribute('shoreline',new T.Float32BufferAttribute(shore,1));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();
  const mesh=new T.Mesh(g,material);mesh.receiveShadow=true;
  if(ocean&&Math.min(...bottom)<.61)mesh.add(seaTile(x,z,bottom,steps,ocean));
  scene.add(mesh);visible.set(tile,mesh);
  }
 };
}
// South-facing breaks in the hillside overlook the Ligurian Sea.
export const horizon=`
 vec3 ray=normalize(skyView);
 float inland=dot(normalize(ray.xz+vec2(.0001)),landAxis);
 float below=-ray.y-.00068*sqrt(max(0.,cameraPosition.y));
 float water=smoothstep(-.46,.01,-inland)*smoothstep(-.002,.007,below);
 // Intersect a world-space sea plane. Cross three wave trains with
 // independent wavelengths, velocities and headings. Let mipmaps integrate
 // small ripples at grazing angles instead of throwing isolated white pixels.
 if(water>0.){
  float run=max(1.,cameraPosition.y)/max(.001,-ray.y);
  vec2 hit=cameraPosition.xz+ray.xz*run;
  mat2 a=mat2(.8,.6,-.6,.8), b=mat2(.3846,-.9231,.9231,.3846);
  // Refract the short trains through a long swell. Off-axis sampling
  // breaks the square repetition at the far end of the bay.
  vec2 slow=vec2(.0041,.0027)*elapsed;
  vec3 longWave=texture2D(seaSlope,b*hit/741.-slow).rgb-.5;
  float distant=smoothstep(164.,1250.,run);
  hit+=6.3*vec2(sin(dot(hit,vec2(.018,.012))+slow.x),sin(dot(hit,vec2(-.009,.022))+slow.y));
  vec3 swell=texture2D(seaSlope,hit/83.+vec2(-.017,.003)*elapsed).rgb-.5;
  swell=mix(swell,.56*longWave,.25+.75*distant);
  vec3 chop=texture2D(seaSlope,a*hit/26.+vec2(.036,-.006)*elapsed).rgb-.5;
  vec3 ripples=texture2D(seaSlope,b*hit/9.7-vec2(.055,.016)*elapsed).rgb-.5;
  vec2 tilt=(swell.rg*.41+(chop.rg*a)*.47+(ripples.rg*b)*.39)*(1.+.56*skyMix);
  tilt+=waveTilt;
  vec3 n=normalize(vec3(-tilt.x,1.,-tilt.y));
  vec3 mirror=reflect(ray,n);
  float away=abs(dot(ray.xz*run,landAxis));
  float reef=texture2D(seaSlope,hit/560.).b;
  float shoal=1.-smoothstep(23.,127.+152.*reef,away);
  vec3 deep=vec3(.002,.094,.191),shallow=vec3(.006,.43,.392);
  float coastDetail=1.-smoothstep(85.,172.,run);
  float nearBottom=(1.-smoothstep(.2,14.,depthLeft))*coastDetail;
  vec3 tint=mix(deep,shallow,shoal*(.45+.53*reef));
  tint=mix(tint,vec3(.039,.58,.47)*(.67+.56*reef),nearBottom);
  tint*=.88+.67*swell.b+.52*chop.b+.35*ripples.b;
  tint=mix(tint,vec3(.032,.073,.098),skyMix*.91);
  float fresnel=.026+.92*pow(1.-clamp(-dot(n,ray),0.,1.),5.);
  vec3 sky=skyRadiance(normalize(vec3(mirror.x,abs(mirror.y),mirror.z)),day,map,1.8);
  vec3 sea=mix(tint,sky,fresnel*(.22+.28*skyMix));
  float lobe=max(0.,dot(mirror,sunRay));
  float sparkle=smoothstep(.12,.48,ripples.b+chop.b*.7);
  float sunPath=pow(lobe,22.)*.19+pow(lobe,92.)*.85+pow(lobe,540.)*(4.5+5.5*sparkle);
  float foam=smoothstep(.32,.54,swell.b+chop.b*.83+ripples.b*.76);
  sea+=vec3(.65,.89,.94)*foam*(.16+.42*shoal+.36*skyMix);
  float shoreWave=sin(depthLeft*3.4-elapsed*1.87+swell.b*4.+chop.g*3.);
  float wash=1.-smoothstep(.03,.56,depthLeft+.17*shoreWave);
  float breaker=smoothstep(.43,.91,shoreWave+chop.b+ripples.g)*.79*(1.-smoothstep(.2,3.7,depthLeft));
  sea=mix(sea,vec3(.72,.93,.91)*(1.-.41*skyMix),coastDetail*max(wash,breaker));
  sea+=vec3(.001,.036,.052)*longWave.b;
  sea+=mix(vec3(1.,.98,.92),vec3(1.,.57,.23),amber)*sunPath*(1.-skyMix);
  float haze=(1.-smoothstep(.0,.053,below))*.76+.22*smoothstep(210.,2450.,run);
  sea=mix(sea,hazeColor,clamp(haze+.35*skyMix,.0,1.));
  diffuseColor.rgb=mix(diffuseColor.rgb,sea,water);
 }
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
 float distanceBand=smoothstep(.32,.68,v)*cloudDetail;
 vec3 airlight=mix(hazeColor,vec3(.46,.61,.8),.37*distanceBand*(1.-amber));
 coast=mix(coast,airlight,.13+.75*skyMix+.14*distanceBand*(1.-skyMix));
 diffuseColor.rgb=mix(diffuseColor.rgb,coast,photo);
`;
