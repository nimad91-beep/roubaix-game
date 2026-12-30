import assert from 'node:assert/strict';
import * as T from 'three';
import {celebration,festival,paintCell} from '../race/festa.js';
import {listen} from '../race/ringside.js';
import {fanRow} from '../race/supporters.js';
import {Race,modes} from '../race/sim.js';
const at=(s,l,h)=>({a:0,pos:new T.Vector3(-l,h,s)});
const counts=[];
for(const mode of modes){
 const r=new Race(mode,21),c=r.course;
 const scene=new T.Scene(),render=celebration(scene,{at},c);
 const confetti=scene.children[0];
 const d=x=>{r.pack[0].x=r.player.x=c.goal-x;render(r)};
 d(110);assert(!confetti.visible);
 d(35);assert(!confetti.visible);
 d(31);r.time+=2.1;d(8);assert(confetti.visible&&confetti.count>100);
 const data=confetti.instanceMatrix.array.slice();
 assert(data.every(Number.isFinite));
 d(8);assert.deepEqual(confetti.instanceMatrix.array,data);
 r.time+=15;d(0);assert(!confetti.visible);
 let n=0;
 for(let s=c.at(c.start);s<c.goal;s+=10){
  const i=paintCell(c,s);
  assert(i>=-1&&i<=7&&i===paintCell(c,s));
  if(i>=0)n++;
 }
 counts.push(n);
}
assert(counts[9]>200);
const {festoon}=festival(true,{elapsed:{value:0}});
assert.equal(festoon.attributes.position.count,108);
const fans=fanRow(at,32,4,1,0);
const fan=fans.find(f=>f.style==='bell');assert(fan);
const chunks=[{userData:{section:0,fans:[fan]}}];
const loud=listen(chunks,32,[32],0);
assert(loud.side>0&&loud.level>0);
assert(loud.level>listen(chunks,32,[],0).level);
assert.equal(listen(chunks,32,[32],1/(fan.rate*3.1)).beats.length,1);
assert.equal(listen(chunks,32,[32],1/(fan.rate*3.1)).beats.length,0);
assert.equal(listen(chunks,100,[32],3).level,0);
chunks[0].userData.lap=500;
assert(listen(chunks,532,[],3).level>0);
console.log('Finish trigger, paused matrices, crowd stereo, strike timing and route cells passed',counts);
import {salute} from '../race/festa.js';
import {createCyclist} from '../race/bike.js';
const leader={x:99},chaser={x:97},field={pack:[leader,chaser],course:{goal:100}};
assert.equal(salute(field,leader),0);
chaser.x=76;
assert.equal(salute(field,leader),1);
assert.equal(salute(field,chaser),0);
const model=createCyclist(0x219bd2,0xffffff);
for(let i=0;i<=100;i++){
 model.update(2,13,99,false,0,0,0,5,0,9,0,i/100);
 model.group.updateMatrixWorld(true);
 const [left,right]=model.grips.map(([g,h])=>[g.getWorldPosition(new T.Vector3()),h]);
 assert(right[0].distanceTo(right[1])<1e-6);
 if(i===100)console.log(left[0].toArray());
 if(i===100)assert(left[0].y>1.5);
}
