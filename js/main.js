import * as THREE from 'three';
import { RACE, SECTORS, WORLD_LENGTH, kmToWorldPos, getSectorAt, getNextSector } from './route.js';

const container = document.getElementById('canvas-container');

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87CEEB);
scene.fog = new THREE.Fog(0x87CEEB, 50, 250);

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 2000);
camera.position.set(0, 3, -8);
camera.lookAt(0, 1, 10);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
container.appendChild(renderer.domElement);

// Lighting
const sun = new THREE.DirectionalLight(0xfff5e0, 2.5);
sun.position.set(50, 80, 30);
sun.castShadow = true;
sun.shadow.mapSize.width = 2048;
sun.shadow.mapSize.height = 2048;
sun.shadow.camera.left = -60;
sun.shadow.camera.right = 60;
sun.shadow.camera.top = 60;
sun.shadow.camera.bottom = -60;
scene.add(sun);

scene.add(new THREE.AmbientLight(0x404060, 0.6));

// Ground
const groundGeo = new THREE.PlaneGeometry(800, WORLD_LENGTH + 200);
const groundMat = new THREE.MeshStandardMaterial({ color: 0x5a8a4a, roughness: 1 });
const ground = new THREE.Mesh(groundGeo, groundMat);
ground.rotation.x = -Math.PI / 2;
ground.position.z = WORLD_LENGTH / 2;
ground.receiveShadow = true;
scene.add(ground);

// Road
const roadGeo = new THREE.PlaneGeometry(8, WORLD_LENGTH + 100);
const roadMat = new THREE.MeshStandardMaterial({ color: 0x3a3a3a, roughness: 0.9 });
const road = new THREE.Mesh(roadGeo, roadMat);
road.rotation.x = -Math.PI / 2;
road.position.set(0, 0.01, WORLD_LENGTH / 2);
road.receiveShadow = true;
scene.add(road);

// Road center line
const lineGeo = new THREE.PlaneGeometry(0.15, WORLD_LENGTH + 100);
const lineMat = new THREE.MeshStandardMaterial({ color: 0xffffff });
const centerLine = new THREE.Mesh(lineGeo, lineMat);
centerLine.rotation.x = -Math.PI / 2;
centerLine.position.set(0, 0.02, WORLD_LENGTH / 2);
scene.add(centerLine);

// Lane markings
const laneMat = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.3 });
for (const x of [-2, 2]) {
  const laneGeo = new THREE.PlaneGeometry(0.1, WORLD_LENGTH + 100);
  const lane = new THREE.Mesh(laneGeo, laneMat);
  lane.rotation.x = -Math.PI / 2;
  lane.position.set(x, 0.02, WORLD_LENGTH / 2);
  scene.add(lane);
}

// Cobblestone sectors
const cobbleGroup = new THREE.Group();
scene.add(cobbleGroup);

const cobbleColors = { 1: 0x8a8a7a, 2: 0x7a7a6a, 3: 0x6a6a5a, 4: 0x5a5a4a, 5: 0x4a4a3a };

for (const sector of SECTORS) {
  const startZ = kmToWorldPos(sector.km);
  const endZ = kmToWorldPos(sector.km + sector.len);
  const length = endZ - startZ;
  const centerZ = (startZ + endZ) / 2;

  const cobbleGeo = new THREE.PlaneGeometry(8, length);
  const cobbleMat = new THREE.MeshStandardMaterial({
    color: cobbleColors[sector.stars],
    roughness: 1,
    metalness: 0.1,
  });
  const cobble = new THREE.Mesh(cobbleGeo, cobbleMat);
  cobble.rotation.x = -Math.PI / 2;
  cobble.position.set(0, 0.03, centerZ);
  cobble.receiveShadow = true;
  cobbleGroup.add(cobble);

  // Sector marker posts
  const postMat = new THREE.MeshStandardMaterial({ color: 0xff0000 });
  const postGeo = new THREE.CylinderGeometry(0.05, 0.05, 1.5, 8);

  const postStart = new THREE.Mesh(postGeo, postMat);
  postStart.position.set(5, 0.75, startZ);
  postStart.castShadow = true;
  cobbleGroup.add(postStart);

  const postEnd = new THREE.Mesh(postGeo, postMat);
  postEnd.position.set(5, 0.75, endZ);
  postEnd.castShadow = true;
  cobbleGroup.add(postEnd);
}

