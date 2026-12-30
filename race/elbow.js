import {Vector3,Quaternion,Euler} from 'three';

// Solve in the rider's frame. Keep the glove on its hood. At the limit
// of reach the shoulder rolls towards the bar instead of scaling a limb.
export function armRig(shoulder,hand,root,upper,lower){
 const side=Math.sign(shoulder.x),humerus=.293,reach=.278;
 const socket=new Vector3(),joint=new Vector3(),axis=new Vector3(),bend=new Vector3();
 const q=new Quaternion(),rotation=new Euler(),offset=new Vector3();
 function solve(stand){
  axis.subVectors(hand,socket);
  const d=Math.min(axis.length(),humerus+reach-.002);
  axis.normalize();
  socket.copy(hand).addScaledVector(axis,-d);
  const along=(d*d+humerus*humerus-reach*reach)/(2*d);
  const rise=Math.sqrt(Math.max(0,humerus*humerus-along*along));
  bend.set(side*(.21+.19*stand),-.68,-.81).projectOnPlane(axis).normalize();
  joint.copy(socket).addScaledVector(axis,along).addScaledVector(bend,rise);
 }
 socket.copy(shoulder);
 solve(0);
 const elbow=joint.clone(),bindUpper=elbow.clone().sub(shoulder).normalize();
 const bindLower=hand.clone().sub(elbow).normalize();
 function aim(group,bind,anchor,target,end){
  group.quaternion.setFromUnitVectors(bind,offset.subVectors(end,target).normalize());
  group.position.copy(anchor).applyQuaternion(group.quaternion).negate().add(target);
 }
 function pose(spine,stand,salute){
  socket.copy(shoulder).applyQuaternion(spine.quaternion).add(spine.position);
  solve(stand);
  aim(upper,bindUpper,shoulder,socket,joint);
  aim(lower,bindLower,elbow,joint,hand);
  // A victory gesture lifts the complete chain around the shoulder.
  const wave=side<0?salute:0;
  q.setFromEuler(rotation.set(.87*wave,0,-2.63*wave,'ZXY'));
  root.quaternion.copy(q);
  root.position.copy(socket).applyQuaternion(q).negate().add(socket);
 }
 return {pose,elbow,upper,lower,shoulder,hand,humerus,reach};
}
