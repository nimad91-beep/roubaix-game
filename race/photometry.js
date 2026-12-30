import * as T from 'three';

// A quarter-size linear HDR pyramid shares bandwidth between highlight
// diffusion and scene metering. The alpha channel holds log luminance.
// Exposure history never has to leave the GPU.
export function photometry(renderer,eye,rgb,type){
 const pyramid=new T.WebGLRenderTarget(1,1,{
  type,depthBuffer:false,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter
 });
 const history=[0,1].map(()=>new T.WebGLRenderTarget(1,1,{depthBuffer:false,type}));
 function pass(fragmentShader,uniforms){
  const scene=new T.Scene();
  scene.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
   depthTest:false,depthWrite:false,uniforms,
   vertexShader:'varying vec2 coord;void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}',
   fragmentShader:'varying vec2 coord;\n'+fragmentShader
  })));
  return scene;
 }
 const pixel={value:new T.Vector2()},elapsed={value:-1},last={value:null};
 const bright=pass(`
  uniform highp sampler2D rgb;
  uniform vec2 pixel;
  vec4 meter(vec2 uv){
   vec3 c=clamp(texture2D(rgb,uv).rgb,0.,9.);
   float y=dot(c,vec3(.2126,.7152,.0722));
   // Soft knee. Preserve colour even for a saturated tail light.
   float knee=clamp(y-.46,0.,.72);
   float emission=max(y-.82,knee*knee/1.44);
   return vec4(c*emission/max(y,.0001),clamp((log2(max(.003,y))+9.)/13.,0.,1.));
  }
  void main(){
   vec2 r=vec2(pixel.x,-pixel.y);
   gl_FragColor=.25*(meter(coord+pixel)+meter(coord-pixel)+meter(coord+r)+meter(coord-r));
  }`,{rgb:{value:rgb},pixel});
 const iris=pass(`
  uniform highp sampler2D light,previous;
  uniform float dt;
  void main(){
   // Blend a whole-frame reading with a centre-weighted one so that
   // the sky does not set the exposure for the rider in a tunnel.
   float full=textureLod(light,vec2(.5),14.).a;
   float road=textureLod(light,vec2(.5,.4),5.).a;
   float y=exp2(13.*mix(full,road,.38)-9.);
   float target=clamp(pow(.185/max(.003,y),.39),.79,1.66);
   float old=texture2D(previous,vec2(.5)).r*2.;
   float rate=target>old?2.45:5.7;
   float gain=dt<0.?target:mix(old,target,1.-exp(-dt*rate));
   gl_FragColor=vec4(gain*.5,0.,0.,1.);
  }`,{light:{value:pyramid.texture},previous:last,dt:elapsed});
 let active=0,stamp,source;
 return function measure(size,air){
  const width=Math.max(1,Math.ceil(size.x/4)),height=Math.max(1,Math.ceil(size.y/4));
  pixel.value.set(1/size.x,1/size.y);
  pyramid.setSize(width,height);
  renderer.setRenderTarget(pyramid);renderer.render(bright,eye);
  const t=air.elapsed.value,delta=t-stamp;
  // Paused photos retain exposure. Reset after seeks and scene changes.
  if(source!==air||delta!==0){
   elapsed.value=source!==air||delta<0||delta>1?-1:delta;
   last.value=history[active].texture;
   active=1-active;renderer.setRenderTarget(history[active]);renderer.render(iris,eye);
   source=air;stamp=t;
  }
  return {light:pyramid.texture,exposure:history[active].texture};
 };
}
export const diffusion=/* glsl */`
 uniform highp sampler2D lightPyramid,exposure;
 vec3 develop(vec3 c){
  float lod=max(0.,log2(size.y/800.));
  vec3 radiance=.41*textureLod(lightPyramid,coord,lod).rgb+
    .34*textureLod(lightPyramid,coord,lod+1.6).rgb+
    .25*textureLod(lightPyramid,coord,lod+3.4).rgb;
  float gain=texture2D(exposure,vec2(.5)).r*2.;
  vec3 exposed=gain*(c+.145*radiance);
  // A soft log toe with restrained cyan shadows and warm midtones.
  float y=dot(exposed,vec3(.2126,.7152,.0722));
  float toe=1.-smoothstep(.0,.24,y);
  exposed*=mix(vec3(1.02,1.005,.982),vec3(.93,.985,1.044),toe);
  return max(vec3(0.),exposed*(1.015-.069*toe)+vec3(.001,.002,.003)*toe);
 }
`;
