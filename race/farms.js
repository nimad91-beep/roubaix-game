import {sunlight} from './sunlight.js';
import * as T from 'three';

// Shared by the mesh and planting. The far side of the inside of a bend
// is compressed laterally to avoid the ground folding back through the road.
export const stations=[0,.42,1.05,1.48,2.1,2.74,3.8,5.4,7,9,12,16,21,28,37,48,62,81,104,132];
const saturate=x=>Math.max(0,Math.min(1,x));
export function profile(d,k,at,limit=Infinity){
 const bend=-k*(at(d+12).a-at(d-12).a);
 // At a hairpin, stop the field before it crosses onto another road.
 // Keep the verge intact and use this same mapping for all plant roots.
 const pivot=Math.min(9,Math.max(3.8,limit*.5));
 const natural=1-.86*saturate((bend-.09)*3.3);
 const far=Math.min(natural,Math.max(.001,(limit-pivot)/(132-pivot)));
 const level=Math.sin(d*.061+1.9*k)*.11+.074*Math.cos(d*.17);
 const depth=.35+.26*Math.sin(d*.027+k)**2;
 const bank=[-.05,.01+level*.24,.041+level*.55,-.11,-depth,-.13,-.055+level,-.14+level,-.16+level];
 const offset=x=>Math.min(x,pivot)+Math.max(0,x-pivot)*far;
 const ripple=x=>.58*Math.sin(d*.023+k+x*.104)+.41*Math.cos(d*.056-x*.12);
 function y(i){
  if(i<bank.length)return bank[i];
  // Do not squeeze a distant hillside into the last few metres of a bend.
  const x=offset(stations[i]);
  return -.19+level+saturate((x-8)/28)*(ripple(x)*1.7-.014*x+1.47*Math.sin(d*.012+k*3.4+x*.043)*saturate((x-18)/64));
 }
 // Interpolate the actual low-poly land surface, not the underlying waves.
 function height(distance){
  if(distance<=0)return y(0);
  const i=stations.findIndex(z=>offset(z)>=distance-1e-8);
  if(i<0)return null;
  if(!i)return y(0);
  const left=offset(stations[i-1]),right=offset(stations[i]);
  return y(i-1)+(y(i)-y(i-1))*(distance-left)/(right-left);
 }
 return {y,offset,ripple,height};
}

// Plot length, crop and orientation depend only on location. Never consume
// the scenery RNG or change the simulated road when a chunk is rebuilt.
const types={
 till:['farm_furrows',0xffffff,2.1,.69],
 seed:['farm_soil',0xffead8,2,.81],
 cereal:['leafy_grass',0x69be4b,2,.49],
 pasture:['sparse_grass',0xb7e788,2,.6],
 straw:['withered_grass',0xe8c285,2,.52],
 flower:['leafy_grass',0xffdf37,2,.48]
};
const rotation=['cereal','till','pasture','seed','cereal','straw','till','flower','cereal','seed'];
function hash(x){
 x=Math.imul(x^(x>>>16),0x7feb352d);
 x=Math.imul(x^(x>>>15),0x846ca68b);
 return ((x^(x>>>16))>>>0)/4294967296;
}
export function plot(d,k,course){
 const m=course.metres(d);
 // Vary the length of the parcels without losing continuity between chunks.
 let n=Math.floor((d+57*k+44*Math.sin(d*.0106+k)+27*Math.sin(d*.0061))/158);
 let type=rotation[Math.floor(hash(n*71+k*923)*rotation.length)];
 // Keep the mill visible and reserve the infield, forest and town margins.
 if(course.event.finish===259700){
  if(m>242760&&m<243120){type=k<0?'cereal':'till';n=Math.floor(course.at(242930)/158)}
  if(m>244470&&m<244630){type=k<0?'till':'pasture';n=Math.floor(course.at(244526)/158)}
  if(m>226500&&m<226840){type=k<0?'flower':'cereal';n=Math.floor(course.at(226610)/158)}
  if(m>212040&&m<212275){type=k<0?'till':'pasture';n=Math.floor(course.at(212148)/158)}
  if(m>164180&&m<166870||m<1600||m>255000)type='pasture';
 }
 const orchard=type==='pasture'&&hash(n*811+3*k)<.57;
 return {type,n,angle:(hash(n*17+k)-.5)*1.28+(k>0?.11:-.09),offset:hash(n*43+7*k)*12,
  size:.81+.55*hash(n*13+2*k),tone:hash(n*853+5*k),edge:31+hash(n*17+k)*23,orchard};
}

