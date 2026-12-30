// Display gearing only. Torque, terrain and energy remain the race model's
// responsibility. Measure wheel spin from actual, collision-limited travel.
export const cogs=[32,28,24,21,18,16,14,12];
export const teeth=48,pitch=.0127,tau=2*Math.PI;
export const radius=n=>n*pitch/tau;
export const chainLine=i=>.012+i*.0049;
export function cadence(r,pedal,travel,dt){
 const spin=travel/.35;
 if(r.crank==null)r.crank=(r.x*.69+r.bib)%tau;
 if(r.gear==null)r.gear=5;
 if(r.hub==null)r.hub=r.crank*teeth/cogs[r.gear];
 if(!pedal||spin<=0)return;
 const target=(r.sprint?12.4:9.55)+.35*Math.sin(r.bib)-r.stand*(r.sprint?0:1.55)-r.fatigue*.74;
 const desired=target*dt*teeth/spin;
 // Hysteresis across the midpoint of each pair of neighbouring sprockets.
 const i=r.gear;
 if(i>0&&desired>(cogs[i-1]+cogs[i])*.53)r.gear--;
 if(i<cogs.length-1&&desired<(cogs[i]+cogs[i+1])*.47)r.gear++;
 const advance=Math.min(spin*cogs[r.gear]/teeth,dt*target*1.14);
 r.crank=(r.crank+advance)%tau;
 r.hub+=advance*teeth/cogs[r.gear];
}
