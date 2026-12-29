import {MathUtils} from 'three';
const {smoothstep,clamp}=MathUtils;

// Smooth offsets, never longitudinal progress. At a standstill the stones
// cannot shake the camera. Reset on a cut, restart, rewind or route jump.
export function director(){
 let prev;
 return (race,view,at)=>{
  const p=race.player,s=p.x,dt=race.time-(prev?.time??0);
  const cut=prev?.race!==race||prev.view!==view||dt<0||dt>.5||Math.abs(s-prev.x)>9;
  const follow=(key,value,hz)=>cut?value:prev[key]+(value-prev[key])*(1-Math.exp(-dt*hz));
  const lane=follow('lane',p.lane,view===1?17:8);
  const speed=follow('speed',p.v,3.8);
  const turn=follow('turn',clamp((at(s+9).a-at(s-3).a)/12,-.055,.055),6);
  const rough=follow('rough',p.rough??(race.course.event.sector(p.m)?.stars||0)/5,9);
  prev={race,view,time:race.time,x:s,lane,speed,turn,rough};
  const kick=rough*smoothstep(speed,1,14)*(view===1?1:view===0?.52:.16);
  const shake=kick*(.018*Math.sin(4.91*s)+.009*Math.sin(7.23*s+.6)+.006*Math.sin(2.17*s));
  const roll=kick*.003*Math.sin(3.63*s)-turn*(view===1?1.12:view===0?.43:.1);
  const zoom=(smoothstep(speed,5,19)-.5)*(view===1?10:view===0?8:4);
  return {lane,roll,shake,zoom,turn};
 };
}
