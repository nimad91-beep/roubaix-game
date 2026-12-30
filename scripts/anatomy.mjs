import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {createCyclist} from '../race/bike.js';
const rider=createCyclist(0x2299ff,0xff9933);
const world=(node,p)=>node.localToWorld(p.clone());
let error=0,poses=0;
function near(actual,expected){
 const deviation=Math.abs(actual-expected);
 error=Math.max(error,deviation);
 assert(deviation<1e-6,`${deviation} metres`);
}
for(const stand of [0,.5,1])for(const salute of [0,.5,1]){
 const previous=new Map();
 for(let i=0;i<72;i++){
  const angle=i*Math.PI/36;
  rider.update(angle,14,i*.15,stand>0,4,stand,.66,5,undefined,i/72,.03,salute);
  rider.group.updateMatrixWorld(true);
  for(const [index,arm] of rider.arms.entries()){
   const {upper,lower,shoulder,elbow,hand,humerus,reach}=arm;
   const a=world(upper,shoulder),b=world(upper,elbow),c=world(lower,hand);
   near(b.distanceTo(world(lower,elbow)),0);
   near(a.distanceTo(b),humerus);
   near(b.distanceTo(c),reach);
   near(c.distanceTo(rider.grips[index][0].getWorldPosition(new Vector3())),0);
  }
  for(const {upperLeg,lowerLeg} of rider.legs)for(const mesh of [upperLeg,lowerLeg]){
   if(previous.has(mesh))assert(mesh.quaternion.angleTo(previous.get(mesh))<.32);
   previous.set(mesh,mesh.quaternion.clone());
  }
  poses++;
 }
}
rider.update(1.6,14,0,false,2,0,0,5,0,0,0,0,false);
for(const {upperLeg} of rider.legs)assert.equal(upperLeg.scale.x,1);
console.log({poses,maxErrorMetres:error});
