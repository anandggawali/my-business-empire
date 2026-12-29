// Real-Artwork 3D Characters for MY BUSINESS EMPIRE Open World
// - Supports TRUE transparent multi-frame sprite sheets (Young CEO: 8 frames, zero box/card!)
//   with instant cartoon frame swaps: IDLE (3s swap + breathing bob), GREETING (wave),
//   SPEAKING (175ms lip-sync & hand gesture loop!), CELEBRATING (laugh + bounce!), and horizontal flip!
// - Other avatars continue rendering as crisp rounded navy/gold standees until their sprite sheets are added.
import * as THREE from "./vendor/three.module.js";

const DEFAULT_IMG = "./assets/art/char_finance_wizard.jpg";
const texCache = new Map();
const spriteTexCache = new Map();

// Drop-in registry for transparent 8-frame animated sprite sets
const SPRITE_SETS = {
  young_ceo: {
    idle: ["./assets/sprites/ceo/ceo_idle.png", "./assets/sprites/ceo/ceo_confident.png"],
    greeting: ["./assets/sprites/ceo/ceo_wave.png"],
    speaking: [
      "./assets/sprites/ceo/ceo_idle.png",
      "./assets/sprites/ceo/ceo_talk_open.png",
      "./assets/sprites/ceo/ceo_present.png",
      "./assets/sprites/ceo/ceo_talk_o.png",
      "./assets/sprites/ceo/ceo_point_talk.png",
    ],
    celebrating: ["./assets/sprites/ceo/ceo_happy_laugh.png"],
  },
};

function getRawSpriteTex(url) {
  if (spriteTexCache.has(url)) return spriteTexCache.get(url);
  const loader = new THREE.TextureLoader();
  const tex = loader.load(url);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  spriteTexCache.set(url, tex);
  return tex;
}

function preloadSpriteSet(set) {
  const allUrls = [...new Set([...set.idle, ...set.greeting, ...set.speaking, ...set.celebrating])];
  allUrls.forEach(getRawSpriteTex);
}

function drawRoundedArch(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - 22);
  ctx.quadraticCurveTo(x + w, y + h, x + w - 22, y + h);
  ctx.lineTo(x + 22, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - 22);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function makeStandeeTexture(imgUrl, borderColor = "#fbbf24") {
  const key = `${imgUrl}|${borderColor}`;
  if (texCache.has(key)) return texCache.get(key);

  const canvas = document.createElement("canvas");
  canvas.width = 384;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  const paint = (imgEl) => {
    ctx.clearRect(0, 0, 384, 512);
    ctx.save(); drawRoundedArch(ctx, 18, 18, 348, 476, 130); ctx.fillStyle = "#0f172a"; ctx.fill(); ctx.restore();
    ctx.save(); drawRoundedArch(ctx, 26, 26, 332, 460, 122); ctx.fillStyle = borderColor; ctx.fill(); ctx.restore();
    ctx.save();
    drawRoundedArch(ctx, 36, 36, 312, 440, 114);
    ctx.clip();
    if (imgEl) {
      const iw = imgEl.naturalWidth || imgEl.width, ih = imgEl.naturalHeight || imgEl.height;
      const sc = Math.max(312 / iw, 440 / ih);
      const sw = 312 / sc, sh = 440 / sc;
      ctx.drawImage(imgEl, (iw - sw) / 2, Math.max(0, (ih - sh) * 0.16), sw, sh, 36, 36, 312, 440);
    } else {
      ctx.fillStyle = "#e0f2fe"; ctx.fillRect(36, 36, 312, 440);
    }
    ctx.restore();
    tex.needsUpdate = true;
  };

  paint(null);
  const img = new Image();
  img.crossOrigin = "anonymous";
  img.onload = () => paint(img);
  img.src = imgUrl || DEFAULT_IMG;
  texCache.set(key, tex);
  return tex;
}

