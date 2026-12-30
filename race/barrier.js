import * as T from 'three';

// One two-metre movable crowd barrier. Local Z follows the road. Sweep
// rings along the bends so the highlight runs around each welded corner.
export function barrier(simple=false){
 const positions=[],normals=[],colors=[],indices=[];
 const V=T.Vector3;
 function tube(points,radius,shade=1,sides=simple?4:8){
  const path=points.map(p=>new V(...p));
  const axis=new V(),a=new V(),b=new V(),normal=new V();
  for(let i=0;i<path.length;i++){
   axis.subVectors(path[Math.min(i+1,path.length-1)],path[Math.max(0,i-1)]).normalize();
   a.set(Math.abs(axis.x)<.95?1:0,Math.abs(axis.x)<.95?0:1,0);
   b.crossVectors(axis,a).normalize();
   a.crossVectors(b,axis);
   const start=positions.length/3;
   for(let j=0;j<sides;j++){
    const u=j*Math.PI*2/sides;
    normal.copy(a).multiplyScalar(Math.cos(u)).addScaledVector(b,Math.sin(u));
    normals.push(...normal.toArray());
    positions.push(...normal.multiplyScalar(radius).add(path[i]).toArray());
    const light=shade*(.69+.31*Math.min(1,path[i].y*2));
    colors.push(light,light,light);
    const p=start+j,q=start+(j+1)%sides;
    if(i)indices.push(p-sides,q-sides,p,p,q-sides,q);
   }
  }
 }
 const hoop=[[0,.145,-.962]];
 for(const k of [-1,1]){
  const n=simple?1:5;
  for(let i=0;i<=n;i++){
   const angle=(k<0?i/n:1-i/n)*Math.PI/2;
   hoop.push([0,.956+.09*Math.sin(angle),k*(.872+.09*Math.cos(angle))]);
  }
 }
 hoop.push([0,.145,.962]);
 tube(hoop,.019);
 tube([[0,.155,-.966],[0,.155,.966]],.017);
 for(let i=-7;i<=7;i++){
  const z=i*.12;
  tube([[0,.155,z],[0,1.046,z]],.007,.82,simple?3:6);
 }
 for(const k of [-1,1]){
  const z=.962*k;
  tube([[-.31,.014,z],[0,.15,z],[.31,.014,z]],.019);
  if(simple)continue;
  for(const sign of [-1,1]){
   tube([[.235*sign,.048,z],[.322*sign,.009,z]],.021,.39);
  }
  for(const h of [.35,.83]){
   tube([[0,h-.024,z],[0,h+.024,z]],.022,.76);
   tube([[0,h,z],[0,h,k*1.005],[0,h-.038,k*1.005]],.008,.86);
  }
 }
 const g=new T.BufferGeometry();
 for(const [name,array] of [['position',positions],['normal',normals],['color',colors]])
  g.setAttribute(name,new T.Float32BufferAttribute(array,3));
 g.setIndex(indices);
 return g;
}

