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
   shader.vertexShader='attribute vec2 rural; uniform float wetness; varying float meadow,waterline; varying vec2 roadST;\n'+shader.vertexShader
    .replace('#include <uv_vertex>',`
     #include <uv_vertex>
     meadow=rural.x;
     roadST=uv;
     vec2 st=uv*vec2(${p.scale[0].toFixed(2)},${p.scale[1].toFixed(2)});
     // Vary the direction and spacing of joints while keeping colour,
     // geometry, normal and water maps in registration across chunks.
     // Integer harmonics over the same 200-tile period as textureOrigin.
     float phase=uv.y*.03141592654;
     st.x+=.105*sin(12.*phase)+.024*sin(phase*62.)+.016*sin(18.*phase+uv.x*2.7);
     st.y+=.24*sin(13.*phase+uv.x*.58)+.019*sin(phase*86.+uv.x*3.1)+.012*cos(uv.x*4.4-phase*25.);
     vMapUv=st;vNormalMapUv=st;vDisplacementMapUv=st;
    `).replace('#include <displacementmap_vertex>',`
     // Each rut holds a separate lens of water. Raise submerged samples
     // to its level, following the local road grade rather than world Y.
     float stoneY=texture2D(displacementMap,vDisplacementMapUv).r*displacementScale+displacementBias;
     float lateral=abs(roadST.x-1.);
     float bank=smoothstep(.70,.92,lateral);
     waterline=-.040-.042*(1.-wetness)-.068*bank-rural.y;
     // Taper sub-stone displacement continuously before thinning the
     // distant mesh. Keep normal maps and the wet wheel beds throughout.
     float relief=1.-smoothstep(10.,17.,length(cameraPosition-position));
     transformed.y+=mix(stoneY,max(stoneY,waterline),smoothstep(.2,.8,wetness))*relief;
    `);
   shader.fragmentShader='varying float meadow,waterline; varying vec2 roadST; uniform sampler2D mossMap,seams,dirt;\n'+shader.fragmentShader
    .replace('#include <map_fragment>',`
     #include <map_fragment>
     vec2 st=roadST;
     vec3 detail=texture2D(seams,vMapUv).rgb;
     float gap=1.-${normalizeHeight};
     float level=waterline-(detail.r*${p.depth.toFixed(3)}+${p.bias.toFixed(3)});
     float standing=smoothstep(-.001,.002,level)*smoothstep(.2,.8,wetness);
     float x=abs(st.x-1.);
     vec3 mud=texture2D(dirt,st*vec2(.55,.28)).rgb;
     float phase=st.y*.03141592654;
     float edge=smoothstep(.75,1.05,x+.055*sin(phase*99.)+.52*(mud.r-.18));
     float drift=-.048*sin(34.*phase+sign(st.x-1.))+.16*(mud.g-.12);
     float tracks=1.-smoothstep(.105,.41,abs(x-.59+drift));
     float wear=tracks*(.10+.32*meadow+.44*mud.g)*(1.-gap*.72);
     vec3 chalk=vec3(.52,.48,.41);
     vec3 granite=diffuseColor.rgb*vec3(1.,1.02,1.10)*${p.light.toFixed(2)};
     float occlusion=${legacy?'1.-gap*.25':'clamp(detail.b*1.12,.45,1.)'};
     // Retain the individual stone colours under dust instead of
     // painting opaque stripes across the wheel beds.
     vec3 base=mix(granite,chalk*(.42+granite.g*1.72),wear);
     base*=1.-.47*gap*gap;
     base=mix(base,mud*(.83+meadow*.36),clamp(.42*gap*gap+edge*.85,0.,1.));
     float crown=1.-smoothstep(.015,.16,abs(st.x-1.+drift));
     vec3 mossColor=texture2D(mossMap,st*vec2(2.8,1.3)).rgb;
     float broken=.47+.24*sin(phase*149.)+.17*sin(phase*335.)+1.4*mossColor.g;
     float tufts=smoothstep(.23,.71,crown*(.26+gap+mud.r*1.7)*broken);
     float weeds=smoothstep(.39,.8,gap+.42*mud.r)*(edge+crown*.26);
     diffuseColor.rgb=mix(base,mossColor*vec3(.66,.83,.31),min(.96,tufts*meadow+weeds));
     diffuseColor.rgb*=occlusion*(.96+1.04*mud.g);
     float rockRough=${legacy?'.76':'detail.g'};
     if(extreme>.5){
      // Use the scanned height field to find chipped lips without
      // drawing a regular grid over the stones. Fade below pixel scale.
      float resolved=1.-smoothstep(.012,.065,length(fwidth(st)));
      float brokenLip=smoothstep(.04,.31,gap)*(1.-smoothstep(.34,.82,gap));
      float exposed=brokenLip*resolved*smoothstep(.025,.19,mud.g+granite.g*.45);
      float patina=texture2D(cloudTexture,st*vec2(.31,.075)).r;
      float earth=clamp((edge+.38*crown*meadow)*(.5+patina),0.,1.);
      diffuseColor.rgb*=mix(vec3(.84,.86,.92),vec3(1.17,1.10,1.),patina);
      diffuseColor.rgb+=granite*exposed*.28*(1.-standing);
      diffuseColor.rgb=mix(diffuseColor.rgb,mud,earth*gap*.44);
      rockRough=clamp(rockRough+.21*exposed+.16*earth-.15*tracks*(1.-gap),.08,1.);
     }
    `);
  };
  surface(material,images,air,true,id);
  mats[id]=material;
 }
 return mats;
}

