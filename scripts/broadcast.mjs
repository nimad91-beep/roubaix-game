import assert from 'node:assert/strict';
import {Race,modes} from '../race/sim.js';
import {radio,podium,replayFrame} from '../race/broadcast.js';
const r=new Race(modes[1],21),p=r.player,report=radio(),calls=[];
const cue=m=>calls.push(m);
let measured=false;
while(!p.done&&r.time<150){
 r.tick(.05,{pedal:true,sprint:r.course.goal-p.x<180});
 if(report(r,cue).split)measured=true;
}
assert(p.done&&r.stats.sprint>0&&r.stats.top>13&&measured);
assert(calls.some(m=>m.includes('Final sprint')));
const start=r.film[0].time,end=r.film.at(-1).time;
assert(end-start>=7.9&&end-start<8.2);
let last=-Infinity;
for(let time=start;time<end;time+=.017){
 const frame=replayFrame(r,time);
 assert(frame.player.x>=last&&frame.pack.includes(frame.player));
 last=frame.player.x;
 assert(frame.pack.every(x=>Number.isFinite(x.crank)&&Number.isFinite(x.lane)));
}
assert.equal(replayFrame(r,end).player.x,p.x);
const win=new Race(modes[1],21);
win.pack=[win.player,...win.pack.slice(0,3)];
for(const [i,x] of win.pack.entries()){
 x.x=win.course.goal-1-i*3;x.m=win.course.metres(x.x);
}
while(!win.player.done)win.tick(.05,{sprint:true});
assert.equal(win.results.length,1);
const time=win.time,finish=podium(win);
assert.equal(finish.length,3);assert.equal(finish[0].bib,21);
assert.equal(win.results.length,1);assert.equal(win.time,time);
console.log('Time split, final call, stats, replay interpolation and immutable podium passed');
const feed=radio(),group=new Race(modes[0],21);
group.strategy.count=2;group.strategy.gap=12;
let out;
for(let i=0;i<20;i++){
 group.time=i/10;
 for(let j=0;j<3;j++)group.pack[j].x=i+[16,12,0][j];
 out=feed(group,()=>{});
}
assert.equal(out.group,'+1.2 s');
console.log('Break-to-chase crossing times passed');
