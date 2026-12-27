import {form} from './tailor.js';
import * as THREE from 'three';

// Detailed cyclist with articulated rider and pedaling animation
// Returns { group, update(crankAngle, speed) }

export function createCyclist(kitColor, accentColor) {
  const group = new THREE.Group();

  const skinColor = 0xd89a73;
  const bikeColor = 0x1a1a2e;
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x0a0a0a, roughness: 0.9 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x474952, roughness: 0.3, metalness: 0.8 });
  const frameMat = new THREE.MeshStandardMaterial({ color: bikeColor, roughness: 0.25, metalness: 0.5 });
  const kitMat = new THREE.MeshStandardMaterial({ color: kitColor, roughness: 0.85 });
  const accentMat = new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.6 });
  const shortsMat = new THREE.MeshStandardMaterial({ color: 0x20212a, roughness: 0.9 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 });
  const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.7 });

  // ─── Wheels ───
  function createWheel(z) {
    const wheel = new THREE.Group();
    wheel.position.set(0, 0.35, z);

    // Tire
    const tire = new THREE.Mesh(new THREE.TorusGeometry(0.333, 0.018, 7, 36), darkMat);
    tire.rotation.y = Math.PI / 2;
    tire.castShadow = true;
    wheel.add(tire);

    // Rim
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.305, 0.02, 6, 32), metalMat);
    rim.rotation.y = Math.PI / 2;
    wheel.add(rim);

    // Hub
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.08, 12), metalMat);
    hub.rotation.z = Math.PI / 2;
    wheel.add(hub);

    // Spokes
    const spokeGeo = new THREE.CylinderGeometry(0.003, 0.003, 0.28, 4);
    for (let i = 0; i < 16; i++) {
      const angle = (i / 16) * Math.PI * 2;
      const spoke = new THREE.Mesh(spokeGeo, metalMat);
      spoke.position.set(0, Math.cos(angle) * 0.15, Math.sin(angle) * 0.15);
      spoke.rotation.x = angle;
      wheel.add(spoke);
    }

    return wheel;
  }

  const frontWheel = createWheel(0.52);
  const rearWheel = createWheel(-0.52);
  group.add(frontWheel, rearWheel);

  // ─── Frame ───
  function tube(from, to, radius, mat) {
    const dir = new THREE.Vector3().subVectors(to, from);
    const len = dir.length();
    const geo = new THREE.CylinderGeometry(radius, radius, len, 8);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(from).add(to).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    mesh.castShadow = true;
    return mesh;
  }

  const BB = new THREE.Vector3(0, 0.28, -0.05);      // Bottom bracket
  const ST = new THREE.Vector3(0, 0.79, -0.238);      // Seat tube top
  const HT = new THREE.Vector3(0, 0.72, 0.38);       // Head tube top
  const HB = new THREE.Vector3(0, 0.55, 0.42);       // Head tube bottom
  const RW = new THREE.Vector3(0, 0.35, -0.52);      // Rear wheel center
  const FW = new THREE.Vector3(0, 0.35, 0.52);       // Front wheel center

  // Main triangle
  group.add(tube(BB, ST, 0.018, frameMat));           // Seat tube
  group.add(tube(ST, HT, 0.016, frameMat));           // Top tube
  group.add(tube(BB, HB, 0.020, frameMat));           // Down tube
  group.add(tube(HT, HB, 0.022, frameMat));           // Head tube

  // Rear triangle
  group.add(tube(BB, RW, 0.012, frameMat));           // Chain stay (right)
  group.add(tube(BB, RW.clone().setX(0.03), 0.012, frameMat)); // Chain stay (left)
  group.add(tube(ST, RW, 0.010, frameMat));           // Seat stay
  group.add(tube(ST.clone().setX(0.03), RW.clone().setX(0.03), 0.010, frameMat));

  // Fork
  group.add(tube(HB, FW, 0.014, frameMat));
  group.add(tube(HB.clone().setX(0.03), FW.clone().setX(0.03), 0.014, frameMat));

  // Seatpost + saddle
  const seatpost = tube(ST, ST.clone().add(new THREE.Vector3(0, 0.08, -0.02)), 0.012, metalMat);
  group.add(seatpost);
  const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.03, 0.22), darkMat);
  saddle.position.copy(ST).add(new THREE.Vector3(0, 0.10, -0.04));
  saddle.castShadow = true;
  group.add(saddle);

  // ─── Drivetrain ───
  const crankGroup = new THREE.Group();
  crankGroup.position.copy(BB);
  group.add(crankGroup);

  // Chainring
  const chainring = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.10, 0.008, 24), metalMat);
  chainring.rotation.z = Math.PI / 2;
  chainring.position.x = 0.04;
  crankGroup.add(chainring);

  // Crank arms + pedals
  const crankArmGeo = new THREE.BoxGeometry(0.015, 0.17, 0.02);
  const pedalGeo = new THREE.BoxGeometry(0.08, 0.015, 0.04);

  const crankRight = new THREE.Mesh(crankArmGeo, metalMat);
  crankRight.position.set(0.056, 0.085, 0);
  crankGroup.add(crankRight);

  const crankLeft = new THREE.Mesh(crankArmGeo, metalMat);
  crankLeft.position.set(-0.056, -0.085, 0);
  crankGroup.add(crankLeft);

  const pedalRight = new THREE.Mesh(pedalGeo, darkMat);
  pedalRight.position.set(0.094, 0.17, 0);
  crankGroup.add(pedalRight);

  const pedalLeft = new THREE.Mesh(pedalGeo, darkMat);
  pedalLeft.position.set(-0.094, -0.17, 0);
  crankGroup.add(pedalLeft);

  // Cassette
  const cassette = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.02, 16), metalMat);
  cassette.rotation.z = Math.PI / 2;
  cassette.position.set(0.04, 0.35, -0.52);
  group.add(cassette);
  for(const sign of [-1,1]){
    group.add(tube(new THREE.Vector3(.048,.35+sign*.048,-.52),new THREE.Vector3(.048,.28+sign*.096,-.05),.004,metalMat));
    group.add(tube(new THREE.Vector3(.051*sign,.35,-.52),new THREE.Vector3(.017*sign,.65,-.208),.009,frameMat));
  }
  const rotor=new THREE.Mesh(new THREE.RingGeometry(.055,.078,24),new THREE.MeshStandardMaterial({color:0xb8b8b8,side:THREE.DoubleSide}));
  rotor.rotation.y=Math.PI/2;rotor.position.x=-.04;
  frontWheel.add(rotor);rearWheel.add(rotor.clone());

  // ─── Cockpit ───
  const stem = tube(HT, HT.clone().add(new THREE.Vector3(0, 0.02, 0.08)), 0.015, metalMat);
  group.add(stem);

  const barCenter = HT.clone().add(new THREE.Vector3(0, 0.02, 0.10));
  // Drop bar: main cross tube
  const barCross = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.38, 8), darkMat);
  barCross.position.copy(barCenter);
  barCross.rotation.z = Math.PI / 2;
  group.add(barCross);

  // Drop curves (simplified)
  for (const side of [-1, 1]) {
    const drop = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.012, 8, 16, Math.PI), darkMat);
    drop.position.copy(barCenter).add(new THREE.Vector3(side * 0.19, -0.02, 0.04));
    drop.rotation.y = Math.PI / 2;
    drop.rotation.x = Math.PI / 2;
    group.add(drop);

    // Brake hood
    const hood = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.04, 4, 8), darkMat);
    hood.position.copy(barCenter).add(new THREE.Vector3(side * 0.19, 0.02, 0.06));
    hood.rotation.x = 0.3;
    group.add(hood);
  }

  // Bottles
  for (const side of [-1, 1]) {
    const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.15, 12), accentMat);
    bottle.position.set(side * 0.04, 0.45, 0.15);
    bottle.rotation.x = -0.3;
    group.add(bottle);
  }

  // ─── Rider ───
  const rider = new THREE.Group();
  group.add(rider);

  // Pelvis (on saddle)
  const pelvisPos = ST.clone().add(new THREE.Vector3(0, 0.158, -0.012));
  const pelvis = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 16), shortsMat);
  pelvis.position.copy(pelvisPos);
  pelvis.scale.set(1.29, .96, 1.07);
  pelvis.castShadow = true;
  rider.add(pelvis);

  // Cut the torso around the lumbar spine, shoulder blades and collar.
  const shoulderPos=new THREE.Vector3(0,1.148,.224);
  const torsoDir=shoulderPos.clone().sub(pelvisPos).normalize();
  const torso=new THREE.Mesh(form([
    [-.285,.035,.04],[-.244,.123,.106],[-.204,.142,.124],[-.169,.138,.119],
    [-.144,.137,.126],[-.133,.135,.117],[-.096,.125,.116],[-.084,.13,.119],
    [-.064,.126,.112],[-.018,.132,.115], [.029,.153,.127,-.007],
    [.09,.168,.135,-.005],[.15,.18,.131],[.2,.192,.107],
    [.239,.169,.089],[.261,.12,.069],[.275,.057,.051],[.281,.005,.006]
  ],32),kitMat);
  torso.position.copy(pelvisPos).lerp(shoulderPos,.5);
  torso.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),torsoDir);
  torso.castShadow=true;rider.add(torso);
  function oval(parent,mat,xyz,scale){
   const o=new THREE.Mesh(new THREE.SphereGeometry(1,12,8),mat);
   o.position.set(...xyz);o.scale.set(...scale);parent.add(o);return o;
  }
  for(const k of [-1,1]){
   oval(pelvis,shortsMat,[.037*k,0,-.01],[.055,.084,.085]);
   oval(rider,kitMat,[k*.171,1.132,.205],[.062,.07,.081]);
  }
  // Neck + Head
  const neckPos = shoulderPos.clone().add(new THREE.Vector3(0, 0.054, 0.04));
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.08, 8), skinMat);
  neck.position.copy(neckPos);
  rider.add(neck);

  const headPos = neckPos.clone().add(new THREE.Vector3(0, 0.086, 0.063));
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.09, 14, 12), skinMat);
  head.position.copy(headPos);
  head.scale.set(0.87, 1.19, 1.17);
  head.castShadow = true;
  rider.add(head);

  // Retention band, neck detail, straps and ventilated aero shell.
  oval(head,darkMat,[0,.004,-.026],[.093,.068,.087]);
  for(const k of [-1,1]){
   oval(head,skinMat,[k*.084,-.014,-.006],[.014,.026,.014]);
   const strap=oval(head,darkMat,[k*.078,-.027,.023],[.007,.065,.008]);strap.rotation.x=-.48;
   oval(head,darkMat,[k*.08,-.003,.055],[.009,.009,.056]);
  }
  const helmet=new THREE.Mesh(form([
   [-.042,.078,.115,-.024],[-.026,.105,.148,-.018],[.012,.11,.15,-.012],
   [.05,.103,.135,-.011],[.073,.089,.111,-.01],[.094,.055,.084],[.104,.004,.006]
  ],24),accentMat);
  helmet.position.copy(headPos).add(new THREE.Vector3(0,.039,-.005));
  helmet.rotation.x=.14;helmet.castShadow=true;rider.add(helmet);
  oval(helmet,darkMat,[0,-.029,-.05],[.101,.016,.119]);
  for(let i=-2;i<=2;i++){
   const t=Math.abs(i);
   const v=oval(helmet,darkMat,[i*.033,.029-.007*t,-.14+.014*t*t],[.011,.052,.022]);
   v.rotation.x=.37;v.rotation.z=-i*.09;
   const intake=oval(helmet,darkMat,[i*.032,.021-.004*t,.131-.007*t*t],[.009,.031,.011]);
   intake.rotation.x=-.38;intake.rotation.y=i*.26;
   oval(helmet,darkMat,[i*.03,.095-.005*t*t,-.017],[.008,.013,.077]);
  }
  // Sunglasses
  const visor=new THREE.MeshStandardMaterial({color:0x175476,metalness:.15,roughness:.16});
  oval(head,skinMat,[0,-.055,.046],[.059,.047,.044]);
  oval(head,skinMat,[0,-.022,.098],[.015,.026,.015]).rotation.x=-.37;
  oval(head,new THREE.MeshStandardMaterial({color:0x824839}),[0,-.053,.091],[.022,.004,.004]);
  for(const k of [-1,1]){
    const lens=oval(head,visor,[k*.043,.002,.078],[.052,.027,.014]);
    lens.rotation.y=k*.45;
    oval(head,darkMat,[k*.043,.023,.078],[.054,.005,.016]).rotation.y=k*.45;
  }

  // ─── Arms ───
  // Shoulder to hand on hood
  const shoulderL = shoulderPos.clone().add(new THREE.Vector3(-0.177, -0.02, 0));
  const shoulderR = shoulderPos.clone().add(new THREE.Vector3(0.177, -0.02, 0));
  const handL = barCenter.clone().add(new THREE.Vector3(-0.19, 0.02, 0.06));
  const handR = barCenter.clone().add(new THREE.Vector3(0.19, 0.02, 0.06));

  function arm(shoulder, hand) {
    const g = new THREE.Group();
    // Upper arm
    const elbowPos = shoulder.clone().lerp(hand, 0.5).add(new THREE.Vector3(shoulder.x*.23, -0.106, -0.117));
    function segment(a,b,profile,material){
      const axis=b.clone().sub(a);
      const mesh=new THREE.Mesh(form(profile.map(([t,w,h])=>[t*axis.length(),w,h])),material);
      mesh.position.copy(a);
      mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),axis.normalize());
      mesh.castShadow=true;g.add(mesh);
    }
    segment(shoulder,elbowPos,[[-.19,.01,.01],[0,.06,.062],[.22,.058,.065],[.52,.053,.058],[.78,.045,.047],[.89,.042,.044],[.91,.032,.033]],kitMat);
    segment(shoulder,elbowPos,[[.77,.046,.048],[.86,.044,.046]],accentMat);
    oval(g,skinMat,elbowPos.toArray(),[.041,.046,.046]);
    segment(elbowPos,hand,[[0,.039,.043],[.2,.042,.047],[.45,.036,.038],[.8,.025,.026],[1,.025,.024]],skinMat);
    segment(elbowPos,hand,[[.81,.027,.028],[.91,.028,.03]],darkMat);
    oval(g,darkMat,hand.toArray(),[.034,.036,.052]);
    for(let i=0;i<3;i++)oval(g,skinMat,[hand.x,hand.y-i*.014,hand.z+.041-i*.005],[.026,.008,.012]);
    return g;
  }

  rider.add(arm(shoulderL, handL));
  rider.add(arm(shoulderR, handR));

  // ─── Legs (articulated for pedaling) ───
  const hipL = pelvisPos.clone().add(new THREE.Vector3(-0.07, -0.05, 0));
  const hipR = pelvisPos.clone().add(new THREE.Vector3(0.07, -0.05, 0));

  const UPPER_LEG = 0.42;
  const LOWER_LEG = 0.42;

  function createLeg(hip, side) {
    const legGroup = new THREE.Group();

    const upperLeg = new THREE.Mesh(form([[-.24,.006,.02],[-.202,.074,.091],[-.123,.082,.09],[-.038,.077,.081],[.072,.061,.063],[.085,.06,.062],[.179,.046,.048],[.218,.041,.047],[.24,.008,.01]]), shortsMat);
    upperLeg.castShadow = true;
    legGroup.add(upperLeg);
    const kneeCap=oval(upperLeg,skinMat,[0,.171,0],[.052,.083,.057]);
    const gripper=new THREE.Mesh(new THREE.CylinderGeometry(.062,.066,.028,12),accentMat);
    gripper.position.y=.088;upperLeg.add(gripper);

    const lowerLeg = new THREE.Mesh(form([[-.232,.008,.012],[-.19,.045,.045],[-.128,.05,.058],[-.082,.049,.054],[.007,.034,.04],[.13,.027,.029],[.205,.027,.027]]), skinMat);
    lowerLeg.castShadow = true;
    legGroup.add(lowerLeg);
    const sock=new THREE.Mesh(new THREE.CylinderGeometry(.032,.042,.177,16),shoeMat);
    sock.position.y=.127;lowerLeg.add(sock);

    const foot = new THREE.Mesh(new THREE.SphereGeometry(.052,10,8), shoeMat);
    foot.scale.set(.84,.72,2.1);foot.castShadow = true;
    legGroup.add(foot);
    const sole=oval(foot,darkMat,[0,-.038,0],[.052,.011,.05]);
    oval(foot,metalMat,[0,.041,.002],[.042,.006,.007]);
    oval(foot,metalMat,[0,.034,.02],[.04,.006,.005]);

    return { group: legGroup, upperLeg, lowerLeg, foot, hip: hip.clone(), side };
  }

  const legL = createLeg(hipL, -1);
  const legR = createLeg(hipR, 1);
  rider.add(legL.group, legR.group);

  // ─── Animation ───
  const CRANK_RADIUS = 0.17;

  function solveLeg(leg, pedalPos) {
    const hip = leg.hip;
    const foot = pedalPos;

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

    // Knee position: rotate dir by hipAngle around the lateral axis
    // For simplicity, knee bends forward (positive Z in local space)
    const kneeDir = dir.clone();
    // Rotate around X axis (lateral) to bend knee forward
    const bendAxis = new THREE.Vector3(1, 0, 0);
    kneeDir.applyAxisAngle(bendAxis, -hipAngle);

    const knee = hip.clone().add(kneeDir.multiplyScalar(UPPER_LEG));

    // Position upper leg
    const upperDir = new THREE.Vector3().subVectors(knee, hip);
    leg.upperLeg.position.copy(hip).add(knee).multiplyScalar(0.5);
    leg.upperLeg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), upperDir.clone().normalize());

    // Position lower leg
    const lowerDir = new THREE.Vector3().subVectors(foot, knee);
    leg.lowerLeg.position.copy(knee).add(foot).multiplyScalar(0.5);
    leg.lowerLeg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), lowerDir.clone().normalize());

    // Position foot
    leg.foot.position.copy(foot).add(new THREE.Vector3(0, .018, -.035));
    leg.foot.rotation.x=.08+.15*(BB.y-foot.y)/CRANK_RADIUS;
  }

  function update(crankAngle, speed, distance, sprint) {
    // Rotate crank
    crankGroup.rotation.x = crankAngle;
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

    solveLeg(legR, pedalR);
    solveLeg(legL, pedalL);

    // Subtle torso bob with pedaling
    const bob = Math.sin(crankAngle * 2) * 0.005;
    rider.position.y = bob+(sprint?.045:0);
    rider.rotation.z=Math.sin(crankAngle)*(sprint?.047:.012);
    
  }

  return { group, update, torso };
}

