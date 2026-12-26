import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { SSAOPass } from 'three/addons/postprocessing/SSAOPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js';
import { RACE, SECTORS, WORLD_LENGTH, kmToWorldPos, getSectorAt, getNextSector, elevationAt, gradeAt } from './route.js';
import { TEAMS } from './teams.js';
import { createCyclist } from './cyclist.js';
import { createPelotonRider, animatePelotonRider } from './peloton.js';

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

// ─── Scene & Camera ───
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 3000);
camera.position.set(0, 3, -8);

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

// ─── Speed Lines ───
const SPEED_LINE_COUNT = 120;
const speedLinePositions = new Float32Array(SPEED_LINE_COUNT * 6);
const speedLineGeo = new THREE.BufferGeometry();
speedLineGeo.setAttribute('position', new THREE.BufferAttribute(speedLinePositions, 3));
const speedLineMat = new THREE.LineBasicMaterial({
  color: 0xffffff,
  transparent: true,
  opacity: 0,
  depthWrite: false,
});
const speedLines = new THREE.LineSegments(speedLineGeo, speedLineMat);
speedLines.frustumCulled = false;
scene.add(speedLines);

const speedLineData = [];
for (let i = 0; i < SPEED_LINE_COUNT; i++) {
  const angle = Math.random() * Math.PI * 2;
  const radius = 1.5 + Math.random() * 6;
  speedLineData.push({
    angle,
    radius,
    z: 3 + Math.random() * 25,
    length: 0.5 + Math.random() * 2,
    speed: 0.5 + Math.random() * 0.5,
  });
}


// ─── Sky ───
const sky = new Sky();
sky.scale.setScalar(2000);
scene.add(sky);

const skyUniforms = sky.material.uniforms;
skyUniforms['turbidity'].value = 12;
skyUniforms['rayleigh'].value = 1.5;
skyUniforms['mieCoefficient'].value = 0.008;
skyUniforms['mieDirectionalG'].value = 0.85;

// Late afternoon sun in northern France (spring)
const sunAngle = new THREE.Vector3();
const phi = THREE.MathUtils.degToRad(90 - 25); // elevation: 25°
const theta = THREE.MathUtils.degToRad(180);    // azimuth
sunAngle.setFromSphericalCoords(1, phi, theta);
skyUniforms['sunPosition'].value.copy(sunAngle);

// Environment map from sky for PBR reflections
const pmremGenerator = new THREE.PMREMGenerator(renderer);
const sceneEnv = new THREE.Scene();
const skyEnv = sky.clone();
sceneEnv.add(skyEnv);
const renderTarget = pmremGenerator.fromScene(sceneEnv);
scene.environment = renderTarget.texture;

// ─── Lighting (soft, diffuse — northern France spring) ───
const sunLight = new THREE.DirectionalLight(0xfff4e0, 1.8);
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

const hemiLight = new THREE.HemisphereLight(0xb0c4de, 0x4a7c3a, 0.8);
scene.add(hemiLight);

