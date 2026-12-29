import assert from 'node:assert/strict';
import {standard,terrain,wind,wakeOffset,fatigue} from '../race/handling.js';
import {Race,modes,shelter} from '../race/sim.js';
const k=standard(),lane=(x,w,kit=k,stars=5)=>terrain(x,2,stars,w,kit);
assert(!k.failures);
assert(lane(2,0).gain>lane(0,0).gain&&lane(2,1).gain<lane(0,1).gain);
assert(lane(2,1).grip<lane(2,0).grip&&lane(2,1).risk>lane(0,1).risk);
const soft={width:36,pressure:3};
assert(lane(1,0,soft).rough<lane(1,0).rough&&lane(0,0,soft,0).gain<lane(0,0,k,0).gain);
assert(fatigue(.6,1,false,1,.9,.4,8)<fatigue(.6,1,false,1,0,.4,8));
for(const w of [-5,5]){
 const x=wakeOffset(3,w,13);
 assert(Math.sign(x)===Math.sign(w)&&shelter(3,0)>shelter(3,x));
}
const r=new Race(modes[0],21),p=r.player;
p.limit=0;r.tick(.04,{});assert(!p.repair);
r.setup.failures=true;r.tick(.04,{});assert(p.repair>0&&p.faults===1);
r.tick(.04,{sprint:true});assert(!p.sprint);
for(let i=0;i<230;i++)r.tick(.04,{});
assert(p.repair<r.time&&p.v>0);
console.log('Wind, line, equipment, fatigue, failure opt-in and repair passed');
