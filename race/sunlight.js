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

// Project a shared layer of moving cloud shade on world geometry. Reconstruct
// from view space so instancing and vertex displacement need no special case.
// Reduce the large camera coordinate before adding the local fragment offset.
export function sunlight(material,air,images){
 const compile=material.onBeforeCompile,key=material.customProgramCacheKey();
 material.customProgramCacheKey=()=>key+'-sunlight';
 material.onBeforeCompile=shader=>{
  compile.call(material,shader);
  Object.assign(shader.uniforms,{
   cloudClock:air.elapsed,cover:air.skyMix,woods:air.woods,
   cloudTexture:{value:images.lightMask}
  });
  shader.fragmentShader=`
   uniform float cloudClock,cover,woods;
   uniform sampler2D leafMask,cloudTexture;
  `+shader.fragmentShader.replace('#include <opaque_fragment>',`
   if(cover<.999){
    vec3 relativeSun=-vViewPosition*mat3(viewMatrix);
    vec2 sunCoord=mod(cameraPosition.xz,512.)+relativeSun.xz;
    vec2 driftUV=sunCoord/256.+vec2(.004,-.0014)*cloudClock;
    float veil=texture2D(cloudTexture,driftUV).r;
    float shade=.31*smoothstep(.42,.72,veil);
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
