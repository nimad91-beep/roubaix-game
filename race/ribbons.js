// A full classic can run to 270,800 m. At that magnitude a Float32 UV
// skips centimetres between samples. Subtract whole cycles once per
// segment, never per vertex, so interpolation also works across a wrap.
export function textureOrigin(s,repeat){
 return 200*Math.floor(s/(200*repeat));
}

// Each strip has separate vertices on the two sides of a join. Match
// normals without welding UVs or reducing the number of texture seams
// available to the artists. Keep only the end rows for adjacent chunks.
export function smoothRows(geometry,edges,neighbors){
 const {position,normal}=geometry.attributes;
 const local=new Map(),ends=new Map();
 for(const [first,count,boundary] of edges){
  for(let i=first;i<first+count;i++){
   const key=position.getX(i)+','+position.getY(i)+','+position.getZ(i);
   const other=boundary?neighbors.find(m=>m?.has(key))?.get(key):local.get(key);
   const x=normal.getX(i),y=normal.getY(i),z=normal.getZ(i);
   if(other){
    const {attr,j,nx,ny,nz}=other;
    const size=Math.hypot(x+nx,y+ny,z+nz);
    if(size>1){
     const a=(x+nx)/size,b=(y+ny)/size,c=(z+nz)/size;
     normal.setXYZ(i,a,b,c);attr.setXYZ(j,a,b,c);
     if(attr!==normal)attr.needsUpdate=true;
    }
   }
   if(boundary||!other)(boundary?ends:local).set(key,{attr:normal,j:i,nx:x,ny:y,nz:z});
  }
 }
 return ends;
}
