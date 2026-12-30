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
 // Uneven loading, a rolled hem and ripples under the number pins.
 p.z-=.01*rear*bump(s+.54,.21)*bump(v-.39,.12);
 p.z-=.003*rear*bump(v-.238,.012);
 p.z-=.0028*panel*Math.sin(32*s+7*v)*Math.sin(11*s+25*v);
 p.z-=.006*rear*bump(v-.473,.009);
 // Alternating ridges and their compressed undersides run diagonally
 // from the armholes. Let the pocket interrupt them at the side seam.
 const pull=v-.28*Math.abs(s)+.05*s+.023*Math.sin(theta*4);
 const ridge=(d,w)=>bump(d,w)-.64*bump(d+w*1.35,w*.85);
 const tension=(.005*ridge(pull-.37,.023)+.003*ridge(pull-.31,.018)
     +.004*ridge(v+.14*s-.77,.022))*bump(Math.abs(s)-.74,.34);
 const fold=tension+.0042*Math.sin(74*v+5*s+2*Math.cos(theta*3))*bump(v-.33,.19)*Math.abs(s)
            +.0027*Math.sin(101*v-8*s)*bump(v-.8,.1)+.004*rear*bump(v-.515,.008);
 p.x+=s*fold;p.z+=f*fold;
}
export function waist(){
 return loft([[-.106,.037,.039],[-.086,.096,.083],[-.047,.133,.119,-.011],[0,.135,.116,-.011],[.047,.132,.112,-.004],[.09,.115,.095,.017],[.119,.047,.05,.024],[.13,.004,.004,.03]],
 (p,s,f,v)=>{p.z+=Math.max(0,-f)*(.008*bump(s,.1)-.005*bump(Math.abs(s)-.5,.27))*bump(v-.43,.31)});
}
export function face(){
 const colors=[];
 // Sampling concentrated around the front seam and the jaw. All of the
 // bridge, alae, cheeks, chin and lips are one continuous skin surface.
 const g=loft([
  [-.109,.009,.012,.062],[-.105,.023,.024,.057],[-.099,.034,.033,.05],
  [-.09,.043,.045,.039],[-.08,.052,.054,.03],[-.071,.058,.061,.026],
  [-.066,.061,.064,.023],[-.062,.062,.066,.021],[-.058,.064,.067,.021],
  [-.053,.066,.07,.018],[-.046,.068,.074,.016],[-.039,.069,.079,.011],
  [-.034,.07,.083,.009],[-.029,.071,.085,.008],[-.019,.074,.092,.002],
  [-.004,.074,.099,-.003],[.022,.076,.1,-.002],[.05,.074,.095,-.005],
  [.077,.056,.073,-.005],[.095,.019,.027,-.004],[.1,.003,.004,-.003]
 ],(p,s,f,v)=>{
   const x=Math.abs(p.x),y=p.y;
   let r=1,g=1,b=1;
   if(f>0){
    const cheek=bump(x-.042,.022)*bump(y+.032,.016);
    const hollow=bump(x-.045,.019)*bump(y+.055,.017);
    const chin=bump(x,.023)*bump(y+.091,.012);
    const socket=bump(x-.036,.018)*bump(y,.011);
    const fold=bump(x-.014+(.035+y)*.48,.004)*bump(y+.052,.015);
    const bridge=bump(x,.0105)*bump(y+.012,.027);
    const tip=bump(x,.012)*bump(y+.03,.010);
    const wing=bump(x-.012,.006)*bump(y+.034,.005);
    const nostril=bump(x-.009,.004)*bump(y+.037,.0027);
    const width=bump(x,.019);
    const bow=y+.058+.005*(x/.023)**2;
    const lip=width*(bump(bow-.005,.0032)+bump(bow+.005,.0042));
    const corner=bump(x-.021,.005)*bump(y+.064,.007);
    const mouth=bump(bow,.0058)*(1-T.MathUtils.smoothstep(x,.014,.024));
    p.z+=.008*cheek-.003*hollow+.006*chin-.006*socket-.0022*fold;
    p.z+=.019*bridge+.015*tip+.012*wing-.002*nostril;
    p.z+=.006*bump(x,.023)*bump(y+.057,.019)+.004*lip-.005*mouth-.002*corner;
    p.z-=.002*bump(x,.003)*bump(y+.046,.006);
    p.x*=1+.044*bump(y+.07,.016);
    // Warm cheeks and lips with self-shadow under the nose, visor and jaw.
    const shade=(1-.23*hollow-.29*fold-.34*corner-.16*socket)*(1-.96*nostril)*
      (1-.32*bump(y+.039,.006)*bump(x,.02))*(1-.98*mouth);
    r=shade*(1+.2*cheek-.19*lip);
    g=shade*(1-.14*cheek-.57*lip);
    b=shade*(1-.05*cheek-.43*lip);
   }
   const shade=.68+.32*bump(y+.046,.045);
   colors.push(shade*r,shade*g,shade*b);
 },56,2);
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
