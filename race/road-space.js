import {runIn,lap} from './velodrome.js';

// Shared by the race camera and the placement pass.
export const pelotonAngle=.17,pelotonRadius=27;
const trailing=pelotonRadius*Math.cos(pelotonAngle),lateral=pelotonRadius*Math.sin(pelotonAngle);

// Neighbouring road sections can fold back into a field, especially in
// Express. Protect their actual positions, including sections which have
// not streamed in yet. The same seed then gives the same tree on a restart.
export function roadSpace(c,at){
 const ring=c.at(c.event.track);
 const first=Math.floor((Math.min(c.at(c.start),ring-runIn)-120)/40);
 const last=Math.ceil((c.goal+280)/40);
 const blocks=new Map(),neighbourhoods=new Map();
 function block(i){
  if(blocks.has(i))return blocks.get(i);
  const mid=at(40*i+20).pos,rows=[];
  let reach=0;
  for(let d=40*i;d<40*i+40;d+=2){
   const {pos:p}=at(d);
   // The peloton camera looks across the inside of a bend. Include the
   // chord from its trailing, off-centre eye to the road ahead.
   // Keep the entire crown outside the widest road plus space for
   // the peloton camera, wind and the samples between these rows.
   let high=6;
   for(const t of [.25,.5,.75]){
    const a=at(d-trailing*t,lateral).pos,b=at(d+trailing*(1-t)).pos;
    high=Math.max(high,1.9+Math.hypot(a.x+(b.x-a.x)*t-p.x,a.z+(b.z-a.z)*t-p.z));
   }
   const edge=Math.max(...[-1,0,1].map(j=>c.event.width(c.metres(d+j))))/2;
   reach=Math.max(reach,high);
   rows.push({d,x:p.x,z:p.z,edge,high});
  }
  const data={x:mid.x,z:mid.z,rows,reach};
  if(blocks.size>=72)blocks.delete(blocks.keys().next().value);
  blocks.set(i,data);
  return data;
 }
 function nearby(s){
  const n=Math.floor(s/40);
  if(neighbourhoods.has(n))return neighbourhoods.get(n);
  const all=[];
  // Twelve sections either way cover the eight ahead, the three behind
  // and a neighbour at a section boundary, independent of load order.
  let lo=n-12,hi=n+12;
  // The park and the retained entry street coexist with the entire oval.
  if(n*40+40>ring-650){
   lo=Math.min(lo,Math.floor((ring-620)/40));
   hi=Math.max(hi,Math.ceil((ring+lap)/40));
  }
  for(let j=Math.max(first,lo);j<=Math.min(last,hi);j++)all.push(block(j));
  if(neighbourhoods.size>=8)neighbourhoods.delete(neighbourhoods.keys().next().value);
  neighbourhoods.set(n,all);
  return all;
 }

 // Find the bisector between this road and the next arm of a bend.
 // Work in the horizontal plane so a taller parcel cannot bury a low road.
 function fieldLimit(s,k){
  const {pos:p,a}=at(s),nx=-k*Math.cos(a),nz=k*Math.sin(a);
  let length=140;
  for(const area of nearby(s)){
   const x=area.x-p.x,z=area.z-p.z;
   // Skip entire sections outside the circle tangent to this cross section.
   if((x-nx*length)**2+(z-nz*length)**2>(length+21)**2)continue;
   for(const q of area.rows){
    if(Math.abs(q.d-s)<20)continue;
    const dx=q.x-p.x,dz=q.z-p.z,across=dx*nx+dz*nz;
    if(across>0)length=Math.min(length,(dx*dx+dz*dz)/(2*across));
   }
  }
  // Let the two parcels overlap below their rolling edges. Without the
  // overlap, differences in ground height can leave daylight in a turn.
  return length+Math.max(0,Math.min(length*.36,length-7));
 }

 // Crown disks and oriented hedge strips include their maximum wind drift.
 // Move a whole plant (including its trunk) on the same side of the road.
 // Check the new spot again in case the field lies between two straights.
 function place(s,l,along,radius,span=0,yaw=0){
  const {pos:p,a}=at(s),sign=Math.sign(l),sin=Math.sin(a),cos=Math.cos(a);
  const nx=-sign*cos,nz=sign*sin;
  const ux=Math.cos(a+yaw),uz=-Math.sin(a+yaw),areas=nearby(s);
  const x=p.x+along*sin,z=p.z+along*cos;
  const start=Math.abs(l);
  let distance=start;
  for(let attempt=0;attempt<10;attempt++){
   const px=x+distance*nx,pz=z+distance*nz;
   let push=0;
   for(const area of areas){
    if((area.x-px)**2+(area.z-pz)**2>(21+area.reach+radius+span)**2)continue;
    for(const q of area.rows){
     const dx=px-q.x,dz=pz-q.z;
     const u=span?Math.max(-span,Math.min(span,dx*ux+dz*uz)):0;
     const rx=dx-ux*u,rz=dz-uz*u;
     const need=radius+(span?q.edge+.65:q.high);
     const gap=need*need-rx*rx-rz*rz;
     if(gap<=0)continue;
     // Solve for the outward intersection with this clearance boundary.
     const alongNormal=rx*nx+rz*nz;
     push=Math.max(push,Math.sqrt(alongNormal*alongNormal+gap)-alongNormal);
    }
   }
   if(!push)return sign*distance;
   distance+=push+.28+.46*Math.abs(Math.sin(.41*s+l));
   if(distance>start+32)return null;
  }
  return null;
 }
 return {fieldLimit,place};
}
