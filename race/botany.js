import * as T from 'three';
import {rng} from './art.js';
import {sunlight} from './sunlight.js';
const V=T.Vector3,tau=2*Math.PI;
function mesh(){
 const pos=[],uv=[],colors=[],index=[];
 function vertex(p,u,v,c){
  pos.push(...p.toArray());uv.push(u,v);colors.push(c.r,c.g,c.b);
 }
 function quad(i,n){index.push(i-n-1,i-n,i,i-n-1,i,i-1)}
 function finish(){
  const g=new T.BufferGeometry();
  for(const [name,data,size] of [['position',pos,3],['uv',uv,2],['color',colors,3]])
   g.setAttribute(name,new T.Float32BufferAttribute(data,size));
  g.setIndex(index);g.computeVertexNormals();return g;
 }
 return {vertex,quad,finish,triangle:(a,b,c)=>index.push(a,b,c),count:()=>pos.length/3};
}
const offset=(p,a,r,y)=>new V(p.x+r*Math.cos(a),p.y+y,p.z+r*Math.sin(a));
// Sweep a tapered, fluted limb along a bent centreline. Branch forks
// overlap their parent by a radius, keeping the crotch closed.
function limb(g,path,sides,tone){
 let distance=0;
 for(let j=0;j<path.length;j++){
  const [p,radius]=path[j];
  if(j)distance+=p.distanceTo(path[j-1][0]);
  const axis=path[Math.min(path.length-1,j+1)][0].clone().sub(path[Math.max(0,j-1)][0]).normalize();
  const a=axis.clone().cross(new V(0,0,1)).normalize(),b=axis.clone().cross(a);
  for(let i=0;i<=sides;i++){
   const u=i/sides,t=tau*u+.37*j;
   const r=radius*(1+.1*Math.sin(t*5)+.07*Math.cos(t*3));
   const point=p.clone().addScaledVector(a,r*Math.cos(t)).addScaledVector(b,r*Math.sin(t));
   g.vertex(point,u*.85,distance*3,tone.clone().multiplyScalar(.64+.3*Math.cos(t*3)+.2*Math.min(j,3)));
   if(j&&i)g.quad(g.count()-1,sides+1);
  }
 }
}
// Curve individual sprays in two dimensions. These are attached at
// branch tips and rotate around the trunk, never around the camera.
function spray(g,base,angle,w,h,cell,tint,bend){
 const n=3;
 for(let j=0;j<=2;j++)for(let i=0;i<=n;i++){
  const u=i/n,v=j/2,x=(u-.5)*w,z=bend*(v*v+.39-1.6*(u-.5)**2);
  const p=offset(offset(base,angle,x,h*v),angle+Math.PI/2,z,0);
  g.vertex(p,((cell%2)+.012+.976*u)/2,(1-(cell>>1)+.012+.976*v)/2,tint.clone().multiplyScalar(.37+v*.85));
  if(i&&j)g.quad(g.count()-1,n+1);
 }
}
// A palm frond is a bowed spine with two ranks of independently
// hanging pinnae. The outline therefore stays open at grazing angles.
function palm(wood,fronds,r){
 const tip=new V(.032,.764,0),bark=new T.Color(0x9c7658);
 const trunk=[];
 for(let i=0;i<30;i++){
  const t=i/29;
  trunk.push([new V(.032*t*t,.82*t-.056,.015*Math.sin(t*3.14)),.029+.013*(1-t)**4+.008*(i%2)+.026*t**7]);
 }
 limb(wood,trunk,10,bark);
 for(let i=0;i<26;i++){
  const a=i*2.399+r()*.24,age=i/26,length=.206+Math.sin(age*3.14)*.192;
  const col=new T.Color().setHSL(.195+.064*r()-.065*age,.46,.25+.16*r()-.09*age);
  const mid=t=>offset(tip,a,t*length,(.4-age*.43)*t-.31*t*t+.052*Math.sin(3*t));
  const spine=Array.from({length:6},(_,j)=>[mid(j/5),.004-.00062*j]);
  limb(fronds,spine,3,col);
  for(let j=1;j<=16;j++)for(const side of [-1,1]){
   const t=j/17,width=(.035+.05*Math.sin(t*3.14))*(1.14-.32*t);
   const v=offset(mid(t+.078),a+side*1.365,width,-width*(.23+age*.64+.38*r()));
   const n=fronds.count();
   for(const p of [mid(t-.039),mid(t+.039),v])fronds.vertex(p,0,0,col.clone().multiplyScalar(.69+.56*r()));
   fronds.triangle(n,n+1,n+2);
  }
 }
}
export function treeForm(seed,kind,rich=false){
 const wood=mesh(),leaves=mesh(),random=rng(seed),pine=kind===2,oak=kind===3;
 if(kind===1){
  palm(wood,leaves,random);
 }else{
 const shape=rich?rng(seed*311)():.5;
 const tone=new T.Color(pine?0xb89c8a:oak?0xa9a199:0xc2b7a3);
 const base=new V(0,-.09,0),fork=offset(base,seed,rich?.015+.115*shape:.04,(pine?.58:oak?.48:.35)+(shape-.5)*.24);
 const waist=offset(base,seed+1,.027,.16);
 const size=pine||oak?.025:.063;
 limb(wood,[[base,size*1.9],[new V(),size*1.34],[waist,size],[fork,size*.82]],12,tone);
 for(let i=0;i<6;i++)limb(wood,[[waist,size*.54],[offset(base,i,.123,.082),size*.52],[offset(base,i,.23,.05),.005]],5,tone);
 for(let i=0;i<9;i++){
  const u=i/9,a=i*2.399+random()*.52;
  const root=fork.clone().lerp(waist,.23*random());
  const spread=(.274-.21*u*u+.078*random())*(1+(shape-.5)*.63);
  const elbow=offset(root,a+.2,spread*.41,(.11+.17*u)*(pine?.72:1));
  const knuckle=offset(elbow,a-.38,spread*.31,.041+.068*u);
  const top=offset(knuckle,a+.48,spread*.28,.01+.048*u);
  limb(wood,[[root,size*.55],[elbow,size*.38],[knuckle,size*.25],[top,size*.16]],7,tone);
  for(let j=0;j<3;j++){
   const az=a+1.97*j+.84*random(),end=offset(top,az,.033+.038*random(),.035+.055*random());
   limb(wood,[[top,size*.18],[end,.003]],4,tone);
   const tint=new T.Color(pine?0xacc499:oak?0x99cc77:0xb8c693).multiplyScalar((.68+.46*random())*(.83+.39*u));
   const width=.266+.117*random(),height=(pine?.127:.213)+random()*.137;
   spray(leaves,end,az,width,height,pine?1:0,tint,.036);
   if(rich){
    const twig=offset(end,az-.75,.065+.058*random(),.032+random()*.048);
    limb(wood,[[end,.005],[twig,.0014]],3,tone);
    spray(leaves,twig,az+.7,width*.61,height*.71,pine?1:0,tint.clone().multiplyScalar(1.34),.043);
   }
   if(j===0){
    spray(leaves,end,az+1.58,width*.95,height*.95,pine?1:0,tint,-.037);
    spray(leaves,elbow,az-.76,width*.91,height*1.14,pine?1:0,tint,.052);
   }
  }
 }
 }
 const crown=leaves.finish(),trunk=wood.finish();
 crown.name='Leaf crown';trunk.name='Rooted tree';
 // Keep the entire swaying crown within the radius used by roadSpace.
 for(const g of [crown,trunk]){
  const p=g.attributes.position;
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),z=p.getZ(i),k=Math.min(1,.485/Math.hypot(x,z));
   p.setXYZ(i,x*k,p.getY(i),z*k);
  }
  g.computeVertexNormals();
 }
 return [trunk,crown];
}
function meadow(seed){
 const g=mesh(),r=rng(seed);
 for(let j=0;j<17;j++){
  const h=.102+.344*r()**2,a=r()*tau,cell=r()<.13?3:2;
  const base=new V(r()-.5,-.06,(r()-.5)*4);
  const tint=new T.Color(.34+r()*.24,.49+r()*.27,.26+r()*.23);
  for(const angle of [a,a+1.56])spray(g,base,angle,h*(1.3+r()),h,cell,tint,h*.13);
 }
 return g.finish();
}
function mound(){
 const g=mesh(),n=20;
 for(const [j,[radius,y]] of [[.004,0],[.5,-.035],[.82,-.143],[1,-.38],[1.08,-1.03]].entries()){
  for(let i=0;i<=n;i++){
   const a=tau*i/n,r=radius*.5*(1+.055*Math.sin(5*a)+.051*Math.cos(3*a));
   const p=new V(Math.cos(a)*r,y+.048*radius*Math.sin(a*3),Math.sin(a)*r);
   g.vertex(p,p.x*2,p.z*2,new T.Color().setScalar(1+y*.37));
   if(i&&j)g.quad(g.count()-1,n+1);
  }
 }
 return g.finish();
}
export function groundCover(m,images,air){
 m.customProgramCacheKey=()=>'root-zone';
 m.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{turfMap:{value:images.leafy_grass},gravelMap:{value:images.trail},patches:{value:images.lightMask},trailBump:{value:images.trailN},rainFilm:air.wetness});
  shader.fragmentShader='uniform sampler2D turfMap,gravelMap,patches,trailBump; uniform float rainFilm;\n'+shader.fragmentShader
   .replace('#include <map_fragment>',`
    vec3 loc=-vViewPosition*mat3(viewMatrix)+mod(cameraPosition,384.);
    vec3 surface=abs(normalize(cross(dFdx(loc),dFdy(loc))));
    vec2 bed=loc.xz+loc.y*vec2(.13,.25);
    float cover=.64*texture2D(patches,bed/24.).r+.36*texture2D(patches,bed/6.).r;
    float green=smoothstep(.35,.64,cover);
    vec3 gravel=texture2D(gravelMap,bed/2.).rgb;
    vec3 grass=texture2D(turfMap,bed/3.).rgb;
    vec3 earth=texture2D(map,bed/8.).rgb;
    vec3 base=mix(gravel*.77,grass*1.22,green)*(.74+earth*1.72);
    vec3 sideX=texture2D(gravelMap,loc.zy/2.).rgb;
    vec3 sideZ=texture2D(gravelMap,loc.xy/2.).rgb;
    vec3 side=mix(sideX,sideZ,smoothstep(.15,.83,surface.z));
    diffuseColor.rgb*=mix(side*.82,base,smoothstep(.3,.85,surface.y))*(1.-rainFilm*.28);
   `).replace('#include <normal_fragment_maps>',`
    #include <normal_fragment_maps>
    vec2 detail=texture2D(trailBump,bed/2.).xy-.5;
    normal=normalize(normal+mat3(viewMatrix)*vec3(detail.x,0.,detail.y)*.71);
   `);
 };
 sunlight(m,air,images);
 return m;
}
export function garden(images,air,mat){
 const rich=!!air.extreme.value;
 const palmLeaf=mat('pinnae',0xffffff,null,{vertexColors:true,roughness:.69});
 palmLeaf.userData.liguria=true;
 const bark=mat('gnarled',0xfbf7ed,images.wildwood,{normalMap:images.wildwoodN,normalScale:new T.Vector2(.75,.75),vertexColors:true});
 bark.userData.liguria=true;
 const leaves=mat('sprays',0xffffff,images.herbs,{alphaTest:.32,alphaToCoverage:true,vertexColors:true,roughness:.86});
 leaves.userData.liguria=true;
 leaves.customProgramCacheKey=()=>'windSprays';
 leaves.onBeforeCompile=shader=>{
  shader.uniforms.season=air.elapsed;
  shader.uniforms.leafSun=air.sunRay;
  shader.uniforms.leafCover=air.skyMix;
  shader.uniforms.leafLight=air.extreme;
  shader.fragmentShader='uniform vec3 leafSun;uniform float leafCover,leafLight;\n'+shader.fragmentShader;
  shader.vertexShader='uniform float season;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   float phase=mod(instanceMatrix[3].x,28.)+position.z*3.;
   transformed.x+=.006*sin(phase+season*1.56)*max(0.,position.y);
  `);
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 through=mat3(viewMatrix)*leafSun;
   float scatter=pow(max(0.,dot(-normalize(vViewPosition),through)),4.);
   float thin=.25+.75*(1.-abs(dot(normal,through)));
   outgoingLight+=diffuseColor.rgb*(vec3(.145)+vec3(1.58,1.32,.45)*leafLight*thin*(.19+scatter)*(1.-leafCover));
   #include <opaque_fragment>
  `);
 };
 if(rich){
  sunlight(leaves,air,images);sunlight(bark,air,images);sunlight(palmLeaf,air,images);
 }
 const forms=new Map(),tufts=[57,115,451].map(meadow);
 const slope=groundCover(mat('bankSoil',0xffffff,images.grassRock,{vertexColors:true,normalMap:images.grassRockN,normalScale:new T.Vector2(.45,.45)}),images,air);
 const hill=mound();
 function tree(obj,s,l,base,w,h,angle,kind,along=0){
  const key=rich?kind*8+Math.abs(Math.floor(s/8)+Math.round(l*13))%6:kind*3+Math.abs(Math.floor(s/8))%3;
  if(rich&&kind!==1){
   const variation=rng(Math.floor(s*391+l*772));
   h*=.86+variation()*.37;
   w*=.79+variation()*.21;
  }
  if(!forms.has(key))forms.set(key,treeForm(929+key*41,kind,rich));
  const [trunk,crown]=forms.get(key);
  obj(trunk,bark,s,l,base,w,h,w,angle,0,0,along);
  obj(crown,kind===1?palmLeaf:leaves,s,l,base,w,h,w,angle,0,0,along);
 }
 function grass(obj,s,l,y,w,h,angle,pitch){
  const patch=tufts[Math.abs(Math.floor(s/4))%3];
  patch.userData.sward=rich;
  obj(patch,leaves,s,l,y,w,h,1,angle,0,pitch);
 }
 return {tree,grass,berm:(obj,s,l,y,w,h,d,yaw,pitch)=>obj(hill,slope,s,l,y,w,h,d,yaw,0,pitch)};
}
