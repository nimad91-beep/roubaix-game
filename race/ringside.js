// The same wrist stroke drives the audible strike and the angular swing.
export const stroke=(fan,time)=>time*fan.rate*3.1+fan.phase;
export function listen(chunks,s,heads,time){
 const out={level:0,side:0,beats:[]};
 for(const group of chunks.values()){
  const lap=group.userData.lap;
  if(!lap&&Math.abs(group.userData.section+20-s)>55)continue;
  for(const f of group.userData.fans){
   const delta=f.d-s;
   const d=lap?delta-lap*Math.round(delta/lap):delta;
   if(Math.abs(d)>32)continue;
   const w=(1-Math.abs(d)/32)**2/(1+f.row*.6);
   const boost=lap||heads.some(x=>Math.abs(f.d-x-2)<10);
   out.level+=w*(boost?1.55:1);
   out.side+=w*f.k;
   if(f.style==='bell'&&Math.abs(d)<12){
    const tick=Math.floor(stroke(f,time));
    if(f.tick!=null&&tick===f.tick+1)out.beats.push({side:f.k,gain:w,pitch:480+f.phase*49});
    f.tick=tick;
   }
  }
 }
 out.side/=Math.max(1,out.level);
 out.level=Math.min(1,out.level/94);
 return out;
}
