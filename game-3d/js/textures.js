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
  g.fillStyle = "#d9d2c5";
  g.fillRect(0, 0, 256, 256);
  g.strokeStyle = "#b5ad9e";
  g.lineWidth = 4;
  for (let y = 0; y <= 256; y += 64) {
    for (let x = 0; x <= 256; x += 64) {
      g.fillStyle = (x + y) % 128 === 0 ? "#ded8cb" : "#d3cbbe";
      g.fillRect(x + 2, y + 2, 60, 60);
      g.strokeRect(x, y, 64, 64);
    }
  }
  for (let i = 0; i < 1600; i++) {
    g.fillStyle = `rgba(90,80,70,${Math.random() * 0.08})`;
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

export function createSignTexture(title, subtitle = "", bg = "#111827", fg = "#ffffff", accent = "#f59e0b") {
  const [c, g] = makeCanvas(512, 160);
  // Rich sign panel with border
  g.fillStyle = bg;
  g.fillRect(0, 0, 512, 160);
  g.strokeStyle = accent;
  g.lineWidth = 10;
  g.strokeRect(8, 8, 496, 144);
  g.fillStyle = fg;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.font = "900 44px system-ui, Segoe UI, sans-serif";
  g.fillText(title.slice(0, 20), 256, subtitle ? 64 : 82);
  if (subtitle) {
    g.fillStyle = accent;
    g.font = "700 24px system-ui, Segoe UI, sans-serif";
    g.fillText(subtitle.slice(0, 32), 256, 114);
  }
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
