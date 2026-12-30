import * as T from 'three';

// One instance per detailed head. Identity is stable across courses and
// replays, and a seek or pause recovers the same blink without a timer.
export const portraitIndex=bib=>(bib*7+Math.floor(bib/16)*3)%16;
export function expression(attr,index,r,time){
 const tile=portraitIndex(r.bib);
 const period=3.1+(r.bib%9)*.21;
 const phase=(time+r.bib*.813)%period;
 const blink=1-T.MathUtils.smoothstep(Math.abs(phase-.091),.012,.084);
 attr.setXYZW(index,tile%4,Math.floor(tile/4),blink,
  Math.min(1,(r.fatigue||0)*.6+(r.sprint?.52:0)+.18*(r.stand||0)));
}

// Register the portrait nose and lips in head space. Retain the
// sculpted silhouette, vertex shading and the rider's skin tone at the jaw.
export function faceShader(shader){
 shader.vertexShader='attribute vec4 expression; varying vec4 riderFace;\n'+shader.vertexShader
  .replace('#include <begin_vertex>', '#include <begin_vertex>\n riderFace=expression;');
 shader.fragmentShader='varying vec4 riderFace;\n'+shader.fragmentShader
  .replace('#include <map_fragment>','');
}

export const complexion=/* glsl */`
 vec3 p=localCloth;
 float x=abs(p.x);
 float effort=riderFace.w;
 float mouth=exp(-pow(x*33.,2.)-pow(abs(p.y+.058)*66.,2.));
 // Widen the gap between the lips slightly on a hard effort.
 float y=p.y+.17*effort*mouth*(-.058-p.y);
 // Taper the sample towards the chin to avoid the neutral backdrop
 // beside the jaw in three-quarter views.
 float jaw=1.-smoothstep(-.087,-.027,y);
 float u=.507+p.x*(5.38-.71*jaw*smoothstep(.022,.055,x));
 float v=.60-(y+.030)*mix(6.10,7.36,smoothstep(-.026,-.003,y));
 float lid=(1.-smoothstep(.007,.015,abs(y+.001)))*
           (1.-smoothstep(.010,.020,abs(x-.032)));
 v-=.053*lid*riderFace.z;
 vec2 card=(riderFace.xy+clamp(vec2(u,v),.06,.94))*.25;
 card.y=1.-card.y;
 // Limit the last mip to a tile's safe interior. Far riders transition
 // to the peloton geometry before a face can shrink to a single pixel.
 float lod=clamp(log2(max(1.,length(fwidth(card)*1254.)))-.65,0.,4.);
 vec3 scan=textureLod(map,card,lod).rgb;
 float matte=smoothstep(.008,.075,scan.r-scan.b);
 float skinMask=mix(1.,matte,smoothstep(.031,.050,x));
 float wrap=skinMask*smoothstep(.028,.078,p.z)*(1.-smoothstep(.046,.072,x))
            *smoothstep(-.099,-.078,p.y)*(1.-smoothstep(.034,.058,p.y));
 vec3 tint=mix(vec3(1.),vColor.rgb/vec3(.52,.265,.16),.32);
 vec3 cheeks=scan*tint*vec3(1.16,1.09,1.01);
 cheeks*=mix(vec3(1.),vec3(1.09,.92,.89),effort*exp(-pow(abs(y+.034)*43.,2.)));
 diffuseColor.rgb=mix(diffuseColor.rgb,cheeks,wrap);
 float beard=(1.-smoothstep(-.077,-.032,y))*(1.-wrap)*smoothstep(-.015,.035,p.z);
 diffuseColor.rgb*=1.-beard*.29;
 float hairline=p.y+.043+.006*sin(p.x*84.)-.74*max(0.,p.z+.044);
 float hair=smoothstep(-.003,.006,hairline)*(1.-smoothstep(-.028,.01,p.z));
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.028,.017,.011),hair);
`;
