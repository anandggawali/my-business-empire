// Live Animated Transparent Sprite-Sheet 3D Characters for MY BUSINESS EMPIRE
// Supports ALL 4 multi-frame transparent animated heroes:
//   - young_ceo:         12 frames (4-step walk cycle + idle/confident/wave/talk_open/present/talk_o/point/laugh!)
//   - finance_wizard:     8 frames (idle/confident/walk 1-2/wave/talk_open/talk_o/celebrate!)
//   - realestate_tycoon:  8 frames (idle/confident/walk 1-2/wave/talk_open/talk_o/celebrate!)
//   - tech_entrepreneur:  8 frames (idle/confident/walk 1-2/wave/talk_open/talk_o/celebrate!)
// Drives REAL walking leg frames + REAL word-boundary lip-sync (`onboundary`) + horizontal flip!
import * as THREE from "./vendor/three.module.js";

const DEFAULT_IMG = "./assets/art/char_finance_wizard.jpg";
const texCache = new Map();
const spriteTexCache = new Map();

export const SPRITE_SETS = {
  young_ceo: {
    idle: ["./assets/sprites/ceo/ceo_idle.png", "./assets/sprites/ceo/ceo_confident.png"],
    walk: [
      "./assets/sprites/ceo/ceo_walk_1.png",
      "./assets/sprites/ceo/ceo_walk_2.png",
      "./assets/sprites/ceo/ceo_walk_3.png",
      "./assets/sprites/ceo/ceo_walk_4.png",
    ],
    greeting: ["./assets/sprites/ceo/ceo_wave.png"],
    speaking: [
      "./assets/sprites/ceo/ceo_idle.png",
      "./assets/sprites/ceo/ceo_talk_open.png",
      "./assets/sprites/ceo/ceo_present.png",
      "./assets/sprites/ceo/ceo_talk_o.png",
      "./assets/sprites/ceo/ceo_point_talk.png",
    ],
    celebrating: ["./assets/sprites/ceo/ceo_happy_laugh.png"],
    aspect: 256 / 288,
    baseH: 2.32,
  },
  finance_wizard: {
    idle: ["./assets/sprites/finance_wizard/fin_idle.png", "./assets/sprites/finance_wizard/fin_confident.png"],
    walk: [
      "./assets/sprites/finance_wizard/fin_walk_1.png",
      "./assets/sprites/finance_wizard/fin_idle.png",
      "./assets/sprites/finance_wizard/fin_walk_2.png",
      "./assets/sprites/finance_wizard/fin_idle.png",
    ],
    greeting: ["./assets/sprites/finance_wizard/fin_wave.png"],
    speaking: [
      "./assets/sprites/finance_wizard/fin_idle.png",
      "./assets/sprites/finance_wizard/fin_talk_open.png",
      "./assets/sprites/finance_wizard/fin_confident.png",
      "./assets/sprites/finance_wizard/fin_talk_o.png",
      "./assets/sprites/finance_wizard/fin_talk_open.png",
    ],
    celebrating: ["./assets/sprites/finance_wizard/fin_celebrate.png"],
    aspect: 1.0,
    baseH: 2.40,
  },
  realestate_tycoon: {
    idle: ["./assets/sprites/realestate_tycoon/re_idle.png", "./assets/sprites/realestate_tycoon/re_confident.png"],
    walk: [
      "./assets/sprites/realestate_tycoon/re_walk_1.png",
      "./assets/sprites/realestate_tycoon/re_idle.png",
      "./assets/sprites/realestate_tycoon/re_walk_2.png",
      "./assets/sprites/realestate_tycoon/re_idle.png",
    ],
    greeting: ["./assets/sprites/realestate_tycoon/re_wave.png"],
    speaking: [
      "./assets/sprites/realestate_tycoon/re_idle.png",
      "./assets/sprites/realestate_tycoon/re_talk_open.png",
      "./assets/sprites/realestate_tycoon/re_confident.png",
      "./assets/sprites/realestate_tycoon/re_talk_o.png",
      "./assets/sprites/realestate_tycoon/re_talk_open.png",
    ],
    celebrating: ["./assets/sprites/realestate_tycoon/re_celebrate.png"],
    aspect: 1.0,
    baseH: 2.40,
  },
  tech_entrepreneur: {
    idle: ["./assets/sprites/tech_entrepreneur/tech_idle.png", "./assets/sprites/tech_entrepreneur/tech_confident.png"],
    walk: [
      "./assets/sprites/tech_entrepreneur/tech_walk_1.png",
      "./assets/sprites/tech_entrepreneur/tech_idle.png",
      "./assets/sprites/tech_entrepreneur/tech_walk_2.png",
      "./assets/sprites/tech_entrepreneur/tech_idle.png",
    ],
    greeting: ["./assets/sprites/tech_entrepreneur/tech_wave.png"],
    speaking: [
      "./assets/sprites/tech_entrepreneur/tech_idle.png",
      "./assets/sprites/tech_entrepreneur/tech_talk_open.png",
      "./assets/sprites/tech_entrepreneur/tech_confident.png",
      "./assets/sprites/tech_entrepreneur/tech_talk_o.png",
      "./assets/sprites/tech_entrepreneur/tech_talk_open.png",
    ],
    celebrating: ["./assets/sprites/tech_entrepreneur/tech_celebrate.png"],
    aspect: 1.0,
    baseH: 2.40,
  },
  marketing_director: {
    idle: ["./assets/sprites/marketing_director/mkt_idle.png", "./assets/sprites/marketing_director/mkt_confident.png"],
    walk: [
      "./assets/sprites/marketing_director/mkt_walk_1.png",
      "./assets/sprites/marketing_director/mkt_idle.png",
      "./assets/sprites/marketing_director/mkt_walk_2.png",
      "./assets/sprites/marketing_director/mkt_idle.png",
    ],
    greeting: ["./assets/sprites/marketing_director/mkt_wave.png"],
    speaking: [
      "./assets/sprites/marketing_director/mkt_idle.png",
      "./assets/sprites/marketing_director/mkt_talk_open.png",
      "./assets/sprites/marketing_director/mkt_confident.png",
      "./assets/sprites/marketing_director/mkt_talk_o.png",
      "./assets/sprites/marketing_director/mkt_talk_o.png",
    ],
    celebrating: ["./assets/sprites/marketing_director/mkt_celebrate.png"],
    aspect: 1.0,
    baseH: 2.40,
  },
  fashion_designer: {
    idle: ["./assets/sprites/fashion_designer/fash_idle.png", "./assets/sprites/fashion_designer/fash_confident.png"],
    walk: [
      "./assets/sprites/fashion_designer/fash_walk_1.png",
      "./assets/sprites/fashion_designer/fash_idle.png",
      "./assets/sprites/fashion_designer/fash_walk_2.png",
      "./assets/sprites/fashion_designer/fash_idle.png",
    ],
    greeting: ["./assets/sprites/fashion_designer/fash_wave.png"],
    speaking: [
      "./assets/sprites/fashion_designer/fash_idle.png",
      "./assets/sprites/fashion_designer/fash_talk_open.png",
      "./assets/sprites/fashion_designer/fash_confident.png",
      "./assets/sprites/fashion_designer/fash_talk_o.png",
      "./assets/sprites/fashion_designer/fash_talk_o.png",
    ],
    celebrating: ["./assets/sprites/fashion_designer/fash_celebrate.png"],
    aspect: 1.0,
    baseH: 2.40,
  },
  stock_analyst: {
    idle: ["./assets/sprites/stock_analyst/anl_idle.png", "./assets/sprites/stock_analyst/anl_confident.png"],
    walk: [
      "./assets/sprites/stock_analyst/anl_walk_1.png",
      "./assets/sprites/stock_analyst/anl_idle.png",
      "./assets/sprites/stock_analyst/anl_walk_2.png",
      "./assets/sprites/stock_analyst/anl_idle.png",
    ],
    greeting: ["./assets/sprites/stock_analyst/anl_wave.png"],
    speaking: [
      "./assets/sprites/stock_analyst/anl_idle.png",
      "./assets/sprites/stock_analyst/anl_talk_open.png",
      "./assets/sprites/stock_analyst/anl_confident.png",
      "./assets/sprites/stock_analyst/anl_talk_o.png",
      "./assets/sprites/stock_analyst/anl_talk_o.png",
    ],
    celebrating: ["./assets/sprites/stock_analyst/anl_celebrate.png"],
    aspect: 1.0,
    baseH: 2.40,
  },
};