export function createRealisticCharacter(cfg = {}) {
  const root = new THREE.Group();
  const avatarId = cfg.avatarId || (cfg.img && cfg.img.includes("young_ceo") ? "young_ceo" : null);
  const spriteSet = avatarId && SPRITE_SETS[avatarId] ? SPRITE_SETS[avatarId] : null;
  const imgUrl = cfg.img || (avatarId && window.MBE_WORLD_DATA ? window.MBE_WORLD_DATA.getAvatar(avatarId).img : DEFAULT_IMG);
  const accent = cfg.accent || cfg.shirt || "#fbbf24";
  const scale = cfg.scale || 1.0;

  // Soft oval drop shadow directly beneath sneakers
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(spriteSet ? 0.56 : 0.68, 24),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: spriteSet ? 0.34 : 0.30 })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.scale.set(1.15, 0.58, 1);
  shadow.position.y = 0.04;
  root.add(shadow);

  // Subtle glowing ground ring (pulses brightly during SPEAKING!)
  const talkRing = new THREE.Mesh(
    new THREE.RingGeometry(0.68, 0.86, 28),
    new THREE.MeshBasicMaterial({ color: 0xfde047, side: THREE.DoubleSide, transparent: true, opacity: 0.0 })
  );
  talkRing.rotation.x = -Math.PI / 2;
  talkRing.position.y = 0.06;
  root.add(talkRing);

  let spriteMat;
  let baseW, baseH, baseY;
  if (spriteSet) {
    preloadSpriteSet(spriteSet);
    spriteMat = new THREE.SpriteMaterial({
      map: getRawSpriteTex(spriteSet.idle[0]),
      transparent: true,
      alphaTest: 0.05, // crisp cutout edges with clean depth sorting!
      depthWrite: true,
    });
    baseW = 2.05;
    baseH = 2.31; // matches exact 256:288 aspect ratio!
    baseY = 1.15;
  } else {
    spriteMat = new THREE.SpriteMaterial({
      map: makeStandeeTexture(imgUrl, accent),
      transparent: true,
      depthTest: true,
    });
    baseW = 1.75;
    baseH = 2.34;
    baseY = 1.18;
  }

  const sprite = new THREE.Sprite(spriteMat);
  sprite.scale.set(baseW, baseH, 1);
  sprite.position.y = baseY;
  root.add(sprite);

  root.scale.setScalar(scale);
  root.userData = {
    sprite,
    shadow,
    talkRing,
    spriteSet,
    baseW,
    baseH,
    baseY,
    facingLeft: false,
    isTalking: false,
    mood: "idle", // idle | greeting | happy
    idleIdx: 0,
    idleTimer: 3.0,
    speakIdx: 0,
    speakTimer: 0.175,
    greetTimer: 0,
    lastTexUrl: spriteSet ? spriteSet.idle[0] : null,
  };
  return root;
}

export function triggerCharacterGreeting(char, durationSec = 2.2) {
  if (!char || !char.userData) return;
  char.userData.mood = "greeting";
  char.userData.greetTimer = durationSec;
}

export function setCharacterFacing(char, left) {
  if (!char || !char.userData) return;
  char.userData.facingLeft = Boolean(left);
}

