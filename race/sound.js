// The loops are generated once. Sample positions advance on the audio clock,
// independently of frame rate. No network, external samples or worklet URL.
export function soundtrack(){
 let ctx,master,tracks={},enabled=false,spoken=false;
 function layer(id,hz,type,seconds,source){
  const n=Math.floor(ctx.sampleRate*seconds),buf=ctx.createBuffer(1,n,ctx.sampleRate);
  const a=buf.getChannelData(0);
  for(let i=0;i<n;i++)a[i]=source(i/ctx.sampleRate,Math.random()*2-1);
  const node=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();
  filter.type=type;filter.frequency.value=hz;filter.Q.value=.72;
  gain.gain.value=0;node.buffer=buf;node.loop=true;
  const pan=ctx.createStereoPanner();
  node.connect(filter).connect(gain).connect(pan).connect(master);node.start();
  tracks[id]={node,gain:gain.gain,pan:pan.pan};
 }
 function init(){
  ctx=new AudioContext();
  master=ctx.createGain();master.gain.value=0;
  master.connect(ctx.createDynamicsCompressor()).connect(ctx.destination);
  layer('wind',420,'lowpass',3,(t,n)=>n*(.8+.2*Math.sin(6.283*t)));
  layer('rain',3900,'highpass',3,(t,n)=>n*(.27+.73*Math.pow(Math.abs(n),23)));
  layer('road',210,'bandpass',2,(t,n)=>n*(.26+.74*Math.exp(-6*((t*17+.13*Math.sin(t*56.55))%1))));
  layer('chain',1690,'bandpass',1,(t,n)=>n*Math.exp(-8*(t*73%1)));
  layer('hub',3500,'highpass',1,(t,n)=>n*Math.exp(-15*(t*57%1)));
  for(let k=0;k<2;k++){
   layer('applause'+k,1320+k*270,'bandpass',4,(t,n)=>{
    const hit=rate=>Math.exp(-18*((t*rate+.22*Math.sin(6.283*t*3)+1)%1));
    return n*(hit(4+k)+hit(7+k)+hit(11-k));
   });
   layer('wheels'+k,1950,'bandpass',2,(t,n)=>n*(.48+.31*Math.sin(t*37.699)+.21*Math.sin(t*99)));
   for(const name of ['applause','wheels'])tracks[name+k].pan.value=k?.78:-.78;
  }
  layer('crowd',890,'bandpass',4,(t,n)=>{
   const swell=.56+.25*Math.sin(t*4.712)+.14*Math.sin(t*12.566);
   return n*swell+.064*Math.sin(6.283*531*t+31*Math.sin(t*4.712))*swell;
  });
 }
 function stop(){
  enabled=false;
  if(ctx){master.gain.cancelScheduledValues(ctx.currentTime);master.gain.setTargetAtTime(0,ctx.currentTime,.018)}
  if(spoken)window.speechSynthesis?.cancel();
  spoken=false;
 }
 function start(on){
  if(!on||!window.AudioContext){stop();return}
  try{
   if(!ctx)init();
   master.gain.cancelScheduledValues(ctx.currentTime);
   enabled=true;ctx.resume().catch(()=>{});
   master.gain.setTargetAtTime(.68,ctx.currentTime,.06);
  }catch{stop()}
 }
 function mix(id,value,rate=1){
  const {gain,node}=tracks[id];
  gain.setTargetAtTime(value,ctx.currentTime,.085);
  node.playbackRate.setTargetAtTime(Math.max(.23,rate),ctx.currentTime,.06);
 }
 function strike({side,gain,pitch}){
  const pan=ctx.createStereoPanner(),t=ctx.currentTime;
  pan.pan.value=side*.82;pan.connect(master);
  for(const ratio of [1,1.43,2.77,4.18]){
   const tone=ctx.createOscillator(),env=ctx.createGain();
   tone.frequency.value=pitch*ratio;
   env.gain.setValueAtTime(.018*gain/Math.sqrt(ratio),t);
   env.gain.exponentialRampToValueAtTime(.00001,t+.45/Math.sqrt(ratio));
   tone.connect(env).connect(pan);tone.start(t);tone.stop(t+.46);
  }
 }
 function ride(race,weather){
  if(!enabled)return;
  const p=race.player,v=Math.min(1.6,p.v/13),pedal=p.pedalling;
  mix('wind',v*(.52-.26*p.draft)+.018*Math.abs(p.wind),.72+.25*v);
  mix('rain',.19*weather.rain);
  mix('road',v*(.13+.86*p.rough),v);
  mix('chain',pedal?.096*v:0,p.sprint?1.32:Math.min(v*1.35,1));
  mix('hub',pedal?0:.18*v,v);
  const {level,side,beats}=race.ringside||{level:0,side:0,beats:[]};
  tracks.crowd.pan.setTargetAtTime(side,ctx.currentTime,.14);
  mix('crowd',.004+.19*level,.97+.03*Math.sin(p.x*.095));
  // Local tyre noise follows the side and closing speed of passing bikes.
  const wheels=[0,0],rate=[1,1];
  for(const r of race.pack){
   if(r===p||r.done||Math.abs(r.x-p.x)>7)continue;
   const gap=r.lane-p.lane,k=+(gap>0),dv=r.v-p.v;
   const weight=Math.min(1,r.v/10)/(1+gap*gap+(r.x-p.x)**2);
   wheels[k]+=weight*(.032+Math.min(.11,Math.abs(dv)*.019));
   rate[k]+=weight*.015*dv;
  }
  for(const k of [0,1]){
   mix('wheels'+k,Math.min(.16,wheels[k]),rate[k]);
   mix('applause'+k,.24*level*(1+(k?side:-side)));
  }
  for(const beat of beats.slice(0,2))strike(beat);
  beats.length=0;
 }
 function cue(message,finish=false){
  if(!enabled)return;
  for(const [i,hz] of (finish?[523,659,784,1047]:[865,1120]).entries()){
   const node=ctx.createOscillator(),gain=ctx.createGain(),t=ctx.currentTime+i*(finish?.13:.075);
   node.frequency.value=hz;node.connect(gain).connect(master);
   gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(.052,t+.009);
   gain.gain.exponentialRampToValueAtTime(.0001,t+(finish?.55:.085));node.start(t);node.stop(t+.6);
  }
  const speech=window.speechSynthesis;
  if(message&&speech&&window.SpeechSynthesisUtterance&&!speech.speaking){
   const voice=speech.getVoices().find(v=>v.localService&&v.lang.startsWith(document.documentElement.lang));
   if(voice){
    const u=new SpeechSynthesisUtterance(message);u.voice=voice;u.lang=voice.lang;u.volume=.72;
    spoken=true;speech.speak(u);
   }
  }
 }
 return {start,stop,ride,cue,finish(){
  if(!enabled)return;
  for(const id of Object.keys(tracks))mix(id,id==='crowd'?.27:0);
  cue('',true);master.gain.setTargetAtTime(0,ctx.currentTime+1,.32);
 }};
}
