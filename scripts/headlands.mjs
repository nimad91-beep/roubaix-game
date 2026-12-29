import assert from 'node:assert/strict';
import {inlandAxis} from '../race/liguria.js';
import {Course,modes} from '../race/sim.js';
import {sanremo,features,chart,coast,finish} from '../race/poggio.js';
globalThis.Image=class{decode(){}};
const {path}=await import('../race/world.js');
const at=path(new Course(modes[11]));
const inland=s=>{
 const a=at(s).a,n=inlandAxis(at,s);
 return -Math.cos(a)*n.x+Math.sin(a)*n.y;
};
assert(inland(247904)>.4&&inland(248108)<-.4);
for(let m=coast;m<finish;m++){
 const a=at(m),b=at(m+1);
 assert(Math.abs(a.pos.y-sanremo.altitude(m))<1e-6);
 assert(Math.abs(b.pos.y-a.pos.y-sanremo.slope(m))<1e-6);
 assert(inlandAxis(at,m).dot(inlandAxis(at,m+1))>.999);
}
for(const [i,z] of [67,61,130,239,160].entries()){
 const f=features[i];
 assert.equal(sanremo.altitude(f.end),z);
 assert.equal(sanremo.sector(f.start),f);
 assert.equal(sanremo.next(f.start-1),f);
}
assert(sanremo.exposure(276077)<sanremo.exposure(275800));
assert(sanremo.exposure(275800)<sanremo.exposure(248108));
for(const [i,length] of [9300,27300,54500].entries()){
 const c=new Course(modes[9+i]);
 assert.equal(c.goal-c.at(c.start),length);
 const points=chart(c.start);
 assert.equal(points.at(-1)[0],465);
 assert.equal(points.length,length/100+1);
}
console.log('54,500 metre samples, five summits, three charts, tunnel exposure and both arms of Capo Berta passed.');