const ambientLight = new THREE.AmbientLight(0x404060, 0.3);
scene.add(ambientLight);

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
  // Lighter gray base — real pavé is gray, not dark
  const baseColors = { 1: '#9a9a8a', 2: '#8a8a7a', 3: '#7a7a6a', 4: '#6a6a5a', 5: '#5a5a4a' };
  ctx.fillStyle = baseColors[stars] || '#7a7a6a';
  ctx.fillRect(0, 0, 256, 256);
  // Irregular cobblestone pattern — varied sizes and shades
  const rowHeight = 28;
  for (let y = 0; y < 256; y += rowHeight) {
    let x = (y / rowHeight) % 2 === 0 ? 0 : -14;
    while (x < 256) {
      const w = 20 + Math.random() * 16;
      const h = rowHeight - 2 - Math.random() * 4;
      const shade = 0.75 + Math.random() * 0.35;
      const c = parseInt(baseColors[stars].slice(1), 16);
      const r = Math.floor(((c >> 16) & 255) * shade);
      const g = Math.floor(((c >> 8) & 255) * shade);
      const b = Math.floor((c & 255) * shade);
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(x + 1, y + 1, w - 2, h);
      ctx.strokeStyle = 'rgba(60,60,50,0.5)';
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 1, y + 1, w - 2, h);
      x += w;
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

// ─── Terrain ───
// Rolling northern French landscape with the road corridor flattened

function terrainNoise(x, z) {
  return (
    Math.sin(x * 0.005) * Math.cos(z * 0.004) * 15 +
    Math.sin(x * 0.015 + 1.5) * Math.cos(z * 0.012 + 0.5) * 8 +
    Math.sin(x * 0.04 + 3) * Math.cos(z * 0.035 + 2) * 3 +
    Math.sin(x * 0.1 + 5) * Math.cos(z * 0.08 + 4) * 1
  );
}

function terrainHeight(x, z) {
  // Match road elevation near the corridor
  const km = Math.max(0, Math.min(1, z / WORLD_LENGTH)) * RACE.totalDistance;
  const roadElev = elevationAt(km);
  const distFromRoad = Math.abs(x);

  // Full road elevation within 6 units (covers road + shoulder),
  // blend to noise from 6 to 25 units
  let blend;
  if (distFromRoad <= 6) {
    blend = 1;
  } else if (distFromRoad >= 25) {
    blend = 0;
  } else {
    const t = (distFromRoad - 6) / 19;
    blend = 1 - t * t * (3 - 2 * t); // smoothstep 1→0
  }

  const noise = terrainNoise(x, z);
  return roadElev * blend + noise * (1 - blend);
}

const TERRAIN_WIDTH = 600;
const TERRAIN_LENGTH = WORLD_LENGTH + 400;
const TERRAIN_SEG_X = 120;
const TERRAIN_SEG_Z = 200;

const terrainGeo = new THREE.PlaneGeometry(TERRAIN_WIDTH, TERRAIN_LENGTH, TERRAIN_SEG_X, TERRAIN_SEG_Z);
const terrainPos = terrainGeo.attributes.position;
const terrainColors = [];

const fieldColors = [
  new THREE.Color(0x6a9a4a), // green field
  new THREE.Color(0xa89a5a), // wheat/straw
  new THREE.Color(0x4a7a2a), // dark lush
  new THREE.Color(0x8a6a3a), // plowed brown
  new THREE.Color(0x7a9a5a), // light green
  new THREE.Color(0x9a8a4a), // dry grass
];

for (let i = 0; i < terrainPos.count; i++) {
  const x = terrainPos.getX(i);
  const z = terrainPos.getY(i) + TERRAIN_LENGTH / 2 - 100;
  const h = terrainHeight(x, z);
  terrainPos.setZ(i, h);

  // Large field patches — grid-based with some randomness
  const fieldGridX = Math.floor((x + 300) / 60);
  const fieldGridZ = Math.floor((z + 100) / 80);
  const hash = Math.abs(Math.sin(fieldGridX * 12.9898 + fieldGridZ * 78.233) * 43758.5453) % 1;
  const fieldIndex = Math.floor(hash * fieldColors.length);
  const baseColor = fieldColors[fieldIndex];
  const shade = 0.9 + Math.random() * 0.2;
  terrainColors.push(baseColor.r * shade, baseColor.g * shade, baseColor.b * shade);
}

terrainGeo.setAttribute('color', new THREE.Float32BufferAttribute(terrainColors, 3));
terrainGeo.computeVertexNormals();

const terrainMat = new THREE.MeshStandardMaterial({
  vertexColors: true,
  roughness: 1,
  metalness: 0,
});
const terrain = new THREE.Mesh(terrainGeo, terrainMat);
terrain.rotation.x = -Math.PI / 2;
terrain.position.z = TERRAIN_LENGTH / 2 - 100;
terrain.receiveShadow = true;
scene.add(terrain);

// ─── Elevated Road ───
function buildRoadGeometry(width, length, segments) {
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const z = t * length;
    const km = t * RACE.totalDistance;
    const y = elevationAt(km);
    positions.push(-width / 2, y, z);
    positions.push(width / 2, y, z);
    uvs.push(0, t * 80);
    uvs.push(1, t * 80);
  }

  for (let i = 0; i < segments; i++) {
    const a = i * 2;
    const b = i * 2 + 1;
    const c = (i + 1) * 2;
    const d = (i + 1) * 2 + 1;
    indices.push(a, c, b, b, c, d);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

const asphaltTex = makeAsphaltTexture();
const roadGeo = buildRoadGeometry(8, WORLD_LENGTH + 100, 400);
const roadMat = new THREE.MeshStandardMaterial({
  map: asphaltTex,
  color: 0xffffff,
  roughness: 0.85,
  metalness: 0.05,
  side: THREE.DoubleSide,
});
const road = new THREE.Mesh(roadGeo, roadMat);
road.receiveShadow = true;
scene.add(road);

// Center line (elevated)
const linePositions = [];
const lineIndices = [];
const lineSegments = 400;
for (let i = 0; i <= lineSegments; i++) {
  const t = i / lineSegments;
  const z = t * (WORLD_LENGTH + 100);
  const km = t * RACE.totalDistance;
  const y = elevationAt(km) + 0.01;
  linePositions.push(-0.075, y, z);
  linePositions.push(0.075, y, z);
}
for (let i = 0; i < lineSegments; i++) {
  const a = i * 2, b = i * 2 + 1, c = (i + 1) * 2, d = (i + 1) * 2 + 1;
  lineIndices.push(a, c, b, b, c, d);
}
const lineGeo = new THREE.BufferGeometry();
lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(linePositions, 3));
lineGeo.setIndex(lineIndices);
lineGeo.computeVertexNormals();
const lineMat = new THREE.MeshStandardMaterial({ color: 0xffffee, roughness: 0.6, side: THREE.DoubleSide });
const centerLine = new THREE.Mesh(lineGeo, lineMat);
scene.add(centerLine);

// ─── Cobblestone sectors with textures ───
const cobbleGroup = new THREE.Group();
scene.add(cobbleGroup);

for (const sector of SECTORS) {
  const startZ = kmToWorldPos(sector.km);
  const endZ = kmToWorldPos(sector.km + sector.len);
  const length = endZ - startZ;
  const centerZ = (startZ + endZ) / 2;

  // Elevation at sector start/end
  const startElev = elevationAt(sector.km);
  const endElev = elevationAt(sector.km + sector.len);
  const centerElev = (startElev + endElev) / 2;
  const grade = (endElev - startElev) / length;

  const cobbleTex = makeCobbleTexture(sector.stars);
  cobbleTex.repeat.set(4, Math.max(1, length / 2));

  const cobbleGeo = new THREE.PlaneGeometry(8, length);
  const cobbleMat = new THREE.MeshStandardMaterial({
    map: cobbleTex,
    roughness: 0.95,
    metalness: 0.02,
    bumpMap: cobbleTex,
    bumpScale: 0.05 * sector.stars,
    side: THREE.DoubleSide,
  });
  const cobble = new THREE.Mesh(cobbleGeo, cobbleMat);
  cobble.rotation.x = -Math.PI / 2;
  cobble.rotation.z = Math.atan(grade);
  cobble.position.set(0, centerElev + 0.02, centerZ);
  cobble.receiveShadow = true;
  cobbleGroup.add(cobble);

  // Sector marker posts
  const postMat = new THREE.MeshStandardMaterial({ color: 0xcc0000, roughness: 0.6 });
  const postGeo = new THREE.CylinderGeometry(0.05, 0.05, 1.5, 8);

  const postStart = new THREE.Mesh(postGeo, postMat);
  postStart.position.set(5, startElev + 0.75, startZ);
  postStart.castShadow = true;
  cobbleGroup.add(postStart);

  const postEnd = new THREE.Mesh(postGeo, postMat);
  postEnd.position.set(5, endElev + 0.75, endZ);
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

  group.position.set(x, terrainHeight(x, z), z);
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

// ─── Forest Clusters ───
const forestGroup = new THREE.Group();
const forestCenters = [];
for (let i = 0; i < 12; i++) {
  const side = Math.random() > 0.5 ? 1 : -1;
  const x = side * (25 + Math.random() * 80);
  const z = Math.random() * WORLD_LENGTH;
  forestCenters.push({ x, z, radius: 15 + Math.random() * 20 });
}

for (const fc of forestCenters) {
  const treeCount = 30 + Math.floor(Math.random() * 40);
  for (let i = 0; i < treeCount; i++) {
    const angle = Math.random() * Math.PI * 2;
    const dist = Math.random() * fc.radius;
    const tx = fc.x + Math.cos(angle) * dist;
    const tz = fc.z + Math.sin(angle) * dist;
    const scale = 1 + Math.random() * 0.8;
    forestGroup.add(createTree(tx, tz, scale));
  }
}
scene.add(forestGroup);

// ─── Guardrails (segmented to follow elevation) ───
const guardrailGroup = new THREE.Group();
const railMat = new THREE.MeshStandardMaterial({ color: 0x888888, roughness: 0.4, metalness: 0.7 });
const postMat2 = new THREE.MeshStandardMaterial({ color: 0x666666, roughness: 0.6, metalness: 0.5 });

const railSegments = 200;
for (const side of [-1, 1]) {
  const x = side * 5;
  for (let i = 0; i < railSegments; i++) {
    const t1 = i / railSegments;
    const t2 = (i + 1) / railSegments;
    const z1 = t1 * (WORLD_LENGTH + 100);
    const z2 = t2 * (WORLD_LENGTH + 100);
    const y1 = elevationAt(t1 * RACE.totalDistance) + 0.6;
    const y2 = elevationAt(t2 * RACE.totalDistance) + 0.6;
    const segLen = z2 - z1;
    const segGrade = (y2 - y1) / segLen;

    const railGeo = new THREE.BoxGeometry(0.05, 0.25, segLen);
    const rail = new THREE.Mesh(railGeo, railMat);
    rail.position.set(x, (y1 + y2) / 2, (z1 + z2) / 2);
    rail.rotation.x = -Math.atan(segGrade);
    rail.castShadow = true;
    rail.receiveShadow = true;
    guardrailGroup.add(rail);
  }

  // Support posts every ~6 units
  const postGeo = new THREE.BoxGeometry(0.08, 0.6, 0.08);
  for (let z = 0; z < WORLD_LENGTH; z += 6) {
    const t = z / WORLD_LENGTH;
    const y = elevationAt(t * RACE.totalDistance);
    const post = new THREE.Mesh(postGeo, postMat2);
    post.position.set(x, y + 0.3, z);
    post.castShadow = true;
    guardrailGroup.add(post);
  }
}
scene.add(guardrailGroup);

// ─── Hedges & Grass Verges ───
const hedgeGroup = new THREE.Group();
const hedgeMat = new THREE.MeshStandardMaterial({ color: 0x2d5a1e, roughness: 1 });
const grassMat = new THREE.MeshStandardMaterial({ color: 0x4a7c3a, roughness: 1 });

for (const side of [-1, 1]) {
  // Grass verge strip
  const vergeGeo = new THREE.PlaneGeometry(3, WORLD_LENGTH + 100, 1, 200);
  const vergePositions = vergeGeo.attributes.position;
  for (let i = 0; i < vergePositions.count; i++) {
    const z = vergePositions.getY(i) + WORLD_LENGTH / 2;
    const t = z / WORLD_LENGTH;
    const y = elevationAt(Math.min(t, 1) * RACE.totalDistance);
    vergePositions.setZ(i, y + 0.005);
  }
  vergeGeo.computeVertexNormals();
  const verge = new THREE.Mesh(vergeGeo, grassMat);
  verge.rotation.x = -Math.PI / 2;
  verge.position.set(side * 7, 0, WORLD_LENGTH / 2);
  verge.receiveShadow = true;
  hedgeGroup.add(verge);

  // Hedge rows (segmented boxes)
  const hedgeSegments = 100;
  for (let i = 0; i < hedgeSegments; i++) {
    const t1 = i / hedgeSegments;
    const t2 = (i + 1) / hedgeSegments;
    const z1 = t1 * (WORLD_LENGTH + 100);
    const z2 = t2 * (WORLD_LENGTH + 100);
    const y1 = elevationAt(t1 * RACE.totalDistance);
    const y2 = elevationAt(t2 * RACE.totalDistance);
    const segLen = z2 - z1;

    const h = 0.8 + Math.random() * 0.4;
    const hedgeGeo = new THREE.BoxGeometry(1.2, h, segLen * 1.05);
    const hedge = new THREE.Mesh(hedgeGeo, hedgeMat);
    const hedgeX = side * 9;
    const hedgeY = terrainHeight(hedgeX, (z1 + z2) / 2);
    hedge.position.set(hedgeX, hedgeY + h / 2, (z1 + z2) / 2);
    hedge.castShadow = true;
    hedge.receiveShadow = true;
    hedgeGroup.add(hedge);
  }
}
scene.add(hedgeGroup);

// ─── Spectators ───
const spectatorGroup = new THREE.Group();
const shirtColors = [0xcc0000, 0x0055aa, 0xffdd00, 0x006633, 0xff6600, 0xffffff, 0xcc00cc, 0x00cccc];
const skinTones = [0xffccaa, 0xcc9966, 0x8c5a3c, 0xffdbac];

function createSpectator(x, z, scale = 1) {
  const group = new THREE.Group();
  const shirt = shirtColors[Math.floor(Math.random() * shirtColors.length)];
  const skin = skinTones[Math.floor(Math.random() * skinTones.length)];

  const bodyMat = new THREE.MeshStandardMaterial({ color: shirt, roughness: 0.9 });
  const skinMat = new THREE.MeshStandardMaterial({ color: skin, roughness: 0.7 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x333333, roughness: 0.9 });

  // Legs
  const legGeo = new THREE.CylinderGeometry(0.04, 0.035, 0.4, 6);
  const legL = new THREE.Mesh(legGeo, pantsMat);
  legL.position.set(-0.06, 0.2, 0);
  group.add(legL);
  const legR = new THREE.Mesh(legGeo, pantsMat);
  legR.position.set(0.06, 0.2, 0);
  group.add(legR);

  // Body
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.25, 4, 8), bodyMat);
  body.position.y = 0.55;
  body.castShadow = true;
  group.add(body);

  // Arms (some raised in celebration)
  const armGeo = new THREE.CylinderGeometry(0.025, 0.025, 0.3, 6);
  const armL = new THREE.Mesh(armGeo, skinMat);
  const armR = new THREE.Mesh(armGeo, skinMat);
  if (Math.random() > 0.5) {
    armL.position.set(-0.12, 0.75, 0);
    armL.rotation.z = 0.5;
    armR.position.set(0.12, 0.75, 0);
    armR.rotation.z = -0.5;
  } else {
    armL.position.set(-0.12, 0.5, 0);
    armR.position.set(0.12, 0.5, 0);
  }
  group.add(armL, armR);

  // Head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 12), skinMat);
  head.position.y = 0.85;
  head.castShadow = true;
  group.add(head);

  group.position.set(x, terrainHeight(x, z), z);
  group.scale.setScalar(scale);
  return group;
}

