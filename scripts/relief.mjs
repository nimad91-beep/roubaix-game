import assert from 'node:assert/strict';
import * as T from 'three';
import {columns,grid,relief,reliefBand,buildStones} from '../race/relief.js';

// Exhaust every possible fractional end strip. A consistent winding,
// exactly the expected area, two uses per interior edge and all 73
// end vertices ensure no mixed-resolution slit or overlapping triangle.
const stride=columns+1;
let grids=0;
for(let rows=1;rows<=44;rows++)for(const step of [1,2,4,8]){
 const index=grid(rows,step),edges=new Map();
 let area=0;
 function edge(a,b){
  const key=Math.min(a,b)*4000+Math.max(a,b);
  edges.set(key,(edges.get(key)??0)+(a>b?1:-1));
 }
 for(let j=0;j<index.length;j+=3){
  const a=index[j],b=index[j+1],c=index[j+2];
  const ax=a%stride,ay=Math.floor(a/stride);
  const cross=(b%stride-ax)*(Math.floor(c/stride)-ay)-(c%stride-ax)*(Math.floor(b/stride)-ay);
  assert(cross>0);
  assert(Math.max(a,b,c)<(rows+1)*stride);
  area+=cross;
  edge(a,b);edge(b,c);edge(c,a);
 }
 assert.equal(area,2*columns*rows);
 for(const [key,n] of edges)if(n){
  const a=Math.floor(key/4000),b=key%4000;
  if(a<columns&&b<stride||a>=rows*stride)assert.equal(b-a,1);
  else assert(a%stride===b%stride&&[0,columns].includes(a%stride));
  assert.equal(Math.abs(n),1);
 }
 for(const i of [0,rows*stride])for(let x=i;x<i+columns;x++)assert.equal(Math.abs(edges.get(x*4000+x+1)),1);
 grids++;
}
const geometry=new T.BufferGeometry(),data={vertices:0,triangles:0,bands:[],edges:[]};
for(let j=0;j<20;j++){
 reliefBand(data,new T.Vector3(0,0,j*2+1),j*2,j*2+2,1.8,1.8);
}
const at=d=>({pos:new T.Vector3(0,0,d),a:0});
assert.equal([...buildStones(geometry,data,at,{metres:x=>x},true,0,40)].length,20);
assert.equal(geometry.attributes.position.count,20*45*stride);
assert.equal(geometry.index.count,20*grid(44,1).length);
// Compare the strip-wise calculation directly to Three on the same triangles.
const copy=new T.BufferGeometry();
copy.setAttribute('position',new T.BufferAttribute(geometry.attributes.position.array.slice(0,45*stride*3),3));
copy.setIndex(new T.BufferAttribute(grid(44,1),1));
copy.computeVertexNormals();
assert(copy.attributes.normal.array.every((n,i)=>Math.abs(n-geometry.attributes.normal.array[i])<1e-6));
const select=relief(geometry,data.bands);
const eye=new T.Vector3(),all={intersectsSphere:()=>true};
function test(z){
 eye.z=z;select(eye,all);
 const count=geometry.drawRange.count;
 assert(count<=geometry.index.count);
 const version=geometry.index.version;
 select(eye,all);assert.equal(version,geometry.index.version);
 for(let i=0;i<count;i++)assert(geometry.index.array[i]<20*45*stride);
 return count;
}
const near=test(18),mid=test(-29),far=test(-100);
assert(near>mid&&mid>far&&far<near*.05);
assert(!select(eye,{intersectsSphere:()=>false}));
assert.equal(geometry.drawRange.count,0);
assert.equal(test(18),near);
globalThis.Image=class { decode(){} };
const {meadow,grassPatch}=await import('../race/roadside.js');
const layers=meadow(330),material=new T.MeshBasicMaterial();
const transforms=[0,12,35,65,112].map(z=>new T.Matrix4().makeTranslation(0,0,z));
for(const [i,g] of layers.entries()){
 const {position,stem}=g.attributes;
 assert.equal(position.count,stem.count);
 for(let j=0;j<position.count;j+=3){
  for(const k of ['getX','getY','getZ'])assert.equal(stem[k](j),stem[k](j+2));
  assert.equal(stem.getZ(j),g.userData.end);
 }
 const mesh=grassPatch(g,material,transforms);
 mesh.userData.grass(eye.set(0,0,0),all);
 assert.equal(mesh.count,4-i);
 mesh.userData.grass(eye,{intersectsSphere:b=>b.center.z>6});
 assert.equal(mesh.count,3-i);
 mesh.userData.grass(eye.set(0,0,1000),all);
 assert.equal(mesh.visible,false);
}
console.log({grids,sectionTriangles:[near/3,mid/3,far/3],grassLayers:layers.length});
