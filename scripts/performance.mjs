import assert from 'node:assert/strict';
import * as T from 'three';
import {WebGLAttributes} from 'three/src/renderers/webgl/WebGLAttributes.js';
import {upload} from '../race/uploads.js';

// Exercise Three's real upload path with a byte counter in place of a GPU.
for(const isWebGL2 of [true,false]){
 let bytes=0;
 const buffers=WebGLAttributes({
  createBuffer(){return {}},bindBuffer(){},bufferData(){},
  bufferSubData(target,offset,array,start=0,length=array.length){
   assert.equal(offset,0);assert.equal(start,0);
   assert(length<=array.length);
   bytes+=length*array.BYTES_PER_ELEMENT;
  }
 },{isWebGL2});
 const mesh=new T.InstancedMesh(new T.BufferGeometry(),new T.MeshBasicMaterial(),256);
 mesh.setColorAt(0,new T.Color());
 const attrs=[mesh.instanceMatrix,mesh.instanceColor,new T.InstancedBufferAttribute(new Float32Array(256*4),4)];
 for(const attr of attrs)buffers.update(attr,34962);
 for(const count of [256,0,8,1,128,256]){
  bytes=0;
  for(const attr of attrs){
   if(count)upload(attr,256); // previous submission skipped
   upload(attr,count);
   buffers.update(attr,34962);
  }
  assert.equal(bytes,count*(16+3+4)*4);
  if(count===8)console.log({isWebGL2,active:count,bytes,full:attrs.reduce((n,a)=>n+a.array.byteLength,0)});
 }
}
