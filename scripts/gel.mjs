import assert from 'node:assert/strict';
import {Race,modes} from '../race/sim.js';
const race=new Race(modes[1],21),p=race.player;
assert.equal(race.useGel(),0);
assert.equal(p.gels,3);
p.kickLeft=90;
assert.equal(race.useGel(),10);
assert.equal(p.kickLeft,100);
p.kickLeft=0;
assert.equal(race.useGel(),0);
for(let count of [1,0]){
 race.time+=20;
 assert.equal(race.useGel(),40);
 assert.equal(p.gels,count);
}
race.time+=21;
assert.equal(race.useGel(),0);
assert.equal(p.energy,100);
console.log('Gel cap, lockout, depletion and endurance passed.');
