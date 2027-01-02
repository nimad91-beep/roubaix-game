import {complexion,faceShader} from './portraits.js';
import {optics} from './optics.js';
import * as T from 'three';
const smooth=T.MathUtils.smoothstep;

// Aero shell with paired asymmetric intake and exhaust ports. Width and
// depth contract independently near the rim, so the vents end in a lip.
export function shell(){
 const p=[],uv=[],tri=[],colors=[];
 const across=96,rings=56;
 for(let j=0;j<=rings;j++){
  const t=j/rings,angle=(t-.5)*Math.PI*1.155;
  const zeta=Math.sin(angle),arc=Math.cos(angle);
  for(let i=0;i<=across;i++){
   const u=i/across,lat=(u-.5)*Math.PI;
   const side=Math.sin(lat),width=Math.cos(lat),s=Math.abs(side);
   const slit=(center,w,y,h)=>{
    const d=Math.hypot((s-center)/w,(t-y)/h);
    return 1-smooth(d,.66,1.08);
   };
   const front=slit(.236+.12*(1-t),.113,.789,.181);
   const scoop=slit(.652-.23*(1-t),.097,.78,.154);
   const crown=slit(0,.075,.561,.112);
   const rear=slit(.204+.21*t,.15,.231,.184);
   const sides=slit(.618+.05*t,.111,.227,.157);
   const exhaust=slit(.884+.047*t,.061,.33,.213);
   const vent=Math.max(front,scoop,crown,rear,sides,exhaust);
   const lip=.003*Math.sin(vent*Math.PI);
   const depth=.019*vent-lip;
   const tail=Math.max(0,-zeta);
   const x=(.108-.007*vent)*side*(1-.076*zeta*zeta);
   const y=(.102-depth)*width*arc-.027*width*tail-.019*side*side+.004*Math.cos(8*lat)*arc;
   const z=(.142-depth)*width*zeta-.002-.018*(1-t)*width;
   p.push(x,y,z);uv.push(u,t);
   const shade=(1-.996*smooth(vent,.09,.69))*(1-.94*smooth(s,.933,.969))*
      (.24+.76*smooth(t,.032,.078))*(1-.79*smooth(t,.963,.995));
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
 const surface=material.userData.surface;
 const isSkin=surface==='face'||surface==='calf'||surface==='forearm'||weight===.89;
 const isCloth=weight===.91||weight===.94||weight===1.08||surface==='thigh';
 const kitLight=isSkin||isCloth;
 material.customProgramCacheKey=()=> 'race-kit-'+weight+(flex?'-flex':'')+(surface||'');
 material.onBeforeCompile=shader=>{
  if(flex)flex.deform(shader);
  if(surface==='face')faceShader(shader);
  shader.uniforms.roadFilm=air.wetness;shader.uniforms.soiling=air.kitDirt;
  if(kitLight){shader.uniforms.kitSun=air.sunRay;shader.uniforms.kitCloud=air.skyMix}
  shader.vertexShader='varying vec2 garmentUV; varying vec3 localCloth;\n'+shader.vertexShader.replace('#include <project_vertex>',`
   localCloth=position; garmentUV=uv;
   #include <project_vertex>
  `);
  shader.fragmentShader=`
   varying vec2 garmentUV;
   varying vec3 localCloth;
   uniform float roadFilm,soiling;
   ${kitLight?'uniform vec3 kitSun; uniform float kitCloud;':''}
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
    ${surface==='wheel'?`
     float r=length(localCloth.yz);
     float phase=atan(localCloth.z,localCloth.y)*.15915494;
     // Small reflective foil marks on the rim, clear of the bead.
     float band=smoothstep(.285,.289,r)*(1.-smoothstep(.306,.31,r));
     float glyph=fract(phase*3.+(r-.3)*2.5);
     float foil=(1.-smoothstep(.022,.024,glyph))+smoothstep(.031,.033,glyph)*(1.-smoothstep(.04,.042,glyph));
     float lettering=smoothstep(.044,.045,glyph)*(1.-smoothstep(.118,.119,glyph))*
      (1.-smoothstep(.005,.007,abs(r-.297)))*smoothstep(.12,.22,fract(glyph*93.));
     diffuseColor.rgb+=vec3(.31)*(foil+lettering)*band;
     float tire=smoothstep(.334,.35,r);
     diffuseColor.rgb+=tire*(.012+.033*fleck(localCloth*160.))*vec3(1.,.876,.69);
    `:surface==='paint'?`
     // Racing stripe and diagonal paint flashes on the down tube and fork.
     float down=abs(localCloth.y-localCloth.z*1.16-.355);
     float mask=(1.-smoothstep(.038,.054,down))*smoothstep(-.01,.021,localCloth.z);
     float along=localCloth.z+.19*localCloth.y;
     float stripe=smoothstep(.175,.18,along)*(1.-smoothstep(.338,.343,along));
     float clear=step(.251,along)*step(.82,fract(24.*along));
     float dark=1.-smoothstep(.21,.32,dot(diffuseColor.rgb,vec3(.3,.6,.1)));
     vec3 logo=mix(vec3(.026),vec3(.79),dark);
     diffuseColor.rgb=mix(diffuseColor.rgb,logo,.87*mask*stripe*(1.-clear));
     if(localCloth.z>.4&&localCloth.y<.56){
      float flash=step(.65,fract(localCloth.y*35.))*step(.452,localCloth.y)*step(localCloth.y,.512);
      diffuseColor.rgb=mix(diffuseColor.rgb,logo,flash*.73);
     }
    `:surface==='bottle'?`
     float label=smoothstep(-.063,-.061,localCloth.y)*(1.-smoothstep(-.014,-.011,localCloth.y));
     float flash=1.-smoothstep(.004,.006,abs(localCloth.y+.04+.31*localCloth.z));
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.031,.036,.059),label*(1.-flash));
     diffuseColor.rgb+=.24*flash;
    `:surface==='sock'?`
     float shin=localCloth.y;
     float rib=.87+.13*cos(garmentUV.x*263.);
     float welt=1.-smoothstep(.004,.006,abs(shin+.018));
     float pair=1.-smoothstep(.001,.002,abs(shin+.008));
     float icon=1.-smoothstep(.001,.002,abs(abs(shin-.029)-.007+.35*abs(localCloth.x)));
     diffuseColor.rgb*=rib*(1.-.91*max(welt,max(pair,icon)));
     diffuseColor.rgb*=1.-.44*smoothstep(.146,.213,shin);
    `:surface==='leather'?`
     float z=localCloth.z;
     float toe=smoothstep(.055,.078,z);
     vec2 grid=fract(localCloth.xz*154.+.5)-.5;
     float holes=(1.-smoothstep(.12,.22,length(grid)))*toe;
     float trim=1.-smoothstep(.001,.0024,abs(localCloth.y+.011-.24*max(0.,z-.063)));
     float heel=1.-smoothstep(.0008,.002,abs(z+.067-.65*localCloth.y));
     diffuseColor.rgb*=1.-.68*holes-.34*max(trim,heel);
     diffuseColor.rgb*=.79+.2*smoothstep(-.012,.025,localCloth.y)+.07*fleck(localCloth*478.);
    `:surface==='thigh'?`
     // Curved flatlock seams enclose an outer compression panel.
     float h=localCloth.y;
     float side=abs(localCloth.x);
     float cut=abs(localCloth.z+.005-.04*h)-.045-.01*sin(h*22.);
     float seam=1.-smoothstep(.0008,.0026,abs(cut));
     float stitch=(1.-smoothstep(.19,.62,fwidth(h)*232.))*step(.49,fract(h*232.))*(1.-smoothstep(.0004,.0016,abs(cut-.0035)));
     float panel=(1.-smoothstep(-.002,.002,cut))*smoothstep(.032,.051,side);
     float elastic=smoothstep(.047,.064,h);
     float strip=1.-smoothstep(.001,.0035+fwidth(h),abs(h-.058));
     diffuseColor.rgb*=(.73+.54*panel)*(1.-.39*elastic);
     diffuseColor.rgb+=vec3(.11,.12,.145)*strip;
     diffuseColor.rgb+=vec3(.033,.035,.041)*(seam+.5*stitch);
     float flag=abs(h+.028+.36*abs(localCloth.z));
     float crest=(1.-smoothstep(.003,.004,abs(flag-.007)))*(1.-smoothstep(.022,.025,abs(localCloth.z)));
     diffuseColor.rgb+=.66*crest;
    `:surface==='calf'||surface==='forearm'?`
     float t=garmentUV.y;
     float warm=${surface==='calf'?'1.-smoothstep(.04,.15,abs(t-.236))':'1.-smoothstep(.07,.22,abs(t-.18))'};
     float edge=${surface==='calf'?'smoothstep(.155,.218,t)*(1.-smoothstep(.514,.57,t))':'smoothstep(.048,.146,t)*(1.-smoothstep(.72,.814,t))'};
     float grain=fleck(localCloth*327.);
     diffuseColor.rgb*=mix(vec3(1.,.945,.94),vec3(.99,.78,.73),warm);
     diffuseColor.rgb*=(.71+.29*edge)*(.936+.128*grain);
    `:surface==='face'?`
     ${complexion}
    `:surface==='alloy'||surface==='strap'||surface==='lens'?'':weight===.89?`
     float mottling=fleck(localCloth*114.)-.5;
     diffuseColor.rgb*=1.+.081*mottling;
     diffuseColor.rgb*=vec3(1.,.945,.94);
    `:weight===.91?`
     float lateral=abs(localCloth.x);
     float occlusion=smoothstep(.113,.17,lateral)*smoothstep(-.04,.16,localCloth.y);
     float hem=exp(-pow(abs(localCloth.y+.014)*184.,2.));
     diffuseColor.rgb*=1.-.42*occlusion-.23*hem;
    `:weight===.94?`
     float ribs=garmentUV.x*46.;
     float weave=.96+.075*cos(ribs*6.2831853)*(1.-smoothstep(.15,.55,fwidth(ribs)));
     float seam=smoothstep(.004,.012,abs(garmentUV.y-.375));
     diffuseColor.rgb*=weave*(.72+.28*seam);
     vec2 logo=vec2(fract(garmentUV.x*2.+.5)-.5,garmentUV.y-.63);
     float chevron=abs(logo.x)+abs(logo.y+.35*logo.x)*4.;
     float ink=1.-smoothstep(.17,.18,chevron);
     ink*=smoothstep(.071,.083,chevron);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.85),ink*.93);
    `:weight===.28?`
     // Painted side panels, twin foil chevrons and trim at the rim.
     float x=abs(localCloth.x);
     float z=localCloth.z;
     float lateral=smoothstep(.071,.088,x);
     float line=localCloth.y+.23*z;
     float band=smoothstep(.002,.004,line)*(1.-smoothstep(.026,.028,line))*lateral;
     float decal=1.-smoothstep(.001,.003,abs(line-.015));
     float arrow=z+abs(line-.015)*.85;
     float chevrons=(1.-smoothstep(.002,.004,abs(abs(arrow-.012)-.007)))*band;
     float paint=smoothstep(.015,.085,max(max(diffuseColor.r,diffuseColor.g),diffuseColor.b));
     float trim=1.-smoothstep(.001,.0025,abs(x-.012-.087*abs(z)));
     float ridge=1.-smoothstep(.001,.0035,abs(x-.017-.095*abs(z)));
     float stripe=(1.-smoothstep(.012,.017,x))*smoothstep(.045,.07,localCloth.y);
     float lum=dot(diffuseColor.rgb,vec3(.213,.715,.072));
     diffuseColor.rgb*=1.-paint*smoothstep(.42,.85,lum)*(.915*stripe+.62*ridge);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.016,.022,.03),band*.88);
     diffuseColor.rgb+=paint*vec3(.84,.84,.83)*(.75*chevrons+.46*trim+.36*decal*lateral*step(z,-.016));
    `:''}
    float saturation=soiling*${weight.toFixed(2)};
    vec3 pos=localCloth*vec3(1.,.79,1.);
    float grit=dropMask(pos*162.)+.87*dropMask(pos*79.)+.36*dropMask(pos*44.);
    float backWheel=1.-smoothstep(.036,.16,abs(pos.x+.014*sin(pos.y*72.)));
    float zone=${weight===.91?'(.25+.68*backWheel)*(1.-smoothstep(-.055,.23,pos.y))':'(.63+.34*backWheel)'};
    // A broad stripe of wheel spray remains when the droplets dry.
    // Keep fine speckle local to the moving garment, including at a pause.
    float cake=smoothstep(.34,.98,soiling)*zone*zone;
    float spray=clamp(saturation*zone*(.11+.095*fleck(pos*47.)+1.6*grit)+cake*(.21+.32*fleck(pos*22.)),0.,.92);
    diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.19*roadFilm),vec3(.099,.068,.039),spray);
  `).replace('#include <opaque_fragment>',`
   vec3 V=normalize(vViewPosition);
   vec3 N=inverseTransformDirection(normal,viewMatrix);
   float graze=clamp(1.-abs(dot(normal,V)),0.,1.);
   float skyLight=smoothstep(-.38,.73,N.y);
   outgoingLight*=.73+.49*skyLight;
   outgoingLight+=vec3(.69,.81,1.)*graze*graze*(.013+.09*skyLight);
   ${isSkin?`
   // Warm wrap-diffuse subsurface scattering across the shadow terminator
   // and backlit translucency along ears, cheeks, forearms, and calves.
   float sssNdl=dot(N,kitSun);
   float sssWrap=smoothstep(-.35,.55,sssNdl)*(1.-smoothstep(.05,.65,sssNdl));
   vec3 Vw=inverseTransformDirection(V,viewMatrix);
   float sssBack=pow(clamp(dot(-Vw,kitSun),0.,1.),3.)*graze;
   outgoingLight+=diffuseColor.rgb*vec3(1.,.38,.22)*(.22*sssWrap+.18*sssBack)*(1.-.72*kitCloud);
   `:isCloth?`
   // Subtle micro-fibre velvet/Lycra sheen at grazing angles on jerseys & bibs.
   float sheenPow=pow(graze,2.6);
   float sheenSun=.45+.55*smoothstep(-.25,.75,dot(N,kitSun))*(1.-.55*kitCloud);
   vec3 sheenTint=mix(diffuseColor.rgb,vec3(1.,.96,.90),.42);
   outgoingLight+=sheenTint*sheenPow*(.11+.12*skyLight)*sheenSun;
   `:''}
   if(roadFilm>.05){
    float wetSpec=pow(graze,3.2)*(.18+.36*skyLight)*roadFilm;
    outgoingLight+=vec3(.78,.88,1.)*wetSpec*${isSkin?'1.15':isCloth?'.55':'1.35'};
   }
   #include <opaque_fragment>
  `).replace('#include <roughnessmap_fragment>',`
   #include <roughnessmap_fragment>
   roughnessFactor=max(.14,roughnessFactor*(1.-.38*roadFilm));
   ${surface==='face'?`roughnessFactor*=1.-.23*riderFace.w-.08*roadFilm;`:''}
   ${surface==='thigh'||weight===1.08?`
    // Lycra catches a narrower highlight along the loaded fabric.
    roughnessFactor*=.82+.09*smoothstep(.02,.09,abs(localCloth.z));
   `:weight===.91||weight===.94?`
    float meshPanel=smoothstep(.11,.165,abs(localCloth.x));
    roughnessFactor=mix(roughnessFactor,.88,meshPanel*.38);
   `:''}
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
   const s=i/18-1,x=s*(.079+.006*t);
   const y=(.021-.012*s*s)*t+(1-t)*(-.027+.026*Math.exp(-s*s*41)+.016*s**4);
   p.push(x,y,.116-.067*s*s-.008*(1-t));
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
  Object.assign(shader.uniforms,{horizon:{value:images.day},cloudiness:air.skyMix,visorSun:air.sunRay||{value:new T.Vector3()}});
  shader.fragmentShader=optics+'uniform sampler2D horizon; uniform float cloudiness; uniform vec3 visorSun;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 eyeDir=normalize(vViewPosition);
   vec3 ray=inverseTransformDirection(reflect(-eyeDir,normal),viewMatrix);
   vec3 sky=skyProbe(horizon,ray,visorSun,cloudiness,${kind==='lens'?'.085':'.19'});
   float filmFresnel=reflectance(dot(normal,eyeDir),.045);
   float rim=pow(max(0.,1.-abs(dot(normal,eyeDir))),3.);
   ${kind==='lens'?`
    float horizonBand=smoothstep(-.48,.06,ray.y);
    vec3 dye=mix(vec3(.12,.009,.022),vec3(.048,.021,.129),smoothstep(.04,.31,rim));
    vec3 mirrored=vec3(.033,.27,.39)*horizonBand+sky*vec3(.43,.88,1.25);
    float amber=smoothstep(.14,.79,diffuseColor.r-diffuseColor.b);
    mirrored=mix(mirrored,vec3(.58,.095,.019)*horizonBand+sky*vec3(1.11,.58,.047),amber);
    float edge=smoothstep(.012,.046,abs(ray.y+.13));
    outgoingLight=dye*(.5+.72*edge)+mirrored+rim*vec3(.33,.077,.022);
    // Dichroic edge and a tight reflection of the directional light.
    float flash=pow(max(0.,dot(ray,visorSun)),480.)*(1.-cloudiness);
    outgoingLight+=rim*vec3(.11,.29,.71)+flash*vec3(3.2,2.7,1.9);
    outgoingLight=mix(outgoingLight,sky,.62*filmFresnel);
    outgoingLight*=.45+.55*smoothstep(.04,.2,garmentUV.y);
    // Keep eyes visible straight on and preserve the mirrored edge.
    diffuseColor.a=clamp(.34+.4*rim+.23*horizonBand+.46*flash,.34,.98);
   `:`
    float polishMask=smoothstep(.011,.09,max(max(diffuseColor.r,diffuseColor.g),diffuseColor.b));
    outgoingLight=mix(outgoingLight,sky,(.058+.79*filmFresnel)*(.42+.58*polishMask));
   `}
   #include <opaque_fragment>
  `);
 };
}
