import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {Race,modes} from '../race/sim.js';

const medium=new Race(modes[9],111,true,'medium');
const easy=new Race(modes[9],111,true,'easy');
assert.equal(new Race(modes[9],111).difficulty,'medium');
assert.equal(new Race(modes[9],111,true,'other').difficulty,'medium');
const near=(a,b)=>assert(Math.abs(a-b)<1e-8,`${a} vs ${b}`);
for(const race of [medium,easy]){
 race.weather='sun';
 race.player.energy=race.player.kickLeft=80;
}
for(let i=0;i<90;i++){
 for(const race of [medium,easy])race.tick(.04,{sprint:true});
 for(const key of ['energy','kickLeft']){
  near(80-easy.player[key],.85*(80-medium.player[key]));
  for(let j=0;j<medium.pack.length;j++){
   const a=medium.pack[j],b=easy.pack[j];
   assert.equal(a.bib,b.bib);
   if(a!==medium.player)assert.equal(a[key],b[key]);
  }
 }
}
for(const key of ['energy','kickLeft']){
 easy.player[key]=medium.player[key]=52;
}
for(const race of [medium,easy])race.tick(.04,{brake:true});
for(const key of ['energy','kickLeft'])near(easy.player[key],medium.player[key]);
for(const race of [easy,medium]){
 const p=race.player,points=race===easy?45:40;
 p.kickLeft=100;p.energy=100;
 assert.equal(race.useGel(),0);assert.equal(p.gels,1);
 p.kickLeft=100-points;p.energy=100-points;
 assert.equal(race.useGel(),points);assert.equal(p.kickLeft,100);assert.equal(p.energy,100);
 p.gels=2; // Simulate two feed stops for cooldown and depletion checks.
 p.kickLeft=80;p.energy=100;race.time=p.ready-.01;
 assert.equal(race.useGel(),0);assert.equal(p.gels,2);
 race.time=p.ready;assert.equal(race.useGel(),20);assert.equal(p.kickLeft,100);
 p.kickLeft=0;p.energy=30;race.time=p.ready;assert.equal(race.useGel(),points);assert.equal(p.energy,30+points);
 race.time=p.ready;assert.equal(race.useGel(),0);assert.equal(p.gels,0);
}
const durations=[];
for(const level of ['medium','easy']){
 const race=new Race(modes[5],21,false,level);
 race.pack=[race.player];
 while(race.player.kickLeft>1&&race.time<30)race.tick(.02,{sprint:true});
 durations.push(+race.time.toFixed(2));
}
// Both sprints end on a 20 ms simulation step.
assert(Math.abs(durations[1]*.85-durations[0])<=.02);
console.log({sprintSeconds:durations,playerOnly:true});
if(process.argv.includes('--compare-v25')){
 const src=execFileSync('git',['show','6d2a02b:race/sim.js'],{encoding:'utf8'})
  .replace(/from (['"])(\.\/[^'"]+)\1/g,(_,q,path)=>"from '"+new URL(path,new URL('../race/',import.meta.url)).href+"'");
 const before=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'));
 for(const [id,bib] of [[0,21],[7,21],[9,111]]){
  const prev=new before.Race(before.modes[id],bib),next=new Race(modes[id],bib);
  prev.weather=next.weather='rain';
  for(let i=0;i<440;i++){
   const input={pedal:true,sprint:i>15&&i<235,brake:i>320&&i<337,steer:Math.sin(.09*i)};
   prev.tick(.04,input);next.tick(.04,input);
   if(i===201)assert.equal(prev.useGel(),next.useGel());
   if(i%20===19)for(const [j,r] of next.pack.entries()){
    if(r===next.player)assert.equal(r.gels,prev.player.gels-2);
    for(const field of ['bib','energy','kickLeft','x','v','lane','draft','strain','sprint'])
     assert.equal(r[field],prev.pack[j][field],field);
   }
  }
  console.log(modes[id][0],'matches v25');
 }
}
