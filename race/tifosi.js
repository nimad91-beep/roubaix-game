import * as T from 'three';
const {sin,cos}=Math;
// A spectator anticipates the head of each group. In a long, continuous
// field the excitement settles, then builds again for a separate chase.
export function raceWaves(pack){
 const heads=[];
 let last=-Infinity;
 for(const r of pack){
  if(r.done)continue;
  if(!heads.length||last-r.x>9)heads.push(r.x);
  last=r.x;
 }
 return heads;
}
export function passingWave(f,heads,s){
 let best=Infinity,focus=s,pulse=0;
 for(let i=0;i<heads.length;i++){
  const head=heads[i];
  const delta=f.d+f.delay-head;
  const d=Math.abs(delta-3.5);
  if(d<best){
   best=d;focus=head;
   pulse=Math.min(1,(1-T.MathUtils.smoothstep(d,5,i?20:29))*(i?.82:1));
  }
 }
 if(!heads.length)return {focus:s,pulse:0};
 if(best>18&&Math.abs(f.d-s)<best)focus=s;
 return {focus,pulse};
}
export function tifosi(scene){
 const list=[],pivot=new T.Object3D(),tip=new T.Vector3(),vec=new T.Vector3();
 const clock={value:0};
 function batch(name,geometry,mat,n){
  const mesh=new T.InstancedMesh(geometry,mat,n);
  mesh.name=name;mesh.frustumCulled=false;mesh.visible=false;
  scene.add(mesh);list.push(mesh);return mesh;
 }
 function put(mesh,matrix,color){
  if(mesh.count>=mesh.instanceMatrix.count)return;
  if(color)mesh.setColorAt(mesh.count,color);
  mesh.setMatrixAt(mesh.count++,matrix);
 }
 const poles=batch('Flagpoles',new T.CylinderGeometry(.014,.019,2.66,6).translate(0,1.08,0),new T.MeshStandardMaterial({color:0xd9d3bb}),36);
 const cloth=new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.89});
 cloth.onBeforeCompile=shader=>{
  shader.uniforms.seconds=clock;
  shader.vertexShader='uniform float seconds; varying vec2 weave;\n'+shader.vertexShader
   .replace('#include <beginnormal_vertex>',`
    weave=uv;
    float phase=instanceMatrix[3].x*.7-seconds*5.+uv.x*10.+uv.y*1.35;
    float ripple=sin(phase)+.27*sin(2.4*phase+uv.y);
    float slope=cos(phase)+.648*cos(2.4*phase+uv.y);
    vec3 objectNormal=normalize(vec3(-.084*ripple-.84*slope*uv.x,-.19*slope*uv.x,1.));
   `).replace('#include <begin_vertex>',`
    vec3 transformed=position;
    transformed.z+=.21*uv.x*ripple;
    transformed.y+=uv.x*(.082*sin(phase+.8)-.25*uv.x);
    transformed.x-=.09*uv.x*(1.-cos(phase*.5));
   `);
  shader.fragmentShader='varying vec2 weave;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
   vec3 fly=vec3(.79,.018,.036);
   vec3 centre=vColor.r<.015&&vColor.g<.015?vec3(1.,.61,.012):vec3(.965,.955,.895);
   diffuseColor.rgb=weave.x<.333?vColor:(weave.x<.667?centre:fly);
   float hem=min(min(weave.x,1.-weave.x),min(weave.y,1.-weave.y));
   diffuseColor.rgb*=.79+.21*smoothstep(.008,.015,hem);
   diffuseColor.rgb*=.96+.04*sin(293.*weave.y);
  `);
 };
 const flags=batch('Tifosi silks',new T.PlaneGeometry(2.55,1.38,34,14).translate(1.275,1.69,0),cloth,36);
 const colors=[0x101017,0x18449f,0x068554].map(c=>new T.Color(c));
 const sticks=batch('Flare handles',new T.CylinderGeometry(.031,.024,.37,8).translate(0,.1,0),new T.MeshStandardMaterial({color:0xe32a16,emissive:0x741000}),24);
 const sparks=batch('Burning tips',new T.SphereGeometry(.068,8,6),new T.MeshBasicMaterial({color:new T.Color(4,2,.66)}),24);
 function sprite(name,glow){
  const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:glow?T.AdditiveBlending:T.NormalBlending,
   vertexShader:`varying vec2 st;varying float life;
    void main(){
     st=uv*2.-1.;life=instanceColor.r;
     vec4 origin=modelViewMatrix*instanceMatrix[3];
     origin.xy+=position.xy*instanceMatrix[0][0];gl_Position=projectionMatrix*origin;
    }`,
   fragmentShader:`varying vec2 st;varying float life;
    void main(){
     float d=length(st);
     ${glow?`gl_FragColor=vec4(1.,.063,.008,life*(exp(-d*6.)*1.7+.17*exp(-d*d*4.))*(1.-smoothstep(.72,1.,d)));`:`
     float wisps=sin(st.x*9.+life*17.+sin(st.y*13.))+sin(st.y*16.+life*27.);
     float density=(1.-smoothstep(.11,.91,d+.066*wisps))*(1.-life)*smoothstep(0.,.09,life);
     gl_FragColor=vec4(mix(vec3(1.35,.082,.026),vec3(.65,.48,.42),life),density*.32);`}
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
    }`});
  return batch(name,new T.PlaneGeometry(),mat,glow?24:384);
 }
 const smoke=sprite('Drifting flare smoke',false),halo=sprite('Flare halo',true);
 halo.renderOrder=2;
 const tint=new T.Color(),matrix=new T.Matrix4();
 return {
  reset(t){clock.value=t;for(const m of list)m.count=0},
  hold(f,m,trunk,wrist){
   pivot.position.copy(wrist).applyMatrix4(trunk);
   const t=clock.value,phase=t*2.9+f.phase;
   if(f.style==='banner'){
    pivot.rotation.set(.05*sin(phase),f.yaw-f.k*Math.PI/2-Math.PI/2-f.k*.61+.18*m.wave,
     -.15+.16*sin(phase)*(.48+.52*m.reach),'YXZ');
    pivot.updateMatrix();
    put(poles,pivot.matrix);put(flags,pivot.matrix,colors[f.italy?2:f.k>0?1:0]);
   }else{
    pivot.rotation.set(.13,f.yaw,-f.side*.36,'YXZ');pivot.updateMatrix();
    put(sticks,pivot.matrix);
    tip.set(0,.3,0).applyMatrix4(pivot.matrix);
    put(sparks,matrix.makeTranslation(tip.x,tip.y,tip.z));
    put(halo,matrix.makeScale(2.6,2.6,1).setPosition(tip),tint.setScalar(.91+.09*sin(phase*9)));
    for(let i=0;i<16;i++){
     const a=((t*.31+f.phase+i/16)%1),size=.28+2.42*a;
     vec.copy(tip);vec.y+=a*3.47;
     vec.x+=a*(1.37+.49*sin(phase*.66+a*9.));
     vec.z+=a*(.55+.47*sin(phase+a*8.));
     put(smoke,matrix.makeScale(size,size,1).setPosition(vec),tint.setScalar(a));
    }
   }
  },
  finish(){
   for(const mesh of list){
    mesh.visible=mesh.count>0;mesh.instanceMatrix.needsUpdate=true;
    if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
   }
  }
 };
}