// Place spectators behind guardrails, denser near cobblestone sectors
for (let z = 10; z < WORLD_LENGTH; z += 1.5 + Math.random() * 2) {
  const km = (z / WORLD_LENGTH) * RACE.totalDistance;
  const nearSector = SECTORS.some(s => Math.abs(km - s.km) < 5 || (km > s.km && km < s.km + s.len + 3));
  const density = nearSector ? 0.9 : 0.4;

  for (const side of [-1, 1]) {
    if (Math.random() < density) {
      const x = side * (6.5 + Math.random() * 3);
      const count = nearSector ? 2 + Math.floor(Math.random() * 4) : 1 + Math.floor(Math.random() * 2);
      for (let i = 0; i < count; i++) {
        const sx = x + (Math.random() - 0.5) * 2.5;
        const sz = z + (Math.random() - 0.5) * 2;
        const scale = 0.9 + Math.random() * 0.2;
        spectatorGroup.add(createSpectator(sx, sz, scale));
      }
    }
  }
}
scene.add(spectatorGroup);

// ─── Dust Particles ───
const DUST_COUNT = 150;
const dustPositions = new Float32Array(DUST_COUNT * 3);
const dustGeo = new THREE.BufferGeometry();
dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
const dustMat = new THREE.PointsMaterial({
  color: 0xaa9977,
  size: 0.08,
  transparent: true,
  opacity: 0.6,
  sizeAttenuation: true,
  depthWrite: false,
});
const dustPoints = new THREE.Points(dustGeo, dustMat);
dustPoints.frustumCulled = false;
scene.add(dustPoints);

