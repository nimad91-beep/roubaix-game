import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { SSAOPass } from 'three/addons/postprocessing/SSAOPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js';
import { RACE, SECTORS, WORLD_LENGTH, kmToWorldPos, getSectorAt, getNextSector } from './route.js';
import { TEAMS } from './teams.js';

// ─── Menu UI ───
const menu = document.getElementById('menu');
const teamGrid = document.getElementById('team-grid');
const teamSelect = document.getElementById('team-select');
const riderSelect = document.getElementById('rider-select');
const riderList = document.getElementById('rider-list');
const riderTeamName = document.getElementById('rider-team-name');
const startBtn = document.getElementById('start-btn');
const backBtn = document.getElementById('back-btn');

let selectedTeam = null;
let selectedRider = null;

function colorToHex(color) {
  return '#' + color.toString(16).padStart(6, '0');
}

function statDots(value, max = 10) {
  let html = '<div class="stat-bar">';
  for (let i = 0; i < max; i++) {
    html += `<div class="stat-dot ${i < value ? 'filled' : ''}"></div>`;
  }
  html += '</div>';
  return html;
}

for (const team of TEAMS) {
  const card = document.createElement('div');
  card.className = 'team-card';
  card.innerHTML = `
    <div class="team-color" style="background: ${colorToHex(team.color)}"></div>
    <div class="team-name">${team.name}</div>
  `;
  card.addEventListener('click', () => selectTeam(team, card));
  teamGrid.appendChild(card);
}

function selectTeam(team, card) {
  selectedTeam = team;
  selectedRider = null;
  startBtn.disabled = true;
  document.querySelectorAll('.team-card').forEach(c => c.classList.remove('selected'));
  card.classList.add('selected');
  teamSelect.classList.add('hidden');
  riderSelect.classList.remove('hidden');
  riderTeamName.textContent = `${team.name} — choose your rider`;
  riderList.innerHTML = '';
  for (const rider of team.riders) {
    const card = document.createElement('div');
    card.className = 'rider-card';
    card.innerHTML = `
      <div class="rider-name">${rider.name}</div>
      <div class="rider-country">${rider.country}</div>
      <div class="rider-stats">
        <div class="rider-stat">Punch ${statDots(rider.punch)}</div>
        <div class="rider-stat">Endurance ${statDots(rider.endurance)}</div>
        <div class="rider-stat">Cobbles ${statDots(rider.cobbles)}</div>
      </div>
    `;
    card.addEventListener('click', () => selectRider(rider, card));
    riderList.appendChild(card);
  }
}

function selectRider(rider, card) {
  selectedRider = rider;
  startBtn.disabled = false;
  document.querySelectorAll('.rider-card').forEach(c => c.classList.remove('selected'));
  card.classList.add('selected');
}

backBtn.addEventListener('click', () => {
  riderSelect.classList.add('hidden');
  teamSelect.classList.remove('hidden');
  selectedTeam = null;
  selectedRider = null;
});

// ─── Renderer ───
const container = document.getElementById('canvas-container');
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.5;
container.appendChild(renderer.domElement);

// ─── Post-Processing ───
const composer = new EffectComposer(renderer);
composer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
composer.setSize(window.innerWidth, window.innerHeight);

const renderPass = new RenderPass(scene, camera);
composer.addPass(renderPass);

const ssaoPass = new SSAOPass(scene, camera, window.innerWidth, window.innerHeight);
ssaoPass.kernelRadius = 12;
ssaoPass.minDistance = 0.001;
ssaoPass.maxDistance = 0.1;
composer.addPass(ssaoPass);

const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.35,  // strength
  0.4,   // radius
  0.85   // threshold
);
composer.addPass(bloomPass);

const smaaPass = new SMAAPass(window.innerWidth, window.innerHeight);
composer.addPass(smaaPass);

const outputPass = new OutputPass();
composer.addPass(outputPass);

// ─── Scene & Camera ───
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 3000);
camera.position.set(0, 3, -8);

