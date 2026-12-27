import * as T from 'three';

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
const hash=x=>Math.abs(Math.imul(x^0x567827f1,0x33d1aa3d)>>>0)/4294967296;
export function plot(d,k,course){
 const m=course.metres(d);
 // Vary the length of the parcels without losing continuity between chunks.
 let n=Math.floor((d+57*k+44*Math.sin(d*.0106+k)+27*Math.sin(d*.0061))/158);
 let type=rotation[((n+(k<0?3:0))%10+10)%10];
 // Keep the mill visible and reserve the infield, forest and town margins.
 if(course.event.finish===259700){
  if(m>242760&&m<243120){type=k<0?'cereal':'till';n=Math.floor(course.at(242930)/158)}
  if(m>244470&&m<244630){type=k<0?'till':'pasture';n=Math.floor(course.at(244526)/158)}
  if(m>226500&&m<226840){type=k<0?'flower':'cereal';n=Math.floor(course.at(226610)/158)}
  if(m>212040&&m<212275){type=k<0?'till':'pasture';n=Math.floor(course.at(212148)/158)}
  if(m>164180&&m<166870||m<1600||m>255000)type='pasture';
 }
 return {type,n,angle:(hash(n*17+k)-.5)*.8+(k>0?.11:-.09),offset:hash(n*43+7*k)*12};
}

export function farms(images){
 const mats={};
 for(const [type,[name,tint,size,strength]] of Object.entries(types)){
  const material=new T.MeshStandardMaterial({map:images[name],color:tint,roughness:.96,
   normalMap:images[name+'N'],normalScale:new T.Vector2(strength,strength),side:T.DoubleSide});
  material.customProgramCacheKey=()=>type;
  material.onBeforeCompile=shader=>{
   shader.uniforms.margin={value:images.sparse_grass};
   shader.uniforms.loam={value:images.farm_soil};
   const green=['pasture','cereal','flower'].includes(type);
   shader.vertexShader='attribute vec3 fieldPosition; varying vec3 plotCoord;\n'+shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n plotCoord=fieldPosition;');
   shader.fragmentShader='uniform sampler2D margin; uniform sampler2D loam; varying vec3 plotCoord;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
    #include <map_fragment>
    vec2 p=plotCoord.xy;
    float edge=plotCoord.z;
    // Large, irregular patches act independently of the two-metre tiles.
    vec3 second=texture2D(map,vMapUv*0.311+vec2(.34,.71)).rgb;
    vec3 soil=texture2D(loam,p*.45+vec2(.17,.61)).rgb;
    float patchiness=sin(p.x*.22+cos(p.y*.21))*sin(p.y*.32)+.49*cos(.83*p.x+.13*p.y);
    vec3 grass=texture2D(margin,p*.37).rgb*vec3(1.34,2.34,.92);
    float headland=1.-smoothstep(.45,1.56,edge+.18*patchiness);
    float fieldEdge=1.-smoothstep(.44,1.65,edge+.18*patchiness-.45*sin(.12*p.x));
    float path=abs(abs(edge-.87)-.52);
    float rut=1.-smoothstep(.05,.18+fwidth(edge)*.41,path);
    float tramline=abs(abs(mod(p.y+8.+.16*sin(p.x*.11),16.)-8.)-.85);
    float aa=max(.04,fwidth(p.y));
    float tracks=1.-smoothstep(.115,.17+aa,tramline);
    tracks*=1.-smoothstep(.28,1.1,aa);
    float drill=.5+.5*cos(p.y*24.4+.22*sin(.68*p.x));
    drill=(drill-.5)*(1.-smoothstep(.04,.21,aa));
    vec3 base=diffuseColor.rgb;
    ${type==='till'?'base=mix(base*1.35,soil*1.6,.38);':'base=mix(base,second*diffuse,0.3);'}
    ${type==='cereal'?'base*=vec3(.84,1.14,.88);':''}
    ${type==='pasture'?'base*=1.94;':''}
    ${type==='flower'?'base*=vec3(2.42,2.27,.55);':''}
    ${type==='seed'?'base*=1.82;':''}
    base*=1.+.14*patchiness+${green?'.23':'.025'}*drill;
    base=mix(base,soil*1.58,headland*.57);
    base=mix(base,${green?'soil*.88+base*.24':'base*.38'},tracks*.74);
    base=mix(base,mix(grass,soil*1.15,rut*.85),fieldEdge);
    diffuseColor.rgb=base;
   `);
  };
  mats[type]={material,size};
 }
 return function band(ribbons,parcel,points,mark){
  const {type,n,angle,offset}=parcel,{material,size}=mats[type];
  if(!ribbons.has(material))ribbons.set(material,{p:[],uv:[],i:[],plot:[]});
  const data=ribbons.get(material),stride=points[0].length;
  const co=Math.cos(angle),si=Math.sin(angle);
  for(const [row,line] of points.entries())for(const [j,{pos,d,x}] of line.entries()){
   if(!j)mark?.(data,d,stride);
   const h=data.p.length/3,along=d-158*n;
   const a=along*co-x*si,b=x*co+along*si+offset+.16*Math.sin(d*.076)+.036*Math.sin(d*.274);
   data.p.push(...pos.toArray());data.uv.push(a/size,b/size);
   data.plot.push(a,b,x-3.8);
   if(row&&j)data.i.push(h-stride-1,h-stride,h-1,h-1,h-stride,h);
  }
 };
}
