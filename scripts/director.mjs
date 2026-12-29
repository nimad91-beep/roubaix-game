import {director} from '../race/director.js';
import {Race,modes} from '../race/sim.js';
import assert from 'node:assert/strict';
const r=new Race(modes[0],21),p=r.player,at=x=>({a:x*.019});
const f=director();
p.m=164660;p.v=0;
const still=f(r,0,at);
assert.equal(still.shake,0);
p.v=18;p.lane+=1;r.time=.04;
const moving=f(r,0,at);
assert(moving.lane<p.lane&&moving.lane>still.lane);
for(let i=0;i<60;i++){r.time+=.025;p.x+=.45;f(r,0,at)}
const fast=f(r,0,at);
assert(fast.zoom>still.zoom+7&&fast.roll<0);
assert.deepEqual(fast,f(r,0,at));
assert.equal(f(r,1,at).lane,p.lane);
console.log('Damped speed, line, bend, pause and cuts passed');
