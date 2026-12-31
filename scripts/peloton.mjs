import assert from 'node:assert/strict';
import {Race,modes} from '../race/sim.js';
import {plan} from '../race/tactics.js';
const race=new Race(modes[0],21);
const {pack,strategy:d}=race;
for(const r of pack.slice(0,20))r.x+=18;
plan(race);
assert.equal(d.count,0);
assert.equal(d.splitSize,20);
assert(pack.some(r=>r.job==='bridge'&&r.drive>0));
assert(!race.player.job);
for(const gap of [5,3]){
 const delta=gap-(pack[19].x-pack[20].x);
 for(const r of pack.slice(0,20))r.x+=delta;
 race.time++;plan(race);
 assert.equal(d.splitSize,gap===5?20:0);
}
assert(!pack.some(r=>r.job==='bridge'));
