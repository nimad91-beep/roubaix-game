import {lockShadow} from './shadows.js';
import * as T from 'three';
import {solar} from './day.js';
import {beads,splash} from './showers.js';
import {sunlight,cloudProjection} from './sunlight.js';
const smooth=(x,a,b)=>T.MathUtils.smoothstep(x,a,b);
// Blend the final sliver of clear-day visibility into the horizon before
// the far clip. The existing atmospheric fog handles shorter wet views.
T.ShaderChunk.fog_fragment=T.ShaderChunk.fog_fragment.replace(
 'gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );',
 'gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, mix(fogFactor,1.,smoothstep(248.,308.,vFogDepth)) );'
);
export function conditions(preset,t){
 // A short weather front for sprint stages. All transitions use race time.
 const phase=t%112;
 const cloud=smooth(phase,5,32)*(1-smooth(phase,68,108));
 const rain=smooth(phase,21,41)*(1-smooth(phase,53,71));
 const film=smooth(phase,22,47)*(1-smooth(phase,73,112));
 const w=preset==='dusk'?[.084,0,0]:preset==='day'?[.12+.09*Math.sin(t*.005),0,0]:preset==='gold'?[.18,0,.81]:preset==='morning'?[.09,0,0]:preset==='rain'?[1,.86+.13*Math.cos(t*.17),1]:preset==='cloudy'?[.86,0,0]:
  preset==='sun'?[.05,0,0]:[cloud,rain,film];
 const light=(1-w[0])*(.94+.06*Math.cos(t*.18));
 return {cloud:w[0],rain:w[1],wet:w[2],light,label:preset==='dusk'?'Golden hour':preset==='day'?'Morning to sunset':preset==='gold'?'Sun after rain':preset==='morning'?'Morning sun':w[1]>.08?'Rain':w[2]>.14?'Drying road':w[0]>.58?'Overcast':'Sunshine'};
}
export function climate(){
 const skyMix={value:0},wetness={value:0},elapsed={value:0};
 return {extreme:{value:0},rainRate:{value:0},velocity:{value:new T.Vector3()},woods:{value:0},skyMix,wetness,elapsed,amber:{value:0},
  reflectionMap:{value:null},reflectionVP:{value:new T.Matrix4()},roadUp:{value:new T.Vector3(0,1,0)},
  compact:{value:0},deck:{value:0},wind:{value:0},kitDirt:{value:0},wheelBlur:{value:0}};
}
// Shared by the panorama and the coating. Sample a band of the original
// sky with the photographed sun mapped to the light's current elevation.
export const daylight=`
 ${cloudProjection}
 vec3 skyRadiance(vec3 ray,sampler2D clearMap,sampler2D greyMap,float lod){
  float az=atan(ray.z*sunRay.x-ray.x*sunRay.z,dot(ray.xz,sunRay.xz));
  float h=asin(clamp(ray.y,-1.,1.))*.31830989;
  vec2 uv=vec2(.599+az*.15915494,.5+h);
  vec3 storm=texture2D(greyMap,uv+vec2(.0013*elapsed,0.),lod).rgb;
  float front=.5+.5*cos(az*3.+.064*elapsed);
  storm*=mix(vec3(.49,.57,.67),vec3(1.,.98,.91),front);
  storm*=.75+.25*smoothstep(.05,.52,storm.g);
  // Uniform across the whole draw. An overcast sky has no solar lobe.
  if(skyMix>=1.)return mix(hazeColor,storm,smoothstep(.004,.078,h));
  float mu=max(0.,dot(ray,sunRay));
  float elevation=asin(sunRay.y)*.31830989;
  float v=h<elevation?.246*h/elevation:.246+.223*(h-elevation)/(.5-elevation);
  vec3 day=texture2D(clearMap,vec2(uv.x,.519+v),lod).rgb;
  float glow=.16*pow(mu,5.)+.27*pow(mu,48.)+2.6*pow(mu,1550.);
  vec3 horizon=mix(vec3(1.),vec3(1.37,.87,.61),amber*pow(mu,2.));
  day*=horizon*vec3(.82,.93,1.08);
  if(amber>0.){
   float radial=atan(az,elevation-h+.0001);
   float slot=.5+.3*cos(31.*radial+elapsed*.19)+.2*sin(17.*radial-elapsed*.14);
   day+=vec3(.38,.22,.11)*amber*pow(mu,9.)*smoothstep(.39,.92,slot)*.24;
   day+=vec3(1.,.51,.155)*amber*(.34*pow(mu,15.)+6.*smoothstep(.99991,.99998,mu)*smoothstep(.12,.38,amber));
  }
  day+=mix(vec3(1.,.88,.75),vec3(1.,.57,.23),amber)*glow;
  if(cloudDetail>.5&&ray.y>.035){
   float mass=cloudAt(vec3(0.),ray)*smoothstep(.035,.22,ray.y);
   vec3 silver=mix(vec3(.74,.82,.95),vec3(1.23,.86,.54),amber)*(.73+.34*mu);
   // Sun-facing edges scatter more light than the dense core.
   float rim=4.*mass*(1.-mass)*smoothstep(.26,.99,mu);
   vec3 base=mix(silver,vec3(.29,.375,.49),.59*mass);
   day=mix(day,base,mass*.82)+silver*rim*(.23+.46*amber);
  }
  return mix(hazeColor,mix(day,storm,skyMix),smoothstep(.004,.078,h));
 }
`;
export function surface(material,images,uniforms,pave,id){
 const concrete=id==='concrete';
 const original=material.onBeforeCompile;
 material.customProgramCacheKey=()=>pave?'rainPave'+id:'rainRoad'+id;
 material.onBeforeCompile=shader=>{
  original.call(material,shader);
  Object.assign(shader.uniforms,uniforms,{fairDay:{value:images.day},overcast:{value:images.sky},dapple:{value:images.farm_soil}});
  shader.vertexShader='uniform mat4 reflectionVP; varying vec4 filmClip;\n'+shader.vertexShader
   .replace('#include <project_vertex>',`
    #include <project_vertex>
    filmClip=reflectionVP*modelMatrix*vec4(transformed,1.);
   `);
  shader.fragmentShader=`
   varying vec4 filmClip;
   uniform sampler2D overcast,fairDay,dapple,reflectionMap;
   uniform float wetness,elapsed,skyMix,amber,rainRate,extreme;
   ${splash}
   uniform vec3 roadUp,sunRay,hazeColor;
   ${daylight}
  `+shader.fragmentShader
   .replace('#include <roughnessmap_fragment>',`
    #include <roughnessmap_fragment>
    ${concrete?'float wheels=.37,edge=.15,paint=0.,repair=0.;':''}
    vec2 lane=${pave?'roadST':'vMapUv'}*vec2(${pave?'2.2,1.':'5.,5.'});
    float stain=texture2D(dapple,lane*.31).g;
    float rut=sin(lane.x*5.+sin(lane.y*.03141592654*${pave?'26.':'25.8'})*.43);
    float low=${pave?'gap':'(.21+.41*wheels+.24*edge)'};
    float catchment=texture2D(cloudTexture,lane*vec2(.033,.06)).r;
    float pool=smoothstep(.61,.95,.62*low+.18*abs(rut)+stain*2.36+.19*wetness+.54*(catchment-.45));
    float flood=${pave?'standing':'smoothstep(.66,.93,pool)*wetness'};
    ${!pave&&!concrete?`
    if(extreme>.5){
     // Connected shallow basins at tyre scale. All longitudinal rates
     // wrap after 200 asphalt tiles. Repairs stand proud of the water.
     float hollow=texture2D(cloudTexture,lane*vec2(.34,.096)+.037*coarse.rg).r;
     float heightFilm=.47*hollow+.27*catchment+.21*pool+.12*wheels+.08*edge
                       -.12*repair+.18*(stain-.09)+.26*wetness;
     float rim=max(fwidth(heightFilm)*.65,.016);
     flood=smoothstep(.829-rim,.845+rim,heightFilm)*smoothstep(.21,.98,wetness);
     pool=mix(pool,smoothstep(.55,.875,heightFilm),.76);
    }`:''}
    // Ridges dry first. A heavier film lingers in hollows after the shower.
    float lingering=smoothstep(.04,.91,wetness+.41*(catchment-.5)*wetness*(1.-wetness)*4.);
    float water=clamp(max(lingering*(.29+.69*pool),flood),0.,1.);
    ${concrete?'water*=.51;':''}
    // Different mineral faces take a different polish, even in one rut.
    float grain=${pave?'smoothstep(.06,.32,granite.g)*(1.-gap)':'smoothstep(.035,.17,stain)'};
    float polish=${pave?'clamp(.24+.54*tracks+.42*wear-.36*gap,0.,1.)':'clamp(.24+.57*wheels+.24*paint-.2*repair,0.,1.)'};
    polish=clamp(polish+.42*grain-.11,0.,1.);
    roughnessFactor=mix(${pave?'clamp(.36+rockRough*.32-polish*.26,.19,.84)':concrete?'.4':'roughnessFactor-.29-.28*polish'},.105,water);
    // Exposed wheel paths shed their film before the shoulders.
    // Avoid drying flooded joints or changing the grip model.
    float localWet=wetness;
    if(extreme>.5){
     float path=${pave?'tracks*(1.-gap)':'wheels*(1.-edge)'};
     float drain=path*(1.-flood)*(1.-rainRate)*smoothstep(.02,.4,wetness)
                *clamp(1.42-1.08*wetness+.36*(.5-catchment),0.,1.);
     water*=1.-.94*drain;
     localWet*=1.-.77*drain;
     roughnessFactor=mix(roughnessFactor,.51,.72*drain);
    }
    diffuseColor.rgb*=1.-localWet*.48${!pave&&!concrete?'-.085*wheels*(1.-water)':''};
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.076,.056,.037),flood*.49);
   `)
   .replace('#include <normal_fragment_maps>',`
    #include <normal_fragment_maps>
    vec3 surfaceNormal=${concrete?'normalize(normal)':'normalize(mat3(viewMatrix)*roadUp)'};
    // Keep the broad film smooth while the underlying stone remains
    // rough. Mixed-scale ripples are confined to water in depressions.
    vec2 ripple=texture2D(dapple,lane*vec2(2.1,4.7)+vec2(.055,.014)*elapsed).rg-vec2(.10,.05);
    vec2 splashUV=lane*vec2(${pave?'3.,2.':'2.,2.'});
    float attenuation=1.-smoothstep(.065,.24,length(fwidth(splashUV)));
    vec2 ringSlope=vec2(0.);
    if(rainRate>.01&&attenuation>.001){
     ringSlope=impact(splashUV,elapsed)*rainRate*attenuation;
     ripple+=ringSlope*.39;
    }
    surfaceNormal+=mat3(viewMatrix)*vec3(ripple.x,0.,ripple.y)*(.28*flood);
    normal=normalize(mix(normal,surfaceNormal,max(.62*water*pool,.982*flood)));
   `)
   .replace('#include <opaque_fragment>',`
    vec3 eyeRay=normalize(vViewPosition);
    float dEye=length(vViewPosition);
    vec3 coat=normalize(mix(surfaceNormal,normal,${pave?'.24':'.16'}*(1.-.6*flood)));
    vec3 reflected=inverseTransformDirection(reflect(-eyeRay,coat),viewMatrix);
    // Use the same rotating sky and overcast front as the visible dome.
    float roughBlur=clamp(roughnessFactor*3.1,0.,2.8);
    vec3 sky=skyRadiance(reflected,fairDay,overcast,roughBlur);
    // Project the local reflection in perspective, independent of road
    // orientation. Premultiplied mip levels soften dry aggregate and let
    // reflected riders and trees sharpen as a film forms over the surface.
    vec2 uvFilm=filmClip.xy/max(.01,filmClip.w)*.5+.5;
    vec2 shift=(coat-surfaceNormal).xy*vec2(-.27,.41);
    shift.y+=.045*(stain-.1)+.019*(ripple.x-.04)*flood;
    uvFilm+=shift+ringSlope*vec2(.052,.085)*flood;
    float boundary=max(abs(uvFilm.x-.5),abs(uvFilm.y-.5));
    float valid=(1.-smoothstep(.46,.5,boundary))*(1.-smoothstep(24.,53.,dEye))*step(.01,filmClip.w);
    // A bias alone leaves the low-resolution mirror sharp when magnified.
    // Sample a true mip level for the spread of reflected light on dry tar.
    float spread=max(0.,roughnessFactor-.13)*5.35+extreme*(1.-water)*.72;
    vec4 mirror=textureLod(reflectionMap,uvFilm,spread);
    // A broad glint around the sun is broken by reflected silhouettes.
    float spec=pow(max(0.,dot(sunRay,reflected)),mix(49.,187.,water));
    sky+=vec3(1.,.78,.5)*spec*(1.-skyMix)*.86;
    // Crisp normal-mapped highlights on dry cobble crowns & asphalt aggregate.
    vec3 microRef=inverseTransformDirection(reflect(-eyeRay,normal),viewMatrix);
    float crownSpec=pow(max(0.,dot(sunRay,microRef)),mix(34.,115.,grain));
    float drySparkle=${pave?'(1.-gap)*(.34+.46*wear)':'(.16+.34*wheels)*smoothstep(.06,.22,stain)'};
    sky+=mix(vec3(1.,.91,.76),vec3(1.,.65,.34),amber)*crownSpec*drySparkle*(1.-water)*(1.-skyMix)*.65;
    vec3 env=sky*(1.-valid*mirror.a)+mirror.rgb*valid;
    float facing=clamp(dot(coat,eyeRay),0.,1.);
    float fresnel=pow(1.-facing,4.);
    float coatWeight=mix(.095+.32*polish,.85+.14*flood,water);
    float reflection=coatWeight*(.22+.78*fresnel);
    if(extreme>.5){
     float schlick=.021+.979*pow(1.-facing,5.);
     // Water (IOR 1.33) over rough aggregate. Conserve reflected
     // energy at the grazing angle and subdue the broad dry lobe.
     float diffuseFilm=.046+.105*water;
     float film=schlick+(1.-schlick)*diffuseFilm;
     reflection=mix(reflection*(.57+.32*water),min(.96,film),max(flood,.49*water));
     sky*=1.-.79*(1.-solarVisibility)*pow(max(0.,dot(reflected,sunRay)),12.);
     env=sky*(1.-valid*mirror.a)+mirror.rgb*valid;
    }
    // Suppress highlights inside joints and the mossy verge. The GGX
    // light term still uses the real shadow map outside the sky reflection.
    reflection*=1.-.72*low*(1.-water);
    ${concrete?'reflection*=.63;':''}
    // Roll the specular peak off in linear light. A low sun can otherwise
    // clip several metres of road to solid white and erase surface detail.
    float peak=max(totalSpecular.r,max(totalSpecular.g,totalSpecular.b));
    outgoingLight-=totalSpecular*(1.-(1.-valid*mirror.a*.74)/(1.+peak*2.35));
    // A microfacet highlight moves over individual exposed faces as the
    // camera passes. Integrate the lobe at distance to avoid single-pixel sparks.
    float alignment=max(0.,dot(reflected,sunRay));
    float exponent=mix(38.,320.,polish)/(1.+min(4.,fwidth(alignment)*420.));
    float sheen=pow(alignment,exponent)*polish*(1.-skyMix)*(1.-valid*mirror.a);
    env+=vec3(1.,.87,.69)*sheen*1.55*solarVisibility;
    outgoingLight=mix(outgoingLight,env,reflection);
    outgoingLight+=vec3(.19,.235,.29)*length(ringSlope)*flood;
    // Ground-hugging spray dissolves into the existing long-distance fog.
    float vapour=rainRate*smoothstep(6.,43.,dEye)*(.17+.24*catchment);
    outgoingLight=mix(outgoingLight,hazeColor,vapour);
    float luminance=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));
    float over=max(0.,luminance-.56);
    outgoingLight*=(luminance-over+over/(1.+over*mix(2.4,.74,extreme)))/max(.0001,luminance);
    #include <opaque_fragment>
   `);
 };
 sunlight(material,uniforms,images);
}
function shower(scene,air){
 const count=6300,g=new T.BufferGeometry(),points=new Float32Array(count*6);
 let seed=237;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 for(let i=0;i<count;i++){
  const a=[rand()*27,rand()*13,rand()*27];points.set(a,i*6);points.set(a,i*6+3);
 }
 g.setAttribute('position',new T.BufferAttribute(points,3));
 const tail=Float32Array.from({length:count*2},(_,i)=>i%2);
 g.setAttribute('tail',new T.BufferAttribute(tail,1));
 const uniforms={seconds:air.elapsed,strength:air.rainRate,ground:{value:0},velocity:air.velocity};
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms,
 vertexShader:`
  uniform float seconds,strength,ground;
  uniform vec3 velocity;
  attribute float tail;
  varying float fade;
  void main(){
   vec3 range=vec3(27.,13.,27.);
   vec3 wind=vec3(2.35,-10.-position.x*.086,.88);
   vec3 gust=vec3(1.37*sin(seconds*1.14),0.,.8*cos(seconds*.79));
   vec3 p=mod(position+mod(wind*seconds,range)+gust-mod(cameraPosition,range)+.5*range,range)-.5*range;
   float d=length(p);
   fade=strength*smoothstep(1.2,3.8,d)*(1.-smoothstep(8.,13.4,d))*(.045+tail*.32);
   vec3 travel=wind-velocity+vec3(1.56*cos(seconds*1.14),0.,-.632*sin(seconds*.79));
   p+=cameraPosition+travel*(tail*(.014+.009*fract(position.z)));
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
 const streaks=shower(scene,world.climate),lensWater=beads(scene,world.climate),bright=new T.Color(0xb6cee5),grey=new T.Color(0x899aa9);
 const noon=new T.Color(0xffeacb),storm=new T.Color(0xd9e1eb),sunset=new T.Color(0xffb36e),mist=new T.Color(0xffdfa9);
 // In the source image, the sun is at an elevation of roughly 44 degrees.
 // Rotate its panorama and directional light together over the course of a race.
 const wetGround=new T.Color(0x858688);
 const coolSky=new T.Color(0x9ebef6),warmGround=new T.Color(0xe4ac76),warmMist=new T.Color(0xffbf93);
 const sunlit=new T.Color(0xffd69a);
 const dir=world.climate.sunRay?.value||new T.Vector3(),right=new T.Vector3(),up=new T.Vector3();
 world.climate.sunRay={value:dir};
 world.climate.hazeColor={value:scene.fog.color};
 // Linear RGB offsets for the film pass. Keep the sky and wet reflections
 // tied to the same regional horizon as the distant landscape.
 const palette=(horizon,shade,light)=>({
  mist:new T.Color(horizon),shade:new T.Vector3(...shade),light:new T.Vector3(...light)
 });
 const north=palette(0xacc7d7,[-.14,.005,.14],[.085,.025,-.075]);
 const spring=palette(0xcfdccb,[-.075,.045,.085],[.085,.046,-.105]);
 const coast=palette(0x98d6e4,[-.14,.045,.15],[.14,.025,-.105]);
 const alpine=palette(0xb3d4ee,[-.09,.01,.16],[.12,.04,-.06]);
 const cards=world.cards.map(m=>[m,m.color.clone()]);
 return (race,focus,shadowFocus=focus,updateBroad=true)=>{
  const t=race.time,w=conditions(race.weather||'dynamic',t);
  const u=world.climate;
  const m=race.player.m;
  const tunnel=race.course.event.italy?smooth(m,275996,276007)*(1-smooth(m,276134,276146)):0;
  const woods=race.course.event.finish===259700?smooth(m,164125,164240)*(1-smooth(m,166770,166905)):
   race.course.event.mountain?.42*(1-smooth(race.course.event.altitude(m),1050,1380)):0;
  u.woods.value=woods;
  lensWater.visible=w.rain*(1-tunnel)>.01&&t>0;
  u.kitDirt.value=race.weather==='rain'?.19+.81*smooth(t,0,62):
    (!race.weather||race.weather==='dynamic')?smooth(t,27,64):0;
  u.skyMix.value=w.cloud;u.elapsed.value=t;u.wetness.value=w.wet;
  u.wind.value=race.player.wind||0;
  u.extreme.value=race.extreme?1:0;
  // A brief warm break in the receding front. The light, panorama and
  // road coating all use the same angle and colour through the transition.
  const clearing=race.weather==='dynamic'?smooth(t%112,64,88)*(1-smooth(t%112,94,112)):0;
  const {low,az,lift}=solar(race.weather,t,clearing);
  u.amber.value=low*(1.-w.cloud);
  sun.color.copy(noon).lerp(sunset,low).lerp(storm,w.cloud);
  const breakLight=.5+.5*Math.cos(.17*t-.73);
  sun.intensity=.79+(3.48+low*.66)*w.light-(.58-.24*breakLight)*w.rain;
  hemi.intensity=1.44+1.12*w.cloud-(.76-.32*breakLight)*w.rain+.24*woods*w.light;
  hemi.color.set(0xb5d6ff).lerp(storm,w.cloud);
  hemi.groundColor.set(0xb9a78e).lerp(wetGround,w.wet);
  scene.fog.color.copy(bright).lerp(mist,low*.82).lerp(grey,w.cloud);
  scene.fog.density=(race.course.event.mountain?.0036:.0050)+.0033*w.cloud+.0078*w.rain+.0015*woods;
  u.palette=race.course.event.mountain?alpine:race.course.event.italy?coast:race.course.event.finish===270800?spring:north;
  // Diffuse overcast light fills the shadow side of riders. Use the same
  // sky/ground split on direct renderers, without another screen pass.
  const diffuse=smooth(w.cloud,.45,1);
  sun.intensity*=1-.32*diffuse;
  hemi.intensity+=.19*diffuse;
  sun.color.lerp(sunlit,.14*(1-w.cloud)*(1-low));
  if(!race.extreme){
   hemi.color.lerp(coolSky,.27*(1-w.cloud));
   hemi.groundColor.lerp(warmGround,.29*low*(1-w.wet));
   scene.fog.color.lerp(u.palette.mist,.32*(1-w.cloud)).lerp(warmMist,.22*low*(1-w.cloud));
  }
  if(race.extreme){
   scene.fog.color.lerp(u.palette.mist,(.42+.2*woods)*(1-w.cloud)*(1-low));
   // Cooler skylight in umbra, warm bounce from the sunlit ground.
   const clear=1-w.cloud;
   hemi.color.lerp(coolSky,clear*(.35+.44*low));
   hemi.groundColor.lerp(warmGround,low*.47*clear*(1-w.wet*.65));
   sun.intensity*=1+(.22+.12*woods)*clear;
   hemi.intensity*=1-(.15+.09*woods)*clear;
   scene.fog.color.lerp(warmMist,low*clear*.45);
   scene.fog.density*=.91+.09*w.cloud;
  }
  dir.set(Math.cos(az),lift,Math.sin(az)).normalize();
  // Snap the shadow camera to light-space texels. In particular, rail and
  // spoke shadows should stay still while the chase camera moves forward.
  right.set(dir.z,0,-dir.x).normalize();up.crossVectors(dir,right);
  if(updateBroad)lockShadow(sun,shadowFocus,dir,right,up);
  if(world.nearSun)lockShadow(world.nearSun,focus,dir,right,up);
  for(const [m,c] of cards)m.color.copy(c).multiplyScalar(1.07-.15*w.cloud-.26*w.rain);
  sun.intensity*=1-.96*tunnel;
  // Adapt over the first metres in shade and ease out at the exit.
  // Route-space envelopes keep stills and replays deterministic.
  const adapt=race.course.event.italy?smooth(m,276008,276039)*(1-smooth(m,276131,276170)):0;
  hemi.intensity*=1-.41*tunnel+.14*adapt+.055*woods*(1-w.cloud);
  hemi.color.lerp(sunset,.69*tunnel);
  streaks(t,w.rain*(1-tunnel),focus.y);
 };
}
