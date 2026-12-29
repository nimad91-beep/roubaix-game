// Project helmet anchors after the camera update. Keep text in screen pixels
// so handheld resolution scaling never softens the labels.
export function nameplates(layer){
 const slots=Array.from({length:5},()=>layer.appendChild(document.createElement('span')));
 const measure=document.createElement('canvas').getContext('2d');
 measure.font='bold 12px Arial';
 const widths=new Map();
 let previous=new Set();
 return (race,camera,at)=>{
  const candidates=[],player=race.player;
  for(const r of race.pack){
   const gap=r.x-player.x;
   if(r===player||r.done||gap< -7||gap>14)continue;
   const distance=Math.hypot(gap,r.lane-player.lane);
   if(distance>14)continue;
   const pos=at(r.x,r.lane,1.66).pos.project(camera);
   if(Math.abs(pos.z)>1||Math.abs(pos.x)>1||Math.abs(pos.y)>1)continue;
   candidates.push({r,x:(1+pos.x)*innerWidth/2,y:(1-pos.y)*innerHeight/2,
    score:distance-(race.strategy?.helper===r.bib?20:0)+(gap< -1?3:0)-(previous.has(r.bib)?1:0)});
  }
  candidates.sort((a,b)=>a.score-b.score);
  const boxes=Array.from(document.querySelectorAll('#metrics,#road,.top>.row,#pads,#hint:not([hidden])'),el=>el.getBoundingClientRect());
  // Reserve the player's silhouette when a rider behind comes into view.
  const head=at(player.x,player.lane,1.66).pos.project(camera);
  const feet=at(player.x,player.lane,0).pos.project(camera);
  if(Math.abs(head.z)<1){
   const x=(1+head.x)*innerWidth/2,w=Math.max(14,Math.abs(head.y-feet.y)*innerHeight*.13);
   boxes.push({left:x-w,right:x+w,top:(1-head.y)*innerHeight/2,bottom:(1-feet.y)*innerHeight/2});
  }
  previous=new Set();
  let n=0;
  for(const {r,x,y} of candidates){
   if(!widths.has(r.name))widths.set(r.name,Math.ceil(measure.measureText(r.name).width)+19);
   const half=widths.get(r.name)/2;
   if(x-half<3||x+half>innerWidth-3||y<28)continue;
   const rect={left:x-half,right:x+half,top:y-27,bottom:y};
   if(boxes.some(b=>rect.left<b.right+4&&rect.right>b.left-4&&rect.top<b.bottom+3&&rect.bottom>b.top-3))continue;
   boxes.push(rect);previous.add(r.bib);
   const el=slots[n++];
   if(el.textContent!==r.name){
    el.textContent=r.name;
    el.style.borderColor=r.team.color;
   }
   el.style.transform='translate3d('+Math.round(x)+'px,'+Math.round(y-7)+'px,0) translate(-50%,-100%)';
   el.classList.toggle('helper',race.strategy?.helper===r.bib);
   el.hidden=false;
   if(n===slots.length)break;
  }
  for(;n<slots.length;n++)slots[n].hidden=true;
 };
}
