import {paris,ronde} from './events.js';
import {sanremo,foot,cipressa} from './poggio.js';
import {tourmalet,tourmaletFinal} from './tourmalet.js';
import {modes} from './sim.js';

// Keep route geometry and simulation code out of the web menu.
export function catalog(){
 const races=[paris,ronde,sanremo,tourmalet];
 return {
  foot,cipressa,tourmaletFinal,
  races:races.map(({teams,field})=>({
   teams:teams.map(({name,color,world,riders})=>({name,color,world,riders})),
   ratings:field.map(({stones,climb,stamina,kick,punch,type})=>[stones,climb,stamina,kick,punch,type])
  })),
  modes:modes.map(([name,start,,,event])=>[name,start,races.indexOf(event||paris)])
 };
}
