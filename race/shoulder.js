import * as T from 'three';
import {rng} from './art.js';

// A patch of broken, half-buried stone chips. Batched over four metres.
export function chips(){
 const r=rng(281),p=[],c=[],i=[];
 for(let n=0;n<106;n++){
  const x=r()-.5,z=r()-.5,w=.006+.036*r()**3,d=w*(.4+r()*.65),h=.44*w;
  const j=p.length/3,shade=.24+.57*r();
  for(let k=0;k<6;k++){
   const a=k*Math.PI*.4;
   p.push(x+(k===5?.18:Math.cos(a))*w,k===5?h:-.012,z+(k===5?.1:Math.sin(a))*d);
   const v=shade*(k===5?1:.27);
   c.push(v,v*.91,v*.76);
  }
  for(let k=0;k<5;k++)i.push(j+5,j+(k+1)%5,j+k);
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));
 g.setAttribute('color',new T.Float32BufferAttribute(c,3));
 g.setIndex(i);g.computeVertexNormals();return g;
}

export function vergeMaterial(images,air){
 const m=new T.MeshStandardMaterial({map:images.earth,normalMap:images.farm_soilN,normalScale:new T.Vector2(.61,.61),side:T.DoubleSide});
 m.customProgramCacheKey=()=>'grassy-margin';
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{sward:{value:images.leafy_grass},wet:air.wetness});
  s.fragmentShader='uniform sampler2D sward; uniform float wet;\n'+s.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   vec2 st=vMapUv;
   st.x+=.025*sin(74.*.03141592654*st.y);
   st.y+=.21*sin(23.*.03141592654*st.y);
   vec3 grass=texture2D(sward,st*vec2(.73,.65)).rgb;
   float border=st.x+.042*sin(124.*.03141592654*st.y)+.015*sin(732.*.03141592654*st.y)+.34*(grass.g-.13);
   float green=smoothstep(.026,.16,border);
   float trail=1.-smoothstep(.011,.047,abs(st.x-.056));
   vec3 dirt=diffuseColor.rgb*(1.15-.48*trail)+vec3(.038,.033,.024);
   diffuseColor.rgb=mix(dirt,grass*vec3(.47,.85,.39),green)*(1.-wet*.39);
  `);
 };
 return m;
}
