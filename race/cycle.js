import {runs} from './links.js';
import {chainLine,cogs,teeth,radius} from './transmission.js';
import * as T from 'three';
import {loft} from './sculpt.js';
import {Parts,assembled,finishType} from './parts.js';

const carbon=0x1d212a,rubber=0x121417,alloy=0x8a8c91,steel=0x606468,black=0x090d14;
const TAU=2*Math.PI;
const polar=(x,r,t)=>[x,r*Math.cos(t),r*Math.sin(t)];
const center=[0,0,0];

function rollingStock(){
 const tire=0x262528, tread=0x342f2b,wall=0xad8253,lip=0x44464b;
 const p=new Parts();
 // A 32 mm tyre, narrow bead, 44 mm deep carbon rim, and a rounded
 // inner spoke bed. All share the same 700 mm rolling diameter.
 p.turn(center,[
  [-.004,.277,carbon],[-.011,.287,0x353639],[-.013,.315,0x222328],
  [-.014,.318,lip],[-.014,.322,tire],[-.016,.329,wall],
  [-.0158,.335,wall],[-.014,.342,tire],[-.009,.348,tread],[0,.35,tread],
  [.009,.348,tread],[.014,.342,tire],[.0158,.335,wall],[.016,.329,wall],
  [.014,.322,tire],[.014,.318,lip],[.013,.315,0x222328],
  [.011,.287,0x353639],[.004,.277,carbon],[-.004,.277,carbon]
 ],72);
 p.turn(center,[[-.055,.001,carbon],[-.051,.011,steel],[-.029,.013,carbon],
  [-.026,.025,steel],[-.022,.025,carbon],[-.019,.015,carbon],
  [.019,.015,carbon],[.022,.025,steel],[.026,.025,carbon],
  [.029,.013,carbon],[.051,.011,steel],[.055,.001,carbon]],12);
 for(let i=0;i<24;i++){
  const t=TAU*i/24,k=i%2?1:-1;
  p.rod(polar(0,.272,t),polar(0,.282,t),.0021,alloy,4);
  p.rod(polar(k*.024,.022,t+(i%4<2?.78:-.78)),polar(0,.281,t),.00099,0x2a292b,4);
 }
 // Paired silver rim markings give the rotating wheel a visible reference.
 for(const k of [-1,1])for(const a of [0,Math.PI])for(const d of [0,.072,.144]){
  p.rod(polar(.013*k,.298,a+d),polar(.013*k,.305,a+d+.036),.003,0xb7bdc1,4);
 }
 // 160 mm disc brake with radial cut-outs between its six swept arms.
 p.turn(center,[[-.038,.069,0x767980],[-.038,.08,0xd1d2d5],[-.036,.08,alloy],[-.036,.069,steel]],36);
 for(let i=0;i<6;i++){
  const angle=i*TAU/6;
  p.sweep([[...polar(-.037,.012,angle),.0025,.011],
    [...polar(-.037,.049,angle+.34),.0018,.0043],
    [...polar(-.037,.075,angle+.36),.0018,.01]],steel,5);
 }
 p.rod([0,-.275,0],[0,-.241,0],.003,alloy);
 p.rod([0,-.25,0],[0,-.239,0],.004,black);
 return p.geometry();
}

function teethOn(p,x,n){
 for(let j=0;j<n;j++){
  const t=j*TAU/n;
  p.rod(polar(x,radius(n)-.003,t),polar(x,radius(n)+.002,t),.00165,0xc0c0be,4);
 }
}
function gearing(){
 const p=new Parts();
 teethOn(p,.044,teeth);
 p.turn(center,[[.031,.066,alloy],[.031,.088,steel],[.036,.09,carbon],
  [.04,.096,alloy],[.044,.096,steel],[.044,.071,carbon],[.038,.068,0x373a42]],44);
 p.turn(center,[[-.063,.001,black],[-.062,.018,steel],[.062,.018,steel],[.063,.001,black]]);
 for(let i=0;i<4;i++){
  const t=TAU*i/4+.34;
  p.sweep([[...polar(.04,.007,t),.009,.016],[...polar(.04,.05,t+.08),.005,.009],
   [...polar(.04,.08,t+.11),.005,.019]],carbon);
  p.rod(polar(.044,.075,t+.11),polar(.047,.075,t+.11),.005,alloy);
 }
 for(const k of [-1,1]){
  p.sweep([[.055*k,-.011*k,0,.005,.012],[.056*k,0,0,.008,.019],
    [.061*k,.047*k,.002,.006,.014],[.062*k,.17*k,0,.007,.012],
    [.062*k,.18*k,0,.005,.007]],0x26262b);
  p.rod([k*.056,k*.17,0],[k*.114,k*.17,0],.007,steel,8);
 }
 return p;
}

