const unit=x=>Math.max(0,Math.min(1,x));
export const standard=()=>({width:32,pressure:4,failures:false});
export function wind(event,m,time,rain){
 if(m>=event.track)return 0;
 const exposed=event.exposure?event.exposure(m):m>164190&&m<166850&&isFinite(event.track)?.24:1;
 return exposed*(4.8+rain*2+1.1*Math.sin(time*.13))*Math.sin(1.7-event.heading(m)+.38*Math.sin(time*.047));
}
export function wakeOffset(gap,wind,speed){
 return Math.max(-1.22,Math.min(1.22,gap*wind*.55/Math.max(7,speed)));
}
// Gameplay coefficients, not a tyre pressure recommendation.
export function terrain(lane,margin,stars,wet,kit){
 const edge=Math.abs(lane)/margin,wide=(kit.width-32)/4,firm=kit.pressure-4;
 const line=!stars?'Tarmac':edge>.78?'Gutter':edge<.29?'Crown':'Stones';
 const gutter=line==='Gutter',crown=line==='Crown';
 const rough=stars/5*(gutter?.52:crown?.74:1);
 const hard=firm*.14-wide*.12;
 const gain=stars?(gutter?.71-1.42*wet:crown?.32:.0)-hard*stars*.41:.11*firm-.085*wide;
 const risk=(1+stars*(gutter?2.1:crown?.6:1))*(1+wet*.45)*(1-.18*wide+.29*Math.abs(firm));
 return {line,gain,risk,rough:rough*(1+hard),grip:gutter?1-wet*(.48+.08*firm-.07*wide):1};
}
export function fatigue(load,dt,sprinting,effort,draft,rough,stamina){
 const stress=sprinting?.047:effort>1.04?.004+rough*.008:0;
 const rest=sprinting?0:!effort?.044:.003+draft*.028;
 return unit(load+dt*(stress*(1+(10-stamina)*.06)-rest));
}
// Accumulate exposure per physical metre rather than rolling per frame.
// The threshold survives save/load and a rider gets a grace distance.
export function incident(r,metres,risk,seed,time){
 if(metres<=0||r.repair>time)return;
 const draw=k=>{
  const x=Math.sin(r.bib*71.89+seed*37.1+r.faults*63.3+k)*43758.5453;
  return x-Math.floor(x);
 };
 if(r.limit==null)r.limit=.055-Math.log(1-draw(0));
 r.exposure+=metres*risk/47000;
 if(r.exposure<r.limit)return;
 r.fault=draw(7)<.73?'Puncture':'Dropped chain';
 r.repair=time+(r.fault==='Puncture'?8:4);
 r.limit=null;r.exposure=0;r.faults++;
}
