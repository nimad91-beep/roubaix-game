// Sweep opposite taps on sloping planes. Linearizing quantized Z makes
// successive samples land on terraces even when pixel offsets are exact.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const scatter=readFileSync(new URL('../race/scattering.js',import.meta.url),'utf8');
assert(scatter.includes('smoothstep(.0,.012,d-max(x,y))'));
const lens=readFileSync(new URL('../race/lens.js',import.meta.url),'utf8');
assert.match(lens,/uniform highp sampler2D depthMap/);
assert.match(lens,/floor\(axis.*size.*\)\/size/);
assert.match(lens,/float valley=smoothstep\(\.0,\.009,min\(a,b\)\)/);
assert.match(lens,/occlusion\+=\(absorb\(a\)\+absorb\(b\)\)\*valley/);
function smooth(x,a,b){
 const t=Math.max(0,Math.min(1,(x-a)/(b-a)));
 return t*t*(3-2*t);
}
const absorb=x=>smooth(x,.007,.062)*(1-smooth(x,.1,.39));
const contact=(a,b)=>(absorb(a)+absorb(b))*smooth(Math.min(a,b),0,.009);
assert(contact(.06,.03)>1,'Retain close two-sided occlusion');
assert.equal(contact(.28,0),0);
assert.equal(contact(.41,.44),0);
for(const bits of [11,12,16,24]){
 let before=0,after=0,rows=0;
 for(const height of [1.39,2.58,4.6,17])for(const H of [664,720,800,1080])for(const fov of [47,54,73]){
  const slope=Math.tan(fov*Math.PI/360)*2/(H*height);
  const max=2**bits-1,near=.09,far=500;
  for(const bank of [0,.17,-.27])for(let y=0;y<H;y++){
   const inv=1/22+y*slope;
   const sample=offset=>{
    const z=Math.round(max*(1-near*(inv+offset*slope))/(1-near/far))/max;
    return near*far/(far-z*(far-near));
   };
   const d=sample(0);
   if(d<1)break;
   rows++;
   let oldLight=0,light=0;
   for(let i=.5;i<10;i++){
    const radius=H/900*Math.sqrt(i*.1)*Math.min(19,64/d);
    const delta=Math.round(Math.sin(i*2.4)*radius)+bank*Math.round(Math.cos(i*2.4)*radius);
    const a=d-sample(delta),b=d-sample(-delta);
    oldLight+=(absorb(a)+absorb(b))*smooth(a+b,.009,.049);
    light+=contact(a,b);
   }
   // Extreme's wider colour bleed taps must also reject coplanar
   // terraces, even on a simulated low-precision depth sampler.
   for(let i=.5;i<8;i++){
    const radius=H*Math.min(.036,(.04+.026*i)/(d*Math.tan(fov*Math.PI/360)));
    const offset=Math.round(Math.sin(i*2.4)*radius)+bank*Math.round(Math.cos(i*2.4)*radius);
    const x=sample(offset),other=sample(-offset);
    assert.equal(smooth(d-Math.max(x,other),0,.012),0);
   }
   if(oldLight>0)before++;
   if(light>0)after++;
  }
 }
 console.log(bits,'bit depth, false contact rows',before,'→',after,'/',rows);
 if(bits===24)assert.equal(before,0);else assert.ok(before>100);
 assert.equal(after,0);
}