const dustParticles = [];
for (let i = 0; i < DUST_COUNT; i++) {
  dustParticles.push({ active: false, x: 0, y: -100, z: 0, vx: 0, vy: 0, vz: 0, life: 0 });
}
let dustSpawnAccum = 0;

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
  const signElev = elevationAt(sector.km);
  const sign = makeSectorSign(sector);
  sign.position.set(6, signElev + 2, startZ - 2);
  sign.lookAt(0, signElev + 2, startZ - 12);
  scene.add(sign);
}

// ─── Cyclist ───
let cyclist = null;
let cyclistUpdate = null;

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

// ─── Peloton ───
const peloton = [];
let pelotonCrankOffset = 0;

function createPeloton(playerTeam) {
  // Clear existing
  for (const r of peloton) scene.remove(r.group);
  peloton.length = 0;

  // Build a colorful peloton from all teams (excluding player's team for variety)
  const allRiders = [];
  for (const team of TEAMS) {
    for (const rider of team.riders) {
      allRiders.push({ team, rider });
    }
  }
  // Shuffle and pick ~20
  for (let i = allRiders.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [allRiders[i], allRiders[j]] = [allRiders[j], allRiders[i]];
  }
  const selected = allRiders.slice(0, 20);

  // Formation: staggered grid behind and beside the player
  // Lane positions across the road (-3 to 3)
  const lanes = [-2.5, -1.2, 0, 1.2, 2.5];
  // Row offsets (z behind player)
  const rows = [0, -1.8, -3.6, -5.4, -7.2];

  let idx = 0;
  for (let row = 0; row < rows.length && idx < selected.length; row++) {
    const rowCount = row === 0 ? 2 : Math.min(lanes.length, selected.length - idx);
    const rowLanes = row === 0 ? [-1.5, 1.5] : lanes;
    for (let l = 0; l < rowCount && idx < selected.length; l++) {
      const { team, rider } = selected[idx];
      const raceNumber = 1 + idx * 7 + Math.floor(Math.random() * 5);
      const g = createPelotonRider(team.color, team.accent, raceNumber);
      const laneX = rowLanes[l % rowLanes.length] + (Math.random() - 0.5) * 0.3;
      const rowZ = rows[row] + (Math.random() - 0.5) * 0.4;
      g.position.set(laneX, 0, rowZ);
      g.userData.phase = Math.random() * Math.PI * 2;
      g.userData.baseX = laneX;
      g.userData.baseZ = rowZ;
      scene.add(g);
      peloton.push({
        group: g, team, rider, raceNumber,
        laneX, rowZ, phase: g.userData.phase,
        // AI state
        role: Math.random() < 0.15 ? 'attacker' : 'peloton',
        offsetX: 0, offsetZ: 0,
        targetOffsetX: 0, targetOffsetZ: 0,
        aiTimer: Math.random() * 10,
      });
      idx++;
    }
  }
}

