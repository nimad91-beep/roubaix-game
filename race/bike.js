import {tuck} from './posture.js';
import {shoe} from './footwear.js';
import {finishType,assembled} from './parts.js';
import {bicycle} from './cycle.js';
import {headgear} from './head.js';
import {loft,waist,back,textile} from './sculpt.js';
import * as THREE from 'three';

// Detailed cyclist with articulated rider and pedaling animation
// Returns { group, update(crankAngle, speed) }

export function createCyclist(kitColor, accentColor) {
  const group = new THREE.Group();

  const skinColor = 0xd89a73;
  const bikeColor = 0x1a1a2e;
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x0a0a0a, roughness: 0.9 });
  const fabric=textile(),kitMat=fabric(kitColor);
  const sleeveMat=kitMat.clone();sleeveMat.userData.sleeve=true;
  const accentMat = new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.6 });
  const shortsMat = fabric(0x252939,null,true);
  shortsMat.userData.surface='thigh';
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 });
  const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: .56 });
  skinMat.userData.skin=true;
  const calfMat=skinMat.clone();calfMat.userData.surface='calf';
  const forearmMat=skinMat.clone();forearmMat.userData.surface='forearm';

  const {BB,ST,barCenter,frontWheel,rearWheel,crankGroup,pedalRight,pedalLeft,cassette,shift}=bicycle(group,accentColor,bikeColor);

  // ─── Rider ───
  const rider = new THREE.Group();
  group.add(rider);

  // Pelvis (on saddle)
  const pelvisPos = ST.clone().add(new THREE.Vector3(0, 0.158, -0.012));
  const pelvis=new THREE.Mesh(waist(),shortsMat);
  pelvis.position.copy(pelvisPos);
  pelvis.castShadow = true;
  rider.add(pelvis);

  const spine=new THREE.Group();rider.add(spine);
  // Cut the torso around the lumbar spine, shoulder blades and collar.
  const shoulderPos=new THREE.Vector3(0,1.158,.218);
  const torsoDir=shoulderPos.clone().sub(pelvisPos).normalize();
  const torso=new THREE.Mesh(loft([
    [-.285,.035,.04],[-.244,.123,.106],[-.204,.142,.124],[-.169,.138,.119],
    [-.144,.137,.126],[-.133,.135,.117],[-.096,.125,.116],[-.084,.13,.119],
    [-.064,.126,.112],[-.018,.132,.115], [.029,.153,.127,-.007],
    [.09,.168,.135,-.005],[.15,.18,.131],[.2,.192,.107],
    [.239,.169,.089],[.261,.12,.069],[.275,.057,.051],[.281,.005,.006]
  ],back,44,4),kitMat);
  torso.position.copy(pelvisPos).lerp(shoulderPos,.5);
  torso.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),torsoDir);
  torso.castShadow=true;spine.add(torso);
  function oval(parent,mat,xyz,scale){
   const small=Math.max(...scale)<.035;
   const o=new THREE.Mesh(small?new THREE.SphereGeometry(1,8,5):new THREE.SphereGeometry(1,12,8),mat);
   o.userData.small=small;
   o.position.set(...xyz);o.scale.set(...scale);parent.add(o);return o;
  }
  // Neck + Head
  const neckPos = shoulderPos.clone().add(new THREE.Vector3(0, 0.054, 0.04));
  const neck=new THREE.Mesh(loft([
    [-.105,.075,.05,-.055],[-.059,.063,.058,-.026],
    [-.027,.053,.05,-.006],[.009,.048,.048,.011],[.055,.052,.059,.03],[.083,.062,.054,.04]
  ],(p,s,f,t)=>{p.x+=s*.003*Math.sin(6*s+t*4)}),skinMat);
  neck.position.copy(neckPos);spine.add(neck);
  const collar=new THREE.Mesh(loft([
   [-.099,.088,.066,-.057],[-.07,.081,.069,-.036],[-.048,.074,.067,-.022],
   [-.036,.068,.061,-.018],[-.031,.067,.06,-.015],[-.031,.049,.043,-.014]
  ]),kitMat);
  collar.position.copy(neckPos);spine.add(collar);

  const headPos = neckPos.clone().add(new THREE.Vector3(0, 0.086, 0.063));
  const {head,helmet}=headgear(spine,headPos,skinMat,accentColor);

  // ─── Arms ───
  // Shoulder to hand on hood
  const shoulderL = shoulderPos.clone().add(new THREE.Vector3(-0.164, -0.02, 0));
  const shoulderR = shoulderPos.clone().add(new THREE.Vector3(0.164, -0.02, 0));
  const handL = barCenter.clone().add(new THREE.Vector3(-0.19, 0.02, 0.06));
  const handR = barCenter.clone().add(new THREE.Vector3(0.19, 0.02, 0.06));

  const grips=[],arms=[];
  function arm(shoulder, hand) {
    const g = new THREE.Group();
    arms.push({g,shoulder,hand,axis:shoulder.clone().sub(hand).normalize(),length:shoulder.distanceTo(hand)});
    // Upper arm
    const elbowPos = shoulder.clone().lerp(hand, 0.5).add(new THREE.Vector3(shoulder.x*.078, -0.064, -0.09));
    function segment(a,b,profile,material){
      const axis=b.clone().sub(a);
      const geometry=loft(profile.map(([t,w,h])=>[t*axis.length(),w,h]),undefined,20,2);
      const mesh=new THREE.Mesh(geometry,material);
      mesh.position.copy(a);
      mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),axis.normalize());
      mesh.castShadow=true;g.add(mesh);
    }
    // Sweep the sleeve continuously from the trapezius over the deltoid.
    // Keep the cross-section facing the front as the upper arm turns down.
    const side=Math.sign(shoulder.x),verts=[],uv=[],faces=[];
    const curve=new THREE.CatmullRomCurve3([
      new THREE.Vector3(side*.069,1.173,.188),
      new THREE.Vector3(side*.128,1.167,.191),
      new THREE.Vector3(side*.167,1.139,.209),
      shoulder.clone().lerp(elbowPos,.26),shoulder.clone().lerp(elbowPos,.61),
      shoulder.clone().lerp(elbowPos,.88)
    ]);
    const thickness=[.045,.056,.059,.053,.048,.04];
    for(let i=0;i<=30;i++){
      const v=i/30,c=curve.getPoint(v),axis=curve.getTangent(v);
      const out=new THREE.Vector3(0,0,1).cross(axis).normalize();
      const f=axis.clone().cross(out);
      const j=Math.min(4,Math.floor(v*5)),t=v*5-j;
      const radius=THREE.MathUtils.lerp(thickness[j],thickness[j+1],t*t*(3-2*t));
      for(let h=0;h<=28;h++){
        const a=h/28*Math.PI*2;
        const w=radius+.0017*Math.sin(56*v+3*Math.sin(a))*(v>.46?1:.25);
        const point=c.clone().addScaledVector(out,w*Math.cos(a)).addScaledVector(f,w*(1.08+.18*(1-v))*Math.sin(a));
        verts.push(...point.toArray());uv.push(h/28,v);
        const q=i*29+h;
        if(i&&h)faces.push(q-30,q-29,q,q-30,q,q-1);
      }
    }
    const sleeve=new THREE.BufferGeometry();
    sleeve.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
    sleeve.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    sleeve.setIndex(faces);sleeve.computeVertexNormals();
    // Split the same continuous surface at the piping and cuff, so
    // adjacent fabric colours never intersect when seen from the side.
    for(const [lo,hi,material] of [[0,25,sleeveMat],[25,26,shoeMat],[26,27,kitMat],[27,30,accentMat]]){
      const section=new THREE.BufferGeometry();
      for(const [name,attr] of Object.entries(sleeve.attributes))section.setAttribute(name,attr);
      section.setIndex(faces.slice(lo*28*6,hi*28*6));
      const panel=new THREE.Mesh(section,material);panel.castShadow=true;g.add(panel);
    }
    // Continuous elbow and forearm, rolled from inside the jersey cuff.
    const armCurve=new THREE.CatmullRomCurve3([
      shoulder.clone().lerp(elbowPos,.78),shoulder.clone().lerp(elbowPos,.94),
      elbowPos,elbowPos.clone().lerp(hand,.09),elbowPos.clone().lerp(hand,.28),
      elbowPos.clone().lerp(hand,.57),elbowPos.clone().lerp(hand,.81),hand
    ]);
    const armGeo=new THREE.TubeGeometry(armCurve,28,1,16);
    const {position,normal}=armGeo.attributes;
    for(let i=0;i<=28;i++){
      const t=i/28;
      const center=armCurve.getPointAt(t);
      const taper=THREE.MathUtils.smoothstep(t,.34,.92);
      const muscle=Math.exp(-((t-.36)**2)/.022);
      for(let j=0;j<=16;j++){
        const n=i*17+j;
        const axis=new THREE.Vector3().fromBufferAttribute(normal,n);
        const width=.039+.005*muscle-.015*taper+.003*axis.z*muscle;
        const point=axis.multiplyScalar(width).add(center);
        position.setXYZ(n,point.x,point.y,point.z);
      }
    }
    armGeo.computeVertexNormals();
    // Different curves on the two sides must retain separate instance batches.
    const armSkin=new THREE.Mesh(new THREE.BufferGeometry().copy(armGeo),forearmMat);
    armSkin.castShadow=true;g.add(armSkin);
    segment(elbowPos,hand,[[.81,.027,.028],[.91,.028,.03]],darkMat);
    grips.push([oval(g,darkMat,hand.toArray(),[.034,.036,.052]),hand]);
    for(let i=0;i<4;i++){
      const finger=oval(g,skinMat,[hand.x+side*(.004-.002*i),hand.y+.008-i*.012,hand.z+.043-.002*i],[.021-.001*i,.007,.011]);
      finger.rotation.z=-side*.19;
    }
    oval(g,darkMat,[hand.x-side*.021,hand.y-.002,hand.z+.034],[.013,.028,.022]).rotation.x=.47;
    return g;
  }

  rider.add(arm(shoulderL, handL));
  rider.add(arm(shoulderR, handR));

  // ─── Legs (articulated for pedaling) ───
  const hipL = pelvisPos.clone().add(new THREE.Vector3(-0.07, -0.05, 0));
  const hipR = pelvisPos.clone().add(new THREE.Vector3(0.07, -0.05, 0));

  const UPPER_LEG = 0.42;
  const LOWER_LEG = 0.42;

  const leather=finishType('leather',{roughness:.48});
  const hosiery=fabric(0xecebe0);hosiery.userData.surface='sock';
  function createLeg(hip, side) {
    const legGroup = new THREE.Group();

    const upperLeg=new THREE.Mesh(loft([
     [-.258,.009,.012],[-.222,.065,.077],[-.157,.077,.095],[-.084,.076,.09],
     [-.012,.075,.088],[.046,.066,.075],[.081,.061,.066],[.093,.059,.065],[.099,.054,.059]
    ],(p,s,f,v)=>{// Separate the vastus lateralis from the hamstring under compression.
      const quad=Math.exp(-((v-.59)**2)/.052);
      p.x+=side*.008*Math.sin(v*Math.PI)+s*.006*quad;
      p.z+=.009*Math.cos(v*6)*s*s+f*(.006*quad+.0017*Math.sin(80*v+6*s)*Math.exp(-((v-.31)**2)/.01))}),shortsMat);
    upperLeg.castShadow=true;legGroup.add(upperLeg);
    const cuff=new THREE.Mesh(loft([[.07,.064,.07],[.075,.064,.069],[.09,.061,.067],[.095,.06,.066]]),accentMat);
    upperLeg.add(cuff);
    const lowerLeg=new THREE.Mesh(loft([
      [-.344,.056,.059],[-.316,.056,.061],[-.276,.053,.054],[-.243,.046,.048],
      [-.21,.049,.052],[-.177,.044,.046],[-.149,.045,.049],[-.114,.049,.058,.006],
      [-.066,.046,.057,.009],[-.012,.037,.048,.008],[.04,.031,.034],[.122,.023,.027],[.188,.028,.032],[.218,.021,.022]
    ],(p,s,f,v)=>{const calf=Math.exp(-((v-.49)**2)/.019);
        const tendon=Math.exp(-((v-.575)**2)/.012)*Math.exp(-((s+.34*side)**2)/.178);
        p.x+=side*.004*Math.sin(v*6)+s*.003*calf;
        p.z+=f*.004*tendon;
        p.z+=f*.004*Math.sin(5*s)*Math.sin(v*Math.PI)+.006*calf-.004*Math.exp(-((v-.24)**2)/.003)}),calfMat);
    lowerLeg.userData.upper=upperLeg;
    lowerLeg.castShadow=true;legGroup.add(lowerLeg);
    const sock=new THREE.Mesh(loft([
     [-.027,.041,.051,.011],[-.018,.043,.052,.011],[-.006,.042,.051,.011],
     [.02,.036,.044,.008],[.05,.031,.036,.004],[.11,.027,.031],
     [.16,.029,.035],[.191,.031,.033],[.208,.028,.035],[.223,.022,.027]
    ],(p,s,f,v)=>{const ripple=.0013*Math.sin(p.y*275+f*2)*Math.exp(-(((v-.69)/.13)**2));
      p.x+=s*ripple;p.z+=f*ripple;
    },20,2),hosiery);
    lowerLeg.add(sock);
    const foot=new THREE.Group();legGroup.add(foot);
    assembled(foot,shoe(side),leather);

    return { group: legGroup, upperLeg, lowerLeg, foot, hip: hip.clone(), side };
  }

  const legL = createLeg(hipL, -1);
  const legR = createLeg(hipR, 1);
  rider.add(legL.group, legR.group);

  // ─── Animation ───
  const CRANK_RADIUS = 0.17;

  const pivot=handL.clone().lerp(handR,.5);
  const inversePose=new THREE.Quaternion();
  function solveLeg(leg, pedalPos) {
    const hip=leg.hip.clone().sub(pelvisPos).applyQuaternion(pelvis.quaternion).add(pelvis.position);
    // Express the ankle in the moving pelvis frame so the cleat stays on the pedal.
    leg.foot.rotation.x=.08+.15*(BB.y-pedalPos.y)/CRANK_RADIUS-rider.rotation.x;
    const local=pedalPos.clone().sub(rider.position).applyQuaternion(inversePose);
    leg.foot.position.set(0,.039,-.04).applyEuler(leg.foot.rotation).add(local);
    const foot=new THREE.Vector3(0,.052,-.057).applyEuler(leg.foot.rotation).add(leg.foot.position);

    // Distance hip to foot
    const toFoot = new THREE.Vector3().subVectors(foot, hip);
    const dist = toFoot.length();
    const clampedDist = Math.min(dist, UPPER_LEG + LOWER_LEG - 0.01);

    // Angle at hip (law of cosines)
    const cosHip = (UPPER_LEG * UPPER_LEG + clampedDist * clampedDist - LOWER_LEG * LOWER_LEG) /
                   (2 * UPPER_LEG * clampedDist);
    const hipAngle = Math.acos(Math.max(-1, Math.min(1, cosHip)));

    // Direction from hip to foot
    const dir = toFoot.clone().normalize();

    // Each knee tracks slightly outwards, in its own hip-ankle plane.
    const forward=new THREE.Vector3(.053*leg.side,0,1).projectOnPlane(dir).normalize();
    const knee=hip.clone().addScaledVector(dir,UPPER_LEG*Math.cos(hipAngle))
      .addScaledVector(forward,UPPER_LEG*Math.sin(hipAngle));

    // Position upper leg
    const upperDir = new THREE.Vector3().subVectors(knee, hip);
    leg.upperLeg.position.copy(hip).add(knee).multiplyScalar(0.5);
    leg.upperLeg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), upperDir.clone().normalize());

    // Position lower leg
    const lowerDir = new THREE.Vector3().subVectors(foot, knee);
    leg.lowerLeg.position.copy(knee).add(foot).multiplyScalar(0.5);
    leg.lowerLeg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), lowerDir.clone().normalize());

  }

  const delta=new THREE.Vector3(),lift=new THREE.Quaternion(),joint=new THREE.Vector3();
  function update(crankAngle, speed, distance, sprint,variant=0,stand=sprint?1:0,fatigue=0,gear=5,hub,clock=distance*.085,turn=0,salute=0) {
    // Variation comes from anonymous rig presets independent of the roster.
    torso.scale.x=1+.067*Math.sin(variant*5);
    torso.scale.z=1+.058*Math.cos(variant*11);
    pelvis.scale.x=1+.045*Math.sin(variant*5);
    // Pitch from the hips and counter the bicycle's roll through the shoulders.
    // The sleeve and forearm follow a new hand-to-shoulder vector on each side.
    const pitch=tuck(variant,speed,distance,sprint,crankAngle)+.066*fatigue-.048*stand-.13*salute;
    const drive=Math.sin(crankAngle-.26);
    const breath=Math.sin(clock*(3.25+.06*(variant%4))+variant);
    const sway=(.008+stand*.023)*drive;
    pelvis.position.copy(pelvisPos);pelvis.position.x+=sway;
    pelvis.rotation.set(0,.062*drive,-.047*Math.cos(crankAngle));
    torso.scale.z*=1+breath*(.012+.027*fatigue);
    spine.rotation.set(pitch+.013*breath,-drive*(.022+.051*stand),-drive*(.034+.078*stand+.017*fatigue),'YXZ');
    spine.position.copy(pelvisPos).applyQuaternion(spine.quaternion).negate().add(pelvis.position);
    for(const {g,shoulder,hand,length,axis} of arms){
      delta.copy(shoulder).applyQuaternion(spine.quaternion).add(spine.position).sub(hand);
      const stretch=delta.length()/length;
      g.quaternion.setFromUnitVectors(axis,delta.normalize());
      g.scale.setScalar(stretch);
      if(salute>0&&shoulder.x<0){
        // Rotate the bent arm about the actual moving shoulder. Keep its
        // length fixed and sweep the glove outside the helmet first.
        joint.copy(shoulder).applyQuaternion(spine.quaternion).add(spine.position);
        lift.setFromEuler(new THREE.Euler(.87*salute,0,-2.63*salute,'ZXY'));
        g.quaternion.premultiply(lift);
        g.position.copy(shoulder).applyQuaternion(g.quaternion).multiplyScalar(-stretch).add(joint);
        continue;
      }
      g.position.copy(hand).applyQuaternion(g.quaternion).multiplyScalar(-stretch).add(hand);
    }
    const nod=Math.sin(variant*1.6+distance*.21);
    head.position.y=headPos.y+(.009+.015*fatigue)*nod-.019*(sprint?1:0);
    head.position.z=headPos.z+.011*Math.sin(variant*7);
    head.scale.x=1+.045*Math.cos(variant*8);
    head.scale.y=1+.041*Math.sin(variant*9);
    helmet.scale.y=.94+.085*Math.cos(variant*10);
    helmet.scale.z=1+.075*Math.sin(variant*3);
    // Glance to the side occasionally, keeping gaze level under load.
    const glance=Math.max(0,Math.cos(variant*3.1+distance*.036))**12;
    const yaw=THREE.MathUtils.clamp(turn*6,-.36,.36)+.085*Math.sin(variant*7+distance*.09)+(variant%2?1:-1)*glance*(sprint?.05:.49);
    head.rotation.set(.092+fatigue*(.23+.085*nod)+.068*Math.sin(variant+distance*.34)-pitch*.76+(sprint?.05:0),
      yaw,.026*drive-yaw*.16,'YXZ');

    // Rotate crank
    crankGroup.rotation.x = crankAngle;
    cassette.rotation.x=hub??3*crankAngle;
    shift(gear,crankAngle);
    pedalRight.rotation.x = pedalLeft.rotation.x = -crankAngle;

    // Wheel rotation
    const wheelAngle = distance / .35;
    frontWheel.rotation.x = wheelAngle;
    rearWheel.rotation.x = wheelAngle;

    // Pedal positions in world space
    const pedalR = new THREE.Vector3(
      0.094,
      BB.y + Math.cos(crankAngle) * CRANK_RADIUS,
      BB.z + Math.sin(crankAngle) * CRANK_RADIUS
    );
    const pedalL = new THREE.Vector3(
      -0.094,
      BB.y + Math.cos(crankAngle + Math.PI) * CRANK_RADIUS,
      BB.z + Math.sin(crankAngle + Math.PI) * CRANK_RADIUS
    );



    // Pivot through both hood contacts. Rising from the saddle now
    // moves the hips forward and up while both gloves stay on the bars.
    const bob=Math.sin(crankAngle*2)*.006;
    rider.rotation.x=bob+stand*(.151+.014*Math.sin(crankAngle*2-.45));
    rider.position.copy(pivot).applyQuaternion(rider.quaternion).negate().add(pivot);
    inversePose.copy(rider.quaternion).invert();
    solveLeg(legR,pedalR);solveLeg(legL,pedalL);
    
  }

  return { group, update, torso, pelvis, fabric, grips, contacts:[[legL.foot,pedalLeft],[legR.foot,pedalRight]] };
}

