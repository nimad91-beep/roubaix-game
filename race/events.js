import {specialty} from './specialties.js';
import * as france from './profile.js';
import * as belgium from './belgium.js';
import {teams as prTeams,field as prField} from './field.js';
import {SECTORS as pave,roadWidth,finish,track} from './course.js';
import {tourmalet} from './tourmalet.js';

// Summit distances from the 2024 roadbook. Run-ins and surface lengths
// are approximations, especially on mixed cobble/asphalt climbs.
const hills=[
 [136700,2200,'Oude Kwaremont',4],[155700,900,'Kapelleberg',0],
 [158900,645,'Wolvenberg',0],[171300,463,'Molenberg',3],
 [175300,2040,'Marlboroughstraat',0],[179300,940,'Berendries',0],
 [184700,540,'Valkenberg',0],[197100,1100,'Berg Ten Houte',3],
 [206600,2500,'Nieuwe Kruisberg / Hotond',0],[216500,2200,'Oude Kwaremont',4],
 [219900,360,'Paterberg',5],[226200,600,'Koppenberg',5],
 [231600,700,'Steenbeekdries',3],[234000,530,'Taaienberg',4],
 [244300,2500,'Oude Kruisberg / Hotond',3],[254100,2200,'Oude Kwaremont',4],
 [257600,360,'Paterberg',5]
].map(([end,len,name,stars],i)=>({start:end-len,end,name,stars,num:i+1,hill:true}));
const flats=[
 [104200,1300,'Lippenhovestraat'],[105600,2300,'Paddestraat'],
 [156300,650,'Holleweg'],[162500,1400,'Kerkgate'],[165100,800,'Jagerij'],
 [230200,700,'Mariaborrestraat'],[232100,700,'Stationsberg']
].map(([start,len,name],i)=>({start,end:start+len,name,stars:3,num:i+1}));
const flTeams=[0,6,11,1,12,20,10,13,16,14,15,3,9,2,17,4,5,8,21,19,7,23,22,24,25];
// Indices follow the Roubaix team table, in Flemish bib order.
const belgianTeams=flTeams.map((index,i)=>({
 ...(prTeams[index]||{name:'Tudor Pro Cycling Team',color:'#202122',accent:'#e02929',world:false}),
 riders:belgium.startList.filter(([n])=>Math.floor(n/10)===i)
}));
const belgianField=belgianTeams.flatMap(team=>team.riders.map(([bib,name])=>({
 team,bib,name,...specialty(name)
})));
export const paris={...france,teams:prTeams,field:prField,features:pave,finish,track,
 // The track banks across the lane, with no longitudinal elevation gain.
 altitude:m=>france.altitude(Math.min(m,track)),
 slope:m=>m>=track?0:france.slope(m)*Math.min(1,(track-m)/50)
};
export const ronde={...belgium,teams:belgianTeams,field:belgianField,features:[...hills,...flats].sort((a,b)=>a.start-b.start),finish:270800,track:Infinity};

// Setup Tourmalet event with required methods
tourmalet.sector=m=>tourmalet.features.find(s=>m>=s.start&&m<s.end);
tourmalet.next=m=>tourmalet.features.find(s=>s.start>m);
tourmalet.width=m=>6.5+1.5*Math.max(0,1-Math.abs(m-17500)/500);

export {tourmalet};

for(const e of [paris,ronde]){
 e.sector=m=>e.features.find(s=>m>=s.start&&m<s.end);
 e.next=m=>e.features.find(s=>s.start>m);
 e.width=m=>{
  const road=roadWidth(e.features,m);
  if(e!==paris||m<track-144||m>track)return road;
  // A narrower fenced approach flares back out into a seven-metre oval.
  const u=Math.min(1,(m-track+144)/65,(track-m)/39);
  return road-1.6*u*u*(3-2*u);
 };
}
