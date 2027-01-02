import {upload} from './uploads.js';
import {listen,stroke} from './ringside.js';
import {tifosi,raceWaves,passingWave} from './tifosi.js';
import * as T from 'three';
import {crowdFade,crowdReach} from './spring.js';

const V=T.Vector3,UP=new V(0,1,0),{sin,cos,PI}=Math;
const {clamp,smoothstep}=T.MathUtils;
const jackets=[0x213241,0x353639,0x272932,0x7d2827,0x38545c,0x232e41,0x34363c,0x265792,0x44483c,0x403039,0xb82e23,0xe5b523,0x69716c,0xd1cdc2,0x1d685b,0x85314a,0xe8522b,0x5276aa,0xac7339,0x89995b];
const pants=[0x263244,0x323640,0x364459,0x1d212b,0x605445,0x48515a];
const hairTones=[0x594f4b,0x49352c,0x463634,0x221b18,0x765540,0x736b65,0x65554b,0x44332b,0x76706a,0x3e302a,0x362a23,0x78553b,0x615448,0xb7afaa,0x392c27,0x3d2c20,0x553229,0x7d6146,0x7a6556,0x27231f];
// Median cheek colours sampled from the 64 tiles for ears and hands.
const skin=[
 0xdda3a3,0xd29191,0xc7877b,0xba6f63,0xcc8b88,0xd9a49c,0xd49896,0xd9a0a1,
 0xb4796d,0xd28d84,0xc17a73,0xd2918d,0xc4827d,0xc07d69,0xc97c7e,0xd9a1a2,
 0xd19190,0xc88f84,0xd8978d,0xb86f6c,0xd79d98,0xcc897f,0xc68480,0xb77770,
 0xd79796,0xcc938d,0xd59088,0xc78381,0xd39691,0xa5635b,0x995b4d,0xc98e8a,
 0xdda0a2,0xd49795,0xd68f91,0xd99e9a,0xd89b9a,0xda9894,0xc18675,0xdc9f9b,
 0xdda09e,0xcd8784,0xd8989b,0xdca0a0,0xba796f,0xda9693,0xd79994,0xca8e8d,
 0xd9a499,0xe1a29f,0xbf7d74,0xe6b8b5,0xe1acaf,0xdb9b96,0xd4948c,0xdda29d,
 0xb26c65,0xda9c9a,0xdeaaa8,0xdaa19e,0xd59893,0xd99e9f,0xcc8a8a,0xdf9f9b
];
// The eight rows have different heights. Keep the sampling footprint
// away from adjacent heads and align each portrait at eyes and mouth.
const rows=[0,173,345,517,688,853,1005,1132,1254];
const portraits=Array.from({length:64},(_,i)=>{
 const row=i>>3;
 return [(i%8)*156.75,rows[row],156.75,rows[row+1]-rows[row]];
});

export function fanRow(at,s,l,k,y,row=0,italy=false){
 // The seed belongs to this four-metre bay, independent of how many other
 // chunks are visible and in which direction the camera is facing.
 let seed=(Math.imul(Math.round(s*8),0x6c8e9cf5)^Math.imul(Math.round(l*40),0x29b3c65d))>>>0;
 const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const pick=a=>a[Math.floor(r()*a.length)];
 const out=[];
 for(let i=0;i<5;i++){
  if(r()<(row===2?.32:row===1?.18:.125))continue;
  const d=s+(i-2)*.774+(r()-.5)*.215;
  const railGap=.29+r()*.167;
  const {pos,a}=at(d,l+k*railGap,y);
  const style=row?pick(['clap','cheer','cheer','phone','wave','pump','flag','watch','photo']):pick(['clap','flag','clap','wave','pump','photo','phone','lean','lean','pockets','watch']);
  const brim=r()<.66,coat=pick(jackets),id=Math.floor(r()*portraits.length);
  const portrait=portraits[id],hair=hairTones[id%hairTones.length];
  const yaw=a+k*PI/2+(r()-.5)*(row?.61:.18),jeans=pick(pants);
  r(); // Preserve the v34 hand colour draw so hats and gestures stay in sync.
  out.push({
   d,k,pos,row,italy,railGap,yaw,
   style,portrait,hair,brim,coat,jeans,hand:skin[id],
   hat:r()<.46?pick(jackets):0,scarf:r()<.38?pick([0x272932,0x115493,0xe0a225,0xc23320,0xdedbcf]):0,
   size:.886+r()*.199+.021*row,breadth:.846+.283*r(),phase:r()*6.28,rate:.73+.6*r(),
   lean:.073+r()*.13,delay:1.6-r()*4.6,side:r()<.5?1:-1
  });
 }
 if(row===0&&out.length&&Math.abs(Math.floor(s/4)+k*4)%11===1)out[0].style='bell';
 if(row===1&&out.length){
  const bay=(Math.round(s/4)+(k>0?5:0))%12;
  if(bay===0||bay===7)out[0].style='banner';
  if(bay===3)out[0].style='flare';
 }
 return out;
}

