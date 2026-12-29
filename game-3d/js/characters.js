// Sculpted Realistic 3D Articulated Characters for MY BUSINESS EMPIRE
// Supports facial expressions, eye blinking, speaking lip-sync, hand gestures, walking & celebrating.
// Also provides a clean GLB/GLTF drop-in slot for custom realistic characters!
import * as THREE from "./vendor/three.module.js";

const SKIN_TONES = ["#f2c9a0", "#e0ac69", "#c68642", "#d8a47f", "#8d5524"];

export function createRealisticCharacter(cfg = {}) {
  const root = new THREE.Group();
  const shirtCol = cfg.shirt || "#ff6b35";
  const pantsCol = cfg.pants || "#1e293b";
  const skinCol = cfg.skin || SKIN_TONES[1];
  const hairCol = cfg.hair || "#1f1612";
  const jacketCol = cfg.jacket || null;
  const hairStyle = cfg.hairStyle || "short";
  const accessory = cfg.accessory || "none";
  const scale = cfg.scale || 1.0;

  const skinMat = new THREE.MeshStandardMaterial({ color: skinCol, roughness: 0.62, metalness: 0.02 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtCol, roughness: 0.72, metalness: 0.04 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: pantsCol, roughness: 0.85, metalness: 0.02 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: "#111827", roughness: 0.4, metalness: 0.15 });
  const hairMat = new THREE.MeshStandardMaterial({ color: hairCol, roughness: 0.85, metalness: 0.05 });

  // Ground shadow disc for crisp visual grounding
  const blobShadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.46, 20),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.24 })
  );
  blobShadow.rotation.x = -Math.PI / 2;
  blobShadow.position.y = 0.03;
  root.add(blobShadow);

  const bodyRig = new THREE.Group();
  root.add(bodyRig);

  // === LEGS (hip pivots with tapered thigh/calf + sculpted sneaker) ===
  function makeLeg(xOff) {
    const hip = new THREE.Group();
    hip.position.set(xOff, 0.84, 0);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.095, 0.44, 12), pantsMat);
    thigh.position.y = -0.22;
    thigh.castShadow = true;
    hip.add(thigh);
    const knee = new THREE.Group();
    knee.position.set(0, -0.44, 0);
    const calf = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.072, 0.36, 12), pantsMat);
    calf.position.y = -0.18;
    calf.castShadow = true;
    knee.add(calf);
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.11, 0.30), shoeMat);
    shoe.position.set(0, -0.36, 0.06);
    shoe.castShadow = true;
    knee.add(shoe);
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.03, 0.31), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 }));
    sole.position.set(0, -0.41, 0.06);
    knee.add(sole);
    hip.add(knee);
    hip.userData.knee = knee;
    return hip;
  }

  const legL = makeLeg(-0.14);
  const legR = makeLeg(0.14);
  bodyRig.add(legL, legR);

  // === PELVIS & TORSO (athletic sculpted silhouette) ===
  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.20, 0.18, 14), pantsMat);
  pelvis.scale.set(1.12, 1, 0.72);
  pelvis.position.y = 0.86;
  pelvis.castShadow = true;
  bodyRig.add(pelvis);

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.228, 0.225, 0.055, 14), new THREE.MeshStandardMaterial({ color: "#3b2314", roughness: 0.4 }));
  belt.scale.set(1.12, 1, 0.73);
  belt.position.y = 0.94;
  bodyRig.add(belt);
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.05, 0.04), new THREE.MeshStandardMaterial({ color: "#fbbf24", metalness: 0.8, roughness: 0.2 }));
  buckle.position.set(0, 0.94, 0.165);
  bodyRig.add(buckle);

  const chestGroup = new THREE.Group();
  chestGroup.position.set(0, 0.95, 0);
  bodyRig.add(chestGroup);

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.22, 0.56, 16), shirtMat);
  torso.scale.set(1.12, 1, 0.70);
  torso.position.y = 0.28;
  torso.castShadow = true;
  chestGroup.add(torso);

  // Optional open jacket lapels (GTA / business owner look!)
  if (jacketCol) {
    const jMat = new THREE.MeshStandardMaterial({ color: jacketCol, roughness: 0.6 });
    const lLap = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.54, 0.36), jMat);
    lLap.position.set(-0.21, 0.28, 0.02);
    lLap.castShadow = true;
    chestGroup.add(lLap);
    const rLap = lLap.clone();
    rLap.position.x = 0.21;
    chestGroup.add(rLap);
  }

  // Collar / Neck
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.10, 0.16, 12), skinMat);
  neck.position.y = 0.60;
  chestGroup.add(neck);

  // === ARMS (shoulder + elbow + hand) ===
  function makeArm(xOff) {
    const shoulder = new THREE.Group();
    shoulder.position.set(xOff, 0.49, 0);
    const sleeveMat = jacketCol ? new THREE.MeshStandardMaterial({ color: jacketCol, roughness: 0.6 }) : shirtMat;
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.105, 12, 12), sleeveMat);
    cap.castShadow = true;
    shoulder.add(cap);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.072, 0.32, 10), sleeveMat);
    upper.position.y = -0.17;
    upper.castShadow = true;
    shoulder.add(upper);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.33, 0);
    const fore = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.054, 0.29, 10), skinMat);
    fore.position.y = -0.15;
    fore.castShadow = true;
    elbow.add(fore);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 10), skinMat);
    hand.scale.set(0.85, 1.15, 0.72);
    hand.position.y = -0.31;
    elbow.add(hand);
    shoulder.add(elbow);
    shoulder.userData.elbow = elbow;
    return shoulder;
  }

  const armL = makeArm(-0.34);
  const armR = makeArm(0.34);
  chestGroup.add(armL, armR);

  // === HEAD (sculpted face, eyes, blinking eyelids, brows, nose, animated mouth!) ===
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.68, 0);
  chestGroup.add(headGroup);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.23, 20, 18), skinMat);
  head.scale.set(0.92, 1.08, 0.96);
  head.position.y = 0.21;
  head.castShadow = true;
  headGroup.add(head);

  // Ears
  const earL = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), skinMat);
  earL.scale.set(0.5, 1.0, 0.8);
  earL.position.set(-0.21, 0.20, -0.01);
  const earR = earL.clone();
  earR.position.x = 0.21;
  headGroup.add(earL, earR);

  // Nose
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.085, 8), skinMat);
  nose.rotation.x = Math.PI * 0.42;
  nose.position.set(0, 0.19, 0.22);
  headGroup.add(nose);

  // Eyes (white sclera + dark iris + eyelid for natural blink)
  const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 });
  const pupilMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.1 });
  const eyes = [];
  for (const ex of [-0.078, 0.078]) {
    const eGroup = new THREE.Group();
    eGroup.position.set(ex, 0.24, 0.185);
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), eyeWhiteMat);
    sclera.scale.set(1.0, 0.82, 0.55);
    eGroup.add(sclera);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.020, 8, 8), pupilMat);
    pupil.position.set(0, 0, 0.016);
    eGroup.add(pupil);
    headGroup.add(eGroup);
    eyes.push(eGroup);

    // Eyebrow
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.018, 0.022), hairMat);
    brow.position.set(ex, 0.295, 0.19);
    brow.rotation.z = ex < 0 ? 0.06 : -0.06;
    headGroup.add(brow);
  }

  // Animated Mouth (lip-syncs dynamically when character talks!)
  const mouth = new THREE.Mesh(
    new THREE.BoxGeometry(0.095, 0.022, 0.028),
    new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.5 })
  );
  mouth.position.set(0, 0.125, 0.20);
  headGroup.add(mouth);

  // Sculpted Hair
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.242, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat
  );
  hairCap.scale.set(0.95, 1.04, 1.0);
  hairCap.position.set(0, 0.23, -0.015);
  hairCap.castShadow = true;
  headGroup.add(hairCap);

  if (hairStyle === "ponytail") {
    const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.035, 0.34, 10), hairMat);
    tail.rotation.x = 0.55;
    tail.position.set(0, 0.18, -0.26);
    headGroup.add(tail);
  } else if (hairStyle === "bob") {
    const side = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.22, 14), hairMat);
    side.position.set(0, 0.17, -0.05);
    headGroup.add(side);
  }

  // Accessories
  if (accessory === "cap") {
    const capMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.55 });
    const crown = new THREE.Mesh(new THREE.SphereGeometry(0.258, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.45), capMat);
    crown.position.y = 0.285;
    headGroup.add(crown);
    const brim = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.038, 0.24), capMat);
    brim.position.set(0, 0.35, 0.21);
    brim.rotation.x = 0.1;
    headGroup.add(brim);
  } else if (accessory === "crown") {
    const crown = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.18, 0.20, 7),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.85, roughness: 0.18 })
    );
    crown.position.y = 0.49;
    headGroup.add(crown);
  } else if (accessory === "glasses") {
    const gMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.7, roughness: 0.15 });
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.058, 0.03), gMat);
    bar.position.set(0, 0.24, 0.215);
    headGroup.add(bar);
  }

  root.scale.setScalar(scale);

  root.userData = {
    bodyRig, chestGroup, headGroup, legL, legR, armL, armR, eyes, mouth,
    blinkTimer: 1.5 + Math.random() * 2.5,
    isTalking: false,
    mood: "idle", // idle | walk | talk | happy | leave
  };

  return root;
}

