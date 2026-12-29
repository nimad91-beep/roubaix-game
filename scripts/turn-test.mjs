import assert from 'node:assert/strict';
import {Race} from '../race/sim.js';
import {sanremo,summit,aurelia,bendSpeed,warning,finish} from '../race/poggio.js';
let m=summit;
while(m<aurelia&&bendSpeed(m,0)>11)m++;
assert(m<aurelia);
const cue=warning(m-30,18,0);
assert(['Left','Right'].includes(cue.side)&&cue.speed<50);
for(const weather of ['sun','rain']){
 for(const [auto,brake] of [[true,false],[false,false],[false,true]]){
  const r=new Race(['bend',m,finish,1,sanremo],111,auto);
  const p=r.player;
  r.pack=[p];r.place=1;r.weather=weather;p.v=17;
  for(let i=0;i<10;i++)r.tick(.05,{pedal:true,brake});
  assert.equal(!!p.wideUntil,!auto&&!brake);
  assert(p.v<17&&p.v>=14.49);
  if(brake)assert(Math.abs(p.v-14.5)<1e-6);
  console.log(weather,auto,brake,p.v,p.wideUntil);
 }
}
