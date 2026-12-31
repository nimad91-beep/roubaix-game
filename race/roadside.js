import * as T from 'three';
import {rng} from './art.js';

const V=T.Vector3;
const up=new V(0,1,0);
// Bake coloured primitive parts once for instancing along the course.
function batch(){
 const xyz=[],rgb=[],idx=[],normal=[],q=new T.Quaternion(),tmp=new V(),v=new V();
 function part(g,paint,a,b,x,z=x){
  const first=xyz.length/3,colour=new T.Color(paint);
  const mid=a.clone().lerp(b,.5),length=a.distanceTo(b);
  q.setFromUnitVectors(up,tmp.subVectors(b,a).normalize());
  for(let i=0;i<g.attributes.position.count;i++){
   v.fromBufferAttribute(g.attributes.position,i).multiply(tmp.set(x,length,z)).applyQuaternion(q).add(mid);
   xyz.push(v.x,v.y,v.z);
   v.fromBufferAttribute(g.attributes.normal,i).applyQuaternion(q);
   normal.push(v.x,v.y,v.z);rgb.push(colour.r,colour.g,colour.b);
  }
  for(const n of g.index.array)idx.push(first+n);
 }
 function finish(){
  const g=new T.BufferGeometry();
  for(const [name,arr] of [['position',xyz],['normal',normal],['color',rgb]])g.setAttribute(name,new T.Float32BufferAttribute(arr,3));
  g.setIndex(idx);return g;
 }
 return {part,finish};
}
const simplified=new T.SphereGeometry(.5,4,3);
const rod=new T.CylinderGeometry(.87,1,1,6,1,true),cube=new T.BoxGeometry(),round=new T.SphereGeometry(.5,7,5);
export function spectators(seed,far=false){
 const r=rng(seed),{part,finish}=batch();
 const choose=a=>a[Math.floor(r()*a.length)];
 const shirts=[0x272b31,0x214876,0x252326,0x364043,0x343038,0xa69b85,0xd4cdba,0xb03c2c,0x544d46,0x2d3f55,0xd8b122,0x151920];
 for(let i=0;i<7;i++){
  const scale=.86+.19*r(),x=(i-3)*.569+.08*r(),z=r()*.22,yaw=(r()-.5)*.81;
  function point(a,b,c){return new V(x+scale*(a*Math.cos(yaw)-c*Math.sin(yaw)),b*scale,z+scale*(c*Math.cos(yaw)+a*Math.sin(yaw)))}
  const coat=choose(shirts),jeans=choose([0x263346,0x2b2c2d,0x525666]),skin=choose([0xf1ba94,0x87523b,0xc28361,0xe2a684,0xd9a176]),hair=choose([0x271d19,0x4f3d2c,0x787777,0x33231f]),hat=r()<.53?choose(shirts):hair;
  function shape(geo,col,x,y,z,w,h,d){
   part(geo,col,point(x,y-h/2,z),point(x,y+h/2,z),w,d);
  }
  const leaning=r()*.17;
  if(far){
   shape(cube,jeans,0,.49,0,.332,1,.21);
   shape(cube,coat,0,1.161,.043,.436,.71,.285);
   shape(simplified,skin,0,1.608,.09,.241,.287,.244);
   shape(simplified,hat,0,1.722,.061,.274,.197,.26);
   if(r()<.3)part(rod,coat,point(.19,1.4,.05),point(.31,1.88,.16),.067);
   continue;
  }
  part(rod,coat,point(0,.82,0),point(0,1.49,leaning),.229,.156);
  shape(round,coat,0,1.43,leaning,.484,.248,.291);
  shape(round,skin,0,1.632,leaning+.07,.206,.295,.221);
  shape(round,hat,0,1.708,leaning+.029,.234,.205,.251);
  if(!far){
   if(r()<.42)shape(cube,0x28272a,0,1.64,leaning+.169,.163,.036,.023);
   else for(const sign of [-1,1])shape(cube,hair,.039*sign,1.641,leaning+.168,.028,.012,.018);
   shape(round,skin,0,1.608,leaning+.172,.041,.059,.046);
   shape(cube,0x733e34,0,1.565,leaning+.16,.059,.011,.014);
   if(r()<.32)shape(round,hair,0,1.55,leaning+.078,.198,.136,.182);
   if(r()<.27)shape(cube,choose(shirts),0,1.484,leaning+.068,.298,.092,.244);
   if(hat!==hair)shape(cube,hat,0,1.707,leaning+.15,.194,.019,.156);
   shape(cube,0x151a20,0,1.217,.14+leaning*.6,.013,.539,.018);
  }
  const phone=r()<.29;
  for(const k of [-1,1]){
   const dx=k*.118;
   if(!far){
    part(rod,jeans,point(dx*1.29,.048,0),point(dx,.924,0),.095);
    shape(cube,0x302d28,dx*1.26,.051,.056,.136,.102,.268);
   }
   const elbow=point(k*.255,1.15+r()*.12,.198+leaning);
   const target=phone?point(k*.068,1.625,.394+leaning):r()<.21?point(k*.34,1.85,.29):point(k*.197,1.11,.425);
   part(rod,coat,point(k*.189,1.451,leaning),elbow,.089);
   part(rod,coat,elbow,target,.067);
   if(!far){
    part(round,skin,target,target.clone().add(new V(0,.12,0)),.09,.088);
    if(k===1&&phone)shape(cube,0x191b1e,0,1.68,.414+leaning,.097,.171,.016);
   }
  }
 }
 return finish();
}
export function verge(seed,bloom=false){
 const r=rng(seed),xyz=[],rgb=[],idx=[];
 for(let i=0;i<(bloom?480:340);i++){
  const x=r()-.5,z=r()-.5,h=.18+r()**2*.78;
  const col=new T.Color().setHSL(.184+r()*.072,.32+r()*.3,.19+r()*.16);
  const u=x+r()*.08-.04,v=z+r()*.036-.018;
  let j=xyz.length/3;
  xyz.push(x-.006,0,z,x+.006,0,z+.003,u,h,v);
  for(let b of [.42,.59,1.7])rgb.push(col.r*b,col.g*b,col.b*b);
  idx.push(j,j+1,j+2);
  if(bloom){
   j+=3;
   xyz.push(u-.014,h,v,u+.014,h,v,u,h+.12,v+.012);
   for(let b=0;b<3;b++)rgb.push(1,.58+r()*.29,.015);
   idx.push(j,j+1,j+2);
  }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.setIndex(idx);g.computeVertexNormals();return g;
}
export function branchwork(){
 const {part,finish}=batch(),r=rng(98);
 for(let i=0;i<11;i++){
  const theta=i*2.39,y=.23+i*.049;
  const b=new V(.31*Math.sin(theta),y+.21,.31*Math.cos(theta));
  part(rod,0x544938,new V(0,y,0),b,.013);
  for(let k of [-1,1]){
   const end=new V(b.x*1.29+k*.095,b.y+.08+r()*.093,b.z*1.37);
   part(rod,0x493d32,b,end,.006);
  }
 }
 return finish();
}

// A small motorhome with a raised sleeping berth. Local X runs axle to axle
// through the wheels, local Z from rear lights to the windscreen.
export function camper(){
 const {part,finish}=batch();
 const shell=0xe8e5da,seal=0x262c32,glass=0x354858,chrome=0x979e9f;
 const panel=(col,x,y,z,w,h,d)=>part(cube,col,new V(x,y-h/2,z),new V(x,y+h/2,z),w,d);
 const disc=new T.CylinderGeometry(1,1,1,22);
 panel(seal,0,.42,0,2.1,.24,5.97);
 panel(shell,0,1.67,-.66,2.32,2.37,4.91);
 panel(shell,0,2.58,1.97,2.28,.6,1.91);
 panel(shell,0,1.38,1.98,2.16,1.79,1.29);
 panel(shell,0,.92,2.71,2.16,.85,.82);
 panel(glass,0,1.78,2.64,1.99,.86,.06);
 panel(seal,0,.59,3.14,2.2,.23,.09);
 panel(seal,0,.94,3.135,1.11,.34,.06);
 panel(seal,0,1.98,-3.13,1.39,.74,.05);
 panel(glass,0,1.98,-3.16,1.28,.63,.03);
 panel(chrome,0,2.14,-3.19,1.27,.039,.03);
 panel(0x485d76,0,1.04,-3.145,2.23,.12,.038);
 panel(seal,0,.53,-3.158,2.25,.12,.052);
 panel(0xf6f2de,0,.72,-3.18,.52,.155,.041);
 for(const x of [.78,1.05])panel(chrome,x,1.91,-3.22,.037,2.14,.043);
 for(let i=0;i<8;i++)panel(chrome,.91,.93+i*.289,-3.23,.31,.033,.031);
 panel(shell,0,2.94,-1.1,1.23,.22,1.08);
 panel(chrome,0,2.91,.73,.81,.11,.73);
 for(const side of [-1,1]){
  panel(0xfcf2ce,side*.8,1,3.14,.41,.23,.08);
  panel(0x9b2516,side*.98,.96,-3.13,.14,.56,.05);
  panel(glass,side*1.092,1.79,2.09,.044,.79,.96);
  panel(seal,side*1.23,1.64,2.49,.215,.38,.15);
  panel(0x485d76,side*1.167,.98,-.65,.03,.17,4.86);
  panel(0xa89877,side*1.167,1.12,-.65,.03,.049,4.86);
  for(const z of [-1.94,.39,2.12]){
   const w=z>2?.76:1.28,y=z>2?2.58:1.84,h=z>2?.31:.74;
   panel(seal,side*1.173,y,z,.044,h,w);
   panel(glass,side*1.199,y,z,.025,h-.076,w-.09);
   panel(chrome,side*1.218,y+h*.32,z,.018,.036,w-.09);
  }
  for(const z of [-1.92,2.29]){
   const x=side*1.12;
   for(const [col,r,offset] of [[0x16181c,.407,.115],[chrome,.248,.13],[seal,.113,.142]])
    part(disc,col,new V(x-side*.125,.409,z),new V(x+side*offset,.409,z),r);
  }
 }
 return finish();
}

// Keep a few long stems visible out to the hedges. Progressively add
// slender, curved blades and seed heads from exactly the same seeded tufts.
export function meadow(seed){
 const r=rng(seed);
 const layers=[94,46,22].map(end=>({end,p:[],rgb:[],root:[]}));
 function tri(layer,a,b,c,col,lo,hi,x,z){
  const {end,p,rgb,root}=layers[layer];
  p.push(...a,...b,...c);
  for(const t of [lo,lo,hi]){
   rgb.push(col.r*t,col.g*t,col.b*t);
   root.push(x,z,end);
  }
 }
 for(let j=0;j<94;j++){
  const x=r()-.5,z=r()-.5,h=.23+r()**2*.72;
  const col=new T.Color().setHSL(.182+.079*r(),.35+.32*r(),.21+r()*.13);
  for(let i=0;i<8;i++){
   const a=r()*6.283,bx=x+.038*Math.cos(a),bz=z+.01*Math.sin(a),y=h*(.52+.56*r());
   const w=.004+.008*r(),dx=(r()-.47)*.19,dz=(r()-.5)*.043;
   const tip=[bx+dx,y,bz+dz];
   if(i<3){
    tri(i?1:0,[bx-w*1.35,0,bz],[bx+w*1.35,0,bz],tip,col,.23,1.45,bx,bz);
   }else{
    const l=[bx-w,0,bz],q=[bx+w,0,bz],m=[bx+dx*.38-w*.6,y*.62,bz+dz*.4],n=[m[0]+w*1.2,m[1],m[2]];
    tri(2,l,q,m,col,.23,.82,bx,bz);
    tri(2,m,n,q,col,.82,.23,bx,bz);
    tri(2,m,n,tip,col,.82,1.45,bx,bz);
   }
  }
  if(r()<.14){
   const flower=new T.Color(r()<.62?0xffdb56:0xf5ebcf);
   for(let i=0;i<4;i++){
    const u=x+r()*.077,v=z+r()*.022;
    tri(1,[u-.012,h,v],[u+.012,h,v],[u,h+.084,v+.004],flower,.7,1,u,v);
   }
  }
 }
 return layers.map(({end,p,rgb,root})=>{
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  g.setAttribute('stem',new T.Float32BufferAttribute(root,3));
  g.userData.end=end;
  return g;
 });
}

export function grassMaterial(base,air){
 const m=base.clone();
 m.customProgramCacheKey=()=>'meadow';
 m.onBeforeCompile=shader=>{
  shader.uniforms.breezeTime=air.elapsed;
  shader.vertexShader='uniform float breezeTime; attribute vec3 stem;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   float dist=length(instanceMatrix[3].xyz-cameraPosition);
   float fade=smoothstep(.57*stem.z,stem.z,dist);
   vec3 transformed=mix(position,vec3(stem.x,0.,stem.y),fade);
   float phase=dot(instanceMatrix[3].xz,vec2(.34,.24))+stem.x*1.8;
   float gust=.58+.42*sin(phase*.31-breezeTime*1.24);
   transformed.x+=transformed.y*transformed.y*gust*(.079+.052*sin(phase-2.7*breezeTime));
  `);
 };
 return m;
}

// Visibility is per clump, never the bounding sphere of a whole roadside
// section. The last visible blade contracts all the way to its root before
// its instance is dropped. Keep the matrix buffer static between changes.
export function grassPatch(geometry,material,matrices){
 const mesh=new T.InstancedMesh(geometry,material,matrices.length);
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
 mesh.frustumCulled=false;
 const bounds=matrices.map(m=>new T.Sphere(new V().setFromMatrixPosition(m),2.85));
 const active=[],limit=geometry.userData.end**2;
 mesh.name='Verge grass';
 mesh.userData.grass=(eye,frustum,sparse=false,sight)=>{
  let count=0,dirty=false;
  for(let i=0;i<bounds.length;i++){
   const b=bounds[i];
   if(sparse&&i%2||b.center.distanceToSquared(eye)>=limit*(sparse?.5:1)||
      !frustum.intersectsSphere(b)||sight?.blocked(b.center,b.radius))continue;
   if(active[count]!==i){
    active[count]=i;mesh.setMatrixAt(count,matrices[i]);dirty=true;
   }
   count++;
  }
  mesh.count=count;mesh.visible=count>0;
  if(dirty)mesh.instanceMatrix.needsUpdate=true;
 };
 return mesh;
}

// A single batch per style. Local +X faces the street.
export function frontage(style){
 const {part,finish}=batch();
 const accent=[0x903735,0x28504c,0x344965][style],linen=0xffeed1;
 const panel=(c,x,y,z,w,h,d)=>part(cube,c,new V(x,y-h/2,z),new V(x,y+h/2,z),w,d);
 for(let i=-6;i<=6;i++){
  const z=i*.49,c=i%2?linen:accent;
  part(cube,c,new V(.13,3.54,z),new V(1.43,2.95,z),.075,.492);
  panel(c,1.43,2.86,z,.052,.21,.492);
 }
 for(const z of [-2.76,2.76]){
  part(rod,0x2a2a27,new V(.12,2.73,z),new V(1.36,2.94,z),.025);
  panel(0x754133,.27,.87,z,.39,.2,1.52);
  panel(0x34582c,.28,1.04,z,.36,.19,1.49);
  for(let i=-3;i<=3;i++)panel(i%3?0xcb3938:linen,.39,1.11+.063*Math.cos(i*2),z+i*.19,.22,.125,.17);
 }
 return finish();
}

// Galvanized feed silo with concrete footings, hoop bands and an access ladder.
export function silo(){
 const {part,finish}=batch(),tube=new T.CylinderGeometry(1,1,1,14);
 const vertical=(g,c,y,h,r)=>part(g,c,new V(0,y,0),new V(0,y+h,0),r);
 vertical(tube,0x777470,-.55,.93,2.42);
 vertical(tube,0xaab2af,.38,8.35,2.22);
 vertical(new T.ConeGeometry(2.31,1,14),0x6d767a,8.73,1.44,1);
 for(let i=0;i<8;i++)vertical(tube,0x677171,.63+i*1.12,.071,2.245);
 for(const x of [-.26,.26])part(rod,0x39464d,new V(x,.33,-2.31),new V(x,9.21,-2.31),.043);
 for(let j=0;j<21;j++)part(rod,0x555f60,new V(-.26,.6+j*.4,-2.31),new V(.26,.6+j*.4,-2.31),.028);
 return finish();
}
