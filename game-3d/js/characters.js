// Real-Artwork 3D Character Standees for MY BUSINESS EMPIRE Open World
// Displays the user's actual uploaded character illustrations INSIDE the real 3D Three.js city
// with grounded shadows, rounded navy/gold frames, walking bounce, stride tilt, speaking halo & jump!
import * as THREE from "./vendor/three.module.js";

const DEFAULT_IMG = "./assets/art/char_finance_wizard.jpg";
const texCache = new Map();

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
    // Outer soft dark outline for crisp readability against any 3D building
    ctx.save();
    drawRoundedArch(ctx, 18, 18, 348, 476, 130);
    ctx.fillStyle = "#0f172a";
    ctx.fill();
    ctx.restore();

    // Accent / Gold frame
    ctx.save();
    drawRoundedArch(ctx, 26, 26, 332, 460, 122);
    ctx.fillStyle = borderColor;
    ctx.fill();
    ctx.restore();

    // Clipped real character illustration
    ctx.save();
    drawRoundedArch(ctx, 36, 36, 312, 440, 114);
    ctx.clip();
    if (imgEl) {
      const iw = imgEl.naturalWidth || imgEl.width;
      const ih = imgEl.naturalHeight || imgEl.height;
      const targetW = 312, targetH = 440;
      const scale = Math.max(targetW / iw, targetH / ih);
      const sw = targetW / scale, sh = targetH / scale;
      const sx = (iw - sw) / 2;
      const sy = Math.max(0, (ih - sh) * 0.16);
      ctx.drawImage(imgEl, sx, sy, sw, sh, 36, 36, targetW, targetH);
    } else {
      ctx.fillStyle = "#e0f2fe";
      ctx.fillRect(36, 36, 312, 440);
    }
    ctx.restore();

    // Subtle glossy top highlight rim
    ctx.save();
    drawRoundedArch(ctx, 36, 36, 312, 440, 114);
    ctx.strokeStyle = "rgba(255,255,255,0.45)";
    ctx.lineWidth = 4;
    ctx.stroke();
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
  const imgUrl = cfg.img || (cfg.avatarId && window.MBE_WORLD_DATA ? window.MBE_WORLD_DATA.getAvatar(cfg.avatarId).img : DEFAULT_IMG);
  const accent = cfg.accent || cfg.shirt || "#fbbf24";
  const scale = cfg.scale || 1.0;

  // Crisp grounded shadow disc
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.68, 24),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.30 })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.04;
  root.add(shadow);

  // Subtle glowing ground ring (pulses brightly when talking!)
  const talkRing = new THREE.Mesh(
    new THREE.RingGeometry(0.72, 0.90, 28),
    new THREE.MeshBasicMaterial({ color: 0xfde047, side: THREE.DoubleSide, transparent: true, opacity: 0.0 })
  );
  talkRing.rotation.x = -Math.PI / 2;
  talkRing.position.y = 0.06;
  root.add(talkRing);

  // Real-art upright camera-facing 3D Sprite!
  const spriteMat = new THREE.SpriteMaterial({
    map: makeStandeeTexture(imgUrl, accent),
    transparent: true,
    depthTest: true,
  });
  const sprite = new THREE.Sprite(spriteMat);
  sprite.scale.set(1.75, 2.34, 1);
  sprite.position.y = 1.18;
  sprite.castShadow = true;
  root.add(sprite);

  root.scale.setScalar(scale);
  root.userData = {
    sprite,
    talkRing,
    imgUrl,
    isTalking: false,
    mood: "idle",
    baseY: 1.18,
  };
  return root;
}

export function animateRealisticCharacter(char, dt, t, speedRatio = 0) {
  const ud = char.userData;
  if (!ud || !ud.sprite) return;
  void dt;

  // Speaking golden halo + energetic bounce!
  if (ud.isTalking) {
    ud.talkRing.material.opacity = 0.55 + Math.sin(t * 9) * 0.3;
    const pulse = 1 + Math.sin(t * 8) * 0.045;
    ud.sprite.scale.set(1.75 * pulse, 2.34 * pulse, 1);
    ud.sprite.position.y = ud.baseY + Math.abs(Math.sin(t * 6.5)) * 0.14;
    ud.sprite.material.rotation = Math.sin(t * 5) * 0.04;
    return;
  }

  ud.talkRing.material.opacity = 0.0;

  if (ud.mood === "happy") {
    ud.sprite.scale.set(1.82, 2.42, 1);
    ud.sprite.position.y = ud.baseY + Math.abs(Math.sin(t * 9)) * 0.48;
    ud.sprite.material.rotation = Math.sin(t * 10) * 0.08;
    return;
  }

  if (speedRatio > 0.08) {
    const s = Math.min(1, speedRatio);
    ud.sprite.scale.set(1.75, 2.34, 1);
    ud.sprite.position.y = ud.baseY + Math.abs(Math.sin(t * 11)) * 0.22 * s;
    ud.sprite.material.rotation = Math.sin(t * 11) * 0.075 * s;
  } else {
    ud.sprite.scale.set(1.75, 2.34, 1);
    ud.sprite.position.y = ud.baseY + Math.sin(t * 2.4) * 0.04;
    ud.sprite.material.rotation = 0;
  }
}

export async function loadCustomCharacterGLB(url) {
  console.info(`[Characters] Custom GLB hook ready for: ${url}`);
  return null;
}
