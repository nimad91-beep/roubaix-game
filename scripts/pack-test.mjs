// Exercise the race class in each minified release as shipped. Only load
// the module up to the end of the simulation, before the DOM setup.
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
for(const edition of ['Desktop','Portable']){
 const html=readFileSync('builds/Roubaix-26-'+edition+'.html','utf8');
 const name=/new ([\w$]+)\(\["Arenberg"/.exec(html)[1];
 const modes=/([\w$]+)\.map\(\(\[([\w$]+)\],[\w$]+\)=>\[[\w$]+\(\2\)\+"  /.exec(html.slice(-40000))[1];
 const moduleStart='<script type="module">';
 const code=html.slice(html.indexOf(moduleStart)+moduleStart.length,html.indexOf('}};',html.indexOf('this.place=1+('))+3);
 const ctx={atob,console,Math,localStorage:{getItem:()=>null},Image:class {}};
 vm.runInNewContext(code+'\nthis.r=new '+name+'('+modes+'[7],21);',ctx);
 const race=ctx.r,team=race.pack;
 const p=race.player=team[0],dx=race.course.at(225550)-p.x;
 for(const r of team){
  r.x+=dx;r.before=r.x;r.m=race.course.metres(r.x);
  const margin=race.course.event.width(r.m)/2-.30;
  r.lane=Math.max(-margin,Math.min(margin,r.lane));
 }
 p.lane=0;race.place=1;race.weather='sun';
 for(let i=0;i<38*60;i++)race.tick(1/60,{brake:true});
 assert.equal(race.place,team.length);
 console.log(edition,team.length-1,'passed on Koppenberg at 60 Hz');
}
