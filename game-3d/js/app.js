/* MY BUSINESS EMPIRE — Realistic Open-World Controller
 * Features:
 *  - GTA / Car-Sale style face-to-face talking negotiation with voice + lip-sync
 *  - Landscape mobile fullscreen support + Driveable Sports Car mode
 *  - 3–4 Player Competition (WebSocket online rooms / BroadcastChannel / smart AI rivals)
 *  - Daily Sale Challenge with big prizes (Sports Car, Cash Bonus, Shop Wing!)
 *  - Business King of the Day ceremony + 3D Golden Trophy Pedestal
 *  - Open-World Stages (Stage 1 -> Stage 5 physical shop expansions!)
 */
(() => {
  const { API_BASE, PLAYER_ID_KEY } = window.MBE_CONFIG;
  const I18N = window.MBE_I18N;
  const AUDIO = window.MBE_AUDIO;
  const VOICE = window.MBE_VOICE;
  const MP = window.MBE_MULTIPLAYER;

  const META_KEY = "mbe_meta_v2"; // persists trophies, dailySales, dailyClaimed, unlockedStage, gifts!
  const STAGES = [
    { stage: 1, targetNW: 5000, title: "Starter Toy Shop", icon: "🏪", unlock: "Main Toy Shop & AI Customers" },
    { stage: 2, targetNW: 8000, title: "Extended Shop Wing", icon: "🏗️", unlock: "New East Wing appears in 3D!" },
    { stage: 3, targetNW: 15000, title: "Sports Car Showroom", icon: "🏎️", unlock: "Driveable 3D Sports Car unlocked!" },
    { stage: 4, targetNW: 30000, title: "Flagship 2-Story Store", icon: "🏬", unlock: "2nd Story Glass Floor built in 3D!" },
    { stage: 5, targetNW: 60000, title: "Golden Tycoon HQ", icon: "👑", unlock: "Spinning Golden Empire Crown!" },
  ];
  const DAILY_GIFTS = [
    { targetSales: 1200, prizeCash: 1000, giftId: "rew_sports_car", giftLabel: "🏎️ Sports Car + ₹1,000" },
    { targetSales: 1800, prizeCash: 1500, giftId: "rew_display_shelf", giftLabel: "🗄️ Display Shelf + ₹1,500" },
    { targetSales: 2500, prizeCash: 2000, giftId: "rew_shop_sign", giftLabel: "✨ LED Glow Sign + ₹2,000" },
    { targetSales: 3200, prizeCash: 2500, giftId: "rew_bicycle", giftLabel: "🚲 Delivery Bike + ₹2,500" },
  ];

  function loadMeta() {
    try {
      return JSON.parse(localStorage.getItem(META_KEY) || "null") || {
        trophies: 0, dailySales: 0, dailyDay: 1, dailyClaimed: false, highestStage: 1, giftedRewards: [],
      };
    } catch (_) {
      return { trophies: 0, dailySales: 0, dailyDay: 1, dailyClaimed: false, highestStage: 1, giftedRewards: [] };
    }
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
      shop_name: "Wonder Toy Shop", shirt: "#ff6b35", hair: "#1f1612", accessory: "cap", tutorial_skipped: false,
    },
    timeMode: 0,
    rainOn: false,
    driving: false,
    parentUnlocked: false,
    pendingEvent: null,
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

  function getTodayChallenge() {
    const day = state.game ? state.game.player.day_number : 1;
    return DAILY_GIFTS[(day - 1) % DAILY_GIFTS.length];
  }

  function computeStage(netWorth) {
    let cur = 1;
    for (const s of STAGES) if (netWorth >= s.targetNW) cur = s.stage;
    return Math.max(cur, state.meta.highestStage || 1);
  }

  function getAllOwnedRewards() {
    const base = state.game?.owned_rewards || [];
    return [...new Set([...base, ...(state.meta.giftedRewards || [])])];
  }

  function applyStaticTranslations() {
    document.querySelectorAll("[data-i18n]").forEach((el) => { el.textContent = t(el.getAttribute("data-i18n")); });
    const tl = document.querySelector(".splash-tagline"); if (tl) tl.textContent = t("app_tagline");
    const ph = document.querySelector(".splash-philosophy"); if (ph) ph.textContent = `"${t("core_philosophy")}"`;
    const bn = $("btn-new-game"); if (bn) bn.textContent = t("start_new");
    const bc = $("btn-continue-game"); if (bc) bc.textContent = t("continue_game");
    updateAiBadges();
  }

  function updateAiBadges() {
    const label = state.aiMode === "live_llm" ? `🤖 ${t("ai_mode_live")}` : "🧪 Rule-Based AI";
    const cls = state.aiMode === "live_llm" ? "ai-badge-pill live" : "ai-badge-pill mock";
    [$("splash-ai-status"), $("hud-ai-badge")].forEach((el) => { if (el) { el.textContent = label; el.className = cls; } });
  }

  function updateDailyAndRankHUD() {
    if (!state.game) return;
    const ch = getTodayChallenge();
    const sales = state.meta.dailySales || 0;
    const pct = Math.min(100, Math.round((sales / ch.targetSales) * 100));
    $("daily-progress-txt").textContent = `${fmt(sales)} / ${fmt(ch.targetSales)}`;
    $("daily-prog-fill").style.width = `${pct}%`;
    $("daily-prize-lbl").textContent = state.meta.dailyClaimed ? "✅ Daily Gift Won!" : `🎁 ${ch.giftLabel}`;
    const you = state.leaderboard.find((x) => x.isYou);
    $("rank-mini-badge").textContent = you ? `${you.isKing ? "👑 " : ""}#${you.rank}` : "#1";
  }

  function pushMultiplayerState(x = 0, z = 2.1, rot = 0) {
    if (!state.game) return;
    const nw = Number(state.game.finance.net_worth || 5000);
    MP.publishState({
      id: state.playerId,
      name: state.game.player.display_name,
      shop_name: state.game.business.name,
      color: state.game.player.avatar_config?.shirt || "#ff6b35",
      x, z, rot,
      daily_sales: state.meta.dailySales || 0,
      net_worth: nw,
      trophies: state.meta.trophies || 0,
      stage: computeStage(nw),
    });
  }

  function updateHUD() {
    if (!state.game) return;
    const { player, business, finance, settings } = state.game;
    I18N.setLang(player.language_code);
    $("hud-lang-select").value = player.language_code;
    $("hud-cash").textContent = fmt(finance.cash);
    $("hud-nw").textContent = fmt(finance.net_worth);
    $("hud-rep").textContent = `★ ${business.reputation_score}`;
    $("hud-trophies").textContent = state.meta.trophies || 0;

    const nw = Number(finance.net_worth || 5000);
    const stage = computeStage(nw);
    if (stage > state.meta.highestStage) {
      state.meta.highestStage = stage;
      saveMeta();
      const sInfo = STAGES.find((x) => x.stage === stage);
      showCelebration(sInfo.icon, `STAGE ${stage} UNLOCKED!`, sInfo.title, sInfo.unlock);
    }
    $("hud-stage").textContent = `Stage ${stage}`;
    $("hud-day").textContent = `Day ${player.day_number}`;

    const owned = getAllOwnedRewards();
    const canDrive = stage >= 3 || owned.includes("rew_sports_car") || owned.includes("rew_car") || owned.includes("rew_scooter");
    $("btn-drive-toggle").classList.toggle("hidden", !canDrive);

    VOICE.setEnabled(settings.voice_enabled);
    AUDIO.setVolumes(settings.sound_volume, settings.music_volume);

    if (window.MBE_SCENE) {
      window.MBE_SCENE.updateAvatar(player.avatar_config || {});
      window.MBE_SCENE.updateShopSign(business.name);
      window.MBE_SCENE.setOwnedRewards(owned);
      window.MBE_SCENE.setStage(stage);
      window.MBE_SCENE.setKingTrophyVisible((state.meta.trophies || 0) > 0);
      window.MBE_SCENE.setQuality(settings.graphics_quality || "medium");
    }
    updateDailyAndRankHUD();
    pushMultiplayerState();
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
  function closePanel() { $("panel-overlay").classList.add("hidden"); }

  // ---------- Landscape Fullscreen Helper ----------
  async function toggleLandscapeFullscreen() {
    AUDIO.playPop();
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
        if (screen.orientation && screen.orientation.lock) {
          await screen.orientation.lock("landscape").catch(() => {});
        }
        toast("Landscape Fullscreen enabled! Rotate phone sideways.", "good");
      } else {
        await document.exitFullscreen();
      }
    } catch (_) {
      toast("Rotate your phone sideways for full Landscape Mode!", "info");
    }
  }

  // ---------- Startup ----------
  async function boot() {
    try {
      const h = await api("/health");
      state.aiMode = h.ai_mode || "mock_dev";
      updateAiBadges();
    } catch (_) {
      useLocalBackend = true;
      updateAiBadges();
    }

    MP.init({
      callback: ({ mode, leaderboard }) => {
        state.mpMode = mode;
        state.leaderboard = leaderboard;
        updateDailyAndRankHUD();
        if (window.MBE_SCENE) window.MBE_SCENE.updateLeaderboardVisuals(leaderboard);
      },
    });

    if (state.playerId) {
      try {
        await refreshState();
        $("btn-continue-game").classList.remove("hidden");
      } catch (_) {
        localStorage.removeItem(PLAYER_ID_KEY);
        state.playerId = null;
      }
    }

    document.querySelectorAll("#splash-lang-row .lang-pill").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("#splash-lang-row .lang-pill").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        I18N.setLang(btn.dataset.lang);
        state.wizardDraft.language_code = btn.dataset.lang;
        applyStaticTranslations(); AUDIO.playPop();
      });
    });

    $("btn-new-game").addEventListener("click", () => { AUDIO.unlock(); AUDIO.playPop(); startOnboarding(); });
    $("btn-continue-game").addEventListener("click", () => { AUDIO.unlock(); AUDIO.playPop(); enterGame(); });
    $("celeb-ok").addEventListener("click", () => { $("celebration-overlay").classList.add("hidden"); AUDIO.playPop(); });
    $("wiz-back").addEventListener("click", () => {
      AUDIO.playPop();
      if (state.wizardStep === 0) { $("onboarding-screen").classList.add("hidden"); $("splash-screen").classList.remove("hidden"); }
      else { state.wizardStep--; renderWizard(); }
    });
    $("wiz-next").addEventListener("click", async () => {
      AUDIO.playPop();
      if (!captureWizardStep()) return;
      if (state.wizardStep < 2) { state.wizardStep++; renderWizard(); }
      else await finishOnboarding();
    });

    $("panel-close").addEventListener("click", () => { AUDIO.playPop(); closePanel(); });
    $("btn-landscape").addEventListener("click", toggleLandscapeFullscreen);
    $("daily-hud-card").addEventListener("click", () => { AUDIO.playPop(); openCompetePanel(); });
    $("hud-trophy-pill").addEventListener("click", () => { AUDIO.playPop(); openCompetePanel(); });

    $("btn-drive-toggle").addEventListener("click", () => {
      if (!window.MBE_SCENE) return;
      state.driving = window.MBE_SCENE.setDriving(!state.driving);
      $("btn-drive-toggle").textContent = state.driving ? "🚶 Walk" : "🚗 Drive";
      toast(state.driving ? "Driving your Sports Car! Use WASD / Joystick!" : "Walking on foot.", "good");
      AUDIO.playPop();
    });

    $("hud-lang-select").addEventListener("change", async (e) => {
      I18N.setLang(e.target.value);
      if (state.playerId) {
        await api(`/players/${state.playerId}/settings`, { method: "PUT", body: JSON.stringify({ language_code: e.target.value }) });
        await refreshState();
      }
      toast("Language updated!", "good");
    });

    $("btn-time-toggle").addEventListener("click", () => {
      state.timeMode = (state.timeMode + 1) % 3;
      $("btn-time-toggle").textContent = ["☀️", "🌅", "🌙"][state.timeMode];
      if (window.MBE_SCENE) window.MBE_SCENE.applyTimeMode(state.timeMode);
      AUDIO.playPop();
    });
    $("btn-weather-toggle").addEventListener("click", () => {
      state.rainOn = !state.rainOn;
      $("btn-weather-toggle").textContent = state.rainOn ? "🌧️" : "🌦️";
      if (window.MBE_SCENE) window.MBE_SCENE.setRain(state.rainOn);
      AUDIO.playPop();
    });
    $("customer-callout").addEventListener("click", () => openTalkMode(false));

    // Talking HUD controls
    $("talk-close").addEventListener("click", exitTalkMode);
    $("talk-type-toggle").addEventListener("click", () => $("talk-type-row").classList.toggle("hidden"));
    $("talk-mic-btn").addEventListener("click", () => {
      const btn = $("talk-mic-btn");
      VOICE.startListening({
        locale: I18N.getLocale(),
        onState: (on) => { btn.classList.toggle("listening", on); btn.textContent = on ? "🔴 Listening..." : "🎤 Speak"; },
        onResult: (txt) => { $("talk-msg-input").value = txt; sendTalkTurn(txt, null); },
        onError: () => toast("Voice mic unavailable — tap a spoken chip or ⌨️ to type!", "warn"),
      });
    });
    $("talk-counter-btn").addEventListener("click", () => {
      const num = Number($("talk-offer-input").value);
      if (num > 0) sendTalkTurn(`I can give it to you for ${fmt(num)} each.`, num);
    });
    $("talk-accept-btn").addEventListener("click", () => {
      if (state.activeCustomer) completeSale(Number(state.activeCustomer.opening_offer_unit), 8);
    });
    $("talk-send-btn").addEventListener("click", () => {
      const msg = $("talk-msg-input").value.trim();
      if (msg) { $("talk-msg-input").value = ""; sendTalkTurn(msg, null); }
    });
    $("talk-offer-input").addEventListener("input", updateTalkProfitPill);

    document.querySelectorAll(".hud-dock .dock-btn").forEach((btn) => {
      btn.addEventListener("click", () => { AUDIO.playPop(); handleRoute(btn.dataset.panel); });
    });

    setupJoystick();

    const hook = setInterval(() => {
      if (window.MBE_SCENE) {
        window.MBE_SCENE.onBuildingClick = (panel) => { AUDIO.playPop(); handleRoute(panel); };
        window.MBE_SCENE.onMoveSync = (x, z, rot) => pushMultiplayerState(x, z, rot);
        clearInterval(hook);
      }
    }, 200);
  }

  function handleRoute(route) {
    if (route === "customer") openTalkMode(true);
    else if (route === "compete") openCompetePanel();
    else if (route === "stages") openStagesPanel();
    else if (route === "suppliers") openSuppliersPanel();
    else if (route === "shop") openShopPanel();
    else if (route === "finances") openFinancePanel();
    else if (route === "academy") openAcademyPanel();
    else if (route === "rewards") openRewardsPanel();
    else if (route === "more") openMoreMenu();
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
      if (window.MBE_SCENE) window.MBE_SCENE.setJoystick(dx / maxR, dy / maxR);
    }
    zone.addEventListener("pointerdown", (e) => { active = true; zone.setPointerCapture(e.pointerId); upd(e.clientX, e.clientY); });
    zone.addEventListener("pointermove", (e) => { if (active) upd(e.clientX, e.clientY); });
    zone.addEventListener("pointerup", () => { active = false; knob.style.transform = "translate(0,0)"; if (window.MBE_SCENE) window.MBE_SCENE.setJoystick(0, 0); });
  }

  // ---------- Onboarding ----------
  function startOnboarding() {
    state.wizardStep = 0;
    $("splash-screen").classList.add("hidden");
    $("onboarding-screen").classList.remove("hidden");
    renderWizard();
  }

  function renderWizard() {
    $("wizard-dots").innerHTML = [0, 1, 2].map((i) => `<span class="wiz-dot ${i === state.wizardStep ? "active" : ""}"></span>`).join("");
    const d = state.wizardDraft;
    $("wiz-next").textContent = state.wizardStep === 2 ? t("begin_journey") : "Next →";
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
          ${[["en", "English"], ["hi", "हिन्दी"], ["mr", "मराठी"]].map(([c, lbl]) => `<button type="button" class="lang-pill ${d.language_code === c ? "active" : ""}" data-wlang="${c}">${lbl}</button>`).join("")}
        </div>
        <div class="grid-3">
          ${[["8-10", "Ages 8–10", "Visual helpers & easy talks"], ["11-13", "Ages 11–13", "Margins & tough bargaining"], ["14-16", "Ages 14–16", "ROI, taxes & strategy"]].map(([b, ti, de]) => `
            <button type="button" class="sub-card" style="text-align:left;cursor:pointer;border:2px solid ${d.age_band === b ? "var(--brand-orange)" : "var(--border)"}" data-wage="${b}"><h4>${ti}</h4><div class="muted">${de}</div></button>`).join("")}
        </div>`;
      body.querySelectorAll("[data-wlang]").forEach((b) => b.addEventListener("click", () => { d.language_code = b.dataset.wlang; I18N.setLang(d.language_code); renderWizard(); }));
      body.querySelectorAll("[data-wage]").forEach((b) => b.addEventListener("click", () => { d.age_band = b.dataset.wage; renderWizard(); }));
    } else {
      body.innerHTML = `
        <h2 style="margin:0 0 8px;">🧑 Create Your Character</h2>
        <div class="grid-2">
          <div class="field"><label>Your Name</label><input id="w-name" class="input" value="${d.display_name}" /></div>
          <div class="field"><label>Shop Name</label><input id="w-shop" class="input" value="${d.shop_name}" /></div>
        </div>
        <div class="field"><label>Jacket / Shirt Color</label><div class="swatch-row">
          ${["#ff6b35", "#2563eb", "#10b981", "#ec4899", "#7c3aed", "#f59e0b"].map((c) => `<button type="button" class="swatch ${d.shirt === c ? "active" : ""}" style="background:${c}" data-shirt="${c}"></button>`).join("")}
        </div></div>
        <div class="field"><label>Headgear</label><div class="chip-row">
          ${[["cap", "🧢 Cap"], ["crown", "👑 Crown"], ["glasses", "🕶️ Shades"], ["none", "🙂 None"]].map(([id, lbl]) => `<button type="button" class="chip-btn" style="border-color:${d.accessory === id ? "var(--brand-orange)" : ""}" data-acc="${id}">${lbl}</button>`).join("")}
        </div></div>`;
      body.querySelectorAll("[data-shirt]").forEach((b) => b.addEventListener("click", () => { d.shirt = b.dataset.shirt; renderWizard(); }));
      body.querySelectorAll("[data-acc]").forEach((b) => b.addEventListener("click", () => { d.accessory = b.dataset.acc; renderWizard(); }));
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
    try {
      const created = await api("/players", {
        method: "POST",
        body: JSON.stringify({
          display_name: d.display_name, language_code: d.language_code, age_band: d.age_band,
          shop_name: d.shop_name, parent_consent: d.consent, guardian_name: d.guardian_name,
          parent_pin: d.parent_pin, tutorial_skipped: true,
          avatar_config: { shirt: d.shirt, jacket: "#1e293b", skin: "#e0ac69", hair: d.hair, accessory: d.accessory },
        }),
      });
      state.playerId = created.player.id;
      localStorage.setItem(PLAYER_ID_KEY, state.playerId);
      state.meta = { trophies: 0, dailySales: 0, dailyDay: 1, dailyClaimed: false, highestStage: 1, giftedRewards: [] };
      saveMeta();
      state.game = created;
      state.catalog = await api(`/catalog?lang=${d.language_code}`);
      AUDIO.playLevelUp();
      enterGame();
      toast("Tip: Rotate phone sideways or tap ⛶ for Landscape Mode!", "info");
    } catch (err) { toast(err.message, "bad"); }
  }

  function enterGame() {
    $("splash-screen").classList.add("hidden");
    $("onboarding-screen").classList.add("hidden");
    $("game-hud").classList.remove("hidden");
    if (window.MBE_SCENE) window.MBE_SCENE.setOrbitMode(false);
    MP.joinRoom("EMPIRE", {
      id: state.playerId,
      name: state.game.player.display_name,
      shop_name: state.game.business.name,
      color: state.game.player.avatar_config?.shirt || "#ff6b35",
      x: 0, z: 2.1, rot: 0,
      daily_sales: state.meta.dailySales || 0,
      net_worth: Number(state.game.finance.net_worth || 5000),
      trophies: state.meta.trophies || 0,
      stage: computeStage(Number(state.game.finance.net_worth || 5000)),
    });
    updateHUD();
    spawnBackgroundCustomer();
  }

  // ---------- GTA / Car-Sale Style Cinematic In-World Talking ----------
  async function spawnBackgroundCustomer() {
    if (!state.game) return;
    try {
      const cust = await api(`/customers/spawn?player_id=${state.playerId}&business_id=${state.game.business.id}`, { method: "POST" });
      state.activeCustomer = cust;
      state.negRound = 1;
      state.customerFinalized = false;
      state.lastCaption = cust.greeting;
      if (window.MBE_SCENE) window.MBE_SCENE.spawnCustomerVisual(cust.shirt_color);
      $("customer-callout-text").textContent = `${cust.name} wants ${cust.product_icon} ${cust.product_name}`;
      $("customer-callout").classList.remove("hidden");
    } catch (_) {}
  }

  function updateTalkProfitPill() {
    const c = state.activeCustomer;
    if (!c) return;
    const inv = state.game.inventory.find((i) => i.product_id === c.product_id);
    const unitCost = (inv ? Number(inv.avg_unit_cost) : Number(c.unit_cost)) + (inv ? Number(inv.variable_expense) : 10);
    const val = Number($("talk-offer-input").value || c.opening_offer_unit);
    const prof = Math.round((val - unitCost) * c.quantity);
    const pill = $("talk-profit-pill");
    pill.className = `profit-chip ${prof >= 0 ? "good" : "bad"}`;
    pill.textContent = prof >= 0 ? `Profit +${fmt(prof)}` : `Loss ${fmt(prof)}`;
  }

  async function openTalkMode(spawnFresh = false) {
    if (spawnFresh || !state.activeCustomer) await spawnBackgroundCustomer();
    if (!state.activeCustomer) return;
    const c = state.activeCustomer;
    const inv = state.game.inventory.find((i) => i.product_id === c.product_id);
    const stockAvail = inv ? inv.quantity : 0;
    const sp = Number(c.selling_price);
    const curOffer = Math.round(Number(c.opening_offer_unit));

    $("customer-callout").classList.add("hidden");
    $("game-hud").classList.add("hidden");
    $("talk-overlay").classList.remove("hidden");
    if (window.MBE_SCENE) window.MBE_SCENE.enterTalkCamera();

    $("talk-name").textContent = c.name;
    $("talk-avatar-icon").textContent = c.product_icon;
    $("talk-sub-meta").textContent = `${c.personality_name} • Wants ${c.quantity}x ${c.product_name} • Patience ${Math.max(1, c.patience - state.negRound + 1)}`;
    $("talk-stock-pill").textContent = `Stock: ${stockAvail}`;
    $("talk-caption").textContent = `"${state.lastCaption}"`;
    $("talk-tip-line").textContent = stockAvail < c.quantity ? "⚠️ Out of stock! Close & visit Wholesale Hub to restock." : "";
    $("talk-offer-input").value = sp;
    $("talk-accept-btn").textContent = `🤝 Deal (${fmt(curOffer)})`;
    $("talk-accept-btn").disabled = stockAvail < c.quantity || state.customerFinalized;

    const mid = Math.round((sp + curOffer) / 2);
    const qRow = $("talk-quick-row");
    qRow.innerHTML = [
      [`"Full price ${fmt(sp)}"`, sp],
      [`"Special discount ${fmt(Math.max(50, sp - 40))}"`, Math.max(50, sp - 40)],
      [`"Meet halfway ${fmt(mid)}"`, mid],
      [`"Ask about quality"`, null],
    ].map(([lbl, num]) => `<button class="quick-say-btn" data-qval="${num ?? ""}">${lbl}</button>`).join("");
    qRow.querySelectorAll(".quick-say-btn").forEach((b) => {
      b.addEventListener("click", () => {
        const val = b.dataset.qval;
        if (val) { $("talk-offer-input").value = val; updateTalkProfitPill(); sendTalkTurn(`I can do ${fmt(val)} each.`, Number(val)); }
        else sendTalkTurn("This toy has great build quality and warranty!", null);
      });
    });

    updateTalkProfitPill();
    speakWithWave(state.lastCaption, c.voice_pitch, c.voice_rate);
  }

  function speakWithWave(text, pitch = 1, rate = 1) {
    VOICE.speak(text, I18N.getLocale(), pitch, rate, {
      onStart: () => $("talk-wave").classList.add("speaking"),
      onEnd: () => $("talk-wave").classList.remove("speaking"),
    });
  }

  function exitTalkMode() {
    VOICE.stopAll();
    $("talk-overlay").classList.add("hidden");
    $("game-hud").classList.remove("hidden");
    if (window.MBE_SCENE) window.MBE_SCENE.exitTalkCamera();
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
      speakWithWave(res.reply, c.voice_pitch, c.voice_rate);

      if (res.decision === "accept") {
        const agreedUnit = explicitOffer || Number((message.match(/\d+/) || [c.opening_offer_unit])[0]);
        await completeSale(agreedUnit, res.satisfaction_delta || 8);
      } else if (res.decision === "counter") {
        state.negRound++;
        c.opening_offer_unit = Number(res.customer_offer_unit);
        $("talk-accept-btn").textContent = `🤝 Deal (${fmt(c.opening_offer_unit)})`;
        $("talk-sub-meta").textContent = `${c.personality_name} • Wants ${c.quantity}x ${c.product_name} • Patience ${Math.max(1, c.patience - state.negRound + 1)}`;
      } else if (res.decision === "walk_away") {
        state.customerFinalized = true;
        AUDIO.playSad();
        toast(`${c.name} walked away.`, "warn");
        setTimeout(() => { exitTalkMode(); if (window.MBE_SCENE) window.MBE_SCENE.dismissCustomer(); state.activeCustomer = null; spawnBackgroundCustomer(); }, 1800);
      }
    } catch (err) { toast(err.message, "bad"); }
  }

  async function completeSale(agreedUnit, satDelta = 8) {
    const c = state.activeCustomer;
    if (!c || state.customerFinalized) return;
    try {
      const res = await api("/customers/sell", {
        method: "POST",
        body: JSON.stringify({
          player_id: state.playerId, business_id: state.game.business.id,
          customer_id: c.customer_id, product_id: c.product_id, quantity: c.quantity,
          agreed_unit_price: agreedUnit, discount_total: 0, satisfaction_delta: satDelta,
          idempotency_key: `sale-${state.playerId}-${Date.now()}`,
        }),
      });
      state.customerFinalized = true;
      const rev = Number(res.revenue), netProf = Number(res.net_profit);
      state.meta.dailySales = (state.meta.dailySales || 0) + rev;
      saveMeta();

      if (netProf >= 0) {
        AUDIO.playCashRegister();
        if (window.MBE_SCENE) window.MBE_SCENE.celebrateCustomer();
        toast(`Sold! +${fmt(rev)} | Profit +${fmt(netProf)}`, "good");
      } else {
        AUDIO.playSad();
        toast(`Sold at LOSS: ${fmt(netProf)}`, "bad");
      }
      await refreshState();
      // Check Daily Challenge Completion -> BIG GIFT!
      const ch = getTodayChallenge();
      if (!state.meta.dailyClaimed && state.meta.dailySales >= ch.targetSales) {
        state.meta.dailyClaimed = true;
        if (!state.meta.giftedRewards.includes(ch.giftId)) state.meta.giftedRewards.push(ch.giftId);
        saveMeta();
        updateHUD();
        exitTalkMode();
        showCelebration("🎁", "DAILY TARGET COMPLETE!", `You hit ${fmt(ch.targetSales)} in sales today!`, `BIG GIFT UNLOCKED: ${ch.giftLabel}`);
        state.activeCustomer = null;
        setTimeout(spawnBackgroundCustomer, 2000);
        return;
      }
      setTimeout(() => { exitTalkMode(); state.activeCustomer = null; spawnBackgroundCustomer(); }, 1600);
    } catch (err) { toast(err.message, "bad"); }
  }

  // ---------- 3–4 Player Competition & Business King Ceremony ----------
  function openCompetePanel() {
    const board = MP.getLeaderboard();
    const modeLabel = state.mpMode === "ws_online" ? "🟢 Live Online Room" : state.mpMode === "tab_sync" ? "🟡 Multi-Tab Live + AI Rivals" : "🟠 Live AI Rival Shops (Play Online on FastAPI Server)";
    const ch = getTodayChallenge();
    const pct = Math.min(100, Math.round(((state.meta.dailySales || 0) / ch.targetSales) * 100));

    openPanel(
      "🏆 Shop Competition & Business King",
      `${modeLabel} • Room: ${MP.getRoomCode()}`,
      `
        <div class="sub-card" style="border:2px solid #f59e0b;background:#fffbeb;margin-bottom:12px;">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;">
            <strong>🎯 Today's Challenge: Sell ${fmt(ch.targetSales)}</strong>
            <span class="mini-pill">${state.meta.dailyClaimed ? "✅ WON" : ch.giftLabel}</span>
          </div>
          <div class="prog-bar"><div class="prog-fill orange" style="width:${pct}%"></div></div>
          <div class="muted" style="margin-top:4px;">Progress: ${fmt(state.meta.dailySales || 0)} / ${fmt(ch.targetSales)}</div>
        </div>

        <h4 style="margin:0 0 8px;">Live 4-Shop Standings (Today's Sales)</h4>
        ${board.map((p) => `
          <div class="rank-row ${p.isKing ? "king" : ""} ${p.isYou ? "you" : ""}">
            <div>
              <strong>${p.isKing ? "👑 " : `#${p.rank} `}${p.name}${p.isYou ? " (YOU)" : ""}</strong>
              <div class="muted">${p.shop_name} • Stage ${p.stage || 1} • 🏆 ${p.trophies || 0}</div>
            </div>
            <div style="text-align:right;">
              <strong class="positive">${fmt(p.daily_sales)}</strong>
              <div class="muted">NW ${fmt(p.net_worth)}</div>
            </div>
          </div>
        `).join("")}

        <div class="sub-card" style="margin-top:12px;">
          <h4>🌐 Join / Host 3–4 Player Room</h4>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <input id="room-code-in" class="input" style="max-width:160px;" value="${MP.getRoomCode()}" placeholder="ROOM" />
            <button id="btn-join-room" class="btn btn-secondary btn-sm">Join Room</button>
            <button id="btn-crown-king" class="btn btn-primary btn-sm">👑 End Day & Crown King!</button>
          </div>
          <p class="muted" style="margin:6px 0 0;">Tip: Open a 2nd browser tab with the same link to compete live side-by-side, or run FastAPI server for friends across devices!</p>
        </div>
      `
    );

    $("btn-join-room").addEventListener("click", () => {
      const code = $("room-code-in").value.trim().toUpperCase() || "EMPIRE";
      MP.joinRoom(code, {
        id: state.playerId, name: state.game.player.display_name, shop_name: state.game.business.name,
        color: state.game.player.avatar_config?.shirt || "#ff6b35",
        daily_sales: state.meta.dailySales || 0, net_worth: Number(state.game.finance.net_worth), trophies: state.meta.trophies || 0,
      });
      toast(`Joined room ${code}!`, "good");
      openCompetePanel();
    });

    $("btn-crown-king").addEventListener("click", async () => {
      const top = MP.getLeaderboard()[0];
      const won = top && top.isYou && top.daily_sales > 0;
      if (won) {
        state.meta.trophies = (state.meta.trophies || 0) + 1;
        state.meta.dailySales = 0;
        state.meta.dailyClaimed = false;
        saveMeta();
        MP.resetDailySales(null);
        await api(`/day/advance?player_id=${state.playerId}&business_id=${state.game.business.id}`, { method: "POST" });
        await refreshState();
        closePanel();
        showCelebration("🏆", "YOU ARE BUSINESS KING!", `Top sales today: ${fmt(top.daily_sales)}!`, "Golden Trophy placed outside your 3D Shop! 👑");
      } else {
        const winnerName = top ? top.name : "Rival";
        state.meta.dailySales = 0;
        state.meta.dailyClaimed = false;
        saveMeta();
        MP.resetDailySales(top ? top.id : null);
        await api(`/day/advance?player_id=${state.playerId}&business_id=${state.game.business.id}`, { method: "POST" });
        await refreshState();
        closePanel();
        showCelebration("👑", `${winnerName} Won Today!`, "Close more deals tomorrow to steal the Golden Trophy!", `New Day ${state.game.player.day_number} Target Started!`);
      }
    });
  }

  // ---------- Open-World Stages ----------
  function openStagesPanel() {
    const nw = Number(state.game.finance.net_worth || 5000);
    const curStage = computeStage(nw);
    openPanel("🏗️ Open-World Empire Stages", `Your Net Worth: ${fmt(nw)} • Current Stage: ${curStage}/5`, `
      <div class="grid-2">
        ${STAGES.map((s) => {
          const unlocked = curStage >= s.stage;
          const pct = Math.min(100, Math.round((nw / s.targetNW) * 100));
          return `
            <div class="sub-card" style="border:2px solid ${unlocked ? "#16a34a" : "var(--border)"}">
              <h4>${s.icon} Stage ${s.stage}: ${s.title} ${unlocked ? "✅" : "🔒"}</h4>
              <div class="muted">Target: <strong>${fmt(s.targetNW)}</strong> • ${s.unlock}</div>
              <div class="prog-bar"><div class="prog-fill ${unlocked ? "" : "orange"}" style="width:${pct}%"></div></div>
            </div>`;
        }).join("")}
      </div>
    `);
  }

  // ---------- Suppliers / Shop / Finances / More ----------
  function openSuppliersPanel() {
    const { suppliers, products } = state.catalog;
    const toyProducts = products.filter((p) => p.category_id === "toy_shop");
    openPanel("🚚 Wholesale Supplier Hub", "Compare MOQ, bulk discounts & negotiate!", `
      <div class="grid-2" style="margin-bottom:10px;">
        <div class="field"><label>Supplier</label><select id="sup-sel" class="select">${suppliers.map((s) => `<option value="${s.id}">${s.name} (Deliv ${fmt(s.delivery_charge)})</option>`).join("")}</select></div>
        <div class="field"><label>Product</label><select id="sup-prod" class="select">${toyProducts.map((p) => `<option value="${p.id}">${p.icon} ${p.name} (${fmt(p.base_cost)})</option>`).join("")}</select></div>
      </div>
      <div id="sup-info" class="sub-card" style="margin-bottom:10px;"></div>
      <div class="grid-2">
        <div class="field"><label>Quantity</label><input id="sup-qty" type="number" class="input" value="5" min="1" /></div>
        <div class="field"><label>Offer ₹/unit</label><input id="sup-offer" type="number" class="input" value="200" min="1" /></div>
      </div>
      <div id="sup-reply" class="muted hidden" style="padding:8px;border-radius:10px;background:#f0fdf4;margin-bottom:10px;font-weight:700;"></div>
      <div style="display:flex;gap:8px;justify-content:flex-end;">
        <button id="btn-sup-neg" class="btn btn-secondary btn-sm">💬 Negotiate</button>
        <button id="btn-sup-buy" class="btn btn-success btn-sm">🛒 Buy Stock</button>
      </div>
    `);
    const upd = () => {
      const sup = suppliers.find((s) => s.id === $("sup-sel").value);
      const prod = toyProducts.find((p) => p.id === $("sup-prod").value);
      const qty = Math.max(1, Number($("sup-qty").value || 5));
      const base = Math.round(Number(prod.base_cost) * Number(sup.price_multiplier));
      const q = qty >= sup.bulk_discount_qty ? Math.round(base * (1 - Number(sup.bulk_discount_pct) / 100)) : base;
      $("sup-offer").value = q;
      $("sup-info").innerHTML = `<strong>${sup.name}</strong> • MOQ ${sup.min_order_qty} • Bulk ${sup.bulk_discount_pct}% at ${sup.bulk_discount_qty}+ • Quote: <strong>${fmt(q)}/unit</strong>`;
    };
    ["sup-sel", "sup-prod", "sup-qty"].forEach((id) => $(id).addEventListener("change", upd));
    upd();
    $("btn-sup-neg").addEventListener("click", async () => {
      try {
        const res = await api("/suppliers/negotiate", { method: "POST", body: JSON.stringify({ player_id: state.playerId, business_id: state.game.business.id, supplier_id: $("sup-sel").value, product_id: $("sup-prod").value, quantity: Number($("sup-qty").value), offer_unit_price: Number($("sup-offer").value) }) });
        $("sup-reply").classList.remove("hidden"); $("sup-reply").textContent = res.reply;
        VOICE.speak(res.reply, I18N.getLocale(), 0.92, 0.98);
        $("sup-offer").value = res.decision === "accept" ? Number(res.agreed_unit_price) : Number(res.counter_unit_price);
      } catch (err) { toast(err.message, "bad"); }
    });
    $("btn-sup-buy").addEventListener("click", async () => {
      try {
        const res = await api("/suppliers/buy", { method: "POST", body: JSON.stringify({ player_id: state.playerId, business_id: state.game.business.id, supplier_id: $("sup-sel").value, product_id: $("sup-prod").value, quantity: Number($("sup-qty").value), agreed_unit_price: Number($("sup-offer").value), idempotency_key: `buy-${Date.now()}` }) });
        AUDIO.playBuy(); toast(`Stocked +${res.quantity_added}! Paid ${fmt(res.total_paid)}`, "good");
        await refreshState(); openSuppliersPanel();
      } catch (err) { AUDIO.playSad(); toast(err.message, "bad"); }
    });
  }

  function openShopPanel() {
    const { inventory, business } = state.game;
    openPanel(`🧸 ${business.name}`, "Adjust prices & watch unit profit margins", `
      <div class="grid-2">${inventory.map((i) => `
        <div class="sub-card">
          <div style="display:flex;justify-content:space-between;"><h4>${i.icon} ${i.name}</h4><span class="mini-pill">Stock: ${i.quantity}</span></div>
          <div class="muted">Cost ${fmt(i.avg_unit_cost)} + Pack ${fmt(i.variable_expense)}</div>
          <div style="display:flex;gap:6px;margin-top:6px;">
            <input class="input" style="width:100px;padding:6px;" type="number" id="sp-${i.product_id}" value="${Number(i.selling_price)}" />
            <button class="btn btn-primary btn-sm" data-sp="${i.product_id}">Set ₹</button>
          </div>
          <div class="${Number(i.unit_profit) >= 0 ? "positive" : "negative"}" style="font-size:12px;margin-top:4px;">Profit/unit: ${fmt(i.unit_profit)} (${i.unit_margin_pct}%)</div>
        </div>`).join("")}</div>`);
    document.querySelectorAll("[data-sp]").forEach((b) => b.addEventListener("click", async () => {
      await api("/shop/price", { method: "POST", body: JSON.stringify({ business_id: state.game.business.id, product_id: b.dataset.sp, selling_price: Number($(`sp-${b.dataset.sp}`).value) }) });
      AUDIO.playPop(); toast("Price updated!", "good"); await refreshState(); openShopPanel();
    }));
  }

  function openFinancePanel() {
    const f = state.game.finance;
    openPanel("📊 Profit & Loss Dashboard", "Deterministic Decimal financial math", `
      <div class="grid-4" style="margin-bottom:10px;">
        <div class="kpi-card"><div class="lbl">Cash</div><div class="val positive">${fmt(f.cash)}</div></div>
        <div class="kpi-card"><div class="lbl">Net Worth</div><div class="val" style="color:var(--brand-blue)">${fmt(f.net_worth)}</div></div>
        <div class="kpi-card"><div class="lbl">Revenue</div><div class="val">${fmt(f.total_revenue)}</div></div>
        <div class="kpi-card"><div class="lbl">Net Profit</div><div class="val ${Number(f.net_profit) >= 0 ? "positive" : "negative"}">${fmt(f.net_profit)}</div></div>
      </div>
      <div style="max-height:240px;overflow-y:auto;">
        <table class="tx-table"><thead><tr><th>Day</th><th>Type</th><th>Description</th><th>Amount</th></tr></thead>
          <tbody>${f.transactions.map((tx) => `<tr><td>D${tx.day_number}</td><td>${tx.tx_type}</td><td>${tx.description}</td><td class="${Number(tx.amount) >= 0 ? "positive" : "negative"}">${fmt(tx.amount)}</td></tr>`).join("")}</tbody>
        </table>
      </div>`);
  }

  function openRewardsPanel() {
    const owned = new Set(getAllOwnedRewards());
    openPanel("🏎️ City Motors & 3D Shop Upgrades", "Sports Cars, Bikes & Shop Upgrades appear directly in the 3D Open World!", `
      <div class="grid-2">${state.catalog.rewards.map((r) => `
        <div class="sub-card">
          <div style="display:flex;justify-content:space-between;"><h4>${r.icon} ${r.name}</h4><span class="mini-pill">${r.reward_type}</span></div>
          <div class="muted" style="margin:4px 0;">${fmt(r.cost)} • +${r.reputation_bonus} Rep</div>
          ${owned.has(r.id) ? `<span class="positive">✓ Owned (Check 3D World!)</span>` : `<button class="btn btn-primary btn-sm" data-br="${r.id}">Buy ${fmt(r.cost)}</button>`}
        </div>`).join("")}</div>`);
    document.querySelectorAll("[data-br]").forEach((b) => b.addEventListener("click", async () => {
      try {
        await api("/rewards/buy", { method: "POST", body: JSON.stringify({ player_id: state.playerId, business_id: state.game.business.id, reward_id: b.dataset.br }) });
        AUDIO.playLevelUp(); toast("Unlocked! Appeared in your 3D world!", "good");
        await refreshState(); openRewardsPanel();
      } catch (err) { toast(err.message, "bad"); }
    }));
  }

  function openAcademyPanel() {
    const lessons = [
      { id: "les_profit", title: "Profit = Selling − Cost − Expense", q: "Buy ₹200, Pack ₹20, Sell ₹350 → Profit?", opts: ["₹130", "₹570"], ans: 0 },
      { id: "les_assets", title: "Productive Upgrade vs Luxury", q: "Which helps your shop earn more?", opts: ["Display Shelf", "Fancy Sunglasses"], ans: 0 },
    ];
    openPanel("🎓 Business Academy", "Quick financial quizzes to boost your skills!", `<div class="grid-2">${lessons.map((l) => `
      <div class="sub-card"><h4>${l.title}</h4><p class="muted">${l.q}</p>
        <div style="display:flex;gap:6px;">${l.opts.map((o, i) => `<button class="btn btn-ghost btn-sm" data-les="${l.id}" data-ok="${i === l.ans}">${o}</button>`).join("")}</div>
      </div>`).join("")}</div>`);
    document.querySelectorAll("[data-les]").forEach((b) => b.addEventListener("click", async () => {
      if (b.dataset.ok === "true") {
        await api("/academy/complete", { method: "POST", body: JSON.stringify({ player_id: state.playerId, lesson_id: b.dataset.les }) });
        AUDIO.playLevelUp(); toast("Correct! +Skills!", "good"); await refreshState();
      } else toast("Try again!", "warn");
    }));
  }

  function openMoreMenu() {
    openPanel("✨ Explore MY BUSINESS EMPIRE", "Showroom, Academy, Parent Hub, Settings & New Game", `
      <div class="grid-3">
        <button class="sub-card" style="cursor:pointer;text-align:center;" data-go="rewards"><div style="font-size:26px;">🏎️</div><h4>Showroom & Gifts</h4></button>
        <button class="sub-card" style="cursor:pointer;text-align:center;" data-go="academy"><div style="font-size:26px;">🎓</div><h4>Academy</h4></button>
        <button class="sub-card" style="cursor:pointer;text-align:center;" data-go="stages"><div style="font-size:26px;">🏗️</div><h4>Stages</h4></button>
        <button class="sub-card" style="cursor:pointer;text-align:center;" data-go="compete"><div style="font-size:26px;">🏆</div><h4>Compete (4P)</h4></button>
        <button class="sub-card" style="cursor:pointer;text-align:center;" data-go="settings"><div style="font-size:26px;">⚙️</div><h4>Settings</h4></button>
        <button class="sub-card" style="cursor:pointer;text-align:center;" data-go="reset"><div style="font-size:26px;">🔄</div><h4>New Profile</h4></button>
      </div>`);
    document.querySelectorAll("[data-go]").forEach((b) => b.addEventListener("click", () => {
      const g = b.dataset.go;
      if (g === "reset") { localStorage.removeItem(PLAYER_ID_KEY); localStorage.removeItem(META_KEY); window.location.reload(); }
      else if (g === "settings") openSettingsPanel();
      else handleRoute(g);
    }));
  }

  function openSettingsPanel() {
    const s = state.game.settings;
    openPanel("⚙️ Settings", "Graphics quality, language & audio", `
      <div class="grid-2">
        <div class="field"><label>3D Graphics Quality</label><select id="st-gfx" class="select">
          <option value="low" ${s.graphics_quality === "low" ? "selected" : ""}>Low (Smooth Phone FPS)</option>
          <option value="medium" ${s.graphics_quality === "medium" ? "selected" : ""}>Medium</option>
          <option value="high" ${s.graphics_quality === "high" ? "selected" : ""}>High (Best Shadows)</option>
        </select></div>
        <div class="field"><label>SFX Volume (${s.sound_volume}%)</label><input id="st-sfx" type="range" min="0" max="100" value="${s.sound_volume}" style="width:100%" /></div>
      </div>
      <button id="st-save" class="btn btn-primary">Save Settings</button>
    `);
    $("st-save").addEventListener("click", async () => {
      await api(`/players/${state.playerId}/settings`, { method: "PUT", body: JSON.stringify({ graphics_quality: $("st-gfx").value, sound_volume: Number($("st-sfx").value) }) });
      toast("Saved!", "good"); await refreshState(); closePanel();
    });
  }

  window.addEventListener("DOMContentLoaded", boot);
})();