function getRawSpriteTex(url) {
  if (spriteTexCache.has(url)) return spriteTexCache.get(url);
  const tex = new THREE.TextureLoader().load(url);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  spriteTexCache.set(url, tex);
  return tex;
}

function preloadSpriteSet(set) {
  [...new Set([...set.idle, ...set.walk, ...set.greeting, ...set.speaking, ...set.celebrating])].forEach(getRawSpriteTex);
}

function inferAvatarId(cfg = {}) {
  if (cfg.avatarId && SPRITE_SETS[cfg.avatarId]) return cfg.avatarId;
  const img = cfg.img || "";
  if (img.includes("young_ceo")) return "young_ceo";
  if (img.includes("finance_wizard")) return "finance_wizard";
  if (img.includes("realestate_tycoon")) return "realestate_tycoon";
  if (img.includes("tech_entrepreneur")) return "tech_entrepreneur";
  if (img.includes("marketing_director")) return "marketing_director";
  if (img.includes("fashion_designer")) return "fashion_designer";
  if (img.includes("stock_analyst")) return "stock_analyst";
  return cfg.avatarId || null;
}

function drawRoundedArch(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - 22); ctx.quadraticCurveTo(x + w, y + h, x + w - 22, y + h);
  ctx.lineTo(x + 22, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - 22);
  ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
}