// ─── Sky ───
const sky = new Sky();
sky.scale.setScalar(450000);
scene.add(sky);

const skyUniforms = sky.material.uniforms;
skyUniforms['turbidity'].value = 8;
skyUniforms['rayleigh'].value = 2;
skyUniforms['mieCoefficient'].value = 0.005;
skyUniforms['mieDirectionalG'].value = 0.8;

// Late afternoon sun in northern France (spring)
const sunAngle = new THREE.Vector3();
const phi = THREE.MathUtils.degToRad(90 - 25); // elevation: 25°
const theta = THREE.MathUtils.degToRad(180);    // azimuth
sunAngle.setFromSphericalCoords(1, phi, theta);
skyUniforms['sunPosition'].value.copy(sunAngle);

// Environment map from sky for PBR reflections
const pmremGenerator = new THREE.PMREMGenerator(renderer);
const sceneEnv = new THREE.Scene();
sceneEnv.add(sky);
const renderTarget = pmremGenerator.fromScene(sceneEnv);
scene.environment = renderTarget.texture;

// ─── Lighting ───
const sunLight = new THREE.DirectionalLight(0xffeedd, 3);
sunLight.position.copy(sunAngle).multiplyScalar(100);
sunLight.castShadow = true;
sunLight.shadow.mapSize.width = 4096;
sunLight.shadow.mapSize.height = 4096;
sunLight.shadow.camera.left = -80;
sunLight.shadow.camera.right = 80;
sunLight.shadow.camera.top = 80;
sunLight.shadow.camera.bottom = -80;
sunLight.shadow.camera.near = 1;
sunLight.shadow.camera.far = 300;
sunLight.shadow.bias = -0.0001;
scene.add(sunLight);
scene.add(sunLight.target);

const hemiLight = new THREE.HemisphereLight(0x87CEEB, 0x4a7c3a, 0.4);
scene.add(hemiLight);

// ─── Procedural Textures ───
function makeAsphaltTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#3a3a3a';
  ctx.fillRect(0, 0, 512, 512);
  // Noise
  const imgData = ctx.getImageData(0, 0, 512, 512);
  for (let i = 0; i < imgData.data.length; i += 4) {
    const noise = (Math.random() - 0.5) * 30;
    imgData.data[i] = Math.max(0, Math.min(255, imgData.data[i] + noise));
    imgData.data[i + 1] = Math.max(0, Math.min(255, imgData.data[i + 1] + noise));
    imgData.data[i + 2] = Math.max(0, Math.min(255, imgData.data[i + 2] + noise));
  }
  ctx.putImageData(imgData, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 200);
  return tex;
}

