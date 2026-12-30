import * as T from 'three';
import {daylight} from './weather.js';

// Water and the land share a world-anchored grid. The depth below each
// vertex is interpolated from the actual two triangles used for the beach.
// Maintain identical edge vertices on neighbouring 64 m tiles.
export function breakers(images,air,background){
 return new T.ShaderMaterial({
  uniforms:{...air,day:{value:images.day},map:{value:images.sky},bay:{value:images.bay},seaSlope:{value:images.swellData}},
  vertexShader:`
   uniform float elapsed,skyMix;
   attribute float bed;
   varying vec3 skyView;
   varying float clearance;
   varying vec2 gradient;
   void train(inout vec3 wave,vec2 k,float a,float speed){
    float phase=dot(k,position.xz)-elapsed*speed;
    wave+=a*vec3(sin(phase),k*cos(phase));
   }
   void main(){
    vec3 wave=vec3(0.);
    train(wave,vec2(.21,.46),.175,2.23);
    train(wave,vec2(-.61,.34),.091,2.62);
    train(wave,vec2(.65,.94),.064,3.35);
    float range=length(position-cameraPosition);
    wave*=(1.-smoothstep(80.,178.,range))*(.86+.61*skyMix);
    vec3 p=position+vec3(0.,wave.x,0.);
    gradient=wave.yz;
    clearance=p.y-bed;
    skyView=p-cameraPosition;
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
   }`,
  fragmentShader:`
   uniform vec2 landAxis;
   uniform vec3 sunRay,hazeColor;
   uniform sampler2D day,bay,map,seaSlope;
   uniform float skyMix,elapsed,amber;
   varying vec3 skyView;
   varying float clearance;
   varying vec2 gradient;
   ${daylight}
   void main(){
    if(length(skyView)>186.)discard;
    vec4 diffuseColor=vec4(skyRadiance(normalize(skyView),day,map,0.),1.);
    vec2 waveTilt=gradient;
    float depthLeft=clearance;
    ${background}
    if(water<=.001) discard;
    gl_FragColor=diffuseColor;
    #include <colorspace_fragment>
   }`
 });
}
export function seaTile(x,z,bottom,steps,material){
 const resolution=steps*4;
 const g=new T.PlaneGeometry(64,64,resolution,resolution).rotateX(-Math.PI/2);
 const p=g.attributes.position,depth=[];
 for(let i=0;i<p.count;i++){
  const u=(i%(resolution+1))/4,v=Math.floor(i/(resolution+1))/4;
  const j=Math.min(steps-1,Math.floor(u)),k=Math.min(steps-1,Math.floor(v));
  const du=u-j,dv=v-k,a=k*(steps+1)+j;
  const h=du+dv<=1?bottom[a]*(1-du-dv)+bottom[a+1]*du+bottom[a+steps+1]*dv:
   bottom[a+steps+2]*(du+dv-1)+bottom[a+1]*(1-dv)+bottom[a+steps+1]*(1-du);
  depth.push(h);p.setXYZ(i,x+u*64/steps,0,z+v*64/steps);
 }
 g.setAttribute('bed',new T.Float32BufferAttribute(depth,1));
 const m=new T.Mesh(g,material);m.name='Coastal swell';m.renderOrder=8;return m;
}
