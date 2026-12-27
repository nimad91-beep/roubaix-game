import * as T from 'three';

// One two-metre movable crowd barrier. Local Z follows the road. Sweep
// rings along the bends so the highlight runs around each welded corner.
export function barrier(simple=false){
 const positions=[],normals=[],colors=[],indices=[];
 const V=T.Vector3;
 function tube(points,radius,shade=1,sides=simple?4:8){
  const path=points.map(p=>new V(...p));
  const axis=new V(),a=new V(),b=new V(),normal=new V();
  for(let i=0;i<path.length;i++){
   axis.subVectors(path[Math.min(i+1,path.length-1)],path[Math.max(0,i-1)]).normalize();
   a.set(Math.abs(axis.x)<.95?1:0,Math.abs(axis.x)<.95?0:1,0);
   b.crossVectors(axis,a).normalize();
   a.crossVectors(b,axis);
   const start=positions.length/3;
   for(let j=0;j<sides;j++){
    const u=j*Math.PI*2/sides;
    normal.copy(a).multiplyScalar(Math.cos(u)).addScaledVector(b,Math.sin(u));
    normals.push(...normal.toArray());
    positions.push(...normal.multiplyScalar(radius).add(path[i]).toArray());
    const light=shade*(.69+.31*Math.min(1,path[i].y*2));
    colors.push(light,light,light);
    const p=start+j,q=start+(j+1)%sides;
    if(i)indices.push(p-sides,q-sides,p,p,q-sides,q);
   }
  }
 }
 const hoop=[[0,.145,-.962]];
 for(const k of [-1,1]){
  const n=simple?1:5;
  for(let i=0;i<=n;i++){
   const angle=(k<0?i/n:1-i/n)*Math.PI/2;
   hoop.push([0,.956+.09*Math.sin(angle),k*(.872+.09*Math.cos(angle))]);
  }
 }
 hoop.push([0,.145,.962]);
 tube(hoop,.019);
 tube([[0,.155,-.966],[0,.155,.966]],.017);
 for(let i=-7;i<=7;i++){
  const z=i*.12;
  tube([[0,.155,z],[0,1.046,z]],.007,.82,simple?3:6);
 }
 for(const k of [-1,1]){
  const z=.962*k;
  tube([[-.31,.014,z],[0,.15,z],[.31,.014,z]],.019);
  if(simple)continue;
  for(const sign of [-1,1]){
   tube([[.235*sign,.048,z],[.322*sign,.009,z]],.021,.39);
  }
  for(const h of [.35,.83]){
   tube([[0,h-.024,z],[0,h+.024,z]],.022,.76);
   tube([[0,h,z],[0,h,k*1.005],[0,h-.038,k*1.005]],.008,.86);
  }
 }
 const g=new T.BufferGeometry();
 for(const [name,array] of [['position',positions],['normal',normals],['color',colors]])
  g.setAttribute(name,new T.Float32BufferAttribute(array,3));
 g.setIndex(indices);
 return g;
}

export function galvanized(){
 const m=new T.MeshStandardMaterial({color:0xc2c7ca,metalness:.22,roughness:.46,vertexColors:true});
 // Broad sky and dark ground reflections on the zinc tubing.
 m.customProgramCacheKey=()=>'zinc';
 m.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 r=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
   float sky=smoothstep(-.15,.22,r.y);
   outgoingLight=outgoingLight*(.59+.42*sky)+vec3(.17,.19,.22)*sky;
   #include <opaque_fragment>
  `);
 };
 return m;
}

// Sewn tricolour draped over the rail with a rolled upper fold.
export function bunting(palette){
 const p=[],indices=[],color=[];
 for(let stripe=0;stripe<3;stripe++){
  const base=new T.Color(palette[stripe]);
  for(let j=0;j<=14;j++){
   const t=j/14;
   for(let i=0;i<=12;i++){
    const u=(stripe+i/12)/3;
    const wave=Math.sin(u*39+t*.84)+.44*Math.sin(u*71-1.6*t);
    const fold=.021*wave*(.31+t);
    const over=j<2?.04*(2-j):0;
    p.push(.052+fold+.035*t-over,1.08-t*.86-.05*Math.sin(u*Math.PI)*t+(j===0?-.064:0),(u-.5)*1.62+.016*t*wave);
    const shade=(.95+wave*.116)*(j===14?.69:1);
    color.push(base.r*shade,base.g*shade,base.b*shade);
    const n=p.length/3-1;
    if(i&&j)indices.push(n-14,n-13,n,n-14,n,n-1);
   }
  }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));
 g.setAttribute('color',new T.Float32BufferAttribute(color,3));
 g.setIndex(indices);g.computeVertexNormals();return g;
}