function makeCobbleTexture(stars) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const baseColors = { 1: '#8a8a7a', 2: '#7a7a6a', 3: '#6a6a5a', 4: '#5a5a4a', 5: '#4a4a3a' };
  ctx.fillStyle = baseColors[stars] || '#6a6a5a';
  ctx.fillRect(0, 0, 256, 256);
  // Draw cobblestone pattern
  const stoneSize = 32;
  for (let y = 0; y < 256; y += stoneSize) {
    for (let x = 0; x < 256; x += stoneSize) {
      const offset = (y / stoneSize) % 2 === 0 ? 0 : stoneSize / 2;
      const sx = (x + offset) % 256;
      const shade = 0.7 + Math.random() * 0.3;
      const c = parseInt(baseColors[stars].slice(1), 16);
      const r = Math.floor(((c >> 16) & 255) * shade);
      const g = Math.floor(((c >> 8) & 255) * shade);
      const b = Math.floor((c & 255) * shade);
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(sx + 1, y + 1, stoneSize - 2, stoneSize - 2);
      ctx.strokeStyle = 'rgba(0,0,0,0.4)';
      ctx.strokeRect(sx + 1, y + 1, stoneSize - 2, stoneSize - 2);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

// ─── Ground ───
const groundGeo = new THREE.PlaneGeometry(800, WORLD_LENGTH + 200);
const groundMat = new THREE.MeshStandardMaterial({ color: 0x5a8a4a, roughness: 1 });
const ground = new THREE.Mesh(groundGeo, groundMat);
ground.rotation.x = -Math.PI / 2;
ground.position.z = WORLD_LENGTH / 2;
ground.receiveShadow = true;
scene.add(ground);

// ─── Road with asphalt texture ───
const asphaltTex = makeAsphaltTexture();
const roadGeo = new THREE.PlaneGeometry(8, WORLD_LENGTH + 100);
const roadMat = new THREE.MeshStandardMaterial({
  map: asphaltTex,
  color: 0xffffff,
  roughness: 0.85,
  metalness: 0.05,
});
const road = new THREE.Mesh(roadGeo, roadMat);
road.rotation.x = -Math.PI / 2;
road.position.set(0, 0.01, WORLD_LENGTH / 2);
road.receiveShadow = true;
scene.add(road);

// Center line
const lineGeo = new THREE.PlaneGeometry(0.15, WORLD_LENGTH + 100);
const lineMat = new THREE.MeshStandardMaterial({ color: 0xffffee, roughness: 0.6 });
const centerLine = new THREE.Mesh(lineGeo, lineMat);
centerLine.rotation.x = -Math.PI / 2;
centerLine.position.set(0, 0.02, WORLD_LENGTH / 2);
scene.add(centerLine);

// Lane markings
const laneMat = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.4 });
for (const x of [-2, 2]) {
  const laneGeo = new THREE.PlaneGeometry(0.1, WORLD_LENGTH + 100);
  const lane = new THREE.Mesh(laneGeo, laneMat);
  lane.rotation.x = -Math.PI / 2;
  lane.position.set(x, 0.02, WORLD_LENGTH / 2);
  scene.add(lane);
}

// ─── Cobblestone sectors with textures ───
const cobbleGroup = new THREE.Group();
scene.add(cobbleGroup);

for (const sector of SECTORS) {
  const startZ = kmToWorldPos(sector.km);
  const endZ = kmToWorldPos(sector.km + sector.len);
  const length = endZ - startZ;
  const centerZ = (startZ + endZ) / 2;

  const cobbleTex = makeCobbleTexture(sector.stars);
  cobbleTex.repeat.set(4, Math.max(1, length / 2));

  const cobbleGeo = new THREE.PlaneGeometry(8, length);
  const cobbleMat = new THREE.MeshStandardMaterial({
    map: cobbleTex,
    roughness: 0.95,
    metalness: 0.02,
    bumpMap: cobbleTex,
    bumpScale: 0.05 * sector.stars,
  });
  const cobble = new THREE.Mesh(cobbleGeo, cobbleMat);
  cobble.rotation.x = -Math.PI / 2;
  cobble.position.set(0, 0.03, centerZ);
  cobble.receiveShadow = true;
  cobbleGroup.add(cobble);

  // Sector marker posts
  const postMat = new THREE.MeshStandardMaterial({ color: 0xcc0000, roughness: 0.6 });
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

// ─── Trees along the route ───
function createTree(x, z, scale = 1) {
  const group = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4a3020, roughness: 1 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x2d5a1e, roughness: 0.9 });

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.15 * scale, 0.2 * scale, 2 * scale, 8), trunkMat);
  trunk.position.y = 1 * scale;
  trunk.castShadow = true;
  group.add(trunk);

  const foliage = new THREE.Mesh(new THREE.SphereGeometry(1.2 * scale, 8, 8), leafMat);
  foliage.position.y = 2.5 * scale;
  foliage.scale.y = 1.3;
  foliage.castShadow = true;
  group.add(foliage);

  group.position.set(x, 0, z);
  return group;
}

// Scatter trees along both sides of the road
const treeGroup = new THREE.Group();
for (let z = 20; z < WORLD_LENGTH; z += 15 + Math.random() * 20) {
  for (const side of [-1, 1]) {
    if (Math.random() > 0.3) {
      const x = side * (8 + Math.random() * 15);
      const scale = 0.8 + Math.random() * 0.6;
      treeGroup.add(createTree(x, z + Math.random() * 10, scale));
    }
  }
}
scene.add(treeGroup);

