import * as T from 'three';
const smooth=T.MathUtils.smoothstep;

// Longitudinal channels recessed into the shell, with a second set of
// exhaust openings separated by a structural bridge across the crown.
export function shell(){
 const p=[],uv=[],tri=[],colors=[];
 const across=92,rings=40;
 for(let j=0;j<=rings;j++){
  const t=j/rings,angle=(t-.5)*Math.PI*1.14;
  for(let i=0;i<=across;i++){
   const u=i/across,lat=(u-.5)*Math.PI;
   const side=Math.sin(lat),width=Math.cos(lat),arc=Math.cos(angle);
   const taper=smooth(t,.028,.14)*(1-smooth(t,.83,.975));
   const channel=Math.abs(Math.sin(lat*11));
   const vent=(1-smooth(channel,.37,.69))*taper*(1-smooth(Math.abs(side),.73,.86))*
      (1-smooth(t,.3,.44)+smooth(t,.54,.66));
   const depth=.018*vent;
   const f=Math.sin(angle);
   const x=.108*side*(1-.09*f*f);
   const y=(.103-depth)*width*arc-.016*width*Math.max(0,-f)-.017*side*side;
   const z=(.153-depth)*width*f-.013-.015*(1-t)*width;
   p.push(x,y,z);uv.push(u,t);
   const shade=(1-.985*smooth(vent,.18,.77))*(1-.86*smooth(Math.abs(side),.87,.91));
   colors.push(shade,shade,shade);
   const h=p.length/3-1;
   if(i&&j)tri.push(h-across-2,h,h-across-1,h-across-2,h-1,h);
  }
 }
 const g=new T.BufferGeometry();
 for(const [key,data,n] of [['position',p,3],['uv',uv,2],['color',colors,3]])g.setAttribute(key,new T.Float32BufferAttribute(data,n));
 g.setIndex(tri);g.computeVertexNormals();return g;
}

// The skin between the shorts and the calf spans two bones. Each instance
// supplies the relative thigh rotation around the knee in lower-leg space.
export function kneeFlex(mesh){
 const q=new T.InstancedBufferAttribute(new Float32Array(mesh.instanceMatrix.count*4),4);
 mesh.geometry.setAttribute('thigh',q);
 const deform=shader=>{
  shader.vertexShader=`
   attribute vec4 thigh;
   vec3 bendLeg(vec3 v){
    float w=1.-smoothstep(-.278,-.145,position.y);
    vec4 r=normalize(mix(vec4(0.,0.,0.,1.),thigh,w));
    return v+2.*cross(r.xyz,cross(r.xyz,v)+r.w*v);
   }
  `+shader.vertexShader.replace('#include <begin_vertex>',`
   vec3 joint=vec3(0.,-.21,0.);
   vec3 transformed=bendLeg(position-joint)+joint;
  `).replace('#include <beginnormal_vertex>',`
   #include <beginnormal_vertex>
   objectNormal=bendLeg(objectNormal);
  `);
 };
 mesh.customDepthMaterial=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});
 mesh.customDepthMaterial.onBeforeCompile=deform;mesh.customDepthMaterial.customProgramCacheKey=()=>'flex-depth';
 return {q,deform};
}