// Keep paint in road coordinates while the aggregate repeats at a much
// finer scale. A second, oblique sample breaks up the scanned tile.
export function asphalt(images,air,marked=true){
 const road=new T.MeshStandardMaterial({map:images.tarmac,side:T.DoubleSide,
  normalMap:images.tarN,normalScale:new T.Vector2(.72,.72),roughness:.83});
 road.onBeforeCompile=shader=>{
  if(marked){
   shader.uniforms.sloganMap={value:images.chalk};
   shader.vertexShader='attribute vec2 slogan; varying vec2 chalkUV;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nchalkUV=slogan;');
   shader.fragmentShader='uniform sampler2D sloganMap; varying vec2 chalkUV;\n'+shader.fragmentShader;
  }
  shader.uniforms.grit={value:images.earth};
  shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`
   #include <uv_vertex>
   // Oblique axes keep long cracks from repeating in parallel columns.
   // Each coefficient along the road wraps exactly after 200 UV tiles.
   vNormalMapUv=mat2(4.12,.84,-1.08,5.29)*uv;
  `);
  shader.fragmentShader='uniform sampler2D grit;\n'+shader.fragmentShader
   .replace('#include <map_fragment>',`
    vec2 laneUV=vMapUv;
    float across=abs(laneUV.x-.5);
    vec3 aggregate=texture2D(map,vNormalMapUv).rgb;
    vec3 coarse=texture2D(map,mat2(.71,1.42,-1.84,.93)*laneUV+.049*sin(laneUV.y*.03141592654*vec2(57.,125.))).rgb;
    vec3 fines=texture2D(grit,laneUV*vec2(1.64,1.3)).rgb;
    float wheels=1.-smoothstep(.017,.094,abs(abs(across-.25)-.108));
    float edge=smoothstep(.421,.504,across+.064*(fines.r-.19));
    // Cut and patched strips of darker bitumen with ragged margins.
    float slab=floor(laneUV.y*.82);
    vec3 repairSeed=texture2D(grit,vec2(31.*slab/164.,.377)).rgb;
    float localY=fract(laneUV.y*.82);
    float seam=max(abs(laneUV.x-.08-1.98*repairSeed.r)-.086,
                   abs(localY-.48)-.32)+.064*(fines.r-.19);
    float repair=(1.-smoothstep(-.004,.003,seam))*smoothstep(.145,.245,repairSeed.g);
    // Blend out the repeated long fissure where a smoother batch of
    // aggregate was laid. Use the same integral longitudinal UV wrap.
    float batchTone=texture2D(cloudTexture,laneUV*vec2(.31,.41)).r;
    vec3 asphalt=mix(aggregate,coarse,.12+.81*smoothstep(.28,.65,batchTone+.35*(fines.g-.15)))*(.94-.24*wheels-.43*repair);
    float seal=1.-smoothstep(.001,.0035+fwidth(laneUV.x),abs(seam));
    asphalt*=1.-.32*seal*smoothstep(.145,.245,repairSeed.g);
    asphalt*=.9+.20*smoothstep(.08,.31,fines.r);
    float chips=smoothstep(.025,.137,aggregate.g+.39*(fines.r-.16));
    float center=max(across-.010,(abs(fract(laneUV.y)-.5)-.167)*1.28);
    float line=min(center,abs(across-.445)-.008);
    float aa=clamp(fwidth(laneUV.x)*.55,.00055,.024);
    float paint=(1.-smoothstep(-aa,aa,line+.0022*(.55-chips)))*(.45+.44*chips)*(1.-repair);
    ${marked?'':'paint=0.;'}
    if(extreme>.5){
     // Frayed seams, tyre scuffing and small flakes of missing paint.
     float fleck=texture2D(grit,laneUV*vec2(23.,31.)).r;
     float wearBand=smoothstep(.41,.65,batchTone+.44*(fleck-.16));
     paint*=1.-.77*wearBand*(1.-smoothstep(.07,.22,fleck));
     asphalt*=1.+.42*(fleck-.18)+.16*wearBand-.13*wheels;
     asphalt=mix(asphalt,asphalt*vec3(.66,.70,.79),repair*.83);
     asphalt+=vec3(.073,.061,.048)*seal*repair*chips;
     // Erosion eats into the shoulder and collects pale gravel beside
     // the white line. Reuse filtered scans to keep the horizon stable.
     float brokenEdge=smoothstep(.39,.496,across+.07*(batchTone-.5)+.19*(fines.r-.19));
     float loose=smoothstep(.12,.29,fleck+.28*fines.g)*brokenEdge;
     edge=max(edge,.85*brokenEdge);
     fines=mix(fines,vec3(.32,.276,.209),loose*.64);
     float scar=smoothstep(.024,.081,abs(seam))*(1.-smoothstep(.08,.14,abs(seam)));
     asphalt*=1.-.16*scar*repair+.13*loose;
     paint*=1.-.84*brokenEdge*(1.-chips);
    }
    asphalt=mix(asphalt,vec3(.75,.735,.64)*(.71+1.6*aggregate.g),paint);
    ${marked?`
     vec2 lettering=vec2((laneUV.x-.5)*1.6+.5+.14*sin(16.*chalkUV.y),
                        (chalkUV.x-5.)*.46+.5+(laneUV.x-.5)*.49*cos(chalkUV.y*5.));
     vec4 ink=texture2D(sloganMap,vec2(lettering.x,1.-(chalkUV.y+1.-clamp(lettering.y,0.,1.))*.125));
     float inside=step(0.,chalkUV.y)*step(max(abs(lettering.x-.5),abs(lettering.y-.5)),.498);
     asphalt=mix(asphalt,ink.rgb,inside*ink.a*(.22+.61*chips)*(1.-.39*wheels));
    `:''}
    diffuseColor.rgb*=mix(asphalt,fines,.79*edge);
   `);
 };
 surface(road,images,air,false,marked?'avenue':'drive');
 return road;
}