// ─── Guardrails ───
const guardrailGroup = new THREE.Group();
const railMat = new THREE.MeshStandardMaterial({ color: 0x888888, roughness: 0.4, metalness: 0.7 });
const postMat2 = new THREE.MeshStandardMaterial({ color: 0x666666, roughness: 0.6, metalness: 0.5 });

for (const side of [-1, 1]) {
  const x = side * 5;
  // Continuous rail
  const railGeo = new THREE.BoxGeometry(0.05, 0.25, WORLD_LENGTH + 100);
  const rail = new THREE.Mesh(railGeo, railMat);
  rail.position.set(x, 0.6, WORLD_LENGTH / 2);
  rail.castShadow = true;
  rail.receiveShadow = true;
  guardrailGroup.add(rail);

  // Support posts every 4 units
  const postGeo = new THREE.BoxGeometry(0.08, 0.6, 0.08);
  for (let z = 0; z < WORLD_LENGTH; z += 4) {
    const post = new THREE.Mesh(postGeo, postMat2);
    post.position.set(x, 0.3, z);
    post.castShadow = true;
    guardrailGroup.add(post);
  }
}
scene.add(guardrailGroup);

// ─── Sector signs with canvas text ───
function makeSectorSign(sector) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  // Background
  ctx.fillStyle = sector.stars >= 4 ? '#cc0000' : '#1a4a8a';
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 248, 120);

  // Text
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 32px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`Sector ${sector.num}`, 128, 45);
  ctx.font = '24px sans-serif';
  ctx.fillText('★'.repeat(sector.stars), 128, 80);
  ctx.font = '16px sans-serif';
  ctx.fillText(`${sector.len} km`, 128, 108);

  const tex = new THREE.CanvasTexture(canvas);
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, side: THREE.DoubleSide });
  const geo = new THREE.PlaneGeometry(1.5, 0.75);
  const sign = new THREE.Mesh(geo, mat);

  // Sign post
  const postGeo = new THREE.CylinderGeometry(0.03, 0.03, 2, 8);
  const post = new THREE.Mesh(postGeo, postMat2);
  post.position.y = -1;
  post.castShadow = true;
  sign.add(post);

  return sign;
}

for (const sector of SECTORS) {
  const startZ = kmToWorldPos(sector.km);
  const sign = makeSectorSign(sector);
  sign.position.set(6, 2, startZ - 2);
  sign.lookAt(0, 2, startZ - 12);
  scene.add(sign);
}

// ─── Cyclist ───
let cyclist = null;

