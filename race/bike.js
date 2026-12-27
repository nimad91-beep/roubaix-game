import {shell} from './equipment.js';
import {loft,waist,face,back,textile} from './sculpt.js';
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
  const fabric=textile(),kitMat=fabric(kitColor);
  const accentMat = new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.6 });
  const shortsMat = fabric(0x191c29,null,true);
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

  // Bidons sit inside the frame triangle, one on each tube.
  for(const [y,z,pitch] of [[.458,-.05,-.36],[.496,.104,.77]]){
    const mount=new THREE.Group();mount.position.set(0,y,z);mount.rotation.x=pitch;group.add(mount);
    const bottle=new THREE.Mesh(loft([[-.094,.034,.034],[.022,.036,.036],[.036,.031,.031],[.05,.036,.036],[.07,.035,.035],[.079,.026,.026]],undefined,16,1),accentMat);
    mount.add(bottle);
    for(const [h,r,d] of [[.083,.032,.014],[.096,.011,.014],[-.015,.038,.009]]){
      const cap=new THREE.Mesh(new THREE.CylinderGeometry(r,r,d,16),darkMat);cap.position.y=h;mount.add(cap);
    }
  }

  // ─── Rider ───
  const rider = new THREE.Group();
  group.add(rider);

  // Pelvis (on saddle)
  const pelvisPos = ST.clone().add(new THREE.Vector3(0, 0.158, -0.012));
  const pelvis=new THREE.Mesh(waist(),shortsMat);
  pelvis.position.copy(pelvisPos);
  pelvis.castShadow = true;
  rider.add(pelvis);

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
  torso.castShadow=true;rider.add(torso);
  function oval(parent,mat,xyz,scale){
   const o=new THREE.Mesh(new THREE.SphereGeometry(1,12,8),mat);
   o.position.set(...xyz);o.scale.set(...scale);parent.add(o);return o;
  }
  // Neck + Head
  const neckPos = shoulderPos.clone().add(new THREE.Vector3(0, 0.054, 0.04));
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.08, 8), skinMat);
  neck.position.copy(neckPos);
  rider.add(neck);

  const headPos = neckPos.clone().add(new THREE.Vector3(0, 0.086, 0.063));
  const head=new THREE.Mesh(face(),skinMat);
  head.position.copy(headPos);
  head.castShadow = true;
  rider.add(head);

  // Retention band, neck detail, straps and ventilated aero shell.
  oval(head,darkMat,[0,.004,-.026],[.093,.068,.087]);
  for(const k of [-1,1]){
   oval(head,skinMat,[k*.084,-.014,-.006],[.014,.026,.014]);
   const strap=oval(head,darkMat,[k*.078,-.027,.023],[.007,.065,.008]);strap.rotation.x=-.48;
   oval(head,darkMat,[k*.08,-.003,.055],[.009,.009,.056]);
  }
  const casing=new THREE.MeshPhysicalMaterial({color:accentColor,roughness:.31,clearcoat:.65,clearcoatRoughness:.22,vertexColors:true,side:THREE.DoubleSide});
  const helmet=new THREE.Mesh(shell(),casing);
  helmet.position.copy(headPos).add(new THREE.Vector3(0,.039,-.005));
  helmet.rotation.x=.14;helmet.castShadow=true;rider.add(helmet);
  oval(helmet,darkMat,[0,-.013,-.012],[.099,.044,.138]);
  for(const k of [-1,1]){
    const rail=oval(helmet,kitMat,[k*.092,-.008,-.013],[.012,.013,.067]);rail.rotation.x=.1;
    const strap=oval(head,darkMat,[k*.076,-.049,-.015],[.006,.052,.006]);strap.rotation.x=-.89;
  }
  const dial=oval(helmet,metalMat,[0,-.052,-.103],[.018,.018,.009]);
  // Sunglasses
  const visor=new THREE.MeshStandardMaterial({color:0x175476,metalness:.15,roughness:.16});


  oval(head,new THREE.MeshStandardMaterial({color:0x824839}),[0,-.065,.095],[.022,.004,.004]);
  for(const k of [-1,1]){
    const lens=oval(head,visor,[k*.043,.002,.078],[.052,.027,.014]);
    lens.rotation.y=k*.45;
    oval(head,darkMat,[k*.043,.023,.078],[.054,.005,.016]).rotation.y=k*.45;
  }

  // ─── Arms ───
  // Shoulder to hand on hood
  const shoulderL = shoulderPos.clone().add(new THREE.Vector3(-0.164, -0.02, 0));
  const shoulderR = shoulderPos.clone().add(new THREE.Vector3(0.164, -0.02, 0));
  const handL = barCenter.clone().add(new THREE.Vector3(-0.19, 0.02, 0.06));
  const handR = barCenter.clone().add(new THREE.Vector3(0.19, 0.02, 0.06));

  function arm(shoulder, hand) {
    const g = new THREE.Group();
    // Upper arm
    const elbowPos = shoulder.clone().lerp(hand, 0.5).add(new THREE.Vector3(shoulder.x*.135, -0.106, -0.117));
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
    const thickness=[.051,.062,.066,.059,.054,.042];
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
    for(const [lo,hi,material] of [[0,25,kitMat],[25,26,shoeMat],[26,27,kitMat],[27,30,accentMat]]){
      const section=new THREE.BufferGeometry();
      for(const [name,attr] of Object.entries(sleeve.attributes))section.setAttribute(name,attr);
      section.setIndex(faces.slice(lo*28*6,hi*28*6));
      const panel=new THREE.Mesh(section,material);panel.castShadow=true;g.add(panel);
    }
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

    const upperLeg=new THREE.Mesh(loft([
     [-.258,.009,.012],[-.222,.064,.08],[-.157,.081,.099],[-.084,.079,.094],
     [-.012,.075,.088],[.046,.066,.075],[.081,.061,.066],[.093,.059,.065],[.099,.054,.059]
    ],(p,s,f,v)=>{p.x+=side*.008*Math.sin(v*Math.PI);p.z+=.009*Math.cos(v*6)*s*s}),shortsMat);
    upperLeg.castShadow=true;legGroup.add(upperLeg);
    const cuff=new THREE.Mesh(loft([[.07,.064,.07],[.075,.064,.069],[.09,.061,.067],[.095,.06,.066]]),accentMat);
    upperLeg.add(cuff);
    const lowerLeg=new THREE.Mesh(loft([
      [-.344,.056,.059],[-.316,.056,.061],[-.276,.053,.054],[-.243,.046,.048],
      [-.21,.049,.052],[-.177,.044,.046],[-.149,.045,.049],[-.114,.049,.058,.006],
      [-.066,.046,.057,.009],[-.012,.037,.048,.008],[.04,.031,.034],[.122,.023,.027],[.188,.028,.032],[.218,.021,.022]
    ],(p,s,f,v)=>{p.x+=side*.004*Math.sin(v*6);p.z+=f*.004*Math.sin(5*s)*Math.sin(v*Math.PI)}),skinMat);
    lowerLeg.userData.upper=upperLeg;
    lowerLeg.castShadow=true;legGroup.add(lowerLeg);
    const sock=new THREE.Mesh(loft([[.016,.037,.046,.008],[.023,.038,.045,.008],[.039,.034,.04,.007],[.11,.027,.031],[.176,.029,.035],[.208,.028,.035],[.228,.018,.026]]),fabric(0xf5f2e9));
    lowerLeg.add(sock);
    for(const y of [.027,.038]){
     const band=new THREE.Mesh(new THREE.CylinderGeometry(.038,.038,.005,24),darkMat);
     band.scale.z=1.2;band.position.set(0,y,.007);lowerLeg.add(band);
    }
    const foot=new THREE.Group();legGroup.add(foot);
    const shoe=new THREE.Mesh(loft([[-.027,.04,.123],[-.016,.045,.128],[.004,.044,.127],[.018,.041,.107,-.015],[.035,.037,.071,-.046],[.058,.032,.054,-.059],[.066,.028,.041,-.059]],
     (p,s,f)=>{p.x+=.006*side*f}),shoeMat);
    shoe.castShadow=true;foot.add(shoe);
    oval(foot,darkMat,[0,-.027,0],[.043,.009,.127]);
    for(const z of [.02,.049])oval(foot,metalMat,[0,.034-z*.26,z],[.039,.004,.008]);
    oval(foot,darkMat,[side*.036,.024,-.011],[.008,.011,.011]);

    return { group: legGroup, upperLeg, lowerLeg, foot, hip: hip.clone(), side };
  }

  const legL = createLeg(hipL, -1);
  const legR = createLeg(hipR, 1);
  rider.add(legL.group, legR.group);

  // ─── Animation ───
  const CRANK_RADIUS = 0.17;

  function solveLeg(leg, pedalPos) {
    const hip = leg.hip;
    // Express the ankle in the moving pelvis frame so the cleat stays on the pedal.
    leg.foot.rotation.x=.08+.15*(BB.y-pedalPos.y)/CRANK_RADIUS;
    const local=pedalPos.clone().sub(rider.position).applyAxisAngle(new THREE.Vector3(0,0,1),-rider.rotation.z);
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

  }

  function update(crankAngle, speed, distance, sprint,variant=0) {
    // Variation comes from anonymous rig presets independent of the roster.
    torso.scale.x=1+.067*Math.sin(variant*5);
    torso.scale.z=1+.058*Math.cos(variant*11);
    pelvis.scale.x=1+.045*Math.sin(variant*5);
    const yaw=.085*Math.sin(variant*7+distance*.09);
    head.rotation.y=helmet.rotation.y=yaw;
    head.rotation.x=.085+.041*Math.sin(variant+distance*.34)+(sprint?.09:0);
    helmet.rotation.x=.14+head.rotation.x;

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



    // Subtle torso bob with pedaling
    const bob = Math.sin(crankAngle * 2) * 0.005;
    rider.position.y = bob+(sprint?.045:0);
    rider.rotation.z=Math.sin(crankAngle)*(sprint?.047:.012);
    solveLeg(legR,pedalR);solveLeg(legL,pedalL);
    
  }

  return { group, update, torso, pelvis, fabric, contacts:[[legL.foot,pedalLeft],[legR.foot,pedalRight]] };
}

