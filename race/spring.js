import * as T from 'three';

// Fade both rows over the same metres. Three's opaque pass overwrites
// diffuseColor.a, so pass coverage to MSAA after that write. The fog
// blend also softens the transition on displays without multisampling.
export const crowdReach=248;
export function crowdFade(shader){
 shader.vertexShader='varying float crowdWeight;\n'+shader.vertexShader.replace('#include <project_vertex>',`
  #include <project_vertex>
  crowdWeight=1.-smoothstep(189.,${crowdReach}.,length(cameraPosition-instanceMatrix[3].xyz));
 `);
 shader.fragmentShader='varying float crowdWeight;\n'+shader.fragmentShader
  .replace('#include <opaque_fragment>',`
   if(crowdWeight<=0.)discard;
   #include <opaque_fragment>
   gl_FragColor.a*=crowdWeight;
  `).replace('#include <fog_fragment>',`
   #include <fog_fragment>
   #ifdef USE_FOG
    gl_FragColor.rgb=mix(fogColor,gl_FragColor.rgb,crowdWeight);
   #endif
  `);
}

// Project the two audience rows onto shallow, contoured geometry. Separate
// vertical strips give the people nearest the camera real depth at the rail.
function cut(bounds,heads=0){
 const [x,y,w,h]=bounds,geo=new T.PlaneGeometry(1,1,heads?heads*2:1,heads?4:1);
 const {uv,position}=geo.attributes;
 for(let i=0;i<uv.count;i++){
  const u=uv.getX(i),v=uv.getY(i);
  if(heads){
   const body=Math.sin(Math.PI*u*heads)**2;
   const lean=T.MathUtils.smoothstep(v,.24,.68);
   position.setZ(i,lean*.155+body*(.012+.033*Math.sin(Math.PI*v)));
  }
  uv.setXY(i,(x+u*w)/1536,1-(y+(1-v)*h)/1024);
 }
 geo.computeVertexNormals();
 return geo;
}
export function spring(images,air){
 const fans=[[4,2,758,526],[762,2,772,526],[0,532,750,492],[750,532,786,492]];
 const viewers=cut([0,0,1536,1024],5);
 const grove=[[1,0,530,1024],[534,0,276,1024],[812,0,724,1024]];
 const trees=grove.map(b=>cut(b));
 const tree=kind=>trees[kind];

 const photo=(map,color,alphaTest)=>new T.MeshBasicMaterial({map,color,side:T.DoubleSide,alphaTest,alphaToCoverage:true});
 const stand=photo(images.supporters,0xffffff,.48);
 const colours=[0xf3f2ef,0xd1d7db,0xd7c6ba,0xe3e4ed].map(c=>new T.Color(c));
 const boughs=[0xdee3d5,0xaab299,0x959c89].map(c=>photo(images.grove,c,.47));
 // Allow skylight through pale gaps between the spring buds. Dark limbs
 // stay opaque. Anchor sway at the trunk and freeze it with the race clock.
 for(const m of boughs){
  m.customProgramCacheKey=()=>'springOak';
  m.onBeforeCompile=shader=>{
   shader.uniforms.elapsed=air.elapsed;shader.uniforms.wind=air.wind;
   shader.vertexShader='varying vec3 leafTone; uniform float elapsed,wind;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    float phase=dot(instanceMatrix[3].xz,vec2(.31,.17));
    float family=sin(phase*1.22);
    leafTone=mix(vec3(.64,.83,.68),vec3(1.13,1.04,.71),.5+.5*family);
    // Vary the width of one flank within the original clearance envelope.
    transformed.x*=1.-.19*smoothstep(-.32,.42,position.y)*(.5+position.x*family);
    float flex=smoothstep(-.21,.5,position.y);
    float gust=1.+min(1.5,abs(wind)*.18);
    transformed.x+=flex*gust*(.009*sin(phase+elapsed*1.6)+.004*sin(phase*3.+elapsed*3.1));
   `);
   shader.fragmentShader='varying vec3 leafTone;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
    #include <map_fragment>
    float bud=smoothstep(.085,.36,diffuseColor.g);
    diffuseColor.a*=1.-.44*bud;
    diffuseColor.rgb*=mix(vec3(1.),leafTone,smoothstep(.03,.24,diffuseColor.g));
    diffuseColor.rgb*=mix(vec3(.48,.43,.39),vec3(1.09,1.02,.92),smoothstep(.1,.79,vMapUv.y));
   `);
  };
 }
 // One instanced draw per section instead of splitting every atlas row,
 // handedness and coat colour into separate meshes. Both the depth and
 // colour shader use the same head contours and region of the atlas.
 function seats(data){
  const g=viewers.clone(),st=[],paint=[];
  for(const [row,flip,index] of data){
   const [x,y,w,h]=fans[row],c=colours[index];
   st.push((x+(flip?w:0))/1536,1-(y+h)/1024,(flip?-w:w)/1536,h/1024);
   paint.push(c.r,c.g,c.b,index);
  }
  g.setAttribute('crowdRect',new T.InstancedBufferAttribute(new Float32Array(st),4));
  g.setAttribute('coat',new T.InstancedBufferAttribute(new Float32Array(paint),4));
  return g;
 }
 function atlas(shader){
  shader.vertexShader='attribute vec4 crowdRect;\n'+shader.vertexShader.replace('#include <uv_vertex>',`
   #include <uv_vertex>
   vMapUv=crowdRect.xy+uv*crowdRect.zw;
  `);
 }
 const standDepth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,
  side:T.DoubleSide,map:images.supporters,alphaTest:stand.alphaTest});
 standDepth.customProgramCacheKey=()=>'stand-depth';
 standDepth.onBeforeCompile=atlas;
 stand.customProgramCacheKey=()=>'stands';
 stand.onBeforeCompile=shader=>{
  atlas(shader);crowdFade(shader);
  shader.vertexShader='attribute vec4 coat; varying vec4 clothing;\n'+
   shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    clothing=coat;
    vec3 along=normalize(instanceMatrix[0].xyz);
    vec3 viewDelta=cameraPosition-instanceMatrix[3].xyz;
    float turn=clamp(dot(viewDelta,along)*.083,-.22,.22);
    transformed.z-=turn*position.x*2.3;
   `);
  shader.fragmentShader='varying vec4 clothing;\n'+
   shader.fragmentShader.replace('#include <map_fragment>',`
    #include <map_fragment>
    vec3 cloth=diffuseColor.rgb*clothing.rgb;
    float warm=smoothstep(.08,.27,cloth.r-cloth.b);
    float jacket=warm*(1.-smoothstep(.59,.77,fract(vMapUv.y*2.)));
    vec3 dye=clothing.w<.5?cloth:clothing.w<1.5?cloth.bgr:clothing.w<2.5?cloth.brg:vec3(dot(cloth,vec3(.23,.66,.11)));
    diffuseColor.rgb=mix(cloth,dye,jacket*.81);
    float feet=fract(vMapUv.y*2.);
    diffuseColor.rgb*=mix(.42,1.08,smoothstep(.02,.74,feet));
   `);
 };
 return {tree,boughs,viewers,stand,standDepth,seats};
}
