import {photometry,diffusion} from './photometry.js';
import {scatter} from './scattering.js';
import * as T from 'three';

// Depth-aware diffusion and short-range contact shading in linear light.
export function lens(renderer){
 if(!renderer.capabilities.isWebGL2)return (scene,camera)=>renderer.render(scene,camera);
 const size=new T.Vector2();
 const target=new T.WebGLRenderTarget(1,1,{
  type:renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType,
  depthTexture:new T.DepthTexture(1,1),samples:2
 });
 const shaftsTarget=new T.WebGLRenderTarget(1,1,{
  type:renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType,
  depthBuffer:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter
 });
 const screen=new T.Scene(),shaftsScreen=new T.Scene(),eye=new T.OrthographicCamera(-1,1,1,-1,0,2);
 const measure=photometry(renderer,eye,target.texture,target.texture.type);
 const uniforms={
  upView:{value:new T.Vector3()},cloudCover:{value:0},
  mistTint:{value:new T.Color()},shadowTint:{value:new T.Vector3()},highlightTint:{value:new T.Vector3()},
  lightPyramid:{value:null},exposure:{value:null},forest:{value:0},
  nearLight:{value:new T.Matrix4()},closeDepth:{value:null},solarDepth:{value:null},viewToLight:{value:new T.Matrix4()},tangent:{value:new T.Vector2()},
  lightView:{value:new T.Vector3()},scattering:{value:new T.Color()},extreme:{value:false},deck:{value:false},warmth:{value:0},rgb:{value:target.texture},depthMap:{value:target.depthTexture},
  shaftsMap:{value:shaftsTarget.texture},useShaftsMap:{value:true},
  currToPrev:{value:new T.Matrix4()},motionScale:{value:0},sharpen:{value:.42},sprintLens:{value:0},
  size:{value:size},planes:{value:new T.Vector2()},ultra:{value:false},focus:{value:4},portrait:{value:false}};
 const shaftsShader=new T.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,
 vertexShader:`varying vec2 coord;
 void main(){coord=uv; gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:`
 uniform sampler2D rgb;
 uniform highp sampler2D depthMap;
 uniform vec2 size,planes;
 varying vec2 coord;
 float metres(vec2 p){
  float z=texture2D(depthMap,p).x;
  return planes.x*planes.y/(planes.y-z*(planes.y-planes.x));
 }
 ${scatter}
 void main(){
  float d=metres(coord);
  gl_FragColor=vec4(raymarchShafts(coord,d),1.);
 }`});
 shaftsScreen.add(new T.Mesh(new T.PlaneGeometry(2,2),shaftsShader));
 const shader=new T.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,
 vertexShader:`varying vec2 coord;
 void main(){coord=uv; gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:`
 uniform sampler2D rgb;
 // A default lowp sampler can quantize depth before float arithmetic.
 // At 6 m, a 1/2048 depth step already spans about 19 cm.
 uniform highp sampler2D depthMap;
 uniform vec2 size,planes;
 uniform mat4 currToPrev;
 uniform float focus,motionScale,sharpen,sprintLens;
 uniform bool portrait,ultra;
 varying vec2 coord;
 float metres(vec2 p){
  float z=texture2D(depthMap,p).x;
  return planes.x*planes.y/(planes.y-z*(planes.y-planes.x));
 }
 ${scatter}
 ${diffusion}
 float absorb(float delta){
  return smoothstep(.007,.062,delta)*(1.-smoothstep(.10,.39,delta));
 }
 void main(){
  float rawZ=texture2D(depthMap,coord).x;
  float d=planes.x*planes.y/(planes.y-rawZ*(planes.y-planes.x));
  vec2 stepUV=vec2(size.y/size.x,1.)/900.;
  float blur=clamp(abs(1.-focus/d)-.36,0.,.75)*(focus<3. ? 4.1 : 2.45);
  // Thin-lens defocus falls with focus distance. Leave room for the
  // rider's shoulders, bars and front wheel around the focal plane.
  if(ultra&&!portrait)blur=0.;
  if(portrait){
   float coc=max(0.,abs(d-focus)-.51)/d;
   // Keep a shallow portrait lens for headshots and resolve more
   // of the roadside faces as the photographer pulls back.
   blur=min(5.4,coc*12./focus)*mix(1.,.51,smoothstep(1.2,3.2,focus));
  }
  vec3 c=texture2D(rgb,coord).rgb;
  float wt=1.,occlusion=0.;
  // Extreme already computes perspective-correct contact AO in bounceAt().
  bool doAO=!extreme&&d<22.;
  if(doAO||(!portrait && blur>.1))for(int i=0;i<10;i++){
   float n=float(i)+.5;
   vec2 axis=vec2(cos(n*2.4),sin(n*2.4))*stepUV*sqrt(n*.1);
   if(doAO){
    // Use exactly opposed pixel centres. Nearest sampling at half
    // texels can otherwise round the two offsets in the same direction.
    vec2 h=floor(axis*min(19.,64./d)*size+.5)/size;
    float a=d-metres(coord+h),b=d-metres(coord-h);
    // A plane remains monotonic even if the driver rounds depth to
    // terraces. A single nearer step opposite an equal-depth tap is
    // ambiguous. Require support on both sides of a true concavity.
    float valley=smoothstep(.0,.009,min(a,b));
    occlusion+=(absorb(a)+absorb(b))*valley;
   }
   if(!portrait && blur>.1){
    vec2 p=coord+axis*blur;
    float w=smoothstep(.55,.95,metres(p)/d);
    c+=texture2D(rgb,p).rgb*w;wt+=w;
   }
  }
  // A denser disc is affordable on paused shots. Reject foreground
  // samples on the far side of the silhouette to keep thin spokes crisp.
  if(portrait && blur>.1){
   float taps=blur>2.?32.:12.;
   for(int i=0;i<32;i++){
    float n=float(i)+.5;
    if(n>taps)break;
    vec2 p=coord+stepUV*blur*sqrt(n/taps)*vec2(cos(n*2.4),sin(n*2.4));
    float w=smoothstep(.72,.99,metres(p)/d);
    c+=texture2D(rgb,p).rgb*w;wt+=w;
   }
  }
  c/=wt;
  // Camera motion blur in linear light. Reproject each pixel through the
  // relative inter-frame camera transform, masking out the player's rider
  // and very close foreground geometry so the bike stays sharp.
  if(motionScale>0.&&!portrait){
   float nearFocus=1.-smoothstep(1.1,2.2,abs(d-focus));
   float centerCol=1.-smoothstep(.09,.19,abs(coord.x-.5));
   float riderMask=nearFocus*centerCol*(1.-smoothstep(.55,.75,coord.y));
   float depthRamp=smoothstep(1.8,4.0,d)*(1.-riderMask);
   if(depthRamp>.01){
    vec4 prevClip=currToPrev*vec4(coord*2.-1.,rawZ*2.-1.,1.);
    vec2 vel=(coord-(prevClip.xy/max(.0001,prevClip.w)*.5+.5))*motionScale*depthRamp;
    float speed=length(vel);
    if(speed>1./max(size.x,size.y)){
     vel*=min(speed,.032)/speed;
     vec3 acc=c;
     float total=1.;
     for(int i=0;i<6;i++){
      float t=(float(i)+.5)/6.-.5;
      vec2 p=clamp(coord+vel*t,vec2(.001),vec2(.999));
      float td=metres(p);
      float w=smoothstep(d-1.5,d-.2,td);
      acc+=texture2D(rgb,p).rgb*w;
      total+=w;
     }
     c=acc/total;
    }
   }
  }
  if(ultra&&!portrait&&sharpen>0.){
   // A bounded local contrast pass after multisample resolve. Never
   // introduce a bright halo along a spoke or sky silhouette.
   vec2 px=1./size;
   vec3 l=texture2D(rgb,coord-vec2(px.x,0.)).rgb;
   vec3 r=texture2D(rgb,coord+vec2(px.x,0.)).rgb;
   vec3 t=texture2D(rgb,coord+vec2(0.,px.y)).rgb;
   vec3 b=texture2D(rgb,coord-vec2(0.,px.y)).rgb;
   vec3 mn=min(min(l,r),min(t,b)),mx=max(max(l,r),max(t,b));
   vec3 detail=c-(l+r+t+b)*.25;
   c+=clamp(sharpen*detail,-.17*(c-min(mn,c)),.17*(max(mx,c)-c));
  }
  if(!extreme)c*=1.-.047*occlusion*(1.-smoothstep(8.,22.,d));
  if(extreme){
   c=regionalFilm(develop(atmosphereAt(bounceAt(c,d),d)));
   // Film shoulder with a cooler toe in shadow. Preserve the colour
   // of a warm solar reflection as the highlights roll off.
   float luma=dot(c,vec3(.2126,.7152,.0722));
   c=mix(vec3(luma),c,1.105);
   c+=vec3(.001,.0035,.006)*warmth*(1.-smoothstep(.04,.31,luma));
   c=max(c,vec3(0.));
   float peak=max(c.r,max(c.g,c.b)),over=max(0.,peak-.69);
   c*=(peak-over+over/(1.+over*1.72))/max(peak,.0001);
  }
  vec2 v=coord-.5;
  c*=1.15-(.47+.18*sprintLens)*dot(v,v);
  c=mix(c,vec3(dot(c,vec3(.2126,.7152,.0722))),.085);
  c=min(c,.73)+.27*(1.-exp(-max(c-.73,0.)/.27));
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
 }`});
 screen.add(new T.Mesh(new T.PlaneGeometry(2,2),shader));
 const prevProj=new T.Matrix4(),prevWorldInv=new T.Matrix4(),relView=new T.Matrix4(),currProjInv=new T.Matrix4();
 const prevPos=new T.Vector3();
 let hasPrev=false,prevFov=0,prevTime=-1,prevAir=null;
 const maxSamples=Math.min(4,renderer.capabilities.maxSamples||4);
 return (scene,camera,focus,portrait,ultra=false,sun=null,air=null,nearSun=null,timer=null,options=null)=>{
  uniforms.ultra.value=ultra;
  renderer.getDrawingBufferSize(size);
  const lowRes=size.x*size.y<=1200000;
  const wantSamples=lowRes?maxSamples:Math.min(2,maxSamples);
  if(target.samples!==wantSamples){
   target.samples=wantSamples;
   target.dispose();
  }
  target.setSize(size.x,size.y);
  uniforms.deck.value=!!options?.deck;
  uniforms.sharpen.value=(options?.deck||lowRes)?0:.42;
  uniforms.sprintLens.value=portrait?0:(options?.sprintFocus||0);
  uniforms.planes.value.set(camera.near,camera.far);uniforms.focus.value=focus;uniforms.portrait.value=portrait;
  camera.updateMatrixWorld();
  const simTime=air?.elapsed?.value??-1;
  const dt=simTime-prevTime;
  const motionOn=!!options?.motion&&!portrait&&hasPrev&&air===prevAir&&dt>0&&dt<.12&&
   Math.abs(camera.fov-prevFov)<4&&camera.position.distanceToSquared(prevPos)<9;
  if(motionOn){
   // Cancel large world coordinates in 64-bit JS before building the
   // clip-space reprojection matrix for the 32-bit fragment shader.
   relView.multiplyMatrices(prevWorldInv,camera.matrixWorld);
   currProjInv.copy(camera.projectionMatrix).invert();
   uniforms.currToPrev.value.copy(prevProj).multiply(relView).multiply(currProjInv);
   uniforms.motionScale.value=.5;
  }else uniforms.motionScale.value=0;
  timer?.begin('Scene');
  renderer.setRenderTarget(target);renderer.render(scene,camera);
  timer?.end();
  timer?.begin('Post');
  uniforms.extreme.value=!!sun?.shadow.map&&!!nearSun?.shadow.map;
  if(uniforms.extreme.value){
   const frame=measure(size,air);
   uniforms.lightPyramid.value=frame.light;
   uniforms.exposure.value=frame.exposure;
   uniforms.upView.value.set(0,1,0).transformDirection(camera.matrixWorldInverse);
   uniforms.cloudCover.value=air.skyMix.value;
   uniforms.mistTint.value.copy(air.palette.mist).lerp(scene.fog.color,air.skyMix.value);
   uniforms.shadowTint.value.copy(air.palette.shade);
   uniforms.highlightTint.value.copy(air.palette.light).multiplyScalar(1.-air.skyMix.value);
   uniforms.forest.value=air.woods.value;
   uniforms.closeDepth.value=nearSun.shadow.map.texture;
   uniforms.nearLight.value.multiplyMatrices(nearSun.shadow.matrix,camera.matrixWorld);
   uniforms.solarDepth.value=sun.shadow.map.texture;
   uniforms.viewToLight.value.multiplyMatrices(sun.shadow.matrix,camera.matrixWorld);
   const v=Math.tan(camera.fov*Math.PI/360);
   uniforms.tangent.value.set(camera.aspect*v,v);
   uniforms.lightView.value.copy(air.sunRay.value).transformDirection(camera.matrixWorldInverse);
   uniforms.scattering.value.copy(sun.color).multiplyScalar((1-air.skyMix.value)*sun.intensity*.34);
   uniforms.warmth.value=air.amber.value;
   shaftsTarget.setSize(Math.max(1,Math.ceil(size.x/2)),Math.max(1,Math.ceil(size.y/2)));
   renderer.setRenderTarget(shaftsTarget);renderer.render(shaftsScreen,eye);
  }else uniforms.solarDepth.value=uniforms.closeDepth.value=null;
  renderer.setRenderTarget(null);renderer.render(screen,eye);
  timer?.end();
  prevProj.copy(camera.projectionMatrix);
  prevWorldInv.copy(camera.matrixWorldInverse);
  prevPos.copy(camera.position);
  prevFov=camera.fov;
  prevTime=simTime;
  prevAir=air;
  hasPrev=true;
 };
}
