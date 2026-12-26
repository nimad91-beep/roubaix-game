import * as THREE from 'three';

// Detailed cyclist with articulated rider and pedaling animation
// Returns { group, update(crankAngle, speed) }

export function createCyclist(kitColor, accentColor) {
  const group = new THREE.Group();

  const skinColor = 0xffccaa;
  const bikeColor = 0x1a1a2e;
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x0a0a0a, roughness: 0.9 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x888888, roughness: 0.3, metalness: 0.8 });
  const frameMat = new THREE.MeshStandardMaterial({ color: bikeColor, roughness: 0.25, metalness: 0.5 });
  const kitMat = new THREE.MeshStandardMaterial({ color: kitColor, roughness: 0.85 });
  const accentMat = new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.6 });
  const shortsMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.9 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 });
  const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.7 });

  // ─── Wheels ───
  function createWheel(z) {
    const wheel = new THREE.Group();
    wheel.position.set(0, 0.35, z);

    // Tire
    const tire = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.023, 7, 36), darkMat);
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
  const ST = new THREE.Vector3(0, 0.75, -0.28);      // Seat tube top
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
  crankRight.position.set(0.05, 0.085, 0);
  crankGroup.add(crankRight);

  const crankLeft = new THREE.Mesh(crankArmGeo, metalMat);
  crankLeft.position.set(-0.05, -0.085, 0);
  crankGroup.add(crankLeft);

  const pedalRight = new THREE.Mesh(pedalGeo, darkMat);
  pedalRight.position.set(0.05, 0.17, 0);
  crankGroup.add(pedalRight);

  const pedalLeft = new THREE.Mesh(pedalGeo, darkMat);
  pedalLeft.position.set(-0.05, -0.17, 0);
  crankGroup.add(pedalLeft);

  // Cassette
  const cassette = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.02, 16), metalMat);
  cassette.rotation.z = Math.PI / 2;
  cassette.position.set(0.04, 0.35, -0.52);
  group.add(cassette);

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
  const pelvisPos = ST.clone().add(new THREE.Vector3(0, 0.18, 0.005));
  const pelvis = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 16), shortsMat);
  pelvis.position.copy(pelvisPos);
  pelvis.scale.set(1.47, 1, 1.3);
  pelvis.castShadow = true;
  rider.add(pelvis);

  // Torso (leaning forward)
  const shoulderPos = new THREE.Vector3(0, 1.13, 0.19);
  const torsoDir = new THREE.Vector3().subVectors(shoulderPos, pelvisPos);
  const torsoLen = torsoDir.length();
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.136, torsoLen - 0.19, 8, 16), kitMat);
  torso.position.copy(pelvisPos).add(shoulderPos).multiplyScalar(0.5);
  torso.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), torsoDir.normalize());
  torso.castShadow = true;
  torso.scale.set(1.14,1,.91);
  rider.add(torso);
  // Fabric side panels and lower hem follow the rider's back.
  for(const sign of [-1,1]){
    const panel=new THREE.Mesh(new THREE.CylinderGeometry(.019,.013,.32,8),accentMat);
    panel.position.set(.131*sign,0,-.045);
    torso.add(panel);
  }
  const hem=new THREE.Mesh(new THREE.CylinderGeometry(.136,.129,.072,20),shortsMat);
  hem.position.y=-.192;
  torso.add(hem);

  // Jersey accent stripe
  const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.141, 0.141, 0.06, 16), accentMat);
  stripe.scale.set(1.13,.49,.94);
  stripe.position.copy(torso.position).addScaledVector(torsoDir,.116);
  stripe.quaternion.copy(torso.quaternion);
  rider.add(stripe);

  // Neck + Head
  const neckPos = shoulderPos.clone().add(new THREE.Vector3(0, 0.06, 0.05));
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.08, 8), skinMat);
  neck.position.copy(neckPos);
  rider.add(neck);

  const headPos = neckPos.clone().add(new THREE.Vector3(0, 0.10, 0.03));
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.09, 14, 12), skinMat);
  head.position.copy(headPos);
  head.scale.set(0.9, 1, 1.1);
  head.castShadow = true;
  rider.add(head);

  // Helmet
  const helmet = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
    accentMat
  );
  helmet.position.copy(headPos).add(new THREE.Vector3(0, 0.02, -0.01));
  helmet.scale.set(1, .95, 1.31);
  helmet.castShadow = true;
  rider.add(helmet);

  // Helmet vents
  for (let i = -1; i <= 1; i++) {
    const vent = new THREE.Mesh(new THREE.CapsuleGeometry(.009,.086,4,6), darkMat);
    vent.position.copy(headPos).add(new THREE.Vector3(i * .042, .092-Math.abs(i)*.01,-.099));
    vent.rotation.x=.91;
    rider.add(vent);
  }

  // Sunglasses
  const glasses = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.03, 0.02), darkMat);
  glasses.position.copy(headPos).add(new THREE.Vector3(0, 0.01, 0.08));
  rider.add(glasses);

  // ─── Arms ───
  // Shoulder to hand on hood
  const shoulderL = shoulderPos.clone().add(new THREE.Vector3(-0.13, -0.02, 0));
  const shoulderR = shoulderPos.clone().add(new THREE.Vector3(0.13, -0.02, 0));
  const handL = barCenter.clone().add(new THREE.Vector3(-0.19, 0.02, 0.06));
  const handR = barCenter.clone().add(new THREE.Vector3(0.19, 0.02, 0.06));

  function arm(shoulder, hand) {
    const g = new THREE.Group();
    // Upper arm
    const elbowPos = shoulder.clone().lerp(hand, 0.5).add(new THREE.Vector3(0, -0.05, -0.03));
    g.add(tube(shoulder, elbowPos, 0.047, kitMat));
    g.add(tube(elbowPos, hand, 0.03, skinMat));
    // Hand
    const handMesh = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), darkMat);
    handMesh.position.copy(hand);
    g.add(handMesh);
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

    const upperLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.048, UPPER_LEG, 8), shortsMat);
    upperLeg.castShadow = true;
    legGroup.add(upperLeg);

    const lowerLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.025, LOWER_LEG, 8), skinMat);
    lowerLeg.castShadow = true;
    legGroup.add(lowerLeg);
    const sock=new THREE.Mesh(new THREE.CylinderGeometry(.033,.028,.16,10),shoeMat);
    sock.position.y=-.132;lowerLeg.add(sock);

    const foot = new THREE.Mesh(new THREE.SphereGeometry(.052,10,8), shoeMat);
    foot.scale.set(.84,.72,2.1);foot.castShadow = true;
    legGroup.add(foot);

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
    leg.foot.position.copy(foot).add(new THREE.Vector3(0, -0.02, 0.02));
  }

  function update(crankAngle, speed) {
    // Rotate crank
    crankGroup.rotation.x = crankAngle;

    // Wheel rotation
    const wheelAngle = crankAngle * 2.5;
    frontWheel.rotation.x = wheelAngle;
    rearWheel.rotation.x = wheelAngle;

    // Pedal positions in world space
    const pedalR = new THREE.Vector3(
      0.05,
      BB.y + Math.cos(crankAngle) * CRANK_RADIUS,
      BB.z + Math.sin(crankAngle) * CRANK_RADIUS
    );
    const pedalL = new THREE.Vector3(
      -0.05,
      BB.y + Math.cos(crankAngle + Math.PI) * CRANK_RADIUS,
      BB.z + Math.sin(crankAngle + Math.PI) * CRANK_RADIUS
    );

    solveLeg(legR, pedalR);
    solveLeg(legL, pedalL);

    // Subtle torso bob with pedaling
    const bob = Math.sin(crankAngle * 2) * 0.005;
    rider.position.y = bob;
  }

  return { group, update, torso };
}