function cockpit(p){
 // Tapered stem and an out-front mount for the head unit.
 p.sweep([[0,.77,.335,.021,.027],[0,.773,.38,.018,.016],
   [0,.742,.453,.016,.014],[0,.74,.487,.018,.019]],carbon);
 p.rod([.023,.739,.48],[.023,.732,.548],.005,black);
 p.append(new T.BoxGeometry(),black,[0,.751,.543],[.059,.018,.089],[.14,0,0]);
 p.append(new T.BoxGeometry(),0x798684,[0,.761,.543],[.048,.002,.072],[.14,0,0]);
 for(const k of [-1,1]){
  p.rod([k*.008,.76,.53],[k*.008,.766,.563],.0016,0xc0c5bf,4);
  // Tops narrow toward the hoods. The near-vertical brake lever sits
  // separately from the curve of the drop, leaving room for two fingers.
  p.sweep([[0,.74,.48,.015,.017],[k*.08,.74,.478,.01,.022],
   [k*.153,.739,.479,.012,.018],[k*.179,.74,.488,.013,.014],
   [k*.19,.74,.51,.014],[k*.19,.738,.547,.014],[k*.192,.72,.565,.014],
   [k*.194,.691,.569,.014],[k*.196,.664,.561,.014],[k*.199,.638,.54,.014],
   [k*.2,.628,.512,.014],[k*.202,.62,.468,.014],[k*.203,.614,.436,.014],
   [k*.203,.614,.433,.001]],rubber,9,[0,1,0]);
  p.sweep([[k*.189,.725,.521,.014,.021],[k*.19,.749,.541,.018,.028],
   [k*.188,.769,.56,.017,.024],[k*.183,.801,.568,.015,.02],[k*.181,.809,.568,.012,.014]],0x242528);
  p.sweep([[k*.187,.769,.57,.012,.014],[k*.188,.751,.591,.011,.01],
   [k*.192,.713,.604,.008,.005],[k*.195,.671,.606,.007,.004],
   [k*.195,.659,.602,.008,.005]],0x292c33);
  p.rod([k*.18,.753,.575],[k*.197,.753,.575],.004,alloy);
 }
}

