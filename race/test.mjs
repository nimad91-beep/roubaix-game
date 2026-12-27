import assert from 'node:assert/strict';
import {field,teams} from './field.js';
import {Course,Race,modes,shelter} from './sim.js';
import {SECTORS,sector,finish} from './course.js';
assert.equal(new Set(field.map(r=>r.bib)).size,172);
assert.equal(teams.filter(t=>t.world).length,18);
assert.equal(new Set(SECTORS.map(s=>s.num)).size,29);
assert.equal(SECTORS.reduce((n,s)=>n+s.end-s.start,0),55700);
assert.equal(sector(164400).num,19);
assert.equal(shelter(2,0),1);
assert.equal(shelter(2,1),0);
for(const mode of modes){
 const c=new Course(mode);
 for(let m=0;m<=c.event.finish;m+=100)assert.ok(Math.abs(c.metres(c.at(m))-m)<.00001);
 if(mode[0].includes('real')&&!process.env.LONG)continue;
 const race=new Race(mode,mode[4]?131:21);
 while(!race.player.done&&race.time<30000)
  race.tick(.05,{sprint:c.goal-race.player.x<180});
 assert.ok(race.player.done);
 assert.equal(race.results[race.place-1],race.player);
 assert.ok(race.pack.every(r=>isFinite(r.x)&&Number.isFinite(r.lane)&&r.energy>=0&&r.energy<=100));
 console.log(c.title,Math.round(race.time),'s, place',race.place);
}

// A freewheel must allow the bike to travel without dragging the pedals around.
const coast=new Race(modes[1],21,false);
coast.tick(.04,{steer:0,pedal:true});
const {x,crank}=coast.player;
coast.tick(.04,{steer:0,pedal:false});
assert(coast.player.x>x);
assert.equal(coast.player.crank,crank);
coast.tick(.04,{steer:0,sprint:true});
assert.notEqual(coast.player.crank,crank);
assert(coast.player.kickLeft<100);