export function farms(images,air){
 const mats={};
 for(const [type,[name,tint,size,strength]] of Object.entries(types)){
  const material=new T.MeshStandardMaterial({map:images[name],color:tint,roughness:.96,
   normalMap:images[name+'N'],normalScale:new T.Vector2(strength,strength),side:T.DoubleSide});
  material.customProgramCacheKey=()=>type;
  material.onBeforeCompile=shader=>{
   shader.uniforms.damp=air?.wetness??{value:0};
   shader.uniforms.parcels={value:images.lightMask};
   shader.uniforms.wild={value:images.withered_grass};
   shader.uniforms.margin={value:images.sparse_grass};
   shader.uniforms.loam={value:images.farm_soil};
   const green=['pasture','cereal','flower'].includes(type);
   shader.vertexShader='attribute vec3 fieldPosition; attribute vec2 fieldTint; varying vec3 plotCoord; varying vec2 parcel;\n'+shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n plotCoord=fieldPosition; parcel=fieldTint;');
   shader.fragmentShader='uniform sampler2D margin,loam,wild,parcels; uniform float damp; varying vec3 plotCoord; varying vec2 parcel;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
    #include <map_fragment>
    vec2 p=plotCoord.xy;
    float edge=plotCoord.z;
    // Large, irregular patches act independently of the two-metre tiles.
    float seed=parcel.x;
    vec2 swept=mat2(.91,.42,-.42,.91)*vMapUv;
    vec3 second=texture2D(map,swept*.337+vec2(.34,.71)).rgb;
    vec3 straw=texture2D(wild,swept*.113).rgb;
    float dampPatch=texture2D(loam,p*.014+seed).r;
    float mottling=smoothstep(.04,.22,dampPatch);
    float fallow=smoothstep(.085,.35,straw.g)*(.3+.7*seed);
    vec3 soil=texture2D(loam,p*.45+vec2(.17,.61)).rgb;
    float patchiness=.51*sin(p.x*.22+cos(p.y*.21))*sin(p.y*.32)+.24*cos(.83*p.x+.13*p.y)+1.2*mottling-.58;
    vec3 grass=texture2D(margin,p*.37).rgb*vec3(1.34,2.34,.92);
    float moisture=texture2D(parcels,p*.009+seed).r;
    float seamWave=texture2D(parcels,p*.021+seed).r-.5;
    float headland=1.-smoothstep(.45,1.56,edge+.18*patchiness);
    float fieldEdge=1.-smoothstep(.44,1.65,edge+.18*patchiness-.45*sin(.12*p.x)+seamWave*1.9);
    float path=abs(abs(edge-.87)-.52);
    float rut=1.-smoothstep(.05,.18+fwidth(edge)*.41,path);
    float spacing=12.+seed*10.;
    float tramline=abs(abs(mod(p.y+spacing*.5+.16*sin(p.x*.11),spacing)-spacing*.5)-.85);
    float aa=max(.04,fwidth(p.y));
    float tracks=1.-smoothstep(.115,.17+aa,tramline);
    tracks*=1.-smoothstep(.28,1.1,aa);
    float drill=.5+.5*cos(p.y*24.4+.22*sin(.68*p.x));
    drill=(drill-.5)*(1.-smoothstep(.04,.21,aa));
    vec3 base=diffuseColor.rgb;
    ${type==='till'?'base=mix(base*1.35,soil*1.6,.37+.22*mottling);':'base=mix(base,second*diffuse,0.3);'}
    ${type==='cereal'?'base*=mix(vec3(.82,1.08,.88),vec3(1.47,1.31,.69),seed);':''}
    ${type==='pasture'?'base*=mix(vec3(1.27,1.83,1.62),vec3(2.05,2.12,1.59),seed);':''}
    ${type==='flower'?'base*=vec3(2.42,2.27,.55);':''}
    ${type==='seed'?'base*=1.82;':''}
    base*=mix(vec3(.91,.94,.85),vec3(1.13,1.06,1.08),seed);
    base=mix(base,straw*vec3(1.12,1.02,.71),fallow*${green?'.21':'.065'});
    base*=1.+.23*patchiness+${green?'.23':'.025'}*drill;
    // Irregular growth across a parcel, tire scars and different soil colours.
    base*=mix(${green?'vec3(1.38,1.21,.69),vec3(.53,.86,.78)':'vec3(1.29,1.12,.91),vec3(.62,.67,.73)'},smoothstep(.24,.79,moisture));
    float sweep=sin(p.x*.34+seed*79.+seamWave*2.);
    base*=1.+.095*sweep*(1.-smoothstep(.75,2.,fwidth(p.x)));
    base=mix(base,soil*1.58,headland*.57);
    base=mix(base,${green?'soil*.88+base*.24':'base*.38'},tracks*.74);
    base=mix(base,mix(grass,soil*1.15,rut*.85),fieldEdge);
    // A second use of the land beyond the hedge line. This breaks up
    // horizon-wide parallel furrows without changing the crop at the verge.
    float distant=smoothstep(-1.,1.,edge-parcel.y+.81*patchiness+seamWave*11.);
    base=mix(base,mix(grass,straw,seed)*.88,distant*.75);
    diffuseColor.rgb=base*(1.-damp*(.13+.14*mottling));
   `);
  };
  if(air)sunlight(material,air,images);
  mats[type]={material,size};
 }
 return function band(ribbons,parcel,points,mark){
  const {type,n,angle,offset}=parcel,{material}=mats[type],size=mats[type].size*parcel.size;
  if(!ribbons.has(material))ribbons.set(material,{p:[],uv:[],i:[],plot:[],tint:[]});
  const data=ribbons.get(material),stride=points[0].length;
  const co=Math.cos(angle),si=Math.sin(angle);
  for(const [row,line] of points.entries())for(const [j,{pos,d,x}] of line.entries()){
   if(!j)mark?.(data,d,stride);
   const h=data.p.length/3,along=d-158*n;
   const a=along*co-x*si,b=x*co+along*si+offset+.16*Math.sin(d*.076)+.036*Math.sin(d*.274);
   data.p.push(...pos.toArray());data.uv.push(a/size,b/size);
   data.plot.push(a,b,x-3.8);data.tint.push(parcel.tone,parcel.edge);
   if(row&&j)data.i.push(h-stride-1,h-stride,h-1,h-1,h-stride,h);
  }
 };
}
