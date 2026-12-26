import * as THREE from 'three';

const container = document.getElementById('canvas-container');

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87CEEB);
scene.fog = new THREE.Fog(0x87CEEB, 50, 200);

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.set(0, 3, -8);
camera.lookAt(0, 1, 10);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
container.appendChild(renderer.domElement);

// Lighting — late afternoon sun
const sun = new THREE.DirectionalLight(0xfff5e0, 2.5);
sun.position.set(50, 80, 30);
sun.castShadow = true;
sun.shadow.mapSize.width = 2048;
sun.shadow.mapSize.height = 2048;
sun.shadow.camera.left = -50;
sun.shadow.camera.right = 50;
sun.shadow.camera.top = 50;
sun.shadow.camera.bottom = -50;
scene.add(sun);

scene.add(new THREE.AmbientLight(0x404060, 0.6));

// Ground
const groundGeo = new THREE.PlaneGeometry(400, 400);
const groundMat = new THREE.MeshStandardMaterial({ color: 0x4a7c3a, roughness: 1 });
const ground = new THREE.Mesh(groundGeo, groundMat);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

// Road
const roadGeo = new THREE.PlaneGeometry(8, 400);
const roadMat = new THREE.MeshStandardMaterial({ color: 0x333333, roughness: 0.9 });
const road = new THREE.Mesh(roadGeo, roadMat);
road.rotation.x = -Math.PI / 2;
road.position.y = 0.01;
road.receiveShadow = true;
scene.add(road);

// Road center line
const lineGeo = new THREE.PlaneGeometry(0.15, 400);
const lineMat = new THREE.MeshStandardMaterial({ color: 0xffffff });
const centerLine = new THREE.Mesh(lineGeo, lineMat);
centerLine.rotation.x = -Math.PI / 2;
centerLine.position.y = 0.02;
scene.add(centerLine);

// Simple cyclist built from primitives
function createCyclist() {
    const group = new THREE.Group();

    const kitColor = 0xd4af37; // gold-ish cycling kit
    const skinColor = 0xffdbac;
    const bikeColor = 0x1a1a2e;

    // Bike frame
    const frameMat = new THREE.MeshStandardMaterial({ color: bikeColor, roughness: 0.4, metalness: 0.3 });
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.8 });

    // Wheels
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

    // Frame tubes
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

    // Rider body
    const bodyMat = new THREE.MeshStandardMaterial({ color: kitColor, roughness: 0.7 });
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.4, 4, 8), bodyMat);
    torso.position.set(0, 1.05, -0.1);
    torso.rotation.x = 0.5;
    torso.castShadow = true;
    group.add(torso);

    // Head
    const headMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.6 });
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 16), headMat);
    head.position.set(0, 1.35, 0.15);
    head.castShadow = true;
    group.add(head);

    // Helmet
    const helmetMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 });
    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 16, 0, Math.PI * 2, 0, Math.PI / 2), helmetMat);
    helmet.position.set(0, 1.38, 0.15);
    helmet.castShadow = true;
    group.add(helmet);

    // Arms reaching to handlebars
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

    // Legs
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

// Handle resize
window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

// Animation loop
let time = 0;
function animate() {
    requestAnimationFrame(animate);
    time += 0.016;

    // Pedaling motion
    const pedaling = Math.sin(time * 8) * 0.3;
    cyclist.children.forEach(child => {
        if (child.geometry?.type === 'CylinderGeometry' && child.position.y < 0.7 && child.position.y > 0.4) {
            child.rotation.x = 0.5 + pedaling * (child.position.x < 0 ? 1 : -1);
        }
    });

    // Wheel rotation
    cyclist.children.forEach(child => {
        if (child.geometry?.type === 'TorusGeometry') {
            child.rotation.x += 0.1;
        }
    });

    renderer.render(scene, camera);
}

document.getElementById('loading').style.display = 'none';
document.getElementById('hud').style.display = 'block';
animate();
