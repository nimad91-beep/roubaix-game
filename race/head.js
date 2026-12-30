import * as T from 'three';
import {shell,shield} from './equipment.js';
import {face,loft} from './sculpt.js';
import {Parts,assembled,finishType} from './parts.js';

// The brow, straps and optical shield rotate with the face. The shell
// has a separate scaling pivot just above the brow, for varied profiles.
export function headgear(rider,headPos,skinMat,accentColor){
 const cheekMat=skinMat.clone();cheekMat.vertexColors=true;cheekMat.userData.surface='face';
 const head=assembled(rider,face(),cheekMat);
 head.position.copy(headPos);
 const black=0x161821,catchlight=0x797c81;
 const assembly=new Parts(),pads=new Parts(),ears=new Parts();
 for(const k of [-1,1]){
  const ear=loft([[-.028,.002,.003],[-.021,.008,.009],[-.008,.011,.014],[.014,.011,.017,.002],
    [.023,.007,.013,.004],[.026,.003,.006,.003]],(p,s,f,t)=>{
     const hollow=Math.exp(-(((t-.55)/.2)**2))*(1-f*f);
     p.x-=k*.006*hollow;
     p.z-=.007*(t-.5);
    },12,2);
  ears.append(ear,0xf3dbd1,[k*.076,-.013,-.009]);
  ears.ellipsoid([k*.082,-.016,-.007],[.004,.008,.006],0x98675b,[.12,0,.08],8);
  // A pair of webbing straps run either side of the pinna and lock
  // together just below the earlobe before wrapping under the jaw.
  assembly.sweep([[k*.086,.027,.039,.0025,.005],[k*.078,-.027,.023,.0025,.005],
   [k*.068,-.057,.011,.0025,.005]],black,5);
  assembly.sweep([[k*.083,.018,-.064,.002,.005],[k*.079,-.028,-.028,.002,.005],
   [k*.068,-.057,.011,.002,.005],[k*.053,-.082,.031,.002,.005],
   [k*.03,-.104,.043,.002,.005],[0,-.106,.048,.002,.005]],black,5);
  assembly.ellipsoid([k*.068,-.056,.011],[.004,.009,.009],0x33343a,[.55,0,0],8);
  // Mirror the brow and taper the temple behind the ears.
  assembly.sweep([[0,.023,.116,.002,.004],[k*.028,.022,.111,.002,.004],
   [k*.054,.017,.089,.002,.004],[k*.083,.01,.054,.003,.004],
   [k*.084,.008,.018,.003,.007],[k*.082,.011,-.01,.003,.004],
   [k*.078,.004,-.043,.003,.003]],black,6,[0,1,0]);
  assembly.rod([k*.087,.009,.033],[k*.086,.01,.013],.002,catchlight,4);
  pads.sweep([[k*.081,-.016,.031,.008,.024],[k*.082,-.023,-.01,.011,.03],
   [k*.062,-.035,-.086,.008,.018],[k*.037,-.046,-.108,.008,.017],
   [0,-.055,-.113,.006,.013]],0x262731,8);
  // Earbud and radio wire returning under the nape.
  if(k===-1){
   assembly.ellipsoid([-.085,-.015,-.004],[.006,.008,.006],0x383435,[0,0,0],8);
   assembly.sweep([[-.087,-.015,-.004,.0016,.0016],[-.089,.007,-.009,.0016,.0016],
      [-.084,.008,-.023,.0016,.0016],[-.078,-.027,-.035,.0016,.0016],
      [-.056,-.052,-.066,.0016,.0016],[-.032,-.074,-.068,.0016,.0016],[-.008,-.081,-.033,.0016,.0016]],black,5);
  }
  pads.rod([k*.022,-.046,-.117],[k*.042,-.04,-.11],.003,catchlight);
 }
 const earMat=cheekMat.clone();earMat.userData.surface='ear';
 assembled(head,ears,earMat,false);
 const trim=finishType('strap',{roughness:.58,side:T.DoubleSide});
 assembled(head,assembly,trim,false);
 const visor=finishType('lens',{color:accentColor,side:T.DoubleSide,vertexColors:false,roughness:.15,transparent:true,depthWrite:false});
 visor.userData.polish='lens';
 assembled(head,shield(),visor,false);
 const casing=new T.MeshPhysicalMaterial({color:accentColor,roughness:.26,clearcoat:.77,clearcoatRoughness:.16,vertexColors:true,side:T.DoubleSide});
 casing.userData.polish='shell';
 const helmet=assembled(head,shell(),casing);
 helmet.position.set(0,.048,-.008);
 helmet.rotation.x=.025;
 pads.ellipsoid([0,-.008,-.012],[.099,.039,.137],0x15151c,[0,0,0],18);
 pads.ellipsoid([0,-.055,-.117],[.015,.014,.006],0x292c30,[-.3,0,0],10);
 pads.ellipsoid([0,-.056,-.121],[.01,.009,.003],0x4b4d51,[-.3,0,0],10);
 assembled(helmet,pads,trim,false);
 return {head,helmet};
}