function createCyclist(kitColor, accentColor) {
  const group = new THREE.Group();
  const skinColor = 0xffdbac;
  const bikeColor = 0x1a1a2e;

  const frameMat = new THREE.MeshStandardMaterial({ color: bikeColor, roughness: 0.3, metalness: 0.6 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.9 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x0a0a0a, roughness: 0.95 });

  // Wheels with tires
  const wheelGeo = new THREE.TorusGeometry(0.35, 0.035, 12, 32);
  const tireGeo = new THREE.TorusGeometry(0.35, 0.045, 12, 32);

  const frontWheel = new THREE.Mesh(wheelGeo, wheelMat);
  frontWheel.position.set(0, 0.35, 0.55);
  frontWheel.rotation.y = Math.PI / 2;
  frontWheel.castShadow = true;
  group.add(frontWheel);

  const frontTire = new THREE.Mesh(tireGeo, tireMat);
  frontTire.position.copy(frontWheel.position);
  frontTire.rotation.y = Math.PI / 2;
  frontTire.castShadow = true;
  group.add(frontTire);

  const rearWheel = new THREE.Mesh(wheelGeo, wheelMat);
  rearWheel.position.set(0, 0.35, -0.55);
  rearWheel.rotation.y = Math.PI / 2;
  rearWheel.castShadow = true;
  group.add(rearWheel);

  const rearTire = new THREE.Mesh(tireGeo, tireMat);
  rearTire.position.copy(rearWheel.position);
  rearTire.rotation.y = Math.PI / 2;
  rearTire.castShadow = true;
  group.add(rearTire);

  // Frame
  const tubeGeo = new THREE.CylinderGeometry(0.022, 0.022, 1.0, 12);
  const seatTube = new THREE.Mesh(tubeGeo, frameMat);
  seatTube.position.set(0, 0.55, -0.3);
  seatTube.rotation.x = 0.3;
  seatTube.castShadow = true;
  group.add(seatTube);

  const topTube = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.7, 12), frameMat);
  topTube.position.set(0, 0.75, 0);
  topTube.rotation.x = Math.PI / 2;
  topTube.castShadow = true;
  group.add(topTube);

  const downTube = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.6, 12), frameMat);
  downTube.position.set(0, 0.5, 0.2);
  downTube.rotation.x = -0.5;
  downTube.castShadow = true;
  group.add(downTube);

  // Handlebar
  const barMat = new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.4, metalness: 0.5 });
  const handlebar = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.4, 8), barMat);
  handlebar.position.set(0, 0.85, 0.5);
  handlebar.rotation.z = Math.PI / 2;
  handlebar.castShadow = true;
  group.add(handlebar);

  // Rider body
  const bodyMat = new THREE.MeshStandardMaterial({ color: kitColor, roughness: 0.8 });
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.35, 8, 16), bodyMat);
  torso.position.set(0, 1.05, -0.1);
  torso.rotation.x = 0.5;
  torso.castShadow = true;
  group.add(torso);

  // Accent stripe
  const stripeMat = new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.6 });
  const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.165, 0.08, 16), stripeMat);
  stripe.position.set(0, 1.05, -0.1);
  stripe.rotation.x = 0.5;
  group.add(stripe);

  // Head
  const headMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.7 });
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 24, 24), headMat);
  head.position.set(0, 1.32, 0.15);
  head.castShadow = true;
  group.add(head);

  // Helmet
  const helmetMat = new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.2, metalness: 0.1 });
  const helmet = new THREE.Mesh(
    new THREE.SphereGeometry(0.13, 24, 24, 0, Math.PI * 2, 0, Math.PI / 2),
    helmetMat
  );
  helmet.position.set(0, 1.35, 0.15);
  helmet.castShadow = true;
  group.add(helmet);

  // Arms
  const armGeo = new THREE.CylinderGeometry(0.035, 0.035, 0.45, 12);
  const armMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.7 });
  const leftArm = new THREE.Mesh(armGeo, armMat);
  leftArm.position.set(-0.14, 1.0, 0.3);
  leftArm.rotation.x = 1.3;
  leftArm.rotation.z = 0.25;
  leftArm.castShadow = true;
  group.add(leftArm);

  const rightArm = new THREE.Mesh(armGeo, armMat);
  rightArm.position.set(0.14, 1.0, 0.3);
  rightArm.rotation.x = 1.3;
  rightArm.rotation.z = -0.25;
  rightArm.castShadow = true;
  group.add(rightArm);

  // Legs
  const legGeo = new THREE.CylinderGeometry(0.055, 0.045, 0.45, 12);
  const legMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.9 });
  const leftLeg = new THREE.Mesh(legGeo, legMat);
  leftLeg.position.set(-0.09, 0.55, -0.2);
  leftLeg.rotation.x = 0.5;
  leftLeg.castShadow = true;
  group.add(leftLeg);

  const rightLeg = new THREE.Mesh(legGeo, legMat);
  rightLeg.position.set(0.09, 0.55, -0.2);
  rightLeg.rotation.x = -0.5;
  rightLeg.castShadow = true;
  group.add(rightLeg);

  // Shoes
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 });
  const leftShoe = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.05, 0.15), shoeMat);
  leftShoe.position.set(-0.09, 0.35, -0.1);
  leftShoe.castShadow = true;
  group.add(leftShoe);

  const rightShoe = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.05, 0.15), shoeMat);
  rightShoe.position.set(0.09, 0.35, -0.1);
  rightShoe.castShadow = true;
  group.add(rightShoe);

  return group;
}

