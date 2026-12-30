// Procedural PBR Canvas Textures & 3D Signage for MY BUSINESS EMPIRE Open World
// Zero external image downloads required — fast, crisp, and works offline on mobile!
import * as THREE from "./vendor/three.module.js";

function makeCanvas(w, h) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  return [c, c.getContext("2d")];
}

function finalizeTex(canvas, rx = 1, ry = 1) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rx, ry);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createAsphaltTexture(rx = 16, ry = 1) {
  const [c, g] = makeCanvas(256, 256);
  g.fillStyle = "#2f3540";
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 6500; i++) {
    const shade = 35 + Math.floor(Math.random() * 34);
    g.fillStyle = `rgb(${shade},${shade + 2},${shade + 6})`;
    g.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  // subtle edge wear
  g.fillStyle = "rgba(255,255,255,0.06)";
  g.fillRect(0, 12, 256, 5);
  g.fillRect(0, 239, 256, 5);
  return finalizeTex(c, rx, ry);
}

export function createGrassTexture(rx = 18, ry = 18) {
  const [c, g] = makeCanvas(256, 256);
  g.fillStyle = "#4fa24f";
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4800; i++) {
    const v = Math.random();
    g.fillStyle = v < 0.35 ? "#3f8d42" : v < 0.72 ? "#5cb255" : "#6fc25c";
    g.fillRect(Math.random() * 256, Math.random() * 256, 3, 5);
  }
  return finalizeTex(c, rx, ry);
}

export function createSidewalkTexture(rx = 10, ry = 8) {
  const [c, g] = makeCanvas(256, 256);
  g.fillStyle = "#e6d2b3";
  g.fillRect(0, 0, 256, 256);
  g.strokeStyle = "#bfa47c";
  g.lineWidth = 4;
  for (let y = 0; y <= 256; y += 64) {
    for (let x = 0; x <= 256; x += 64) {
      g.fillStyle = (x + y) % 128 === 0 ? "#eddcc0" : "#e0c8a5";
      g.fillRect(x + 2, y + 2, 60, 60);
      g.strokeRect(x, y, 64, 64);
      g.fillStyle = "rgba(255,250,238,0.28)";
      g.fillRect(x + 3, y + 3, 58, 4);
    }
  }
  for (let i = 0; i < 1400; i++) {
    g.fillStyle = `rgba(120,90,55,${Math.random() * 0.08})`;
    g.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  return finalizeTex(c, rx, ry);
}

export function createBrickTexture(baseHex = "#c76c4a", mortarHex = "#dfd3c5", rx = 2, ry = 1.5) {
  const [c, g] = makeCanvas(256, 256);
  g.fillStyle = mortarHex;
  g.fillRect(0, 0, 256, 256);
  const bw = 64, bh = 28;
  for (let row = 0; row < 10; row++) {
    const offset = row % 2 === 0 ? 0 : bw / 2;
    for (let col = -1; col < 5; col++) {
      const shade = (Math.random() - 0.5) * 18;
      const colObj = new THREE.Color(baseHex);
      colObj.offsetHSL(0, 0, shade / 255);
      g.fillStyle = `#${colObj.getHexString()}`;
      g.fillRect(col * bw + offset + 3, row * bh + 3, bw - 6, bh - 6);
    }
  }
  return finalizeTex(c, rx, ry);
}

export function createGlassTowerTexture(tint = "#5ea3e8", rx = 2, ry = 3) {
  const [c, g] = makeCanvas(256, 256);
  g.fillStyle = "#1e293b";
  g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) {
    for (let x = 0; x < 256; x += 32) {
      const lit = Math.random() > 0.3;
      const grad = g.createLinearGradient(x, y, x + 28, y + 28);
      grad.addColorStop(0, lit ? tint : "#334155");
      grad.addColorStop(1, lit ? "#bae6fd" : "#1e293b");
      g.fillStyle = grad;
      g.fillRect(x + 3, y + 4, 26, 24);
    }
  }
  return finalizeTex(c, rx, ry);
}

