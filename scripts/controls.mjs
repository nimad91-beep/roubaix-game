import assert from 'node:assert/strict';
import {read} from '../race/controls.js';
import {conditions} from '../race/weather.js';
const pad=(index=-1,x=0,value=1)=>({axes:[x,0],buttons:Array.from({length:17},(_,j)=>({pressed:j===index&&value===1,value:j===index?value:0}))});
assert.equal(read(null).steer,0);
assert.equal(read(pad(-1,.11)).steer,0);
assert.equal(read(pad(-1,1)).steer,1);
assert.equal(read(pad(-1,-1)).steer,-1);
assert.equal(read(pad(14)).steer,-1);
assert.equal(read(pad(15)).steer,1);
assert(read(pad(0)).sprint);
for(const button of [1,6,13])assert(read(pad(button)).brake);
for(const button of [7,12])assert(read(pad(button)).pedal);
assert(read(pad(7,0,.24)).pedal);
assert(!read(pad(7,0,.04)).pedal);
for(const [i,name] of [[2,'X'],[3,'Y'],[9,'Menu'],[4,'LB'],[5,'RB']])assert(read(pad(i)).held.has(name));
for(const mode of ['dynamic','cloudy','rain','sun','morning','gold','day','dusk']){
 let prev=conditions(mode,0);
 for(let i=1;i<=2400;i++){
  const w=conditions(mode,i/10);
  for(const key of ['rain','light','wet','cloud']){
   assert(w[key]>=0&&w[key]<=1);assert(Math.abs(prev[key]-w[key])<.025);
  }
  prev=w;
 }
}
assert(conditions('dynamic',45).rain>.95);
assert.equal(conditions('dynamic',79).rain,0);
assert(conditions('dynamic',79).wet>.8);
assert.equal(conditions('dynamic',112).wet,0);
console.log('Controller inputs and weather transitions passed.');
for(const i of [4,5])assert(!read(pad(i),i).sprint);
assert(!read(pad(1)).sprint);
assert(read(pad(1),1).sprint);
assert(!read(pad(1),1).brake);
assert(read(pad(16),16).sprint);
const both=pad(0);
both.buttons[7]={pressed:true,value:1};
assert(read(both).pedal&&read(both).sprint);
for(const button of [3,7]){
 for(const sign of [-1,1]){
  const stick=read(pad(button,sign));
  assert(stick.pedal&&!stick.brake&&!stick.sprint&&stick.steer===sign);
  const digital=pad(button);
  digital.buttons[sign<0?14:15]={pressed:true,value:1};
  assert(read(digital).pedal&&read(digital).steer===sign);
 }
}
assert(!read(pad(3),3).pedal);
assert(read(pad(3),3).sprint);
