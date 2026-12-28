// The 2024 roadbook places the bell 300 m past the gate, then a 500 m lap.
// Distances here are physical metres, even on compressed routes. Bearings are
// fitted to the Cyclingstage GPX (not surveyed radii). In Three's coordinates
// positive yaw points left and positive lane offset points right.
export const runIn=300,lap=500,bell=300;
const pi=Math.PI;
const saturate=x=>Math.min(1,Math.max(0,x));
function blend(x){x=saturate(x);return x*x*(3-2*x)}

// Integrate a constant-radius turn with four-metre clothoid-like easements.
function arc(d,start,end){
 const length=end-start,t=saturate((d-start)/length)*length,e=4;
 if(t<e)return t*t/(2*e*(length-e));
 if(t>length-e)return 1-(length-t)**2/(2*e*(length-e));
 return (t-e/2)/(length-e);
}
export function approachHeading(d,trackYaw){
 // Turn off the avenue, ride a short fenced chute, turn right onto the
 // back straight. The approach is nearly opposite the race direction.
 return trackYaw+pi/180*(178-94*arc(d,-67,-42)-84*arc(d,-23,0));
}
export function approachBlend(d){return blend((d+98)/27)}
export function gateSpeed(d){
 // Riders brake for the pair of tight bends, then accelerate on concrete.
 // The cap tends continuously to the entry speed as the first apex nears.
 return d>=0?Infinity:Math.sqrt(7.6**2+4.3*Math.max(0,-d-67));
}
export function bend(d){
 const p=((d+24)%250+250)%250;
 return saturate((85-Math.abs(p-175))/20)+saturate((10-p)/20);
}
export function banking(d){
 if(d<0)return 0;
 // Level apron at the opening. The banking on the far lap must be
 // identical, including along the straight where the riders first merge.
 const p=d%lap;
 return (.051+.216*bend(d))*blend((p-4)/21)*blend((lap-p-27)/20);
}
