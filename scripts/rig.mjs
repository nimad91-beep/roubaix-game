import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {createCyclist} from '../race/bike.js';
const rider=createCyclist(0x2299ff,0xff9933);
let triangles=0,worst=0;
rider.group.traverse(o=>{
 if(!o.isMesh)return;
 for(const attr of Object.values(o.geometry.attributes))assert(attr.array.every(Number.isFinite));
 triangles+=o.geometry.index.count/3;
});
for(const sprint of [false,true])for(let i=0;i<180;i++){
 const a=i*Math.PI/90;
 rider.group.rotation.set(.03,.32,Math.sin(a)*.075);
 rider.update(a,13,i*.5,sprint);
 rider.group.updateMatrixWorld(true);
 for(const [glove,hood] of rider.grips){
  const error=glove.getWorldPosition(new Vector3()).distanceTo(rider.group.localToWorld(hood.clone()));
  worst=Math.max(worst,error);assert(error<1e-6);
 }
 for(const [shoe,pedal] of rider.contacts){
  const cleat=shoe.localToWorld(new Vector3(0,-.039,.04));
  const error=cleat.distanceTo(pedal.getWorldPosition(new Vector3()));
  worst=Math.max(worst,error);assert(error<1e-6);
 }
}
console.log({triangles,pedalContacts:720,grips:720,worstErrorMetres:worst});
