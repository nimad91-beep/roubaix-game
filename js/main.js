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

// Lighting — spring afternoon in northern France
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

// Cobblestone sectors
const cobbleGroup = new THREE.Group();
scene.add(cobbleGroup);

const cobbleColors = {
  1: 0x8a8a7a,
  2: 0x7a7a6a,
  3: 0x6a6a5a,
  4: 0x5a5a4a,
  5: 0x4a4a3a,
};

for (const sector of SECTORS) {
  const startZ = kmToWorldPos(sector.km);
  const endZ = kmToWorldPos(sector.km + sector.len);
  const length = endZ - startZ;
  const centerZ = (startZ + endZ) / 2;

  // Cobblestone surface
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

  // Sector number sign
  const signGeo = new THREE.PlaneGeometry(1, 0.5);
  const signMat = new THREE.MeshStandardMaterial({ color: 0xffffff, side: THREE.DoubleSide });
  const sign = new THREE.Mesh(signGeo, signMat);
  sign.position.set(5, 1.8, startZ);
  sign.lookAt(0, 1.8, startZ - 10);
  cobbleGroup.add(sign);
}

// Simple cyclist built from primitives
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

// Race state
const race = {
  distance: 0,        // real km covered
  speed: 0,           // km/h
  energy: 100,        // %
  worldZ: 0,          // position in 3D world
  maxSpeed: 55,       // km/h on flat asphalt
  cobbleSpeedFactor: 0.6,
};

// Controls
const keys = {};
window.addEventListener('keydown', (e) => { keys[e.code] = true; });
window.addEventListener('keyup', (e) => { keys[e.code] = false; });

// HUD elements
const hudDistance = document.getElementById('distance');
const hudSpeed = document.getElementById('speed');
const hudEnergy = document.getElementById('energy');
const hudSector = document.getElementById('sector');
const hudNextSector = document.getElementById('next-sector');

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

  // Check if on cobblestones
  const currentSector = getSectorAt(race.distance);
  const onCobbles = currentSector !== null;

  // Speed control
  const targetSpeed = keys['ArrowUp'] || keys['KeyW']
    ? race.maxSpeed * (onCobbles ? race.cobbleSpeedFactor : 1)
    : 0;

  race.speed += (targetSpeed - race.speed) * dt * 2;

  // Energy drain based on speed
  if (race.speed > 0) {
    const drainRate = (race.speed / race.maxSpeed) * 2 * dt;
    race.energy = Math.max(0, race.energy - drainRate);
  } else {
    race.energy = Math.min(100, race.energy + dt * 5);
  }

  // Update distance (scale: game seconds to real race km)
  // At 50 km/h, we cover the 259.7km route in ~5 minutes of gameplay
  const timeScale = 259.7 / (5 * 60); // km per game-second to finish in 5 min at full speed
  race.distance += (race.speed / 50) * timeScale * dt;
  race.distance = Math.min(race.distance, RACE.totalDistance);

  // Update world position
  race.worldZ = kmToWorldPos(race.distance);
  cyclist.position.z = race.worldZ;

  // Camera follows cyclist
  camera.position.z = race.worldZ - 8;
  camera.position.y = 3 + (onCobbles ? Math.sin(time * 30) * 0.05 : 0);
  camera.lookAt(0, 1, race.worldZ + 10);

  // Pedaling animation
  const pedaling = Math.sin(time * 8 * (race.speed / 20 + 0.5)) * 0.3;
  cyclist.children.forEach(child => {
    if (child.geometry?.type === 'CylinderGeometry' && child.position.y < 0.7 && child.position.y > 0.4) {
      child.rotation.x = 0.5 + pedaling * (child.position.x < 0 ? 1 : -1);
    }
    if (child.geometry?.type === 'TorusGeometry') {
      child.rotation.x += race.speed * dt * 0.5;
    }
  });

  // Cobblestone vibration
  if (onCobbles) {
    cyclist.position.y = Math.abs(Math.sin(time * 40)) * 0.03;
    cyclist.rotation.z = Math.sin(time * 35) * 0.02;
  } else {
    cyclist.position.y = 0;
    cyclist.rotation.z = 0;
  }

  // Update HUD
  hudDistance.textContent = race.distance.toFixed(1);
  hudSpeed.textContent = race.speed.toFixed(0);
  hudEnergy.textContent = race.energy.toFixed(0);

  if (currentSector) {
    hudSector.textContent = `#${currentSector.num} ${currentSector.name} (${'★'.repeat(currentSector.stars)})`;
    hudSector.style.color = currentSector.stars >= 4 ? '#ff6666' : '#ffcc66';
  } else {
    const next = getNextSector(race.distance);
    hudSector.textContent = next
      ? `Next: #${next.num} ${next.name} in ${(next.km - race.distance).toFixed(1)} km`
      : 'Final stretch!';
    hudSector.style.color = '#88ff88';
  }

  renderer.render(scene, camera);
}

document.getElementById('loading').style.display = 'none';
document.getElementById('hud').style.display = 'block';
animate();
