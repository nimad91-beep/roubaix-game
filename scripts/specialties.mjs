import assert from 'node:assert/strict';
import {Race,modes} from '../race/sim.js';
import {paris,ronde} from '../race/events.js';
import {sanremo,cipressa,church} from '../race/poggio.js';
import {ascentRating,specialty} from '../race/specialties.js';

const roles=new Set(['Sprinter','Climber','Puncheur','Classics','All-rounder','Rouleur']);
for(const event of [paris,ronde,sanremo]){
 assert.deepEqual(new Set(event.field.map(r=>r.type)),roles);
 for(const r of event.field){
  assert.notEqual(specialty(r.name),specialty('Unknown rider'),r.name);
  for(const k of ['climb','punch','kick','stones','stamina']){
   assert.equal(r[k],specialty(r.name)[k],r.name);
   assert(Number.isInteger(r[k])&&r[k]>0&&r[k]<=10);
  }
 }
}
assert.deepEqual(specialty('Tadej Pogacar'),specialty('Tadej Pogačar'));
assert.deepEqual(specialty('Matej Mohoric'),specialty('Matej Mohorič'));
assert.notDeepEqual(specialty('Mads Pedersen'),specialty('Casper Pedersen'));
const julian=specialty('Julian Alaphilippe');
assert.equal(ascentRating(julian,{hill:true,start:3000},3400),julian.punch);
assert.equal(ascentRating(julian,{hill:true,start:3000},5100),julian.climb);

// Compare actual terrain with identical kits and weather, no traffic,
// tactics or drafting. Swap the rider between the player and the AI.
function ride(index,name,start,end,sprint=false,ai=false){
 const mode=modes[index],event=mode[4]||paris;
 const bib=event.field.find(r=>r.name===name).bib;
 const race=new Race(mode,bib,true),r=race.player;
 race.weather='sun';race.pack=[r];race.strategy.next=Infinity;
 Object.assign(r,{m:start,x:race.course.at(start),lane:0,drive:0,kit:race.setup});
 if(ai)race.player={...r,team:{}};
 let top=0;
 while(r.m<end&&race.time<1000){
  race.tick(.05,{sprint},true);
  top=Math.max(top,r.v);
 }
 assert(r.m>=end,name);
 return {energy:+r.energy.toFixed(2),seconds:+race.time.toFixed(2),kmh:+(top*3.6).toFixed(2)};
}
const mads='Mads Pedersen',milan='Jonathan Milan',pog='Tadej Pogačar';
for(const ai of [false,true]){
 const flat=name=>ride(1,name,paris.finish-150,paris.finish,true,ai);
 const short=name=>ride(7,name,225600,226200,false,ai);
 const long=name=>ride(10,name,cipressa,church,false,ai);
 const sprint=[milan,mads,'Tom Pidcock'].map(flat);
 const hill=[mads,'Julian Alaphilippe','Tim Merlier'].map(short);
 const climb=[pog,mads,milan].map(long);
 console.log({ai,sprint,hill,climb});
 assert(sprint[0].seconds<sprint[1].seconds&&sprint[1].seconds<sprint[2].seconds);
 assert(sprint[0].kmh-sprint[2].kmh>4);
 assert(Math.max(hill[0].seconds,hill[1].seconds)<hill[2].seconds*.92);
 assert(hill[0].energy>hill[2].energy+10&&hill[2].energy>10);
 assert(climb[0].energy>climb[1].energy&&climb[1].energy>climb[2].energy+5);
 assert(climb[0].seconds<climb[1].seconds*.98&&climb[1].seconds<climb[2].seconds*.96);
}
