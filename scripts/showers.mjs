import assert from 'node:assert/strict';
import * as T from 'three';
import {climate,atmosphere,conditions} from '../race/weather.js';
import {wake} from '../race/dust.js';
globalThis.Image=class {decode(){}};
const {frontage,silo}=await import('../race/roadside.js');
import {paris} from '../race/events.js';

const scene=new T.Scene(),u=climate(),world={climate:u,cards:[],at:(x,l,y)=>({pos:new T.Vector3(l,y,x)})};
scene.fog=new T.FogExp2();
const sun=new T.DirectionalLight(),hemi=new T.HemisphereLight();
const update=atmosphere(scene,world,hemi,sun);
const rain=scene.children.find(o=>o.isLineSegments),lens=scene.getObjectByName('Lens beads');
const course={event:paris,metres:x=>x};
const trail=wake(scene,world,course),sprites=scene.children.find(o=>o.isInstancedMesh);
const focus=new T.Vector3(1,20,164659);
const attrs=lens.geometry.attributes;
assert.equal(attrs.bead.count,lens.geometry.instanceCount);
assert.equal(lens.material.uniforms.clockTime,u.elapsed);
assert.equal(rain.material.uniforms.velocity,u.velocity);
for(let i=0;i<attrs.bead.count;i++)assert(Math.abs(attrs.bead.getX(i))>.55);
function render(weather,time,m=164659){
 const player={m,v:12};
 update({time,weather,player,course},focus);
 const {rain:amount,wet}=conditions(weather,time);
 assert.equal(u.rainRate.value,amount);
 assert.equal(u.wetness.value,wet);
 assert.equal(rain.visible,amount>.01);
 assert.equal(lens.visible,amount>.01&&time>0);
 trail.reset();
 for(let bib=1;bib<=35;bib++)trail.wheel({v:12,x:m+bib,bib,m,lane:1},time);
 trail.finish();
 assert(sprites.count<=sprites.instanceMatrix.count);
 for(const a of [sprites.instanceMatrix,sprites.geometry.attributes.particle])assert(a.array.every(Number.isFinite));
 return [u.kitDirt.value,sun.intensity,hemi.intensity,scene.fog.density,sprites.count,...sprites.geometry.attributes.particle.array.slice(0,4*sprites.count)];
}
const wet=render('rain',9);
assert.deepEqual(render('rain',9),wet);
assert.equal(sprites.count,525);
assert.equal(u.woods.value,1);
assert(render('rain',67)[0]>wet[0]);
render('sun',10,114600);
assert.equal(sprites.count,0);
assert.equal(u.woods.value,0);
let dirt=0;
for(let t=0;t<=224;t+=.5){
 const current=render('dynamic',t);
 assert(current[0]>=dirt);
 dirt=current[0];
 if(t===79)assert(!rain.visible&&u.wetness.value>.8);
 if(t===112)assert.equal(u.wetness.value,0);
}
for(const g of [silo(),frontage(0),frontage(1),frontage(2)]){
 for(const a of Object.values(g.attributes))assert(a.array.every(Number.isFinite));
 assert(g.index.array.every(i=>i<g.attributes.position.count));
}
console.log('Two weather cycles, pause, droplet placement, wet and dry wakes, mud and scenery passed.');