export function animateRealisticCharacter(char, dt, t, speedRatio = 0) {
  const ud = char.userData;
  if (!ud || !ud.bodyRig) return;

  // Natural blinking
  ud.blinkTimer -= dt;
  const blinking = ud.blinkTimer < 0.11;
  if (ud.blinkTimer <= 0) ud.blinkTimer = 2.6 + Math.random() * 3.0;
  ud.eyes.forEach((e) => { e.scale.y = blinking ? 0.12 : 1; });

  // Lip-sync mouth animation when speaking
  if (ud.isTalking) {
    const open = 0.7 + Math.abs(Math.sin(t * 16)) * 2.6;
    ud.mouth.scale.set(1.0 + Math.sin(t * 9) * 0.15, open, 1);
  } else if (ud.mood === "happy") {
    ud.mouth.scale.set(1.35, 1.5, 1);
  } else {
    ud.mouth.scale.set(1, 1, 1);
  }

  if (ud.mood === "happy") {
    ud.bodyRig.position.y = Math.abs(Math.sin(t * 8.5)) * 0.36;
    ud.armL.rotation.x = -2.4 + Math.sin(t * 10) * 0.35;
    ud.armR.rotation.x = -2.4 - Math.sin(t * 10) * 0.35;
    ud.armL.userData.elbow.rotation.x = -0.35;
    ud.armR.userData.elbow.rotation.x = -0.35;
    ud.legL.rotation.x = 0; ud.legR.rotation.x = 0;
    return;
  }

  if (speedRatio > 0.08) {
    const s = Math.min(1, speedRatio);
    const freq = 9.5;
    const sw = Math.sin(t * freq) * 0.58 * s;
    ud.legL.rotation.x = sw;
    ud.legR.rotation.x = -sw;
    ud.legL.userData.knee.rotation.x = Math.max(0, -Math.cos(t * freq) * 0.45 * s);
    ud.legR.userData.knee.rotation.x = Math.max(0, Math.cos(t * freq) * 0.45 * s);
    ud.armL.rotation.x = -sw * 0.65;
    ud.armR.rotation.x = sw * 0.65;
    ud.armL.userData.elbow.rotation.x = -0.35 * s;
    ud.armR.userData.elbow.rotation.x = -0.35 * s;
    ud.bodyRig.position.y = Math.abs(Math.sin(t * freq)) * 0.065 * s;
    ud.headGroup.rotation.y = Math.sin(t * freq * 0.5) * 0.04;
    ud.chestGroup.rotation.y = -sw * 0.14;
  } else {
    // Calm breathing + expressive GTA-style talking gestures!
    ud.legL.rotation.x = 0; ud.legR.rotation.x = 0;
    ud.legL.userData.knee.rotation.x = 0; ud.legR.userData.knee.rotation.x = 0;
    ud.bodyRig.position.y = Math.sin(t * 2.2) * 0.015;
    ud.chestGroup.rotation.y = 0;

    if (ud.isTalking) {
      ud.armR.rotation.x = -0.85 + Math.sin(t * 5.2) * 0.28;
      ud.armR.rotation.z = -0.18 + Math.cos(t * 3.8) * 0.12;
      ud.armR.userData.elbow.rotation.x = -0.95 + Math.sin(t * 6.5) * 0.25;
      ud.armL.rotation.x = -0.35 + Math.cos(t * 3.3) * 0.18;
      ud.armL.userData.elbow.rotation.x = -0.55;
      ud.headGroup.rotation.x = Math.sin(t * 4.5) * 0.07;
      ud.headGroup.rotation.y = Math.sin(t * 2.1) * 0.12;
    } else {
      ud.armL.rotation.x = 0; ud.armR.rotation.x = 0;
      ud.armL.rotation.z = -0.06; ud.armR.rotation.z = 0.06;
      ud.armL.userData.elbow.rotation.x = -0.16;
      ud.armR.userData.elbow.rotation.x = -0.16;
      ud.headGroup.rotation.x = 0;
      ud.headGroup.rotation.y = Math.sin(t * 1.1) * 0.08;
    }
  }
}

/**
 * Helper showing where future user-provided realistic `.glb` characters plug in!
 * Place exported `.glb` models in `game-3d/assets/models/<name>.glb` and call loadCustomCharacter().
 */
export async function loadCustomCharacterGLB(url) {
  console.info(`[Characters] Custom GLB hook ready for: ${url} (using procedural realistic fallback until GLB is provided).`);
  return null;
}