function makeStandeeTexture(imgUrl, borderColor = "#fbbf24") {
  const key = `${imgUrl}|${borderColor}`;
  if (texCache.has(key)) return texCache.get(key);
  const canvas = document.createElement("canvas");
  canvas.width = 384; canvas.height = 512;
  const ctx = canvas.getContext("2d");
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const paint = (imgEl) => {
    ctx.clearRect(0, 0, 384, 512);
    ctx.save(); drawRoundedArch(ctx, 18, 18, 348, 476, 130); ctx.fillStyle = "#0f172a"; ctx.fill(); ctx.restore();
    ctx.save(); drawRoundedArch(ctx, 26, 26, 332, 460, 122); ctx.fillStyle = borderColor; ctx.fill(); ctx.restore();
    ctx.save(); drawRoundedArch(ctx, 36, 36, 312, 440, 114); ctx.clip();
    if (imgEl) {
      const iw = imgEl.naturalWidth || imgEl.width, ih = imgEl.naturalHeight || imgEl.height;
      const sc = Math.max(312 / iw, 440 / ih);
      const sw = 312 / sc, sh = 440 / sc;
      ctx.drawImage(imgEl, (iw - sw) / 2, Math.max(0, (ih - sh) * 0.16), sw, sh, 36, 36, 312, 440);
    }
    ctx.restore();
    tex.needsUpdate = true;
  };
  paint(null);
  const img = new Image(); img.crossOrigin = "anonymous"; img.onload = () => paint(img); img.src = imgUrl || DEFAULT_IMG;
  texCache.set(key, tex);
  return tex;
}

export function createRealisticCharacter(cfg = {}) {
  const root = new THREE.Group();
  const avatarId = inferAvatarId(cfg);
  const spriteSet = avatarId && SPRITE_SETS[avatarId] ? SPRITE_SETS[avatarId] : null;
  const imgUrl = cfg.img || (avatarId && window.MBE_WORLD_DATA ? window.MBE_WORLD_DATA.getAvatar(avatarId).img : DEFAULT_IMG);
  const accent = cfg.accent || cfg.shirt || "#fbbf24";
  const scale = cfg.scale || 1.0;

  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(spriteSet ? 0.54 : 0.68, 24),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: spriteSet ? 0.34 : 0.30 })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.scale.set(1.15, 0.58, 1);
  shadow.position.y = 0.04;
  root.add(shadow);

  const talkRing = new THREE.Mesh(
    new THREE.RingGeometry(0.68, 0.86, 28),
    new THREE.MeshBasicMaterial({ color: 0xfde047, side: THREE.DoubleSide, transparent: true, opacity: 0.0 })
  );
  talkRing.rotation.x = -Math.PI / 2;
  talkRing.position.y = 0.06;
  root.add(talkRing);

  let spriteMat, baseW, baseH, baseY;
  if (spriteSet) {
    preloadSpriteSet(spriteSet);
    spriteMat = new THREE.SpriteMaterial({
      map: getRawSpriteTex(spriteSet.idle[0]),
      transparent: true,
      alphaTest: 0.08,
      depthWrite: true,
    });
    baseH = spriteSet.baseH || 2.35;
    baseW = baseH * (spriteSet.aspect || 1.0);
    baseY = baseH / 2 - 0.02;
  } else {
    spriteMat = new THREE.SpriteMaterial({ map: makeStandeeTexture(imgUrl, accent), transparent: true, depthTest: true });
    baseW = 1.75; baseH = 2.34; baseY = 1.18;
  }

  const sprite = new THREE.Sprite(spriteMat);
  sprite.scale.set(baseW, baseH, 1);
  sprite.position.y = baseY;
  root.add(sprite);

  root.scale.setScalar(scale);
  root.userData = {
    sprite, shadow, talkRing, spriteSet, baseW, baseH, baseY,
    facingLeft: false, isTalking: false, mood: "idle",
    idleIdx: 0, idleTimer: 3.0,
    walkIdx: 0, walkTimer: 0.14,
    speakIdx: 0, speakPulseAt: 0,
    greetTimer: 0,
    lastTexUrl: spriteSet ? spriteSet.idle[0] : null,
  };
  return root;
}

