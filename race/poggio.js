import approach from './coast-data.js';
import {bearings,roster} from './riviera-data.js';
import {teams as clubs} from './field.js';

export const foot=278700,summit=282400,aurelia=285700,finish=288000;
// Distances from the SS1 turn. See POGGIO.md for interpolation and sources.
export const profile=[
 [0,24],[500,46],[1000,71],[1500,93],[2000,110],[2050,113],
 [2250,116],[2360,115],[2500,118],[2690,126],[2810,135.6],
 [3000,146],[3250,151],[3500,155],[3700,160],
 [4300,128],[4800,103],[5300,80],[5800,54],[6300,31],
 [6450,30],[6800,12],[7000,11],[7300,10],[7800,12],[8300,9],
 [8600,5],[8800,5],[9300,5]
];
export const coast=233500,cipressa=260700,church=266300,offset=foot-coast;
// Absolute roadbook metres before the Poggio. Official points and
// reconstructed intermediate elevations. The longest descent is 228 m.
const knots=[
 [233500,10],[234100,4],[234700,5],[235200,28],[235900,52],[236400,67],
 [237100,39],[237900,12],[238900,4],[239400,6],[240300,38],[241300,61],
 [241900,51],[243100,11],[244100,8],[245500,4],[246700,5],[247350,49],
 [248200,104],[248800,127],[249100,130],[249850,88],[250900,38],[251650,10],
 [252100,12],[252700,6],[254300,28],[255700,32],[256500,9],[257400,6],
 [258200,18],[259700,14],[260300,7],[260700,5],[261200,34],[261700,61],
 [262200,83],[262700,105],[263200,123],[263700,151],[263950,162],
 [264050,171],[264200,180],[264550,197],[264700,203],[265200,215],
 [265450,218],[265700,220],[266100,227],[266300,239],[266700,219],
 [267300,176],[267950,133],[268700,77],[269350,26],[269600,11],
 [270200,13],[271200,10],[272900,15],[273800,7],[274500,5],[275800,13],
 [276000,11],[276142,11],[276700,18],[277300,12],[277900,9],[278400,20],
 ...profile.map(([m,h])=>[m+foot,h])
].map(([m,h])=>[m-coast,h]);
const L=finish-coast,clip=(x,l,h)=>Math.max(l,Math.min(x,h));
const heights=new Float64Array(L+1),angles=heights.slice();
const grade=knots.slice(1).map(([m,z],i)=>(z-knots[i][1])/(m-knots[i][0]));
// Signed grades blend for 18 m either side of a control. Solve the
// plateau so the sum of the metre rises is exactly the required gain.
const joins=grade.map((v,i)=>{
 const u=grade[i-1]||0;
 return v*u<=0?0:Math.abs(v)>Math.abs(u)?v:u;
});
joins.push(0);
for(let i=0;i<grade.length;i++){
 const [a,z]=knots[i],b=knots[i+1][0],len=b-a;
 const level=(grade[i]*len-9*(joins[i]+joins[i+1]))/(len-18);
 heights[a]=z;
 for(let j=0;j<len;j++){
  const u=Math.min(1,(j+.5)/18,(len-j-.5)/18);
  const end=joins[i+(j<len/2?0:1)];
  heights[a+j+1]=heights[a+j]+end+(level-end)*u*u*(3-2*u);
 }
}
function sample(data,x){
 const u=clip(x,0,data.length-1),i=Math.min(data.length-2,Math.floor(u));
 return data[i]+(data[i+1]-data[i])*(u-i);
}
for(let j=0;j<=L;j++)angles[j]=(j<offset?sample(approach,j/3):sample(bearings,(j-offset)/3))*.0001;
// Fit narrow bends symmetrically. Physics and scenery read this same yaw.
const upper=angles.slice();
for(const direction of [1,-1]){
 for(let j=direction>0?1:L-1;j>=0&&j<=L;j+=direction){
  const prev=j-direction;
  upper[j]=Math.max(upper[j],upper[prev]-.048);
  angles[j]=Math.min(angles[j],angles[prev]+.048);
 }
}
const raw=angles.map((a,i)=>(a+upper[i])*.5);
for(let j=0;j<=L;j++){
 angles[j]=0;
 for(let k=-5;k<=5;k++)angles[j]+=(6-Math.abs(k))*raw[clip(j+k,0,L)]/36;
}
const heading=m=>sample(angles,m-coast),altitude=m=>sample(heights,m-coast);
const slope=m=>altitude(m+1)-altitude(m);
const turn=angles.map((v,i)=>(heading(coast+i+3)-heading(coast+i-3))/6);
function envelope(wet){
 const speeds=turn.map(k=>Math.sqrt((wet?3.35:4.7)/Math.max(.006,Math.abs(k))));
 for(let i=L-1;i>=0;i--)speeds[i]=Math.min(speeds[i],Math.sqrt(speeds[i+1]**2+2*(wet?2.36:3.26)));
 return speeds;
}
const dry=envelope(false),rain=envelope(true);
export function bendSpeed(m,wet){
 return sample(dry,m-coast)*(1-wet)+sample(rain,m-coast)*wet;
}
export function warning(m,v,wet){
 for(let d=0;d<=85;d+=3){
  const i=Math.round(m-coast)+d,k=turn[i];
  if(Math.abs(k)>.017&&bendSpeed(m+d,wet)<v-.3){
   let apex=d;
   while(apex<100&&bendSpeed(m+apex+1,wet)<bendSpeed(m+apex,wet))apex++;
   return {d:apex,side:k>0?'Right':'Left',speed:Math.round(bendSpeed(m+apex,wet)*3.6)};
  }
 }
}
const ids=[0,12,20,10,13,16,14,3,15,9,6,2,17,11,4,5,8,1,-1,21,19,-1,-1,7,-1];
const teams=roster.map(([name,riders],i)=>({
 ...(clubs[ids[i]]||{name,color:({18:'#df3736',21:'#fff5dc',22:'#272831',24:'#98c947'})[i],accent:'#da3524'}),
 riders:riders.map((n,j)=>[i*10+j+1,n.replace('MAlexander','Alexander').replace('Pogacar','Pogačar').replace('Mohoric','Mohorič')])
}));
const field=teams.flatMap(team=>team.riders.map(([bib,name])=>{
 const favourite=/Pogačar|Pidcock|Pedersen|Philipsen|van der Poel|Mohorič|Matthews|Stuyven|Ganna/.test(name);
 const climber=/Pogačar|Pidcock|Hirschi|Wellens|del Toro/.test(name);
 return {team,bib,name,italy:true,climb:climber?10:favourite?9:6+bib%4,
  stones:6+bib%4,stamina:favourite?10:7+bib%3,kick:/Philipsen|Milan|Pedersen|Matthews/.test(name)?10:climber?7:favourite?9:6+bib%4};
}));
export const features=[
 ['Capo Mele',234100,236400,67],['Capo Cervo',238900,241300,61],
 ['Capo Berta',246700,249100,130],['Cipressa',cipressa,church,239],
 ['Poggio di Sanremo',foot,summit,160]
].map(([name,start,end,height],i)=>({name,start,end,height,num:i+1,hill:true,stars:0}));
export const town=m=>m<234060||m>237950&&m<239450||m>243100&&m<246730||m>251360&&m<256100||m>259780&&m<260700||Math.abs(m-church)<190||m>272000&&m<275920||Math.abs(m-summit)<175||m>aurelia;
export function exposure(m){
 if(m>=276000&&m<=276142)return .035;
 if(town(m))return .38;
 if(m>=cipressa&&m<269600||m>=foot)return .76;
 return 1.24;
}
export function chart(start){
 const peak=start>=foot?170:250;
 return Array.from({length:1+(finish-start)/100},(_,i)=>[465*i*100/(finish-start),170*(1-altitude(start+100*i)/peak)]);
}
export const sanremo={heading,altitude,slope,field,teams,features,finish,track:Infinity,italy:true,exposure,
 sector:m=>features.find(f=>m>=f.start&&m<f.end),next:m=>features.find(f=>m<f.start),
 width:m=>5.9+1.6*(clip((m-aurelia+65)/90,0,1)+clip((foot-m)/120,0,1)*Math.max(clip((cipressa-m)/120,0,1),clip((m-269540)/120,0,1))),
 trace:chart(foot)};
