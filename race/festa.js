import * as T from 'three';

function canvas(w,h){
 const c=document.createElement('canvas');c.width=w;c.height=h;
 return c.getContext('2d');
}
function texture(g){
 const t=new T.CanvasTexture(g.canvas);
 t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;
 return t;
}
const cheers=[
 ['ALLEZ !','WOUT','MADS','VAMOS','VAN DER POEL','KOM OP !','ALLEZ LES GARS','GO GO GO'],
 ['FORZA !','PIPPO','VAI VAI','MILANO','POGGIO','DAI !','CAMPIONI','SANREMO']
];
const hues=[['#101c31','#ffcf22','#e7322c'],['#009857','#fff9ec','#df2739']];
function aged(g,n){
 let seed=737;
 for(let j=0;j<n;j++){
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  g.fillStyle='rgba(28,18,6,'+rand()*.36+')';
  g.fillRect(rand()*g.canvas.width,rand()*g.canvas.height,1+rand()*5,rand()*2);
 }
}
// Leave space between rows for filtering at grazing angles. The painted
// letters share the actual asphalt surface, including its wet specular lobe.
export function chalk(italy){
 const g=canvas(1024,2048);
 g.globalCompositeOperation='source-over';
 cheers[+!!italy].forEach((word,i)=>{
  g.save();g.translate(512,i*256+126);g.rotate(.024*Math.sin(i*3.7));
  g.font='italic 900 152px sans-serif';g.textAlign='center';
  g.fillStyle=['#fff2cd','#ffe642','#fcf5e6','#ff8274'][i%4];
  g.scale(890/g.measureText(word).width,1);
  g.fillText(word,0,45);
  g.restore();
  g.fillStyle=i%2?'#fff5ce':'#ffce17';
  for(let j=0;j<3;j++)g.fillRect(96+j*208,196+i*256,201,10);
 });
 g.globalCompositeOperation='source-atop';aged(g,83000);
 return texture(g);
}
export function paintCell(c,d){
 const m=c.metres(d),italy=c.event.italy;
 if(c.goal-d<80||m<0)return -1;
 const climb=italy&&c.event.features.some(f=>m>=f.start-110&&m<f.end+140);
 const cell=Math.floor(d/10);
 const seed=(Math.imul(cell,1597334677)^Math.imul(cell*cell,3812015801))>>>0;
 if(seed%100>=(climb?65:italy&&m>278500?31:c.event.sector(m)?38:4))return -1;
 return (seed>>>9)%8;
}
export function festival(italy,air){
 const region=+!!italy,palette=hues[region],signs=[];
 const cloth=new T.PlaneGeometry(1,1,18,6);
 const p=cloth.attributes.position;
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i);
  p.setZ(i,.014*Math.sin(34*x+y*2)+.012*Math.cos(21*x-3*y));
  p.setY(i,y-.065*(1-4*x*x));
 }
 cloth.computeVertexNormals();
 const words=region?['DAI PIPPO','VIVA LA CORSA','FORZA MADS','SANREMO','VAI TADĖJ','ALÉ !']:['ALLEZ MADS','KOM OP WOUT','VIVE LE VÉLO','ALLEZ !','MATHIEU','KOM OP !'];
 function sign(i){
  if(signs[i])return signs[i];
  const g=canvas(768,288);
  g.fillStyle=['#f5e7cc','#182744','#ffc631','#c8272c','#f5e7cc','#176c50'][i];g.fillRect(0,0,768,288);
  for(let j=0;j<3;j++){
   g.fillStyle=palette[j];g.fillRect(j*256,246,256,26);
  }
  g.translate(384,184);g.rotate(-.045+.015*i);
  g.fillStyle=[0,2,4].includes(i)?'#182342':'#fff7dd';
  g.font='italic 900 147px sans-serif';g.textAlign='center';g.fillText(words[i],0,0,703);
  g.resetTransform();aged(g,5100);
  for(const x of [19,749])for(const y of [16,272]){
   g.beginPath();g.arc(x,y,7,0,7);g.fillStyle='#24282c';g.fill();g.strokeStyle='#c9bfb1';g.lineWidth=3;g.stroke();
  }
  return signs[i]=new T.MeshStandardMaterial({map:texture(g),side:T.DoubleSide});
 }
 // A four-metre catenary with separately hinged, double-sided pennants.
 const pts=[],colors=[];
 function tri(a,b,c,h){
  pts.push(...a,...b,...c);
  const col=new T.Color(h).toArray();colors.push(...col,...col,...col);
 }
 function cord(x){return -.39*(1-x*x/4)}
 for(let j=0;j<12;j++){
  const a=j/3-2,b=a+1/3,u=cord(a),v=cord(b);
  tri([a,u,0],[b,v,0],[b,v+.012,0],'#645842');
  tri([a,u,0],[a,u+.012,0],[b,v+.012,0],'#645842');
  tri([a+.02,u,0],[b-.02,v,0],[(a+b)/2,(u+v)/2-.42,.035],palette[j%3]);
 }
 const festoon=new T.BufferGeometry();
 festoon.setAttribute('position',new T.Float32BufferAttribute(pts,3));
 festoon.setAttribute('color',new T.Float32BufferAttribute(colors,3));festoon.computeVertexNormals();
 const silk=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.72});
 silk.onBeforeCompile=shader=>{
  shader.uniforms.festaTime=air.elapsed;
  shader.vertexShader='uniform float festaTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   float tip=smoothstep(.23,.41,-position.y-.39*(1.-position.x*position.x*.25));
   float swing=.34+.72*sin(4.8*festaTime+position.x*4.+mod(instanceMatrix[3].z,31.))+.24*sin(9.*festaTime+position.x*9.);
   transformed.z+=tip*.4*sin(swing);
   transformed.y+=tip*.4*(1.-cos(swing));
  `);
 };
 return {sign,cloth,festoon,silk};
}

// Start cannons on the final approach only. The race clock freezes in photo
// mode and the paper follows the track tangent even on the Roubaix oval.
export function celebration(scene,world,course){
 const count=1050,mesh=new T.InstancedMesh(new T.PlaneGeometry(),new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.42,metalness:.18}),count);
 mesh.frustumCulled=false;mesh.visible=false;scene.add(mesh);
 const pose=new T.Object3D(),colors=[...hues[+!!course.event.italy],'#ffbc22','#fff7dd'];
 const {sin,cos}=Math;
 const specs=Array.from({length:count},(_,i)=>{
  mesh.setColorAt(i,new T.Color(colors[i%5]));
  const r=n=>.5+.5*sin(i*n+n);
  return [i%2?1:-1,r(2.83),r(11.9),r(19.72),r(28.11),r(7.43)];
 });
 let start;
 const tmp=new T.Vector3();
 return race=>{
  const d=course.goal-race.player.x;
  mesh.visible=false;
  if(d>90||d< -40){start=undefined;return}
  if(start==null||race.time<start){
   if(course.goal-race.pack[0].x>34)return;
   start=race.time;
  }
  const time=race.time-start;
  if(time>14)return;
  let j=0;
  for(const [side,a,b,c,e,f] of specs){
   const t=time-2.8*a-3*Math.floor(f*3);
   if(t<0||t>5.4)continue;
   const lift=1-Math.exp(-3.3*t);
   const h=1.5+(3.7+2.7*c)*lift-1.6*t+.19*sin(9*t+e*41);
   if(h<.05)continue;
   const along=course.goal-6+10*e+t*(.4+1.6*b);
   const offset=side*(3.4-(1+4*b)*lift)+.6*sin(3*t+17*a)+.24*t;
   pose.position.copy(world.at(along,offset,h,tmp).pos);
   pose.rotation.set(16*t+e*50,11*t+b*14,f*21+t*5);
   pose.scale.set(.032+.035*e,.084+.054*a,1);pose.updateMatrix();
   mesh.setMatrixAt(j++,pose.matrix);
  }
  mesh.count=j;mesh.visible=j>0;mesh.instanceMatrix.needsUpdate=true;
 };
}

// Keep both hands on the bars in a contested sprint. Smooth both the
// distance and gap tests so a closing chaser can interrupt the gesture.
export function salute(race,rider){
 if(rider!==race.pack[0]||race.results?.length&&race.results[0]!==rider)return 0;
 const remaining=race.course.goal-rider.x;
 const gap=rider.x-(race.pack[1]?.x??-Infinity);
 return (1-T.MathUtils.smoothstep(remaining,3,19))*T.MathUtils.smoothstep(gap,6,14);
}
