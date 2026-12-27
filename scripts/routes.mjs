// node scripts/routes.mjs /path/to/roubaix.gpx /path/to/flanders.gpx
// Cyclingstage 2024, https://cdn.cyclingstage.com/images/{paris-roubaix,tour-of-flanders}/2024/route.gpx
import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';

function generate(source,name,count,finish,anchors){
 const xml=readFileSync(source,'utf8');
 const points=[],rad=Math.PI/180,unit=6371000*rad;
 let x=0,y=0,d=0;
 for(const [,lat,lon,height] of xml.matchAll(/<trkpt lat="([^"]+)" lon="([^"]+)">\s+<ele>([^<]+)<\/ele>/g)){
  const prev=points.at(-1);
  if(prev){
   const dx=(lon-prev.lon)*unit*Math.cos((+lat+prev.lat)*rad/2);
   const dy=(lat-prev.lat)*unit;
   d+=Math.hypot(dx,dy);x+=dx;y+=dy;
  }
  points.push({lat:+lat,lon:+lon,height:+height,x,y,d});
 }
 assert.equal(points.length,count,'Check anchor indices before changing GPX version');
 // Piecewise distance calibration. Keep the published event distances and the
 // saved-race coordinate system, including the express-mode compression cuts.
 anchors=[[0,0],...anchors,[count-1,finish]];
 let j=1;
 for(let i=0;i<count;i++){
  if(i>anchors[j][0])j++;
  const [a,start]=anchors[j-1],[b,end]=anchors[j];
  points[i].m=start+(end-start)*(points[i].d-points[a].d)/(points[b].d-points[a].d);
 }
 const unique=points.filter((p,i)=>p.d!==points[i+1]?.d);
 let k=1;
 function sample(m,key){
  m=Math.min(finish,Math.max(0,m));
  while(unique[k].m<m)k++;
  while(unique[k-1].m>m)k--;
  const p=unique[k-1],q=unique[k];
  return p[key]+(q[key]-p[key])*(m-p.m)/(q.m-p.m);
 }
 const data=Buffer.alloc(4*(1+finish/5));
 for(let m=0;m<=finish;m+=5){
  // Centred chord rejects one-metre GPS zigzags without delaying a turn.
  const delta=key=>sample(m+10,key)-sample(m-10,key);
  const a=Math.atan2(delta('x'),delta('y'));
  // Integer GPX heights are noisy. Smooth symmetrically before differentiating.
  let h=0,w=0;
  for(let t=-65;t<=65;t+=5){
   const weight=Math.exp(-.5*(t/22)**2);
   h+=sample(m+t,'height')*weight;w+=weight;
  }
  data.writeInt16LE(Math.round(a*10000),4*m/5);
  data.writeInt16LE(Math.round(100*h/w),4*m/5+2);
 }
 const left=Math.min(...points.map(p=>p.x)),top=Math.max(...points.map(p=>p.y));
 const scale=name==='profile'?100:150;
 const trace=[];
 for(let m=0;m<=finish;m+=500)trace.push([4+Math.round((sample(m,'x')-left)/scale),4+Math.round((top-sample(m,'y'))/scale)]);
 const file='race/'+name+'.js';
 const roster=name==='belgium'?readFileSync(file,'utf8').match(/export const startList=.*/)[0]+'\n':'';
 writeFileSync(file,`// Cyclingstage 2024 GPX. Regenerate with scripts/routes.mjs.
import {profile} from './gps.js';
export const {altitude,heading,slope}=profile('${data.toString('base64')}');
export const trace=${JSON.stringify(trace)};
${roster}`);
 console.log(name,points.length,'GPX points,',Math.round(d),'m, map extent',Math.max(...trace.map(p=>p[0])),Math.max(...trace.map(p=>p[1])));
}

// [zero-based GPX point, roadbook metre]. The sector-edge correspondences
// are estimates from the junctions and straight runs, not surveyed boundaries.
generate(process.argv[2],'profile',13322,259700,[
 [8075,164400],[8139,166700], // Arenberg straight, before the late chicane revision
 [10464,211100],[10579,214100], // Mons-en-Pévèle
 [11282,226400],[11299,226900], // Moulin-de-Vertain
 [12182,242500],[12312,244600], // Carrefour de l'Arbre
 [13263,258900] // stadium entry
]);
generate(process.argv[3],'belgium',12651,270800,[
 [10110,219540],[10141,219900], // first Paterberg
 [10439,225600],[10497,226200], // Koppenberg
 [12102,257240],[12132,257600] // final Paterberg
]);