export function triggerCharacterGreeting(char, durationSec = 2.0) {
  if (!char?.userData) return;
  char.userData.mood = "greeting";
  char.userData.greetTimer = durationSec;
}

export function setCharacterFacing(char, left) {
  if (!char?.userData) return;
  char.userData.facingLeft = Boolean(left);
}

export function pulseCharacterMouth(char, visemeIdx = 1) {
  if (!char?.userData) return;
  const ud = char.userData;
  if (ud.spriteSet) {
    ud.speakIdx = Math.max(0, Math.min(ud.spriteSet.speaking.length - 1, visemeIdx));
    ud.speakPulseAt = performance.now();
  }
}

export function animateRealisticCharacter(char, dt, t, speedRatio = 0) {
  const ud = char.userData;
  if (!ud?.sprite) return;
  const flip = ud.facingLeft ? -1 : 1;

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
      ud.sprite.material.rotation = 0;
      ud.shadow.scale.set(1.15, 0.58, 1);
    } else if (ud.isTalking) {
      // WORD-SYNCED LIP-SYNC: snap open on spoken syllable, relax briefly on pause!
      const msSinceWord = performance.now() - (ud.speakPulseAt || 0);
      nextUrl = msSinceWord < 220 ? set.speaking[ud.speakIdx] : set.speaking[0];
      ud.talkRing.material.opacity = 0.48 + Math.sin(t * 9) * 0.25;
      ud.sprite.scale.set(ud.baseW * flip, ud.baseH, 1);
      ud.sprite.position.y = ud.baseY;
      ud.sprite.material.rotation = 0;
      ud.shadow.scale.set(1.15, 0.58, 1);
    } else if (ud.mood === "happy") {
      nextUrl = set.celebrating[0];
      const bounce = Math.abs(Math.sin(t * 8.5)) * 0.42;
      const shScale = 1.0 - bounce * 0.45;
      ud.talkRing.material.opacity = 0.35;
      ud.sprite.scale.set(ud.baseW * flip, ud.baseH, 1);
      ud.sprite.position.y = ud.baseY + bounce;
      ud.sprite.material.rotation = 0;
      ud.shadow.scale.set(1.15 * shScale, 0.58 * shScale, 1);
    } else if (speedRatio > 0.08 && set.walk?.length) {
      // TRUE LEG-MOVEMENT WALK CYCLE synced to movement speed!
      ud.walkTimer -= dt * Math.max(0.7, speedRatio);
      if (ud.walkTimer <= 0) {
        ud.walkTimer = 0.145;
        ud.walkIdx = (ud.walkIdx + 1) % set.walk.length;
      }
      nextUrl = set.walk[ud.walkIdx];
      ud.talkRing.material.opacity = 0.0;
      ud.sprite.scale.set(ud.baseW * flip, ud.baseH, 1);
      ud.sprite.position.y = ud.baseY + Math.abs(Math.sin(t * 10)) * 0.08;
      ud.sprite.material.rotation = 0;
      ud.shadow.scale.set(1.15, 0.58, 1);
    } else {
      ud.idleTimer -= dt;
      if (ud.idleTimer <= 0) {
        ud.idleTimer = 3.0;
        ud.idleIdx = (ud.idleIdx + 1) % set.idle.length;
      }
      nextUrl = set.idle[ud.idleIdx];
      ud.talkRing.material.opacity = 0.0;
      ud.sprite.scale.set(ud.baseW * flip, ud.baseH * (1 + Math.sin(t * 2.3) * 0.015), 1);
      ud.sprite.position.y = ud.baseY + Math.sin(t * 2.3) * 0.035;
      ud.sprite.material.rotation = 0;
      ud.shadow.scale.set(1.15, 0.58, 1);
    }

    if (nextUrl && nextUrl !== ud.lastTexUrl) {
      ud.lastTexUrl = nextUrl;
      ud.sprite.material.map = getRawSpriteTex(nextUrl);
      ud.sprite.material.needsUpdate = true;
    }
    return;
  }

  // Standee fallback for remaining 3 characters (Marketing, Fashion, Analyst)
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
