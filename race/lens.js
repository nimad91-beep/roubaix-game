import * as T from 'three';

// Depth-aware diffusion and short-range contact shading in linear light.
export function lens(renderer){
 if(!renderer.capabilities.isWebGL2)return (scene,camera)=>renderer.render(scene,camera);
 const size=new T.Vector2();
 const target=new T.WebGLRenderTarget(1,1,{
  type:renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType,
  depthTexture:new T.DepthTexture(1,1),samples:4
 });
 const screen=new T.Scene(),eye=new T.OrthographicCamera(-1,1,1,-1,0,2);
 const uniforms={rgb:{value:target.texture},depthMap:{value:target.depthTexture},
  size:{value:size},planes:{value:new T.Vector2()},focus:{value:4}};
 const shader=new T.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,
 vertexShader:`varying vec2 coord;
 void main(){coord=uv; gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:`
 uniform sampler2D rgb, depthMap;
 uniform vec2 size,planes;
 uniform float focus;
 varying vec2 coord;
 float metres(vec2 p){
  float z=texture2D(depthMap,p).x;
  return planes.x*planes.y/(planes.y-z*(planes.y-planes.x));
 }
 float absorb(float delta){
  return smoothstep(.007,.062,delta)*(1.-smoothstep(.10,.39,delta));
 }
 void main(){
  float d=metres(coord);
  vec2 stepUV=vec2(size.y/size.x,1.)/900.;
  float blur=clamp(abs(1.-focus/d)-.36,0.,.75)*(focus<3. ? 4.1 : 2.45);
  vec3 c=texture2D(rgb,coord).rgb;
  float wt=1.,occlusion=0.;
  for(int i=0;i<10;i++){
   float n=float(i)+.5;
   vec2 axis=vec2(cos(n*2.4),sin(n*2.4))*stepUV*sqrt(n*.1);
   if(d<22.){
    vec2 h=axis*min(19.,64./d);
    float a=d-metres(coord+h),b=d-metres(coord-h);
    occlusion+=(absorb(a)+absorb(b))*smoothstep(.009,.049,a+b);
   }
   if(blur>.1){
    vec2 p=coord+axis*blur;
    float w=smoothstep(.55,.95,metres(p)/d);
    c+=texture2D(rgb,p).rgb*w;wt+=w;
   }
  }
  c/=wt;
  c*=1.-.036*occlusion*(1.-smoothstep(8.,22.,d));
  vec2 v=coord-.5;
  c*=1.11-.48*dot(v,v);
  c=mix(c,vec3(dot(c,vec3(.2126,.7152,.0722))),.085);
  c=min(c,.73)+.27*(1.-exp(-max(c-.73,0.)/.27));
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
 }`});
 screen.add(new T.Mesh(new T.PlaneGeometry(2,2),shader));
 return (scene,camera,focus)=>{
  renderer.getDrawingBufferSize(size);target.setSize(size.x,size.y);
  uniforms.planes.value.set(camera.near,camera.far);uniforms.focus.value=focus;
  renderer.setRenderTarget(target);renderer.render(scene,camera);
  renderer.setRenderTarget(null);renderer.render(screen,eye);
 };
}
