import {sanremo} from './poggio.js';

// Col du Tourmalet — West side from Luz-Saint-Sauveur (711 m) via Barèges
// and Pont de la Gaubie to the summit (2,115 m): 19.0 km, +1,404 m, avg 7.4%.
export const tourmaletFinish=19000;
export const tourmaletFinal=14000;

// Official kilometre-by-kilometre elevation profile (metres from Luz-Saint-Sauveur).
const knots=[
 [0,711],[1000,765],[2000,829],[3000,899],[4000,975],[5000,1057],
 [6000,1141],[7000,1226],[8000,1289],[9000,1360],[10000,1439],
 [11000,1516],[12000,1594],[13000,1673],[14000,1753],[15000,1831],
 [16000,1907],[17000,1983],[18000,2064],[18700,2113],[19000,2115]
];

const L=tourmaletFinish,clip=(x,l,h)=>Math.max(l,Math.min(x,h));
const heights=new Float64Array(L+1);
const grade=knots.slice(1).map(([m,z],i)=>(z-knots[i][1])/(m-knots[i][0]));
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

// Smooth heading curve: winding Bastan gorge bends in the lower valley,
// then classic Pyrenean switchbacks (lacets) climbing above Barèges toward
// Pont de la Gaubie, Cabane de Toue, and the exposed summit ramp.
const angles=new Float64Array(L+1);
const hairpins=[
 // [centreMetre, halfWidth, deltaAngleRadians]
 [1650,95,0.62],[2850,110,-0.78],[4200,105,0.85],[5450,120,-0.72],
 [7200,160,0.48],[9150,90,2.65],[10400,88,-2.72],[11550,92,2.58],
 [12750,86,-2.68],[13900,90,2.62],[15100,85,-2.70],[16250,88,2.55],
 [17350,84,-2.64],[18350,95,1.85]
];
let h=0;
for(let j=0;j<=L;j++){
 let d=.00055*Math.sin(j*.0024)+.00038*Math.cos(j*.0061);
 for(const [c,w,delta] of hairpins){
  const u=(j-c)/w;
  if(Math.abs(u)<1){
   const bump=Math.cos(u*Math.PI*.5);
   // Integral of cos^2(u*pi/2) over [-w, w] is w.
   d+=(delta/w)*bump*bump;
  }
 }
 h+=d;
 angles[j]=h;
}

export function altitude(m){
 const p=clip(m,0,L),i=Math.min(L-1,Math.floor(p));
 return heights[i]+(heights[i+1]-heights[i])*(p-i);
}
export function slope(m){
 const i=Math.min(L-1,Math.max(0,Math.floor(m)));
 return heights[i+1]-heights[i];
}
export function heading(m){
 const p=clip(m,0,L),i=Math.min(L-1,Math.floor(p));
 return angles[i]+(angles[i+1]-angles[i])*(p-i);
}

// Mountain villages along the west ascent: Luz-Saint-Sauveur and Barèges.
export function mountainTown(m){
 if(m<720)return 1-clip((m-480)/240,0,1);
 if(m>6450&&m<8050){
  const enter=clip((m-6450)/220,0,1),exit=1-clip((m-7830)/220,0,1);
  return Math.min(enter,exit);
 }
 return 0;
}

export function tourmaletChart(from=0){
 const span=L-from,pts=[];
 const minH=altitude(from),maxH=2115,range=Math.max(100,maxH-minH);
 for(let m=from;m<=L;m+=100){
  const x=(m-from)/span*465;
  const y=170-(altitude(m)-minH)/range*150;
  pts.push([Math.round(x*10)/10,Math.round(y*10)/10]);
 }
 return pts;
}

const features=[
 {start:0,end:720,name:'Luz-Saint-Sauveur',stars:0,num:1,hill:false},
 {start:1200,end:3800,name:'Gorges du Bastan',stars:0,num:2,hill:true},
 {start:6450,end:8050,name:'Barèges',stars:0,num:3,hill:false},
 {start:10800,end:12400,name:'Pont de la Gaubie',stars:0,num:4,hill:true},
 {start:14200,end:15800,name:'Cabane de Toue',stars:0,num:5,hill:true},
 {start:17600,end:19000,name:'Col du Tourmalet · 2115 m',stars:0,num:6,hill:true}
];

function width(m){
 // Slightly wider through villages and at the summit gantry; classic 4.7–5.2 m alpine road on the hairpins.
 if(m<720||m>18750)return 5.8;
 if(m>6450&&m<8050)return 5.6;
 if(m>9000)return 4.8;
 return 5.2;
}

function exposure(m){
 // Sheltered inside the lower pine gorge, increasingly exposed above the 1,550 m treeline.
 const alt=altitude(m);
 return clip((alt-1200)/850,.15,1);
}

export const tourmalet={
 heading,altitude,slope,
 field:sanremo.field,teams:sanremo.teams,
 features,finish:tourmaletFinish,track:Infinity,
 mountain:true,italy:false,
 exposure,town:mountainTown,
 trace:tourmaletChart(0),
 sector:m=>features.find(s=>m>=s.start&&m<s.end),
 next:m=>features.find(s=>s.start>m),
 width
};
