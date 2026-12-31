import {commonTeams,readCup,classify,standings,stages} from '../race/cup.js';
import {catalog} from '../race/catalog.js';
import {Race,modes} from '../race/sim.js';
import assert from 'node:assert/strict';
const teams=commonTeams(catalog().races);
assert.equal(teams.length,21);
let state={rounds:[],team:teams[0]};
globalThis.localStorage={getItem:()=>JSON.stringify(state)};
for(const m of stages){
 const r=new Race(modes[m],1);
 r.results=[r.pack.find(x=>x.team.name===state.team)];
 state.rounds.push(classify(r,teams));
 assert.equal(readCup(teams).rounds.length,state.rounds.length);
}
assert.equal(standings(state.rounds,teams)[0].total,75);
assert.equal(standings([['a','b'],['b','a']],['a','b'])[0].name,'b');
state.rounds=[[]];assert.equal(readCup(teams).rounds.length,0);
