import {upload} from './uploads.js';
import * as T from 'three';

// Wheel wake in road coordinates. Near-wheel powder and short ballistic sprays
// feed a slower, wind-blown haze. All phases follow the simulation clock.
export function wake(scene,world,course){
 const count=35*15,geometry=new T.PlaneGeometry(1,1);
 const data=new T.InstancedBufferAttribute(new Float32Array(count*4),4);
 geometry.setAttribute('particle',data);
 const mat=new T.ShaderMaterial({
  uniforms:{wet:world.climate.wetness,cloud:world.climate.skyMix,sunRay:world.climate.sunRay,amber:world.climate.amber},transparent:true,depthWrite:false,
  vertexShader:`
   attribute vec4 particle;
   uniform vec3 sunRay;
   varying vec4 info;
   varying vec2 v;
   varying float sunScatter;
   void main(){
    v=uv*2.-1.;
    vec4 center=modelViewMatrix*instanceMatrix[3];
    info=particle;
    info.x*=smoothstep(.65,2.4,-center.z)*(1.-smoothstep(42.,80.,-center.z));
    vec3 viewDir=normalize(center.xyz);
    vec3 sunView=normalize((viewMatrix*vec4(sunRay,0.)).xyz);
    sunScatter=pow(max(0.,dot(viewDir,sunView)),3.);
    center.xy+=position.xy*vec2(instanceMatrix[0].x,instanceMatrix[1].y);
    gl_Position=projectionMatrix*center;
   }`,
  fragmentShader:`
   uniform float wet,cloud,amber;
   varying vec4 info;
   varying vec2 v;
   varying float sunScatter;
   float hash(vec2 p){
    vec3 a=fract(p.xyx*vec3(.1031,.103,.0973));
    a+=dot(a,a.yzx+33.33);
    return fract((a.x+a.y)*a.z);
   }
   float noise(vec2 p){
    vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
               mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
   }
   void main(){
    float r=dot(v,v);
    if(r>1.) discard;
    vec2 p=v*1.74+info.y+vec2(info.z*.62,-info.z);
    float n=.54*noise(p)+.31*noise(p*2.7)+.15*noise(p*7.9);
    float falloff=max(0.,1.-r);
    float density=falloff*falloff*smoothstep(.15,.77,n);
    vec3 tint=mix(vec3(.86,.738,.555),vec3(.62,.705,.79),wet);
    if(info.w>.5){
     density=falloff;
     tint=mix(vec3(.23,.16,.09),vec3(.8,.87,.94),wet);
    }else{
     vec3 sunGlow=mix(vec3(1.,.91,.72),vec3(1.,.67,.34),amber)*sunScatter*(1.-wet)*(1.-cloud)*.72;
     tint+=sunGlow;
    }
    gl_FragColor=vec4(tint*(1.-.39*cloud),info.x*density);
    #include <colorspace_fragment>
   }`
 });
 const clouds=new T.InstancedMesh(geometry,mat,count),matrix=new T.Matrix4(),tmp=new T.Vector3();
 clouds.frustumCulled=false;clouds.renderOrder=2;
 scene.add(clouds);
 return {
  reset(){clouds.count=0},
  wheel(r,time,weight=1){
   const wet=world.climate.wetness.value,pave=course.event.sector(r.m)?.stars;
   if(r.v<=4)return;
   const speed=Math.min(1,(r.v-4)/9),amount=(pave?1:wet)*weight;
   const crown=pave?.05*(2*r.lane/course.event.width(r.m))**2:0;
   // Longer-lived dust above a sun-baked sector. Sample the source
   // position so the last plume can dissipate on the exit tarmac.
   const dry=(1-T.MathUtils.smoothstep(wet,0,.12))*(1-wet)**3*(1-.65*world.climate.skyMix.value)*weight;
   if(wet>.12){
    // Longer-lived atomised water behind the rear tyre, left on the road
    // as the bike accelerates away. Reserve three slots per rider.
    for(let j=0;j<3;j++){
     const phase=time*.77+j/3+r.bib*.413,t=phase%1;
     const seed=(Math.floor(phase)*7.47+r.bib*41.11+j*5.2)%97;
     const {pos}=world.at(r.x-.62-t*r.v*1.21,r.lane+t*(.74+.59*Math.sin(seed)),.22+t*.94,tmp);
     const width=.46+t*1.97;
     matrix.makeScale(width*1.27,width*.78,1).setPosition(pos);
     const i=clouds.count++;clouds.setMatrixAt(i,matrix);
     data.setXYZW(i,.22*speed*weight*(wet-.12)*Math.sin(Math.PI*t),seed,t,0);
    }
   }else if(dry>.01){
    for(let j=0;j<3;j++){
     const phase=time*.41+j/3+r.bib*.47,t=phase%1;
     const seed=(Math.floor(phase)*7.47+r.bib*41.11+j*5.2)%97;
     const x=r.x-.59-t*r.v*2.35;
     if(!course.event.sector(course.metres(x))?.stars)continue;
     const side=.96+.85*Math.sin(seed)+.52*Math.cos(time*1.14-t*1.8);
     const {pos}=world.at(x,r.lane+t*side,.33+t*(1.15+.45*Math.cos(seed*9)),tmp);
     const spread=1.46+3.1*t;
     matrix.makeScale(spread*1.52,spread,1).setPosition(pos);
     const i=clouds.count++;clouds.setMatrixAt(i,matrix);
     const density=.155*speed*dry*Math.sin(Math.PI*t)*(.82+.24*Math.cos(seed));
     data.setXYZW(i,density,seed,t,0);
    }
   }
   if(!pave&&wet<.01)return;
   for(let j=0;j<12;j++){
    const grit=j>=8;
    const phase=r.bib*.718+j*.381966+time*(grit?3.7:1.04);
    const t=phase%1,seed=Math.floor(phase)*.594+j*4.85+r.bib;
    const side=Math.sin(seed*48.1),lift=.8+.24*Math.cos(seed*37.2);
    const length=grit?2.45:9.6-4.1*wet;
    const spread=grit?.012+.014*lift:.24+t*(2.08-.97*wet)*lift;
    const height=grit?.028+1.23*t*(1-t)*lift:.073+t*(.92-.2*wet)*lift+wet*.25*Math.sin(t*3.14);
    // Fan out from the contact patch. The existing per-rider budget
    // provides the fine droplets and the slower wake without new draws.
    const fan=world.climate.extreme.value*wet*speed;
    const drift=grit?side*(.39+.34*fan)*t:t*((.73+.43*fan)*side+.53*(1-wet));
    const {pos}=world.at(r.x-.59-t*length*speed**.5,r.lane+drift,height-crown+fan*t*(1-t)*lift*.84,tmp);
    matrix.makeScale(spread*(grit?.54:1.39+.35*fan),spread*(1.+fan*(grit?1.4:.24)),1).setPosition(pos);
    const i=clouds.count++;clouds.setMatrixAt(i,matrix);
    const density=(grit?.82:.265+.34*wet)*speed*amount*(1-t)**1.28*Math.min(1,t*22);
    data.setXYZW(i,density,seed%101,t,grit?1:0);
   }
  },
  finish(){upload(clouds.instanceMatrix,clouds.count);upload(data,clouds.count)}
 };
}
