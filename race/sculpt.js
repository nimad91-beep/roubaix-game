import * as T from 'three';

// Loft asymmetrical sections. Smooth the contour between measured stations,
// keeping axial coordinates monotonic even around close seams.
export function loft(profile,sculpt=()=>{},n=28,steps=3){
 const xyz=[],uv=[],faces=[],last=profile.length-1,span=profile[last][0]-profile[0][0];
 for(let j=0;j<=last*steps;j++){
  const q=Math.min(last-1,Math.floor(j/steps)),t=j/steps-q;
  const [a,b,c,d]=[q-1,q,q+1,q+2].map(i=>profile[Math.min(last,Math.max(i,0))]);
  const y=b[0]+t*(c[0]-b[0]),v=(y-profile[0][0])/span;
  function sample(i){
   const x=b[i]||0,z=c[i]||0,m=(z-(a[i]||0))*.5,k=((d[i]||0)-x)*.5;
   return x+t*(m+t*(3*(z-x)-2*m-k+t*(2*(x-z)+m+k)));
  }
  for(let i=0;i<=n;i++){
   const u=i/n,theta=(u-.5)*Math.PI*2,s=-Math.sin(theta),f=-Math.cos(theta);
   const p={x:s*sample(1)+sample(4),y,z:f*sample(2)+sample(3)};
   sculpt(p,s,f,v,theta);
   xyz.push(p.x,p.y,p.z);uv.push(u,v);
   const h=j*(n+1)+i;
   if(i&&j)faces.push(h-n-2,h-n-1,h,h-n-2,h,h-1);
  }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 g.setIndex(faces);g.computeVertexNormals();
 const norm=g.attributes.normal;
 for(let j=0;j<=last*steps;j++){
  const a=j*(n+1),b=a+n,w=new T.Vector3().fromBufferAttribute(norm,a).add(new T.Vector3().fromBufferAttribute(norm,b)).normalize();
  for(const i of [a,b])norm.setXYZ(i,w.x,w.y,w.z);
 }
 return g;
}
const bump=(x,w)=>Math.exp(-((x/w)**2));
export function back(p,s,f,v,theta){
 const rear=Math.max(0,-f);
 // Scapulae, spinal channel, lumbar compression folds and pocket hem.
 p.z-=rear*(.019*bump(v-.74,.2)*bump(Math.abs(s)-.48,.29)-.005*bump(s,.145)*bump(v-.68,.18));
 p.z-=rear*.013*bump(v-.34,.17);
 // Three loaded rear pockets, gathered at the elastic top edge.
 const panel=bump(v-.351,.104)*rear**2;
 const seam=bump(Math.abs(s)-.39,.036);
 p.z-=panel*(.013+.011*bump(s,.23)-.012*seam);
 p.z-=.006*rear*bump(v-.473,.009);
 const fold=.0042*Math.sin(74*v+5*s+2*Math.cos(theta*3))*bump(v-.33,.19)*Math.abs(s)
            +.0027*Math.sin(101*v-8*s)*bump(v-.8,.1)+.004*rear*bump(v-.515,.008);
 p.x+=s*fold;p.z+=f*fold;
}
export function waist(){
 return loft([[-.106,.037,.039],[-.086,.096,.083],[-.047,.133,.119,-.011],[0,.135,.116,-.011],[.047,.132,.112,-.004],[.09,.115,.095,.017],[.119,.047,.05,.024],[.13,.004,.004,.03]],
 (p,s,f,v)=>{p.z+=Math.max(0,-f)*(.008*bump(s,.1)-.005*bump(Math.abs(s)-.5,.27))*bump(v-.43,.31)});
}
export function face(){
 const colors=[];
 const g=loft([[-.112,.014,.017,.058],[-.104,.032,.03,.052],[-.084,.05,.05,.037],[-.066,.062,.069,.021],[-.033,.072,.089,.006],[-.009,.076,.098],[.026,.078,.099],[.063,.068,.084],[.091,.02,.026]],
 (p,s,f,v)=>{
   const beard=bump(v-.19,.18)*(.42+.47*Math.abs(s));
   const cheek=bump(v-.39,.12)*bump(Math.abs(s)-.59,.23);
   const shade=(.73+.27*bump(v-.34,.27))*(1-.5*beard)*(1-.38*bump(v-.48,.076));
   colors.push(shade*(1+.18*cheek),shade*(1-.17*cheek),shade*(1-.08*cheek));
   if(f<0)return;
   p.z+=.021*bump(s,.145)*bump(v-.405,.107)+.008*bump(Math.abs(s)-.54,.18)*bump(v-.394,.08)
     -.007*bump(Math.abs(s)-.45,.22)*bump(v-.55,.09)+.005*bump(s,.33)*bump(v-.228,.04);
   p.z+=.006*bump(s,.23)*bump(v-.12,.056)-.004*bump(s,.21)*bump(v-.27,.021);
 },52,5);
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));return g;
}
export function textile(){
 const n=256,data=new Uint8Array(n*n*4),rough=new Uint8Array(data.length);
 const h=(x,y)=>Math.sin(Math.PI*x/4+.63*Math.sin(Math.PI*y/4))*.66+Math.cos(Math.PI*y/2)*.34;
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const j=4*(y*n+x),v=new T.Vector3(h(x-1,y)-h(x+1,y),h(x,y-1)-h(x,y+1),1.3).normalize();
  data.set([127+127*v.x,127+127*v.y,127+127*v.z,255],j);
  rough.set([255,205+42*h(x,y),255,255],j);
 }
 function texture(bytes){
  const m=new T.DataTexture(bytes,n,n);
  m.wrapS=m.wrapT=T.RepeatWrapping;m.repeat.set(8,5);m.generateMipmaps=true;
  m.minFilter=T.LinearMipmapLinearFilter;m.magFilter=T.LinearFilter;m.anisotropy=4;m.needsUpdate=true;
  return m;
 }
 const normalMap=texture(data),roughnessMap=texture(rough);
 return (color,map=null,lycra=false)=>new T.MeshPhysicalMaterial({
   color,map,normalMap,roughnessMap,normalScale:new T.Vector2(.29,.29),
   roughness:lycra?.94:.82,sheen:lycra?.14:.27,sheenRoughness:.66,
   sheenColor:lycra?0x625e68:0xc2c9d0
 });
}
