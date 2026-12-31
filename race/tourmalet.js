import {specialty} from './specialties.js';
import {teams as clubs} from './field.js';

// Col du Tourmalet — legendary Pyrenean climb
// Summit: 2,115 m · Length: ~17.5 km · Average gradient: ~7.8%
// Modelled on the classic Tour de France ascent from Ste-Marie-de-Campan
// Elevation gain: ~1,365m over 17.5km
// Realistic gradients: 5-6% lower village, 7-8% middle, 8-9% upper mountain
export const start=0,summit=17500,finish=19000;

// Elevation profile in metres (distance, altitude)
// Based on the classic ascent from Ste-Marie-de-Campan (750m) to summit (2115m)
// Gradients: gentle village (5-6%), steady middle (7-8%), steep upper (8-9%)
export const profile=[
 [0,750],[500,775],[1000,800],[1500,825],[2000,850],
 [2500,880],[3000,910],[3500,945],[4000,980],
 [4500,1015],[5000,1050],[5500,1090],[6000,1130],
 [6500,1170],[7000,1215],[7500,1260],[8000,1305],
 [8500,1350],[9000,1395],[9500,1440],[10000,1485],
 [10500,1530],[11000,1575],[11500,1620],[12000,1665],
 [12500,1710],[13000,1755],[13500,1800],[14000,1845],
 [14500,1890],[15000,1935],[15500,1980],[16000,2025],
 [16500,2070],[17000,2105],[17500,2115],[18000,2115],[19000,2115]
];

// Road heading data (in radians)
// The Tourmalet has sweeping curves and hairpins in the upper sections
const bearings=[
 0,0.05,0.1,0.15,0.2,0.25,0.3,0.35,0.4,0.45,
 0.5,0.55,0.6,0.65,0.7,0.75,0.8,0.85,0.9,0.95,
 1.0,1.05,1.1,1.15,1.2,1.25,1.3,1.35,1.4,1.45,
 1.5,1.55,1.57,1.6,1.65,1.7,1.75,1.8,1.85,1.9,
 1.95,2.0,2.05,2.1,2.15,2.2,2.25,2.3,2.35,2.4,
 2.45,2.5,2.55,2.6,2.65,2.7,2.75,2.8,2.85,2.9,
 2.95,3.0,3.05,3.1,3.14,3.2,3.25,3.3,3.35,3.4,
 3.45,3.5,3.55,3.6,3.65,3.7,3.75,3.8,3.85,3.9
];

// Expand bearings to match profile length
const fullBearings=[];
for(let i=0;i<profile.length;i++){
 fullBearings.push(bearings[i%bearings.length]);
}

// Climbed features
const features=[
 {name:'Col du Tourmalet',start:0,end:summit,height:2115,num:1,hill:true,stars:5}
];

// Town/exposure zones
export const town=m=>m<500||m>16500;
export function exposure(m){
 if(town(m))return .38;
 return .76; // Mountain exposure
}

// Teams — use a subset of the default field
const tourmaletTeams=clubs.slice(0,12).map((team,i)=>({
 ...team,
 riders:team.riders.slice(0,7).map(([bib,name],j)=>[i*10+j+1,name])
}));

const field=tourmaletTeams.flatMap(team=>team.riders.map(([bib,name])=>({
 team,bib,name,...specialty(name)
})));

// Altitude interpolation
function sampleProfile(x){
 const u=Math.max(0,Math.min(x,profile.length-1));
 const i=Math.min(profile.length-2,Math.floor(u));
 const t=u-i;
 return profile[i][1]+(profile[i+1][1]-profile[i][1])*t;
}
function sampleBearing(x){
 const u=Math.max(0,Math.min(x,fullBearings.length-1));
 const i=Math.min(fullBearings.length-2,Math.floor(u));
 const t=u-i;
 return fullBearings[i]+(fullBearings[i+1]-fullBearings[i])*t;
}

// Distance in metres to profile index (profile is sampled every 500m)
const metresPerSample=500;
const altitude=m=>sampleProfile(m/metresPerSample);
const heading=m=>sampleBearing(m/metresPerSample);
const slope=m=>(altitude(m+10)-altitude(m-10))/20;

// Chart data for elevation profile display
export function chart(startM=0){
 const points=[];
 for(let m=startM;m<=finish;m+=100){
  points.push([m-startM,altitude(m)]);
 }
 return points;
}

export const tourmalet={
 heading,altitude,slope,field,teams:tourmaletTeams,features,finish,track:Infinity,
 italy:false,exposure,
 sector:m=>features.find(f=>m>=f.start&&m<f.end),
 next:m=>features.find(f=>m<f.start),
 width:m=>6.5+1.5*Math.max(0,1-Math.abs(m-summit)/500),
 trace:chart(0)
};
