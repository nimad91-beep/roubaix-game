import assert from 'node:assert/strict';
import {Race,modes} from '../race/sim.js';
import {plan,order} from '../race/tactics.js';
const r=new Race(modes[0],21),p=r.player;
for(const job of ['lead','relay','send','']){
 order(r);r.tick(.04,{steer:1,pedal:true});
 const helper=r.pack.find(x=>x.bib===r.strategy.helper);
 if(job){
  assert(helper&&helper.team===p.team&&helper!==p);
  assert.equal(helper.job,job);
  assert(!p.sprint);
  if(job==='send')assert(helper.sprint);
 }else assert(!helper);
}
order(r);plan(r);
const first=r.pack.find(x=>x.bib===r.strategy.helper);
first.energy=1;r.time+=1;plan(r);
assert.notEqual(r.strategy.helper,first.bib);
const b=new Race(modes[3],21);
const leaders=b.pack.slice(0,2);
for(const leader of leaders)leader.x+=25;
plan(b);
assert.equal(b.strategy.count,2);
assert(leaders.some(x=>x.job==='pull'));
const chasers=b.pack.filter(x=>x.job==='chase');
assert(chasers.length&&chasers.every(x=>!leaders.some(y=>y.team===x.team)));
const turn=leaders.find(x=>x.job==='pull');
b.time=8;plan(b);
assert.notEqual(turn.job,'pull');
for(const leader of leaders)leader.x-=25;
b.time=11;plan(b);assert.equal(b.strategy.count,0);
assert(b.strategy.move);
b.time+=2;plan(b);assert(b.pack.some(x=>x.job==='cover'));
const race=new Race(modes[0],21);
let max=0,attacks=0;
for(let i=0;i<1800;i++){
 race.tick(.05,{pedal:true});
 max=Math.max(max,race.strategy.gap);
 attacks=race.strategy.attacks;
}
assert(max>6&&attacks>=1);
console.log({orders:4,attacks,largestBreakMetres:max,rotation:true,cover:true});
