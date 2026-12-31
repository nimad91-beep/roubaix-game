import * as T from 'three';
import {textureOrigin} from './ribbons.js';

// Shared by the road mesh and the two tyre contacts. The displacement
// texture adds sub-stone relief on top of this continuous profile.
export function pavingHeight(d,l,half){
 const x=l/half;
 // Uneven wheel beds. The two sides collect water at different stations.
 const side=Math.sign(x),offset=Math.abs(x)-.59-.048*Math.sin(.71*d+side);
 const bed=Math.max(0,1-offset*offset*11);
 const rut=bed*bed*(.017+.011*Math.sin(.87*d+side*2)+.007*Math.cos(2.4*d+side));
 const rough=.006*x*x*Math.sin(l*18.1+d*11.7);
 return -.05*x*x-rut+rough;
}

// Each strip spans at most two metres. All levels share one vertex array,
// including the original normal and relief samples. The fans at both ends
// retain every boundary vertex even when neighbours use a different grid.
export const columns=72;
const grids=new Map();
export function grid(rows,step){
 const key=rows*10+step;
 if(grids.has(key))return grids.get(key);
 const indices=[],stride=columns+1;
 for(let y=0;y<rows;y+=step){
  const next=Math.min(rows,y+step);
  for(let x=0;x<columns;x+=step){
   const a=y*stride+x,b=next*stride+x;
   if(!y){
    for(let i=0;i<step;i++)indices.push(a+i,a+i+1,b+step);
   }else indices.push(a,a+step,b+step);
   if(next===rows){
    for(let i=0;i<step;i++)indices.push(a,b+i+1,b+i);
   }else indices.push(a,b+step,b);
  }
 }
 const array=new Uint16Array(indices);
 grids.set(key,array);
 return array;
}

export function reliefBand(data,centre,s,t,a,b,samples=22){
 const rows=Math.ceil((t-s)*samples);
 const bounds=new T.Sphere(centre,Math.hypot((t-s)*.5,Math.max(a,b))+.4);
 data.bands.push({first:data.vertices,rows,bounds,s,t,a,b});
 data.vertices+=(columns+1)*(rows+1);
 data.triangles+=2*columns*rows;
}

// Accumulate the same area-weighted normals as Three on the full grid.
// Each strip is independent, so this work can yield between strips.
// No full-resolution index array needs to be allocated for far sections.
function normals(p,n,first,rows){
 const src=grid(rows,1),offset=first*3;
 for(let i=0;i<src.length;i+=3){
  const a=offset+3*src[i],b=offset+3*src[i+1],c=offset+3*src[i+2];
  const ax=p[a]-p[b],ay=p[a+1]-p[b+1],az=p[a+2]-p[b+2];
  const cx=p[c]-p[b],cy=p[c+1]-p[b+1],cz=p[c+2]-p[b+2];
  const x=cy*az-cz*ay,y=cz*ax-cx*az,z=cx*ay-cy*ax;
  n[a]+=x;n[a+1]+=y;n[a+2]+=z;
  n[b]+=x;n[b+1]+=y;n[b+2]+=z;
  n[c]+=x;n[c+1]+=y;n[c+2]+=z;
 }
 const end=offset+3*(columns+1)*(rows+1);
 for(let i=offset;i<end;i+=3){
  const x=n[i],y=n[i+1],z=n[i+2],len=Math.sqrt(x*x+y*y+z*z)||1;
  n[i]=x/len;n[i+1]=y/len;n[i+2]=z/len;
 }
}

export function* buildStones(g,data,at,course,french,begin,end){
 const {vertices,triangles,bands,edges}=data;
 const p=new Float32Array(3*vertices),normal=new Float32Array(3*vertices);
 const uv=new Float32Array(2*vertices),rural=new Float32Array(2*vertices);
 const box=new T.Box3();
 for(const {first,rows,bounds,s,t,a,b} of bands){
  const origin=textureOrigin(s,1.49);
  edges.push([first,columns+1,s===begin],[first+rows*(columns+1),columns+1,t===end]);
  box.union(bounds.getBoundingBox(new T.Box3()));
  for(let row=0;row<=rows;row++){
   const v=row/rows,d=s+(t-s)*v,half=a+(b-a)*v;
   const {pos,a:turn}=at(d);
   const sin=Math.sin(turn),cos=Math.cos(turn),m=course.metres(d);
   const meadow=french&&m>184000&&m<252900?1:0;
   for(let j=0;j<=columns;j++){
    const x=2*j/columns-1,l=x*half,i=first+row*(columns+1)+j;
    const h=pavingHeight(d,l,half);
    rural[2*i]=meadow;rural[2*i+1]=h;
    p[3*i]=pos.x-l*cos;p[3*i+1]=pos.y+h;p[3*i+2]=pos.z+l*sin;
    uv[2*i]=1+x;uv[2*i+1]=d/1.49-origin;
   }
  }
  normals(p,normal,first,rows);
  yield;
 }
 g.boundingSphere=box.getBoundingSphere(new T.Sphere());
 g.setAttribute('position',new T.BufferAttribute(p,3));
 g.setAttribute('normal',new T.BufferAttribute(normal,3));
 g.setAttribute('uv',new T.BufferAttribute(uv,2));
 g.setAttribute('rural',new T.BufferAttribute(rural,2));
 const Index=vertices>=65535?Uint32Array:Uint16Array;
 g.setIndex(new T.BufferAttribute(new Index(triangles*3),1));
}

// Keep one draw per section. Repack the existing index buffer only on a
// visibility or detail change. Besides reducing distant triangles, cutting
// unseen strips avoids submitting a whole 40 m section behind the camera.
export function relief(geometry,bands){
 const attr=geometry.index.setUsage(T.DynamicDrawUsage);
 return (eye,frustum)=>{
  let changed=false;
  for(const band of bands){
   const {bounds,step}=band;
   const d=bounds.distanceToPoint(eye);
   const level=!frustum.intersectsSphere(bounds)?0:
     d<(step===1?17:15)?1:d<(step<=2?37:33)?2:d<(step<=4?78:70)?4:8;
   if(level!==step){band.step=level;changed=true}
  }
  if(changed){
   let count=0;
   for(const {first,rows,step} of bands)if(step){
    const src=grid(rows,step);
    for(let i=0;i<src.length;i++)attr.array[count++]=first+src[i];
   }
   geometry.setDrawRange(0,count);
   if(count){
    attr.clearUpdateRanges();attr.addUpdateRange(0,count);
    attr.needsUpdate=true;
   }
  }
  return geometry.drawRange.count>0;
 };
}
