import * as T from 'three';

// Only above-ground scenery and the small cycling rigs occupy layer 1.
// Empty texels carry sky coverage in alpha. The wet film combines this
// buffer with the same panorama and solar direction as the main camera.
export function needsMirror(compatibility,compact,wetness){
 return !compatibility&&(!compact||wetness>.04);
}
export function roadMirror(renderer){
 const eye=new T.PerspectiveCamera(),up=new T.Vector3(),forward=new T.Vector3();
 const n=new T.Vector3(),toward=new T.Vector3(),side=new T.Vector3();
 const target=new T.WebGLRenderTarget(1,1,{
  generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,depthBuffer:true
 });
 target.texture.name='Road reflections';
 eye.layers.set(1);
 const clip=new T.Plane(),v=new T.Vector4(),q=new T.Vector4();
 const clearColor=new T.Color();
 function reflect(scene,camera,world,s,compact,ultra=false,enabled=true,deck=false){
  const u=world.climate,at=world.at;
  // Tangent fit centred on the first wheels in the camera's foreground.
  // This follows slope and banking, unlike a fixed horizontal water plane.
  const pivot=at(s+2).pos;
  forward.subVectors(at(s+6).pos,at(s-2).pos);
  side.subVectors(at(s+2,1).pos,at(s+2,-1).pos);
  n.crossVectors(side,forward).normalize();
  u.roadUp.value.copy(n);
  if(!enabled){
   u.reflectionMap.value=null;
   u.reflectionVP.value.elements.fill(0);
   return;
  }
  const w=deck?Math.min(480,Math.max(320,renderer.domElement.width*.5|0)):u.extreme.value?Math.min(960,Math.max(480,renderer.domElement.width*.5|0)):compact?320:ultra?Math.min(960,Math.max(512,renderer.domElement.width*.5|0)):576,h=Math.max(96,Math.round(w/camera.aspect));
  target.setSize(w,h);
  u.reflectionMap.value=target.texture;
  eye.position.copy(camera.position).sub(pivot).reflect(n).add(pivot);
  camera.getWorldDirection(toward).reflect(n).add(eye.position);
  up.set(0,1,0).applyQuaternion(camera.quaternion).reflect(n);
  eye.up.copy(up);eye.lookAt(toward);
  eye.aspect=camera.aspect;eye.fov=camera.fov;eye.near=.08;eye.far=compact||deck?72:u.extreme.value?128:100;
  eye.updateProjectionMatrix();eye.updateMatrixWorld();
  // Oblique near plane (Lengyel) clips the underside of curbs, embedded
  // trunks and scenery on descending roads before they can leak through.
  clip.setFromNormalAndCoplanarPoint(n,pivot);clip.constant+=.07;
  clip.applyMatrix4(eye.matrixWorldInverse);
  v.set(clip.normal.x,clip.normal.y,clip.normal.z,clip.constant);
  const a=eye.projectionMatrix.elements;
  q.set(Math.sign(v.x)/a[0],Math.sign(v.y)/a[5],-1,(1+a[10])/a[14]);
  const dot=v.dot(q);
  if(dot>1e-4){
   v.multiplyScalar(2/dot);
   a[2]=v.x;a[6]=v.y;a[10]=v.z+1;a[14]=v.w;
  }
  u.reflectionVP.value.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse);
  const saved=renderer.getRenderTarget(),alpha=renderer.getClearAlpha(),auto=renderer.shadowMap.autoUpdate;
  renderer.getClearColor(clearColor);
  try{
   renderer.shadowMap.autoUpdate=false;
   renderer.setClearColor(0,0);
   renderer.setRenderTarget(target);renderer.render(scene,eye);
  }finally{
   renderer.setRenderTarget(saved);renderer.setClearColor(clearColor,alpha);
   renderer.shadowMap.autoUpdate=auto;
  }
 }
 return reflect;
}
