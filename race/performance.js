// Stream budgets cover section-owned buffers only. Fixed assets, shared
// geometry and driver overhead are deliberately excluded from the counter.
export const profiles={
 compat:{name:'Xbox',mib:22,rows:12,ahead:6,pixels:1280*720,fps:30},
 battery:{name:'Battery',mib:26,rows:14,ahead:6,pixels:1280*800,fps:40},
 deck:{name:'Handheld',mib:32,rows:16,ahead:7,pixels:1280*800,fps:40},
 extreme:{name:'Extreme · Deck',mib:44,rows:18,ahead:7,pixels:1920*1080,fps:40},
 desktop:{name:'Desktop',mib:64,rows:22,ahead:8,pixels:1920*1080,fps:60}
};
export function profile(key){
 return profiles[key==='plus'?'deck':key]||profiles.desktop;
}
export function frameController(){
 let previous,elapsed=0,frames=0,fast=0,scale=1,pressure=0,history=[];
 return {
  get scale(){return scale},
  get pressure(){return pressure},
  sample(now,target,dynamic){
   const dt=now-previous;previous=now;
   // Ignore suspended tabs, loading and switching cameras.
   if(!(dt>0&&dt<500)){frames=elapsed=fast=0;history=[];return}
   elapsed+=dt;frames++;history.push(dt);
   if(elapsed<900)return;
   const fps=1000*frames/elapsed,mean=elapsed/frames;
   const p95=history.sort((a,b)=>a-b)[Math.ceil(.95*frames)-1];
   frames=elapsed=0;history=[];
   if(fps<target*.9){
    fast=0;pressure=Math.min(2,pressure+1);
    if(dynamic)scale=Math.max(.6,scale-(fps<target*.72?.1:.05));
   }else if(fps>=target*.975&&p95<1350/target){
    if(++fast>=3){
     fast=0;pressure=Math.max(0,pressure-1);
     if(dynamic)scale=Math.min(1,scale+.05);
    }
   }else fast=0;
   return {fps,mean,p95};
  }
 };
}
export function streamPlan(profile,bytes,pressure,speed,fog,previous){
 const over=bytes>profile.mib*1048576;
 const visible=Math.ceil(2.4/(40*fog))+1;
 const goal=Math.max(5,Math.min(visible,profile.ahead-(over?2:pressure)));
 // Grow by one prepared section, never the entire horizon at once.
 const ahead=previous?Math.max(previous-1,Math.min(previous+1,goal)):goal;
 const slice=Math.max(.45,Math.min(2,.65+speed*.055-pressure*.32));
 return {ahead,slice};
}
export function sectionBytes(group){
 let bytes=0;
 for(const mesh of group.children){
  bytes+=mesh.instanceMatrix?.array.byteLength||0;
  bytes+=mesh.instanceColor?.array.byteLength||0;
  if(!mesh.geometry||mesh.isInstancedMesh&&!mesh.userData.ownGeometry)continue;
  const g=mesh.geometry;
  bytes+=g.index?.array.byteLength||0;
  for(const a of Object.values(g.attributes))bytes+=a.array?.byteLength||0;
 }
 return bytes;
}