// ─── Race state ───
const race = {
  distance: 0,
  speed: 0,
  energy: 100,
  worldZ: 0,
  laneX: 0,
  maxSpeed: 55,
  sprintSpeed: 75,
  cobbleFactor: 0.55,
  bonked: false,
  sprinting: false,
  running: false,
  punch: 5,
  endurance: 5,
  cobbles: 5,
};

const ENERGY = {
  cruiseDrain: 1.2,
  sprintDrain: 12,
  cobbleDrainMult: 1.8,
  recoveryRate: 8,
  bonkRecovery: 3,
  bonkSpeedCap: 20,
};

// ─── Controls ───
const keys = {};
window.addEventListener('keydown', (e) => {
  keys[e.code] = true;
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
});
window.addEventListener('keyup', (e) => { keys[e.code] = false; });

// ─── HUD ───
const hud = document.getElementById('hud');
const hudDistance = document.getElementById('distance');
const hudSpeed = document.getElementById('speed');
const hudEnergy = document.getElementById('energy');
const hudEnergyBar = document.getElementById('energy-bar');
const hudSector = document.getElementById('status');
const hudRiderInfo = document.getElementById('rider-info');

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  composer.setSize(window.innerWidth, window.innerHeight);
  ssaoPass.setSize(window.innerWidth, window.innerHeight);
  bloomPass.setSize(window.innerWidth, window.innerHeight);
  smaaPass.setSize(window.innerWidth, window.innerHeight);
});

// ─── Start race ───
startBtn.addEventListener('click', () => {
  if (!selectedTeam || !selectedRider) return;

  race.punch = selectedRider.punch;
  race.endurance = selectedRider.endurance;
  race.cobbles = selectedRider.cobbles;

  race.sprintSpeed = 65 + race.punch * 1.5;
  race.maxSpeed = 50 + race.endurance * 0.5;
  race.cobbleFactor = 0.45 + race.cobbles * 0.02;

  ENERGY.cruiseDrain = 1.5 - race.endurance * 0.03;
  ENERGY.sprintDrain = 14 - race.punch * 0.2;

  if (cyclist) scene.remove(cyclist);
  cyclist = createCyclist(selectedTeam.color, selectedTeam.accent);
  cyclist.position.set(0, 0, 0);
  scene.add(cyclist);

  hudRiderInfo.innerHTML = `<strong>${selectedRider.name}</strong> · ${selectedTeam.name}`;
  menu.classList.add('hidden');
  hud.style.display = 'block';

  race.running = true;
  lastFrame = performance.now();
  animate();
});

let time = 0;
let lastFrame = performance.now();

