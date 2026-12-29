/* MY BUSINESS EMPIRE — Living 2.5D Open-World Indian Market Plaza Engine
 * Uses the user's REAL 7 character artworks & REAL panoramic market illustrations!
 * Features:
 *  - Full-bleed sunlit market district background with parallax, day/sunset/night tint & monsoon rain
 *  - Walkable player avatar (WASD / Arrow keys / Touch Joystick / Tap-to-walk) with 2.5D depth scaling
 *  - 4 live shop plots (Your expandable Stall + 3 competing rival/multiplayer stalls!)
 *  - Living AI customers running full state machine:
 *      WANDERING -> CURIOUS -> BROWSING -> TALKING_TO_FRIEND -> QUEUING -> BUYING / LEAVING
 *  - Cute cartoon speech bubbles where customers chat with EACH OTHER & react to your prices!
 *  - Floating gold coin pops, sparkle bursts, driveable sports car cruise, and 👑 King trophy badge!
 */
window.MBE_WORLD = (() => {
  const DATA = window.MBE_WORLD_DATA;
  let root = null;
  let bgEl = null;
  let tintEl = null;
  let rainCanvas = null;
  let rainCtx = null;
  let rainDrops = [];
  let entityLayer = null;
  let fxLayer = null;
  let plotsLayer = null;

  let currentMarket = DATA.MARKETS[0];
  let timeMode = 0; // 0 day, 1 sunset, 2 night
  let rainOn = false;
  let active = false;
  let rafId = null;
  let lastTs = 0;
  let elapsed = 0;

  let keys = {};
  let joy = { x: 0, y: 0 };
  let walkTarget = null;
  let onPlotClick = null;
  let onCustomerClick = null;
  let onMoveSync = null;
  let lastSync = 0;

  let player = {
    x: 50, y: 74, dir: 1, driving: false, hasCar: false,
    name: "You", shopName: "My Shop", stage: 1, trophies: 0,
    avatar: DATA.AVATARS[0], el: null,
  };

  let plots = [
    { id: "you", x: 50, y: 58, isYou: true, label: "My Shop", owner: "You", color: "#ff6b35", sales: 0, stage: 1, isKing: false, trophies: 0, el: null },
    { id: "rival_vikram", x: 18, y: 56, label: "Toy Zone", owner: "Vikram", avatar: DATA.AVATARS[1], color: "#2563eb", sales: 320, stage: 1, isKing: false, el: null },
    { id: "rival_meera", x: 82, y: 56, label: "Fun Mart", owner: "Meera", avatar: DATA.AVATARS[4], color: "#10b981", sales: 450, stage: 1, isKing: false, el: null },
    { id: "rival_kabir", x: 28, y: 80, label: "Mega Deals", owner: "Kabir", avatar: DATA.AVATARS[6], color: "#9333ea", sales: 260, stage: 1, isKing: false, el: null },
  ];

  let npcs = [];
  let speechTimer = 0;
  let particles = [];

  function init(container) {
    root = container;
    root.innerHTML = `
      <div class="world-stage" id="world-stage">
        <div class="world-bg" id="world-bg"></div>
        <div class="world-tint" id="world-tint"></div>
        <canvas class="world-rain" id="world-rain"></canvas>
        <div class="world-plots" id="world-plots"></div>
        <div class="world-entities" id="world-entities"></div>
        <div class="world-fx" id="world-fx"></div>
      </div>
    `;
    bgEl = document.getElementById("world-bg");
    tintEl = document.getElementById("world-tint");
    rainCanvas = document.getElementById("world-rain");
    rainCtx = rainCanvas.getContext("2d");
    plotsLayer = document.getElementById("world-plots");
    entityLayer = document.getElementById("world-entities");
    fxLayer = document.getElementById("world-fx");

    resizeRain();
    window.addEventListener("resize", resizeRain);
    window.addEventListener("keydown", (e) => {
      if (["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName)) return;
      keys[e.key.toLowerCase()] = true;
    });
    window.addEventListener("keyup", (e) => { keys[e.key.toLowerCase()] = false; });

    document.getElementById("world-stage").addEventListener("pointerdown", (e) => {
      if (!active) return;
      if (e.target.closest(".plot-card, .world-npc, .world-player")) return;
      const r = root.getBoundingClientRect();
      const px = ((e.clientX - r.left) / r.width) * 100;
      const py = ((e.clientY - r.top) / r.height) * 100;
      walkTarget = { x: Math.max(8, Math.min(92, px)), y: Math.max(48, Math.min(89, py)) };
      spawnRipple(px, py);
    });

    setMarket(currentMarket.id);
    buildPlots();
    buildPlayerSprite();
    spawnCrowd();
    lastTs = performance.now();
    loop(lastTs);
  }

  function resizeRain() {
    if (!rainCanvas) return;
    rainCanvas.width = window.innerWidth;
    rainCanvas.height = window.innerHeight;
    rainDrops = Array.from({ length: 120 }, () => ({
      x: Math.random() * rainCanvas.width,
      y: Math.random() * rainCanvas.height,
      len: 14 + Math.random() * 14,
      spd: 420 + Math.random() * 240,
    }));
  }

  function setActive(flag) { active = Boolean(flag); }
  function setCallbacks({ onPlot, onCustomer, onMove }) {
    onPlotClick = onPlot; onCustomerClick = onCustomer; onMoveSync = onMove;
  }

  function setMarket(marketId) {
    currentMarket = DATA.getMarket(marketId);
    if (bgEl) {
      bgEl.style.backgroundImage = `url('${currentMarket.img}')`;
      bgEl.style.filter = currentMarket.bgFilter || "none";
    }
    applyTimeTint();
    spawnFloatingText(50, 32, `📍 ${currentMarket.shortName}`, "#fde047");
  }

  function applyTimeMode(mode) { timeMode = mode % 3; applyTimeTint(); }
  function setRain(flag) { rainOn = Boolean(flag); applyTimeTint(); }

  function applyTimeTint() {
    if (!tintEl) return;
    if (rainOn) tintEl.style.background = "linear-gradient(to bottom, rgba(30,41,59,0.45), rgba(51,65,85,0.28))";
    else if (timeMode === 1) tintEl.style.background = "linear-gradient(to bottom, rgba(251,146,60,0.26), rgba(219,39,119,0.16))";
    else if (timeMode === 2) tintEl.style.background = "linear-gradient(to bottom, rgba(2,6,23,0.58), rgba(15,23,42,0.42))";
    else tintEl.style.background = "linear-gradient(to bottom, rgba(255,255,255,0.04), rgba(0,0,0,0.08))";
  }

  function updatePlayer(opts = {}) {
    if (opts.avatarId) player.avatar = DATA.getAvatar(opts.avatarId);
    if (opts.name) { player.name = opts.name; plots[0].owner = opts.name; }
    if (opts.shopName) { player.shopName = opts.shopName; plots[0].label = opts.shopName; }
    if (opts.stage) { player.stage = opts.stage; plots[0].stage = opts.stage; }
    if (typeof opts.trophies === "number") { player.trophies = opts.trophies; plots[0].trophies = opts.trophies; }
    if (typeof opts.hasCar === "boolean") player.hasCar = opts.hasCar;
    if (typeof opts.color === "string") plots[0].color = opts.color;
    buildPlayerSprite();
    refreshPlots();
  }

  function setDriving(flag) {
    if (flag && !player.hasCar && player.stage < 3) return false;
    player.driving = Boolean(flag);
    buildPlayerSprite();
    return player.driving;
  }

  function setJoystick(x, y) { joy.x = x; joy.y = y; }

  function updateLeaderboard(board = []) {
    board.forEach((entry) => {
      const plot = entry.isYou ? plots[0] : plots.find((p) => p.id === entry.id);
      if (plot) {
        plot.sales = entry.daily_sales || 0;
        plot.isKing = Boolean(entry.isKing);
        plot.stage = entry.stage || plot.stage || 1;
        plot.trophies = entry.trophies || 0;
        if (!entry.isYou && entry.name) plot.owner = entry.name;
        if (!entry.isYou && entry.shop_name) plot.label = entry.shop_name;
      }
    });
    refreshPlots();
  }

  function buildPlots() {
    plotsLayer.innerHTML = "";
    plots.forEach((p) => {
      const el = document.createElement("button");
      el.type = "button";
      el.className = `plot-card ${p.isYou ? "you-plot" : "rival-plot"}`;
      el.style.left = `${p.x}%`;
      el.style.top = `${p.y}%`;
      el.addEventListener("click", (e) => {
        e.stopPropagation();
        if (onPlotClick) onPlotClick(p.isYou ? "shop" : "compete");
      });
      plotsLayer.appendChild(el);
      p.el = el;
    });
    refreshPlots();
  }

  function refreshPlots() {
    const fmt = (n) => window.MBE_I18N ? window.MBE_I18N.formatINR(n) : `₹${Math.round(n)}`;
    plots.forEach((p) => {
      if (!p.el) return;
      p.el.classList.toggle("is-king", Boolean(p.isKing));
      const stageBadge = p.stage >= 5 ? "👑 HQ" : p.stage >= 4 ? "🏬 L4" : p.stage >= 2 ? "🏗️+" : "🏪";
      const trophy = p.trophies > 0 ? `🏆${p.trophies} ` : "";
      p.el.innerHTML = `
        <div class="plot-awning" style="background:${p.color}">
          <span>${p.isKing ? "👑 " : ""}${stageBadge} ${p.label}</span>
        </div>
        <div class="plot-meta">
          ${p.isYou ? `<strong>YOUR SHOP</strong>` : `<span>${p.owner}</span>`}
          <span class="plot-sales">${trophy}${fmt(p.sales)}</span>
        </div>
      `;
    });
  }

  function buildPlayerSprite() {
    if (player.el) player.el.remove();
    const el = document.createElement("div");
    el.className = `world-player ${player.driving ? "in-car" : ""}`;
    el.innerHTML = player.driving
      ? `<div class="car-badge">🏎️</div><div class="entity-tag you">${player.name}</div>`
      : `
        <div class="entity-shadow"></div>
        <div class="avatar-ring you" style="border-color:${plots[0].color}">
          <img src="${player.avatar.img}" alt="${player.name}" draggable="false" />
        </div>
        <div class="entity-tag you">${player.trophies > 0 ? "👑 " : ""}${player.name}</div>
      `;
    entityLayer.appendChild(el);
    player.el = el;
  }

  function spawnCrowd() {
    npcs.forEach((n) => n.el && n.el.remove());
    npcs = [];
    const states = ["WANDERING", "BROWSING", "TALKING", "QUEUING"];
    for (let i = 0; i < 6; i++) {
      const av = DATA.AVATARS[(i + 1) % DATA.AVATARS.length];
      const st = states[i % states.length];
      const startX = i === 3 ? 44 : 14 + Math.random() * 72;
      const startY = i === 3 ? 65 : 54 + Math.random() * 28;
      const el = document.createElement("div");
      el.className = "world-npc";
      el.innerHTML = `
        <div class="speech-bubble hidden"></div>
        <div class="entity-shadow"></div>
        <div class="avatar-ring npc" style="border-color:${av.accent}">
          <img src="${av.img}" alt="${av.name}" draggable="false" />
        </div>
        <div class="entity-tag">${av.name.split(" ")[0]}</div>
      `;
      el.addEventListener("click", (e) => {
        e.stopPropagation();
        if (onCustomerClick) onCustomerClick(av);
      });
      entityLayer.appendChild(el);
      npcs.push({
        id: `npc_${i}`,
        avatar: av,
        x: startX, y: startY,
        tx: 14 + Math.random() * 72,
        ty: 54 + Math.random() * 29,
        dir: 1,
        state: st,
        timer: 1.5 + Math.random() * 3.5,
        bubbleTimer: 0,
        el,
        bubbleEl: el.querySelector(".speech-bubble"),
      });
    }
  }

  function setCustomerSpeaking(nameHint, line) {
    const target = npcs.find((n) => n.avatar.name.toLowerCase().includes((nameHint || "").toLowerCase())) || npcs[0];
    if (target) showBubble(target, line, 4.2);
  }

  function showBubble(npc, text, dur = 3.6) {
    npc.bubbleEl.textContent = text;
    npc.bubbleEl.classList.remove("hidden");
    npc.bubbleTimer = dur;
  }

  function spawnFloatingText(x, y, text, color = "#4ade80") {
    const el = document.createElement("div");
    el.className = "fx-float";
    el.style.left = `${x}%`;
    el.style.top = `${y}%`;
    el.style.color = color;
    el.textContent = text;
    fxLayer.appendChild(el);
    setTimeout(() => el.remove(), 1700);
  }

  function spawnRipple(x, y) {
    const el = document.createElement("div");
    el.className = "fx-ripple";
    el.style.left = `${x}%`;
    el.style.top = `${y}%`;
    fxLayer.appendChild(el);
    setTimeout(() => el.remove(), 650);
  }

  function celebrateSale(amountLabel = "+₹400") {
    spawnFloatingText(50, 52, `💰 ${amountLabel}`, "#4ade80");
    spawnFloatingText(50, 46, "🎉 Deal!", "#fde047");
    const buyer = npcs.find((n) => n.state === "QUEUING") || npcs[0];
    if (buyer) {
      showBubble(buyer, "Awesome deal! Thanks! ⭐", 3.5);
      buyer.state = "LEAVING";
      buyer.tx = 94; buyer.ty = 72;
    }
  }

  function loop(ts) {
    rafId = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    elapsed += dt;

    // Gentle sunlit parallax sway when on splash screen
    if (!active && bgEl) {
      bgEl.style.transform = `scale(1.06) translate(${Math.sin(elapsed * 0.25) * 1.4}%, ${Math.cos(elapsed * 0.2) * 0.6}%)`;
    } else if (bgEl) {
      const px = (50 - player.x) * 0.08;
      bgEl.style.transform = `scale(1.05) translate(${px}%, 0%)`;
    }

    // Rain overlay
    if (rainOn && rainCtx) {
      rainCtx.clearRect(0, 0, rainCanvas.width, rainCanvas.height);
      rainCtx.strokeStyle = "rgba(186,230,253,0.68)";
      rainCtx.lineWidth = 1.6;
      rainCtx.beginPath();
      rainDrops.forEach((d) => {
        rainCtx.moveTo(d.x, d.y);
        rainCtx.lineTo(d.x - 4, d.y + d.len);
        d.y += d.spd * dt; d.x -= 60 * dt;
        if (d.y > rainCanvas.height) { d.y = -20; d.x = Math.random() * rainCanvas.width; }
      });
      rainCtx.stroke();
    } else if (rainCtx) {
      rainCtx.clearRect(0, 0, rainCanvas.width, rainCanvas.height);
    }

    // Move Player Avatar
    let dx = joy.x, dy = joy.y;
    if (keys["w"] || keys["arrowup"]) dy -= 1;
    if (keys["s"] || keys["arrowdown"]) dy += 1;
    if (keys["a"] || keys["arrowleft"]) dx -= 1;
    if (keys["d"] || keys["arrowright"]) dx += 1;

    let moving = false;
    if (active) {
      const speed = player.driving ? 36 : 21;
      if (Math.hypot(dx, dy) > 0.1) {
        walkTarget = null;
        const len = Math.hypot(dx, dy);
        player.x = Math.max(6, Math.min(94, player.x + (dx / len) * speed * dt));
        player.y = Math.max(48, Math.min(89, player.y + (dy / len) * speed * 0.72 * dt));
        player.dir = dx >= 0 ? 1 : -1;
        moving = true;
      } else if (walkTarget) {
        const vx = walkTarget.x - player.x, vy = walkTarget.y - player.y;
        const d = Math.hypot(vx, vy);
        if (d > 1.2) {
          player.x += (vx / d) * speed * dt;
          player.y += (vy / d) * speed * 0.72 * dt;
          player.dir = vx >= 0 ? 1 : -1;
          moving = true;
        } else walkTarget = null;
      }

      if (onMoveSync && elapsed - lastSync > 0.35) {
        lastSync = elapsed;
        onMoveSync(player.x, player.y, player.dir);
      }
    }

    if (player.el) {
      const depthScale = 0.72 + ((player.y - 46) / 46) * 0.42;
      const bob = moving ? Math.abs(Math.sin(elapsed * 14)) * 7 : Math.sin(elapsed * 2.8) * 2;
      player.el.style.left = `${player.x}%`;
      player.el.style.top = `${player.y}%`;
      player.el.style.zIndex = String(Math.round(player.y * 10));
      player.el.style.transform = `translate(-50%, -100%) translateY(${-bob}px) scale(${depthScale.toFixed(2)})`;
      const img = player.el.querySelector("img, .car-badge");
      if (img) img.style.transform = player.driving ? `scaleX(${player.dir})` : `scaleX(${player.dir})`;
    }

    // Update Living AI Customer Crowd (State Machine!)
    speechTimer -= dt;
    const lang = window.MBE_I18N ? window.MBE_I18N.getLang() : "en";
    const pool = lang === "hi" && currentMarket.chatterHi?.length ? currentMarket.chatterHi
      : lang === "mr" && currentMarket.chatterMr?.length ? currentMarket.chatterMr
      : currentMarket.chatter;

    npcs.forEach((n, idx) => {
      n.timer -= dt;
      if (n.bubbleTimer > 0) {
        n.bubbleTimer -= dt;
        if (n.bubbleTimer <= 0) n.bubbleEl.classList.add("hidden");
      }

      if (n.timer <= 0) {
        if (n.state === "WANDERING") {
          n.state = Math.random() > 0.45 ? "BROWSING" : "QUEUING";
          n.tx = n.state === "QUEUING" ? 44 + (idx % 3) * 6 : 16 + Math.random() * 68;
          n.ty = n.state === "QUEUING" ? 64 + (idx % 2) * 4 : 54 + Math.random() * 24;
          n.timer = 4 + Math.random() * 4;
        } else if (n.state === "BROWSING") {
          n.state = "TALKING";
          n.timer = 3.5;
          showBubble(n, pool[Math.floor(Math.random() * pool.length)], 3.4);
        } else if (n.state === "TALKING" || n.state === "QUEUING") {
          n.state = "WANDERING";
          n.tx = 12 + Math.random() * 76;
          n.ty = 55 + Math.random() * 28;
          n.timer = 4.5 + Math.random() * 3.5;
        } else {
          n.state = "WANDERING";
          n.x = 6 + Math.random() * 10;
          n.tx = 46; n.ty = 64;
          n.timer = 4;
        }
      }

      const vx = n.tx - n.x, vy = n.ty - n.y;
      const dist = Math.hypot(vx, vy);
      let nMove = false;
      if (dist > 1.2) {
        const sp = 7.2;
        n.x += (vx / dist) * sp * dt;
        n.y += (vy / dist) * sp * 0.7 * dt;
        n.dir = vx >= 0 ? 1 : -1;
        nMove = true;
      }

      const dScale = 0.66 + ((n.y - 46) / 46) * 0.38;
      const bob = nMove ? Math.abs(Math.sin(elapsed * 9 + idx)) * 5 : Math.sin(elapsed * 2.5 + idx) * 1.5;
      n.el.style.left = `${n.x}%`;
      n.el.style.top = `${n.y}%`;
      n.el.style.zIndex = String(Math.round(n.y * 10));
      n.el.style.transform = `translate(-50%, -100%) translateY(${-bob}px) scale(${dScale.toFixed(2)})`;
    });

    if (active && speechTimer <= 0 && npcs.length) {
      speechTimer = 4.2 + Math.random() * 3;
      const pick = npcs[Math.floor(Math.random() * npcs.length)];
      if (pick.bubbleTimer <= 0) {
        showBubble(pick, pool[Math.floor(Math.random() * pool.length)], 3.8);
      }
    }
  }

  return {
    init, setActive, setCallbacks, setMarket, applyTimeMode, setRain,
    updatePlayer, setDriving, setJoystick, updateLeaderboard,
    setCustomerSpeaking, celebrateSale, spawnFloatingText,
    getMarket: () => currentMarket,
  };
})();
