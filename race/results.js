import {t,decimal} from './language.js';
import {podium,replayFrame} from './broadcast.js';

export function results($,race){
 const p=race.player,s=race.stats,medals=podium(race);
 const item=(text,tag='span')=>{const el=document.createElement(tag);el.textContent=text;return el};
 const clock=x=>Math.floor(x/60)+':'+String(Math.floor(x%60)).padStart(2,'0');
 const blocks=medals.map((r,i)=>{
  const card=item('','div');
  card.style.setProperty('--team',r.team.color);
  card.append(item(i+1,'b'),item(r.name,'strong'),item(i?'+'+decimal(r.done-medals[0].done)+' s':clock(r.done)));
  return card;
 });
 $('podium').replaceChildren(...blocks);
 $('numbers').replaceChildren(...[
  ['Top speed',Math.round(s.top*3.6)+' km/h'],['In the draft',clock(s.draft)],
  ['Sprinting',clock(s.sprint)],['In front',clock(s.front)],['On cobbles',clock(s.stones)],
  ['Repairs',p.faults],['Gels used',3-p.gels],['Attacks',s.attacks]
 ].map(([label,v])=>{const cell=item('','div');cell.append(item(t(label)),item(v,'b'));return cell}));
 const first=Math.max(0,race.place-4);
 $('classification').replaceChildren(...race.results.slice(first,race.place).map((r,i)=>{
  const row=item('','div');row.classList.toggle('gold',r===p);
  row.append(item('#'+(first+i+1)),item(r.name),item('+'+decimal(r.done-race.results[0].done)+' s'));
  return row;
 }));
}
export function replay($,render,race,view){
 let id,elapsed=0,previous;
 const film=race.film,first=film[0].time,end=film.at(-1).time;
 $('overlay').hidden=$('hud').hidden=true;$('playback').hidden=false;
 $('endReplay').focus();
 function stop(){
  cancelAnimationFrame(id);$('playback').hidden=true;$('overlay').hidden=false;
  render(race,view);$('replay').focus();
 }
 $('endReplay').onclick=stop;
 function step(now){
  elapsed+=Math.min(.125,(now-(previous??now))*.0005);previous=now;
  const time=Math.min(end,first+elapsed);
  if(first+elapsed>end+.55){stop();return}
  $('stamp').textContent='−'+decimal(end-time)+' s';
  const frame=replayFrame(race,time);
  // A fixed finish-line lens pans with the player over the last metres.
  const remaining=race.course.goal-frame.player.x;
  render(frame,remaining>13?5:6);
  id=requestAnimationFrame(step);
 }
 id=requestAnimationFrame(step);
}
