// The photographed sun has the same UV as on the dome. Use the same
// altitude remapping for low-sun reflections on glass, lacquer and lenses.
// Unresolved detail is filtered by the material's optical roughness.
export const optics=/* glsl */`
 vec3 skyProbe(sampler2D env,vec3 ray,vec3 sun,float cloud,float rough){
  float az=atan(ray.z*sun.x-ray.x*sun.z,dot(ray.xz,sun.xz));
  float el=asin(clamp(sun.y,.035,.998))*.31830989;
  float h=asin(clamp(ray.y,0.,1.))*.31830989;
  float v=h<el?.246*h/el:.246+.223*(h-el)/(.5-el);
  vec3 day=textureLod(env,vec2(.599+az*.15915494,.519+v),rough*5.5).rgb;
  float warmth=1.-smoothstep(.1,.24,el);
  vec3 tint=mix(vec3(1.,.94,.83),vec3(1.,.61,.3),warmth);
  float mu=max(0.,dot(ray,sun));
  float width=rough*rough+.001;
  vec3 sunSpot=tint*(.16*pow(mu,8.)+.068/width*pow(mu,2./width));
  vec3 dome=mix(day*vec3(.82,.93,1.08)+sunSpot,vec3(.37,.45,.54),cloud);
  return mix(vec3(.042,.044,.036),dome,smoothstep(-.16,.19,ray.y));
 }
 float reflectance(float facing,float f0){
  return f0+(1.-f0)*pow(clamp(1.-abs(facing),0.,1.),5.);
 }
`;