// Event time drives the entire pose, including which wheel a fan follows.
// An orbit or a paused photo therefore evaluates exactly the same joints.
export function fanPose(f,s,time,pulse=0){
 const delta=f.d-s+f.delay;
 const surge=Math.max(pulse*(f.style==='cheer'?1:.45),f.style==='cheer'?1-smoothstep(Math.abs(delta-2),2,12):0);
 const reaction=Math.max(pulse,1-smoothstep(Math.abs(delta),3,18));
 const follow=f.k*Math.atan2(delta,3.8);
 const beat=time*f.rate*6.28+f.phase;
 const clap=.5+.5*cos(beat*2.75);
 const effort=.15+.58*reaction+.27*pulse;
 return {
  lean:f.row?.064+.08*reaction+.03*sin(beat*.61):(f.style==='pockets'?.04:f.lean)+(f.style==='lean'?.207:.068)*reaction+.022*sin(beat*.63),
  yaw:.38*follow+.083*sin(f.phase),
  head:.66*follow+.064*sin(beat*.47)-.16*f.k,
  rock:(.036+.058*surge)*effort*sin(beat*.68),
  nod:.11+.045*effort*sin(beat*1.3),
  bounce:surge*.087*clap+effort*(.009+.009*cos(beat*1.42))+(f.style==='pump'?.039*effort*clap:0),
  reach:.12+.88*reaction,surge,
  clap:.02+clap*(.048+.117*effort),
  wave:sin(beat*1.48),pump:sin(beat*1.72)
 };
}

// Two-bone solve. Project the requested elbow direction onto the circle
// of feasible positions, avoiding elastic forearms when a hand goes up.
export function solveArm(shoulder,wrist,side){
 const a=.307,b=.268;
 const dir=wrist.clone().sub(shoulder);
 const d=clamp(dir.length(),.082,a+b-.001);
 dir.normalize();
 wrist.copy(shoulder).addScaledVector(dir,d);
 const h=(a*a-b*b+d*d)/(2*d);
 const pole=new V(side*.78,-1,-.46);
 pole.addScaledVector(dir,-pole.dot(dir)).normalize();
 return shoulder.clone().addScaledVector(dir,h).addScaledVector(pole,Math.sqrt(Math.max(0,a*a-h*h)));
}

