// Sweep a projected plane with the lens's opposing taps. Reciprocal depth
// is affine on a plane, so a+b should never signal contact here.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const lens=readFileSync(new URL('../race/lens.js',import.meta.url),'utf8');
assert.match(lens,/uniform highp sampler2D depthMap/);
assert.match(lens,/floor\(axis.*size.*\)\/size/);
for(const bits of [11,24]){
 let bands=0,rows=0;
 for(const height of [1.39,2.58,4.6,17])for(const H of [720,800,1080])for(const fov of [47,54,73]){
  const slope=Math.tan(fov*Math.PI/360)*2/(H*height);
  const max=2**bits-1,near=.09,far=500;
  for(let y=0;y<H;y++){
   const inv=1/22+y*slope;
   const sample=offset=>{
    const z=Math.round(max*(1-near*(inv+offset*slope))/(1-near/far))/max;
    return near*far/(far-z*(far-near));
   };
   const d=sample(0);
   if(d<1)break;
   rows++;
   for(let i=.5;i<10;i++){
    const dy=Math.round(Math.sin(i*2.4)*H/900*Math.sqrt(i*.1)*Math.min(19,64/d));
    const a=d-sample(dy),b=d-sample(-dy),h=Math.max(a,b);
    if(a+b>.009&&h>.007&&h<.39){bands++;break}
   }
  }
 }
 console.log(bits,'bit depth, false contact rows',bands,'/',rows);
 if(bits===24)assert.equal(bands,0);else assert.ok(bands>100);
}