export function galvanized(){
 const m=new T.MeshStandardMaterial({color:0xc2c7ca,metalness:.22,roughness:.46,vertexColors:true});
 // Broad sky and dark ground reflections on the zinc tubing.
 m.customProgramCacheKey=()=>'zinc';
 m.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 r=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
   float sky=smoothstep(-.15,.22,r.y);
   outgoingLight=outgoingLight*(.59+.42*sky)+vec3(.17,.19,.22)*sky;
   #include <opaque_fragment>
  `);
 };
 return m;
}

// Sewn tricolour draped over the rail with a rolled upper fold.
export function bunting(palette){
 const p=[],indices=[],color=[];
 for(let stripe=0;stripe<3;stripe++){
  const base=new T.Color(palette[stripe]);
  for(let j=0;j<=14;j++){
   const t=j/14;
   for(let i=0;i<=12;i++){
    const u=(stripe+i/12)/3;
    const wave=Math.sin(u*39+t*.84)+.44*Math.sin(u*71-1.6*t);
    const fold=.021*wave*(.31+t);
    const over=j<2?.04*(2-j):0;
    p.push(.052+fold+.035*t-over,1.08-t*.86-.05*Math.sin(u*Math.PI)*t+(j===0?-.064:0),(u-.5)*1.62+.016*t*wave);
    const shade=(.95+wave*.116)*(j===14?.69:1);
    color.push(base.r*shade,base.g*shade,base.b*shade);
    const n=p.length/3-1;
    if(i&&j)indices.push(n-14,n-13,n,n-14,n,n-1);
   }
  }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));
 g.setAttribute('color',new T.Float32BufferAttribute(color,3));
 g.setIndex(indices);g.computeVertexNormals();return g;
}

// A shared wind field for roadside pennants and the much less mobile
// bunting. The stitch line on the pole (or rail) stays fixed.
export function raceFlags(air){
 const nations=[[0x101214,0xffcf19,0xc82c30],[0x173b87,0xfffaf3,0xdf2836],[0x148555,0xfffcf4,0xd73136]];
 const draped=nations.map(bunting);
 const flying=nations.map(palette=>{
  const positions=[],indices=[],colors=[];
  for(let stripe=0;stripe<3;stripe++){
   const colour=new T.Color(palette[stripe]);
   for(let j=0;j<=9;j++)for(let i=0;i<=10;i++){
    const u=(stripe+i/10)/3,v=j/9;
    positions.push(1.19*u,.39-.78*v,0);
    const shade=(j===0||j===9)?.77:1;
    colors.push(colour.r*shade,colour.g*shade,colour.b*shade);
    const n=positions.length/3-1;
    if(j&&i)indices.push(n-12,n-11,n,n-12,n,n-1);
   }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.setIndex(indices);geo.computeVertexNormals();
  return geo;
 });
 const position={value:new T.Vector3()};
 function fabric(onPole){
  const m=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide});
  m.customProgramCacheKey=()=>onPole?'flag-flight':'flag-rail';
  m.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,{clockTime:air.elapsed,film:air.wetness,rider:position});
   shader.vertexShader='uniform float clockTime,film; uniform vec3 rider; varying float folds;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    vec3 anchor=instanceMatrix[3].xyz;
    float phase=mod(dot(anchor.xz,vec2(.31,.22)),6.2832);
    float gust=(.86+.2*sin(clockTime*2.7+phase)+.23*cos(clockTime*1.14))*(1.-film*.41);
    ${onPole?`
     float reach=position.x/1.19;
     float wave=phase+clockTime*6.9-position.x*6.6+position.y*1.13;
     float ripple=sin(wave)+.31*sin(wave*2.68-position.y*2.);
     transformed.z+=gust*reach*ripple*.153;
     transformed.x-=reach*(.09+.055*gust*sin(wave+1.6));
     transformed.y+=reach*(.065*gust*cos(wave)-.069-film*.159);
     folds=.91+.16*gust*cos(wave);
    `:`
     float loose=1.-smoothstep(.15,1.,position.y);
     float rush=1.-smoothstep(2.,6.,distance(rider,anchor));
     float wave=phase+clockTime*5.7+position.z*7.9+position.y*6.;
     transformed.x+=loose*gust*(.024+.046*rush)*(1.+sin(wave));
     transformed.y+=loose*gust*(.015+.025*rush)*cos(wave);
     folds=1.+loose*gust*(.12+.08*rush)*cos(wave);
    `}
   `);
   shader.fragmentShader='varying float folds;\n'+shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n diffuseColor.rgb*=folds;');
  };
  return m;
 }
 return {draped,flying,poleCloth:fabric(true),railCloth:fabric(false),position};
}

// Hand-drawn rampant lion silhouette on the same fluttering mesh as the
// national flags. Separate UVs keep the heraldry continuous across stripes.
export function flandersFlag(flags){
 const g=flags.flying[0].clone(),p=g.attributes.position,uv=[];
 for(let i=0;i<p.count;i++){
  uv.push(p.getX(i)/1.19,p.getY(i)/.78+.5);
  g.attributes.color.setXYZ(i,1,1,1);
 }
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 const c=document.createElement('canvas');c.width=640;c.height=420;
 const a=c.getContext('2d');a.fillStyle='#ffce08';a.fillRect(0,0,640,420);
 a.fillStyle=a.strokeStyle='#171715';
 if(typeof Path2D!=='undefined'){
  a.fill(new Path2D('M305 65 L292 31 270 47 230 46 209 61 168 67 179 93 204 89 222 108 189 110 194 124 237 130 225 160 252 145 236 191 265 172 307 236 333 254 290 277 275 326 207 350 189 341 164 368 206 364 193 387 232 371 306 357 329 325 374 311 409 330 455 331 463 362 423 367 399 390 443 382 497 391 484 304 425 288 396 236 348 191 348 166 383 177 350 127 371 130 340 90 346 67 310 81 Z'));
  a.lineWidth=28;a.lineJoin='round';a.lineCap='round';
  a.stroke(new Path2D('M289 132 L189 170 130 104 M305 183 L237 240 163 225 M378 252 C530 271 408 51 501 48 C593 51 528 144 519 180 Q506 223 543 229'));
  for(const [x,y] of [[130,104],[163,225],[540,229]]){
   a.save();a.translate(x,y);
   a.fill(new Path2D('M13 18 L-38 14 -16 -2 -47 -20 -6 -16 -12 -47 16 -18 30 -28 Z'));a.restore();
  }
  a.fillStyle='#ffce08';a.fillRect(236,65,16,8);
 }
 const m=new T.MeshStandardMaterial({side:T.DoubleSide,map:new T.CanvasTexture(c),vertexColors:true});
 m.map.colorSpace=T.SRGBColorSpace;m.onBeforeCompile=flags.poleCloth.onBeforeCompile;
 m.customProgramCacheKey=()=> 'flandersLion';
 return [g,m];
}