// Cyclist
function createCyclist() {
  const group = new THREE.Group();

  const kitColor = 0xd4af37;
  const skinColor = 0xffdbac;
  const bikeColor = 0x1a1a2e;

  const frameMat = new THREE.MeshStandardMaterial({ color: bikeColor, roughness: 0.4, metalness: 0.3 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.8 });

  const wheelGeo = new THREE.TorusGeometry(0.35, 0.04, 8, 24);
  const frontWheel = new THREE.Mesh(wheelGeo, wheelMat);
  frontWheel.position.set(0, 0.35, 0.55);
  frontWheel.rotation.y = Math.PI / 2;
  frontWheel.castShadow = true;
  group.add(frontWheel);

  const rearWheel = new THREE.Mesh(wheelGeo, wheelMat);
  rearWheel.position.set(0, 0.35, -0.55);
  rearWheel.rotation.y = Math.PI / 2;
  rearWheel.castShadow = true;
  group.add(rearWheel);

  const tubeGeo = new THREE.CylinderGeometry(0.025, 0.025, 1.0, 8);
  const seatTube = new THREE.Mesh(tubeGeo, frameMat);
  seatTube.position.set(0, 0.55, -0.3);
  seatTube.rotation.x = 0.3;
  seatTube.castShadow = true;
  group.add(seatTube);

  const topTube = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.7, 8), frameMat);
  topTube.position.set(0, 0.75, 0);
  topTube.rotation.x = Math.PI / 2;
  topTube.castShadow = true;
  group.add(topTube);

  const bodyMat = new THREE.MeshStandardMaterial({ color: kitColor, roughness: 0.7 });
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.4, 4, 8), bodyMat);
  torso.position.set(0, 1.05, -0.1);
  torso.rotation.x = 0.5;
  torso.castShadow = true;
  group.add(torso);

  const headMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.6 });
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 16), headMat);
  head.position.set(0, 1.35, 0.15);
  head.castShadow = true;
  group.add(head);

  const helmetMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 });
  const helmet = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 16, 16, 0, Math.PI * 2, 0, Math.PI / 2),
    helmetMat
  );
  helmet.position.set(0, 1.38, 0.15);
  helmet.castShadow = true;
  group.add(helmet);

  const armGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.5, 8);
  const armMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.6 });
  const leftArm = new THREE.Mesh(armGeo, armMat);
  leftArm.position.set(-0.15, 1.0, 0.25);
  leftArm.rotation.x = 1.2;
  leftArm.rotation.z = 0.3;
  leftArm.castShadow = true;
  group.add(leftArm);

  const rightArm = new THREE.Mesh(armGeo, armMat);
  rightArm.position.set(0.15, 1.0, 0.25);
  rightArm.rotation.x = 1.2;
  rightArm.rotation.z = -0.3;
  rightArm.castShadow = true;
  group.add(rightArm);

  const legGeo = new THREE.CylinderGeometry(0.06, 0.05, 0.5, 8);
  const legMat = new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.8 });
  const leftLeg = new THREE.Mesh(legGeo, legMat);
  leftLeg.position.set(-0.1, 0.55, -0.2);
  leftLeg.rotation.x = 0.5;
  leftLeg.castShadow = true;
  group.add(leftLeg);

  const rightLeg = new THREE.Mesh(legGeo, legMat);
  rightLeg.position.set(0.1, 0.55, -0.2);
  rightLeg.rotation.x = -0.5;
  rightLeg.castShadow = true;
  group.add(rightLeg);

  return group;
}