// Dirt is attached to the local surface so it follows the rider through a turn.
export function finish(material,air,weight,flex=null){
 material.customProgramCacheKey=()=> 'race-kit-'+weight+(flex?'-flex':'');
 material.onBeforeCompile=shader=>{
  if(flex)flex.deform(shader);
  shader.uniforms.roadFilm=air.wetness;shader.uniforms.soiling=air.kitDirt;
  shader.vertexShader='varying vec2 garmentUV; varying vec3 localCloth;\n'+shader.vertexShader.replace('#include <project_vertex>',`
   localCloth=position; garmentUV=uv;
   #include <project_vertex>
  `);
  shader.fragmentShader=`
   varying vec2 garmentUV;
   varying vec3 localCloth;
   uniform float roadFilm,soiling;
   float fleck(vec3 v){
    vec3 p=fract(floor(v)*vec3(.1031,.103,.0973));
    p+=dot(p,p.yzx+33.33);
    return fract((p.x+p.y)*p.z);
   }
   float dropMask(vec3 p){
    float size=fleck(p);
    vec3 q=fract(p)-.5;
    float rad=.043+.338*size*size;
    return (1.-smoothstep(rad*.66,rad,length(q)))*smoothstep(.42,.79,size);
   }
  `+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    ${weight===.89?`
     float mottling=fleck(localCloth*114.)-.5;
     diffuseColor.rgb*=1.+.081*mottling;
     diffuseColor.rgb*=vec3(1.,.945,.94);
    `:weight===.91?`
     float lateral=abs(localCloth.x);
     float occlusion=smoothstep(.113,.17,lateral)*smoothstep(-.04,.16,localCloth.y);
     float hem=exp(-pow(abs(localCloth.y+.014)*184.,2.));
     diffuseColor.rgb*=1.-.42*occlusion-.23*hem;
    `:weight===.94?`
     float weave=.95+.05*cos(garmentUV.x*290.);
     float seam=smoothstep(.004,.012,abs(garmentUV.y-.375));
     diffuseColor.rgb*=weave*(.72+.28*seam);
     vec2 logo=vec2(fract(garmentUV.x*2.+.5)-.5,garmentUV.y-.63);
     float chevron=abs(logo.x)+abs(logo.y+.35*logo.x)*4.;
     float ink=1.-smoothstep(.17,.18,chevron);
     ink*=smoothstep(.071,.083,chevron);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.85),ink*.93);
    `:weight===.28?`
     float band=abs(localCloth.x)-.048;
     float transfer=(1.-smoothstep(.001,.0027,abs(band)))*smoothstep(.07,.105,abs(localCloth.z));
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.85),transfer*.72);
    `:''}
    float saturation=soiling*${weight.toFixed(2)};
    vec3 pos=localCloth*vec3(1.,.79,1.);
    float grit=dropMask(pos*162.)+.87*dropMask(pos*79.)+.36*dropMask(pos*44.);
    float backWheel=1.-smoothstep(.036,.16,abs(pos.x+.014*sin(pos.y*72.)));
    float zone=${weight===.91?'(.25+.68*backWheel)*(1.-smoothstep(-.055,.23,pos.y))':'(.63+.34*backWheel)'};
    float spray=clamp(saturation*zone*(.11+.095*fleck(pos*47.)+1.6*grit),0.,.92);
    diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.19*roadFilm),vec3(.099,.068,.039),spray);
  `).replace('#include <opaque_fragment>',`
   vec3 N=inverseTransformDirection(normal,viewMatrix);
   float graze=clamp(1.-abs(dot(normal,normalize(vViewPosition))),0.,1.);
   float skyLight=smoothstep(-.38,.73,N.y);
   outgoingLight*=.73+.49*skyLight;
   outgoingLight+=vec3(.69,.81,1.)*graze*graze*(.013+.09*skyLight);
   #include <opaque_fragment>
  `).replace('#include <roughnessmap_fragment>',`
   #include <roughnessmap_fragment>
   roughnessFactor=max(.18,roughnessFactor*(1.-.29*roadFilm));
  `);
 };
 return material;
}

// A continuous curved shield with a nose cutout, swept temples and brow.
export function shield(){
 const p=[],indices=[],uv=[];
 for(let j=0;j<=6;j++){
  const t=j/6;
  for(let i=0;i<=36;i++){
   const s=i/18-1,x=s*(.084+.004*t);
   const y=.028*t+(1-t)*(-.031+.024*Math.exp(-s*s*51)+.018*s**4);
   p.push(x,y,.115-.063*s*s-.011*(1-t));
   uv.push(i/36,t);
   const n=p.length/3-1;
   if(i&&j)indices.push(n-38,n-37,n,n-38,n,n-1);
  }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 g.setIndex(indices);g.computeVertexNormals();return g;
}

// Reflections use the same panoramas as the sky. Avoid a full environment
// convolution for small glossy equipment, especially on handheld devices.
export function polish(m,images,air,kind){
 const prev=m.onBeforeCompile,key=m.customProgramCacheKey();
 m.customProgramCacheKey=()=>key+'-'+kind;
 m.onBeforeCompile=shader=>{
  prev.call(m,shader);
  Object.assign(shader.uniforms,{horizon:{value:images.day},cloudiness:air.skyMix});
  shader.fragmentShader='uniform sampler2D horizon; uniform float cloudiness;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 eyeDir=normalize(vViewPosition);
   vec3 ray=inverseTransformDirection(reflect(-eyeDir,normal),viewMatrix);
   vec2 lookup=vec2(atan(ray.z,ray.x)*.159155+.5,asin(clamp(ray.y,-1.,1.))*.31831+.5);
   vec3 sky=texture2D(horizon,lookup).rgb;
   sky=mix(sky,vec3(.39,.46,.54),cloudiness*.7)*smoothstep(-.17,.23,ray.y);
   float rim=pow(max(0.,1.-abs(dot(normal,eyeDir))),3.);
   ${kind==='lens'?`
    float horizonBand=smoothstep(-.48,.06,ray.y);
    outgoingLight=mix(vec3(.012,.008,.024),vec3(.024,.135,.234),horizonBand)+sky*vec3(.23,.66,1.1)+rim*vec3(.53,.079,.023);
   `:`
    outgoingLight+=sky*(.094+.67*rim)*smoothstep(.028,.12,max(max(diffuseColor.r,diffuseColor.g),diffuseColor.b));
   `}
   #include <opaque_fragment>
  `);
 };
}