// Tailored rings, in metres when assembled. The ripples are baked into
// the normals, not added draw calls for individual jacket folds.
function loft(rows,n=12,fold=0){
 const xyz=[],colors=[],uv=[],tri=[];
 for(const [j,[y,w,d,z=0,light=1]] of rows.entries()){
  for(let i=0;i<=n;i++){
   const u=i/n,angle=2*PI*(u-.5);
   const v=1+fold*(sin(5*angle+y*11)+.53*cos(8*angle-y*27));
   xyz.push(w*sin(angle)*v,y,z+d*cos(angle)*v);
   colors.push(light,light,light);uv.push(u,(y-rows[0][0])/(rows.at(-1)[0]-rows[0][0]));
   const h=xyz.length/3-1;
   if(i&&j)tri.push(h-n-2,h-n-1,h,h-n-2,h,h-1);
  }
 }
 const g=new T.BufferGeometry();
 for(const [name,arr,m] of [['position',xyz,3],['color',colors,3],['uv',uv,2]])
  g.setAttribute(name,new T.Float32BufferAttribute(arr,m));
 g.setIndex(tri);g.computeVertexNormals();
 const norm=g.attributes.normal;
 for(let j=0;j<rows.length;j++){
  const h=j*(n+1),v=new V().fromBufferAttribute(norm,h).add(new V().fromBufferAttribute(norm,h+n)).normalize();
  for(const a of [h,h+n])norm.setXYZ(a,v.x,v.y,v.z);
 }
 return g;
}

function jacket(){
 const rows=[[-.03,.139,.11,0,.41],[0,.19,.143,0,.69]];
 for(let j=0;j<5;j++){
  const w=.186+j*.006,depth=.139-.001*j;
  rows.push([.014+j*.1,w,depth,0,.86],[.058+j*.1,w+.004,depth+.002],[.101+j*.1,w-.003,depth-.004,0,.74]);
 }
 rows.push([.545,.24,.155],[.59,.221,.125],[.626,.15,.113],[.673,.129,.124,-.01,.78],[.689,.089,.092,0,.51]);
 return loft(rows,16,.041);
}