function animate() {
  if (!race.running) return;
  requestAnimationFrame(animate);
  const now = performance.now();
  const dt = Math.min((now - lastFrame) / 1000, 0.1);
  lastFrame = now;
  time += dt;

  const currentSector = getSectorAt(race.distance);
  const onCobbles = currentSector !== null;
  const cobbleStars = currentSector?.stars || 0;

  // Steering
  const steerSpeed = 4 * dt;
  if (keys['KeyA'] || keys['ArrowLeft']) race.laneX -= steerSpeed;
  if (keys['KeyD'] || keys['ArrowRight']) race.laneX += steerSpeed;
  race.laneX = Math.max(-3.2, Math.min(3.2, race.laneX));
  cyclist.position.x = race.laneX;

  // Sprint
  const wantSprint = (keys['ShiftLeft'] || keys['ShiftRight']) && race.energy > 5 && !race.bonked;
  race.sprinting = wantSprint && (keys['KeyW'] || keys['ArrowUp']);

  // Target speed
  const pedaling = keys['KeyW'] || keys['ArrowUp'];
  let targetSpeed = 0;

  if (pedaling) {
    targetSpeed = race.sprinting ? race.sprintSpeed : race.maxSpeed;
    if (onCobbles) {
      targetSpeed *= race.cobbleFactor * (1 - cobbleStars * 0.04);
    }
    if (race.bonked) {
      targetSpeed = Math.min(targetSpeed, ENERGY.bonkSpeedCap);
    }
  }

  const accelRate = race.sprinting ? 8 : 3;
  race.speed += (targetSpeed - race.speed) * dt * accelRate;
  race.speed = Math.max(0, race.speed);

  // Energy model
  if (race.sprinting && race.speed > 30) {
    race.energy -= ENERGY.sprintDrain * dt;
  } else if (pedaling && race.speed > 10) {
    let drain = ENERGY.cruiseDrain * (race.speed / race.maxSpeed);
    if (onCobbles) drain *= ENERGY.cobbleDrainMult * (1 + cobbleStars * 0.15);
    race.energy -= drain * dt;
  } else {
    const recovery = race.bonked ? ENERGY.bonkRecovery : ENERGY.recoveryRate;
    race.energy += recovery * dt;
  }

  race.energy = Math.max(0, Math.min(100, race.energy));

  if (race.energy <= 0 && !race.bonked) race.bonked = true;
  else if (race.bonked && race.energy > 30) race.bonked = false;

  // Distance
  const timeScale = 259.7 / (5 * 60);
  race.distance += (race.speed / 50) * timeScale * dt;
  race.distance = Math.min(race.distance, RACE.totalDistance);

  // World position
  race.worldZ = kmToWorldPos(race.distance);
  cyclist.position.z = race.worldZ;

  // Sun target follows rider for shadow coverage
  sunLight.target.position.set(0, 0, race.worldZ);
  sunLight.position.copy(sunAngle).multiplyScalar(100).add(new THREE.Vector3(0, 0, race.worldZ));

  // Camera
  const camShake = onCobbles ? Math.sin(time * 40) * 0.03 * cobbleStars : 0;
  camera.position.x = race.laneX * 0.5;
  camera.position.y = 3 + camShake;
  camera.position.z = race.worldZ - 8;
  camera.lookAt(race.laneX * 0.5, 1, race.worldZ + 10);

  // Animations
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

  if (onCobbles && race.speed > 5) {
    const vibration = cobbleStars * 0.02;
    cyclist.position.y = Math.abs(Math.sin(time * 40)) * vibration;
    cyclist.rotation.z = Math.sin(time * 35) * vibration * 0.5;
  } else {
    cyclist.position.y = 0;
    cyclist.rotation.z = 0;
  }

  const leanTarget = (keys['KeyA'] || keys['ArrowLeft'] ? 0.1 : 0) + (keys['KeyD'] || keys['ArrowRight'] ? -0.1 : 0);
  cyclist.rotation.y += (leanTarget - cyclist.rotation.y) * dt * 5;

  // HUD
  hudDistance.textContent = race.distance.toFixed(1);
  hudSpeed.textContent = race.speed.toFixed(0);
  hudEnergy.textContent = race.energy.toFixed(0);
  hudEnergyBar.style.width = `${race.energy}%`;
  hudEnergyBar.style.background = race.energy > 50 ? '#4ade80' : race.energy > 20 ? '#fbbf24' : '#ef4444';

  if (race.bonked) {
    hudSector.textContent = '🔋 BONKED — coast to recover!';
    hudSector.style.color = '#ef4444';
  } else if (race.sprinting) {
    hudSector.textContent = '⚡ SPRINTING!';
    hudSector.style.color = '#fbbf24';
  } else if (onCobbles) {
    hudSector.textContent = `🪨 Sector #${currentSector.num} — ${'★'.repeat(cobbleStars)}`;
    hudSector.style.color = cobbleStars >= 4 ? '#ff6666' : '#ffcc66';
  } else {
    const next = getNextSector(race.distance);
    hudSector.textContent = next
      ? `Next: #${next.num} ${next.name} in ${(next.km - race.distance).toFixed(1)} km`
      : '🏁 Final stretch!';
    hudSector.style.color = '#88ff88';
  }

  composer.render();
}