function updatePeloton(dt, time, riderElev, riderGrade) {
  const crankAngle = time * 6 + pelotonCrankOffset;

  for (const p of peloton) {
    // ─── AI behaviour ───
    p.aiTimer -= dt;

    if (p.role === 'attacker') {
      if (p.aiTimer <= 0) {
        // Attack! Surge forward
        p.targetOffsetZ = -3 - Math.random() * 5;  // move ahead
        p.targetOffsetX = (Math.random() - 0.5) * 2;
        p.aiTimer = 8 + Math.random() * 10;
        p.role = 'attacking';
      }
    } else if (p.role === 'attacking') {
      // Hold the attack for a while
      if (p.aiTimer <= 0) {
        // Get reeled back in
        p.targetOffsetZ = 0;
        p.targetOffsetX = 0;
        p.aiTimer = 5 + Math.random() * 5;
        p.role = 'peloton';
      }
    } else {
      // Peloton rider — small organic drift
      if (p.aiTimer <= 0) {
        p.targetOffsetX = (Math.random() - 0.5) * 0.8;
        p.targetOffsetZ = (Math.random() - 0.5) * 0.6;
        p.aiTimer = 2 + Math.random() * 4;
      }
    }

    // Smoothly move toward target offset
    p.offsetX += (p.targetOffsetX - p.offsetX) * dt * 0.5;
    p.offsetZ += (p.targetOffsetZ - p.offsetZ) * dt * 0.5;

    // Respond to player sprint: nearby riders match pace
    if (race.sprinting) {
      const distToPlayer = Math.abs(p.rowZ) + Math.abs(p.laneX - race.laneX);
      if (distToPlayer < 4 && p.role === 'peloton') {
        p.targetOffsetZ = -1.5; // move up to respond
      }
    }

    // ─── Position ───
    p.group.position.x = race.laneX + p.laneX + p.offsetX;
    p.group.position.z = race.worldZ + p.rowZ + p.offsetZ;
    p.group.position.y = riderElev;
    p.group.rotation.x = -Math.atan(riderGrade);

    // Lean into lateral movement
    const lateralVel = p.targetOffsetX - p.offsetX;
    p.group.rotation.y = lateralVel * 0.3;

    // Animate
    animatePelotonRider(p.group, crankAngle + p.phase, race.speed);
  }
}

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