// Use a clean patch of folds from the existing jacket atlas for cloth
// microstructure. Seams, pockets, zips and shoulder straps follow the UVs.
function garment(style,images){
 const m=new T.MeshStandardMaterial({roughness:.79,vertexColors:true});
 m.customProgramCacheKey=()=>'winter-'+style;
 m.onBeforeCompile=shader=>{
  shader.uniforms.supporterCoats={value:images.supporters};
  shader.vertexShader='varying vec3 cloth;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   cloth=vec3(uv,fract(dot(instanceMatrix[3].xz,vec2(.72,.19))));
  `);
  shader.fragmentShader='varying vec3 cloth; uniform sampler2D supporterCoats;\n'+shader.fragmentShader
   .replace('#include <color_fragment>',`
    #include <color_fragment>
    float h=cloth.y, x=cloth.x-.5;
    vec2 weave=abs(fract(vec2(x*2.7,h*1.27)+cloth.z)-.5)*2.;
    vec2 field=vec2(109.,125.)+weave*vec2(44.,31.);
    vec3 sheet=texture2D(supporterCoats,vec2(field.x/1536.,1.-field.y/1024.)).rgb;
    float fold=clamp(sqrt(sheet.g)*3.11,.26,1.5);
    float rib=sin(97.*h+6.*sin(x*21.+h*5.1)+cloth.z);
    diffuseColor.rgb*=mix(.9,fold,.64)*(.98+.09*rib);
    ${style==='jacket'?`
     float zip=abs(x+.002*sin(17.*h));
     float edge=abs(abs(x)-.122-.029*h);
     float welt=1.-smoothstep(.004,.008,edge);
     float pocket=welt*(1.-smoothstep(.29,.31,h))*smoothstep(.056,.067,h);
     float strap=(1.-smoothstep(.012,.019,edge))*smoothstep(.43,.64,h)*step(.65,cloth.z);
     float tape=1.-smoothstep(.004,.011,zip);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.008,.009,.012),max(tape,max(pocket,strap))*.92);
     diffuseColor.rgb+=vec3(.079)*(1.-smoothstep(.001,.0026,zip));
     diffuseColor.rgb*=.72+.28*smoothstep(.04,.31,h);
     diffuseColor.rgb*=1.-.41*smoothstep(.72,.99,h);
     if(abs(x-.09)<.024&&abs(h-.723)<.012)diffuseColor.rgb=vec3(.46);
    `:style==='cap'?`
     float seam=abs(sin(x*19.));
     diffuseColor.rgb*=.79+.21*smoothstep(.022,.11,seam);
     if(abs(x)<.066&&abs(h-.5)<.084)diffuseColor.rgb=vec3(.44);
    `:style==='scarf'?`
     diffuseColor.rgb*=.82+.14*cos(h*82.)+.07*sin(x*311.);
     if(cloth.z>.65&&abs(h-.42)<.072)diffuseColor.rgb=vec3(.55,.53,.44);
    `:`
     float cuff=smoothstep(.87,.916,h);
     diffuseColor.rgb*=1.-cuff*.64;
    `}
   `);
 };
 return m;
}

function portraitBatch(supporters,capacity){
 const head=loft([
  [-.109,.025,.048,.047],[-.091,.055,.077,.022],[-.053,.081,.099,.009],
  [-.026,.087,.107,.005],[.009,.088,.109],[.041,.09,.11],[.093,.082,.093],
  [.122,.058,.068],[.138,.009,.017]
 ],24);
 // Model the nose bridge, brow, eye sockets and chin under the portrait.
 const points=head.attributes.position;
 for(let i=0;i<points.count;i++){
  const x=points.getX(i),y=points.getY(i),z=points.getZ(i);
  if(z<.052)continue;
  const nose=.023*Math.exp(-x*x*3500-((y+.024)**2)*1320);
  const brow=.005*Math.exp(-x*x*370-((y-.028)**2)*2200);
  const eye=.006*Math.exp(-((Math.abs(x)-.038)**2)*2000-(y-.007)**2*2400);
  points.setZ(i,z+nose+brow-eye);
 }
 head.computeVertexNormals();
 const faces=new T.InstancedBufferAttribute(new Float32Array(capacity*4),4);
 head.setAttribute('portrait',faces);
 const material=new T.MeshLambertMaterial({map:supporters});
 material.customProgramCacheKey=()=>'supporter-portrait';
 material.onBeforeCompile=shader=>{
  shader.vertexShader='attribute vec4 portrait; varying vec3 projectionUV;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vec2 st=clamp(vec2(.5+position.x*5.18,.44-position.y*4.42),.065,.935);
   vec2 card=(portrait.xy+portrait.zw*st)/1254.;
   projectionUV=vec3(card.x,1.-card.y,smoothstep(-.011,.052,position.z));
  `);
  shader.fragmentShader='varying vec3 projectionUV;\n'+shader.fragmentShader
   .replace('#include <map_fragment>', '')
   .replace('#include <color_fragment>',`
    #include <color_fragment>
    float mip=clamp(log2(max(1.,length(fwidth(projectionUV.xy)*1254.)))-.75,0.,3.);
    vec4 print=textureLod(map,projectionUV.xy,mip);
    diffuseColor.rgb=mix(diffuseColor.rgb,print.rgb*.97,projectionUV.z*print.a);
   `);
 };
 return {head,faces,material};
}

