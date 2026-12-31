import cyclists from './maps/cyclists.js';
import {portraitIndex} from './portraits.js';
import {t,decimal} from './language.js';
import {podium,replayFrame} from './broadcast.js';

export function results($,race){
 const p=race.player,s=race.stats,medals=podium(race);
 const item=(text,tag='span')=>{const el=document.createElement(tag);el.textContent=text;return el};
 const clock=x=>Math.floor(x/60)+':'+String(Math.floor(x%60)).padStart(2,'0');
 const blocks=medals.map((r,i)=>{
  const card=item('','div');
  card.style.setProperty('--team',r.team.color);
  const photo=item('','i'),tile=portraitIndex(r.bib);
  photo.className='portrait';photo.setAttribute('aria-hidden','true');
  photo.style.backgroundImage='url('+cyclists+')';
  photo.style.backgroundPosition=(tile%4)*100/3+'% '+Math.floor(tile/4)*100/3+'%';
  if(i===0)card.innerHTML=`<svg class="cup" aria-hidden="true" viewBox="0 0 48 52">
   <path d="M12 9H3Q3 27 19 26M36 9H45Q45 27 29 26" fill="none" stroke="#ffd862" stroke-width="4"/>
   <path d="M10 5H38Q38 27 27 31V39L36 42V46H12V42L21 39V31Q10 27 10 5" fill="#ffc63d"/>
   <path d="M12 6H21L23 28Q14 24 12 6" fill="#fff1a4"/><path d="M9 4H39M11 46H37" stroke="#ffed96" stroke-width="4"/></svg>`;
  card.append(photo,item(i+1,'b'),item(r.name,'strong'),item(i?'+'+decimal(r.done-medals[0].done)+' s':clock(r.done)));
  return card;
 });
 const stage=$('podium');
 stage.setAttribute('aria-label',t('Podium ceremony'));
 stage.setAttribute('role','group');
 const confetti=Array.from({length:42},(_,i)=>{
  const bit=item('','i');
  bit.className='foil';bit.setAttribute('aria-hidden','true');
  bit.style.left=(i*37%100)+'%';
  bit.style.setProperty('--start',(1.9+((i*i*13+i*11)%37)*.053)+'s');
  bit.style.setProperty('--hue',['#ffdc62','#8fe4dc','#fff',medals[0].team.color][i%4]);
  return bit;
 });
 stage.replaceChildren(...blocks,...confetti);
 $('numbers').replaceChildren(...[
  ['Top speed',Math.round(s.top*3.6)+' km/h'],['In the draft',clock(s.draft)],
  ['Sprinting',clock(s.sprint)],['In front',clock(s.front)],['On cobbles',clock(s.stones)],
  ['Repairs',p.faults],['Gels used',s.gelsUsed],['Attacks',s.attacks]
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
