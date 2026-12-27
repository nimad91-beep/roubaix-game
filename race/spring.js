import * as T from 'three';

// Project the two audience rows onto shallow, contoured geometry. Separate
// vertical strips give the people nearest the camera real depth at the rail.
function cut(bounds,heads=0,reverse=false){
 const [x,y,w,h]=bounds,geo=new T.PlaneGeometry(1,1,heads?heads*12:1,heads?14:1);
 const {uv,position}=geo.attributes;
 for(let i=0;i<uv.count;i++){
  const u=uv.getX(i),v=uv.getY(i);
  if(heads){
   const body=Math.sin(Math.PI*u*heads)**2;
   const lean=T.MathUtils.smoothstep(v,.24,.68);
   position.setZ(i,lean*.155+body*(.012+.033*Math.sin(Math.PI*v)));
  }
  uv.setXY(i,(x+(reverse?1-u:u)*w)/1536,1-(y+(1-v)*h)/1024);
 }
 geo.computeVertexNormals();
 return geo;
}
export function spring(images,air){
 const fans=[[4,2,758,526],[762,2,772,526],[0,532,750,492],[750,532,786,492]];
 const viewers=fans.map(bounds=>[cut(bounds,5),cut(bounds,5,true)]);
 const trees=[[1,0,530,1024],[534,0,276,1024],[812,0,724,1024]].map(b=>cut(b));

 const photo=(map,color,alphaTest)=>new T.MeshBasicMaterial({map,color,side:T.DoubleSide,alphaTest,alphaToCoverage:true});
 const stands=[0xf3f2ef,0xd1d7db,0xd7c6ba,0xe3e4ed].map(c=>photo(images.supporters,c,.48));
 const boughs=[0xdee3d5,0xaab299,0x959c89].map(c=>photo(images.grove,c,.47));
 // Allow skylight through pale gaps between the spring buds. Dark limbs
 // stay opaque. Anchor sway at the trunk and freeze it with the race clock.
 for(const m of boughs){
  m.customProgramCacheKey=()=>'springOak';
  m.onBeforeCompile=shader=>{
   shader.uniforms.elapsed=air.elapsed;
   shader.vertexShader='uniform float elapsed;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    float phase=dot(instanceMatrix[3].xz,vec2(.31,.17));
    float flex=smoothstep(-.21,.5,position.y);
    transformed.x+=flex*(.009*sin(phase+elapsed*1.6)+.004*sin(phase*3.+elapsed*3.1));
   `);
   shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
    #include <map_fragment>
    float bud=smoothstep(.085,.36,diffuseColor.g);
    diffuseColor.a*=1.-.56*bud;
    diffuseColor.rgb*=mix(vec3(.48,.43,.39),vec3(1.09,1.02,.92),smoothstep(.1,.79,vMapUv.y));
   `);
  };
 }
 for(const [i,m] of stands.entries()){
  m.customProgramCacheKey=()=>"crowd"+i;
  m.onBeforeCompile=shader=>{
   // Bias the heads gently toward the viewer in either direction of
   // travel, keeping the spectators behind the rail in reverse photos.
   shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    vec3 along=normalize(instanceMatrix[0].xyz);
    vec3 viewDelta=cameraPosition-instanceMatrix[3].xyz;
    float turn=clamp(dot(viewDelta,along)*.083,-.22,.22);
    transformed.z-=turn*position.x*2.3;
   `);
   shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
    #include <map_fragment>
    vec3 cloth=diffuseColor.rgb;
    float warm=smoothstep(.08,.27,cloth.r-cloth.b);
    float jacket=warm*(1.-smoothstep(.59,.77,fract(vMapUv.y*2.)));
    diffuseColor.rgb=mix(cloth,${['cloth','cloth.bgr','cloth.brg','vec3(dot(cloth,vec3(.23,.66,.11)))'][i]},jacket*.81);
    float feet=fract(vMapUv.y*2.);
    diffuseColor.rgb*=mix(.42,1.08,smoothstep(.02,.74,feet));
   `);
  };
 }
 return {trees,boughs,viewers,stands};
}
