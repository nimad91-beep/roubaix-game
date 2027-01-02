import {primavera} from './primavera.js';
import {palazzo,balcony,glazing,fascia} from './palazzo.js';
import * as T from 'three';
import {guardrail,escarpment,bank,patina} from './coast-detail.js';
import {inlandAxis} from './liguria.js';
import {sunlight} from './sunlight.js';
import {rng} from './art.js';
import {town,cipressa,foot} from './poggio.js';

function paintedWall(){
 const c=document.createElement('canvas');c.width=3072;c.height=512;
 const g=c.getContext('2d'),rand=rng(774);
 g.fillStyle='#87c8bf';g.fillRect(0,0,c.width,c.height);
 for(let i=0;i<320;i++){
  const x=rand()*3072,y=rand()*512;
  g.fillStyle=['#347554','#d37942','#d1d775','#f0b74d'][i%4];
  g.beginPath();g.arc(x,y*(y<244?.33:1)+300,rand()*60+6,0,Math.PI*2);g.fill();
 }
 g.font='900 279px sans-serif';g.textAlign='center';g.lineJoin='round';
 g.lineWidth=28;g.strokeStyle='#342e32';g.strokeText('BENVENUTI A CIPRESSA',1540,375,2990);
 g.fillStyle='#ffe486';g.fillText('BENVENUTI A CIPRESSA',1536,367,2990);
 const pixels=g.getImageData(0,0,3072,512);
 for(let i=0;i<pixels.data.length;i+=4){
  const n=rand()*41-20;
  for(let j=0;j<3;j++)pixels.data[i+j]+=n;
 }
 g.putImageData(pixels,0,0);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=6;return t;
}
function panes(){
 const w=512,h=256,c=document.createElement('canvas');c.width=w;c.height=h;
 const nc=document.createElement('canvas');nc.width=w;nc.height=h;
 const rc=document.createElement('canvas');rc.width=w;rc.height=h;
 const g=c.getContext('2d'),ng=nc.getContext('2d'),rg=rc.getContext('2d'),rand=rng(222);
 g.fillStyle='#5c6662';g.fillRect(0,0,w,h);
 ng.fillStyle='#8080ff';ng.fillRect(0,0,w,h);
 rg.fillStyle='#585858';rg.fillRect(0,0,w,h);
 // Bays with interior foliage benches, subtle limewash dust, and wavy glass normals.
 for(let i=0;i<w;i+=64){
  const tint=rand()*.12-.06;
  const grad=g.createLinearGradient(0,0,0,h);
  grad.addColorStop(0,`rgb(${Math.round(138+tint*90)},${Math.round(154+tint*90)},${Math.round(152+tint*80)})`);
  grad.addColorStop(.48,`rgb(${Math.round(78+tint*55)},${Math.round(98+tint*55)},${Math.round(88+tint*50)})`);
  grad.addColorStop(.78,`rgb(${Math.round(46+tint*35)},${Math.round(64+tint*35)},${Math.round(52+tint*30)})`);
  grad.addColorStop(1,'rgb(36,48,40)');
  g.fillStyle=grad;g.fillRect(i+3,0,58,h);
  // Soft interior bench/foliage silhouettes behind the glass.
  for(let b=0;b<5;b++){
   const bh=34+rand()*42,bx=i+6+b*10;
   g.fillStyle=`rgba(${28+Math.floor(rand()*20)},${54+Math.floor(rand()*28)},${36+Math.floor(rand()*18)},${.32+rand()*.24})`;
   g.fillRect(bx,h-bh-10,12+rand()*8,bh+10);
  }
  // Whitewashed condensation/dust streaks concentrated toward lower edges.
  const haze=g.createLinearGradient(0,0,0,h);
  haze.addColorStop(0,`rgba(220,224,214,${.06+rand()*.18})`);
  haze.addColorStop(.65,`rgba(205,208,195,${.12+rand()*.24})`);
  haze.addColorStop(1,`rgba(165,168,152,${.28+rand()*.24})`);
  g.fillStyle=haze;g.fillRect(i+3,0,58,h);
  // Roughness: dustier near bottom, glossier near top.
  const rGrad=rg.createLinearGradient(0,0,0,h);
  const baseR=Math.round(55+rand()*65);
  rGrad.addColorStop(0,`rgb(${baseR},${baseR},${baseR})`);
  rGrad.addColorStop(.7,`rgb(${baseR+50},${baseR+50},${baseR+50})`);
  rGrad.addColorStop(1,`rgb(${Math.min(240,baseR+105)},${Math.min(240,baseR+105)},${Math.min(240,baseR+105)})`);
  rg.fillStyle=rGrad;rg.fillRect(i+3,0,58,h);
  // Subtle pane bow/wave in normal map so specular highlights break up per pane.
  const tiltX=Math.round(128+(rand()-.5)*22),tiltY=Math.round(128+(rand()-.5)*16);
  ng.fillStyle=`rgb(${tiltX},${tiltY},252)`;ng.fillRect(i+3,0,58,h);
  // Vertical glazing bar with bevelled normal.
  g.fillStyle='#4b5250';g.fillRect(i,0,3,h);
  g.fillStyle='#8c928e';g.fillRect(i+1,0,1,h);
  ng.fillStyle='rgb(64,128,232)';ng.fillRect(i,0,1,h);
  ng.fillStyle='rgb(192,128,232)';ng.fillRect(i+2,0,1,h);
  rg.fillStyle='#b8b8b8';rg.fillRect(i,0,3,h);
 }
 // Horizontal transoms/purlins and weathered algae line along the base.
 for(const y of [0,118,247]){
  g.fillStyle='#464d4a';g.fillRect(0,y,w,9);
  g.fillStyle='#969c95';g.fillRect(0,y+1,w,2);
  g.fillStyle='#2f3632';g.fillRect(0,y+7,w,2);
  ng.fillStyle='rgb(128,64,232)';ng.fillRect(0,y,w,2);
  ng.fillStyle='rgb(128,192,232)';ng.fillRect(0,y+7,w,2);
  rg.fillStyle='#c4c4c4';rg.fillRect(0,y,w,9);
 }
 const moss=g.createLinearGradient(0,h-26,0,h);
 moss.addColorStop(0,'rgba(44,54,36,0)');moss.addColorStop(1,'rgba(38,48,30,.58)');
 g.fillStyle=moss;g.fillRect(0,h-26,w,26);
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 map.wrapS=map.wrapT=T.RepeatWrapping;
 const normalMap=new T.CanvasTexture(nc);normalMap.anisotropy=4;normalMap.wrapS=normalMap.wrapT=T.RepeatWrapping;
 const roughnessMap=new T.CanvasTexture(rc);roughnessMap.anisotropy=4;roughnessMap.wrapS=roughnessMap.wrapT=T.RepeatWrapping;
 return {map,normalMap,roughnessMap};
}
function glasshouse(m,air,images){
 const prev=m.onBeforeCompile;
 m.customProgramCacheKey=()=>'liguria-greenhouse';
 m.onBeforeCompile=shader=>{
  prev?.(shader);
  shader.uniforms.ghSky={value:images.day};shader.uniforms.ghSun=air.sunRay;shader.uniforms.ghCloud=air.skyMix;
  shader.fragmentShader=`uniform sampler2D ghSky;uniform vec3 ghSun;uniform float ghCloud;\n`+shader.fragmentShader
   .replace('#include <opaque_fragment>',`
    vec3 ghView=normalize(vViewPosition);
    vec3 ghRef=inverseTransformDirection(reflect(-ghView,normal),viewMatrix);
    float ghFacing=clamp(dot(normal,ghView),0.,1.);
    float ghFresnel=.045+.955*pow(1.-ghFacing,4.);
    float ghRough=roughnessFactor;
    vec3 ghSkyCol=textureLod(ghSky,vec2(.5+atan(ghRef.z,ghRef.x)*.15915494,.5+asin(clamp(ghRef.y,-1.,1.))*.31830989),ghRough*3.).rgb;
    float ghGlint=pow(max(0.,dot(ghRef,ghSun)),mix(280.,28.,ghRough))*(1.-ghCloud)*(1.-.65*ghRough);
    vec3 ghEnv=mix(ghSkyCol*.85,vec3(1.,.9,.74)*1.35,ghGlint*.6);
    float ghMask=smoothstep(.88,.25,ghRough);
    outgoingLight=mix(outgoingLight,ghEnv,ghFresnel*ghMask*.72);
    #include <opaque_fragment>
   `);
 };
}
function crown(i){
 const g=new T.PlaneGeometry(1,1,1,12),uv=g.attributes.uv;
 for(let j=0;j<uv.count;j++){
  const v=uv.getY(j),u=uv.getX(j),low=v<.59;
  const [a,b]=[[0,low?552:486],[low?552:489,v<.71?1030:1002],[v<.71?1030:1004,1535]][i];
  uv.setXY(j,(a+(b-a)*u)/1536,.006+v*.994);
  const anchor=[212,755,1211][i];
  g.attributes.position.setX(j,u-(anchor-a)/(b-a));
 }
 return g;
}
function segment(i){
 const g=new T.PlaneGeometry(),uv=g.attributes.uv;
 for(let j=0;j<uv.count;j++)uv.setX(j,(i+uv.getX(j))/4);
 return g;
}
export function riviera({doorway,grove,at,space,images,mat,box,white,slate,cream,rail,boughs,air,deck=false}){
 const rich=!!air.extreme.value;
 const ledges=[0,1,2].map(i=>balcony(i,!rich||deck));
 const balconies=mat('balcony',0xd6cfc2,null,{vertexColors:true,roughness:.88});
 balconies.userData.liguria=true;
 const signs=rich?[0,1,2].map(i=>mat('bottega'+i,0xffffff,fascia(i))):[];
 const blocks=[0,1,2,3].map(palazzo),trees=[0,1,2].map(crown),letters=[0,1,2,3].map(segment);
 const storefront=new T.PlaneGeometry();
 const cafe=mat('cafe',0xffffff,images.cafe,{roughness:.48});

 const brass=mat('trimRiviera',0xb28c4e,null,{metalness:.31,roughness:.36});
 const faces=mat('riviera',0xf5ece0,images.italyfacade,{roughness:.9});
 if(rich)glazing(faces,air,images);
 const greenery=boughs.map((b,i)=>{
  const m=b.clone();m.map=images.italyleaves;m.color.set([0xc2cec9,0xecf3d9,0xd1dfcc][i]);
  m.onBeforeCompile=b.onBeforeCompile;m.customProgramCacheKey=b.customProgramCacheKey;return m;
 });
 boughs.push(...greenery);
 const stone=mat('dryStone',0xe2e4ec,images.italystone,{normalMap:images.italystoneN,normalScale:new T.Vector2(.84,.84)});
 const rock=mat('cut',0xc8c8bc,images.italycrag,{normalMap:images.italycragN,normalScale:new T.Vector2(.8,.8)});
 const cliff=mat('outcrop',0xc6bbac,images.cliff,{normalMap:images.cliffN,normalScale:new T.Vector2(.97,.97)});
 const banks=[483,721,9].map(escarpment),rails=[guardrail(-1),guardrail(1)],clumps=[15,32,89].map(bank);
 const reeds=mat('blades',0xffffff,null,{vertexColors:true});
 const zinc=mat('beam',0xffffff,null,{vertexColors:true,metalness:.32,roughness:.45});
 const frame=mat('greenhouseFrame',0xbec3bf,null,{metalness:.46,roughness:.48});
 // Limestone shelves at the exposed lip. Use a seed separate from the
 // street layout so placing a rock cannot displace a tree or a house.
 const shelves=rich?[383,928,163].map(seed=>{
  const g=new T.IcosahedronGeometry(1,1);
  const a=g.attributes.position,uv=g.attributes.uv;
  for(let i=0;i<a.count;i++){
   const x=a.getX(i),y=a.getY(i),z=a.getZ(i);
   const p=.84+.13*Math.cos(seed+4*x+7*z)+.075*Math.sin(13*y-11*z);
   a.setXYZ(i,x*p,y*p+.15*x+.06*z,z*p);
   uv.setXY(i,z*.55+y*.16,x*.63+y*.58);
  }
  g.computeVertexNormals();return g;
 }):[];
 const stud=new T.SphereGeometry(1,7,5),reflector=mat('redGlass',0xc9280e,null,{roughness:.2});
 patina(stone);patina(rock);
 const ghMaps=panes();
 const greenhouse=mat('nursery',0xffffff,ghMaps.map,{normalMap:ghMaps.normalMap,normalScale:new T.Vector2(.7,.7),roughnessMap:ghMaps.roughnessMap,roughness:1,metalness:.08});
 if(rich)glasshouse(greenhouse,air,images);
 const terra=mat('terra',0xc46b3e,images.roof,{normalMap:images.tileN,normalScale:new T.Vector2(.9,.9),roughness:.88});
 const cap=new T.CylinderGeometry(.01,.707,1,4).rotateY(Math.PI/4);
 const mural=mat('benvenuti',0xffffff,paintedWall());
 const stripes=[0x157455,0xa53421,0xf2eed9].map((c,i)=>mat('awning'+i,c));
 const dark=mat('castIron',0x314240),lamp=mat('light',0xffecbc,null,{emissive:0xff9f40,emissiveIntensity:2});
 for(const m of [faces,stone,rock,terra,greenhouse,mural,cliff,zinc,frame,cafe,balconies,dark,brass,...stripes,...signs]){m.userData.liguria=true;sunlight(m,air,images)}
 const details=primavera({doorway,space,box,mat,stone,cream,white:frame,dark,greenhouse,terra,rail,stud,lamp,cap,faces,blocks,cafe,stripes});
 return function scenery(obj,fansAt,s,k,edge,fans){
  const r=rng((s*236563+k*10947)>>>0),a=at(s).a,city=town(s);
  const coastal=s<cipressa||s>=269600&&s<foot;
  const normal=inlandAxis(at,s);
  const inland=k*(Math.sin(a)*normal.y-Math.cos(a)*normal.x)>0;
  const tunnel=s>=276000&&s<276144;
  const welcome=s>=265824&&s<265840&&k===1;
  const offset=k*(edge+.66),u=at(s-2,offset).pos,v=at(s+2,offset).pos;
  const delta=v.sub(u),yaw=Math.atan2(delta.x,delta.z)-a,pitch=-Math.atan2(delta.y,Math.hypot(delta.x,delta.z));
  const len=delta.length()+.085;
  if(tunnel){
   obj(box,rock,s,offset,2.95,.58,6.65,len,yaw,0,pitch);
   if(k===1){
    obj(box,slate,s,0,6.04,edge*2+2,.65,4.62,0,0,pitch);
    if(s%12===0)obj(box,lamp,s,0,5.6,1.9,.16,.28);
   }
   obj(box,white,s,offset-k*.31,.81,.07,.15,len,yaw,0,pitch);
   return;
  }
  if(!fans&&!city){
   if(inland||welcome){
    const h=welcome?2.84:2.26+Math.sin(s*.046)*.34;
    obj(box,stone,s,offset,h/2-.16,.52,h+.34,len,yaw,0,pitch);
    obj(box,cream,s,offset,h,.59,.14,len,yaw,0,pitch);
    if(welcome)obj(letters[3-(s-265824)/4],mural,s,offset-.279,1.43,len-.06,2.61,1,yaw+Math.PI/2,pitch);
    if(coastal&&s%8===0&&space.place(s,k*(edge+5.77),0,3.8,5.1,Math.PI/2)===k*(edge+5.77)){
     obj(banks[Math.abs(s/8)%3],cliff,s,k*(edge+5.77),1.18,5.5,6.6+1.85*Math.sin(s*.021),10,yaw,.21*k,pitch);
    }
    if(!welcome){
     grove.grass(obj,s,k*(edge+1.08),h-.056,.79,1.12,yaw,pitch);
     if(!coastal)grove.grass(obj,s,k*(edge+2.42),h-.03,1.79,1.57,yaw,pitch);
    }
   }else{
    if(coastal&&rich){
     const rngRock=rng(s*317+k*7651);
     for(let i=0;i<4;i++){
      const d=s-1.6+i*1.14,off=k*(edge+4.57+.76*rngRock());
      const w=.54+.91*rngRock(),height=.29+.89*rngRock();
      if(space.place(d,off,0,2.1)===off)
       obj(shelves[(s/4+i)%3],cliff,d,off,-.27-height*.52,w,height,1.05+rngRock()*.55,rngRock()*.98,.074*k,pitch);
     }
    }
    obj(rails[k>0?1:0],zinc,s,offset,.704,1,1,len,yaw,0,pitch);
    for(const d of [s,s+1.98]){
     obj(box,rail,d,offset+k*.12,.32,.11,.99,.14);
     obj(stud,slate,d,offset-k*.018,.705,.032,.03,.03);
    }
    if(s%12===0){
     obj(box,slate,s,offset-k*.091,.704,.058,.263,.083);
     obj(box,k>0?reflector:white,s,offset-k*.128,.704,.033,.183,.068);
    }
    for(const d of [1.28,2.88,4.24]){
     const height=.47+.61*Math.sin(s*.086+d)**2+.097*d;
     grove.grass(obj,s,k*(edge+d),-.057-.024*d,1.38,height,yaw,pitch);
    }
    obj(clumps[Math.abs(s/4)%3],reeds,s,k*(edge+1.1),-.1,.77,.56,1,yaw,0,pitch);
   }
  }
  if(s%40===0&&(city||s>foot&&s<285700)&&k===1){
   obj(box,slate,s,k*(edge+1.93),3.7,.116,7.9,.116);
   obj(box,slate,s,k*(edge+.96),7.52,.092,.096,2.05,Math.PI/2,.01,.17);
   obj(box,cream,s,k*edge,7.64,.52,.18,.88);
  }
  function plant(l,h,i,y=0){
   const w=h*[1.22,.67,1.04][i];
   const clear=space.place(s,l,0,w*.51);
   if(clear===null||Math.abs(clear-l)>3.4)return;
   l=clear;
   if(!city&&Math.abs(l)>edge+4.66&&y===0){
    // A wide crown can be moved beyond the shoulder on a hairpin.
    // Carry a little planted terrace with it, anchored below the verge.
    grove.berm(obj,s,l,-.01,6.8,7.92,10.64,yaw,pitch);
   }
   const shade=greenery[(r()*3)|0],angle=r()*1.57;
   if(i!==1||air.extreme.value){
    grove.tree(obj,s,l,y-.21,w,h,angle,i);
    if(!coastal)grove.grass(obj,s,l,y-.19,w*.62,1.61,yaw,pitch);
    return;
   }
   for(const rot of [angle,angle+Math.PI/2])
    obj(trees[i],shade,s,l,y+h/2-.37,w,h,1,rot);
  }
  if(details(obj,s,k,edge,inland,city,fans,plant,pitch,yaw,len))return;
  const plaza=city&&(s+12*k)%48===0;
  const built=city&&!plaza||(!coastal&&Math.sin(.017*s+k)>.82&&s%36!==0);
  const lot=k*(11.58+.47*Math.sin(s*.22));
  if(!plaza&&built&&s%12===0&&space.place(s,lot,0,4.75,4.86,Math.PI/2)===lot){
   const h=city?9.8+r()*3:7.6+r()*2,depth=8.2,width=9.7;
   obj(blocks[Math.floor(r()*4)],faces,s,lot,h*.5-.23,depth,h,width);
   obj(box,stone,s,lot,-3.6,depth,6.88,width);
   obj(box,cream,s,lot,h-.19,depth+.44,.32,width+.47);
   obj(cap,terra,s,lot,h+.95,depth+.59,2.1,width+.7);
   obj(box,cream,s,lot+1.7,h+1,.73,2.8,.66);
   // Pronounced stone ledges and sills catch the sun at grazing angles.
   const front=lot-k*(depth*.5+.09);
   obj(box,cream,s,front,h*.347-.21,.27,.12,9.78);
   obj(box,slate,s,front,h-.44,.17,.13,9.73);
   for(const step of [.421,.742])for(const dz of [-3.02,0,3.02])
    obj(box,cream,s,front,h*step-.18,.29,.135,1.66,0,0,0,dz);
   const type=Math.abs(s/12+7*k)%3;
   // Local +X must point towards the road on both pavements.
   obj(ledges[type],balconies,s,lot-k*depth*.5,h*.741-.2,1,1,1,k>0?0:Math.PI);
   if(rich){
    for(const z of [-4.62,4.62]){
     obj(box,dark,s,front,h*.46,.102,h,.104,0,0,0,z);
     for(const y of [.28,.58,.86])obj(box,brass,s,front,h*y,.14,.055,.14,0,0,0,z);
    }
    obj(box,slate,s,lot+1.7,h+2.42,.97,.19,.95);
    if(type!==1){
     obj(box,dark,s,lot,h+2.62,.043,2.66,.043,0,0,0,-1.06);
     obj(box,dark,s,lot,h+3.68,.041,.046,1.76,0,0,0,-1.06);
     for(let i=0;i<6;i++)obj(box,dark,s,lot,h+3.71,.96-.082*i,.026,.035,0,0,0,i*.29-1.82);
    }
   }
   const shop=(rich&&city&&s%48===0)||s>285830&&((s/12+k*5)%17===0||s===287964&&k===1);
   if(shop){
    const high=h*.345-.13;
    obj(storefront,cafe,s,front,high*.5-.08,9.63,high,1,k*Math.PI/2);
    obj(box,brass,s,front-k*.13,high-.12,.31,.09,9.72);
    doorway(obj,s,front,0,(high-.87)/2.69);
    if(rich){
     obj(storefront,signs[type],s,front-k*.115,high-.49,5.25,.65,1,k*Math.PI/2);
    }
    for(const dz of [-4.62,-1.14,1.14,4.62])
     obj(box,dark,s,front-k*.078,high*.4,.142,.76*high,.14,0,0,0,dz);
   }else{
    doorway(obj,s,lot-k*depth*.5,0,Math.min(1.13,(h*.336-.31)/2.69));
    for(const z of [-2.92,2.92]){
     obj(box,cream,s,front,h*.075-.23,.41,.13,1.66,0,0,0,z);
     obj(box,cream,s,front,h*.274-.23,.32,.16,1.56,0,0,0,z);
    }
   }
   if(!shop&&city&&s%36===0){
    for(let i=-5;i<=5;i++){
     const fabric=stripes[i%2?2:s%72===0?0:1];
     obj(box,fabric,s,lot-k*5,2.69,2,.084,.625,0,-.24*k,0,.62*i);
     obj(box,fabric,s,lot-k*5.96,2.31,.064,.31,.627,0,0,0,.62*i);
    }
    for(const z of [-3.23,3.23])
     obj(box,dark,s,lot-k*4.97,2.19,1.98,.064,.067,0,.26*k,0,z);
   }else if(!shop&&(city||s%24===0)&&r()<.72){
    const y=h*.336-.18,l=lot-k*4.86;
    obj(box,cream,s,l,y,1.76,.21,5.42);
    fansAt(s,l,k,y+.1,true);
    for(let i=-6;i<=6;i++)obj(box,dark,s,l-k*.81,y+.54,.046,1.02,.049,0,0,0,i*.42);
    obj(box,dark,s,l-k*.81,y+1.03,.09,.08,5.39);
    for(const z of [-2.52,2.52]){
     obj(box,dark,s,l,y+1.03,1.69,.08,.08,0,0,0,z);
     obj(box,cream,s,l+k*.35,y-.32,1.04,.52,.24,0,0,0,z);
     for(const x of [-.4,0,.4])obj(box,dark,s,l+x,y+.54,.046,1.02,.049,0,0,0,z);
    }
   }
  }else if(!built&&inland&&s>=foot&&s<285700&&s%12===0&&space.place(s,lot,0,4,5,Math.PI/2)===lot){
   obj(box,stone,s,lot,-.23,7.42,4.83,10.32);
   obj(box,greenhouse,s,lot,3.54,7.38,2.72,10.25);
   for(const side of [-1,1]){
    obj(box,greenhouse,s,lot+side*1.83,5.42,3.91,.12,10.26,0,side*.31);
    obj(box,frame,s,lot+side*3.71,4.87,.17,.13,10.4);
    for(const z of [-5,-2.5,0,2.5,5]){
     obj(box,frame,s,lot+side*3.7,3.52,.118,2.79,.084,0,0,0,z);
     obj(box,frame,s,lot+side*1.83,5.49,3.98,.11,.08,0,side*.31,0,z);
    }
   }
   obj(box,frame,s,lot,6.04,.21,.16,10.4);
  }else if(city){
   if(plaza){
    obj(box,stone,s,k*(edge+6),-3.63,6.65,7,9.76);
    obj(box,cream,s,k*(edge+6),-.127,6.72,.23,9.76);
    plant(k*(edge+5.73),8.36+r()*1.76,1);
   }
   
  }else if(!built&&(!coastal||inland)){
   const h=inland&&!fans?2.24:0;
   if(coastal&&inland&&s%8===0){
    plant(k*(edge+7),6.7+r()*3,2,1.8);
    plant(k*(edge+13),7+r()*3,2,1.6);
   }
   if(s%8===0&&!coastal){
    const l=k*(edge+4.4);
    if(h>0)grove.berm(obj,s,l,h+.19,8.8,6.3,13.2,yaw,pitch);
    plant(l,3.3+r()*1.53,0,h);
   }
   for(let j=0;j<3&&inland&&!coastal;j++){
    const l=k*(edge+11+j*7);
    if(space.place(s,l,0,3.8,2.4,Math.PI/2)!==l)continue;
    const y=2.3+j*1.8;
    grove.berm(obj,s,l,y+.11,10.23,9.1,7.96,yaw,pitch);
    if(s%8===0)plant(l,3.5+r()*1.9,0,y);
   }
  }
 };
}
