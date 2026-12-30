import {Race,modes,separation} from '../race/sim.js';
import assert from 'node:assert/strict';
const results=[];
for(const hz of [25,60])for(const [id,m,file,side] of [[5,110000,false,0],[0,164580,false,0],[9,281000,false,0],[7,225550,false,0],[5,110000,true,0],[9,281000,true,1],[0,164580,true,-1]]){
 const race=new Race(modes[id],id===9?111:21),team=race.pack;
 const p=race.player=team[0],x0=race.course.at(m);
 if(file)team.length=25;
 const dx=x0-p.x;
 for(const [i,r] of team.entries()){
  r.x=file?x0-i*2.35:r.x+dx;
  r.before=r.x;r.m=race.course.metres(r.x);
  const margin=race.course.event.width(r.m)/2-.30;
  r.lane=file?side*margin*.94:Math.max(-margin,Math.min(margin,r.lane));
 }
 p.lane=file?p.lane:0;race.place=1;race.weather='sun';
 let passed12=0,slow=0,stuck=0,first=0,overlaps=0;
 for(let j=0;j<38*hz;j++){
  race.tick(1/hz,{brake:true});
  if(!first&&race.place>1)first=race.time;
  if(j===12*hz-1)passed12=race.place-1;
  if(j===12*hz-1)slow=team.filter(r=>r!==p&&r.v<2).length;
  if(j>4*hz)for(let k=0;k<team.length;k++){
   const a=team[k];
   for(let l=k+1;l<team.length&&a.x-team[l].x<1.81;l++){
    const b=team[l];
    if(a.x-b.x+1e-5<separation(Math.abs(a.lane-b.lane)))overlaps++;
   }
  }
 }
 stuck=team.filter(r=>r!==p&&r.v<2).length;
 results.push({hz,id,file,side,first:+first.toFixed(2),slow,passed12,stuck,total:team.length-1,passed:race.place-1,overlaps});
}
console.table(results);
for(const x of results){
 assert(x.first>0&&x.first<2);
 assert(x.overlaps===0&&x.slow<5);
 assert(x.passed12>=(x.file?24:100));
 assert(x.stuck===0&&x.passed===x.total);
}
