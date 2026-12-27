import * as T from 'three';

// Static parts on a shared pivot become one indexed surface. There is no
// per-frame mesh traversal or extra draw call for each bolt, spoke or seam.
const V=T.Vector3, TAU=2*Math.PI;
export class Parts {
 constructor(){
  this.p=[];this.n=[];this.c=[];this.uv=[];this.i=[];
 }
 add(point,normal,color,u=0,v=0){
  this.p.push(point.x,point.y,point.z);
  this.n.push(normal.x,normal.y,normal.z);
  this.c.push(color.r,color.g,color.b);this.uv.push(u,v);
 }
 // Closed cross-sections swept along a path. Keep a stable side vector,
 // including on curved levers, rather than following the Frenet frame.
 // Entries are [x,y,z,half-width,half-depth?,brightness?].
 sweep(points,paint,n=8,side=[1,0,0]){
  const path=points.map(p=>new V(...p)),axis=new V(),a=new V(...side),b=new V(),normal=new V(),point=new V();
  const color=new T.Color(paint),tint=new T.Color();
  for(let k=0;k<path.length;k++){
   axis.subVectors(path[Math.min(k+1,path.length-1)],path[Math.max(0,k-1)]).normalize();
   if(Math.abs(a.dot(axis))>.99)a.set(0,Math.abs(axis.y)<.8?1:0,Math.abs(axis.y)<.8?0:1);
   b.crossVectors(axis,a).normalize();
   a.crossVectors(b,axis);
   const [, , ,w,d=w,light=1]=points[k],start=this.p.length/3;
   tint.copy(color).multiplyScalar(light);
   for(let j=0;j<n;j++){
    const angle=TAU*j/n,x=Math.cos(angle),y=Math.sin(angle);
    point.copy(path[k]).addScaledVector(a,w*x).addScaledVector(b,d*y);
    normal.copy(a).multiplyScalar(d*x).addScaledVector(b,w*y).normalize();
    this.add(point,normal,tint,j/n,k/(path.length-1));
    const i=start+j,q=start+(j+1)%n;
    if(k)this.i.push(i-n,q-n,i,i,q-n,q);
   }
  }
  return this;
 }
 rod(start,end,r,paint,n=6){
  return this.sweep([[...start,r],[...end,r]],paint,n);
 }
 // Turned bicycle parts have their axis along X. Each point of the
 // radial section specifies axial position, radius and colour.
 turn(origin,section,n=16){
  const [x,y,z]=origin,point=new V(),normal=new V();
  for(let j=0;j<section.length;j++){
   const [dx,r,paint]=section[j],col=new T.Color(paint);
   const before=section[Math.max(0,j-1)],after=section[Math.min(section.length-1,j+1)];
   const dr=after[1]-before[1],da=after[0]-before[0],start=this.p.length/3;
   for(let i=0;i<n;i++){
    const angle=i*TAU/n,c=Math.cos(angle),s=Math.sin(angle);
    point.set(x+dx,y+r*c,z+r*s);
    normal.set(-dr,da*c,da*s).normalize();
    this.add(point,normal,col,i/n,j/(section.length-1));
    const k=start+i,q=start+(i+1)%n;
    if(j)this.i.push(k-n,q-n,k,k,q-n,q);
   }
  }
  return this;
 }
 // Transformed primitives retain their own normals, including hard edges.
 append(g,paint,pos=[0,0,0],scale=[1,1,1],angles=[0,0,0]){
  const {position,normal,uv,color}=g.attributes;
  const start=this.p.length/3,point=new V(),dir=new V();
  const rot=new T.Quaternion().setFromEuler(new T.Euler(...angles,'YXZ'));
  const axes=new V(...scale),offset=new V(...pos),base=new T.Color(paint),tint=new T.Color();
  for(let j=0;j<position.count;j++){
   point.fromBufferAttribute(position,j).multiply(axes).applyQuaternion(rot).add(offset);
   dir.fromBufferAttribute(normal,j).divide(axes).applyQuaternion(rot).normalize();
   if(color)tint.fromBufferAttribute(color,j).multiply(base);else tint.copy(base);
   this.add(point,dir,tint,uv?.getX(j)||0,uv?.getY(j)||0);
  }
  for(const i of g.index.array)this.i.push(start+i);
  return this;
 }
 ellipsoid(pos,scale,paint,angles,n=10){
  return this.append(new T.SphereGeometry(1,n,Math.ceil(n*.6)),paint,pos,scale,angles);
 }
 geometry(){
  const g=new T.BufferGeometry();
  for(const [name,values,n] of [['position',this.p,3],['normal',this.n,3],['color',this.c,3],['uv',this.uv,2]]){
   g.setAttribute(name,new T.Float32BufferAttribute(values,n));
  }
  g.setIndex(this.i);
  return g;
 }
}

export function assembled(parent,geometry,mat,shadow=true){
 const mesh=new T.Mesh(geometry instanceof Parts?geometry.geometry():geometry,mat);
 mesh.castShadow=shadow;
 parent.add(mesh);
 return mesh;
}
export function finishType(surface,options={}){
 const m=new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,...options});
 m.userData.surface=surface;
 return m;
}
