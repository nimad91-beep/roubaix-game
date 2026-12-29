import assert from 'node:assert/strict';
import {Race,modes} from '../race/sim.js';
import {sanremo as c,features,coast,foot,church,cipressa,finish} from '../race/poggio.js';
for(const f of features)assert.equal(c.altitude(f.end),f.height);
let peak=0,low=0;
for(let m=coast;m<finish;m++){
 const v=c.slope(m);
 assert(Number.isFinite(v));
 peak=Math.max(peak,v);low=Math.min(low,v);
 assert(Math.abs(c.heading(m+1)-c.heading(m))<=.048001);
}
assert(Math.abs(peak-.09)<1e-6&&low>-.09);
assert.equal(c.altitude(church)-c.altitude(cipressa),234);
console.log({peak,low});
for(const bib of [161,111,2]){
 const race=new Race(modes[11],bib),p=race.player;
 race.weather='sun';race.strategy.seed=1.5;
 const points=[...features.map(f=>f.end),269600,foot,finish-200].filter(x=>x>p.m).sort((a,b)=>a-b);
 let regroup=0,split=false,shelter=false;
 console.log(p.name);
 while(!p.done&&race.time<6200){
  race.tick(.2,{pedal:p.m>cipressa&&p.m<church&&p.climb===10,sprint:finish-p.m<165});
  if(race.strategy.count)split=true;
  else if(split){regroup=Math.round(p.m);split=false}
  if(!shelter&&race.pack.some(r=>r.job==='shelter'))shelter=true;
  if(p.m>=points[0]){
   const f=race.pack[0],lead=f.x-p.x;
   console.log(points.shift(),Math.round(race.time),race.place,Math.round(lead),Math.round(p.energy),Math.round(p.kickLeft),race.pack.filter(r=>r.x>=f.x-35).length,regroup);
  }
 }
 assert(p.done&&race.pack.every(r=>Number.isFinite(r.v)));
 console.log('Result',race.place,Math.round(p.done),race.strategy.attacks,shelter);
}