const cyclist = createCyclist();
cyclist.position.set(0, 0, 0);
scene.add(cyclist);

// ─── Race state ───
const race = {
  distance: 0,          // real km
  speed: 0,             // km/h
  energy: 100,          // %
  worldZ: 0,
  laneX: 0,             // -3 to 3 (road position)
  maxSpeed: 55,         // km/h cruise on asphalt
  sprintSpeed: 75,      // km/h sprint
  cobbleFactor: 0.55,   // speed multiplier on cobbles
  bonked: false,        // energy hit 0
  sprinting: false,
};

// Energy model constants
const ENERGY = {
  cruiseDrain: 1.2,       // %/sec at cruise speed
  sprintDrain: 12,        // %/sec while sprinting
  cobbleDrainMult: 1.8,   // extra drain on cobblestones
  recoveryRate: 8,        // %/sec when coasting
  bonkRecovery: 3,        // %/sec when bonked (slower recovery)
  bonkSpeedCap: 20,       // km/h max when bonked
};

// ─── Controls ───
const keys = {};
window.addEventListener('keydown', (e) => {
  keys[e.code] = true;
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
});
window.addEventListener('keyup', (e) => { keys[e.code] = false; });

// ─── HUD ───
const hudDistance = document.getElementById('distance');
const hudSpeed = document.getElementById('speed');
const hudEnergy = document.getElementById('energy');
const hudEnergyBar = document.getElementById('energy-bar');
const hudSector = document.getElementById('sector');
const hudStatus = document.getElementById('status');

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

let time = 0;
let lastFrame = performance.now();