export function createSignTexture(title, subtitle = "", bg = "#0f172a", fg = "#ffffff", accent = "#fbbf24") {
  const [c, g] = makeCanvas(512, 160);
  // Ornate navy & gold plaque inspired by heritage Indian market signboards
  g.fillStyle = bg;
  g.fillRect(0, 0, 512, 160);
  g.strokeStyle = accent;
  g.lineWidth = 10;
  roundRect(g, 8, 8, 496, 144, 18);
  g.stroke();
  g.strokeStyle = "rgba(255,255,255,0.28)";
  g.lineWidth = 2;
  roundRect(g, 20, 20, 472, 120, 12);
  g.stroke();
  // Corner gold diamonds
  g.fillStyle = accent;
  [[30, 30], [482, 30], [30, 130], [482, 130]].forEach(([dx, dy]) => {
    g.beginPath(); g.moveTo(dx, dy - 6); g.lineTo(dx + 6, dy); g.lineTo(dx, dy + 6); g.lineTo(dx - 6, dy); g.closePath(); g.fill();
  });
  g.fillStyle = fg;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.font = "900 42px system-ui, Segoe UI, sans-serif";
  g.fillText(title.slice(0, 20), 256, subtitle ? 64 : 82);
  if (subtitle) {
    g.fillStyle = accent;
    g.font = "700 22px system-ui, Segoe UI, sans-serif";
    g.fillText(subtitle.slice(0, 32), 256, 114);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createSandstoneTexture(baseHex = "#edd8b5", mortarHex = "#cfb38c", rx = 3, ry = 2) {
  const [c, g] = makeCanvas(256, 256);
  g.fillStyle = mortarHex;
  g.fillRect(0, 0, 256, 256);
  const bw = 64, bh = 32;
  for (let row = 0; row < 8; row++) {
    const off = row % 2 === 0 ? 0 : bw / 2;
    for (let col = -1; col < 5; col++) {
      const colObj = new THREE.Color(baseHex);
      colObj.offsetHSL(0, 0, (Math.random() - 0.5) * 0.045);
      g.fillStyle = `#${colObj.getHexString()}`;
      g.fillRect(col * bw + off + 2, row * bh + 2, bw - 4, bh - 4);
      // subtle top sunlit bevel
      g.fillStyle = "rgba(255,250,235,0.22)";
      g.fillRect(col * bw + off + 2, row * bh + 2, bw - 4, 3);
    }
  }
  for (let i = 0; i < 1200; i++) {
    g.fillStyle = `rgba(110,80,45,${Math.random() * 0.07})`;
    g.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  return finalizeTex(c, rx, ry);
}

export function createAwningTexture(stripeA = "#1d4ed8", stripeB = "#fef9ee", trimHex = "#f59e0b") {
  const [c, g] = makeCanvas(256, 256);
  const stripes = 8;
  const sw = 256 / stripes;
  for (let i = 0; i < stripes; i++) {
    g.fillStyle = i % 2 === 0 ? stripeA : stripeB;
    g.fillRect(i * sw, 0, sw + 1, 256);
  }
  // subtle fabric sheen
  const shade = g.createLinearGradient(0, 0, 0, 256);
  shade.addColorStop(0, "rgba(0,0,0,0.14)");
  shade.addColorStop(0.5, "rgba(255,255,255,0.06)");
  shade.addColorStop(1, "rgba(0,0,0,0.18)");
  g.fillStyle = shade;
  g.fillRect(0, 0, 256, 256);
  // gold bottom trim border
  g.fillStyle = trimHex;
  g.fillRect(0, 232, 256, 12);
  g.fillStyle = stripeA;
  g.fillRect(0, 244, 256, 12);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createClockTexture() {
  const [c, g] = makeCanvas(256, 256);
  g.clearRect(0, 0, 256, 256);
  g.fillStyle = "#fef9e7";
  g.beginPath(); g.arc(128, 128, 114, 0, Math.PI * 2); g.fill();
  g.strokeStyle = "#d97706"; g.lineWidth = 14;
  g.beginPath(); g.arc(128, 128, 110, 0, Math.PI * 2); g.stroke();
  g.strokeStyle = "#1e293b"; g.lineWidth = 4;
  g.beginPath(); g.arc(128, 128, 96, 0, Math.PI * 2); g.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    g.strokeStyle = "#0f172a"; g.lineWidth = i % 3 === 0 ? 7 : 3;
    g.beginPath();
    g.moveTo(128 + Math.cos(a) * 76, 128 + Math.sin(a) * 76);
    g.lineTo(128 + Math.cos(a) * 90, 128 + Math.sin(a) * 90);
    g.stroke();
  }
  // hands set to 10:10
  g.strokeStyle = "#0f172a"; g.lineCap = "round";
  g.lineWidth = 9; g.beginPath(); g.moveTo(128, 128); g.lineTo(86, 102); g.stroke();
  g.lineWidth = 6; g.beginPath(); g.moveTo(128, 128); g.lineTo(176, 86); g.stroke();
  g.fillStyle = "#d97706"; g.beginPath(); g.arc(128, 128, 10, 0, Math.PI * 2); g.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createPlazaMedallionTexture() {
  const [c, g] = makeCanvas(512, 512);
  g.clearRect(0, 0, 512, 512);
  const cx = 256, cy = 256;
  // Outer carved stone ring
  g.strokeStyle = "#a68053"; g.lineWidth = 18;
  g.beginPath(); g.arc(cx, cy, 232, 0, Math.PI * 2); g.stroke();
  g.fillStyle = "rgba(239, 223, 192, 0.92)";
  g.beginPath(); g.arc(cx, cy, 222, 0, Math.PI * 2); g.fill();
  // Middle sandstone band
  g.strokeStyle = "#c49a6c"; g.lineWidth = 8;
  g.beginPath(); g.arc(cx, cy, 185, 0, Math.PI * 2); g.stroke();
  // 12-petal lotus / compass mandala (inspired by Zaveri Bazaar & Chandni Chowk)
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    g.save();
    g.translate(cx, cy);
    g.rotate(a);
    g.fillStyle = i % 2 === 0 ? "rgba(184, 134, 78, 0.55)" : "rgba(217, 179, 130, 0.55)";
    g.beginPath();
    g.moveTo(0, -18);
    g.quadraticCurveTo(32, -96, 0, -172);
    g.quadraticCurveTo(-32, -96, 0, -18);
    g.closePath();
    g.fill();
    g.strokeStyle = "rgba(120, 82, 42, 0.35)"; g.lineWidth = 2; g.stroke();
    g.restore();
  }
  g.fillStyle = "#b8864e";
  g.beginPath(); g.arc(cx, cy, 34, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#f4e6cb";
  g.beginPath(); g.arc(cx, cy, 16, 0, Math.PI * 2); g.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createNameplateTexture(text, subtext = "", isKing = false, badgeColor = "#2563eb") {
  const [c, g] = makeCanvas(384, 112);
  g.clearRect(0, 0, 384, 112);
  // Pill background
  g.fillStyle = isKing ? "rgba(180,83,9,0.94)" : "rgba(15,23,42,0.84)";
  roundRect(g, 10, 12, 364, 88, 28);
  g.fill();
  g.strokeStyle = isKing ? "#fde047" : badgeColor;
  g.lineWidth = 5;
  roundRect(g, 10, 12, 364, 88, 28);
  g.stroke();

  g.textAlign = "center";
  g.fillStyle = isKing ? "#fef08a" : "#ffffff";
  g.font = "800 30px system-ui, Segoe UI, sans-serif";
  g.fillText((isKing ? "👑 " : "") + text.slice(0, 18), 192, 46);
  if (subtext) {
    g.fillStyle = "#e2e8f0";
    g.font = "700 22px system-ui, Segoe UI, sans-serif";
    g.fillText(subtext.slice(0, 26), 192, 80);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function createSkyDomeTexture(mode = 0) {
  const [c, g] = makeCanvas(256, 256);
  const grad = g.createLinearGradient(0, 0, 0, 256);
  if (mode === 1) {
    // Sunset
    grad.addColorStop(0.0, "#1e3a8a");
    grad.addColorStop(0.45, "#db2777");
    grad.addColorStop(0.75, "#fb923c");
    grad.addColorStop(1.0, "#fde047");
  } else if (mode === 2) {
    // Night
    grad.addColorStop(0.0, "#020617");
    grad.addColorStop(0.6, "#0f172a");
    grad.addColorStop(1.0, "#1e293b");
  } else if (mode === 3) {
    // Monsoon Rain
    grad.addColorStop(0.0, "#334155");
    grad.addColorStop(0.6, "#475569");
    grad.addColorStop(1.0, "#64748b");
  } else {
    // Crisp Realistic Sunny Day
    grad.addColorStop(0.0, "#1d4ed8");
    grad.addColorStop(0.42, "#38bdf8");
    grad.addColorStop(0.78, "#bae6fd");
    grad.addColorStop(1.0, "#f0f9ff");
  }
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createPremiumExpressTexture() {
  const [c, g] = makeCanvas(512, 220);
  g.fillStyle = "#1d416b";
  g.fillRect(0, 0, 512, 220);
  // Gold belt stripe
  g.fillStyle = "#e8be66";
  g.fillRect(0, 108, 512, 12);
  g.fillRect(0, 198, 512, 16);
  // Sparkles
  g.fillStyle = "#f9d678";
  [[95, 155, 16], [135, 140, 10], [160, 168, 12], [200, 152, 8], [60, 168, 9]].forEach(([sx, sy, sr]) => {
    g.beginPath();
    g.moveTo(sx, sy - sr);
    g.quadraticCurveTo(sx + sr * 0.18, sy - sr * 0.18, sx + sr, sy);
    g.quadraticCurveTo(sx + sr * 0.18, sy + sr * 0.18, sx, sy + sr);
    g.quadraticCurveTo(sx - sr * 0.18, sy + sr * 0.18, sx - sr, sy);
    g.quadraticCurveTo(sx - sr * 0.18, sy - sr * 0.18, sx, sy - sr);
    g.fill();
  });
  // Crisp gold branding
  g.fillStyle = "#f8d47c";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.font = "900 44px system-ui, Segoe UI, sans-serif";
  g.fillText("PREMIUM", 315, 58);
  g.font = "800 30px system-ui, Segoe UI, sans-serif";
  g.fillText("— EXPRESS —", 315, 92);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createSolarRoofTexture() {
  const [c, g] = makeCanvas(256, 256);
  g.fillStyle = "#16243b";
  g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) {
    for (let x = 0; x < 256; x += 64) {
      const grad = g.createLinearGradient(x, y, x + 60, y + 28);
      grad.addColorStop(0, "#1e3a5f");
      grad.addColorStop(0.5, "#3b6594");
      grad.addColorStop(1, "#1e3a5f");
      g.fillStyle = grad;
      g.fillRect(x + 3, y + 3, 58, 26);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSolarVanSideTexture() {
  const [c, g] = makeCanvas(512, 220);
  g.fillStyle = "#3f918d";
  g.fillRect(0, 0, 512, 220);
  // Gold speed stripe
  g.fillStyle = "#ebd08b";
  g.fillRect(0, 118, 512, 9);
  g.fillRect(0, 198, 512, 14);
  // Glowing golden parcel delivery emblem
  g.strokeStyle = "#fde68a"; g.lineWidth = 7;
  g.beginPath(); g.arc(340, 72, 42, 0, Math.PI * 2); g.stroke();
  g.fillStyle = "#fef08a";
  g.fillRect(320, 54, 40, 36);
  g.strokeStyle = "#2b6f6c"; g.lineWidth = 4;
  g.beginPath(); g.moveTo(320, 72); g.lineTo(360, 72); g.moveTo(340, 54); g.lineTo(340, 90); g.stroke();
  // Speed lines
  g.fillStyle = "#fde68a";
  g.fillRect(262, 58, 30, 6);
  g.fillRect(252, 72, 38, 6);
  g.fillRect(266, 86, 26, 6);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createRoyalGrilleTexture() {
  const [c, g] = makeCanvas(128, 128);
  g.fillStyle = "#0f172a";
  g.fillRect(0, 0, 128, 128);
  g.strokeStyle = "#e8be66"; g.lineWidth = 10;
  g.strokeRect(5, 5, 118, 118);
  g.fillStyle = "#e8be66";
  for (let x = 16; x < 112; x += 12) g.fillRect(x, 12, 6, 104);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createWheelDiscTexture(rimHex = "#e8be66", spokes = 6) {
  const [c, g] = makeCanvas(128, 128);
  const cx = 64, cy = 64;
  g.clearRect(0, 0, 128, 128);
  // Subtle dark hollow behind spokes so spinning reads unmistakably at 60 FPS!
  g.fillStyle = "rgba(15, 20, 28, 0.86)";
  g.beginPath(); g.arc(cx, cy, 46, 0, Math.PI * 2); g.fill();
  // Outer bright rim ring
  g.strokeStyle = rimHex; g.lineWidth = 8;
  g.beginPath(); g.arc(cx, cy, 44, 0, Math.PI * 2); g.stroke();
  // Bold rotating alloy spokes + bright highlight edge for crystal-clear motion
  for (let i = 0; i < spokes; i++) {
    const a = (i / spokes) * Math.PI * 2;
    g.save();
    g.translate(cx, cy);
    g.rotate(a);
    g.fillStyle = rimHex;
    g.fillRect(-5, -42, 10, 38);
    g.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.65)" : "rgba(0,0,0,0.22)";
    g.fillRect(-2, -40, 4, 34);
    g.restore();
  }
  // Center hubcap + gold lug ring
  g.fillStyle = "#18294c";
  g.beginPath(); g.arc(cx, cy, 13, 0, Math.PI * 2); g.fill();
  g.strokeStyle = rimHex; g.lineWidth = 4;
  g.beginPath(); g.arc(cx, cy, 13, 0, Math.PI * 2); g.stroke();
  g.fillStyle = "#ffffff";
  g.beginPath(); g.arc(cx - 3, cy - 3, 3, 0, Math.PI * 2); g.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
