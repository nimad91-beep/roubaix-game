import * as THREE from 'three';

// Simplified cyclist for peloton riders — cheaper to render than the player model
// but still recognizable: wheels, frame, rider body, team colors, pedaling animation,
// and race number on the back

function makeNumberTexture(number) {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 64, 64);
  ctx.fillStyle = '#000000';
  ctx.font = 'bold 36px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(number), 32, 34);
  const tex = new THREE.CanvasTexture(canvas);
  return tex;
}

export function createPelotonRider(kitColor, accentColor, raceNumber = 1) {
  const group = new THREE.Group();

  const skinColor = 0xffccaa;
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x0a0a0a, roughness: 0.9 });
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x1a1a2e, roughness: 0.3, metalness: 0.5 });
  const kitMat = new THREE.MeshStandardMaterial({ color: kitColor, roughness: 0.85 });
  const accentMat = new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.6 });
  const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.7 });

  // Wheels (simplified: tire + rim, no spokes)
  const wheelGeo = new THREE.TorusGeometry(0.34, 0.03, 8, 24);
  const frontWheel = new THREE.Mesh(wheelGeo, darkMat);
  frontWheel.position.set(0, 0.35, 0.52);
  frontWheel.rotation.y = Math.PI / 2;
  frontWheel.castShadow = true;
  group.add(frontWheel);

  const rearWheel = new THREE.Mesh(wheelGeo, darkMat);
  rearWheel.position.set(0, 0.35, -0.52);
  rearWheel.rotation.y = Math.PI / 2;
  rearWheel.castShadow = true;
  group.add(rearWheel);

  // Frame (simplified: 3 tubes)
  function tube(x1, y1, z1, x2, y2, z2, r) {
    const from = new THREE.Vector3(x1, y1, z1);
    const to = new THREE.Vector3(x2, y2, z2);
    const dir = new THREE.Vector3().subVectors(to, from);
    const len = dir.length();
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 6), frameMat);
    mesh.position.copy(from).add(to).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    mesh.castShadow = true;
    return mesh;
  }

  group.add(tube(0, 0.28, -0.05, 0, 0.75, -0.28, 0.018));  // seat tube
  group.add(tube(0, 0.75, -0.28, 0, 0.72, 0.38, 0.016));   // top tube
  group.add(tube(0, 0.28, -0.05, 0, 0.55, 0.42, 0.020));   // down tube

  // Handlebar
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.36, 6), darkMat);
  bar.position.set(0, 0.74, 0.48);
  bar.rotation.z = Math.PI / 2;
  group.add(bar);

  // Saddle
  const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.025, 0.20), darkMat);
  saddle.position.set(0, 0.85, -0.30);
  group.add(saddle);

  // Rider torso (leaning forward)
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.10, 0.30, 4, 8), kitMat);
  torso.position.set(0, 1.0, 0.0);
  torso.rotation.x = 0.5;
  torso.castShadow = true;
  group.add(torso);

  // Race number on the back
  const numTex = makeNumberTexture(raceNumber);
  const numMat = new THREE.MeshStandardMaterial({ map: numTex, roughness: 0.8 });
  const numPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.12), numMat);
  numPlate.position.set(0, 1.05, -0.12);
  numPlate.rotation.x = 0.5 + Math.PI;
  group.add(numPlate);

  // Jersey accent
  const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.05, 8), accentMat);
  stripe.position.set(0, 1.0, 0.0);
  stripe.rotation.x = 0.5;
  group.add(stripe);

  // Head + helmet
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 12), skinMat);
  head.position.set(0, 1.28, 0.18);
  head.castShadow = true;
  group.add(head);

  const helmet = new THREE.Mesh(
    new THREE.SphereGeometry(0.10, 12, 12, 0, Math.PI * 2, 0, Math.PI / 2),
    accentMat
  );
  helmet.position.set(0, 1.30, 0.18);
  helmet.castShadow = true;
  group.add(helmet);

  // Arms (simplified: single segment each)
  const armGeo = new THREE.CylinderGeometry(0.03, 0.03, 0.4, 6);
  const armL = new THREE.Mesh(armGeo, skinMat);
  armL.position.set(-0.13, 0.95, 0.28);
  armL.rotation.x = 1.2;
  armL.rotation.z = 0.2;
  group.add(armL);
  const armR = new THREE.Mesh(armGeo, skinMat);
  armR.position.set(0.13, 0.95, 0.28);
  armR.rotation.x = 1.2;
  armR.rotation.z = -0.2;
  group.add(armR);

  // Legs (simplified: single segment each, animated by rotation)
  const legGeo = new THREE.CylinderGeometry(0.045, 0.035, 0.5, 6);
  const legMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.9 });
  const legL = new THREE.Mesh(legGeo, legMat);
  legL.position.set(-0.08, 0.55, -0.15);
  legL.castShadow = true;
  group.add(legL);
  const legR = new THREE.Mesh(legGeo, legMat);
  legR.position.set(0.08, 0.55, -0.15);
  legR.castShadow = true;
  group.add(legR);

  // Store references for animation
  group.userData = { frontWheel, rearWheel, legL, legR };

  return group;
}

// Animate a peloton rider: wheels spin, legs pedal
export function animatePelotonRider(rider, crankAngle, speed) {
  const { frontWheel, rearWheel, legL, legR } = rider.userData;

  const wheelAngle = crankAngle * 2.5;
  frontWheel.rotation.x = wheelAngle;
  rearWheel.rotation.x = wheelAngle;

  // Legs pedal in opposite phase
  const pedalSwing = Math.sin(crankAngle) * 0.4;
  legL.rotation.x = 0.3 + pedalSwing;
  legR.rotation.x = 0.3 - pedalSwing;
}
