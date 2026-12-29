import assert from 'node:assert/strict';
import {Race,modes} from '../race/sim.js';
import {service} from '../race/service.js';
import {createCyclist} from '../race/bike.js';
for(const moto of [true,false]){
 const g=service(moto);
 g.computeBoundingBox();
 assert(g.attributes.position.array.every(Number.isFinite));
 assert(g.boundingBox.max.x<1.2&&g.boundingBox.max.z<2.4);
}
const r=new Race(modes[1],21),p=r.player;
for(let i=0;i<30;i++)r.tick(.04,{sprint:true});
assert(p.stand>.98);
p.energy=12;
for(let i=0;i<30;i++)r.tick(.04,{brake:true});
assert(p.stand<.01&&p.fatigue>.6);
const model=createCyclist(0x2299ff,0xff9933);
model.update(1,12,10,false,0,0,0);
const seated=model.pelvis.getWorldPosition(model.group.position.clone());
model.update(1,12,10,true,0,1,0);
assert(model.pelvis.getWorldPosition(seated.clone()).y>seated.y+.08);
console.log('Service geometry, stand, recovery and fatigue passed');
