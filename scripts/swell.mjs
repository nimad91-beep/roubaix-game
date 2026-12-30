// Bake a periodic directional wave spectrum. Store the two analytic
// derivatives in RG and the signed surface elevation in B.
import {writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
const n=768,h=new Float32Array(n*n*3),tau=Math.PI*2;
let seed=4391;
function random(){return (seed=seed*16807%2147483647)/2147483647}
const sin=new Float64Array(n);
for(let j=0;j<n;j++)sin[j]=Math.sin(j*tau/n);
for(let i=0;i<380;i++){
 const phi=random()*6.28,spread=(random()+random()-1)*1.25;
 const freq=3*Math.pow(63,random());
 const u=Math.round(Math.cos(spread)*freq),v=Math.round(Math.sin(spread)*freq);
 const amp=(.42+random())/Math.pow(freq,.96);
 const phase=Math.floor(phi*n/tau);
 for(let y=0;y<n;y++){
  let a=phase+y*v+n*n;
  for(let x=0;x<n;x++,a+=u){
   const b=(y*n+x)*3,d=sin[(a+n/4)%n]*amp;
   h[b]+=d*u;h[b+1]+=d*v;h[b+2]+=sin[a%n]*amp;
  }
 }
}
const sd=[0,0,0];
h.forEach((v,i)=>sd[i%3]+=v*v);
const raw=Buffer.from(h.map((v,i)=>Math.max(0,Math.min(255,128+37*n*v/Math.sqrt(sd[i%3])))));
const img=execFileSync('convert',['-size',n+'x'+n,'-depth','8','rgb:-','-quality','94','webp:-'],{input:raw});
writeFileSync('race/maps/swellData.js',"export default 'data:image/webp;base64,"+img.toString('base64')+"';\n");
