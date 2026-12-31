import {label,chevrons} from './art.js';
import {fanRow} from './supporters.js';
import {bell,lap,runIn} from './velodrome.js';

// A single, closed arena is visible through the opening, across the infield,
// and on the second passage. s=ring points along the back straight. Negative
// lanes are inside. Build the public areas once, never on top of a second lap.
export function arena({ring,at,obj,strip,box,plane,trunk,mat,flags,trackMat,images,
                       fans,fansAt,sapling,r,slate,white,brick,glass,cream,rail}){
 const navy=mat('navy',0x16385f),red=mat('vermilion',0xc53b32);
 const paving=mat('apron',0xc6bbac,images.tarmac),sand=mat('stonework',0xd1c4ab);
 const sign=(text,bg='#11315a',fg='#ffffff')=>mat('sign'+text,0xffffff,label(text,bg,fg));
 const panels=[sign('ROUBAIX    ◆    NORD','#173559'),sign('HAUTS-DE-FRANCE','#105795'),
  sign('PARIS  —  ROUBAIX','#ebdebc','#122741'),sign('L’ENFER DU NORD','#842f2b')];
 const turf=images.turf.clone();turf.repeat.set(28,53);turf.needsUpdate=true;
 const green=mat('pitch',0x94bd78,turf);
 green.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   float mow=smoothstep(-.2,.2,sin(vMapUv.y*1.41));
   diffuseColor.rgb*=mix(vec3(.94,1.,.83),vec3(1.,1.16,.85),mow);
  `);
 };
 const apron=mat('cyan',0x74c9e6);
 // Low ground under the sports park and a recessed, mown infield.
 const lawn=images.turf.clone();lawn.repeat.set(178,181);lawn.needsUpdate=true;
 const park=mat('park',0x788f56,lawn);park.color.multiplyScalar(2.15);
 obj(box,park,ring,10,-.84,850,1,860);
 obj(box,green,ring,-48,-.27,93,.38,209,0,0,0,26);
 // The service apron is bounded by dark, low fencing. The infield is
 // set out as a sports pitch, with a central aisle for finish officials.
 const local=(material,z,l,y,w,h,depth)=>obj(box,material,ring,l,y,w,h,depth,0,0,0,z);
 const pitch=mat('chalk',0xebe6d3);
 for(let i=0;i<64;i++){
  const a=i/64*Math.PI*2;
  obj(box,pitch,ring,-48+9.15*Math.sin(a),-.071,.94,.015,.11,-a,0,0,26+9.15*Math.cos(a));
 }
 for(let k of [-1,1]){
  local(pitch,26,-48+k*27,-.071,.11,.015,103);
  local(pitch,26+k*51.5,-48,-.071,54,.015,.11);
  for(const side of [-1,1])local(pitch,26+k*43.5,-48+side*18,-.071,.11,.015,16);
  local(pitch,26+k*35.5,-48,-.071,36,.015,.11);
 }
 local(pitch,26,-48,-.071,54,.015,.11);
 for(let z=-67;z<76;z+=7)for(let k of [-1,1]){
  const off=k>0?27:69;
  // Keep the entire access lane and the turn onto the straight clear.
  if(k>0&&z>-31&&z<1||k<0&&z>27)continue;
  sapling(ring+z*.01,off,10+6*r(),r()*Math.PI,Math.floor(r()*3),z);
 }
 // The incoming street crosses the line of these buildings. Express
 // races smooth the preceding bends differently, moving that crossing.
 // Project the whole avenue into the oval's tangent frame and leave a
 // gap for the road, both fan rows and the service pavement. Include
 // the eaves and projecting trim when checking each building footprint.
 const tangent=at(ring),sin=Math.sin(tangent.a),cos=Math.cos(tangent.a);
 const avenue=[];
 for(let d=-runIn;d<0;d++){
  const p=at(ring+d).pos.sub(tangent.pos);
  avenue.push({z:p.x*sin+p.z*cos,l:p.z*sin-p.x*cos});
 }
 for(let z=-83;z<76;z+=8){
  if(avenue.some(p=>Math.hypot(Math.max(0,Math.abs(p.z-z)-4.1),
     Math.max(0,Math.abs(p.l-100.65)-7.4))<10))continue;
  local(brick,z,101,4.2,13,9.3,8.1);
  local(cream,z,94,5.3,1.34,.58,8.06);
  local(slate,z,101,9.1,14,.62,8.19);
  for(const y of [2.67,7.03]){
   local(glass,z,94.41,y,.21,2.08,6.97);
   local(cream,z,94.21,y-1.11,.64,.17,7.32);
   for(let j=-2;j<=2;j++)local(cream,z+j*1.73,94.31,y,.44,2.11,.14);
  }
 }

 // Looking down the avenue, the first turn has a clear backdrop.
 // Brick sports buildings and the tree belt stand behind the outside rail.
 for(const l of [24,34,41,57,65,73,81]){
  sapling(ring,l,10+6*r(),r()*Math.PI,Math.floor(r()*3),-31-r()*5);
 }
 for(let i=0;i<5;i++){
  const l=24+i*12,h=6.9+(i===2?2.45:i%2*.94);
  local(brick,-48,l,h/2-.23,12.1,h+.5,9);
  local(slate,-48,l,h+.19,12.38,.42,9.33);
  for(const z of [.19,3.8,h-.44])local(cream,-43.46,l,z,12.05,.21,.23);
  for(const j of [-2,-1,0,1,2])for(const y of [1.71,5.25]){
   const x=l+j*2.39;
   local(cream,-43.45,x,y,1.59,2.25,.18);
   local(glass,-43.31,x,y,1.37,2.07,.15);
   local(cream,-43.29,x,y-1.12,1.81,.16,.51);
   local(cream,-43.20,x,y,.054,2.08,.054);
   local(cream,-43.20,x,y+.31,1.38,.065,.054);
  }
 }
 obj(plane,sign('PARC  DES  SPORTS','#153657','#ffe182'),ring,48,7.77,11.02,1.42,1,0,0,0,-43.2);
 // Decorative tile courses and the central clock above the changing rooms.
 for(const l of [19,30,42,54,66,77]){
  local(brick,-43.1,l,3.6,.59,7.4,1.04);
  local(cream,-43.1,l,7.48,.78,.28,1.16);
 }
 local(brick,-47,48,9.37,5.08,3.06,7.06);
 local(cream,-47,48,10.98,5.52,.23,7.41);
 obj(trunk,white,ring,48,9.48,1.24,.19,1.24,0,0,Math.PI/2,-43.34);
 local(navy,-43.18,48,9.85,.075,.79,.07);
 local(navy,-43.18,48.26,9.48,.57,.076,.07);
 for(let j=0;j<8;j++){
  const l=34+4*j;
  local(brick,-24.3,l,.7,4.04,1.94,.37);
  local(cream,-24.3,l,1.72,4.04,.134,.51);
  obj(plane,panels[Math.floor(j/2)],ring,l,.94,3.92,.84,1,0,0,0,-24.076);
 }
 for(const k of [-1,1]){
  const l=48+k*12;
  local(slate,-37,l,6.83,.116,14,.118);
  obj(flags.flying[k>0?1:0],flags.poleCloth,ring,l,12.25,1.83,1.64,1,.04,0,0,-37);
 }

 // Lap markings and the inner blue band follow the banking exactly.
 for(let d=0;d<lap;d++){
  const a=ring+d,b=a+1;
  strip(trackMat,a,b,-3.5,3.5,-3.5,3.5,10,0,0,0,1);
  strip(apron,a,b,-4.25,-3.5,-4.25,-3.5,5,-.012,0);
  strip(paving,a,b,-7,-4.25,-7,-4.25,4,-.038,-.012);
  // Leave the actual opening free. The incoming apron lies underneath.
  if(d<482||d>497)strip(sand,a,b,3.5,5.1,3.5,5.1,4,0,-.045);
  else strip(paving,a,b,3.42,12,3.42,12,4,-.099,-.12);
 }
 const umbrella=mat('canopy',0xe8edef);
 const legs=(s,l,h,w)=>{for(const k of [-1,1])obj(box,slate,s,l+k*w*.46,h/2,.083,h,.085)};
 function pavilion(s,l,w,len,team=navy){
  legs(s,l,2.4,w);
  obj(box,white,s,l,1.06,w,2.15,len);
  for(const k of [-1,1]){
   const side=l+k*w*.5;
   obj(box,glass,s,side,1.4,.035,.94,len-.37);
   obj(box,team,s,side,.59,.056,.25,len-.24);
   for(const j of [-2,0,2])obj(box,white,s+j,side+k*.023,1.38,.043,1.01,.058);
   obj(box,team,s,side+k*.17,2.1,.69,.095,len+.12,0,k*.19);
   obj(box,team,s,side+k*.49,1.96,.053,.17,len+.13);
   obj(box,team,s+len*k*.5,l,.63,w-.1,.28,.066);
   obj(box,team,s+len*k*.5,l,2.04,w+.34,.23,.066);
   obj(box,glass,s+len*k*.5,l,1.28,w*.47,1.02,.08);
  }
  for(const k of [-1,1])obj(box,umbrella,s,l+k*w*.25,2.64,w*.59,.15,len+.11,0,k*.33);
 }
 for(let k of [-1,1])pavilion(ring-29,k*9.8,4.8,7.89,k>0?red:navy);
 for(let k of [-1,1]){
  // Stop the near rail before the tangent. Past -17 m the outside
  // of the entry curve intersects the blue line on the next lap.
  for(let d of (k<0?[-22,-18]:[-22,-18,-14,-10,-6,-2])){
   const lane=k*3.93;
   obj(box,navy,ring+d,lane,.47,.21,.97,k>0?3.6:5.22);
   obj(plane,panels[k>0?0:1],ring+d,lane-.12*k,.51,k>0?3.42:5.12,.94,1,k*Math.PI/2);
   fansAt(ring+d,lane+k*.85,k,-.09);
  }
 }
 const arrow=mat('right-turn',0xffffff,chevrons());
 for(let j=0;j<4;j++){
  const z=-19.2+j*4.2;
  local(navy,z,-5.35,.49,.21,1.,4.22);
  obj(plane,arrow,ring,-5.23,.52,4.11,.8,1,-Math.PI/2,0,0,z);
  fansAt(ring+lap+z,-6.27,-1,0);
 }
 const gantry=sign('VÉLODROME   •   ROUBAIX','#142b43','#ffda50');
 // The first bend leads between the ticket piers. The second one opens
 // out to the rider's right, in full view of the opposite grandstand.
 for(let k of [-1,1]){
  obj(box,brick,ring-34,k*4.48,2.05,1.47,4.14,1.57);
  obj(box,cream,ring-34,k*4.48,4.21,1.68,.22,1.76);
  obj(box,cream,ring-34,k*4.48,.2,1.58,.44,1.73);
  obj(box,rail,ring-34,k*4.48,5.49,.059,3.26,.059);
  obj(flags.flying[k>0?1:0],flags.poleCloth,ring-34,k*4.48,6.51,1.48,1.4,1,k>0?Math.PI:0);
  for(let d of [-99,-91,-83,-75]){
   obj(box,navy,ring+d,k*3.96,2.06,.075,4.4,.075);
   obj(flags.flying[k>0?1:0],flags.poleCloth,ring+d,k*3.96,3.8,1.2,1.15,1,k>0?Math.PI:0);
  }
 }
 obj(box,navy,ring-34,0,4.11,9.23,1.16,.49);
 obj(plane,gantry,ring-34.29,0,4.11,7.36,1.1,1,Math.PI);
 obj(plane,gantry,ring-33.71,0,4.11,7.36,1.1,1,0);
 obj(box,red,ring-34.27,0,3.54,8.52,.07,.06);
 for(let d of [-61,-57,-53,-49]){
  obj(plane,arrow,ring+d,-3.06,.63,4.6,.79,1,-Math.PI/2);
 }
 // Outer wall, terraces, light masts, press box and main grandstand.
 for(let d=2;d<lap;d+=4){
  const s=ring+d,home=Math.abs(d-bell)<51;
  if(d>=482)continue;
  // Each riser ends at the feet of its own spectator row.
  const tiers=home?[[4.65,6.49,.59],[6.49,7.84,1.77],[7.84,9.24,2.35],[9.24,11.11,2.91]]:
   [[4.65,6.49,.59],[6.49,7.84,1.03],[7.84,11.11,1.36]];
  for(const [left,right,h] of tiers)obj(box,slate,s,(left+right)/2,(h-.8)*.5,right-left,h+.8,4.65);
  if(home)for(let j of [0,1,2])obj(box,white,s,4.57,.82+.49*j,.08,.048,4.11);
  obj(box,cream,s,5.14,.28,1.46,.67,4.43);
  const board=panels[Math.floor(d/20)%4];
  const p=at(s-2,4.02).pos,q=at(s+2,4.02).pos,delta=q.sub(p);
  const tilt=Math.atan2(delta.y,Math.hypot(delta.x,delta.z));
  obj(plane,board,s,4.02,.52,delta.length()+.018,.99,1,Math.PI/2, -tilt);
  fans.push(...fanRow(at,s,4.06,1,.05));
  fansAt(s,5.76,1,.59);
  fansAt(s,7.1,1,home?1.77:1.03,true);
  fansAt(s,8.46,1,home?2.35:1.36,true);
  if(home){
   // Extend the stepped bleachers behind the steel columns and finish
   // the back of the grandstand with a glazed, brick press gallery.
   for(let j=0;j<4;j++){
    const lane=11.77+j*1.14,y=3.35+j*.47;
    obj(box,slate,s,lane,y*.5-.31,1.17,y+.62,4.14);
    fansAt(s,lane,1,y,true);
   }
   obj(box,brick,s,16.56,3.98,2.34,8.52,4.15);
   obj(box,cream,s,15.31,6.42,.32,.28,4.14);
   obj(box,glass,s,15.32,7.36,.19,1.59,3.73);
   for(const z of [-1.77,-.88,0,.88,1.77])obj(box,white,s,15.16,7.36,.114,1.62,.056,0,0,0,z);
   obj(box,white,s,10.72,7.33,10.69,.13,.11,0,.18);
   obj(box,white,s,10.94,8.03,9.95,.13,.11,0,-.095);
   obj(box,slate,s,10.92,4.31,.18,8.65,.18);
   obj(box,white,s,7.42,3.49,.054,.73,.053);
   obj(box,white,s,7.42,3.91,.067,.067,4.05);
   obj(box,slate,s,10.44,8.61,12.28,.27,4.16,0,.117);
   obj(box,navy,s,4.49,9.27,.23,.63,4.15);
   obj(box,white,s,10.2,8.24,11.86,.24,.135,0,.117);
   fansAt(s,9.87,1,2.91,true);
   obj(box,paving,s,-10.65,-.13,10,.23,4.05);
   obj(plane,panels[Math.floor(d/16)%4],s,-5.7,.51,4.08,.95,1,-Math.PI/2);
   if(d%8===2){
    pavilion(s,-13.1,5.6,7.88,d%32===2?red:navy);
    fansAt(s,-7.65,-1,0);
   }
  }else if(d>57&&d<150){
   // Avoid the avenue where the public enters the oval.
   for(let i=0;i<2;i++){
    obj(box,sand,s,11.86+1.24*i,.74+.21*i,1.36,2.01+.42*i,4.95);
    fansAt(s,11.86+1.24*i,1,1.75+.42*i,true);
   }
  }else if(d%16===2){
   obj(box,rail,s,7.9,3.02,.068,6.1,.068);
   obj(flags.flying[d%32===2?1:0],flags.poleCloth,s,7.9,5.46,1.21,1.19,1,Math.PI+.2);
  }
  if(d%124===38){
   obj(trunk,rail,s,14,9,.24,18,.24);
   obj(box,slate,s,14,18,3.28,1.72,.44);
   for(let i=-2;i<=2;i++)for(let j of [-.4,.4])
    obj(box,white,s-.24,14+i*.61,18+j,.52,.65,.09);
  }
  if(d%8===2)sapling(s,17+r()*6,12+r()*8,r()*3,Math.floor(r()*3));
  if(d>22&&d<74&&d%8===2)pavilion(s,-13.6,5.9,7.95,d%24===2?red:navy);
 }
 // One physical finish line, visible from the far side throughout both laps.
 const line=ring+bell,bank=-Math.atan(at(line).bank);
 for(const side of [-1,1]){
  obj(box,navy,line,side*4.36,2.61,.54,5.21,.63);
  for(let y of [.5,1.6,2.7])obj(box,white,line,side*4.36,y,.56,.45,.65);
 }
 obj(box,navy,line,0,5.1,9.35,1.13,.53);
 obj(plane,sign('ROUBAIX     ◆     ARRIVÉE'),line-.29,0,5.1,9.3,1.1,1,Math.PI);
 obj(box,white,line,0,.014,7.04,.018,.75,0,bank);
 obj(box,navy,line,0,.028,7.04,.013,.067,0,bank);
}
