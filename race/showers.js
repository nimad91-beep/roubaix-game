import * as T from 'three';

// Lens beads use a single small instanced draw, with no second scene copy.
// Keep the rider, vanishing point and line of attack clear.
export function beads(scene,air){
 const geometry=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(2,2));
 const count=38,seed=new Float32Array(count*4);
 for(let i=0;i<count;i++){
  const phi=(i*.618034)%1;
  seed.set([(i%2?1:-1)*(.56+.42*phi),1.85*((i*.75488)%1)-.84,
    .0028+.011*(.5+.5*Math.cos(i*13.8))**3,phi],4*i);
 }
 geometry.instanceCount=count;
 geometry.setAttribute('bead',new T.InstancedBufferAttribute(seed,4));
 const material=new T.ShaderMaterial({
  transparent:true,depthTest:false,depthWrite:false,
  uniforms:{clockTime:air.elapsed,rainRate:air.rainRate},
  vertexShader:`
   attribute vec4 bead;
   uniform float clockTime,rainRate;
   varying vec2 uvDrop;
   varying float opacityDrop;
   void main(){
    float phase=clockTime*(.23+bead.w*.24)+bead.w;
    float age=fract(phase);
    vec2 loc=bead.xy;
    loc.y+=.11*sin(floor(phase)*5.41+bead.x*14.)-.21*age*age*age;
    loc.x+=.027*sin(floor(phase)+bead.z*481.)+.008*age;
    float ratio=projectionMatrix[0][0]/projectionMatrix[1][1];
    opacityDrop=rainRate*smoothstep(0.,.05,age)*(1.-smoothstep(.59,1.,age));
    uvDrop=position.xy;
    gl_Position=vec4(loc+uvDrop*vec2(ratio,1.+age*age*.57)*bead.z,0.,1.);
   }`,
  fragmentShader:`
   varying vec2 uvDrop;
   varying float opacityDrop;
   void main(){
    vec2 p=uvDrop;
    p.x*=1.+p.y*.18;
    float r=length(p);
    float rim=smoothstep(.35,.76,r)*(1.-smoothstep(.74,1.,r));
    float glint=1.-smoothstep(.03,.52,length(p-vec2(-.22,.47)));
    float shine=glint+rim*smoothstep(.01,.64,-p.y);
    gl_FragColor=vec4(mix(vec3(.016,.03,.046),vec3(.86,.95,1.),shine),
     (.24*glint+.23*rim)*opacityDrop);
    #include <colorspace_fragment>
   }`
 });
 const mesh=new T.Mesh(geometry,material);
 mesh.frustumCulled=false;mesh.renderOrder=10;mesh.name='Lens beads';
 mesh.visible=false;scene.add(mesh);
 return mesh;
}

// Each impact expands from a fixed point on the moving road surface.
// Tile the seed over an integral number of the 200 UV repeat periods.
export const splash=`
 vec2 impact(vec2 p,float seconds){
  vec2 hashCell=mod(floor(p),200.);
  vec3 h=fract(hashCell.xyx*vec3(.1031,.11369,.13787));
  h+=dot(h,h.yzx+19.19);
  vec2 sampleSeed=fract((h.xx+h.yz)*h.zy);
  vec2 d=fract(p)-.5+.37*(sampleSeed-.5);
  float r=length(d),age=fract(seconds*2.7+sampleSeed.x);
  float wave=(r-.29*age)*49.;
  float slope=sin(wave)*max(0.,1.-abs(wave)*.175)*(1.-age);
  return d/max(.025,r)*slope;
 }
`;
