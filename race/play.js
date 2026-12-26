import {teams,field} from './field.js';
import {modes,Race} from './sim.js';
import {sector,next,track} from './course.js';
import {trace,altitude} from './profile.js';
import {display} from './view.js';

const $=id=>document.getElementById(id);
const keys=new Set();
let race,render,playing=false,last=0,view=0,frame=0;
function fill(id,items){$(id).replaceChildren(...items.map(([name,value])=>new Option(name,value)))}
const durations=['4–5 min','1 min','6 min','5 min','12–15 min','6–8 hours'];
fill('mode',modes.map(([n],i)=>[n+'  ·  '+durations[i],i]));
fill('team',teams.map((t,i)=>[t.name+(t.world?'':'  ·  ProTeam'),i]));
$('team').value=2;
function ratings(){
 const r=field.find(r=>r.bib===+$('rider').value);
 $('ratings').innerHTML=['Cobbles '+r.stones,'Endurance '+r.stamina,'Sprint '+r.kick].map(t=>'<span>'+t+'</span>').join('');
 $('team').style.borderLeft='6px solid '+r.team.color;
}
function riders(){
 fill('rider',teams[$('team').value].riders.map(([n,r])=>[r+'  ·  #'+n,n]));ratings();
}
$('team').onchange=riders;$('rider').onchange=ratings;riders();
$('trace').setAttribute('points',trace.map(p=>p.join(',')).join(' '));
function instructions(){
 $('note').textContent=$('assist').checked?'Steer into a gap, then hold Sprint to pass. Follow another rider to save energy.':'Hold Ride to pedal. Release to recover. Use the arrows to find a wheel or move out to pass.';
}
$('assist').onchange=instructions;
function preview(){
 playing=false;cancelAnimationFrame(frame);
 $('menu').hidden=false;$('hud').hidden=$('overlay').hidden=true;
 const demo=new Race(['Arenberg',164660,165100,1],21);
 render(demo,-1);instructions();
}
function start(){
 $('start').blur();keys.clear();view=0;
 race=new Race(modes[$('mode').value],+$('rider').value,$('assist').checked);
 $('menu').hidden=true;$('hud').hidden=false;
 resume();
}
function resume(){
 $('overlay').hidden=true;playing=true;last=performance.now();cancelAnimationFrame(frame);frame=requestAnimationFrame(loop);
}
function pause(){
 if(!race||!playing)return;
 playing=false;keys.clear();cancelAnimationFrame(frame);
 const p=race.player,done=p.done;
 $('tag').textContent=race.course.title;
 $('heading').textContent=done?(race.place===1?'Victory!':'Finished in place '+race.place):'Race paused';
 $('detail').textContent=done?p.name+' · '+Math.floor(done/60)+' min '+Math.floor(done%60)+' s · '+(race.place===1?'First over the line':(done-race.results[0].done).toFixed(1)+' s behind '+race.results[0].name):
 'W / ↑ to pedal, A and D to steer, Shift to sprint, S / ↓ to brake. C changes view. P pauses. On a controller use the left stick, RT, A and B.';
 const [x,y]=trace[Math.max(0,Math.min(trace.length-1,Math.round(p.m/500)))];
 $('dot').setAttribute('cx',x);$('dot').setAttribute('cy',y);
 $('overlay').hidden=false;$('resume').hidden=!!done;
}
$('start').onclick=$('restart').onclick=start;$('resume').onclick=resume;$('quit').onclick=preview;
$('pause').onclick=pause;$('camera').onclick=()=>view=(view+1)%3;
for(const b of document.querySelectorAll('[data-key]')){
 b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keys.add(b.dataset.key)};
 b.onlostpointercapture=b.onpointercancel=b.onpointerup=()=>keys.delete(b.dataset.key);
}
addEventListener('keydown',e=>{
 if(!$('menu').hidden)return;
 if(!e.repeat&&['Escape','KeyP'].includes(e.code)){
  if(playing)pause();else if(!race.player.done)resume();return;
 }
 if(!playing)return;
 if(e.code==='KeyC'&&!e.repeat)$('camera').click();
 keys.add(e.code);if(e.code.startsWith('Arrow'))e.preventDefault();
});
addEventListener('keyup',e=>keys.delete(e.code));
addEventListener('blur',pause);document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
const dist=m=>m>=1000?(m/1000).toFixed(1)+' km':Math.max(0,Math.round(m))+' m';
function hud(){
 const p=race.player,c=race.course,m=Math.max(c.start,Math.min(p.m,c.end)),s=sector(m),a=next(m);
 $('place').textContent=race.place;$('speed').textContent=Math.round(p.v*3.6);
 $('energy').style.width=p.energy+'%';$('kick').style.width=p.kickLeft+'%';
 $('progress').style.width=Math.min(100,Math.max(0,100*(m-c.start)/(c.end-c.start)))+'%';
 $('draft').textContent=p.sprint?'Sprint!':p.draft>.15?'Draft  '+Math.round(p.draft*100)+'%':race.place===1?'Leading':'In the wind';
 $('distance').textContent=dist(c.end-m)+' left  ·  '+Math.round(altitude(m))+' m alt.  ·  '+Math.floor(race.time/60)+':'+String(Math.floor(race.time%60)).padStart(2,'0');
 $('zone').textContent=m>=track?(m>=259200?'Velodrome · final lap':'Velodrome · bell ahead'):s?'#'+s.num+'  '+s.name+'  '+'★'.repeat(s.stars):a&&a.start<c.end?a.name+' in '+dist(a.start-m):c.end===259700?'Roubaix · velodrome ahead':'Sector exit';
 const hint=p.energy<12?'Ease off and recover':p.kickLeft<4?'Release Sprint to recharge':race.time<7?(race.assist?'Pedalling for you • Steer to pass':'Hold Ride or W to pedal'):p.m>164290&&p.m<164400?'Arenberg chicane':c.goal-p.x<185?'Sprint for the line!':'';
 $('hint').textContent=hint;$('hint').hidden=!hint;
 document.querySelectorAll('[data-key]').forEach(b=>b.classList.toggle('on',keys.has(b.dataset.key)));
}
function loop(t){
 if(!playing)return;
 const pad=navigator.getGamepads?.()?.[0];
 const stick=pad?.axes[0]||0;
 const down=(a,b)=>keys.has(a)||keys.has(b);
 const input={pedal:down('KeyW','ArrowUp')||pad?.buttons[7]?.pressed,
 brake:down('KeyS','ArrowDown')||pad?.buttons[1]?.pressed,
 sprint:down('ShiftLeft','ShiftRight')||pad?.buttons[0]?.pressed,
 steer:Number(down('KeyD','ArrowRight'))-Number(down('KeyA','ArrowLeft'))+(Math.abs(stick)>.15?stick:0)};
 let dt=Math.min(.25,(t-last)/1000);last=t;
 while(dt>1e-6){const step=Math.min(dt,.04);race.tick(step,input);dt-=step}
 hud();render(race,view);
 if(race.player.done)pause();else frame=requestAnimationFrame(loop);
}
try{
 render=display(document.querySelector('canvas'));preview();
}catch(e){
 $('error').hidden=false;$('error').textContent='Unable to start 3D. Open in a WebGL-enabled browser. '+e.message;
 throw e;
}