function animate() {
  requestAnimationFrame(animate);
  const now = performance.now();
  const dt = Math.min((now - lastFrame) / 1000, 0.1);
  lastFrame = now;
  time += dt;

  const currentSector = getSectorAt(race.distance);
  const onCobbles = currentSector !== null;
  const cobbleStars = currentSector?.stars || 0;

  // ─── Steering ───
  const steerSpeed = 4 * dt;
  if (keys['KeyA'] || keys['ArrowLeft']) race.laneX -= steerSpeed;
  if (keys['KeyD'] || keys['ArrowRight']) race.laneX += steerSpeed;
  race.laneX = Math.max(-3.2, Math.min(3.2, race.laneX));
  cyclist.position.x = race.laneX;

  // ─── Sprint ───
  const wantSprint = (keys['ShiftLeft'] || keys['ShiftRight']) && race.energy > 5 && !race.bonked;
  race.sprinting = wantSprint && (keys['KeyW'] || keys['ArrowUp']);

  // ─── Target speed ───
  const pedaling = keys['KeyW'] || keys['ArrowUp'];
  let targetSpeed = 0;

  if (pedaling) {
    if (race.sprinting) {
      targetSpeed = race.sprintSpeed;
    } else {
      targetSpeed = race.maxSpeed;
    }
    if (onCobbles) {
      targetSpeed *= race.cobbleFactor * (1 - cobbleStars * 0.04);
    }
    if (race.bonked) {
      targetSpeed = Math.min(targetSpeed, ENERGY.bonkSpeedCap);
    }
  }

  // Acceleration
  const accelRate = race.sprinting ? 8 : 3;
  race.speed += (targetSpeed - race.speed) * dt * accelRate;
  race.speed = Math.max(0, race.speed);

  // ─── Energy model ───
  if (race.sprinting && race.speed > 30) {
    race.energy -= ENERGY.sprintDrain * dt;
  } else if (pedaling && race.speed > 10) {
    let drain = ENERGY.cruiseDrain * (race.speed / race.maxSpeed);
    if (onCobbles) drain *= ENERGY.cobbleDrainMult * (1 + cobbleStars * 0.15);
    race.energy -= drain * dt;
  } else {
    // Coasting / recovering
    const recovery = race.bonked ? ENERGY.bonkRecovery : ENERGY.recoveryRate;
    race.energy += recovery * dt;
  }

  race.energy = Math.max(0, Math.min(100, race.energy));

  // Bonk state
  if (race.energy <= 0 && !race.bonked) {
    race.bonked = true;
  } else if (race.bonked && race.energy > 30) {
    race.bonked = false;
  }

  // ─── Distance ───
  const timeScale = 259.7 / (5 * 60); // finish in ~5 min at full speed
  race.distance += (race.speed / 50) * timeScale * dt;
  race.distance = Math.min(race.distance, RACE.totalDistance);

  // ─── World position ───
  race.worldZ = kmToWorldPos(race.distance);
  cyclist.position.z = race.worldZ;

  // ─── Camera ───
  const camShake = onCobbles ? Math.sin(time * 40) * 0.03 * cobbleStars : 0;
  camera.position.x = race.laneX * 0.5;
  camera.position.y = 3 + camShake;
  camera.position.z = race.worldZ - 8;
  camera.lookAt(race.laneX * 0.5, 1, race.worldZ + 10);

  // ─── Animations ───
  const pedalSpeed = race.speed / 15 + 0.5;
  const pedaling2 = Math.sin(time * 8 * pedalSpeed) * 0.3;
  cyclist.children.forEach(child => {
    if (child.geometry?.type === 'CylinderGeometry' && child.position.y < 0.7 && child.position.y > 0.4) {
      child.rotation.x = 0.5 + pedaling2 * (child.position.x < 0 ? 1 : -1);
    }
    if (child.geometry?.type === 'TorusGeometry') {
      child.rotation.x += race.speed * dt * 0.5;
    }
  });

  // Cobblestone vibration
  if (onCobbles && race.speed > 5) {
    const vibration = cobbleStars * 0.02;
    cyclist.position.y = Math.abs(Math.sin(time * 40)) * vibration;
    cyclist.rotation.z = Math.sin(time * 35) * vibration * 0.5;
  } else {
    cyclist.position.y = 0;
    cyclist.rotation.z = 0;
  }

  // Lean into turns
  const leanTarget = (keys['KeyA'] || keys['ArrowLeft'] ? 0.1 : 0) + (keys['KeyD'] || keys['ArrowRight'] ? -0.1 : 0);
  cyclist.rotation.y += (leanTarget - cyclist.rotation.y) * dt * 5;

  // ─── HUD ───
  hudDistance.textContent = race.distance.toFixed(1);
  hudSpeed.textContent = race.speed.toFixed(0);
  hudEnergy.textContent = race.energy.toFixed(0);
  hudEnergyBar.style.width = `${race.energy}%`;
  hudEnergyBar.style.background = race.energy > 50 ? '#4ade80' : race.energy > 20 ? '#fbbf24' : '#ef4444';

  if (race.bonked) {
    hudStatus.textContent = '🔋 BONKED — coast to recover!';
    hudStatus.style.color = '#ef4444';
  } else if (race.sprinting) {
    hudStatus.textContent = '⚡ SPRINTING!';
    hudStatus.style.color = '#fbbf24';
  } else if (onCobbles) {
    hudStatus.textContent = `🪨 Sector #${currentSector.num} — ${'★'.repeat(cobbleStars)}`;
    hudStatus.style.color = cobbleStars >= 4 ? '#ff6666' : '#ffcc66';
  } else {
    const next = getNextSector(race.distance);
    hudStatus.textContent = next
      ? `Next: #${next.num} ${next.name} in ${(next.km - race.distance).toFixed(1)} km`
      : '🏁 Final stretch!';
    hudStatus.style.color = '#88ff88';
  }

  renderer.render(scene, camera);
}

document.getElementById('loading').style.display = 'none';
document.getElementById('hud').style.display = 'block';
animate();