// ─── Gamepad (Xbox controller) ───
const gamepadState = {
  connected: false,
  id: '',
  pedal: 0,      // 0-1 analog trigger or stick
  steer: 0,      // -1 to 1
  sprint: false,
  brake: false,
};

window.addEventListener('gamepadconnected', (e) => {
  gamepadState.connected = true;
  gamepadState.id = e.gamepad.id;
  console.log('Gamepad connected:', e.gamepad.id);
});

window.addEventListener('gamepaddisconnected', () => {
  gamepadState.connected = false;
  gamepadState.id = '';
});

function pollGamepad() {
  if (!gamepadState.connected) return;
  const pads = navigator.getGamepads();
  const pad = pads[0];
  if (!pad) return;

  // Left stick X for steering
  const leftX = pad.axes[0] || 0;
  gamepadState.steer = Math.abs(leftX) > 0.15 ? leftX : 0;

  // Right trigger (button 7) or left stick Y for pedaling
  const rt = pad.buttons[7]?.value || 0;
  const leftY = pad.axes[1] || 0;
  gamepadState.pedal = Math.max(rt, leftY < -0.2 ? -leftY : 0);

  // A button (0) or left trigger (6) for sprint
  gamepadState.sprint = pad.buttons[0]?.pressed || pad.buttons[6]?.pressed || false;

  // B button (1) for brake
  gamepadState.brake = pad.buttons[1]?.pressed || false;
}

// ─── HUD ───
const hud = document.getElementById('hud');
const hudDistance = document.getElementById('distance');
const hudSpeed = document.getElementById('speed');
const hudElevation = document.getElementById('elevation');
const hudGrade = document.getElementById('grade');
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

  if (cyclist) scene.remove(cyclist.group);
  const c = createCyclist(selectedTeam.color, selectedTeam.accent);
  cyclist = c.group;
  cyclistUpdate = c.update;
  cyclist.position.set(0, 0, 0);
  scene.add(cyclist);

  // Create peloton
  createPeloton(selectedTeam);

  hudRiderInfo.innerHTML = `<strong>${selectedRider.name}</strong> · ${selectedTeam.name}`;
  menu.classList.add('hidden');
  hud.style.display = 'block';

  race.running = true;
  lastFrame = performance.now();
  animate();
});

