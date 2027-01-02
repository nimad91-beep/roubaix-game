import * as T from 'three';

// Periodic value noise. Build once per landscape, independently of race RNG.
// A single mipmapped channel serves wide cloud shadows and small canopy gaps.
export function lightMask(){
 const size=256,field=new Float32Array(size*size);
 let seed=814;
 for(let cells=4;cells<=128;cells*=2){
  const grid=Float32Array.from({length:cells*cells},()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)-.5);
  const amplitude=.61*(4/cells)**.51;
  const smooth=t=>t*t*(3-2*t);
  for(let y=0;y<size;y++){
   const v=y*cells/size,j=Math.floor(v),t=smooth(v-j),a=j*cells,b=(j+1)%cells*cells;
   for(let x=0;x<size;x++){
    const u=x*cells/size,i=Math.floor(u),h=(i+1)%cells,s=smooth(u-i);
    field[y*size+x]+=amplitude*((1-t)*(grid[a+i]*(1-s)+grid[a+h]*s)+t*(grid[b+i]*(1-s)+grid[b+h]*s));
   }
  }
 }
 const tex=new T.DataTexture(Uint8Array.from(field,v=>Math.max(0,Math.min(255,128+255*v))),size,size,T.RedFormat);
 tex.wrapS=tex.wrapT=T.RepeatWrapping;
 tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipMapLinearFilter;
 tex.generateMipmaps=true;tex.needsUpdate=true;
 return tex;
}

// The same patch of sky is sampled from the camera, the road and each
// rider. Reduce the world origin before adding small per-fragment offsets.
export const cloudProjection=/* glsl */`
 #ifndef RACE_CLOUDS
 #define RACE_CLOUDS
 uniform sampler2D cloudTexture;
 uniform float cloudClock,cover,woods,cloudDetail,dappleWind;
 uniform vec3 cloudSun;
 float cloudAt(vec3 relative,vec3 ray){
  vec2 ground=mod(cameraPosition.xz,1024.)+relative.xz;
  float height=max(45.,410.-cameraPosition.y-relative.y);
  vec2 uv=(ground+ray.xz*(height/max(.09,ray.y)))/512.;
  uv+=cloudClock*vec2(.0075,-.0028);
  float large=texture2D(cloudTexture,uv).r;
  float fine=texture2D(cloudTexture,uv*4.+vec2(.29,.83)+cloudClock*.0018).r;
  // Lower, faster banks move across the high cloud sheet. Both
  // projections wrap after 1024 m, including during camera changes.
  vec2 lowUV=(ground+ray.xz*(.61*height/max(.09,ray.y)))/256.;
  lowUV+=cloudClock*vec2(.022,-.006);
  float bank=texture2D(cloudTexture,lowUV).r;
  float high=smoothstep(.45,.71,.78*large+.22*fine+.18*cover);
  float low=smoothstep(.46,.70,bank+.12*(fine-.5)+.19*cover);
  return high+(1.-high)*low*(.58+.40*cover);
 }
 float throughCloud(vec3 relative){
  float coverShadow=cloudAt(relative,cloudSun)*(.68+.24*cover);
  if(woods>.001){
   vec2 local=mod(cameraPosition.xz,16.)+relative.xz;
   local-=(cameraPosition.y+relative.y)*cloudSun.xz/max(.16,cloudSun.y);
   float sway=.005+.008*clamp(abs(dappleWind),0.,1.5);
   vec2 drift=sway*vec2(sin(cloudClock*1.9+dappleWind*.6),cos(cloudClock*1.35));
   float bough=texture2D(cloudTexture,local/16.+drift).r;
   float twig=texture2D(cloudTexture,mat2(3.,4.,-4.,3.)*local/16.+drift*1.4).r;
   float openSky=smoothstep(.42,.64,.59*bough+.41*twig);
   coverShadow+=woods*(.76-.74*openSky)*(1.-coverShadow);
  }
  return 1.-coverShadow*(1.-cover);
 }
 #endif
`;
export function skyUniforms(air,images){
 return {cloudClock:air.elapsed,cloudDetail:air.extreme,cover:air.skyMix,woods:air.woods,
  dappleWind:air.wind||{value:0},cloudSun:air.sunRay,cloudTexture:{value:images.lightMask}};
}

// Project a shared layer of moving cloud shade on world geometry. Reconstruct
// from view space so instancing and vertex displacement need no special case.
// Reduce the large camera coordinate before adding the local fragment offset.
export function sunlight(material,air,images){
 if(material.userData.projectedSky)return material;
 material.userData.projectedSky=true;
 const compile=material.onBeforeCompile,key=material.customProgramCacheKey();
 material.customProgramCacheKey=()=>key+'-sunlight';
 material.onBeforeCompile=shader=>{
  compile.call(material,shader);
  Object.assign(shader.uniforms,skyUniforms(air,images));
  shader.fragmentShader='#define PROJECT_SKY\n'+cloudProjection+shader.fragmentShader
   .replace('#include <lights_fragment_begin>',`
    float sunTransmission=cloudDetail>.5?throughCloud(-vViewPosition*mat3(viewMatrix)):1.;
    float solarVisibility=sunTransmission;
    #include <lights_fragment_begin>
   `).replace('#include <opaque_fragment>',`
   if(cloudDetail<.5&&cover<.999){
    vec3 relativeSun=-vViewPosition*mat3(viewMatrix);
    vec2 sunCoord=mod(cameraPosition.xz,512.)+relativeSun.xz;
    vec2 driftUV=sunCoord/256.+vec2(.004,-.0014)*cloudClock;
    float veil=texture2D(cloudTexture,driftUV).r;
    float shade=(.31+.16*cloudDetail)*smoothstep(.42,.72,veil);
    if(woods>.001){
     vec2 breeze=.004*vec2(sin(cloudClock*1.6),cos(cloudClock*1.1));
     float bough=texture2D(cloudTexture,sunCoord/16.+breeze).r;
     float twig=texture2D(cloudTexture,mat2(3.,4.,-4.,3.)*sunCoord/16.+breeze).r;
     float opening=smoothstep(.46,.61,.61*bough+.39*twig);
     shade+=woods*(.66-.65*opening)*(1.-shade);
    }
    outgoingLight*=mix(vec3(1.),vec3(.09,.19,.41),shade*(1.-cover));
   }
   #include <opaque_fragment>
  `);
 };
 return material;
}
