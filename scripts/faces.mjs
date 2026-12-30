import assert from 'node:assert/strict';
import * as T from 'three';
import {fanRow} from '../race/supporters.js';
import {expression} from '../race/portraits.js';
import {createCyclist} from '../race/bike.js';

const faces=new Set(),tiles=new Set();
const frame=new T.InstancedBufferAttribute(new Float32Array(4),4);
const at=(s,l,h)=>({a:0,pos:new T.Vector3(-l,h,s)});
for(let i=1;i<=200;i++){
 const rider={bib:i,sprint:i%2===0,fatigue:i/200,stand:.5};
 expression(frame,0,rider,9);
 const sample=frame.array.slice();
 const [x,y,blink,effort]=sample;
 assert(x>=0&&x<4&&y>=0&&y<4&&blink>=0&&blink<=1&&effort>=0&&effort<=1);
 tiles.add(y*4+x);
 expression(frame,0,rider,500);
 assert.equal(frame.getX(0),x);assert.equal(frame.getY(0),y);
 expression(frame,0,rider,9);
 assert.deepEqual(frame.array,sample);
 const row=fanRow(at,i*4,3,1,0);
 assert.deepEqual(row,fanRow(at,i*4,3,1,0));
 for(const fan of row){
  const [u,v,w,h]=fan.portrait;
  assert(u>=0&&v>=0&&u+w<=1254&&v+h<=1254&&w>0&&h>0);
  assert(Number.isInteger(fan.hand)&&Number.isInteger(fan.hair));
  faces.add(fan.portrait.join(','));
 }
}
assert.equal(tiles.size,16);
assert.equal(faces.size,64);
const cyclist=createCyclist(0x2299ff,0xff9933);
let heads=0;
cyclist.group.traverse(o=>{
 if(o.material?.userData.surface==='face')heads++;
});
assert.equal(heads,1);
console.log({riderTiles:tiles.size,spectatorTiles:faces.size,heads});
