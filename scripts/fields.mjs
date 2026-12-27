import assert from 'node:assert/strict';
import {Course,modes} from '../race/sim.js';
import {plot,farms} from '../race/farms.js';
import {Vector3} from 'three';
const band=farms(new Proxy({},{get:()=>null}));
const kinds=new Set();
let joins=0;
for(const mode of modes){
 const course=new Course(mode);
 for(const side of [-1,1]){
  const tiles=new Map();
  for(let d=Math.ceil(course.at(course.start)/40)*40;d<course.goal-2;d+=40){
   const parcel=plot(d,side,course);
   kinds.add(parcel.type);assert.deepEqual(parcel,plot(d,side,course));
   if(d%360!==0)continue;
   const line=z=>[3.8,5.4,7,9,12].map(x=>({x,d:z,pos:new Vector3(x*side,0,z)}));
   const previous=plot(d-1,side,course),next=plot(d+1,side,course);
   if(previous.type!==next.type||previous.n!==next.n)continue;
   tiles.clear();
   band(tiles,previous,[line(d-2),line(d)]);
   band(tiles,next,[line(d),line(d+2)]);
   assert.equal(tiles.size,1);
   const data=[...tiles.values()][0];
   for(const [key,n] of [['uv',10],['plot',15],['p',15]]){
    assert(data[key].every(Number.isFinite));
    assert.deepEqual(data[key].slice(n,2*n),data[key].slice(2*n,3*n));
   }
   assert(data.i.every(i=>i>=0&&i<data.p.length/3));
   joins++;
  }
 }
}
assert.equal(kinds.size,6);assert(joins>1000);
console.log({joins,materials:[...kinds]});
