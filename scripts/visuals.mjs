import assert from 'node:assert/strict';
import {Scene,Vector3} from 'three';
import {barrier,bunting} from '../race/barrier.js';
import {shield} from '../race/equipment.js';
import {wake} from '../race/dust.js';
import {climate} from '../race/weather.js';
import {paris,ronde} from '../race/events.js';

const full=barrier(),simple=barrier(true);
for(const mesh of [full,simple,bunting([0x171719,0xf4cb18,0xc5272d]),shield()]){
 const n=mesh.attributes.position.count;
 for(const attribute of Object.values(mesh.attributes)){
  assert.equal(attribute.count,n);
  assert(attribute.array.every(Number.isFinite));
 }
 assert(mesh.index.array.every(i=>i<n));
 mesh.computeBoundingBox();
}
assert(simple.index.count<full.index.count);
for(const mesh of [full,simple]){
 const {x,y,z}=mesh.boundingBox.getSize(new Vector3());
 assert(x>.6&&x<.7&&y>1&&y<1.1&&z>1.95&&z<2.1);
}

for(const event of [paris,ronde]){
 const scene=new Scene(),world={climate:climate(),at:(x,l,h)=>({pos:new Vector3(l,h,x)})};
 let origin;
 const effects=wake(scene,world,{event,metres:x=>origin+x-24}),batch=scene.children[0];
 function run(time,v,wet,m,n=1){
  effects.reset();origin=m;
  world.climate.wetness.value=wet;
  for(let bib=1;bib<=n;bib++)effects.wheel({v,m,bib,lane:.9,x:24},time);
  effects.finish();
  assert(batch.count<=batch.instanceMatrix.count);
  const a=[...batch.instanceMatrix.array.slice(0,batch.count*16),
           ...batch.geometry.attributes.particle.array.slice(0,batch.count*4)];
  assert(a.every(Number.isFinite));return a;
 }
 const sector=event.features.find(s=>s.stars).start+42;
 assert(!run(1,11,0,50).length);
 assert(!run(1,3,1,sector).length);
 assert(run(1,11,1,50).length);
 const frozen=run(4,11,0,sector,35);
 assert.equal(batch.count,525);
 assert.deepEqual(run(4,11,0,sector,35),frozen);
 assert.notDeepEqual(run(4.05,11,0,sector,35),frozen);
 assert.notDeepEqual(run(4,11,1,sector,35),frozen);
}
console.log('Barrier dimensions, geometry, particle capacity, wet and dry wakes and paused time passed.');
