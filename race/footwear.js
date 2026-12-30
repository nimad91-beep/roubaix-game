import {Parts} from './parts.js';
import {loft} from './sculpt.js';

// Last cross-sections run from heel to toe. The ball of the foot is over
// the cleat, with lateral room for the toes, and a narrower ankle opening.
export function shoe(side){
 const stations=[
  [-.125,.008,.024],[-.12,.025,.048],[-.106,.033,.059],
  [-.081,.036,.059],[-.042,.037,.058],[-.01,.04,.055],
  [.022,.044,.038],[.059,.047,.022],[.093,.043,.015],
  [.117,.031,.011],[.13,.014,.006],[.132,.003,.001]
 ];
 const lift=z=>.016*Math.max(0,(z-.061)/.071)**2+.006*Math.exp(-(((z+.055)/.039)**2));
 const offset=(z,f)=>side*(.003*Math.cos(21*z)-.005*Math.max(0,z*7)-.005*f);
 const upper=loft(stations.map(([z,w,h])=>[z,w,.5*(h+.026),.5*(.026-h)-lift(z)]),
  (p,s,f)=>{
   p.x+=offset(p.y,f);
   // Supple heel cup, set-in tongue and vamp creases.
   p.z+=.002*Math.sin(p.y*227+s*4)*Math.exp(-(((p.y-.04)/.025)**2))*Math.max(0,-f);
   if(f>.4)p.z+=.008*f*(1-f);
  },20,2).rotateX(Math.PI*.5);
 const sole=loft(stations.map(([z,w])=>[z,w,.008,.024-lift(z)]),
  (p,s)=>{p.x+=offset(p.y,.62);p.z-=.002*s*s;},16,1).rotateX(Math.PI*.5);
 const out=new Parts().append(upper,0xf5f2ea).append(sole,0x272b30);
 out.ellipsoid([0,-.031,-.103],[.016,.005,.015],0x383731);
 // Two closure reels with crossed cables, instep strap and cleat.
 for(const [z,y,w] of [[-.015,.039,.037],[.035,.021,.039]]){
  const k=side;
  out.ellipsoid([k*w,y-.009,z],[.008,.012,.012],0x282e35,[0,0,k*.46]);
  out.ellipsoid([k*(w+.006),y-.006,z],[.005,.009,.009],0xc5c9ca,[0,0,k*.46],8);
  for(const s of [-1,1]){
   out.sweep([[k*w,y-.004,z,.001],[k*.014,y+.012,z+s*.007,.001],
      [-k*.012,y+.017,z+s*.011,.001],[-k*.032,y+.002,z+s*.012,.001]],0x787777,4);
  }
  out.ellipsoid([-.031*k,y,z],[.005,.005,.019],0xacb0b1,[0,0,-k*.68],8);
 }
 out.sweep([[0,-.033,.013,.012,.005],[0,-.035,.046,.023,.005],[0,-.034,.067,.017,.005]],0x242833,6);
 // Rear reflective tabs flanking the centre stitching.
 out.ellipsoid([-.001*side,.008,-.124],[.016,.015,.002],0x858b8a,[0,0,0],8);
 // Vented toe box and dark heel support, stitched to the white upper.
 for(let j=0;j<4;j++)for(let i=-2;i<=2;i++){
  const z=.059+.01*j,x=i*.009+.004;
  out.ellipsoid([x,.0226-.185*(z-.059)-i*i*.00096,z],[.0018,.001,.002],0x616570,undefined,5);
 }
 for(const k of [-1,1]){
  out.sweep([[.013*k,.005,-.121,.003,.009],[.034*k,.002,-.103,.003,.01],
    [.036*k,-.004,-.074,.003,.008],[.039*k,-.014,-.031,.002,.001]],0x313949,7);
  out.rod([.034*k,.008,-.099],[.037*k,.004,-.078],.0018,0xd4e1f4,5);
 }
 return out.geometry();
}
