import assert from 'node:assert/strict';
import {Race,modes} from '../race/sim.js';

function solo(mode) {
 const race=new Race(mode,(mode[4]?.field[0].bib??21));
 race.pack=[race.player];
 return race;
}
function setPosition(race,x){
 const p=race.player;
 p.x=x;p.m=race.course.metres(x);p.v=11.5;
}
for(const mode of modes){
 const race=solo(mode),{player:p,course:c}=race;
 assert.equal(p.gels,1);
 assert.equal(race.stats.gelsUsed,0);
 assert.equal(race.useGel(),0);
 assert.equal(p.gels,1);
 const feeds=Math.floor((c.end-c.start)/20000);
 assert.equal(race.nextGel,feeds?20000:null);
 for(let i=1;i<=feeds;i++){
  const stop=c.start+i*20000;
  setPosition(race,c.at(stop)-.2);
  race.tick(.005,{pedal:true});
  assert.equal(p.gels,Math.min(3,i));
  race.tick(.04,{pedal:true});
  assert.equal(p.gels,Math.min(3,i+1));
  assert.equal(race.stats.gelsUsed,0);
  race.tick(.04,{pedal:true});
  assert.equal(p.gels,Math.min(3,i+1));
 }
 assert.equal(race.nextGel,null);
}

const race=solo(modes[4]),p=race.player;
p.kickLeft=90;p.energy=50;
assert.equal(race.useGel(),40);
assert.equal(p.kickLeft,100);
assert.equal(p.energy,90);
assert.equal(p.gels,0);
setPosition(race,race.course.at(20000)-.1);
race.tick(.04,{pedal:true});
assert.equal(p.gels,1);
p.kickLeft=0;p.energy=40;
assert.equal(race.useGel(),0); // Picking up a gel does not reset cooldown.
assert.equal(race.stats.gelsUsed,1);
race.time=p.ready;
assert.equal(race.useGel(),40);
assert.equal(p.kickLeft,40);
assert.equal(p.energy,80);
assert.equal(p.gels,0);
assert.equal(race.stats.gelsUsed,2);
race.time+=21;
assert.equal(race.useGel(),0);
// Gel also triggers when sprint is full but energy is low.
p.gels=1;p.kickLeft=100;p.energy=55;
assert.equal(race.useGel(),40);
assert.equal(p.energy,95);
assert.equal(p.kickLeft,100);
assert.equal(p.gels,0);
race.stats.gelsUsed=2;

// Resume after the first feed with no stock. Only the next crossing pays.
const resumed=solo(modes[4]);
Object.assign(resumed.player,{gels:p.gels,ready:p.ready});
Object.assign(resumed.stats,race.stats);
resumed.time=race.time;
setPosition(resumed,p.x);
resumed.tick(.04,{pedal:true});
assert.equal(resumed.player.gels,0);
setPosition(resumed,resumed.course.at(40000)-.1);
resumed.tick(.04,{pedal:true});
assert.equal(resumed.player.gels,1);
assert.equal(resumed.stats.gelsUsed,2);
console.log('Gel supply, all 12 routes, cooldown, stock, usage and resume passed.');
