import * as T from 'three';

// Short-lived clouds follow the wheel path. Simulation time keeps the dust
// fixed for an orbiting camera in photo mode.
export function wake(scene,world,course){
 const geometry=new T.PlaneGeometry(1,1);
 const intensity=new T.InstancedBufferAttribute(new Float32Array(35*6),1);
 geometry.setAttribute('density',intensity);
 const mat=new T.ShaderMaterial({
  uniforms:{wet:world.climate.wetness},transparent:true,depthWrite:false,
  vertexShader:`
   attribute float density;
   varying float opacity;
   varying vec2 v;
   void main(){
    v=uv*2.-1.;
    vec4 center=modelViewMatrix*instanceMatrix[3];
    opacity=density*smoothstep(1.6,4.3,-center.z);
    center.xy+=position.xy*vec2(instanceMatrix[0].x,instanceMatrix[1].y);
    gl_Position=projectionMatrix*center;
   }`,
  fragmentShader:`uniform float wet;
   varying float opacity;
   varying vec2 v;
   void main(){
    float u=max(0.,1.-dot(v,v));
    gl_FragColor=vec4(mix(vec3(.66,.564,.433),vec3(.58,.65,.71),wet),opacity*u*u*(.93+.07*sin(v.x*13.+v.y*6.)));
    #include <colorspace_fragment>
   }`
 });
 const clouds=new T.InstancedMesh(geometry,mat,35*6),matrix=new T.Matrix4();
 clouds.frustumCulled=false;clouds.renderOrder=2;
 scene.add(clouds);
 return {
  reset(){clouds.count=0},
  wheel(r,time){
   const wet=world.climate.wetness.value;
   if(r.v<4||(!course.event.sector(r.m)?.stars&&wet<.1))return;
   for(let j=0;j<6;j++){
    const t=((j+r.bib*.26+time*5.2)%6)/6;
    const spread=.18+(1.6-.81*wet)*t;
    const {pos}=world.at(r.x-.6-t*r.v*(.61-.36*wet),r.lane+t*(.57+.38*Math.sin(3*r.bib+4*t)),.065+t*.69);
    matrix.makeScale(spread*1.41,spread,1).setPosition(pos);
    const i=clouds.count++;clouds.setMatrixAt(i,matrix);
    intensity.setX(i,(.116+.15*wet)*Math.min(1,(r.v-4)/8)*(1-t)**.74);
   }
  },
  finish(){clouds.instanceMatrix.needsUpdate=intensity.needsUpdate=true}
 };
}