export function animateRealisticCharacter(char, dt, t, speedRatio = 0) {
  const ud = char.userData;
  if (!ud || !ud.sprite) return;

  const flip = ud.facingLeft ? -1 : 1;

  // === MULTI-FRAME TRANSPARENT SPRITE SHEET ANIMATION (Young CEO!) ===
  if (ud.spriteSet) {
    const set = ud.spriteSet;
    let nextUrl = set.idle[ud.idleIdx];

    if (ud.mood === "greeting") {
      ud.greetTimer -= dt;
      if (ud.greetTimer <= 0) ud.mood = "idle";
      nextUrl = set.greeting[0];
      ud.talkRing.material.opacity = 0.0;
      ud.sprite.scale.set(ud.baseW * flip, ud.baseH, 1);
      ud.sprite.position.y = ud.baseY + Math.sin(t * 4) * 0.03;
      ud.shadow.scale.set(1.15, 0.58, 1);
    } else if (ud.isTalking) {
      ud.speakTimer -= dt;
      if (ud.speakTimer <= 0) {
        ud.speakTimer = 0.175; // crisp 175ms instant lip-sync frame swap!
        ud.speakIdx = (ud.speakIdx + 1) % set.speaking.length;
      }
      nextUrl = set.speaking[ud.speakIdx];
      ud.talkRing.material.opacity = 0.48 + Math.sin(t * 9) * 0.25;
      ud.sprite.scale.set(ud.baseW * flip, ud.baseH, 1);
      ud.sprite.position.y = ud.baseY;
      ud.shadow.scale.set(1.15, 0.58, 1);
    } else if (ud.mood === "happy") {
      nextUrl = set.celebrating[0];
      const bounce = Math.abs(Math.sin(t * 8.5)) * 0.42;
      const shScale = 1.0 - bounce * 0.45;
      ud.talkRing.material.opacity = 0.35;
      ud.sprite.scale.set(ud.baseW * flip, ud.baseH, 1);
      ud.sprite.position.y = ud.baseY + bounce;
      ud.shadow.scale.set(1.15 * shScale, 0.58 * shScale, 1);
    } else {
      // IDLE or WALK: swap ceo_idle <-> ceo_confident every 3.0s
      ud.idleTimer -= dt;
      if (ud.idleTimer <= 0) {
        ud.idleTimer = 3.0;
        ud.idleIdx = (ud.idleIdx + 1) % set.idle.length;
      }
      nextUrl = set.idle[ud.idleIdx];
      ud.talkRing.material.opacity = 0.0;
      if (speedRatio > 0.08) {
        const s = Math.min(1, speedRatio);
        ud.sprite.scale.set(ud.baseW * flip, ud.baseH, 1);
        ud.sprite.position.y = ud.baseY + Math.abs(Math.sin(t * 11)) * 0.18 * s;
        ud.sprite.material.rotation = Math.sin(t * 11) * 0.05 * s;
      } else {
        // Gentle ±breathing bob
        ud.sprite.scale.set(ud.baseW * flip, ud.baseH * (1 + Math.sin(t * 2.3) * 0.014), 1);
        ud.sprite.position.y = ud.baseY + Math.sin(t * 2.3) * 0.035;
        ud.sprite.material.rotation = 0;
      }
      ud.shadow.scale.set(1.15, 0.58, 1);
    }

    if (nextUrl && nextUrl !== ud.lastTexUrl) {
      ud.lastTexUrl = nextUrl;
      ud.sprite.material.map = getRawSpriteTex(nextUrl);
      ud.sprite.material.needsUpdate = true;
    }
    return;
  }

  // === ROUNDED STANDEE ANIMATION (Other 6 avatars until their transparent sheets arrive) ===
  if (ud.isTalking) {
    ud.talkRing.material.opacity = 0.55 + Math.sin(t * 9) * 0.3;
    const pulse = 1 + Math.sin(t * 8) * 0.045;
    ud.sprite.scale.set(ud.baseW * pulse * flip, ud.baseH * pulse, 1);
    ud.sprite.position.y = ud.baseY + Math.abs(Math.sin(t * 6.5)) * 0.14;
    ud.sprite.material.rotation = Math.sin(t * 5) * 0.04;
    return;
  }
  ud.talkRing.material.opacity = 0.0;
  if (ud.mood === "happy") {
    ud.sprite.scale.set(ud.baseW * 1.04 * flip, ud.baseH * 1.04, 1);
    ud.sprite.position.y = ud.baseY + Math.abs(Math.sin(t * 9)) * 0.48;
    ud.sprite.material.rotation = Math.sin(t * 10) * 0.08;
    return;
  }
  if (speedRatio > 0.08) {
    const s = Math.min(1, speedRatio);
    ud.sprite.scale.set(ud.baseW * flip, ud.baseH, 1);
    ud.sprite.position.y = ud.baseY + Math.abs(Math.sin(t * 11)) * 0.22 * s;
    ud.sprite.material.rotation = Math.sin(t * 11) * 0.075 * s;
  } else {
    ud.sprite.scale.set(ud.baseW * flip, ud.baseH, 1);
    ud.sprite.position.y = ud.baseY + Math.sin(t * 2.4) * 0.04;
    ud.sprite.material.rotation = 0;
  }
}

export async function loadCustomCharacterGLB(url) {
  console.info(`[Characters] Custom GLB hook ready for: ${url}`);
  return null;
}
