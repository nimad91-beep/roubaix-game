import * as T from 'three';
const smooth=(x,a,b)=>T.MathUtils.smoothstep(x,a,b);
export function conditions(preset,t){
 // A short weather front for sprint stages. All transitions use race time.
 const phase=t%112;
 const cloud=smooth(phase,5,32)*(1-smooth(phase,68,108));
 const rain=smooth(phase,21,41)*(1-smooth(phase,53,71));
 const film=smooth(phase,22,47)*(1-smooth(phase,73,112));
 const w=preset==='rain'?[1,.86+.13*Math.cos(t*.17),1]:preset==='cloudy'?[.86,0,0]:
  preset==='sun'?[.05,0,0]:[cloud,rain,film];
 const light=(1-w[0])*(.94+.06*Math.cos(t*.18));
 return {cloud:w[0],rain:w[1],wet:w[2],light,label:w[1]>.08?'Rain':w[2]>.14?'Drying road':w[0]>.58?'Overcast':'Sunshine'};
}
export function climate(){
 const skyMix={value:0},wetness={value:0},elapsed={value:0};
 return {skyMix,wetness,elapsed,compact:{value:0},kitDirt:{value:0}};
}
export function surface(material,images,uniforms,pave,id){
 const original=material.onBeforeCompile;
 material.customProgramCacheKey=()=>pave?'rainPave'+id:'rainRoad';
 material.onBeforeCompile=shader=>{
  original.call(material,shader);
  Object.assign(shader.uniforms,uniforms,{overcast:{value:images.sky},dapple:{value:images.farm_soil}});
  shader.fragmentShader='uniform sampler2D overcast,dapple; uniform float wetness,elapsed;\n'+shader.fragmentShader
   .replace('#include <roughnessmap_fragment>',`
    #include <roughnessmap_fragment>
    vec2 lane=${pave?'roadST':'vMapUv'}*vec2(${pave?'2.2,1.':'5.,5.'});
    float stain=texture2D(dapple,lane*.31).g;
    float rut=sin(lane.x*5.+sin(lane.y*.03141592654*${pave?'26.':'25.8'})*.43);
    float low=${pave?'gap':'(.21+.41*wheels+.24*edge)'};
    float pool=smoothstep(.61,.95,.62*low+.18*abs(rut)+stain*2.36+.19*wetness);
    float flood=${pave?'standing':'smoothstep(.66,.93,pool)*wetness'};
    float water=wetness*max(.21+.65*pool,flood);
    roughnessFactor=mix(${pave?'clamp(.19+rockRough*.72-wear*.23,.37,.98)':'roughnessFactor-.19*wheels-.09*paint'},.15,water);
    diffuseColor.rgb*=1.-wetness*.49;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.09,.064,.043),flood*.68);
   `)
   .replace('#include <normal_fragment_maps>',`
    #include <normal_fragment_maps>
    vec3 surfaceNormal=normalize(mat3(viewMatrix)*vec3(0.,1.,0.));
    // Small wind ripples disturb the sky reflection on the pooled film.
    vec2 ripple=texture2D(dapple,lane*vec2(2.1,4.7)+vec2(.17,.05)*elapsed).rg-vec2(.10,.05);
    surfaceNormal+=mat3(viewMatrix)*vec3(ripple.x,0.,ripple.y)*.65;
    normal=normalize(mix(normal,surfaceNormal,max(.46*water*pool,.985*flood)));
   `)
   .replace('#include <opaque_fragment>',`
    vec3 reflected=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
    vec2 skyUV=vec2(atan(reflected.z,reflected.x)*.159155+.5,.55+abs(reflected.y)*.32);
    vec3 env=texture2D(overcast,skyUV).rgb;
    float glance=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
    outgoingLight=mix(outgoingLight,env,water*(.032+.60*glance+.08*pool+.25*flood));
    #include <opaque_fragment>
   `);
 };
}
function shower(scene){
 const count=6300,g=new T.BufferGeometry(),points=new Float32Array(count*6);
 let seed=237;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 for(let i=0;i<count;i++){
  const a=[rand()*27,rand()*13,rand()*27];points.set(a,i*6);points.set(a,i*6+3);
 }
 g.setAttribute('position',new T.BufferAttribute(points,3));
 const tail=Float32Array.from({length:count*2},(_,i)=>i%2);
 g.setAttribute('tail',new T.BufferAttribute(tail,1));
 const uniforms={seconds:{value:0},strength:{value:0},ground:{value:0}};
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms,
 vertexShader:`
  uniform float seconds,strength,ground;
  attribute float tail;
  varying float fade;
  void main(){
   vec3 range=vec3(27.,13.,27.);
   vec3 wind=vec3(.95,-10.-position.x*.086,.48);
   vec3 p=mod(position+wind*seconds-cameraPosition+.5*range,range)-.5*range;
   float d=length(p);
   fade=strength*smoothstep(1.2,3.8,d)*(1.-smoothstep(8.,13.4,d))*(.04+tail*.29);
   p+=cameraPosition+wind*(tail*.023);
   fade*=smoothstep(ground,ground+.22,p.y);
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }`,fragmentShader:`varying float fade;
  void main(){gl_FragColor=vec4(.74,.81,.9,fade);
  #include <colorspace_fragment>
  }`});
 const drops=new T.LineSegments(g,mat);drops.frustumCulled=false;drops.renderOrder=4;scene.add(drops);
 return (time,amount,y)=>{drops.visible=amount>.01;uniforms.seconds.value=time;uniforms.strength.value=amount;uniforms.ground.value=y};
}
export function atmosphere(scene,world,hemi,sun){
 const streaks=shower(scene),bright=new T.Color(0xd3dce2),grey=new T.Color(0xa4b0ba);
 const noon=new T.Color(0xffedd3),storm=new T.Color(0xd9e1eb);
 // The photographed sun sits at an elevation of 44 degrees after cropping.
 // Rotate its panorama and directional light together over the course of a race.
 const wetGround=new T.Color(0x858688);
 const dir=new T.Vector3(),right=new T.Vector3(),up=new T.Vector3();
 world.climate.sunRay={value:dir};
 world.climate.hazeColor={value:scene.fog.color};
 const cards=world.cards.map(m=>[m,m.color.clone()]);
 return (race,focus,shadowFocus=focus)=>{
  const t=race.time,w=conditions(race.weather||'dynamic',t);
  const u=world.climate;
  u.kitDirt.value=race.weather==='rain'?.44+.56*smooth(t,0,45):
    (!race.weather||race.weather==='dynamic')?smooth(t,27,64):0;
  u.skyMix.value=w.cloud;u.elapsed.value=t;u.wetness.value=w.wet;
  sun.color.copy(noon).lerp(storm,w.cloud);
  sun.intensity=.82+3.03*w.light-.46*w.rain;
  hemi.intensity=1.79+.84*w.cloud-.58*w.rain;
  hemi.color.set(0xd6e6ff).lerp(storm,w.cloud);
  hemi.groundColor.set(0xb9a78e).lerp(wetGround,w.wet);
  scene.fog.color.copy(bright).lerp(grey,w.cloud);
  scene.fog.density=.0053+.003*w.cloud+.0056*w.rain;
  const az=2.48+t*.00007272;
  dir.set(Math.cos(az),.98,Math.sin(az)).normalize();
  // Snap the shadow camera to light-space texels. In particular, rail and
  // spoke shadows should stay still while the chase camera moves forward.
  right.set(dir.z,0,-dir.x).normalize();up.crossVectors(dir,right);
  const target=sun.target.position.copy(shadowFocus);
  const texel=2*sun.shadow.camera.right/sun.shadow.mapSize.x;
  for(const axis of [right,up]){
   const x=shadowFocus.dot(axis);
   target.addScaledVector(axis,Math.round(x/texel)*texel-x);
  }
  sun.position.copy(target).addScaledVector(dir,90);
  for(const [m,c] of cards)m.color.copy(c).multiplyScalar(1.07-.15*w.cloud-.26*w.rain);
  streaks(t,w.rain,focus.y);
 };
}
