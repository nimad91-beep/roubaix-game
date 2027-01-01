import * as T from 'three';

// A single stabilized light. The road can point anywhere in the horizontal
// plane. At the highest sun angle the vertical projection spans only ~64%
// of that, so a rectangular map leaves room for slopes, trees and bends.
export const shadowLead=47;
export function shadowVolume(sun){
 Object.assign(sun.shadow.camera,{left:-80,right:80,top:60,bottom:-60,near:1,far:303});
 sun.shadow.camera.updateProjectionMatrix();
 sun.shadow.normalBias=.025;sun.shadow.bias=-.000063;
}
export function shadowQuality(renderer,sun,enabled,compact,ultra=false){
 // Changing only WebGLShadowMap.enabled leaves the light count unchanged
 // in cached programs when switching presets or returning from photo mode.
 renderer.shadowMap.enabled=sun.castShadow=enabled;
 const width=Math.min(compact?1536:ultra?6144:3072,renderer.capabilities.maxTextureSize);
 const shadow=sun.shadow;
 if(enabled&&shadow.mapSize.x!==width){
  shadow.map?.dispose();shadow.map=null;
  shadow.mapSize.set(width,Math.round(width*.75));
  shadow.normalBias=width>4096?.014:.025;
 }
}

// PCF can sample the first/last texel at an oblique angle. Ease the
// contribution to zero before any of the six clip planes is reached.
T.ShaderChunk.shadowmap_pars_fragment=T.ShaderChunk.shadowmap_pars_fragment.replace('return shadow;',`
 #if defined( SHADOWMAP_TYPE_PCF_SOFT )
 if(shadowRadius>1.5 && shadowCoord.z<1.){
  // Four rotated penumbra taps around the standard bilinear PCF kernel.
  vec2 s=shadowRadius/shadowMapSize;
  float around=0.;
  for(int j=0;j<4;j++){
   float a=.785398+float(j)*1.570796;
   around+=texture2DCompare(shadowMap,shadowCoord.xy+vec2(cos(a),sin(a))*s,shadowCoord.z-.000047);
  }
  shadow=mix(shadow,around*.25,.36);
 }
 #endif
 vec3 edge=abs(shadowCoord.xyz-.5);
 return mix(shadow,1.,smoothstep(.36,.49,max(edge.z,max(edge.x,edge.y))));`);

// In clear weather exp² fog still transmits ~8% at the 312 m far plane.
// Finish the blend before clipping so whole rows cannot vanish together.
T.ShaderChunk.fog_fragment=T.ShaderChunk.fog_fragment.replace('gl_FragColor.rgb = mix',`
 fogFactor=mix(fogFactor,1.,smoothstep(255.,306.,vFogDepth));
 gl_FragColor.rgb = mix`);

// Extreme uses overlapping orthographic volumes around the player and
// the road ahead. The second directional light is a depth camera only.
// Its black emission keeps the energy of the real sun unchanged.
export function cascades(scene,sun,limit,maxBroad=5120,maxNear=4096){
 const close=new T.DirectionalLight(0,0);
 close.name='Near shadow camera';
 close.castShadow=true;
 scene.add(close,close.target);
 const setup=(light,w,far,resolution,bias,offset)=>{
  const s=light.shadow,c=s.camera;
  Object.assign(c,{left:-w,right:w,top:w*.75,bottom:-w*.75,near:1,far});
  c.updateProjectionMatrix();
  const width=Math.min(limit,resolution);
  s.mapSize.set(width,Math.round(width*.75));
  s.normalBias=offset*resolution/width;s.bias=bias;
 };
 setup(sun,139,461,maxBroad,-.000074,.026);
 setup(close,22,161,maxNear,-.000039,.006);
 return close;
}
export function lockShadow(light,focus,dir,right,up){
 const target=light.target.position.copy(focus);
 const {camera,mapSize}=light.shadow;
 for(const axis of [right,up]){
  const texel=axis===right?2*camera.right/mapSize.x:2*camera.top/mapSize.y;
  const x=focus.dot(axis);
  target.addScaledVector(axis,Math.round(x/texel)*texel-x);
 }
 light.position.copy(target).addScaledVector(dir,(camera.near+camera.far)/2);
}

// Three sorts shadow-casting lights first in insertion order. The broad
// sun is index zero. Blend before the close map's own border fade begins.
// Use depth as well as UVs to avoid projecting the near map down a valley.
// Share the overlap interval with the atmospheric shadow samples.
export const blendStart=.17,blendEnd=.36;
const directLight=T.ShaderChunk.lights_fragment_begin;
T.ShaderChunk.lights_fragment_begin=directLight.replace(
 'getDirectionalLightInfo( directionalLight, directLight );',`
 getDirectionalLightInfo( directionalLight, directLight );
 #if defined( PROJECT_SKY ) && UNROLLED_LOOP_INDEX == 0
  directLight.color*=sunTransmission;
 #endif
 `).replace(/directLight\.color \*= .*getShadow\( directionalShadowMap\[ i \].*;/,`
 #if NUM_DIR_LIGHT_SHADOWS == 2
  #if UNROLLED_LOOP_INDEX == 0
   if(receiveShadow){
    vec3 closeEdge=abs(vDirectionalShadowCoord[1].xyz-.5);
    float distant=smoothstep(${blendStart},${blendEnd},max(closeEdge.x,max(closeEdge.y,closeEdge.z)));
    float a=1.,b=1.;
    if(distant<1.)a=getShadow(directionalShadowMap[1],directionalLightShadows[1].shadowMapSize,
     directionalLightShadows[1].shadowBias,directionalLightShadows[1].shadowRadius,vDirectionalShadowCoord[1]);
    if(distant>0.)b=getShadow(directionalShadowMap[0],directionalLightShadow.shadowMapSize,
     directionalLightShadow.shadowBias,directionalLightShadow.shadowRadius,vDirectionalShadowCoord[0]);
    directLight.color*=mix(a,b,distant);
    #ifdef PROJECT_SKY
     solarVisibility*=mix(a,b,distant);
    #endif
   }
  #endif
 #else
  $&
 #endif`);
