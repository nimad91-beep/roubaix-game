import assert from 'node:assert/strict';
import {sanremo as s,foot,summit,aurelia,finish,bendSpeed,profile} from '../race/poggio.js';
import {Race,modes,Course} from '../race/sim.js';
globalThis.Image=class{decode(){}};
const {path}=await import('../race/world.js');
const mode=modes.find(m=>m[4]===s);
const c=new Course(mode),at=path(c);
assert.equal(s.field.length,175);
assert.equal(new Set(s.field.map(r=>r.bib)).size,175);
assert.equal(c.goal-c.at(foot),9300);
for(const [m,z] of [[foot,24],[foot+500,46],[foot+1000,71],[foot+2050,113],[summit,160],[283000,128],[284000,80],[285000,31],[aurelia,11],[287000,9],[finish,5]]){
 assert(Math.abs(at(m).pos.y-z)<1e-7);
}
let error=0,max=-1,min=1,rise=0;
for(let m=foot;m<finish;m++){
 const a=at(m),b=at(m+1),grade=b.pos.y-a.pos.y;
 const len=Math.hypot(a.pos.x-b.pos.x,a.pos.z-b.pos.z);
 error=Math.max(error,Math.abs(a.pos.y-s.altitude(m)));
 if(m<summit)rise+=grade;
 min=Math.min(min,grade);max=Math.max(max,grade);
 assert(Math.abs(grade-s.slope(m))<1e-7&&Math.abs(len-1)<1e-6);
 assert(Math.abs(a.a+s.heading(m))<1e-7);
 assert(bendSpeed(m,1)<bendSpeed(m,0));
}
assert(error<1e-6&&Math.abs(max-.08)<1e-6&&Math.abs(rise-136)<1e-6);
console.log({metres:9300,rise,max,min,error});
for(const weather of ['sun','rain']){
 const race=new Race(mode,111),p=race.player;
 race.weather=weather;let top=0,climb=0,down=0;
 while(!p.done&&race.time<1300){
  race.tick(.05,{pedal:true,sprint:finish-p.x<165});
  if(p.m>summit&&!climb)climb=race.time;
  if(p.m>aurelia&&!down)down=race.time-climb;
  if(p.m>=summit&&p.m<aurelia)top=Math.max(top,p.v);
 }
 assert(p.done&&race.results[race.place-1]===p);
 assert(race.pack.every(r=>Number.isFinite(r.v)&&r.v>=0));
 console.log({weather,climb,down,top:top*3.6,finish:p.done,place:race.place});
}
