// Exposures are keyed to simulation seconds. No wall clock, so replay,
// pause, photo mode and a resumed save all see the same direction.
const blend=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t)};
export function solar(preset,t,clearing=0){
 if(preset==='dusk'){
  const p=blend(t/1500);
  return {az:-1.84+.54*p,lift:.30-.184*p,low:.72+.28*p};
 }
 if(preset==='day'){
  const p=blend(t/3300),height=Math.sin(Math.PI*p);
  return {az:1.55-3.18*p,lift:.21+.97*height,low:.87-.82*height};
 }
 const evening=preset==='gold',morning=preset==='morning';
 return {az:(evening?1.123:morning?5.93:2.48)+t*.00007272,
  lift:evening?.304:morning?.446:.82-.32*clearing,low:evening?1:morning?.66:.11+.55*clearing};
}
