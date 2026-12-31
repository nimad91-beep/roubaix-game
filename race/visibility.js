import {Vector3,Frustum,Matrix4,Sphere} from 'three';

// A conservative test against the inscribed rectangle at the centre of
// solid box walls. The whole bounding sphere has to be behind one wall
// and inside all four planes from the eye to its edges.
export function visibility(){
 const eye=new Vector3(),local=new Vector3(),sphere=new Sphere();
 const frustum=new Frustum(),vp=new Matrix4(),walls=[];
 let hidden=0;
 function begin(camera,chunks){
  hidden=0;walls.length=0;
  eye.copy(camera.position);
  frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  for(const g of chunks.values())for(const w of g.userData.walls||[]){
   if(w.center.distanceToSquared(eye)>85**2||!frustum.intersectsSphere(w.bound))continue;
   w.eye.copy(eye).sub(w.center).applyQuaternion(w.inverse);
   if(Math.abs(w.eye.x)>1)walls.push(w);
  }
  return frustum;
 }
 function blocked(center,radius){
  for(const w of walls){
   const e=w.eye;
   local.copy(center).sub(w.center).applyQuaternion(w.inverse);
   if(e.x>0?local.x>=-radius:local.x<=radius)continue;
   const d=Math.abs(e.x-local.x),x=Math.abs(e.x);
   const y=Math.abs(e.x*local.y-local.x*e.y)+radius*Math.hypot(x,w.h+Math.abs(e.y));
   if(y>=w.h*d)continue;
   const z=Math.abs(e.x*local.z-local.x*e.z)+radius*Math.hypot(x,w.w+Math.abs(e.z));
   if(z<w.w*d){hidden++;return true}
  }
  return false;
 }
 function visible(center,radius){
  sphere.set(center,radius);
  return frustum.intersectsSphere(sphere)&&!blocked(center,radius);
 }
 return {begin,blocked,visible,get hidden(){return hidden}};
}
export function wall(center,rotation,height,width){
 const halfH=height*.48,halfW=width*.48;
 return {center:center.clone(),eye:new Vector3(),inverse:rotation.clone().invert(),
  h:halfH,w:halfW,bound:new Sphere(center.clone(),Math.hypot(halfH,halfW))};
}