export function supporters(scene,images,air){
 const show=tifosi(scene);
 const capacity=352,parts=[];
 const cloth=new T.MeshLambertMaterial({vertexColors:true});
 const plain=new T.MeshLambertMaterial();
 const {head,faces,material}=portraitBatch(images.spectators,capacity);
 const ears=batch(new T.SphereGeometry(1,7,4),plain,2);
 function batch(g,m=cloth,n=1,shadow=false){
  const b=new T.InstancedMesh(g,m,capacity*n);
  b.instanceMatrix.setUsage(T.DynamicDrawUsage);
  b.frustumCulled=false;b.castShadow=shadow;b.receiveShadow=true;b.count=0;
  b.name='Live supporters';
  parts.push(b);scene.add(b);return b;
 }
 // The distant front row and the road reflection need only the main
 // colours and silhouette. Keep them out of the expensive portrait pass.
 const longLens=new T.MeshLambertMaterial({alphaToCoverage:true});
 longLens.onBeforeCompile=crowdFade;
 const simple=new T.BoxGeometry();
 const far=batch(simple,longLens,30,true);
 const mirror=batch(simple,plain,12);
 const middle=batch(new T.CylinderGeometry(.46,.51,1,6),plain,28,true);
 far.name='Distant supporters';middle.name='Ringside supporters';
 mirror.name='Reflected supporters';mirror.layers.set(1);
 function silhouette(f,batch){
  root.compose(f.pos,angles(0,f.yaw,0),scale.setScalar(f.size));
  place(batch,f.jeans,root,p.set(0,.43,0),angles(0,0,0),.35,.86,.22);
  place(batch,f.coat,root,p.set(0,1.18,.06),angles(f.lean,0,0),.47*f.breadth,.7,.32);
  place(batch,f.hat||f.hair,root,p.set(0,1.64,.055+.78*f.lean),angles(0,0,0),.2,.25,.22);
 }
 const body=batch(jacket(),garment('jacket',images),1,true);
 const leg=batch(loft([[.02,.067,.067,0,.45],[.09,.076,.073],[.36,.08,.092,.03],[.45,.086,.092,.03],[.48,.077,.081,.03,.69],[.66,.102,.107,0,.85],[.89,.105,.119,0,.49]],8,.046),cloth,2,true);
 const shoe=batch(loft([[0,.054,.126,0,.6],[.028,.064,.148],[.063,.059,.127],[.106,.049,.078,-.027]],8),cloth,2);
 const face=batch(head,material,1,true);
 const cap=batch(loft([[.028,.096,.112,0,.6],[.038,.098,.117],[.053,.096,.111],[.102,.085,.094],[.129,.048,.054],[.142,.002,.006]],14),garment('cap',images));
 const curls=batch(loft([[-.046,.072,.064,-.048,.58],[-.016,.087,.078,-.043,.76],[.044,.096,.091,-.025],[.102,.089,.092,-.008],[.13,.061,.067,-.006],[.148,.005,.005]],18,.042),cloth);
 const pony=batch(new T.SphereGeometry(1,9,7),plain);
 const brim=batch(new T.SphereGeometry(1,10,5),plain);
 const collar=batch(loft([[-.06,.111,.111,0,.6],[-.027,.134,.119],[.006,.115,.118,0,.78],[.041,.124,.112],[.058,.081,.082,0,.71]],10,.039),garment('scarf',images));
 const sleeve=batch(loft([[-.19,.011,.011],[-.08,.056,.06],[.045,.072,.073],[.36,.068,.071],[.53,.056,.056,0,.77],[.65,.067,.067],[.87,.06,.062],[.968,.057,.058,0,.78],[1.02,.04,.04],[1.03,.023,.022,0,.6]],9,.065),garment('sleeve',images),4,true);
 const palms=batch(loft([[-.019,.024,.021],[.005,.034,.022],[.044,.045,.02],[.078,.042,.016],[.087,.031,.011]],8),cloth,2);
 const digit=batch(new T.SphereGeometry(1,5,4),plain,10);
 const bell=batch(new T.CylinderGeometry(.036,.073,.135,8),new T.MeshStandardMaterial({roughness:.32,metalness:.43}));
 const props=batch(simple,plain,16);
 const phone=batch(new T.BoxGeometry(.083,.16,.015),plain);
 const lens=batch(new T.CylinderGeometry(.009,.009,.006,8),plain,2);
 const matrix=new T.Matrix4(),local=new T.Matrix4(),scale=new V(),colour=new T.Color(),rotation=new T.Quaternion();
 const euler=new T.Euler();
 function angles(x,y,z){return rotation.setFromEuler(euler.set(x,y,z,'YXZ'))}
 function place(part,c,base,p,q,x=1,y=1,z=1){
  local.compose(p,q,scale.set(x,y,z));
  matrix.multiplyMatrices(base,local);
  part.setMatrixAt(part.count,matrix);
  part.setColorAt(part.count++,colour.set(c));
 }
 function bone(a,b,base,coat,medium){
  const axis=b.clone().sub(a),length=axis.length();
  rotation.setFromUnitVectors(UP,axis.normalize());
  if(medium)place(middle,coat,base,p.copy(a).lerp(b,.5),rotation,.132,length+.04,.131);
  else place(sleeve,coat,base,a,rotation,1,length,1);
 }
 const root=new T.Matrix4(),trunk=new T.Matrix4(),torso=new T.Matrix4(),palm=new T.Matrix4(),skull=new T.Matrix4();
 const centre=new V(),p=new V();
 function draw(f,m,detail){
  const {size,coat,hand,style,side}=f,medium=!f.near;
  root.compose(f.pos,angles(0,f.yaw,0),scale.setScalar(size));
  for(const k of [-1,1]){
   const ankle=k*.122;
   if(medium){
    place(middle,f.jeans,root,p.set(ankle,.445,k*.055),angles(0,0,k*.041),.181,.89,.209);
    continue;
   }
   place(leg,f.jeans,root,p.set(ankle,.048,k*.055),angles(0,0,k*.041));
   place(shoe,0x383435,root,p.set(ankle,.01,k*.055+.035),angles(0,k*.15,0));
  }
  trunk.compose(centre.set(0,.841+m.bounce,.013),angles(0,m.yaw,m.rock),scale.setScalar(1));
  trunk.premultiply(root);
  torso.compose(centre.set(0,0,0),angles(m.lean,0,0),scale.setScalar(1));
  torso.premultiply(trunk);
  if(medium){
   place(middle,coat,torso,p.set(0,.325,0),angles(0,0,0),.45*f.breadth,.7,.319);
  }else{
   place(body,coat,torso,p.set(0,0,0),angles(0,0,0),f.breadth);
   place(collar,f.scarf||coat,torso,p.set(0,.66,.012),angles(-.08,0,.05));
  }
  const chin=new V(0,.787,.055).applyAxisAngle(new V(1,0,0),m.lean);
  skull.compose(chin,angles(m.nod,m.head-m.yaw,0),scale.set(.937,.97,1));
  skull.premultiply(trunk);
  if(medium){
   place(middle,hand,skull,p.set(0,0,0),angles(0,0,0),.19,.22,.21);
   place(middle,f.hat||f.hair,skull,p.set(0,.093,-.012),angles(0,0,0),.2,.107,.232);
  }else{
   const [x,y,w,h]=f.portrait;
   faces.setXYZW(face.count,f.k>0?x+w:x,y,f.k>0?-w:w,h);
   place(face,hand,skull,p.set(0,0,0),angles(0,0,0));
   if(detail)for(const k of [-1,1])place(ears,hand,skull,p.set(k*.086,-.013,.002),angles(0,0,k*.105),.015,.031,.019);
   if(!f.hat){
    place(curls,f.hair,skull,p.set(0,0,0),angles(0,0,.065*m.wave));
    if(f.phase<1.38)place(pony,f.hair,skull,p.set(0,-.061,-.127),angles(.32+.1*m.pump,0,.12*m.wave),.059,.137,.052);
   }
   if(f.hat){
    place(cap,f.hat,skull,p.set(0,0,0),angles(0,0,0));
    if(f.brim)place(brim,f.hat,skull,p.set(0,.038,.113),angles(.065,0,0),.085,.009,.061);
   }
  }
  const framing=.623+.023*m.wave+(f.row?.26*m.reach:0);
  if(style==='photo'){
   const y=.53+.235*m.reach+.013*m.wave;
   place(props,0x151619,trunk,p.set(0,y,.289),angles(0,0,0),.21,.14,.1);
   place(props,0xe5e1d8,trunk,p.set(0,y,.418),angles(0,0,0),.107,.11,.178);
   place(props,0x1b2531,trunk,p.set(0,y,.521),angles(0,0,0),.135,.135,.054);
  }
  if(!medium&&style==='phone'){
   place(phone,0x11151c,trunk,p.set(0,framing+.054,.51),angles(-.082,0,0));
   if(detail)for(const dy of [.09,.111])place(lens,0x727882,trunk,p.set(.021,framing+dy,.516),angles(PI/2,0,0));
  }
  for(const k of [-1,1]){
   const shoulder=new V(k*.195*f.breadth,.555,.008).applyAxisAngle(new V(1,0,0),m.lean);
   const wrist=new V(k*.206,1.10/size-.841-m.bounce,.415);
   // Resting hands stay on the tube as the shoulders turn to follow a rider.
   wrist.z=(f.railGap/size+k*.206*sin(m.yaw))/cos(m.yaw);
   let tilt=PI*.56,turn=k*.18,roll=0,fist=false;
   if(style==='bell'&&side===k){
    const theta=stroke(f,air.elapsed.value)*PI*2;
    const angle=.43*sin(theta)+.19;
    wrist.set(k*.28,.69+.13*m.reach+.048*cos(theta),.44+.035*sin(theta));
    tilt=.083;fist=true;
    place(props,0x522a1a,trunk,p.copy(wrist),angles(angle,0,0),.035,.199,.034);
    place(bell,0xe3aa45,trunk,p.copy(wrist).add(tip.set(0,-.138*cos(angle),-.138*sin(angle))),angles(angle,0,0));
   }else if(style==='cheer'){
    const lift=.56+.47*m.surge+.053*m.wave;
    wrist.set(k*(.284+.061*m.pump),lift,.29-.16*m.surge);
    tilt=.15;turn=-k*.4;roll=-k*(.42+.18*m.wave);fist=f.phase>3.1;
   }else if(style==='clap'){
    wrist.set(k*m.clap,.442+.036*m.pump,.457);
    tilt=.056;turn=-k*PI/2;
   }else if(style==='photo'){
    wrist.set(k*.099,.49+.235*m.reach+.013*m.wave,k===1?.37:.291);
    tilt=.23;turn=-k*.78;
   }else if((style==='banner'||style==='flare')&&side===k){
    wrist.set(k*(.35+.091*m.wave),.82+.18*m.reach,.19);
    tilt=.08;fist=true;
   }else if(style==='flag'&&side===k){
    wrist.set(k*(.31+.118*m.wave),.64+.24*m.reach,.342);
    tilt=.17;fist=true;
    const a=-k*(.21+.21*m.wave),dx=-Math.sin(a),dy=Math.cos(a);
    place(props,0xddddcf,trunk,p.set(wrist.x+dx*.23,wrist.y+dy*.23,.342),angles(0,0,a),.017,.68,.017);
    for(let n=0;n<3;n++){
     const x=k*(n+.5)*.11;
     place(props,(f.italy&&f.phase>1.3?[0x009257,0xffffff,0xdf3132]:f.k>0?[0x1944af,0xffffff,0xdf2d3d]:[0x171718,0xffd126,0xe12a32])[n],trunk,
      p.set(wrist.x+dx*.446+x*dy,wrist.y+dy*.446-x*dx,.342+x*.19*m.pump),angles(0,-.19*m.pump,a),.116,.215,.012);
    }
   }else if(style==='phone'){
    wrist.set(k*.057,framing,.485);tilt=.18;turn=-k*.65;
   }else if(style==='pockets'||(style==='watch'&&side===k)){
    wrist.set(k*.131,.103,.11);tilt=2.75;turn=-k*.29;fist=true;
   }else if((style==='wave'||style==='pump')&&side===k){
    fist=style==='pump';
    const high=clamp(m.reach+.18*m.pump,.13,1);
    wrist.set(k*(.291+(fist?.033:.13)*m.wave),.45+high*(fist?.527:.59),.46-high*.17);
    tilt=.145;turn=k*.3;roll=fist?.14:-.39*m.wave;
   }
   const elbow=solveArm(shoulder,wrist,k);
   if((style==='banner'||style==='flare')&&side===k)show.hold(f,m,trunk,wrist);
   bone(shoulder,elbow,trunk,coat,medium);bone(elbow,wrist,trunk,coat,medium);
   if(medium)continue;
   if(style==='pockets'||(style==='watch'&&side===k))continue;
   palm.compose(wrist,angles(tilt,turn,roll),scale.setScalar(.91));palm.premultiply(trunk);
   place(palms,hand,palm,p.set(0,0,0),angles(0,0,0),1,detail?1:1.36,fist?1.52:1);
   if(detail){
    for(let i=0;i<4;i++){
     const off=i-1.5,len=(style==='phone'?.027:.039)-Math.abs(off)*.004;
     place(digit,hand,palm,p.set(off*.021,fist?.069:.072+len,fist?.022:0),angles(fist?1.43:-.12,0,-.076*off),.01,len,.01);
    }
    place(digit,hand,palm,p.set(-k*.037,.047,.015),angles(.18,0,k*.61),.012,.035,.012);
   }
  }
 }
 const forward=new V(),relative=new V(),shadow=new V(),tip=new V();
 return function update(chunks,s,cam,pack=[],options={},sight,shadows=true){
  const heads=raceWaves(pack);show.reset(air.elapsed.value);
  const sparse=options.crowds==='low'||(options.crowds==='auto'&&options.battery);
  const isDeck=air.deck?.value>.5;
  const compact=sparse||(options.crowds!=='high'&&(air.compact?.value||isDeck)),now=air.elapsed.value;
  face.castShadow=sleeve.castShadow=far.castShadow=!isDeck;
  for(const batch of parts)batch.count=0;
  cam.getWorldDirection(forward);
  // Test the footprint of a two-metre caster as well as its head.
  // A fan outside the frame can still shade the cobbles at low sun.
  const sun=air.sunRay?.value;
  if(sun)shadow.copy(sun).multiplyScalar(-2/Math.max(.115,sun.y));
  const cone=Math.cos(Math.atan(Math.tan(cam.fov*PI/360)*Math.hypot(cam.aspect,1)));
  for(const group of chunks.values()){
   let index=0;
   for(const f of group.userData.fans){
    if(sparse&&index++%2)continue;
    const dist=f.pos.distanceToSquared(cam.position);
    if(dist>(crowdReach+2)**2)continue;
    relative.subVectors(f.pos,cam.position);relative.y+=1.07;
    // Keep silhouettes just outside the image for low-angle cast shadows.
    const outside=relative.length()*cone-relative.dot(forward);
    let margin=outside;
    if(outside>=3&&dist<95**2){
     tip.copy(relative).add(shadow);
     tip.y+=.93;
     margin=Math.min(margin,tip.length()*cone-tip.dot(forward));
    }
    if(margin>11)continue;
    if(!shadows&&!air.mirror&&sight){
     centre.copy(f.pos);centre.y+=1.3;
     if(!sight.visible(centre,3))continue;
    }
    if(air.mirror!==false&&outside<3&&dist<84**2&&mirror.count+3<=mirror.instanceMatrix.count)silhouette(f,mirror);
    // Stagger both transitions. Animated figures share the same arm
    // targets, leaning torso and head pose at both mesh resolutions.
    f.animated=margin<3&&dist<((compact?61:81)+f.phase+(f.animated?6:0))**2;
    f.near=f.animated&&dist<((isDeck?18:compact?23:36)+f.phase+(f.near?4:0))**2&&body.count<capacity;
    if(!f.animated||(!f.near&&middle.count+9>middle.instanceMatrix.count)){
     if(far.count+3<=far.instanceMatrix.count)silhouette(f,far);
     continue;
    }
    const lap=group.userData.lap;
    const pass=lap?s+Math.round((f.d-s)/lap)*lap:s;
    const {focus,pulse}=passingWave(f,lap?[]:heads,pass);
    draw(f,fanPose(f,focus,now,pulse),dist<(compact?25:144));
   }
  }
  show.finish();
  for(const batch of parts){
   batch.visible=batch.count>0;
   if(!batch.visible)continue;
   upload(batch.instanceMatrix,batch.count);
   upload(batch.instanceColor,batch.count);
  }
  upload(faces,face.count);
  return listen(chunks,s,heads,now);
 };
}