let time = 0;
let lastFrame = performance.now();
let crankAngle = 0;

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

  // Elevation at current position
  const riderElev = elevationAt(race.distance);
  const riderGrade = gradeAt(race.distance);
  const gradePct = riderGrade * 100;

  // Poll gamepad
  pollGamepad();

  // Steering — keyboard or gamepad left stick
  const steerSpeed = 4 * dt;
  const steerInput = (keys['KeyA'] || keys['ArrowLeft'] ? -1 : 0) + (keys['KeyD'] || keys['ArrowRight'] ? 1 : 0) + gamepadState.steer;
  race.laneX += steerInput * steerSpeed;
  race.laneX = Math.max(-3.2, Math.min(3.2, race.laneX));
  cyclist.position.x = race.laneX;

  // Sprint — Shift key or gamepad A/ LT
  const wantSprint = ((keys['ShiftLeft'] || keys['ShiftRight']) || gamepadState.sprint) && race.energy > 5 && !race.bonked;
  const pedalingKey = keys['KeyW'] || keys['ArrowUp'];
  race.sprinting = wantSprint && (pedalingKey || gamepadState.pedal > 0.3);

  // Target speed
  const pedaling = pedalingKey || gamepadState.pedal > 0.2;
  let targetSpeed = 0;

  if (pedaling) {
    const pedalBoost = gamepadState.pedal > 0.2 ? gamepadState.pedal : 1;
    targetSpeed = (race.sprinting ? race.sprintSpeed : race.maxSpeed) * pedalBoost;
    if (onCobbles) {
      targetSpeed *= race.cobbleFactor * (1 - cobbleStars * 0.04);
    }
    // Elevation effect: uphill slows, downhill speeds up
    targetSpeed *= (1 - gradePct * 0.8);
    targetSpeed = Math.max(5, targetSpeed);
    if (race.bonked) {
      targetSpeed = Math.min(targetSpeed, ENERGY.bonkSpeedCap);
    }
  }

  const accelRate = race.sprinting ? 8 : 3;
  race.speed += (targetSpeed - race.speed) * dt * accelRate;
  race.speed = Math.max(0, race.speed);

  // Energy model
  if (race.sprinting && race.speed > 30) {
    race.energy -= ENERGY.sprintDrain * dt * (1 + Math.max(0, gradePct) * 0.1);
  } else if (pedaling && race.speed > 10) {
    let drain = ENERGY.cruiseDrain * (race.speed / race.maxSpeed);
    if (onCobbles) drain *= ENERGY.cobbleDrainMult * (1 + cobbleStars * 0.15);
    // Uphill costs more energy, downhill costs less
    drain *= (1 + gradePct * 0.15);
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
  cyclist.position.y = riderElev;
  cyclist.rotation.x = -Math.atan(riderGrade);

  // Sun target follows rider for shadow coverage
  sunLight.target.position.set(0, riderElev, race.worldZ);
  sunLight.position.copy(sunAngle).multiplyScalar(100).add(new THREE.Vector3(0, riderElev, race.worldZ));

  // Camera
  const camShake = onCobbles ? Math.sin(time * 40) * 0.03 * cobbleStars : 0;
  camera.position.x = race.laneX * 0.5;
  camera.position.y = riderElev + 3 + camShake;
  camera.position.z = race.worldZ - 8;
  camera.lookAt(race.laneX * 0.5, riderElev + 1, race.worldZ + 10);
  sky.position.copy(camera.position);

  // FOV kick — widens with speed, extra when sprinting
  const speedRatio = race.speed / race.maxSpeed;
  const targetFov = 55 + speedRatio * 8 + (race.sprinting ? 12 : 0);
  camera.fov += (targetFov - camera.fov) * dt * 4;
  camera.updateProjectionMatrix();

  // Speed lines — streak past when moving fast
  const lineIntensity = Math.max(0, (race.speed - 30) / 40) * (race.sprinting ? 1 : 0.4);
  speedLineMat.opacity = lineIntensity * 0.6;

  if (lineIntensity > 0.01) {
    const camPos = camera.position;
    const camDir = new THREE.Vector3();
    camera.getWorldDirection(camDir);
    const camRight = new THREE.Vector3().crossVectors(camDir, new THREE.Vector3(0, 1, 0)).normalize();
    const camUp = new THREE.Vector3().crossVectors(camRight, camDir).normalize();

    for (let i = 0; i < SPEED_LINE_COUNT; i++) {
      const d = speedLineData[i];
      d.z -= race.speed * dt * d.speed * 0.5;
      if (d.z < 2) {
        d.z = 25 + Math.random() * 10;
        d.angle = Math.random() * Math.PI * 2;
        d.radius = 1.5 + Math.random() * 6;
      }

      const px = camPos.x + camRight.x * Math.cos(d.angle) * d.radius + camUp.x * Math.sin(d.angle) * d.radius + camDir.x * d.z;
      const py = camPos.y + camRight.y * Math.cos(d.angle) * d.radius + camUp.y * Math.sin(d.angle) * d.radius + camDir.y * d.z;
      const pz = camPos.z + camRight.z * Math.cos(d.angle) * d.radius + camUp.z * Math.sin(d.angle) * d.radius + camDir.z * d.z;

      const trailZ = d.z + d.length * (1 + race.speed * 0.05);
      const tx = camPos.x + camRight.x * Math.cos(d.angle) * d.radius + camUp.x * Math.sin(d.angle) * d.radius + camDir.x * trailZ;
      const ty = camPos.y + camRight.y * Math.cos(d.angle) * d.radius + camUp.y * Math.sin(d.angle) * d.radius + camDir.y * trailZ;
      const tz = camPos.z + camRight.z * Math.cos(d.angle) * d.radius + camUp.z * Math.sin(d.angle) * d.radius + camDir.z * trailZ;

      const idx = i * 6;
      speedLinePositions[idx] = px;
      speedLinePositions[idx + 1] = py;
      speedLinePositions[idx + 2] = pz;
      speedLinePositions[idx + 3] = tx;
      speedLinePositions[idx + 4] = ty;
      speedLinePositions[idx + 5] = tz;
    }
    speedLineGeo.attributes.position.needsUpdate = true;
  }

  // Dust particles — kick up from rear wheel on cobblestones
  if (onCobbles && race.speed > 10) {
    dustSpawnAccum += dt * race.speed * 0.5 * cobbleStars;
    while (dustSpawnAccum >= 1) {
      dustSpawnAccum -= 1;
      const p = dustParticles.find(d => !d.active);
      if (p) {
        p.active = true;
        p.x = race.laneX + (Math.random() - 0.5) * 0.2;
        p.y = riderElev + 0.1;
        p.z = race.worldZ - 0.5;
        p.vx = (Math.random() - 0.5) * 0.5;
        p.vy = 0.3 + Math.random() * 0.5;
        p.vz = -race.speed * 0.02 - Math.random() * 0.3;
        p.life = 1.0;
      }
    }
  }

  // Update dust particles
  let dustDirty = false;
  for (let i = 0; i < DUST_COUNT; i++) {
    const p = dustParticles[i];
    if (p.active) {
      p.life -= dt * 0.8;
      if (p.life <= 0) {
        p.active = false;
        p.y = -100;
      } else {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        p.vy -= 0.5 * dt; // gravity
      }
      dustPositions[i * 3] = p.x;
      dustPositions[i * 3 + 1] = p.y;
      dustPositions[i * 3 + 2] = p.z;
      dustDirty = true;
    }
  }
  if (dustDirty) dustGeo.attributes.position.needsUpdate = true;

  // Cyclist animation (pedaling, wheels)
  const cadence = Math.max(0, race.speed) * 0.15 + (pedaling ? 1 : 0);
  crankAngle += cadence * dt * 2;
  if (cyclistUpdate) cyclistUpdate(crankAngle, race.speed);

  // Update peloton
  updatePeloton(dt, time, riderElev, riderGrade);

  if (onCobbles && race.speed > 5) {
    const vibration = cobbleStars * 0.02;
    cyclist.position.y = riderElev + Math.abs(Math.sin(time * 40)) * vibration;
    cyclist.rotation.z = Math.sin(time * 35) * vibration * 0.5;
  } else {
    cyclist.position.y = riderElev;
    cyclist.rotation.z = 0;
  }

  const leanTarget = -steerInput * 0.1;
  cyclist.rotation.y += (leanTarget - cyclist.rotation.y) * dt * 5;

  // HUD
  hudDistance.textContent = race.distance.toFixed(1);
  hudSpeed.textContent = race.speed.toFixed(0);
  const elevM = (riderElev / 0.15) + 30; // convert back to meters
  hudElevation.textContent = elevM.toFixed(0);
  hudGrade.textContent = Math.abs(gradePct) > 0.5 ? `(${gradePct > 0 ? '+' : ''}${gradePct.toFixed(1)}%)` : '';
  hudGrade.style.color = gradePct > 0.5 ? '#ff6666' : gradePct < -0.5 ? '#66ff66' : '#888';
  hudEnergy.textContent = race.energy.toFixed(0);
  hudEnergyBar.style.width = `${race.energy}%`;
  hudEnergyBar.style.background = race.energy > 50 ? '#4ade80' : race.energy > 20 ? '#fbbf24' : '#ef4444';

  const gpStatus = document.getElementById('gamepad-status');
  if (gamepadState.connected) {
    gpStatus.textContent = '🎮 Controller connected';
  } else {
    gpStatus.textContent = '';
  }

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