export function bicycle(group,accentColor,bikeColor){
 const rolling=rollingStock(),tire=finishType('wheel',{roughness:.65,metalness:.1,side:T.DoubleSide});
 const frontWheel=assembled(group,rolling,tire),rearWheel=assembled(group,rolling,tire);
 frontWheel.position.set(0,.35,.52);rearWheel.position.set(0,.35,-.52);
 const spokeDiscGeo=new T.RingGeometry(.028,.276,32,1).rotateY(Math.PI/2);
 const spokeDiscMat=new T.MeshStandardMaterial({color:0x2b2e36,roughness:.32,metalness:.55,transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide});
 spokeDiscMat.userData.spokeBlur=true;
 for(const w of [frontWheel,rearWheel]){
  const disc=new T.Mesh(spokeDiscGeo,spokeDiscMat);
  disc.castShadow=false;disc.receiveShadow=false;
  w.add(disc);
 }
 const BB=new T.Vector3(0,.28,-.05),ST=new T.Vector3(0,.79,-.238);
 const paint=finishType('paint',{color:bikeColor,roughness:.29,metalness:.21});
 paint.userData.frame=true;paint.userData.polish='paint';
 const coat=finishType('alloy',{roughness:.28,metalness:.39,side:T.DoubleSide});
 coat.userData.polish='alloy';
 tire.userData.polish='alloy';
 const frame=new Parts(),mounts=new Parts();
 // The down tube climbs to a raised crown, clearing the front tyre
 // even on the inside of the bend. The tube profiles flatten at the BB.
 frame.sweep([[0,.277,-.051,.036,.032,.42],[0,.36,-.082,.019,.027,.75],
  [0,.67,-.194,.016,.021],[0,.779,-.234,.016,.023],[0,.796,-.241,.015,.019,.7]],0xffffff,12);
 frame.sweep([[0,.278,-.052,.035,.038,.44],[0,.321,-.014,.031,.038,.72],
  [0,.554,.165,.023,.032],[0,.68,.283,.021,.033],[0,.725,.34,.022,.038]],0xffffff,12);
 frame.sweep([[0,.77,-.235,.015,.018,.65],[0,.768,-.184,.015,.012],
  [0,.759,.194,.016,.013],[0,.758,.306,.02,.018],[0,.755,.344,.022,.026]],0xffffff,10);
 frame.sweep([[0,.684,.369,.025,.029,.64],[0,.711,.35,.024,.038],
  [0,.766,.339,.021,.032],[0,.783,.333,.021,.023]],0xffffff,12);
 for(const k of [-1,1]){
  frame.sweep([[.021*k,.28,-.05,.014,.021,.6],[.031*k,.294,-.106,.013,.018],
   [.049*k,.31,-.23,.009,.014],[.057*k,.35,-.523,.007,.012,.7]],0xffffff);
  frame.sweep([[.055*k,.35,-.52,.007,.011,.6],[.044*k,.458,-.426,.008,.011],
   [.026*k,.656,-.233,.007,.012],[.015*k,.684,-.194,.009,.016]],0xffffff);
  frame.sweep([[.051*k,.35,.52,.008,.012,.47],[.049*k,.396,.497,.008,.013,.7],
   [.033*k,.578,.414,.01,.019],[.026*k,.672,.38,.009,.024],
   [.017*k,.696,.366,.013,.026]],0xffffff,10);
  // Saddle rails, clamp, seatpost and curved saddle.
  mounts.sweep([[k*.022,.88,-.332,.0035],[k*.021,.858,-.3,.0035],
   [k*.019,.861,-.206,.0035],[k*.009,.88,-.18,.0035]],steel,5);
 }
 mounts.sweep([[0,.787,-.238,.012,.017],[0,.85,-.261,.011,.015],[0,.865,-.262,.013,.026]],carbon);
 mounts.sweep([[0,.891,-.39,.023,.006],[0,.89,-.368,.065,.014],
  [0,.88,-.311,.071,.015],[0,.879,-.255,.047,.012],[0,.881,-.198,.024,.01],
  [0,.878,-.154,.019,.011],[0,.875,-.141,.003,.004]],rubber,10);
 mounts.rod([-.053,.41,.486],[-.039,.436,.48],.015,carbon);
 mounts.rod([-.059,.41,-.47],[-.038,.42,-.49],.013,carbon);
 // Chainline moves with the selected sprocket. The lower pulley takes
 // up exactly the slack released as the chain drops to a smaller cog.
 const hub=new Parts();
 cogs.forEach((n,i)=>{
  const x=chainLine(i),r=radius(n);
  hub.turn(center,[[x-.001,.014,carbon],[x-.001,r-.002,steel],[x+.001,r-.002,0xb5b7c1],[x+.001,.014,steel]],24);
  teethOn(hub,x,n);
 });
 const cassette=assembled(group,hub,coat);
 cassette.position.copy(rearWheel.position);
 const cog=new Parts();
 cog.turn(center,[[-.002,.011,steel],[-.002,.019,carbon],[.002,.019,alloy],[.002,.011,carbon]],20);
 teethOn(cog,0,10);
 for(let i=0;i<5;i++)cog.rod(center,polar(0,.014,i*TAU/5),.002,steel,4);
 const pulley=cog.geometry(),upper=assembled(group,pulley,coat),lower=assembled(group,pulley,coat);
 const plates=new Parts();
 for(const side of [-.006,.006])plates.sweep([[side,.007,0,.002,.006],[side,-.009,0,.002,.009],
  [side,-.063,-.012,.002,.005],[side,-.098,0,.002,.008],[side,-.106,0,.002,.003]],carbon);
 for(const y of [0,-.099])plates.rod([-.008,y,0],[.008,y,0],.004,alloy);
 const tensionArm=assembled(group,plates,coat);
 const hanger=assembled(group,new Parts().sweep([[0,0,0,.009,.012],[0,-.4,-.01,.016,.018],
  [0,-.64,0,.013,.021],[0,-1,0,.006,.009]],carbon),coat);
 hanger.position.set(.061,.35,-.522);
 const down=new T.Vector3(0,-1,0),link=new T.Vector3();
 function shift(i,angle){
  const run=runs[i];
  upper.position.copy(run.guide);lower.position.copy(run.tension);
  upper.rotation.x=-angle*teeth/10;lower.rotation.x=-upper.rotation.x;
  tensionArm.position.copy(run.guide);tensionArm.rotation.x=-run.tilt;
  link.subVectors(run.guide,hanger.position);link.x+=.008;
  hanger.scale.y=link.length();hanger.quaternion.setFromUnitVectors(down,link.normalize());
 }
 shift(5,0);
 // Contrasting aero seatstay caps and cable ports.
 for(const k of [-1,1]){
  mounts.rod([k*.03,.608,-.28],[k*.024,.647,-.242],.009,alloy);
  mounts.rod([k*.022,.713,.348],[k*.018,.731,.34],.007,carbon);
 }
 cockpit(mounts);
 assembled(group,frame,paint);
 assembled(group,mounts,coat);
 const crankGroup=assembled(group,gearing(),coat);
 crankGroup.position.copy(BB);
 function pedal(k){
  const block=new T.Mesh(new T.BoxGeometry(.061,.014,.048),new T.MeshStandardMaterial({color:carbon,roughness:.45}));
  block.position.set(.094*k,.17*k,0);crankGroup.add(block);return block;
 }
 const pedalRight=pedal(1),pedalLeft=pedal(-1);
 const bottle=new Parts(),cage=new Parts();
 bottle.append(loft([[-.097,.001,.001],[-.095,.032,.032],[-.091,.036,.036],
  [.021,.036,.036],[.036,.031,.031],[.05,.036,.036],[.069,.035,.035],[.078,.027,.027]],undefined,20,1),0xffffff);
 cage.rod([0,.078,0],[0,.092,0],.031,carbon,18);
 cage.rod([0,.093,0],[0,.103,0],.012,alloy,12);
 cage.rod([0,.102,0],[0,.108,0],.014,rubber,12);
 for(const k of [-1,1]){
  cage.sweep([[0,-.089,-.038,.005],[k*.025,-.054,-.031,.004],
    [k*.038,-.006,-.007,.004],[k*.031,.016,.019,.004],[k*.012,.025,.034,.004]],carbon,5);
 }
 cage.rod([-.015,-.097,0],[.015,-.097,0],.004,carbon);
 const drink=finishType('bottle',{color:accentColor,roughness:.45});
 const bottleGeo=bottle.geometry(),cageGeo=cage.geometry();
 for(const [y,z,pitch] of [[.535,-.063,-.36],[.541,.112,.762]]){
  const mount=new T.Group();mount.position.set(0,y,z);mount.rotation.x=pitch;group.add(mount);
  assembled(mount,bottleGeo,drink);assembled(mount,cageGeo,coat);
 }
 return {BB,ST,barCenter:new T.Vector3(0,.74,.48),frontWheel,rearWheel,crankGroup,pedalRight,pedalLeft,cassette,shift};
}
