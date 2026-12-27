// Riders sit at different heights over the hoods. The brief tuck is linked
// to effort and speed, independent of the frame's side-to-side rocking.
export function tuck(variant, speed, distance, sprint, angle){
 const cadence=Math.sin(angle*2-.5);
 const breath=Math.sin(distance*.37+variant*3);
 const effort=Math.max(0,Math.min(1,(speed-7)/9));
 return .052*Math.sin(variant*5.61)+.018*breath+.008*cadence+
    .039*effort+(sprint?.045:0)-.044;
}
