import * as T from 'three';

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

export function reliefBand(data,rows,centre,length,half){
 const bounds=new T.Sphere(centre,Math.hypot(length*.5,half)+.4);
 (data.bands??=[]).push({first:data.p.length/3,rows,bounds});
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
