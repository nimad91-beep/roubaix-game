import {blendStart,blendEnd} from './shadows.js';
// Orthographic light projection, composed with the camera transform on the CPU.
// Distances here and in the contact pass are metres in view space.
export const scatter=/* glsl */`
 #include <packing>
 uniform highp sampler2D solarDepth;
 uniform mat4 viewToLight;
 uniform vec2 tangent;
 uniform vec3 lightView, scattering;
 uniform bool extreme,deck;
 uniform float warmth;
 vec3 directionAt(vec2 uv){return vec3((uv*2.-1.)*tangent,-1.);}
 uniform highp sampler2D closeDepth;
 uniform sampler2D shaftsMap;
 uniform bool useShaftsMap;
 uniform mat4 nearLight;
 uniform float forest,cloudCover;
 uniform vec3 upView,mistTint,shadowTint,highlightTint;
 // Split the lighting by luminance in linear space. A neutral pivot keeps
 // the colours of jerseys and road markings identifiable in every region.
 vec3 regionalFilm(vec3 c){
  float y=dot(c,vec3(.2126,.7152,.0722));
  float toe=1.-smoothstep(.018,.19,y);
  float shoulder=smoothstep(.15,.72,y);
  vec3 tone=shadowTint*toe+highlightTint*shoulder;
  float contrast=1.+(.16+.06*forest)*(smoothstep(.015,.39,y)-.49);
  return c*contrast*(1.+tone)+toe*vec3(.001,.002,.003);
 }

 float boundaryFade(vec3 q,float start,float end){
  vec3 e=abs(q-.5);
  return smoothstep(start,end,max(e.x,max(e.y,e.z)));
 }
 vec3 raymarchShafts(vec2 uv,float depth){
  vec3 ray=directionAt(uv);
  float mu=max(0.,dot(normalize(ray),lightView));
  float reach=min(106.,depth);
  vec3 farStep=mat3(viewToLight)*ray*reach;
  vec3 nearStep=mat3(nearLight)*ray*reach;
  // Quadratic spacing keeps the densest samples in the first few metres.
  // Never scroll the dither. The view must be identical when time is frozen.
  float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  float mist=forest*(.58+.42*warmth);
  float density=.021+.023*mist;
  float lit=0.,transmit=1.;
  int steps=deck?16:24;
  float invSteps=1./float(steps);
  if(dot(scattering,scattering)>0.)for(int j=0;j<24;j++){
   if(j>=steps)break;
   float t=(float(j)+jitter)*invSteps;
   float end=(float(j)+1.)*invSteps;
   vec3 q=viewToLight[3].xyz+farStep*t*t;
   vec3 p=nearLight[3].xyz+nearStep*t*t;
   float distant=boundaryFade(p,${blendStart},${blendEnd});
   float vis=1.;
   if(distant>0.){
    float z=unpackRGBAToDepth(texture2D(solarDepth,q.xy));
    vis=mix(smoothstep(-.00011,.00012,z-q.z),.67,boundaryFade(q,.36,.49));
   }
   if(distant<1.){
    float z=unpackRGBAToDepth(texture2D(closeDepth,p.xy));
    vis=mix(smoothstep(-.00013,.00009,z-p.z),vis,distant);
   }
   float next=exp(-density*end*end*reach);
   lit+=vis*(transmit-next);
   transmit=next;
  }
  float forward=.019+.098*pow(mu,6.)+.22*pow(mu,46.);
  float backlight=pow(mu,8.)*(1.-cloudCover);
  return scattering*lit*forward*(1.+mist*1.72)*(1.21+.53*forest+.39*backlight);
 }
 vec3 atmosphereAt(vec3 colour,float depth){
  vec3 ray=directionAt(coord);
  float mu=max(0.,dot(normalize(ray),lightView));
  vec3 shafts=useShaftsMap?texture2D(shaftsMap,coord).rgb:raymarchShafts(coord,depth);
  // Distant ridges lose red first. Keep the immediate road neutral.
  float haze=smoothstep(29.,215.,depth)*(1.-smoothstep(planes.y*.78,planes.y,depth));
  vec3 airTint=mix(vec3(.33,.51,.73),vec3(.98,.56,.27),warmth*mu);
  // The low layer follows the world horizon even on steep descents.
  // Fade by distance, keeping the wheel directly ahead clear.
  float altitude=dot(normalize(ray),upView);
  float veil=exp(-abs(altitude)*8.)*smoothstep(8.,85.,depth);
  float backlight=pow(mu,8.)*(1.-cloudCover);
  vec3 horizon=mix(mistTint,vec3(1.,.61,.29),backlight*(.32+.57*warmth));
  float amount=veil*(.085+.095*forest+.10*backlight+.035*cloudCover);
  vec3 aerial=mix(mix(colour,airTint,.17*haze),horizon,amount);
  // Subtle depth-occluded solar halation and horizontal anamorphic streak.
  vec3 flare=vec3(0.);
  if(lightView.z<-.08&&cloudCover<.88){
   vec2 sunUV=.5-.5*(lightView.xy/(lightView.z*tangent));
   float onScreen=smoothstep(-.18,.08,sunUV.x)*(1.-smoothstep(.92,1.18,sunUV.x))*
    smoothstep(-.18,.08,sunUV.y)*(1.-smoothstep(.92,1.18,sunUV.y));
   if(onScreen>.001){
    float sunDepth=metres(clamp(sunUV,vec2(.005),vec2(.995)));
    float sunVis=smoothstep(planes.y*.72,planes.y*.94,sunDepth)*onScreen;
    float clearSky=(1.-cloudCover)*(1.-cloudCover)*smoothstep(-.08,-.28,lightView.z);
    vec2 aspect=vec2(tangent.x/tangent.y,1.);
    vec2 dSun=(coord-sunUV)*aspect;
    vec2 dGhost=(coord-(1.-sunUV))*aspect;
    float halo=exp(-dot(dSun,dSun)*14.)*.16;
    float streak=exp(-abs(dSun.y)*58.)*exp(-abs(dSun.x)*2.6)*.13;
    float ghost=exp(-dot(dGhost,dGhost)*42.)*.045;
    vec3 flareCol=mix(vec3(1.,.91,.76),vec3(1.,.62,.26),warmth);
    flare=sunVis*clearSky*(flareCol*(halo+streak)+vec3(.72,.86,1.)*ghost);
   }
  }
  // Retain the shadow-map occlusion in the original integration.
  return aerial+shafts+flare;
 }
 // Use perspective-correct normals from the less discontinuous side of
 // each axis. A depth step alone must not darken an inclined road.
 vec3 positionAt(vec2 uv){return directionAt(uv)*metres(uv);}
 vec3 derivativeAt(vec3 centre,vec2 h){
  vec3 a=centre-positionAt(coord-h),b=positionAt(coord+h)-centre;
  return abs(a.z)<abs(b.z)?a:b;
 }
 float contactDepth(vec3 p,vec3 n,vec2 uv,float depth,float radius){
  vec3 v=directionAt(uv)*depth-p;
  float dist=length(v);
  float bias=.004+.0015*abs(p.z);
  float horizon=max(0.,dot(n,v)-bias)/max(.001,dist);
  return horizon*(1.-smoothstep(.45*radius,radius,dist));
 }
 // Indirect light and contact shade. Depth is reciprocal on an inclined
 // plane. Compare opposing samples against a perspective-correct chord,
 // rejecting silhouettes and single depth-code jumps on flat surfaces.
 vec3 bounceAt(vec3 colour,float d){
  float farCut=deck?24.:32.;
  float nearCut=deck?13.:17.;
  if(d>farCut)return colour;
  vec3 p=directionAt(coord)*d;
  vec3 surfaceAxis=cross(derivativeAt(p,vec2(1./size.x,0.)),derivativeAt(p,vec2(0.,1./size.y)));
  vec3 surfaceN=surfaceAxis*inversesqrt(max(1.e-20,dot(surfaceAxis,surfaceAxis)));
  float edgeAO=0.;
  float blocked=0.;
  vec3 bleed=vec3(0.);
  int taps=deck?6:8;
  float gain=deck?8./6.:1.;
  for(int i=0;i<8;i++){
   if(i>=taps)break;
   float n=float(i)+.5;
   vec2 axis=vec2(cos(n*2.4),sin(n*2.4));
   vec2 offset=round(axis*min(size.y*.036,size.y*(.04+.026*n)/(d*tangent.y)))/size;
   vec2 a=coord+offset,b=coord-offset;
   float x=metres(a),y=metres(b);
   edgeAO+=contactDepth(p,surfaceN,a,x,.51)+contactDepth(p,surfaceN,b,y,.51);
   float chord=2.*x*y/max(.01,x+y);
   float radius=length(offset*tangent*2.)*d;
   float closer=d-min(x,y),farther=max(x,y)-d;
   float w=smoothstep(.009+.08*radius,.045+.36*radius,d-chord);
   // A quantized slope alone can raise the harmonic mean test.
   // Require two nearer taps, including along the edge of the frame.
   w*=smoothstep(.0,.012,d-max(x,y))*(1.-smoothstep(.42,.95,max(closer,farther)));
   blocked+=w;
   bleed+=w*min(vec3(.58),texture2D(rgb,x<y?a:b).rgb);
  }
  return colour+(1.-smoothstep(nearCut,farCut,d))*(bleed*.011*gain-colour*min(.42,(blocked*.037+edgeAO*.084)*gain));
 }
`;
