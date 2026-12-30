/* MY BUSINESS EMPIRE — Living Open-World Indian Markets Controller
 * Uses the user's REAL 7 character artworks & 6 Indian Market Districts!
 * Keeps ALL deterministic finance, voice STT/TTS, EN/HI/MR, 4P competition, Daily Gifts & King Trophy.
 */
(() => {
  const { API_BASE, PLAYER_ID_KEY } = window.MBE_CONFIG;
  const I18N = window.MBE_I18N;
  const AUDIO = window.MBE_AUDIO;
  const VOICE = window.MBE_VOICE;
  const DATA = window.MBE_WORLD_DATA;
  const MP = window.MBE_MULTIPLAYER;
  const getScene = () => window.MBE_SCENE;

  const META_KEY = "mbe_meta_v3";
  const STAGES = [
    { stage: 1, targetNW: 5000, title: "Starter Stall", icon: "🏪", unlock: "First Market Plot & Live AI Crowd" },
    { stage: 2, targetNW: 8000, title: "Chandni Chowk Unlocked!", icon: "🏮", unlock: "Expand to New Delhi Heritage Market" },
    { stage: 3, targetNW: 15000, title: "Zaveri Bazaar & Sports Car", icon: "🏎️", unlock: "Gold Market + Driveable Sports Car!" },
    { stage: 4, targetNW: 25000, title: "BKC Tech Promenade", icon: "💻", unlock: "Startup Hub + High-Budget VIPs" },
    { stage: 5, targetNW: 40000, title: "Dalal Street Tycoon", icon: "👑", unlock: "Mumbai Stock Market + 2× Deals!" },
  ];
  const DAILY_GIFTS = [
    { targetSales: 1200, prizeCash: 1000, giftId: "rew_sports_car", giftLabel: "🏎️ Sports Car + ₹1,000" },
    { targetSales: 1800, prizeCash: 1500, giftId: "rew_display_shelf", giftLabel: "🗄️ Display Shelf + ₹1,500" },
    { targetSales: 2500, prizeCash: 2000, giftId: "rew_shop_sign", giftLabel: "✨ LED Glow Sign + ₹2,000" },
    { targetSales: 3200, prizeCash: 2500, giftId: "rew_bicycle", giftLabel: "🚲 Delivery Bike + ₹2,500" },
  ];
  const FLEET_VEHICLES = [
    { id: "luxury_suv", name: "Royal Blue SUV", tag: "SUV • Gold Trim", img: "./assets/vehicles/veh_luxury_suv.png?v=5.1", horn: "Confident Twin Horn" },
    { id: "gold_sports", name: "Champagne Gold GT", tag: "Sports Coupe", img: "./assets/vehicles/veh_gold_sports.png?v=5.1", horn: "Sport Beep-Beep" },
    { id: "royal_sedan", name: "Imperial Navy Sedan", tag: "Luxury Saloon", img: "./assets/vehicles/veh_royal_sedan.png?v=5.1", horn: "Royal Dual-Chord" },
    { id: "premium_express", name: "Premium Express Van", tag: "Retro Supply Van", img: "./assets/vehicles/veh_premium_express.png?v=5.1", horn: "Vintage Van Horn" },
    { id: "solar_ev_van", name: "Solar EV Cargo Van", tag: "Electric • Solar Roof", img: "./assets/vehicles/veh_solar_ev_van.png?v=5.1", horn: "Futuristic EV Chime" },
    { id: "royal_auto", name: "Royal Gold Auto", tag: "Black & Gold 3-Wheeler", img: "./assets/vehicles/veh_royal_auto.png?v=5.1", horn: "Classic Pom-Pom" },
  ];

  function defaultMeta() {
    return {
      trophies: 0, dailySales: 0, dailyClaimed: false, highestStage: 1, giftedRewards: [],
      avatarId: "young_ceo", activeMarketId: "crawford_market",
      ownedMarkets: ["crawford_market"], activeVehicleId: "gold_sports",
      builtPlots: [], helpers: [],
      targetLevel: 1, shopSales: { hq_main: 0 },
    };
  }
  // 100 Escalating Kid-Friendly Sales Targets (each greater than the last — minimal text, visual prizes!)
  function getTargetInfo(lvl = 1) {
    const n = Math.max(1, Math.min(100, Number(lvl) || 1));
    const goal = Math.round((1000 * Math.pow(1.16, n - 1)) / 100) * 100;
    const prizeCash = Math.round((450 + n * 160) / 50) * 50;
    const icons = ["🎁", "🏆", "💎", "🚗", "👑", "🚀", "🌟", "🎯"];
    return { level: n, targetSales: goal, prizeCash, icon: icons[(n - 1) % icons.length], giftLabel: `${icons[(n - 1) % icons.length]} +₹${prizeCash.toLocaleString("en-IN")}` };
  }
  function addShopDailySale(shopKey, amount) {
    if (!state.meta.shopSales) state.meta.shopSales = {};
    state.meta.shopSales[shopKey] = (state.meta.shopSales[shopKey] || 0) + Math.round(amount);
    state.meta.dailySales = (state.meta.dailySales || 0) + Math.round(amount);
    saveMeta();
  }
  async function checkTargetProgress() {
    const curLvl = state.meta.targetLevel || 1;
    const cur = getTargetInfo(curLvl);
    if ((state.meta.dailySales || 0) >= cur.targetSales && curLvl <= 100) {
      if (!state.meta.celebratedTargets) state.meta.celebratedTargets = [];
      if (state.meta.celebratedTargets.includes(curLvl)) return;
      state.meta.celebratedTargets.push(curLvl);
      state.meta.targetLevel = Math.min(101, curLvl + 1);
      saveMeta();
      if (useLocalBackend && state.playerId) {
        try {
          await api("/wallet/tx", { method: "POST", body: JSON.stringify({ player_id: state.playerId, amount: cur.prizeCash, tx_type: "reward", profit_delta: cur.prizeCash, description: `Target #${cur.level} Complete!` }) });
        } catch (_) {}
      }
      // Subtle non-blocking cinema flash on the target pill (NO repeating full-screen modal!)
      AUDIO.playCashRegister();
      const card = $("daily-hud-card");
      if (card) { card.classList.remove("target-flash"); void card.offsetWidth; card.classList.add("target-flash"); }
      spawnFloatingCash(`+${fmt(cur.prizeCash)} 🎯#${cur.level}`);
      launchConfetti(28);
    }
  }

  function spawnFloatingCash(text) {
    const el = document.createElement("div");
    el.className = "fx-float-cash";
    el.textContent = text;
    el.style.left = `${44 + Math.random() * 14}%`;
    el.style.top = `${42 + Math.random() * 8}%`;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 1400);
  }

  function launchConfetti(count = 45) {
    const colors = ["#facc15", "#ff6b35", "#38bdf8", "#22c55e", "#ec4899", "#ffffff"];
    for (let i = 0; i < count; i++) {
      const p = document.createElement("span");
      p.className = "fx-confetti";
      p.style.left = `${5 + Math.random() * 90}vw`;
      p.style.background = colors[i % colors.length];
      p.style.animationDuration = `${1.4 + Math.random() * 1.4}s`;
      p.style.animationDelay = `${Math.random() * 0.25}s`;
      p.style.transform = `rotate(${Math.random() * 360}deg)`;
      document.body.appendChild(p);
      setTimeout(() => p.remove(), 3200);
    }
  }
  const SHOP_DESIGNS = [
    { id: "heritage", name: "Heritage Bazaar", icon: "🏛️", desc: "Sandstone & Royal Blue Awning" },
    { id: "modern",   name: "Modern Glass Cafe", icon: "🏢", desc: "Sky Blue Glass & Sleek Trim" },
    { id: "luxury",   name: "Luxury Boutique", icon: "✨", desc: "Midnight Black & Gold Crest" },
    { id: "megamart", name: "Mega Toy Mart", icon: "🎪", desc: "Vibrant Pink & Gold Canopy" },
  ];
  const BIZ_TYPES = [
    "🧸 Toy Shop", "🛒 Grocery Store", "🥐 Bakery & Cafe", "📱 Electronics Shop", "👗 Clothing Boutique",
  ];
  const HELPER_ROSTER = [
    { name: "Rohan", role: "Sales Helper", wage: 180, passive: 110, avatarId: "finance_wizard" },
    { name: "Priya", role: "Store Manager", wage: 280, passive: 195, avatarId: "young_ceo" },
    { name: "Amit", role: "Stock Clerk", wage: 150, passive: 85, avatarId: "stock_analyst" },
    { name: "Sneha", role: "Brand Host", wage: 220, passive: 145, avatarId: "fashion_designer" },
  ];
  function loadMeta() {
    try { return { ...defaultMeta(), ...(JSON.parse(localStorage.getItem(META_KEY) || "null") || {}) }; }
    catch (_) { return defaultMeta(); }
  }
  function saveMeta() { localStorage.setItem(META_KEY, JSON.stringify(state.meta)); }

  const state = {
    aiMode: "mock_dev",
    catalog: null,
    playerId: localStorage.getItem(PLAYER_ID_KEY) || null,
    game: null,
    meta: loadMeta(),
    leaderboard: [],
    mpMode: "rivals_ai",
    activeCustomer: null,
    negRound: 1,
    customerFinalized: false,
    lastCaption: "",
    wizardStep: 0,
    wizardDraft: {
      consent: true, guardian_name: "Parent", parent_pin: "1234",
      language_code: "en", age_band: "8-10", display_name: "Aarav",
      shop_name: "Empire Bazaar", avatarId: "young_ceo", marketId: "crawford_market",
    },
    timeMode: 0, rainOn: false, driving: false,
  };

  let useLocalBackend = Boolean(window.MBE_CONFIG.IS_STATIC_HOST);
  const $ = (id) => document.getElementById(id);
  const fmt = (v) => I18N.formatINR(v);
  const t = (k) => I18N.t(k);

  function toast(msg, kind = "info") {
    const el = document.createElement("div");
    el.className = `toast ${kind}`; el.textContent = msg;
    $("toast-container").appendChild(el);
    setTimeout(() => el.remove(), 3400);
  }

  function showCelebration(emoji, title, body, prizeText) {
    AUDIO.playLevelUp();
    launchConfetti(56);
    $("celeb-emoji").textContent = emoji;
    $("celeb-title").textContent = title;
    $("celeb-body").textContent = body;
    $("celeb-prize").textContent = prizeText;
    $("celebration-overlay").classList.remove("hidden");
  }

  async function api(path, opts = {}) {
    if (useLocalBackend && window.MBE_LOCAL_BACKEND) return window.MBE_LOCAL_BACKEND.handle(path, opts);
    try {
      const res = await fetch(`${API_BASE}${path}`, {
        headers: { "Content-Type": "application/json", ...(opts.headers || {}) }, ...opts,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const d = data.detail;
        throw new Error(typeof d === "object" && d?.message ? d.message : (d || `HTTP ${res.status}`));
      }
      return data;
    } catch (err) {
      if (path === "/health" && window.MBE_LOCAL_BACKEND) {
        useLocalBackend = true;
        return window.MBE_LOCAL_BACKEND.handle(path, opts);
      }
      throw err;
    }
  }

  const getTodayChallenge = () => DAILY_GIFTS[((state.game?.player.day_number || 1) - 1) % DAILY_GIFTS.length];
  const computeStage = (nw) => {
    let cur = state.meta.highestStage || 1;
    for (const s of STAGES) if (nw >= s.targetNW) cur = Math.max(cur, s.stage);
    return cur;
  };
  const getAllOwnedRewards = () => [...new Set([...(state.game?.owned_rewards || []), ...(state.meta.giftedRewards || [])])];

  function applyStaticTranslations() {
    document.querySelectorAll("[data-i18n]").forEach((el) => { el.textContent = t(el.getAttribute("data-i18n")); });
    const tl = document.querySelector(".splash-tagline"); if (tl) tl.textContent = t("app_tagline");
    const bn = $("btn-new-game"); if (bn) bn.textContent = t("start_new");
    const bc = $("btn-continue-game"); if (bc) bc.textContent = t("continue_game");
    const aiEl = $("hud-ai-badge");
    if (aiEl) aiEl.textContent = state.aiMode === "live_llm" ? "🤖 Live AI" : "🧪 Rule-Based";
    const sai = $("splash-ai-status");
    if (sai) sai.textContent = state.aiMode === "live_llm" ? "🤖 Live AI Mode" : "🧪 Dev Dialogue Mode (Rule-Based)";
  }

  function updateDailyAndRankHUD() {
    if (!state.game) return;
    const ch = getTargetInfo(state.meta.targetLevel || 1);
    const sales = state.meta.dailySales || 0;
    const titleEl = $("daily-title");
    if (titleEl) titleEl.textContent = `${ch.icon} #${ch.level}/100`;
    $("daily-progress-txt").textContent = `${fmt(sales)} / ${fmt(ch.targetSales)}`;
    $("daily-prog-fill").style.width = `${Math.min(100, Math.round((sales / ch.targetSales) * 100))}%`;
    $("daily-prize-lbl").textContent = ch.giftLabel;
    const you = state.leaderboard.find((x) => x.isYou);
    $("rank-mini-badge").textContent = you ? `${you.isKing ? "👑 " : ""}#${you.rank}` : "#1";
  }

  function pushMP(x = 50, y = 74, dir = 1) {
    if (!state.game) return;
    const av = DATA.getAvatar(state.meta.avatarId);
    const nw = Number(state.game.finance.net_worth || 5000);
    MP.publishState({
      id: state.playerId, name: state.game.player.display_name, shop_name: state.game.business.name,
      color: av.accent, avatarId: av.id, img: av.img, x, z: y, rot: dir,
      daily_sales: state.meta.dailySales || 0, net_worth: nw,
      trophies: state.meta.trophies || 0, stage: computeStage(nw),
    });
  }

  function updateHUD() {
    if (!state.game) return;
    const { player, business, finance, settings } = state.game;
    const mkt = DATA.getMarket(state.meta.activeMarketId);
    const av = DATA.getAvatar(state.meta.avatarId);
    I18N.setLang(player.language_code);
    $("hud-lang-select").value = player.language_code;
    $("hud-cash").textContent = fmt(finance.cash);
    $("hud-nw").textContent = fmt(finance.net_worth);
    $("hud-rep").textContent = `★ ${business.reputation_score}`;
    $("hud-trophies").textContent = state.meta.trophies || 0;

    const nw = Number(finance.net_worth || 5000);
    const stage = computeStage(nw);
    if (stage > (state.meta.highestStage || 1)) {
      state.meta.highestStage = stage; saveMeta();
      const sInfo = STAGES.find((x) => x.stage === stage);
      if (sInfo) showCelebration(sInfo.icon, `STAGE ${stage} UNLOCKED!`, sInfo.title, sInfo.unlock);
    }
    $("hud-stage").textContent = `S${stage}`;
    $("hud-market-chip").textContent = mkt.shortName;

    const owned = getAllOwnedRewards();
    const canDrive = stage >= 3 || owned.includes("rew_sports_car") || owned.includes("rew_car") || owned.includes("rew_scooter");
    $("btn-drive-toggle").classList.toggle("hidden", !canDrive);

    VOICE.setEnabled(settings.voice_enabled);
    AUDIO.setVolumes(settings.sound_volume, settings.music_volume);

    const sc = getScene();
    if (sc) {
      sc.localPlayerId = state.playerId;
      sc.updateAvatar({ img: av.img, accent: av.accent, shirt: av.accent, avatarId: av.id });
      sc.applyMarketTheme(mkt);
      sc.updateShopSign(business.name, `${mkt.shortName} • ${mkt.city}`);
      sc.setOwnedRewards(owned);
      sc.setStage(stage);
      if (sc.setPlayerVehicle && state.meta.activeVehicleId && sc.activeVehicleType !== state.meta.activeVehicleId) {
        sc.setPlayerVehicle(state.meta.activeVehicleId);
      }
      sc.setKingTrophyVisible((state.meta.trophies || 0) > 0);
      // Restore all built plot shops & hired helper NPCs in 3D!
      (state.meta.builtPlots || []).forEach((bp) => {
        if (sc.buildShopOnPlot) sc.buildShopOnPlot(bp.plotId, bp.designId, bp.name, bp.bizType);
      });
      (state.meta.helpers || []).forEach((h) => {
        if (sc.spawnHelperAtShop) sc.spawnHelperAtShop(h.shopKey, h.name, h.wage, h.x, h.z, h.avatarId);
      });
      sc.setQuality(settings.graphics_quality || "medium");
    }
    updateDailyAndRankHUD();
    pushMP();
    applyStaticTranslations();
  }

  async function refreshState() {
    if (!state.playerId) return;
    state.game = await api(`/players/${state.playerId}/state`);
    state.aiMode = state.game.ai_mode || state.aiMode;
    state.catalog = await api(`/catalog?lang=${state.game.player.language_code || "en"}`);
    updateHUD();
  }

  function openPanel(title, subtitle, html) {
    $("panel-title").textContent = title;
    $("panel-subtitle").textContent = subtitle || "";
    $("panel-body").innerHTML = html;
    $("panel-overlay").classList.remove("hidden");
  }
  const closePanel = () => $("panel-overlay").classList.add("hidden");

  async function toggleLandscape() {
    AUDIO.playPop();
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
        if (screen.orientation?.lock) await screen.orientation.lock("landscape").catch(() => {});
        toast("Landscape Fullscreen enabled!", "good");
      } else await document.exitFullscreen();
    } catch (_) { toast("Rotate your phone sideways for Landscape Mode!", "info"); }
  }

  // ---------- Startup ----------
  async function boot() {
    // Wait for ES module 3D scene to mount and hook clicks/sync
    let activeProximityRoute = null;
    const hookScene = setInterval(() => {
      const sc = getScene();
      if (sc) {
        sc.onBuildingClick = (route) => { AUDIO.playPop(); handleRoute(route); };
        sc.onMoveSync = (x, z, rot) => pushMP(x, z, rot);
        sc.onNavUpdate = (info) => {
          const p = $("nav-gps-pill");
          if (!p) return;
          if (info) { p.textContent = `🧭 ${info.dist}m → ${info.label}`; p.classList.remove("hidden"); }
          else p.classList.add("hidden");
        };
        sc.onNavArrive = (label) => {
          const p = $("nav-gps-pill"); if (p) p.classList.add("hidden");
          AUDIO.playBuy();
          toast(`🎉 Arrived at ${label}!`, "good");
        };
        sc.onProximity = (near) => {
          const cta = $("proximity-cta");
          if (!cta) return;
          if (near) {
            activeProximityRoute = near.id;
            cta.textContent = near.label;
            cta.classList.remove("hidden");
          } else {
            activeProximityRoute = null;
            cta.classList.add("hidden");
          }
        };
        if (state.game) updateHUD();
        clearInterval(hookScene);
      }
    }, 150);

    const pCta = $("proximity-cta");
    if (pCta) pCta.addEventListener("click", () => { if (activeProximityRoute) { AUDIO.playPop(); handleRoute(activeProximityRoute); } });

    // Passive income ticker for hired helpers (every 16s!) — updates per-shop sales & 100 targets!
    setInterval(async () => {
      if (!state.game || !state.playerId || !(state.meta.helpers || []).length) return;
      let earned = 0;
      state.meta.helpers.forEach((h) => {
        const gain = h.passive || 90;
        earned += gain;
        addShopDailySale(h.shopKey, gain);
      });
      if (earned > 0 && useLocalBackend) {
        try {
          await api("/wallet/tx", { method: "POST", body: JSON.stringify({ player_id: state.playerId, amount: earned, tx_type: "sale", profit_delta: earned, description: `Helpers sales (${state.meta.helpers.length})` }) });
          await checkTargetProgress();
          await refreshState();
          // Silent movie-like floating +₹ popup (no noisy repeating banner toast!)
          spawnFloatingCash(`👷 +${fmt(earned)}`);
        } catch (_) {}
      }
    }, 16000);

    try { const h = await api("/health"); state.aiMode = h.ai_mode || "mock_dev"; }
    catch (_) { useLocalBackend = true; }
    applyStaticTranslations();

    MP.init({
      callback: ({ mode, leaderboard }) => {
        state.mpMode = mode; state.leaderboard = leaderboard;
        updateDailyAndRankHUD();
        const sc = getScene();
        if (sc) sc.updateLeaderboardVisuals(leaderboard);
      },
    });

    if (state.playerId) {
      try { await refreshState(); $("btn-continue-game").classList.remove("hidden"); }
      catch (_) { localStorage.removeItem(PLAYER_ID_KEY); state.playerId = null; }
    }

    document.querySelectorAll("#splash-lang-row .lang-pill").forEach((b) => {
      b.addEventListener("click", () => {
        document.querySelectorAll("#splash-lang-row .lang-pill").forEach((x) => x.classList.remove("active"));
        b.classList.add("active");
        I18N.setLang(b.dataset.lang); state.wizardDraft.language_code = b.dataset.lang;
        applyStaticTranslations(); AUDIO.playPop();
      });
    });

    $("btn-new-game").addEventListener("click", () => { AUDIO.unlock(); VOICE.unlock(); AUDIO.playPop(); startOnboarding(); });
    $("btn-continue-game").addEventListener("click", () => { AUDIO.unlock(); VOICE.unlock(); AUDIO.playPop(); enterGame(); });
    $("celeb-ok").addEventListener("click", () => { $("celebration-overlay").classList.add("hidden"); AUDIO.playPop(); });
    $("panel-close").addEventListener("click", () => { AUDIO.playPop(); closePanel(); });
    $("btn-landscape").addEventListener("click", toggleLandscape);
    $("daily-hud-card").addEventListener("click", () => { AUDIO.playPop(); openTargetsLadderPanel(); });
    $("hud-trophy-pill").addEventListener("click", () => { AUDIO.playPop(); openCompetePanel(); });

    const droneBtn = $("btn-drone-toggle");
    if (droneBtn) {
      droneBtn.addEventListener("click", () => {
        const sc = getScene();
        if (!sc || !sc.setDroneMode) return;
        const on = sc.setDroneMode(!sc.droneMode);
        $("drone-banner")?.classList.toggle("hidden", !on);
        droneBtn.textContent = on ? "🚶 Exit Drone" : "🛸 Drone";
        if (on) {
          state.driving = false;
          $("btn-drive-toggle").textContent = "🚗 Drive";
          const dtb = $("btn-drive-thumb"); if (dtb) dtb.textContent = "🚗 Drive";
          toast("Drone Overview ON! Tap any glowing FOR SALE plot to negotiate & build!", "good");
        }
        AUDIO.playPop();
      });
    }
    const toggleDriveFn = () => {
      const sc = getScene();
      if (!sc) return;
      sc.ownsCar = true;
      if (sc.playerCar) sc.playerCar.visible = true;
      sc.setDroneMode && sc.setDroneMode(false);
      $("drone-banner")?.classList.add("hidden");
      if (droneBtn) droneBtn.textContent = "🛸 Drone";
      state.driving = sc.setDriving(!state.driving);
      const lbl = state.driving ? "🚶 Walk" : "🚗 Drive";
      $("btn-drive-toggle").textContent = lbl;
      const dtb = $("btn-drive-thumb"); if (dtb) dtb.textContent = lbl;
      AUDIO.playHorn(state.meta.activeVehicleId || "gold_sports");
      toast(state.driving ? "Driving your Royal Vehicle! Left thumb move, right thumb HORN!" : "Walking on foot.", "good");
    };
    const driveThumb = $("btn-drive-thumb");
    if (driveThumb) driveThumb.addEventListener("click", toggleDriveFn);
    const fleetBtn = $("btn-fleet-open");
    if (fleetBtn) fleetBtn.addEventListener("click", () => { AUDIO.unlock(); AUDIO.playPop(); openRewardsPanel(); });
    $("btn-drive-toggle").addEventListener("click", toggleDriveFn);
    const hornBtn = $("btn-horn");
    if (hornBtn) {
      hornBtn.addEventListener("click", () => {
        const sc = getScene();
        if (sc && sc.honkHorn) sc.honkHorn();
        else AUDIO.playHorn();
      });
    }

    $("hud-lang-select").addEventListener("change", async (e) => {
      I18N.setLang(e.target.value);
      if (state.playerId) {
        await api(`/players/${state.playerId}/settings`, { method: "PUT", body: JSON.stringify({ language_code: e.target.value }) });
        await refreshState();
      }
    });

    $("btn-time-toggle").addEventListener("click", () => {
      state.timeMode = (state.timeMode + 1) % 3;
      $("btn-time-toggle").textContent = ["☀️", "🌅", "🌙"][state.timeMode];
      if (getScene()) getScene().applyTimeMode(state.timeMode); AUDIO.playPop();
    });
    $("btn-weather-toggle").addEventListener("click", () => {
      state.rainOn = !state.rainOn;
      $("btn-weather-toggle").textContent = state.rainOn ? "🌧️" : "🌦️";
      if (getScene()) getScene().setRain(state.rainOn); AUDIO.playPop();
    });
    $("customer-callout").addEventListener("click", () => openTalkMode(false));

    $("wiz-back").addEventListener("click", () => {
      AUDIO.playPop();
      if (state.wizardStep === 0) { $("onboarding-screen").classList.add("hidden"); $("splash-screen").classList.remove("hidden"); }
      else { state.wizardStep--; renderWizard(); }
    });
    $("wiz-next").addEventListener("click", async () => {
      AUDIO.playPop();
      if (!captureWizardStep()) return;
      if (state.wizardStep < 3) { state.wizardStep++; renderWizard(); }
      else await finishOnboarding();
    });

    // Talking HUD controls
    $("talk-close").addEventListener("click", exitTalkMode);
    $("talk-type-toggle").addEventListener("click", () => $("talk-type-row").classList.toggle("hidden"));
    const replayBtn = $("talk-replay-btn");
    if (replayBtn) {
      replayBtn.addEventListener("click", () => {
        VOICE.unlock();
        if (state.activeCustomer && state.lastCaption) {
          speakWithPortrait(state.lastCaption, state.activeCustomer.avatar.pitch, state.activeCustomer.avatar.rate);
        }
      });
    }
    $("talk-mic-btn").addEventListener("click", () => {
      VOICE.unlock();
      const btn = $("talk-mic-btn");
      VOICE.startListening({
        locale: I18N.getLocale(),
        onState: (on) => { btn.classList.toggle("listening", on); btn.textContent = on ? "🔴 Listening..." : "🎤 Speak"; },
        onInterim: (txt) => { $("talk-caption").textContent = `🎤 "${txt}..."`; },
        onResult: (txt) => { $("talk-msg-input").value = txt; sendTalkTurn(txt, null); },
        onError: () => toast("Mic unavailable — tap a spoken chip or ⌨️!", "warn"),
      });
    });
    $("talk-counter-btn").addEventListener("click", () => {
      const num = Number($("talk-offer-input").value);
      if (num > 0) sendTalkTurn(`I can offer ${fmt(num)} each.`, num);
    });
    $("talk-accept-btn").addEventListener("click", () => {
      if (state.activeCustomer) completeSale(Number(state.activeCustomer.opening_offer_unit), 8);
    });
    $("talk-send-btn").addEventListener("click", () => {
      const msg = $("talk-msg-input").value.trim();
      if (msg) { $("talk-msg-input").value = ""; sendTalkTurn(msg, null); }
    });
    $("talk-offer-input").addEventListener("input", updateTalkProfitPill);

    document.querySelectorAll(".hud-dock .dock-btn").forEach((b) => b.addEventListener("click", () => { AUDIO.playPop(); handleRoute(b.dataset.panel); }));
    setupJoystick();
  }

  function openTargetsLadderPanel() {
    const lvl = state.meta.targetLevel || 1;
    const sales = state.meta.dailySales || 0;
    const ss = state.meta.shopSales || {};
    const plots = state.meta.builtPlots || [];
    const shopRows = [
      { name: `🏪 ${state.game.business.name}`, val: ss.hq_main || 0 },
      ...plots.map((bp) => ({ name: `🏬 ${bp.name}`, val: ss[bp.plotId] || 0 })),
    ];
    const start = Math.max(1, lvl - 2);
    const end = Math.min(100, start + 19);
    const cards = [];
    for (let i = start; i <= end; i++) {
      const tInfo = getTargetInfo(i);
      const done = i < lvl;
      const active = i === lvl;
      const pct = active ? Math.min(100, Math.round((sales / tInfo.targetSales) * 100)) : (done ? 100 : 0);
      cards.push(`<div class="sub-card" style="text-align:center;border:2px solid ${done ? "#16a34a" : active ? "#f59e0b" : "var(--border)"};background:${done ? "#f0fdf4" : active ? "#fffbeb" : "#fff"};padding:8px;">
        <div style="font-size:16px;">${done ? "✅" : tInfo.icon} <strong>#${i}</strong></div>
        <div style="font-size:12px;font-weight:800;">${fmt(tInfo.targetSales)}</div>
        <div class="muted" style="font-size:10px;">+${fmt(tInfo.prizeCash)}</div>
        <div class="prog-bar mini" style="margin-top:4px;"><div class="prog-fill ${done ? "" : "orange"}" style="width:${pct}%"></div></div>
      </div>`);
    }
    openPanel(`🎯 100 Sales Targets (#${lvl}/100)`, `Today All Shops: ${fmt(sales)}`, `
      <div class="grid-3" style="margin-bottom:10px;">
        ${shopRows.map((sr) => `<div class="kpi-card"><div class="lbl">${sr.name}</div><div class="val positive">${fmt(sr.val)}</div></div>`).join("")}
      </div>
      <div class="grid-4">${cards.join("")}</div>`);
  }

  function startDriveGPS(x, z, label) {
    const sc = getScene();
    if (!sc) return;
    closePanel();
    sc.setNavTarget(x, z, label, true);
    state.driving = true;
    $("btn-drive-toggle").textContent = "🚶 Walk";
    const dtb = $("btn-drive-thumb"); if (dtb) dtb.textContent = "🚶 Walk";
    $("drone-banner")?.classList.add("hidden");
    const db = $("btn-drone-toggle"); if (db) db.textContent = "🛸 Drone";
    AUDIO.playHorn(state.meta.activeVehicleId || "gold_sports");
    toast(`🧭 Follow the glowing line to ${label}!`, "good");
  }

  function handleRoute(r) {
    if (r === "customer") openTalkMode(true);
    else if (r === "myshops") openMyShopsPanel();
    else if (r === "airport") openFlightPanel();
    else if (r && r.startsWith("plot:")) openPlotBuilder(r.slice(5));
    else if (r === "map") openMarketMapPanel();
    else if (r === "compete") openCompetePanel();
    else if (r === "suppliers") openSuppliersPanel();
    else if (r === "shop") openShopPanel();
    else if (r === "finances") openFinancePanel();
    else if (r === "academy") openAcademyPanel();
    else if (r === "rewards") openRewardsPanel();
    else if (r === "stages") openStagesPanel();
    else if (r === "more") openMoreMenu();
  }

  function flyToTarget(title, sub, onArrive) {
    const ov = $("flight-overlay");
    $("flight-title").textContent = title;
    $("flight-sub").textContent = sub;
    ov.classList.remove("hidden");
    AUDIO.playLevelUp();
    setTimeout(() => {
      ov.classList.add("hidden");
      if (onArrive) onArrive();
    }, 1250);
  }

  function openFlightPanel() {
    const plots = state.meta.builtPlots || [];
    const markets = (state.meta.ownedMarkets || []).map((id) => DATA.getMarket(id));
    openPanel("✈️ Empire Airways — Private Jet", "Fly directly to your old shop, new market branches, or wholesale hub!", `
      <div class="grid-2">
        <div class="sub-card"><h4>🏪 Main HQ Shop</h4><div class="muted">Crawford Plaza Center</div><button class="btn btn-primary btn-sm" data-fly="0,2.1,Main HQ Shop">✈️ Fly Now</button></div>
        <div class="sub-card"><h4>🚚 Wholesale Supplier Hub</h4><div class="muted">Negotiate Bulk Stock</div><button class="btn btn-secondary btn-sm" data-fly="-38,-0.2,Wholesale Hub">✈️ Fly Now</button></div>
        ${markets.map((m) => `<div class="sub-card"><h4>📍 ${m.shortName}</h4><div class="muted">${m.city} • ${m.priceMult}× Prices</div><button class="btn btn-success btn-sm" data-flymkt="${m.id}">✈️ Fly to Market</button></div>`).join("")}
        ${plots.map((bp) => `<div class="sub-card"><h4>🏬 ${bp.name}</h4><div class="muted">${bp.bizType}</div><button class="btn btn-primary btn-sm" data-fly="${bp.x},${bp.z + 4.5},${bp.name}">✈️ Fly to Shop</button></div>`).join("")}
      </div>`);
    document.querySelectorAll("[data-fly]").forEach((b) => b.addEventListener("click", () => {
      const [fx, fz, name] = b.dataset.fly.split(",");
      closePanel();
      flyToTarget(`Flying to ${name}...`, "Empire Airways Private Jet", () => {
        getScene()?.teleportTo(Number(fx), Number(fz));
        $("drone-banner")?.classList.add("hidden");
        toast(`Arrived at ${name}!`, "good");
      });
    }));
    document.querySelectorAll("[data-flymkt]").forEach((b) => b.addEventListener("click", () => {
      const m = DATA.getMarket(b.dataset.flymkt);
      closePanel();
      flyToTarget(`Flying to ${m.shortName}...`, m.city, () => {
        state.meta.activeMarketId = m.id; saveMeta();
        getScene()?.teleportTo(0, 2.1);
        updateHUD();
        toast(`Welcome to ${m.shortName}!`, "good");
      });
    }));
  }

  function openPlotBuilder(plotId) {
    const plots = window.MBE_WORLD_PLOTS || [];
    const plot = plots.find((p) => p.id === plotId);
    if (!plot) return;
    if ((state.meta.builtPlots || []).some((bp) => bp.plotId === plotId)) { openMyShopsPanel(); return; }
    let currentAsk = plot.askPrice;
    let chosenDesign = "heritage";
    let chosenBiz = BIZ_TYPES[0];
    let negMsg = `Welcome! ${plot.name} has ${plot.traffic}. Asking ${fmt(currentAsk)}. Make an offer!`;
    const render = () => {
      openPanel(`🏗️ Buy & Build: ${plot.name}`, `${plot.traffic} • Passive Bonus ${plot.bonus} • Your Cash: ${fmt(state.game.finance.cash)}`, `
        <div class="sub-card" style="display:flex;gap:12px;align-items:center;background:#fffbeb;border:2px solid #f59e0b;margin-bottom:10px;">
          <img src="./assets/art/char_realestate_tycoon.jpg" alt="Real Estate Tycoon" style="width:62px;height:62px;border-radius:14px;object-fit:cover;object-position:top;" />
          <div>
            <strong>Real Estate Tycoon (Broker)</strong>
            <div id="plot-neg-msg" style="font-size:13px;font-weight:700;color:#78350f;">"${negMsg}"</div>
          </div>
        </div>
        <div style="display:flex;gap:8px;align-items:center;margin-bottom:10px;flex-wrap:wrap;">
          <button id="btn-plot-mic" class="mic-btn">🎤 Speak Offer</button>
          <button type="button" class="quick-say-btn" data-po="${Math.round(currentAsk * 0.9)}">-10%</button>
          <button type="button" class="quick-say-btn" data-po="${Math.round(currentAsk * 0.8)}">-20%</button>
          <input id="plot-offer-in" type="number" class="input" style="max-width:110px;" value="${Math.round(currentAsk * 0.9)}" />
          <button id="btn-plot-neg" class="btn btn-secondary btn-sm">🗣️ Offer</button>
          <span class="mini-pill">${fmt(currentAsk)}</span>
        </div>
        <div class="field"><label>New Shop Name</label><input id="plot-shop-name" class="input" value="${plot.name.split(" ")[0]} Mart" /></div>
        <div class="field"><label>Business Type</label><select id="plot-biz" class="select">${BIZ_TYPES.map((t) => `<option ${t === chosenBiz ? "selected" : ""}>${t}</option>`).join("")}</select></div>
        <h4 style="margin:8px 0 6px;">Choose Shop Design</h4>
        <div class="grid-4" style="margin-bottom:12px;">
          ${SHOP_DESIGNS.map((d) => `<button type="button" class="sub-card" data-pd="${d.id}" style="cursor:pointer;text-align:center;border:2px solid ${chosenDesign === d.id ? "#ff6b35" : "var(--border)"}"><div style="font-size:22px;">${d.icon}</div><strong style="font-size:11px;">${d.name}</strong><div class="muted" style="font-size:10px;">${d.desc}</div></button>`).join("")}
        </div>
        <button id="btn-plot-buy" class="btn btn-success btn-lg" style="width:100%;">🏗️ Pay ${fmt(currentAsk)} &amp; Build Shop Now!</button>`);
      document.querySelectorAll("[data-pd]").forEach((b) => b.addEventListener("click", () => {
        chosenDesign = b.dataset.pd;
        chosenBiz = $("plot-biz")?.value || chosenBiz;
        render();
      }));
      const runPlotOffer = (offerVal) => {
        const offer = Math.round(Number(offerVal || 0));
        if (offer <= 0) return;
        if (offer >= currentAsk) {
          currentAsk = offer;
          negMsg = `Deal! ${fmt(currentAsk)} works!`;
        } else if (offer >= plot.minPrice) {
          currentAsk = offer;
          negMsg = `Smart deal! ${fmt(currentAsk)} accepted!`;
        } else {
          const counter = Math.round((plot.minPrice + currentAsk) / 2);
          currentAsk = counter;
          negMsg = `Best price: ${fmt(counter)}.`;
        }
        VOICE.speak(negMsg, I18N.getLocale(), 0.96, 1.0);
        render();
      };
      $("btn-plot-neg").addEventListener("click", () => runPlotOffer($("plot-offer-in").value));
      document.querySelectorAll("[data-po]").forEach((b) => b.addEventListener("click", () => runPlotOffer(b.dataset.po)));
      $("btn-plot-mic")?.addEventListener("click", () => {
        VOICE.unlock();
        VOICE.startListening({
          locale: I18N.getLocale(),
          onState: (on) => { const mb = $("btn-plot-mic"); if (mb) { mb.classList.toggle("listening", on); mb.textContent = on ? "🔴 Listening..." : "🎤 Speak Offer"; } },
          onResult: (txt) => {
            const m = txt.replace(/,/g, "").match(/\d+/);
            if (m) runPlotOffer(Number(m[0]));
            else runPlotOffer(Math.round(currentAsk * 0.88));
          },
          onError: () => toast("Tap -10% or -20%!", "warn"),
        });
      });
      $("btn-plot-buy").addEventListener("click", async () => {
        const sName = ($("plot-shop-name")?.value || "My Shop").trim();
        const bType = $("plot-biz")?.value || chosenBiz;
        try {
          if (useLocalBackend) {
            await api("/wallet/tx", { method: "POST", body: JSON.stringify({ player_id: state.playerId, amount: -currentAsk, tx_type: "property", profit_delta: 0, description: `Bought plot & built: ${sName}` }) });
          }
          state.meta.builtPlots = [...(state.meta.builtPlots || []), { plotId: plot.id, name: sName, designId: chosenDesign, bizType: bType, paidPrice: currentAsk, x: plot.x, z: plot.z }];
          saveMeta();
          getScene()?.buildShopOnPlot(plot.id, chosenDesign, sName, bType);
          getScene()?.setDroneMode(false);
          $("drone-banner")?.classList.add("hidden");
          const db = $("btn-drone-toggle"); if (db) db.textContent = "🛸 Drone";
          closePanel();
          await refreshState();
          showCelebration("🏗️", "NEW SHOP BUILT!", `${sName} (${bType}) is now open at ${plot.name}!`, `Paid ${fmt(currentAsk)} • Hire a Helper in 🏢 Shops!`);
        } catch (err) { AUDIO.playSad(); toast(err.message, "bad"); }
      });
    };
    VOICE.speak(negMsg, I18N.getLocale(), 0.96, 1.0);
    render();
  }

  function openMyShopsPanel() {
    const plots = state.meta.builtPlots || [];
    const helpers = state.meta.helpers || [];
    const allShops = [
      { key: "hq_main", name: state.game.business.name, biz: "Main HQ Toy Shop", x: 0, z: 2.1, hx: 3.1, hz: 1.4 },
      ...plots.map((bp) => ({ key: bp.plotId, name: bp.name, biz: bp.bizType, x: bp.x, z: bp.z + 4.5, hx: bp.x + 2.9, hz: bp.z + 2.2 })),
    ];
    openPanel("🏢 My Shops, Staff Helpers & Jets", `Shops: ${allShops.length} • Helpers: ${helpers.length} • Daily Wage: ${fmt(helpers.reduce((a, h) => a + h.wage, 0))}/day`, `
      <div style="display:flex;gap:8px;margin-bottom:10px;flex-wrap:wrap;">
        <button id="ms-drone" class="btn btn-secondary btn-sm">🛸 Open Drone View (Buy New Plot)</button>
        <button id="ms-fly" class="btn btn-primary btn-sm">✈️ Private Jet Travel</button>
      </div>
      <div class="grid-2">${allShops.map((s) => {
        const hired = helpers.find((h) => h.shopKey === s.key);
        return `<div class="sub-card">
          <div style="display:flex;justify-content:space-between;align-items:center;"><h4>🏬 ${s.name}</h4><span class="mini-pill">${fmt((state.meta.shopSales || {})[s.key] || 0)}</span></div>
          <div class="muted" style="margin-bottom:6px;">${s.biz}</div>
          ${hired
            ? `<div style="background:#dcfce7;padding:6px 8px;border-radius:10px;font-size:12px;font-weight:700;margin-bottom:6px;">👷 ${hired.name} (${hired.role}) • ${fmt(hired.wage)}/day • +${fmt(hired.passive)}/16s</div>`
            : `<div style="display:flex;gap:4px;flex-wrap:wrap;margin-bottom:6px;">${HELPER_ROSTER.slice(0, 2).map((hr) => `<button class="btn btn-success btn-sm" data-hire="${s.key}|${s.name}|${hr.name}|${hr.role}|${hr.wage}|${hr.passive}|${hr.avatarId}|${s.hx}|${s.hz}">👷 Hire ${hr.name} (${fmt(hr.wage)}/d)</button>`).join("")}</div>`
          }
          <div style="display:flex;gap:6px;">
            <button class="btn btn-ghost btn-sm" data-vis="${s.x},${s.z}">🚗 Go There</button>
            <button class="btn btn-secondary btn-sm" data-jet="${s.x},${s.z},${s.name}">✈️ Fly</button>
          </div>
        </div>`;
      }).join("")}</div>`);
    $("ms-drone").addEventListener("click", () => { closePanel(); $("btn-drone-toggle")?.click(); });
    $("ms-fly").addEventListener("click", () => openFlightPanel());
    document.querySelectorAll("[data-vis]").forEach((b) => b.addEventListener("click", () => {
      const [vx, vz] = b.dataset.vis.split(",").map(Number);
      startDriveGPS(vx, vz, "Your Shop");
    }));
    document.querySelectorAll("[data-jet]").forEach((b) => b.addEventListener("click", () => {
      const [vx, vz, nm] = b.dataset.jet.split(",");
      closePanel(); flyToTarget(`Flying to ${nm}...`, "Empire Airways", () => getScene()?.teleportTo(Number(vx), Number(vz)));
    }));
    document.querySelectorAll("[data-hire]").forEach((b) => b.addEventListener("click", () => {
      const [shopKey, shopName, name, role, wage, passive, avatarId, hx, hz] = b.dataset.hire.split("|");
      state.meta.helpers = [...(state.meta.helpers || []), { shopKey, shopName, name, role, wage: Number(wage), passive: Number(passive), avatarId, x: Number(hx), z: Number(hz) }];
      saveMeta();
      getScene()?.spawnHelperAtShop(shopKey, name, Number(wage), Number(hx), Number(hz), avatarId);
      AUDIO.playLevelUp();
      toast(`Hired ${name} for ${shopName}! Wage ${fmt(wage)}/day.`, "good");
      openMyShopsPanel();
    }));
  }

  function setupJoystick() {
    const zone = $("joystick-zone"), knob = $("joystick-knob");
    let active = false; const maxR = 24;
    function upd(cx, cy) {
      const r = zone.getBoundingClientRect();
      let dx = cx - (r.left + r.width / 2), dy = cy - (r.top + r.height / 2);
      const d = Math.hypot(dx, dy);
      if (d > maxR) { dx = (dx / d) * maxR; dy = (dy / d) * maxR; }
      knob.style.transform = `translate(${dx}px,${dy}px)`;
      if (getScene()) getScene().setJoystick(dx / maxR, dy / maxR);
    }
    zone.addEventListener("pointerdown", (e) => { active = true; zone.setPointerCapture(e.pointerId); upd(e.clientX, e.clientY); });
    zone.addEventListener("pointermove", (e) => { if (active) upd(e.clientX, e.clientY); });
    zone.addEventListener("pointerup", () => { active = false; knob.style.transform = "translate(0,0)"; if (getScene()) getScene().setJoystick(0, 0); });
  }

  // ---------- 4-Step Onboarding (Consent -> Language -> Pick REAL Character -> Pick Market on Map!) ----------
  function startOnboarding() {
    state.wizardStep = 0;
    $("splash-screen").classList.add("hidden");
    $("onboarding-screen").classList.remove("hidden");
    renderWizard();
  }

  function renderWizard() {
    $("wizard-dots").innerHTML = [0, 1, 2, 3].map((i) => `<span class="wiz-dot ${i === state.wizardStep ? "active" : ""}"></span>`).join("");
    const d = state.wizardDraft;
    $("wiz-next").textContent = state.wizardStep === 3 ? "Open My Shop! 🚀" : "Next →";
    const body = $("wizard-body");

    if (state.wizardStep === 0) {
      body.innerHTML = `
        <h2 style="margin:0 0 6px;">🛡️ ${t("consent_title")}</h2>
        <p class="muted">${t("consent_desc")}</p>
        <div class="field" style="margin-top:10px;"><label>Guardian Name</label><input id="w-guardian" class="input" value="${d.guardian_name}" /></div>
        <div class="field"><label>Parent PIN (4–12 chars)</label><input id="w-pin" type="password" class="input" value="${d.parent_pin}" /></div>
        <label style="display:flex;gap:8px;align-items:center;font-size:12px;font-weight:700;background:#f0fdf4;padding:9px;border-radius:10px;">
          <input id="w-consent" type="checkbox" ${d.consent ? "checked" : ""} /><span>${t("consent_check")}</span>
        </label>`;
    } else if (state.wizardStep === 1) {
      body.innerHTML = `
        <h2 style="margin:0 0 6px;">🌍 Language & Difficulty</h2>
        <div class="chip-row" style="margin-top:10px;">
          ${[["en", "English"], ["hi", "हिन्दी"], ["mr", "मराठी"]].map(([c, l]) => `<button type="button" class="lang-pill ${d.language_code === c ? "active" : ""}" data-wl="${c}">${l}</button>`).join("")}
        </div>
        <div class="grid-3">
          ${[["8-10", "Ages 8–10", "Easy talks & guides"], ["11-13", "Ages 11–13", "Margins & bargaining"], ["14-16", "Ages 14–16", "ROI & multi-market"]].map(([b, ti, de]) => `
            <button type="button" class="sub-card" style="text-align:left;cursor:pointer;border:2px solid ${d.age_band === b ? "#ff6b35" : "var(--border)"}" data-wa="${b}"><h4>${ti}</h4><div class="muted">${de}</div></button>`).join("")}
        </div>`;
      body.querySelectorAll("[data-wl]").forEach((b) => b.addEventListener("click", () => { d.language_code = b.dataset.wl; I18N.setLang(d.language_code); renderWizard(); }));
      body.querySelectorAll("[data-wa]").forEach((b) => b.addEventListener("click", () => { d.age_band = b.dataset.wa; renderWizard(); }));
    } else if (state.wizardStep === 2) {
      body.innerHTML = `
        <h2 style="margin:0 0 6px;">🧑 Pick Your Real Character!</h2>
        <div class="grid-2" style="margin-bottom:8px;">
          <div class="field" style="margin:0;"><label>Your Name</label><input id="w-name" class="input" value="${d.display_name}" /></div>
          <div class="field" style="margin:0;"><label>Your Shop Name</label><input id="w-shop" class="input" value="${d.shop_name}" /></div>
        </div>
        <div class="avatar-grid">
          ${DATA.AVATARS.map((a) => `
            <button type="button" class="avatar-choice ${d.avatarId === a.id ? "active" : ""}" data-av="${a.id}">
              <img src="${a.img}" alt="${a.name}" />
              <strong>${a.name}</strong>
              <span>${a.perk}</span>
            </button>`).join("")}
        </div>`;
      body.querySelectorAll("[data-av]").forEach((b) => b.addEventListener("click", () => {
        d.display_name = $("w-name")?.value || d.display_name;
        d.shop_name = $("w-shop")?.value || d.shop_name;
        d.avatarId = b.dataset.av; renderWizard();
      }));
    } else {
      const selMkt = DATA.getMarket(d.marketId);
      body.innerHTML = `
        <h2 style="margin:0 0 6px;">🗺️ Choose Your Starting Market!</h2>
        <p class="muted" style="margin:0 0 8px;">Start free in <strong>Crawford Market</strong> or <strong>Linking Road</strong>. Grow your Net Worth to unlock Delhi Gold Market, Chandni Chowk, BKC &amp; Dalal Street!</p>
        <div class="india-map-wrap">
          <span class="map-land-label" style="top:8%;left:10%;">North India • New Delhi</span>
          <span class="map-land-label" style="top:86%;left:36%;">West India • Mumbai</span>
          ${DATA.MARKETS.map((m) => {
            const free = m.unlockNW === 0;
            return `<button type="button" class="map-pin ${free ? "unlocked" : "locked"} ${d.marketId === m.id ? "active" : ""}" style="left:${m.mapX}%;top:${m.mapY}%;" data-wmkt="${m.id}" ${free ? "" : "disabled"}>
              ${free ? "📍" : "🔒"} ${m.shortName}
            </button>`;
          }).join("")}
        </div>
        <div class="sub-card" style="display:flex;gap:12px;align-items:center;">
          <img src="${selMkt.img}" alt="${selMkt.name}" style="width:96px;height:64px;border-radius:10px;object-fit:cover;" />
          <div>
            <h4 style="margin:0;">${selMkt.name} (${selMkt.city})</h4>
            <div class="muted">${selMkt.specialty} • ${selMkt.peakHours}</div>
          </div>
        </div>`;
      body.querySelectorAll("[data-wmkt]").forEach((b) => b.addEventListener("click", () => {
        d.marketId = b.dataset.wmkt; renderWizard();
      }));
    }
  }

  function captureWizardStep() {
    const d = state.wizardDraft;
    if (state.wizardStep === 0) {
      d.guardian_name = ($("w-guardian")?.value || "Parent").trim();
      d.parent_pin = ($("w-pin")?.value || "").trim();
      d.consent = Boolean($("w-consent")?.checked);
      if (!d.consent) { toast("Parent consent required.", "bad"); return false; }
      if (d.parent_pin.length < 4) { toast("PIN min 4 chars.", "bad"); return false; }
    } else if (state.wizardStep === 2) {
      d.display_name = ($("w-name")?.value || "").trim();
      d.shop_name = ($("w-shop")?.value || "").trim();
      if (d.display_name.length < 2 || d.shop_name.length < 2) { toast("Enter valid names.", "bad"); return false; }
    }
    return true;
  }

  async function finishOnboarding() {
    const d = state.wizardDraft;
    const av = DATA.getAvatar(d.avatarId);
    try {
      const created = await api("/players", {
        method: "POST",
        body: JSON.stringify({
          display_name: d.display_name, language_code: d.language_code, age_band: d.age_band,
          shop_name: d.shop_name, parent_consent: d.consent, guardian_name: d.guardian_name,
          parent_pin: d.parent_pin, tutorial_skipped: true,
          avatar_config: { shirt: av.accent, jacket: av.jacket, avatarId: d.avatarId },
        }),
      });
      state.playerId = created.player.id;
      localStorage.setItem(PLAYER_ID_KEY, state.playerId);
      state.meta = {
        ...defaultMeta(),
        avatarId: d.avatarId,
        activeMarketId: d.marketId,
        ownedMarkets: [d.marketId],
      };
      saveMeta();
      state.game = created;
      state.catalog = await api(`/catalog?lang=${d.language_code}`);
      AUDIO.playLevelUp();
      enterGame();
      toast(`Welcome to ${DATA.getMarket(d.marketId).shortName}!`, "good");
    } catch (err) { toast(err.message, "bad"); }
  }

  function enterGame() {
    $("splash-screen").classList.add("hidden");
    $("onboarding-screen").classList.add("hidden");
    $("game-hud").classList.remove("hidden");
    if (getScene()) getScene().setOrbitMode(false);
    const av = DATA.getAvatar(state.meta.avatarId);
    MP.joinRoom("EMPIRE", {
      id: state.playerId, name: state.game.player.display_name, shop_name: state.game.business.name,
      color: av.accent, avatarId: av.id, img: av.img, x: 50, z: 74, rot: 1,
      daily_sales: state.meta.dailySales || 0, net_worth: Number(state.game.finance.net_worth || 5000),
      trophies: state.meta.trophies || 0, stage: computeStage(Number(state.game.finance.net_worth || 5000)),
    });
    updateHUD();
    spawnBackgroundCustomer();
  }

  // ---------- Interactive Mumbai & New Delhi Market Map (Expand After ₹X!) ----------
  function openMarketMapPanel() {
    const nw = Number(state.game.finance.net_worth || 5000);
    const cash = Number(state.game.finance.cash || 0);
    openPanel(
      "🗺️ India Business Market Map",
      `Net Worth: ${fmt(nw)} • Owned Markets: ${state.meta.ownedMarkets.length} / ${DATA.MARKETS.length}`,
      `
        <div class="india-map-wrap">
          <span class="map-land-label" style="top:8%;left:10%;">North India • New Delhi</span>
          <span class="map-land-label" style="top:86%;left:36%;">West India • Mumbai</span>
          ${DATA.MARKETS.map((m) => {
            const owned = state.meta.ownedMarkets.includes(m.id);
            const active = state.meta.activeMarketId === m.id;
            return `<button type="button" class="map-pin ${owned ? "unlocked" : "locked"} ${active ? "active" : ""}" style="left:${m.mapX}%;top:${m.mapY}%;" data-mnav="${m.id}">
              ${owned ? (active ? "★" : "📍") : "🔒"} ${m.shortName}
            </button>`;
          }).join("")}
        </div>
        <div class="market-grid">
          ${DATA.MARKETS.map((m) => {
            const owned = state.meta.ownedMarkets.includes(m.id);
            const active = state.meta.activeMarketId === m.id;
            const eligible = nw >= m.unlockNW;
            return `
              <div class="market-card ${active ? "active" : ""}">
                <img src="${m.img}" alt="${m.name}" />
                <div class="market-card-body">
                  <strong>${m.shortName} <span class="muted">(${m.city})</span></strong>
                  <div class="muted">${m.specialty}</div>
                  <div style="font-size:11px;font-weight:800;color:#15803d;">${m.priceMult}× Prices • +${fmt(m.branchIncome)}/day branch</div>
                  <div style="margin-top:auto;padding-top:6px;">
                    ${owned
                      ? (active ? `<span class="mini-pill">✓ You Are Here</span>` : `<button class="btn btn-secondary btn-sm" data-travel="${m.id}">Visit Plaza →</button>`)
                      : eligible
                        ? `<button class="btn btn-primary btn-sm" data-expand="${m.id}" ${cash < m.expandCost ? "disabled" : ""}>Expand (${fmt(m.expandCost)})</button>`
                        : `<span class="muted">🔒 Reach ${fmt(m.unlockNW)} Net Worth</span>`}
                  </div>
                </div>
              </div>`;
          }).join("")}
        </div>
      `
    );

    document.querySelectorAll("[data-mnav]").forEach((b) => b.addEventListener("click", () => {
      const id = b.dataset.mnav;
      if (state.meta.ownedMarkets.includes(id)) {
        state.meta.activeMarketId = id; saveMeta();
        if (getScene()) getScene().applyMarketTheme(DATA.getMarket(id)); updateHUD(); closePanel();
        toast(`Arrived at ${DATA.getMarket(id).shortName}!`, "good");
      } else {
        const m = DATA.getMarket(id);
        toast(`Reach ${fmt(m.unlockNW)} Net Worth to expand into ${m.shortName}!`, "warn");
      }
    }));

    document.querySelectorAll("[data-travel]").forEach((b) => b.addEventListener("click", () => {
      state.meta.activeMarketId = b.dataset.travel; saveMeta();
      if (getScene()) getScene().applyMarketTheme(DATA.getMarket(b.dataset.travel)); updateHUD(); closePanel();
      toast(`Welcome to ${DATA.getMarket(b.dataset.travel).shortName}!`, "good");
    }));

    document.querySelectorAll("[data-expand]").forEach((b) => b.addEventListener("click", () => {
      const m = DATA.getMarket(b.dataset.expand);
      state.meta.ownedMarkets.push(m.id);
      state.meta.activeMarketId = m.id;
      saveMeta();
      AUDIO.playLevelUp();
      closePanel();
      showCelebration("🏙️", `EXPANDED TO ${m.shortName.toUpperCase()}!`, m.eventName, `All deals here earn ${m.priceMult}× price value!`);
      updateHUD();
    }));
  }

  // ---------- Face-to-Face REAL Character Talking Negotiation ----------
  async function spawnBackgroundCustomer(preferredAvatar = null) {
    if (!state.game) return;
    try {
      const cust = await api(`/customers/spawn?player_id=${state.playerId}&business_id=${state.game.business.id}`, { method: "POST" });
      const others = DATA.AVATARS.filter((a) => a.id !== state.meta.avatarId);
      const av = preferredAvatar || others[Math.floor(Math.random() * others.length)];
      const mkt = DATA.getMarket(state.meta.activeMarketId);
      const boostedPrice = Math.round(Number(cust.opening_offer_unit) * mkt.priceMult);
      state.activeCustomer = {
        ...cust,
        name: cust.name,
        avatar: av,
        opening_offer_unit: String(boostedPrice),
        budget_token: String(Math.round(Number(cust.budget_token) * mkt.priceMult)),
        selling_price: String(Math.round(Number(cust.selling_price) * mkt.priceMult)),
      };
      state.negRound = 1;
      state.customerFinalized = false;
      state.lastCaption = state.activeCustomer.greeting;
      if (getScene()) getScene().spawnCustomerVisual(av.accent, av.img, av.id);
      $("customer-callout-text").textContent = `${av.name.split(" ")[0]} wants ${cust.product_icon} ${cust.product_name}`;
      $("customer-callout").classList.remove("hidden");
    } catch (_) {}
  }

  function updateTalkProfitPill() {
    const c = state.activeCustomer; if (!c) return;
    const inv = state.game.inventory.find((i) => i.product_id === c.product_id);
    const unitCost = (inv ? Number(inv.avg_unit_cost) : Number(c.unit_cost)) + (inv ? Number(inv.variable_expense) : 10);
    const val = Number($("talk-offer-input").value || c.opening_offer_unit);
    const prof = Math.round((val - unitCost) * c.quantity);
    const pill = $("talk-profit-pill");
    pill.className = `profit-chip ${prof >= 0 ? "good" : "bad"}`;
    pill.textContent = prof >= 0 ? `Profit +${fmt(prof)}` : `Loss ${fmt(prof)}`;
  }

  async function openTalkMode(spawnFresh = false, avatarObj = null) {
    if (spawnFresh || !state.activeCustomer) await spawnBackgroundCustomer(avatarObj);
    if (!state.activeCustomer) return;
    const c = state.activeCustomer;
    const myAv = DATA.getAvatar(state.meta.avatarId);
    const inv = state.game.inventory.find((i) => i.product_id === c.product_id);
    const stockAvail = inv ? inv.quantity : 0;
    const sp = Number(c.selling_price);
    const curOffer = Math.round(Number(c.opening_offer_unit));

    $("customer-callout").classList.add("hidden");
    $("game-hud").classList.add("hidden");
    $("talk-overlay").classList.remove("hidden");
    if (getScene()) getScene().enterTalkCamera(c.product_id);

    $("talk-avatar-thumb").src = c.avatar.img;

    $("talk-name").textContent = `${c.name} — ${c.personality_name}`;
    $("talk-sub-meta").textContent = `${DATA.getMarket(state.meta.activeMarketId).shortName} • Wants ${c.quantity}x ${c.product_icon} ${c.product_name}`;
    $("talk-stock-pill").textContent = `Stock: ${stockAvail}`;
    $("talk-caption").textContent = `"${state.lastCaption}"`;
    $("talk-tip-line").textContent = stockAvail < c.quantity ? "⚠️ Low stock! Close & buy stock first." : "";
    $("talk-offer-input").value = sp;
    $("talk-accept-btn").textContent = `🤝 Deal (${fmt(curOffer)})`;
    $("talk-accept-btn").disabled = stockAvail < c.quantity || state.customerFinalized;

    const mid = Math.round((sp + curOffer) / 2);
    const qRow = $("talk-quick-row");
    qRow.innerHTML = [
      [`"Price ${fmt(sp)}"`, sp],
      [`"Discount ${fmt(Math.max(50, sp - 40))}"`, Math.max(50, sp - 40)],
      [`"Halfway ${fmt(mid)}"`, mid],
      [`"Premium quality!"`, null],
    ].map(([lbl, n]) => `<button class="quick-say-btn" data-qv="${n ?? ""}">${lbl}</button>`).join("");
    qRow.querySelectorAll(".quick-say-btn").forEach((b) => b.addEventListener("click", () => {
      const val = b.dataset.qv;
      if (val) { $("talk-offer-input").value = val; updateTalkProfitPill(); sendTalkTurn(`I can do ${fmt(val)} each.`, Number(val)); }
      else sendTalkTurn("This has top quality and great reviews!", null);
    }));

    updateTalkProfitPill();
    speakWithPortrait(state.lastCaption, c.avatar.pitch, c.avatar.rate);
  }

  function speakWithPortrait(text, pitch = 1, rate = 1) {
    VOICE.speak(text, I18N.getLocale(), pitch, rate, {
      onStart: () => { $("talk-wave").classList.add("speaking"); if (getScene()) { getScene().setCustomerTalking(true); } },
      onEnd: () => { $("talk-wave").classList.remove("speaking"); if (getScene()) { getScene().setCustomerTalking(false); } },
    });
  }

  function exitTalkMode() {
    VOICE.stopAll();
    $("talk-overlay").classList.add("hidden");
    $("game-hud").classList.remove("hidden");
    if (getScene()) getScene().exitTalkCamera();
  }

  async function sendTalkTurn(message, explicitOffer) {
    const c = state.activeCustomer;
    if (!c || state.customerFinalized) return;
    try {
      const res = await api("/customers/chat", {
        method: "POST",
        body: JSON.stringify({
          player_id: state.playerId, business_id: state.game.business.id,
          customer_id: c.customer_id, product_id: c.product_id, quantity: c.quantity,
          round_number: state.negRound, message, explicit_offer_unit: explicitOffer,
          customer_budget_unit: c.budget_token,
        }),
      });
      state.lastCaption = res.reply;
      $("talk-caption").textContent = `"${res.reply}"`;
      if (res.teaching_tip) $("talk-tip-line").textContent = `💡 ${res.teaching_tip}`;
      speakWithPortrait(res.reply, c.avatar.pitch, c.avatar.rate);

      if (res.decision === "accept") {
        await completeSale(explicitOffer || Number((message.match(/\d+/) || [c.opening_offer_unit])[0]), res.satisfaction_delta || 8);
      } else if (res.decision === "counter") {
        state.negRound++;
        c.opening_offer_unit = Number(res.customer_offer_unit);
        $("talk-accept-btn").textContent = `🤝 Deal (${fmt(c.opening_offer_unit)})`;
      } else if (res.decision === "walk_away") {
        state.customerFinalized = true; AUDIO.playSad();
        toast(`${c.name} walked away.`, "warn");
        setTimeout(() => { exitTalkMode(); state.activeCustomer = null; spawnBackgroundCustomer(); }, 1800);
      }
    } catch (err) { toast(err.message, "bad"); }
  }

  async function completeSale(agreedUnit, satDelta = 8) {
    const c = state.activeCustomer; if (!c || state.customerFinalized) return;
    try {
      const res = await api("/customers/sell", {
        method: "POST",
        body: JSON.stringify({
          player_id: state.playerId, business_id: state.game.business.id,
          customer_id: c.customer_id, product_id: c.product_id, quantity: c.quantity,
          agreed_unit_price: agreedUnit, discount_total: 0, satisfaction_delta: satDelta,
          idempotency_key: `sale-${Date.now()}`,
        }),
      });
      state.customerFinalized = true;
      const rev = Number(res.revenue), netProf = Number(res.net_profit);
      addShopDailySale("hq_main", rev);
      if (netProf >= 0) { AUDIO.playCashRegister(); if (getScene()) getScene().celebrateCustomer(c.product_id); toast(`+${fmt(netProf)}!`, "good"); }
      else { AUDIO.playSad(); toast(`LOSS ${fmt(netProf)}`, "bad"); }
      await checkTargetProgress();
      await refreshState();
      setTimeout(() => { exitTalkMode(); state.activeCustomer = null; spawnBackgroundCustomer(); }, 2600);
    } catch (err) { toast(err.message, "bad"); }
  }

  // ---------- Competition / Stages / Suppliers / Shop / P&L / More ----------
  function openCompetePanel() {
    const board = MP.getLeaderboard();
    const ch = getTargetInfo(state.meta.targetLevel || 1);
    const pct = Math.min(100, Math.round(((state.meta.dailySales || 0) / ch.targetSales) * 100));
    openPanel("🏆 4-Player Shop Competition & Business King", `Active Market: ${DATA.getMarket(state.meta.activeMarketId).shortName}`, `
      <div class="sub-card" style="border:2px solid #f59e0b;background:#fffbeb;margin-bottom:10px;">
        <div style="display:flex;justify-content:space-between;"><strong>${ch.icon} Target #${ch.level}/100: ${fmt(ch.targetSales)}</strong><span class="mini-pill">${ch.giftLabel}</span></div>
        <div class="prog-bar"><div class="prog-fill orange" style="width:${pct}%"></div></div>
      </div>
      ${board.map((p) => `<div class="rank-row ${p.isKing ? "king" : ""} ${p.isYou ? "you" : ""}">
        <div><strong>${p.isKing ? "👑 " : `#${p.rank} `}${p.name}${p.isYou ? " (YOU)" : ""}</strong><div class="muted">${p.shop_name} • 🏆 ${p.trophies || 0}</div></div>
        <div style="text-align:right;"><strong class="positive">${fmt(p.daily_sales)}</strong></div>
      </div>`).join("")}
      <div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap;">
        <input id="room-code-in" class="input" style="max-width:140px;" value="${MP.getRoomCode()}" />
        <button id="btn-join-room" class="btn btn-secondary btn-sm">Join Room</button>
        <button id="btn-crown-king" class="btn btn-primary btn-sm">👑 End Day &amp; Crown King!</button>
      </div>`);
    $("btn-join-room").addEventListener("click", () => { MP.joinRoom($("room-code-in").value, { id: state.playerId, name: state.game.player.display_name, shop_name: state.game.business.name, daily_sales: state.meta.dailySales, net_worth: Number(state.game.finance.net_worth), trophies: state.meta.trophies }); toast("Joined room!", "good"); openCompetePanel(); });
    $("btn-crown-king").addEventListener("click", async () => {
      const top = MP.getLeaderboard()[0];
      const won = top?.isYou && top.daily_sales > 0;
      if (won) state.meta.trophies = (state.meta.trophies || 0) + 1;
      const totalWages = (state.meta.helpers || []).reduce((s, h) => s + Number(h.wage || 0), 0);
      if (totalWages > 0 && useLocalBackend) {
        try {
          await api("/wallet/tx", { method: "POST", body: JSON.stringify({ player_id: state.playerId, amount: -Math.min(totalWages, Number(state.game.finance.cash || 0)), tx_type: "salary", profit_delta: -totalWages, description: `Daily wages (${state.meta.helpers.length} helpers)` }) });
        } catch (_) {}
      }
      state.meta.dailySales = 0; state.meta.dailyClaimed = false; state.meta.shopSales = {}; saveMeta();
      MP.resetDailySales(won ? null : top?.id);
      await api(`/day/advance?player_id=${state.playerId}&business_id=${state.game.business.id}`, { method: "POST" });
      await refreshState(); closePanel();
      showCelebration(won ? "🏆" : "👑", won ? "BUSINESS KING OF THE DAY!" : `${top?.name || "Rival"} Won Today!`, won ? "You earned a Golden Trophy!" : "Sell more tomorrow to claim the crown!", `Day ${state.game.player.day_number}${totalWages > 0 ? ` • Wages paid ${fmt(totalWages)}` : ""}`);
    });
  }

  function openStagesPanel() {
    const nw = Number(state.game.finance.net_worth || 5000);
    const cur = computeStage(nw);
    openPanel("🏗️ Stages & Expansion Milestones", `Net Worth: ${fmt(nw)}`, `<div class="grid-2">${STAGES.map((s) => `
      <div class="sub-card" style="border:2px solid ${cur >= s.stage ? "#16a34a" : "var(--border)"}">
        <h4>${s.icon} Stage ${s.stage}: ${s.title} ${cur >= s.stage ? "✅" : "🔒"}</h4>
        <div class="muted">Target: ${fmt(s.targetNW)} • ${s.unlock}</div>
        <div class="prog-bar"><div class="prog-fill ${cur >= s.stage ? "" : "orange"}" style="width:${Math.min(100, Math.round((nw / s.targetNW) * 100))}%"></div></div>
      </div>`).join("")}</div>`);
  }

  function openSuppliersPanel() {
    const { suppliers, products } = state.catalog;
    const toyProducts = products.filter((p) => p.category_id === "toy_shop");
    openPanel("🚚 Grand Wholesale Superstore (Supplier Raj)", "Walk or drive to the West Wholesale Hub • Negotiate bulk discounts with voice!", `
      <div class="sub-card" style="display:flex;gap:12px;align-items:center;background:#eff6ff;border:2px solid #2563eb;margin-bottom:10px;">
        <img src="./assets/art/char_finance_wizard.jpg" alt="Supplier Raj" style="width:58px;height:58px;border-radius:14px;object-fit:cover;object-position:top;" />
        <div style="flex:1;">
          <strong>Supplier Raj — Wholesale Depot Manager</strong>
          <div id="sup-greeting" class="muted" style="font-weight:700;color:#1e3a8a;">"Welcome to our Wholesale Hub! Negotiate bulk orders &amp; load them into your vehicle!"</div>
        </div>
        <button id="btn-sup-visit" class="btn btn-secondary btn-sm">🚗 Drive There</button>
      </div>
      <div class="grid-2" style="margin-bottom:10px;">
        <div class="field"><label>Supplier</label><select id="sup-sel" class="select">${suppliers.map((s) => `<option value="${s.id}">${s.name} (Deliv ${fmt(s.delivery_charge)})</option>`).join("")}</select></div>
        <div class="field"><label>Product</label><select id="sup-prod" class="select">${toyProducts.map((p) => `<option value="${p.id}">${p.icon} ${p.name} (${fmt(p.base_cost)})</option>`).join("")}</select></div>
      </div>
      <div class="grid-2">
        <div class="field"><label>Quantity</label><input id="sup-qty" type="number" class="input" value="5" min="1" /></div>
        <div class="field"><label>Offer ₹/unit</label><input id="sup-offer" type="number" class="input" value="200" min="1" /></div>
      </div>
      <div id="sup-reply" class="muted hidden" style="padding:8px;border-radius:10px;background:#f0fdf4;margin-bottom:10px;font-weight:700;"></div>
      <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:8px;">
        <button id="btn-sup-mic" class="mic-btn">🎤 Speak Offer</button>
        <button type="button" class="quick-say-btn" data-sq="10">Bulk 10!</button>
        <button type="button" class="quick-say-btn" data-sd="20">-₹20 Off</button>
        <button id="btn-sup-neg" class="btn btn-secondary btn-sm">🗣️ Negotiate</button>
        <button id="btn-sup-buy" class="btn btn-success btn-sm">🛒 Buy &amp; Load</button>
      </div>`);
    $("btn-sup-visit").addEventListener("click", () => startDriveGPS(-38, -0.2, "Wholesale Hub"));
    document.querySelectorAll("[data-sq]").forEach((b) => b.addEventListener("click", () => { $("sup-qty").value = 10; $("btn-sup-neg").click(); }));
    document.querySelectorAll("[data-sd]").forEach((b) => b.addEventListener("click", () => { $("sup-offer").value = Math.max(20, Number($("sup-offer").value) - 20); $("btn-sup-neg").click(); }));
    $("btn-sup-mic")?.addEventListener("click", () => {
      VOICE.unlock();
      VOICE.startListening({
        locale: I18N.getLocale(),
        onState: (on) => { const mb = $("btn-sup-mic"); if (mb) { mb.classList.toggle("listening", on); mb.textContent = on ? "🔴 Listening..." : "🎤 Speak Offer"; } },
        onResult: (txt) => {
          const m = txt.replace(/,/g, "").match(/\d+/g);
          if (m && m.length >= 2) { $("sup-qty").value = m[0]; $("sup-offer").value = m[1]; }
          else if (m) { $("sup-offer").value = m[0]; }
          $("btn-sup-neg").click();
        },
        onError: () => toast("Tap Bulk 10 or -₹20 Off!", "warn"),
      });
    });
    $("btn-sup-neg").addEventListener("click", async () => {
      try {
        const r = await api("/suppliers/negotiate", { method: "POST", body: JSON.stringify({ player_id: state.playerId, business_id: state.game.business.id, supplier_id: $("sup-sel").value, product_id: $("sup-prod").value, quantity: Number($("sup-qty").value), offer_unit_price: Number($("sup-offer").value) }) });
        $("sup-reply").classList.remove("hidden"); $("sup-reply").textContent = r.reply;
        VOICE.speak(r.reply, I18N.getLocale(), 0.94, 0.98);
        $("sup-offer").value = r.decision === "accept" ? Number(r.agreed_unit_price) : Number(r.counter_unit_price);
      } catch (err) { toast(err.message, "bad"); }
    });
    $("btn-sup-buy").addEventListener("click", async () => {
      try {
        const r = await api("/suppliers/buy", { method: "POST", body: JSON.stringify({ player_id: state.playerId, business_id: state.game.business.id, supplier_id: $("sup-sel").value, product_id: $("sup-prod").value, quantity: Number($("sup-qty").value), agreed_unit_price: Number($("sup-offer").value), idempotency_key: `buy-${Date.now()}` }) });
        AUDIO.playBuy(); toast(`Stocked +${r.quantity_added}!`, "good"); await refreshState(); openSuppliersPanel();
      } catch (err) { AUDIO.playSad(); toast(err.message, "bad"); }
    });
  }

  function openShopPanel() {
    const { inventory, business } = state.game;
    openPanel(`🏪 ${business.name}`, "Adjust prices & watch unit profit margins", `<div class="grid-2">${inventory.map((i) => `
      <div class="sub-card">
        <div style="display:flex;justify-content:space-between;"><h4>${i.icon} ${i.name}</h4><span class="mini-pill">Stock: ${i.quantity}</span></div>
        <div style="display:flex;gap:6px;margin-top:6px;">
          <input class="input" style="width:96px;padding:6px;" type="number" id="sp-${i.product_id}" value="${Number(i.selling_price)}" />
          <button class="btn btn-primary btn-sm" data-sp="${i.product_id}">Set ₹</button>
        </div>
        <div class="${Number(i.unit_profit) >= 0 ? "positive" : "negative"}" style="font-size:12px;margin-top:4px;">Profit/unit: ${fmt(i.unit_profit)}</div>
      </div>`).join("")}</div>`);
    document.querySelectorAll("[data-sp]").forEach((b) => b.addEventListener("click", async () => {
      await api("/shop/price", { method: "POST", body: JSON.stringify({ business_id: state.game.business.id, product_id: b.dataset.sp, selling_price: Number($(`sp-${b.dataset.sp}`).value) }) });
      AUDIO.playPop(); toast("Updated!", "good"); await refreshState(); openShopPanel();
    }));
  }

  function openFinancePanel() {
    const f = state.game.finance;
    const ss = state.meta.shopSales || {};
    const plots = state.meta.builtPlots || [];
    const shopRows = [
      { name: `🏪 ${state.game.business.name}`, val: ss.hq_main || 0 },
      ...plots.map((bp) => ({ name: `🏬 ${bp.name}`, val: ss[bp.plotId] || 0 })),
    ];
    openPanel("📊 Profit & Loss • Daily Shop Sales", `Target #${state.meta.targetLevel || 1}/100`, `
      <div class="grid-4" style="margin-bottom:8px;">
        <div class="kpi-card"><div class="lbl">Cash</div><div class="val positive">${fmt(f.cash)}</div></div>
        <div class="kpi-card"><div class="lbl">Net Worth</div><div class="val" style="color:var(--brand-blue)">${fmt(f.net_worth)}</div></div>
        <div class="kpi-card"><div class="lbl">Revenue</div><div class="val">${fmt(f.total_revenue)}</div></div>
        <div class="kpi-card"><div class="lbl">Net Profit</div><div class="val ${Number(f.net_profit) >= 0 ? "positive" : "negative"}">${fmt(f.net_profit)}</div></div>
      </div>
      <div class="grid-3" style="margin-bottom:10px;">
        ${shopRows.map((sr) => `<div class="kpi-card" style="background:#f0fdf4;border-color:#86efac;"><div class="lbl">${sr.name}</div><div class="val positive">${fmt(sr.val)}</div></div>`).join("")}
      </div>
      <div style="max-height:220px;overflow-y:auto;"><table class="tx-table"><thead><tr><th>Day</th><th>Type</th><th>Description</th><th>Amount</th></tr></thead>
        <tbody>${f.transactions.map((tx) => `<tr><td>D${tx.day_number}</td><td>${tx.tx_type}</td><td>${tx.description}</td><td class="${Number(tx.amount) >= 0 ? "positive" : "negative"}">${fmt(tx.amount)}</td></tr>`).join("")}</tbody></table></div>`);
  }

  function openRewardsPanel() {
    const owned = new Set(getAllOwnedRewards());
    const activeV = state.meta.activeVehicleId || "gold_sports";
    const fleetHtml = FLEET_VEHICLES.map((v) => `
      <div class="sub-card" style="text-align:center;border:2px solid ${activeV === v.id ? "#d99b26" : "var(--border)"};background:${activeV === v.id ? "#fffbeb" : "#fff"};">
        <img src="${v.img}" alt="${v.name}" style="width:100%;height:78px;object-fit:contain;" />
        <h4 style="margin:4px 0 2px;font-size:13px;">${v.name}</h4>
        <div class="muted" style="font-size:11px;margin-bottom:6px;">${v.tag} • 🔊 ${v.horn}</div>
        <div style="display:flex;gap:4px;justify-content:center;flex-wrap:wrap;">
          <button class="btn btn-ghost btn-sm" data-vh="${v.id}">📯 Horn</button>
          <button class="btn btn-primary btn-sm" data-vd="${v.id}">${activeV === v.id ? "🚗 Drive" : "Select & Drive"}</button>
        </div>
      </div>`).join("");
    openPanel("🚘 Royal Fleet, Cars & Gifts", "Pick any vehicle to drive & honk live in the 3D city!", `
      <div class="grid-3" style="margin-bottom:12px;">${fleetHtml}</div>
      <h4 style="margin:8px 0 6px;">🎁 Shop Upgrades &amp; Rewards</h4>
      <div class="grid-2">${state.catalog.rewards.map((r) => `
      <div class="sub-card"><h4>${r.icon} ${r.name}</h4><div class="muted">${fmt(r.cost)}</div>
      ${owned.has(r.id) ? `<span class="positive">✓ Owned</span>` : `<button class="btn btn-primary btn-sm" data-br="${r.id}">Buy</button>`}</div>`).join("")}</div>`);
    document.querySelectorAll("[data-vh]").forEach((b) => b.addEventListener("click", () => { AUDIO.unlock(); AUDIO.playHorn(b.dataset.vh); }));
    document.querySelectorAll("[data-vd]").forEach((b) => b.addEventListener("click", () => {
      const vid = b.dataset.vd;
      const v = FLEET_VEHICLES.find((x) => x.id === vid);
      state.meta.activeVehicleId = vid;
      saveMeta();
      const sc = getScene();
      if (sc) {
        sc.ownsCar = true;
        sc.setPlayerVehicle(vid);
        state.driving = sc.setDriving(true);
        $("btn-drive-toggle").classList.remove("hidden");
        $("btn-drive-toggle").textContent = "🚶 Walk";
      }
      AUDIO.unlock();
      AUDIO.playHorn(vid);
      closePanel();
      toast(`Driving ${v?.name || vid}! Use WASD / Joystick, H to honk!`, "good");
    }));
    document.querySelectorAll("[data-br]").forEach((b) => b.addEventListener("click", async () => {
      try { await api("/rewards/buy", { method: "POST", body: JSON.stringify({ player_id: state.playerId, business_id: state.game.business.id, reward_id: b.dataset.br }) }); AUDIO.playLevelUp(); toast("Unlocked!", "good"); await refreshState(); openRewardsPanel(); }
      catch (err) { toast(err.message, "bad"); }
    }));
  }

  function openAcademyPanel() {
    openPanel("🎓 Business Academy", "Quick financial literacy lessons", `<div class="grid-2">
      <div class="sub-card"><h4>Profit = Selling − Cost − Expense</h4><p class="muted">Buy ₹200, Pack ₹20, Sell ₹350 → Profit is ₹130!</p></div>
      <div class="sub-card"><h4>Expand Wisely</h4><p class="muted">Higher-tier markets like Zaveri Bazaar &amp; Dalal Street pay 1.45× to 2× prices!</p></div>
    </div>`);
  }

  function openMoreMenu() {
    openPanel("✨ Explore", "Switch avatar, markets, gifts, planes, helpers & reset", `<div class="grid-3">
      <button class="sub-card" style="cursor:pointer;text-align:center;" data-go="myshops"><div style="font-size:24px;">🏢</div><h4>My Shops &amp; Staff</h4></button>
      <button class="sub-card" style="cursor:pointer;text-align:center;" data-go="airport"><div style="font-size:24px;">✈️</div><h4>Empire Airways</h4></button>
      <button class="sub-card" style="cursor:pointer;text-align:center;" data-go="map"><div style="font-size:24px;">🗺️</div><h4>India Map</h4></button>
      <button class="sub-card" style="cursor:pointer;text-align:center;" data-go="stages"><div style="font-size:24px;">🏗️</div><h4>Stages</h4></button>
      <button class="sub-card" style="cursor:pointer;text-align:center;" data-go="rewards"><div style="font-size:24px;">🚘</div><h4>Royal Fleet</h4></button>
      <button class="sub-card" style="cursor:pointer;text-align:center;" data-go="avatar"><div style="font-size:24px;">🧑</div><h4>Switch Avatar</h4></button>
      <button class="sub-card" style="cursor:pointer;text-align:center;" data-go="academy"><div style="font-size:24px;">🎓</div><h4>Academy</h4></button>
      <button class="sub-card" style="cursor:pointer;text-align:center;" data-go="reset"><div style="font-size:24px;">🔄</div><h4>New Game</h4></button>
    </div>`);
    document.querySelectorAll("[data-go]").forEach((b) => b.addEventListener("click", () => {
      const g = b.dataset.go;
      if (g === "reset") { localStorage.removeItem(PLAYER_ID_KEY); localStorage.removeItem(META_KEY); window.location.reload(); }
      else if (g === "avatar") {
        openPanel("🧑 Switch Your Real Character", "Pick any of your 7 hero avatars!", `<div class="avatar-grid">${DATA.AVATARS.map((a) => `
          <button type="button" class="avatar-choice ${state.meta.avatarId === a.id ? "active" : ""}" data-sw="${a.id}"><img src="${a.img}" alt="${a.name}"/><strong>${a.name}</strong><span>${a.perk}</span></button>`).join("")}</div>`);
        document.querySelectorAll("[data-sw]").forEach((x) => x.addEventListener("click", () => {
          state.meta.avatarId = x.dataset.sw; saveMeta(); updateHUD(); closePanel(); toast(`Switched to ${DATA.getAvatar(x.dataset.sw).name}!`, "good");
        }));
      } else handleRoute(g);
    }));
  }

  window.addEventListener("DOMContentLoaded", boot);
})();
