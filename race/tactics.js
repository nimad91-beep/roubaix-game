import {ascentRating} from './specialties.js';
// Decisions are made from the last sorted field. Orders change effort and
// desired lines only. The same acceleration, energy and contact rules apply.
export const orders=['Free ride','Lead out','Chase break','Send ahead'];
export function strategy(){
 return {seed:0,order:0,next:0,launch:10,attacks:0,helper:null,move:null};
}
export function order(race){
 const d=race.strategy;
 d.order=(d.order+1)%orders.length;
 d.helper=null;d.next=0;
}
const available=r=>!r.done&&r.energy>22&&r.kickLeft>14;
// Evaluate the opportunity at the front. A late solo move is especially
// valuable for a classics rider facing a faster finisher.
export function opportunity(r,sector,m,uphill,left){
 const cobbled=sector?.stars>=3;
 const fit=uphill?ascentRating(r,sector,m):cobbled?r.stones:r.stamina;
 const bonus=uphill?(r.type==='Puncheur'&&m-sector?.start<900?3:r.type==='Climber'?2:0)
  :cobbled&&r.type==='Classics'?4:left<3500&&r.type==='Classics'?3:r.type==='Rouleur'?2:0;
 return fit*(uphill||cobbled?2:1)+r.stamina+bonus-.45*r.kick+.035*(r.energy+r.kickLeft);
}
export function plan(race){
 const {strategy:d,time:t,pack,course:c,player:p}=race;
 if(t<d.next)return;
 d.next=t+.35;
 for(const r of pack){r.job='';r.target=null;r.drive=0}
 const active=pack.filter(r=>!r.done);
 if(!active.length)return;
 const front=active[0],left=c.goal-front.x;
 const rivals=active.filter(r=>r.team!==p.team&&r.repair<=t);
 // Keep a split until the wheels are back within drafting range.
 const split=active.findIndex((r,i)=>i>0&&active[i-1].x-r.x>(i===d.splitSize?4:6));
 d.splitSize=split>12?split:0;
 d.splitGap=d.splitSize?active[split-1].x-active[split].x:0;
 const n=split>0&&split<=12?split:0;
 const gap=n?active[n-1].x-active[n].x:0;
 d.count=n;d.gap=gap;
 const represented=new Set(active.slice(0,n).map(r=>r.team));
 const terrain=c.event.sector(front.m);
 const uphill=c.event.slope(front.m)>.035;
 const hard=terrain?.stars>=3||uphill;
 const ready=r=>available(r)&&r.kickLeft>55&&r.energy>35;
 // Attacks are restricted to riders in striking distance. Strong stone
 // riders favour hard roads, fast finishers tend to save their kick.
 if(d.move&&(d.move.until<t||left<320||!rivals.some(r=>r.bib===d.move.bib)))d.move=null;
 const clearOfGate=front.m<c.event.track-150||front.m>c.event.track+15;
 if(clearOfGate&&left>535&&!n&&!d.move&&t>=d.launch){
  const pool=rivals.filter(r=>front.x-r.x<9&&ready(r)&&r.type!=='Sprinter');
  const score=r=>opportunity(r,terrain,front.m,uphill,left)
   +2*Math.sin(r.bib*41+d.attacks*3.7+d.seed)-.45*(front.x-r.x)
   -(d.lastAttacker===r.bib?5:0);
  pool.sort((a,b)=>score(b)-score(a));
  const first=pool[0];
  if(first){
   const mark=pool.find(r=>r.team!==first.team&&Math.abs(r.x-first.x)<6);
   d.move={bib:first.bib,mark:mark?.bib,start:t,until:t+(c.event.italy&&hard&&first.climb>=9?10:7.5)};
   d.lastAttacker=first.bib;d.attacks++;d.launch=t+(hard?32:47)+first.bib%11;
  }else d.launch=t+3;
 }
 if(d.move){
  for(const r of rivals){
   if(r.bib===d.move.bib)r.job='attack';
   if(r.bib===d.move.mark&&t>d.move.start+1.4)r.job='cover';
  }
 }
 // A large front group is a selection, not a breakaway. A small rotating
 // group works at the head of the second bunch while the others shelter.
 if(d.splitSize&&left>300&&d.splitGap<65){
  const workers=active.slice(split,split+12).filter(r=>r!==p&&r.repair<=t&&!r.job&&
   r.type!=='Sprinter'&&available(r)&&r.energy>30&&!(r.team===p.team&&d.order));
  const size=Math.min(workers.length,d.splitGap>15?3:2);
  for(let i=0;i<size;i++){
   const r=workers[(i+Math.floor(t/9))%workers.length];
   r.job='bridge';
   r.drive=Math.min(.14,.055+d.splitGap*.003);
  }
 }
 // Form a sheltered pair on the exposed SS1. A team still missing the
 // break sends its helper to chase instead of sitting on the wheel.
 const long=c.event.italy&&c.start<278700;
 if(long&&left>800&&!terrain&&c.event.exposure(front.m)>1){
  for(const sprinter of active.slice(n,n+70)){
   if(sprinter.job||sprinter.kick<9||sprinter.team===p.team&&d.order)continue;
   const helper=active.slice(n).find(r=>r!==p&&!r.job&&r!==sprinter&&r.team===sprinter.team&&available(r)&&r.kick<sprinter.kick&&Math.abs(r.x-sprinter.x)<12);
   if(!helper)continue;
   helper.job='shelter';helper.drive=helper.x<sprinter.x+2?.105:helper.x>sprinter.x+6?-.07:.012;
   if(sprinter!==p)sprinter.job='wheel';
   if(helper.x>sprinter.x+1)sprinter.target=helper;
  }
 }
 if(n&&left>245){
  // Riders share turns. Teams in the break leave the chase to rivals.
  const escape=active.slice(0,n).filter(r=>r!==p&&r.repair<=t&&available(r)&&!r.job);
  if(escape.length){
   const pull=escape[Math.floor(t/8)%escape.length];
   pull.job='pull';pull.drive=long?(n===1?.018:.043):.084;
   for(const r of escape)if(r!==pull&&r.x>pull.x)r.drive=-.034;
  }
  const chasers=active.slice(n,n+22).filter(r=>r.team!==p.team&&!represented.has(r.team)&&r.type!=='Sprinter'&&r.repair<=t&&available(r)&&!r.job);
  chasers.sort((a,b)=>(c.event.italy?2*(a.kick-b.kick):0)+(b.x-a.x)+2*(b.stamina-a.stamina)+(a.kick-b.kick));
  for(const r of chasers.slice(0,gap>16?4:2)){
   r.job='chase';r.drive=Math.min(.158,.048+gap*.003+(left<900?.04:0));
   if(long&&gap>18&&!terrain)r.drive+=.035;
  }
 }
 // Pair well-positioned sprinters with a teammate before the final kick.
 if(left<670&&left>205){
  const trains=new Map();
  for(const r of rivals){
   if(r.job||front.x-r.x>35||!available(r))continue;
   const lead=trains.get(r.team);
   if(!lead)trains.set(r.team,r);
   else if(!lead.job&&lead.x-r.x<9&&r.kick>=lead.kick){
    lead.job='pilot';lead.drive=.13;
    r.job='wheel';r.target=lead;
   }
  }
 }
 // Move strong classics riders up the field before the road narrows.
 for(const r of rivals.slice(0,48)){
  if(r.job||!available(r)||r.stones<8)continue;
  const next=c.event.next(r.m);
  if(!next?.stars||next.start>=c.end)continue;
  const metres=c.at(next.start)-r.x;
  if(metres<165&&metres>8&&left>320){
   r.job='position';r.drive=.075+.013*(r.stones-8);
  }
 }
 if(!d.order)return;
 const mates=active.filter(r=>r!==p&&r.team===p.team&&r.repair<=t&&available(r));
 const metric=r=>d.order===1?Math.abs(r.x-p.x-3):front.x-r.x;
 const mate=mates.find(r=>r.bib===d.helper)||mates.sort((a,b)=>metric(a)-metric(b))[0];
 d.helper=mate?.bib??null;
 if(!mate)return;
 const lead=mate.x-p.x;
 if(d.order===1){
  mate.job='lead';
  // Ease back if the captain misses the wheel, then accelerate together.
  mate.drive=lead>6?-.13:lead<1?.19:.084;
  if(lead>1&&lead<10)mate.target=p;
 }else if(d.order===2){
  mate.job='relay';// Do not drag the peloton up to a teammate in the escape.
  mate.drive=represented.has(p.team)?0:.155;
 }else{
  mate.job='send';mate.drive=.105;
 }
}
export function accelerate(r,left){
 // Pure sprinters delay their launch when boxed into a sheltered bunch.
 if(r.type==='Sprinter'&&r.job!=='send'&&r.job!=='lead'&&r.job!=='pilot')
  return left<(r.sprint?235:175+(r.kick-8)*9+(r.bib%5)*3);
 if(left<128+r.kick*8+(r.bib%7-3)*6&&r.job!=='lead')return true;
 if(r.job==='send')return r.kickLeft>(r.sprint?24:80);
 return (r.job==='attack'||r.job==='cover')&&r.kickLeft>12;
}
