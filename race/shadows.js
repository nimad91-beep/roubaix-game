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
 vec3 edge=abs(shadowCoord.xyz-.5);
 return mix(shadow,1.,smoothstep(.36,.49,max(edge.z,max(edge.x,edge.y))));`);

// In clear weather exp² fog still transmits ~8% at the 312 m far plane.
// Finish the blend before clipping so whole rows cannot vanish together.
T.ShaderChunk.fog_fragment=T.ShaderChunk.fog_fragment.replace('gl_FragColor.rgb = mix',`
 fogFactor=mix(fogFactor,1.,smoothstep(255.,306.,vFogDepth));
 gl_FragColor.rgb = mix`);
