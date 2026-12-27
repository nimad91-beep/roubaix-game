import * as T from 'three';
import {surface} from './weather.js';

// Material changes follow sector boundaries rather than the boundaries of
// the streamed geometry. The same row can straddle two separate meshes.
export function pavingType(sec,finish){
 if(finish!==259700)return sec.stars>=4?'moss':'setts';
 if(sec.num===19||sec.num===11||sec.num===29)return 'setts';
 if(sec.num===1||sec.num===8||sec.num===14)return 'moss';
 return sec.stars>=3?'pale':'pave';
}

// The scans have different height ranges. Scale their relief to a few cm
// and put the tyre contact plane at the worn top of the stones.
const profiles={
 setts:{depth:.058,bias:-.038,normal:1.04,scale:[1.03,1.03],light:1.19},
 pale:{depth:.092,bias:-.051,normal:1.17,scale:[1.21,1.23],light:.84},
 moss:{depth:.087,bias:-.047,normal:1.06,scale:[.85,.89],light:1.05},
 pave:{depth:.048,bias:-.028,normal:.93,scale:[1,1],light:1.10}
};

export function stoneMaterials(images,air){
 const mats={};
 for(const [id,p] of Object.entries(profiles)){
  const legacy=id==='pave';
  const map=images[id],depth=legacy?images.depth:images[id+'Data'],normal=legacy?images.relief:images[id+'N'];
  const material=new T.MeshStandardMaterial({map,side:T.DoubleSide,
   displacementMap:depth,displacementScale:p.depth,displacementBias:p.bias,
   normalMap:normal,normalScale:new T.Vector2(p.normal,p.normal),roughness:.79});
  material.onBeforeCompile=shader=>{
   const normalizeHeight=id==='pale'?'smoothstep(.402,.577,detail.r)':id==='moss'?'smoothstep(.33,.56,detail.r)':'smoothstep(.21,.76,detail.r)';
   Object.assign(shader.uniforms,{mossMap:{value:images.leafy_grass},seams:{value:depth},dirt:{value:images.earth}});
   shader.vertexShader='attribute float rural; varying float meadow; varying vec2 roadST;\n'+shader.vertexShader
    .replace('#include <uv_vertex>',`
     #include <uv_vertex>
     meadow=rural;
     roadST=uv;
     vec2 st=uv*vec2(${p.scale[0].toFixed(2)},${p.scale[1].toFixed(2)});
     // Vary the direction and spacing of joints while keeping colour,
     // geometry, normal and water maps in registration across chunks.
     st.x+=.024*sin(uv.y*1.94)+.016*sin(.57*uv.y+uv.x*2.7);
     st.y+=.019*sin(uv.y*2.7+uv.x*3.1)+.012*cos(uv.x*4.4-uv.y*.8);
     vMapUv=st;vNormalMapUv=st;vDisplacementMapUv=st;
    `);
   shader.fragmentShader='varying float meadow; varying vec2 roadST; uniform sampler2D mossMap,seams,dirt;\n'+shader.fragmentShader
    .replace('#include <map_fragment>',`
     #include <map_fragment>
     vec2 st=roadST;
     vec3 detail=texture2D(seams,vMapUv).rgb;
     float gap=1.-${normalizeHeight};
     float x=abs(st.x-1.);
     vec3 mud=texture2D(dirt,st*vec2(.55,.28)).rgb;
     float edge=smoothstep(.72,1.06,x+.075*sin(st.y*3.1));
     float drift=.035*sin(st.y*2.35)+.12*(mud.g-.12);
     float tracks=1.-smoothstep(.105,.41,abs(x-.49+drift));
     float wear=tracks*(.10+.32*meadow+.44*mud.g)*(1.-gap*.72);
     vec3 chalk=vec3(.62,.56,.47);
     vec3 granite=diffuseColor.rgb*vec3(1.,1.02,1.10)*${p.light.toFixed(2)};
     float occlusion=${legacy?'1.-gap*.25':'clamp(detail.b*1.12,.45,1.)'};
     vec3 base=mix(granite,chalk,wear);
     base=mix(base,mud*(.83+meadow*.36),clamp(.42*gap*gap+edge*.85,0.,1.));
     float crown=1.-smoothstep(.015,.16,abs(st.x-1.+drift));
     vec3 mossColor=texture2D(mossMap,st*vec2(2.8,1.3)).rgb;
     float broken=.47+.24*sin(st.y*4.68)+.17*sin(st.y*10.51)+1.4*mossColor.g;
     float tufts=smoothstep(.23,.71,crown*(.26+gap+mud.r*1.7)*broken);
     float weeds=smoothstep(.39,.8,gap+.42*mud.r)*(edge+crown*.26);
     diffuseColor.rgb=mix(base,mossColor*vec3(.66,.83,.31),min(.96,tufts*meadow+weeds));
     diffuseColor.rgb*=occlusion*(1.09+.96*mud.g);
     float rockRough=${legacy?'.76':'detail.g'};
    `);
  };
  surface(material,images,air,true,id);
  mats[id]=material;
 }
 return mats;
}
