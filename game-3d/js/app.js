/* MY BUSINESS EMPIRE — Playable 3D Game Controller
 * Connects the live 3D city, voice engine, multilingual UI, and deterministic FastAPI backend.
 * Zero API secrets stored in client code.
 */
(() => {
  const { API_BASE, PLAYER_ID_KEY } = window.MBE_CONFIG;
  const I18N = window.MBE_I18N;
  const AUDIO = window.MBE_AUDIO;
  const VOICE = window.MBE_VOICE;

  const state = {
    aiMode: "mock_dev",
    catalog: null,
    playerId: localStorage.getItem(PLAYER_ID_KEY) || null,
    game: null, // full snapshot from /players/{id}/state
    activeCustomer: null,
    chatLog: [],
    negRound: 1,
    customerFinalized: false,
    wizardStep: 0,
    wizardDraft: {
      consent: true,
      guardian_name: "Parent",
      parent_pin: "1234",
      language_code: "en",
      age_band: "8-10",
      display_name: "Aarav",
      shop_name: "Wonder Toy Shop",
      shirt: "#ff6b35",
      hair: "#2d1b0e",
      accessory: "cap",
      tutorial_skipped: false,
    },
    timeMode: 0,
    rainOn: false,
    parentUnlocked: false,
    pendingEvent: null,
  };

  // ---------- Helpers ----------
  const $ = (id) => document.getElementById(id);
  const fmt = (v) => I18N.formatINR(v);
  const t = (k) => I18N.t(k);

  function toast(msg, kind = "info") {
    const c = $("toast-container");
    const el = document.createElement("div");
    el.className = `toast ${kind}`;
    el.textContent = msg;
    c.appendChild(el);
    setTimeout(() => el.remove(), 3400);
  }

  let useLocalBackend = Boolean(window.MBE_CONFIG.IS_STATIC_HOST);

  async function api(path, opts = {}) {
    if (useLocalBackend && window.MBE_LOCAL_BACKEND) {
      return window.MBE_LOCAL_BACKEND.handle(path, opts);
    }
    try {
      const res = await fetch(`${API_BASE}${path}`, {
        headers: { "Content-Type": "application/json", ...(opts.headers || {}) },
        ...opts,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const detail = data.detail;
        const msg = typeof detail === "object" && detail?.message ? detail.message : (detail || `HTTP ${res.status}`);
        throw new Error(msg);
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

  function applyStaticTranslations() {
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      el.textContent = t(el.getAttribute("data-i18n"));
    });
    const titleEl = document.querySelector(".splash-tagline");
    if (titleEl) titleEl.textContent = t("app_tagline");
    const philEl = document.querySelector(".splash-philosophy");
    if (philEl) philEl.textContent = `"${t("core_philosophy")}"`;
    const btnNew = $("btn-new-game");
    if (btnNew) btnNew.textContent = t("start_new");
    const btnCont = $("btn-continue-game");
    if (btnCont) btnCont.textContent = t("continue_game");
    updateAiBadges();
  }

  function updateAiBadges() {
    const label = state.aiMode === "live_llm" ? `🤖 ${t("ai_mode_live")}` : `🧪 ${t("ai_mode_mock")}`;
    const cls = state.aiMode === "live_llm" ? "ai-badge-pill live" : "ai-badge-pill mock";
    [$("splash-ai-status"), $("hud-ai-badge")].forEach((el) => {
      if (!el) return;
      el.textContent = label;
      el.className = cls;
    });
  }

  function updateHUD() {
    if (!state.game) return;
    const { player, business, finance, inventory, owned_rewards, settings } = state.game;
    I18N.setLang(player.language_code);
    $("hud-lang-select").value = player.language_code;
    $("hud-cash").textContent = fmt(finance.cash);
    $("hud-nw").textContent = fmt(finance.net_worth);
    $("hud-rep").textContent = `★ ${business.reputation_score}`;
    $("hud-level").textContent = `L${player.current_level}`;
    $("hud-day").textContent = `${t("day")} ${player.day_number}`;
    $("hud-shop-name").textContent = business.name;
    const totalStock = inventory.reduce((s, i) => s + Number(i.quantity || 0), 0);
    $("hud-stock-badge").textContent = `Stock: ${totalStock}`;

    VOICE.setEnabled(settings.voice_enabled);
    AUDIO.setVolumes(settings.sound_volume, settings.music_volume);

    if (window.MBE_SCENE) {
      window.MBE_SCENE.updateAvatar(player.avatar_config || {});
      window.MBE_SCENE.setOwnedRewards(owned_rewards || []);
      window.MBE_SCENE.setQuality(settings.graphics_quality || "medium");
    }
    applyStaticTranslations();
  }

  async function refreshState() {
    if (!state.playerId) return;
    const lang = I18N.getLang();
    state.game = await api(`/players/${state.playerId}/state`);
    state.aiMode = state.game.ai_mode || state.aiMode;
    state.catalog = await api(`/catalog?lang=${state.game.player.language_code || lang}`);
    updateHUD();
  }

  function openPanel(title, subtitle, html) {
    $("panel-title").textContent = title;
    $("panel-subtitle").textContent = subtitle || "";
    $("panel-body").innerHTML = html;
    $("panel-overlay").classList.remove("hidden");
  }

  function closePanel() {
    $("panel-overlay").classList.add("hidden");
    VOICE.stopAll();
  }

  // ---------- Startup ----------
  async function boot() {
    try {
      const h = await api("/health");
      state.aiMode = h.ai_mode || "mock_dev";
      updateAiBadges();
    } catch (_) {
      $("splash-ai-status").textContent = "Backend offline — run backend/run.py";
      $("splash-ai-status").className = "ai-badge-pill mock";
    }

    if (state.playerId) {
      try {
        await refreshState();
        $("btn-continue-game").classList.remove("hidden");
      } catch (_) {
        localStorage.removeItem(PLAYER_ID_KEY);
        state.playerId = null;
      }
    }

    // Bind splash language buttons
    document.querySelectorAll("#splash-lang-row .lang-pill").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("#splash-lang-row .lang-pill").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        const lang = btn.dataset.lang;
        I18N.setLang(lang);
        state.wizardDraft.language_code = lang;
        applyStaticTranslations();
        AUDIO.playPop();
      });
    });

    $("btn-new-game").addEventListener("click", () => {
      AUDIO.unlock();
      AUDIO.playPop();
      startOnboarding();
    });

    $("btn-continue-game").addEventListener("click", () => {
      AUDIO.unlock();
      AUDIO.playPop();
      enterGame();
    });

    $("wiz-back").addEventListener("click", () => {
      AUDIO.playPop();
      if (state.wizardStep === 0) {
        $("onboarding-screen").classList.add("hidden");
        $("splash-screen").classList.remove("hidden");
      } else {
        state.wizardStep--;
        renderWizard();
      }
    });

    $("wiz-next").addEventListener("click", async () => {
      AUDIO.playPop();
      if (!captureWizardStep()) return;
      if (state.wizardStep < 2) {
        state.wizardStep++;
        renderWizard();
      } else {
        await finishOnboarding();
      }
    });

    $("panel-close").addEventListener("click", () => {
      AUDIO.playPop();
      closePanel();
    });

    $("hud-lang-select").addEventListener("change", async (e) => {
      const lang = e.target.value;
      I18N.setLang(lang);
      if (state.playerId) {
        await api(`/players/${state.playerId}/settings`, {
          method: "PUT",
          body: JSON.stringify({ language_code: lang }),
        });
        await refreshState();
      }
      toast("Language updated!", "good");
    });

    $("btn-time-toggle").addEventListener("click", () => {
      state.timeMode = (state.timeMode + 1) % 3;
      const icons = ["☀️", "🌅", "🌙"];
      $("btn-time-toggle").textContent = icons[state.timeMode];
      if (window.MBE_SCENE) window.MBE_SCENE.applyTimeMode(state.timeMode);
      AUDIO.playPop();
    });

    $("btn-weather-toggle").addEventListener("click", () => {
      state.rainOn = !state.rainOn;
      $("btn-weather-toggle").textContent = state.rainOn ? "🌧️" : "🌦️";
      if (window.MBE_SCENE) window.MBE_SCENE.setRain(state.rainOn);
      AUDIO.playPop();
    });

    $("btn-save-top").addEventListener("click", async () => {
      await refreshState();
      AUDIO.playPop();
      toast(t("saved_toast"), "good");
    });

    $("customer-callout").addEventListener("click", () => {
      openCustomerPanel(false);
    });

    document.querySelectorAll(".hud-dock .dock-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        AUDIO.playPop();
        handleOpenRoute(btn.dataset.panel);
      });
    });

    setupJoystick();

    // Hook 3D building clicks
    const hookScene = setInterval(() => {
      if (window.MBE_SCENE) {
        window.MBE_SCENE.onBuildingClick = (panel) => {
          AUDIO.playPop();
          handleOpenRoute(panel);
        };
        clearInterval(hookScene);
      }
    }, 200);
  }

  function handleOpenRoute(route) {
    if (route === "customer") openCustomerPanel(true);
    else if (route === "suppliers") openSuppliersPanel();
    else if (route === "shop") openShopPanel();
    else if (route === "finances") openFinancePanel();
    else if (route === "missions") openMissionsPanel();
    else if (route === "academy") openAcademyPanel();
    else if (route === "roadmap") openRoadmapPanel();
    else if (route === "more") openMoreMenu();
  }

  function setupJoystick() {
    const zone = $("joystick-zone");
    const knob = $("joystick-knob");
    let active = false;
    const maxR = 26;

    function update(clientX, clientY) {
      const r = zone.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      let dx = clientX - cx;
      let dy = clientY - cy;
      const dist = Math.hypot(dx, dy);
      if (dist > maxR) {
        dx = (dx / dist) * maxR;
        dy = (dy / dist) * maxR;
      }
      knob.style.transform = `translate(${dx}px, ${dy}px)`;
      if (window.MBE_SCENE) window.MBE_SCENE.setJoystick(dx / maxR, dy / maxR);
    }

    zone.addEventListener("pointerdown", (e) => {
      active = true;
      zone.setPointerCapture(e.pointerId);
      update(e.clientX, e.clientY);
    });
    zone.addEventListener("pointermove", (e) => {
      if (active) update(e.clientX, e.clientY);
    });
    zone.addEventListener("pointerup", () => {
      active = false;
      knob.style.transform = "translate(0, 0)";
      if (window.MBE_SCENE) window.MBE_SCENE.setJoystick(0, 0);
    });
  }

  // ---------- Onboarding Wizard ----------
  function startOnboarding() {
    state.wizardStep = 0;
    $("splash-screen").classList.add("hidden");
    $("onboarding-screen").classList.remove("hidden");
    renderWizard();
  }

  function renderWizard() {
    const dots = $("wizard-dots");
    dots.innerHTML = [0, 1, 2].map((i) => `<span class="wiz-dot ${i === state.wizardStep ? "active" : ""}"></span>`).join("");
    const body = $("wizard-body");
    const d = state.wizardDraft;
    $("wiz-next").textContent = state.wizardStep === 2 ? t("begin_journey") : "Next →";

    if (state.wizardStep === 0) {
      body.innerHTML = `
        <h2 style="margin:0 0 6px;">🛡️ ${t("consent_title")}</h2>
        <p class="muted">${t("consent_desc")}</p>
        <div class="field" style="margin-top:14px;">
          <label>Guardian Name</label>
          <input id="w-guardian" class="input" value="${d.guardian_name}" />
        </div>
        <div class="field">
          <label>Parent Dashboard PIN (4–12 chars)</label>
          <input id="w-pin" type="password" class="input" value="${d.parent_pin}" />
        </div>
        <label style="display:flex;gap:10px;align-items:center;font-size:13px;font-weight:700;cursor:pointer;background:#f0fdf4;padding:10px;border-radius:12px;">
          <input id="w-consent" type="checkbox" ${d.consent ? "checked" : ""} />
          <span>${t("consent_check")}</span>
        </label>
      `;
    } else if (state.wizardStep === 1) {
      body.innerHTML = `
        <h2 style="margin:0 0 6px;">🌍 ${t("choose_lang")} & ${t("choose_age")}</h2>
        <div class="chip-row" style="margin-top:12px;">
          ${[["en", "English"], ["hi", "हिन्दी (Hindi)"], ["mr", "मराठी (Marathi)"]].map(([c, lbl]) => `
            <button type="button" class="lang-pill ${d.language_code === c ? "active" : ""}" data-wlang="${c}">${lbl}</button>
          `).join("")}
        </div>
        <div class="grid-3" style="margin-top:12px;">
          ${[
            ["8-10", "Ages 8–10", "Simple shops, visual math helpers, friendly buyers"],
            ["11-13", "Ages 11–13", "Margins, discounts, suppliers & bargaining"],
            ["14-16", "Ages 14–16", "Cash flow, taxes, ROI & strategic decisions"],
          ].map(([band, title, desc]) => `
            <button type="button" class="sub-card" style="text-align:left;cursor:pointer;border:2px solid ${d.age_band === band ? "var(--brand-orange)" : "var(--border)"}" data-wage="${band}">
              <h4>${title}</h4><div class="muted">${desc}</div>
            </button>
          `).join("")}
        </div>
      `;
      body.querySelectorAll("[data-wlang]").forEach((b) => b.addEventListener("click", () => {
        d.language_code = b.dataset.wlang;
        I18N.setLang(d.language_code);
        renderWizard();
      }));
      body.querySelectorAll("[data-wage]").forEach((b) => b.addEventListener("click", () => {
        d.age_band = b.dataset.wage;
        renderWizard();
      }));
    } else {
      body.innerHTML = `
        <h2 style="margin:0 0 8px;">🧑 ${t("create_hero")}</h2>
        <div class="grid-2">
          <div class="field"><label>${t("player_name")}</label><input id="w-name" class="input" value="${d.display_name}" /></div>
          <div class="field"><label>${t("shop_name")}</label><input id="w-shop" class="input" value="${d.shop_name}" /></div>
        </div>
        <div class="field">
          <label>Outfit Color</label>
          <div class="swatch-row">
            ${["#ff6b35", "#2563eb", "#10b981", "#ec4899", "#7c3aed", "#f59e0b"].map((c) => `
              <button type="button" class="swatch ${d.shirt === c ? "active" : ""}" style="background:${c}" data-shirt="${c}"></button>
            `).join("")}
          </div>
        </div>
        <div class="field">
          <label>Headgear</label>
          <div class="chip-row">
            ${[["cap", "🧢 Cap"], ["crown", "👑 Crown"], ["none", "🙂 None"]].map(([id, lbl]) => `
              <button type="button" class="chip-btn" style="border-color:${d.accessory === id ? "var(--brand-orange)" : ""}" data-acc="${id}">${lbl}</button>
            `).join("")}
          </div>
        </div>
        <label style="display:flex;gap:8px;align-items:center;font-size:12px;font-weight:700;">
          <input id="w-skip" type="checkbox" ${d.tutorial_skipped ? "checked" : ""} />
          <span>${t("skip_tutorial")}</span>
        </label>
      `;
      body.querySelectorAll("[data-shirt]").forEach((b) => b.addEventListener("click", () => {
        d.shirt = b.dataset.shirt;
        renderWizard();
      }));
      body.querySelectorAll("[data-acc]").forEach((b) => b.addEventListener("click", () => {
        d.accessory = b.dataset.acc;
        renderWizard();
      }));
    }
  }

  function captureWizardStep() {
    const d = state.wizardDraft;
    if (state.wizardStep === 0) {
      d.guardian_name = ($("w-guardian")?.value || "Parent").trim();
      d.parent_pin = ($("w-pin")?.value || "").trim();
      d.consent = Boolean($("w-consent")?.checked);
      if (!d.consent) { toast("Parent/guardian consent is required.", "bad"); return false; }
      if (d.parent_pin.length < 4) { toast("PIN must be at least 4 characters.", "bad"); return false; }
    } else if (state.wizardStep === 2) {
      d.display_name = ($("w-name")?.value || "").trim();
      d.shop_name = ($("w-shop")?.value || "").trim();
      d.tutorial_skipped = Boolean($("w-skip")?.checked);
      if (d.display_name.length < 2 || d.shop_name.length < 2) { toast("Enter valid player & shop names.", "bad"); return false; }
    }
    return true;
  }

  async function finishOnboarding() {
    const d = state.wizardDraft;
    try {
      const created = await api("/players", {
        method: "POST",
        body: JSON.stringify({
          display_name: d.display_name,
          language_code: d.language_code,
          age_band: d.age_band,
          shop_name: d.shop_name,
          parent_consent: d.consent,
          guardian_name: d.guardian_name,
          parent_pin: d.parent_pin,
          tutorial_skipped: d.tutorial_skipped,
          avatar_config: { shirt: d.shirt, skin: "#f1c27d", hair: d.hair, accessory: d.accessory },
        }),
      });
      state.playerId = created.player.id;
      localStorage.setItem(PLAYER_ID_KEY, state.playerId);
      state.game = created;
      state.catalog = await api(`/catalog?lang=${d.language_code}`);
      AUDIO.playLevelUp();
      enterGame();
      if (!d.tutorial_skipped) {
        setTimeout(() => openTutorialModal(), 500);
      }
    } catch (err) {
      toast(err.message, "bad");
    }
  }

  function enterGame() {
    $("splash-screen").classList.add("hidden");
    $("onboarding-screen").classList.add("hidden");
    $("game-hud").classList.remove("hidden");
    if (window.MBE_SCENE) window.MBE_SCENE.setOrbitMode(false);
    updateHUD();
    spawnBackgroundCustomer();
  }

  function openTutorialModal() {
    openPanel("🎓 Quick Entrepreneur Guide", "Your ₹5,000 Starter Playbook", `
      <div class="sub-card" style="margin-bottom:12px;">
        <p style="margin:0;font-weight:700;">${t("tutorial_welcome")}</p>
      </div>
      <div class="grid-3">
        <div class="sub-card"><h4>1️⃣ Buy Stock</h4><p class="muted">Visit Suppliers to bargain for wholesale prices & bulk discounts.</p></div>
        <div class="sub-card"><h4>2️⃣ Serve Buyers</h4><p class="muted">Use your mic or chat to negotiate with AI customers in EN, HI, or MR!</p></div>
        <div class="sub-card"><h4>3️⃣ Track Profit</h4><p class="muted">Profit = Selling Price − Cost Price − Variable Expense.</p></div>
      </div>
      <div style="margin-top:16px;text-align:right;">
        <button class="btn btn-primary" id="tut-go">Let's Go! 🚀</button>
      </div>
    `);
    $("tut-go").addEventListener("click", () => {
      closePanel();
      openCustomerPanel(true);
    });
  }

  // ---------- Customer Negotiation + Voice ----------
  async function spawnBackgroundCustomer() {
    if (!state.game) return;
    try {
      const cust = await api(`/customers/spawn?player_id=${state.playerId}&business_id=${state.game.business.id}`, {
        method: "POST",
      });
      state.activeCustomer = cust;
      state.negRound = 1;
      state.customerFinalized = false;
      state.chatLog = [{ speaker: "ai", text: cust.greeting }];
      if (window.MBE_SCENE) window.MBE_SCENE.spawnCustomerVisual(cust.shirt_color);
      $("customer-callout-text").textContent = `${cust.name} wants ${cust.quantity}x ${cust.product_icon} ${cust.product_name}`;
      $("customer-callout").classList.remove("hidden");
    } catch (_) {}
  }

  async function openCustomerPanel(spawnFresh = false) {
    if (spawnFresh || !state.activeCustomer) {
      await spawnBackgroundCustomer();
    }
    if (!state.activeCustomer) return;
    $("customer-callout").classList.add("hidden");
    renderCustomerPanel();
    // Speak greeting automatically if enabled
    VOICE.speak(
      state.activeCustomer.greeting,
      I18N.getLocale(),
      state.activeCustomer.voice_pitch,
      state.activeCustomer.voice_rate
    );
  }

  function renderCustomerPanel() {
    const c = state.activeCustomer;
    const inv = state.game.inventory.find((i) => i.product_id === c.product_id);
    const unitCost = inv ? Number(inv.avg_unit_cost) : Number(c.unit_cost);
    const varExp = inv ? Number(inv.variable_expense) : 10;
    const sp = Number(c.selling_price);
    const curOffer = Math.round(Number(c.opening_offer_unit));
    const stockAvail = inv ? inv.quantity : 0;

    const profitAtOffer = (curOffer - unitCost - varExp) * c.quantity;
    const aiBadge = state.aiMode === "live_llm" ? t("ai_mode_live") : t("ai_mode_mock");

    const memNote = c.visits_count > 0
      ? `🧠 Returning buyer! Visited ${c.visits_count}x before.`
      : `👋 First-time visitor`;

    openPanel(
      `${c.product_icon} ${c.name} — ${c.personality_name}`,
      `${aiBadge} • Patience: ${Math.max(0, c.patience - state.negRound + 1)} left • ${memNote}`,
      `
        <div class="grid-3" style="margin-bottom:10px;">
          <div class="kpi-card"><div class="lbl">Wants</div><div class="val">${c.quantity}x ${c.product_name}</div></div>
          <div class="kpi-card"><div class="lbl">${t("cost_price")} / unit</div><div class="val">${fmt(unitCost + varExp)}</div></div>
          <div class="kpi-card"><div class="lbl">In Stock</div><div class="val ${stockAvail < c.quantity ? "negative" : "positive"}">${stockAvail}</div></div>
        </div>
        ${stockAvail < c.quantity ? `<div class="profit-preview bad">⚠️ ${t("no_stock_warning")} <button class="btn btn-sm btn-primary" id="btn-go-sup" style="margin-left:8px;">Open Suppliers</button></div>` : ""}

        <div class="chat-log" id="cust-chat-log">
          ${state.chatLog.map((m) => `<div class="bubble ${m.speaker}">${m.text}</div>`).join("")}
        </div>

        <div id="profit-preview-box" class="profit-preview ${profitAtOffer >= 0 ? "good" : "bad"}">
          If sold at ${fmt(curOffer)}/unit → Total ${fmt(curOffer * c.quantity)} |
          ${profitAtOffer >= 0 ? `${t("profit")}: +${fmt(profitAtOffer)}` : `${t("loss")}: ${fmt(profitAtOffer)}`}
        </div>

        <div class="chip-row">
          <button class="chip-btn" data-qoffer="${sp}">Shop Price (${fmt(sp)})</button>
          <button class="chip-btn" data-qoffer="${Math.max(50, sp - 40)}">-₹40 Discount (${fmt(Math.max(50, sp - 40))})</button>
          <button class="chip-btn" data-qoffer="${Math.round((sp + curOffer) / 2)}">Meet Halfway (${fmt(Math.round((sp + curOffer) / 2))})</button>
          <button class="chip-btn" data-qoffer="${Math.round(unitCost + varExp)}">Break-Even (${fmt(Math.round(unitCost + varExp))})</button>
        </div>

        <div class="voice-bar" style="margin-bottom:10px;">
          <button id="btn-mic-talk" class="mic-btn">🎤 ${t("talk_mic")}</button>
          <input id="cust-msg-input" class="input" style="flex:1;min-width:160px;" placeholder="Speak or type e.g. '₹${sp - 30} each' or ask about quality" />
          <button id="btn-cust-send" class="btn btn-secondary btn-sm">${t("send")}</button>
        </div>

        <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;">
          <div style="display:flex;gap:8px;align-items:center;">
            <label style="font-size:12px;font-weight:800;">Counter ₹/unit:</label>
            <input id="cust-offer-num" type="number" class="input" style="width:110px;padding:7px 10px;" value="${sp}" min="1" />
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button id="btn-accept-offer" class="btn btn-success btn-sm" ${state.customerFinalized || stockAvail < c.quantity ? "disabled" : ""}>✅ ${t("accept_deal")} (${fmt(curOffer)})</button>
            <button id="btn-send-counter" class="btn btn-primary btn-sm" ${state.customerFinalized ? "disabled" : ""}>💬 ${t("send_offer")}</button>
            <button id="btn-cust-leave" class="btn btn-ghost btn-sm">${t("decline")}</button>
          </div>
        </div>
        ${!VOICE.isSupportedSTT() ? `<p class="muted" style="margin:8px 0 0;">ℹ️ ${t("voice_fallback_note")}</p>` : ""}
      `
    );

    const logEl = $("cust-chat-log");
    logEl.scrollTop = logEl.scrollHeight;

    const btnGoSup = $("btn-go-sup");
    if (btnGoSup) btnGoSup.addEventListener("click", openSuppliersPanel);

    const offerInput = $("cust-offer-num");
    const updatePreview = () => {
      const val = Number(offerInput.value || 0);
      const prof = (val - unitCost - varExp) * c.quantity;
      const box = $("profit-preview-box");
      box.className = `profit-preview ${prof >= 0 ? "good" : "bad"}`;
      box.textContent = `If sold at ${fmt(val)}/unit → Total ${fmt(val * c.quantity)} | ${prof >= 0 ? t("profit") + ": +" + fmt(prof) : t("loss") + ": " + fmt(prof)}`;
    };
    offerInput.addEventListener("input", updatePreview);
    updatePreview();

    document.querySelectorAll("[data-qoffer]").forEach((b) => {
      b.addEventListener("click", () => {
        offerInput.value = b.dataset.qoffer;
        $("cust-msg-input").value = `I can offer ₹${b.dataset.qoffer} each.`;
        updatePreview();
      });
    });

    $("btn-mic-talk").addEventListener("click", () => {
      const micBtn = $("btn-mic-talk");
      VOICE.startListening({
        locale: I18N.getLocale(),
        onState: (isListening) => {
          micBtn.classList.toggle("listening", isListening);
          micBtn.textContent = isListening ? `🔴 ${t("listening")}` : `🎤 ${t("talk_mic")}`;
        },
        onResult: (transcript) => {
          $("cust-msg-input").value = transcript;
          sendCustomerTurn(transcript, null);
        },
        onError: () => {
          toast(t("voice_fallback_note"), "warn");
        },
      });
    });

    $("btn-cust-send").addEventListener("click", () => {
      const msg = $("cust-msg-input").value.trim();
      if (!msg) return;
      sendCustomerTurn(msg, null);
    });

    $("btn-send-counter").addEventListener("click", () => {
      const num = Number(offerInput.value);
      if (!num || num <= 0) return;
      sendCustomerTurn(`I can offer ${fmt(num)} per unit.`, num);
    });

    $("btn-accept-offer").addEventListener("click", () => {
      completeSale(Number(c.opening_offer_unit), 8);
    });

    $("btn-cust-leave").addEventListener("click", () => {
      VOICE.stopAll();
      if (window.MBE_SCENE) window.MBE_SCENE.dismissCustomer();
      state.activeCustomer = null;
      closePanel();
      setTimeout(spawnBackgroundCustomer, 2000);
    });
  }

  async function sendCustomerTurn(message, explicitOffer) {
    const c = state.activeCustomer;
    if (!c || state.customerFinalized) return;
    state.chatLog.push({ speaker: "player", text: message });
    try {
      const res = await api("/customers/chat", {
        method: "POST",
        body: JSON.stringify({
          player_id: state.playerId,
          business_id: state.game.business.id,
          customer_id: c.customer_id,
          product_id: c.product_id,
          quantity: c.quantity,
          round_number: state.negRound,
          message,
          explicit_offer_unit: explicitOffer,
          customer_budget_unit: c.budget_token,
        }),
      });
      state.aiMode = res.ai_mode || state.aiMode;
      state.chatLog.push({ speaker: "ai", text: res.reply });
      if (res.teaching_tip) state.chatLog.push({ speaker: "tip", text: `💡 ${res.teaching_tip}` });

      VOICE.speak(res.reply, I18N.getLocale(), c.voice_pitch, c.voice_rate);

      if (res.decision === "accept") {
        const agreedUnit = explicitOffer || Number((message.match(/\d+/) || [c.opening_offer_unit])[0]);
        await completeSale(agreedUnit, res.satisfaction_delta || 8);
      } else if (res.decision === "counter") {
        state.negRound++;
        c.opening_offer_unit = Number(res.customer_offer_unit);
        renderCustomerPanel();
      } else if (res.decision === "walk_away") {
        state.customerFinalized = true;
        AUDIO.playSad();
        if (window.MBE_SCENE) window.MBE_SCENE.dismissCustomer();
        renderCustomerPanel();
        toast(`${c.name} walked away.`, "warn");
        await refreshState();
        setTimeout(() => { state.activeCustomer = null; spawnBackgroundCustomer(); }, 2800);
      } else {
        renderCustomerPanel();
      }
    } catch (err) {
      toast(err.message, "bad");
    }
  }

  async function completeSale(agreedUnit, satDelta = 8) {
    const c = state.activeCustomer;
    if (!c || state.customerFinalized) return;
    try {
      const res = await api("/customers/sell", {
        method: "POST",
        body: JSON.stringify({
          player_id: state.playerId,
          business_id: state.game.business.id,
          customer_id: c.customer_id,
          product_id: c.product_id,
          quantity: c.quantity,
          agreed_unit_price: agreedUnit,
          discount_total: 0,
          satisfaction_delta: satDelta,
          idempotency_key: `sale-${state.playerId}-${Date.now()}`,
        }),
      });
      state.customerFinalized = true;
      const netProf = Number(res.net_profit);
      if (netProf >= 0) {
        AUDIO.playCashRegister();
        if (window.MBE_SCENE) window.MBE_SCENE.celebrateCustomer();
        toast(`Sold! Revenue ${fmt(res.revenue)} | Net Profit +${fmt(netProf)}`, "good");
      } else {
        AUDIO.playSad();
        toast(`Sold at a LOSS: ${fmt(netProf)}. Check cost price!`, "bad");
      }
      await refreshState();
      renderCustomerPanel();
      setTimeout(() => { state.activeCustomer = null; spawnBackgroundCustomer(); }, 3000);
    } catch (err) {
      toast(err.message, "bad");
    }
  }

  // ---------- Supplier Negotiation ----------
  function openSuppliersPanel() {
    const { suppliers, products } = state.catalog;
    const toyProducts = products.filter((p) => p.category_id === "toy_shop");
    openPanel(
      `🚚 ${t("suppliers")}`,
      "Compare quality, MOQ, bulk discounts & negotiate wholesale prices!",
      `
        <div class="grid-2" style="margin-bottom:14px;">
          <div class="field">
            <label>Select Supplier</label>
            <select id="sup-sel" class="select">
              ${suppliers.map((s) => `<option value="${s.id}">${s.name} (${"★".repeat(s.quality_rating)} • Deliv ${fmt(s.delivery_charge)})</option>`).join("")}
            </select>
          </div>
          <div class="field">
            <label>Select Toy Product</label>
            <select id="sup-prod" class="select">
              ${toyProducts.map((p) => `<option value="${p.id}">${p.icon} ${p.name} (Base ${fmt(p.base_cost)})</option>`).join("")}
            </select>
          </div>
        </div>
        <div id="sup-card-info" class="sub-card" style="margin-bottom:12px;"></div>
        <div class="grid-2">
          <div class="field"><label>Order Quantity</label><input id="sup-qty" type="number" class="input" value="5" min="1" /></div>
          <div class="field"><label>Your Offer ₹/unit</label><input id="sup-offer" type="number" class="input" value="200" min="1" /></div>
        </div>
        <div id="sup-reply" class="profit-preview good hidden"></div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:flex-end;">
          <button id="btn-sup-neg" class="btn btn-secondary">💬 ${t("negotiate_price")}</button>
          <button id="btn-sup-buy" class="btn btn-success">🛒 ${t("buy_stock")}</button>
        </div>
      `
    );

    let agreedUnitPrice = null;

    const refreshInfo = () => {
      const sup = suppliers.find((s) => s.id === $("sup-sel").value);
      const prod = toyProducts.find((p) => p.id === $("sup-prod").value);
      const qty = Math.max(1, Number($("sup-qty").value || sup.min_order_qty));
      const base = Math.round(Number(prod.base_cost) * Number(sup.price_multiplier));
      const discApplied = qty >= sup.bulk_discount_qty;
      const quoted = discApplied ? Math.round(base * (1 - Number(sup.bulk_discount_pct) / 100)) : base;
      if (agreedUnitPrice === null) $("sup-offer").value = quoted;
      $("sup-card-info").innerHTML = `
        <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;">
          <div>
            <strong>${sup.name}</strong> <span class="muted">(${sup.supplier_type.replace("_", " ")})</span>
            <p class="muted" style="margin:4px 0;">"${sup.greeting}"</p>
          </div>
          <div style="text-align:right;font-size:12px;">
            <div>MOQ: <strong>${sup.min_order_qty}</strong> • Bulk ${sup.bulk_discount_pct}% off at ${sup.bulk_discount_qty}+</div>
            <div>Delivery: <strong>${fmt(sup.delivery_charge)}</strong> (${sup.delivery_days}d)</div>
            <div>Quote: <strong>${fmt(quoted)}/unit</strong> ${discApplied ? "🎉 Bulk!" : ""}</div>
          </div>
        </div>
      `;
    };

    ["sup-sel", "sup-prod", "sup-qty"].forEach((id) => $(id).addEventListener("change", () => {
      agreedUnitPrice = null;
      refreshInfo();
    }));
    refreshInfo();

    $("btn-sup-neg").addEventListener("click", async () => {
      try {
        const res = await api("/suppliers/negotiate", {
          method: "POST",
          body: JSON.stringify({
            player_id: state.playerId,
            business_id: state.game.business.id,
            supplier_id: $("sup-sel").value,
            product_id: $("sup-prod").value,
            quantity: Number($("sup-qty").value),
            offer_unit_price: Number($("sup-offer").value),
          }),
        });
        const box = $("sup-reply");
        box.classList.remove("hidden");
        box.className = `profit-preview ${res.decision === "accept" ? "good" : "bad"}`;
        box.textContent = res.reply;
        VOICE.speak(res.reply, I18N.getLocale(), 0.92, 0.98);
        if (res.decision === "accept") {
          agreedUnitPrice = Number(res.agreed_unit_price);
          $("sup-offer").value = agreedUnitPrice;
        } else {
          agreedUnitPrice = Number(res.counter_unit_price);
          $("sup-offer").value = agreedUnitPrice;
        }
      } catch (err) {
        toast(err.message, "bad");
      }
    });

    $("btn-sup-buy").addEventListener("click", async () => {
      try {
        const priceToUse = Number($("sup-offer").value);
        const res = await api("/suppliers/buy", {
          method: "POST",
          body: JSON.stringify({
            player_id: state.playerId,
            business_id: state.game.business.id,
            supplier_id: $("sup-sel").value,
            product_id: $("sup-prod").value,
            quantity: Number($("sup-qty").value),
            agreed_unit_price: priceToUse,
            idempotency_key: `buy-${state.playerId}-${Date.now()}`,
          }),
        });
        AUDIO.playBuy();
        toast(`Stocked +${res.quantity_added}! Paid ${fmt(res.total_paid)}`, "good");
        await refreshState();
        openSuppliersPanel();
      } catch (err) {
        AUDIO.playSad();
        toast(err.message, "bad");
      }
    });
  }

  // ---------- Shop & Pricing ----------
  function openShopPanel() {
    const { inventory, business } = state.game;
    openPanel(
      `🧸 ${business.name}`,
      "Manage inventory & set selling prices wisely — watch profit margins!",
      `
        <div class="grid-2">
          ${inventory.map((i) => {
            const prof = Number(i.unit_profit);
            return `
              <div class="sub-card">
                <div style="display:flex;justify-content:space-between;align-items:center;">
                  <h4>${i.icon} ${i.name}</h4>
                  <span class="mini-pill">Stock: ${i.quantity}</span>
                </div>
                <div class="muted" style="margin-bottom:8px;">
                  Cost: ${fmt(i.avg_unit_cost)} + Pack: ${fmt(i.variable_expense)} • Suggested: ${fmt(i.suggested_price)}
                </div>
                <div style="display:flex;gap:8px;align-items:center;">
                  <input class="input" style="padding:7px 10px;width:110px;" type="number" id="sp-${i.product_id}" value="${Number(i.selling_price)}" />
                  <button class="btn btn-primary btn-sm" data-saveprice="${i.product_id}">Set ₹</button>
                </div>
                <div style="margin-top:6px;font-size:12px;" class="${prof >= 0 ? "positive" : "negative"}">
                  ${prof >= 0 ? `Profit/unit: +${fmt(prof)} (${i.unit_margin_pct}%)` : `LOSS/unit: ${fmt(prof)}`}
                </div>
              </div>
            `;
          }).join("")}
        </div>
      `
    );
    document.querySelectorAll("[data-saveprice]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const pid = btn.dataset.saveprice;
        const val = Number($(`sp-${pid}`).value);
        try {
          await api("/shop/price", {
            method: "POST",
            body: JSON.stringify({
              business_id: state.game.business.id,
              product_id: pid,
              selling_price: val,
            }),
          });
          AUDIO.playPop();
          toast("Price updated!", "good");
          await refreshState();
          openShopPanel();
        } catch (err) {
          toast(err.message, "bad");
        }
      });
    });
  }

  // ---------- Financial Dashboard ----------
  function openFinancePanel() {
    const f = state.game.finance;
    const maxBar = Math.max(100, Number(f.total_revenue), Number(f.total_cogs) + Number(f.total_expenses), Math.abs(Number(f.net_profit)));
    const barH = (v) => Math.max(6, Math.round((Math.abs(Number(v)) / maxBar) * 100));

    openPanel(
      `📊 ${t("finances")} — Profit & Loss`,
      "100% deterministic Decimal financial engine (separate from AI).",
      `
        <div class="grid-4" style="margin-bottom:12px;">
          <div class="kpi-card"><div class="lbl">${t("cash")}</div><div class="val positive">${fmt(f.cash)}</div></div>
          <div class="kpi-card"><div class="lbl">${t("net_worth")}</div><div class="val" style="color:var(--brand-blue)">${fmt(f.net_worth)}</div></div>
          <div class="kpi-card"><div class="lbl">${t("revenue")}</div><div class="val">${fmt(f.total_revenue)}</div></div>
          <div class="kpi-card"><div class="lbl">${t("net_profit")}</div><div class="val ${Number(f.net_profit) >= 0 ? "positive" : "negative"}">${fmt(f.net_profit)}</div></div>
        </div>
        <div class="grid-3" style="margin-bottom:12px;">
          <div class="sub-card"><strong>Gross Profit:</strong> ${fmt(f.gross_profit)} (${f.gross_margin_pct}%)</div>
          <div class="sub-card"><strong>Inventory Value:</strong> ${fmt(f.inventory_value)}</div>
          <div class="sub-card"><strong>${t("tax")}:</strong> ${fmt(f.tax_paid)}</div>
        </div>
        <div class="sub-card" style="margin-bottom:14px;">
          <h4 style="margin-bottom:8px;">Visual P&L Breakdown</h4>
          <svg viewBox="0 0 360 125" style="width:100%;max-height:130px;">
            <rect x="35" y="${105 - barH(f.total_revenue)}" width="62" height="${barH(f.total_revenue)}" rx="8" fill="#2563eb"/>
            <text x="66" y="120" text-anchor="middle" font-size="11" font-weight="700" fill="#334155">Revenue</text>
            <rect x="148" y="${105 - barH(Number(f.total_cogs) + Number(f.total_expenses))}" width="62" height="${barH(Number(f.total_cogs) + Number(f.total_expenses))}" rx="8" fill="#f59e0b"/>
            <text x="179" y="120" text-anchor="middle" font-size="11" font-weight="700" fill="#334155">Costs</text>
            <rect x="262" y="${105 - barH(f.net_profit)}" width="62" height="${barH(f.net_profit)}" rx="8" fill="${Number(f.net_profit) >= 0 ? "#16a34a" : "#dc2626"}"/>
            <text x="293" y="120" text-anchor="middle" font-size="11" font-weight="700" fill="#334155">Net Profit</text>
          </svg>
        </div>
        <h4 style="margin:0 0 6px;">${t("tx_history")}</h4>
        <div style="max-height:220px;overflow-y:auto;">
          <table class="tx-table">
            <thead><tr><th>Day</th><th>Type</th><th>Description</th><th>Amount</th></tr></thead>
            <tbody>
              ${f.transactions.map((tx) => `
                <tr>
                  <td>D${tx.day_number}</td>
                  <td>${tx.tx_type}</td>
                  <td>${tx.description}</td>
                  <td class="${Number(tx.amount) >= 0 ? "positive" : "negative"}">${fmt(tx.amount)}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      `
    );
  }

  // ---------- Missions & Random Events ----------
  function openMissionsPanel() {
    const { missions, player } = state.game;
    const lang = player.language_code;
    const ev = state.pendingEvent || state.game.progress_stats.active_event;

    openPanel(
      `🎯 ${t("missions")}`,
      "Complete smart business challenges to earn cash, reputation & skills!",
      `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;flex-wrap:wrap;gap:8px;">
          <span class="muted">Day ${player.day_number} • Daily shop rent: ${fmt(state.game.business.daily_rent)}</span>
          <button id="btn-next-day" class="btn btn-secondary btn-sm">🌙 ${t("next_day")} (+ Event)</button>
        </div>
        ${ev ? `
          <div class="sub-card" style="border:2px solid var(--brand-amber);background:#fffbeb;margin-bottom:14px;">
            <h4>${ev.icon} ${ev.title[lang] || ev.title.en}</h4>
            <p class="muted" style="margin:4px 0 10px;">${ev.description[lang] || ev.description.en}</p>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              ${ev.choices.map((ch) => `<button class="btn btn-primary btn-sm" data-evid="${ev.id}" data-chid="${ch.id}">${ch.label[lang] || ch.label.en}</button>`).join("")}
            </div>
          </div>
        ` : ""}
        <div class="grid-2">
          ${missions.map((m) => {
            const pct = Math.min(100, Math.round((Number(m.progress) / Number(m.target)) * 100));
            return `
              <div class="sub-card">
                <div style="display:flex;justify-content:space-between;gap:6px;">
                  <h4>${m.title}</h4>
                  <span class="mini-pill">+${fmt(m.reward_cash)}</span>
                </div>
                <p class="muted" style="margin:2px 0;">${m.description}</p>
                <div class="prog-bar"><div class="prog-fill ${m.completed ? "" : "orange"}" style="width:${pct}%"></div></div>
                <div style="display:flex;justify-content:space-between;align-items:center;margin-top:6px;font-size:12px;">
                  <span>${Number(m.progress)} / ${Number(m.target)}</span>
                  ${m.claimed ? `<span class="positive">✓ Claimed</span>` : m.completed ? `<button class="btn btn-success btn-sm" data-claim="${m.id}">Claim Reward</button>` : `<span class="muted">${m.skill_tag}</span>`}
                </div>
              </div>
            `;
          }).join("")}
        </div>
      `
    );

    $("btn-next-day").addEventListener("click", async () => {
      try {
        const res = await api(`/day/advance?player_id=${state.playerId}&business_id=${state.game.business.id}`, { method: "POST" });
        const evNew = await api(`/events/next?player_id=${state.playerId}&business_id=${state.game.business.id}`, { method: "POST" });
        state.pendingEvent = evNew;
        if (evNew.weather === "rain" && window.MBE_SCENE) {
          state.rainOn = true;
          window.MBE_SCENE.setRain(true);
        }
        toast(`Day ${res.day_number}! Paid rent ${fmt(res.rent_paid)}. New event arrived!`, "warn");
        await refreshState();
        openMissionsPanel();
      } catch (err) {
        toast(err.message, "bad");
      }
    });

    document.querySelectorAll("[data-claim]").forEach((b) => {
      b.addEventListener("click", async () => {
        try {
          const res = await api("/missions/claim", {
            method: "POST",
            body: JSON.stringify({
              player_id: state.playerId,
              business_id: state.game.business.id,
              mission_id: b.dataset.claim,
            }),
          });
          AUDIO.playLevelUp();
          toast(`Reward claimed: +${fmt(res.reward_cash)}!`, "good");
          await refreshState();
          openMissionsPanel();
        } catch (err) {
          toast(err.message, "bad");
        }
      });
    });

    document.querySelectorAll("[data-chid]").forEach((b) => {
      b.addEventListener("click", async () => {
        try {
          const res = await api("/events/resolve", {
            method: "POST",
            body: JSON.stringify({
              player_id: state.playerId,
              business_id: state.game.business.id,
              event_id: b.dataset.evid,
              choice_id: b.dataset.chid,
            }),
          });
          state.pendingEvent = null;
          AUDIO.playPop();
          toast(res.outcome, "good");
          await refreshState();
          openMissionsPanel();
        } catch (err) {
          toast(err.message, "bad");
        }
      });
    });
  }

  // ---------- More Hub ----------
  function openMoreMenu() {
    openPanel("✨ Explore Empire", "Academy, Upgrades, 7 Levels, Real Estate Preview, Parent Hub & Settings", `
      <div class="grid-3">
        <button class="sub-card" style="cursor:pointer;text-align:center;" data-go="academy"><div style="font-size:28px;">🎓</div><h4>${t("academy")}</h4><div class="muted">Short quizzes & skills</div></button>
        <button class="sub-card" style="cursor:pointer;text-align:center;" data-go="rewards"><div style="font-size:28px;">🎁</div><h4>${t("rewards")}</h4><div class="muted">3D Upgrades & Luxury</div></button>
        <button class="sub-card" style="cursor:pointer;text-align:center;" data-go="roadmap"><div style="font-size:28px;">🏙️</div><h4>${t("roadmap")}</h4><div class="muted">20 Businesses & Levels</div></button>
        <button class="sub-card" style="cursor:pointer;text-align:center;" data-go="realestate"><div style="font-size:28px;">🏘️</div><h4>Real Estate</h4><div class="muted">Level 4 Preview</div></button>
        <button class="sub-card" style="cursor:pointer;text-align:center;" data-go="parent"><div style="font-size:28px;">🛡️</div><h4>${t("parent_dash")}</h4><div class="muted">PIN-protected analytics</div></button>
        <button class="sub-card" style="cursor:pointer;text-align:center;" data-go="settings"><div style="font-size:28px;">⚙️</div><h4>${t("settings")}</h4><div class="muted">Audio, Graphics, Voice</div></button>
      </div>
    `);
    document.querySelectorAll("[data-go]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const g = btn.dataset.go;
        if (g === "academy") openAcademyPanel();
        else if (g === "rewards") openRewardsPanel();
        else if (g === "roadmap") openRoadmapPanel();
        else if (g === "realestate") openRealEstatePanel();
        else if (g === "parent") openParentPanel();
        else if (g === "settings") openSettingsPanel();
      });
    });
  }

  function openAcademyPanel() {
    const done = new Set(state.game.progress_stats.completed_lessons || []);
    const lessons = [
      { id: "les_profit", title: "What is Profit?", body: "If you buy a teddy for ₹220, spend ₹12 packing, and sell it for ₹400 → Profit = ₹400 − ₹220 − ₹12 = ₹168!", q: "What is Profit when Revenue = ₹500 and Total Cost = ₹350?", opts: ["₹150", "₹850", "₹500"], ans: 0 },
      { id: "les_discount", title: "Smart Discounts", body: "A huge discount can turn a profit into a loss! Always check Cost Price before saying yes to a bargainer.", q: "Should you give a ₹200 discount if your profit is only ₹120?", opts: ["No, you'll lose ₹80", "Yes, always say yes"], ans: 0 },
      { id: "les_assets", title: "Business Upgrades vs Luxury", body: "A delivery bicycle helps you earn MORE money (productive asset). A jacket looks cool but reduces cash (luxury spending).", q: "Which is a productive business upgrade?", opts: ["Display Shelf", "Fancy Sunglasses"], ans: 0 },
    ];
    openPanel("🎓 Business Academy", "Learn by doing — earn skill points!", `
      <div class="grid-2">
        ${lessons.map((l) => `
          <div class="sub-card">
            <h4>${done.has(l.id) ? "✅" : "📘"} ${l.title}</h4>
            <p class="muted">${l.body}</p>
            <p style="font-size:13px;font-weight:700;margin:8px 0 6px;">Quiz: ${l.q}</p>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              ${l.opts.map((o, idx) => `<button class="btn btn-sm ${idx === l.ans ? "btn-ghost" : "btn-ghost"}" data-les="${l.id}" data-ok="${idx === l.ans}">${o}</button>`).join("")}
            </div>
          </div>
        `).join("")}
      </div>
    `);
    document.querySelectorAll("[data-les]").forEach((b) => {
      b.addEventListener("click", async () => {
        if (b.dataset.ok === "true") {
          await api("/academy/complete", {
            method: "POST",
            body: JSON.stringify({ player_id: state.playerId, lesson_id: b.dataset.les }),
          });
          AUDIO.playLevelUp();
          toast("Correct! +Skills earned!", "good");
          await refreshState();
          openAcademyPanel();
        } else {
          AUDIO.playSad();
          toast("Not quite — re-read the example and try again!", "warn");
        }
      });
    });
  }

  function openRewardsPanel() {
    const owned = new Set(state.game.owned_rewards || []);
    const { rewards } = state.catalog;
    openPanel(`🎁 ${t("rewards")}`, "Productive upgrades appear right outside your 3D Toy Shop!", `
      <div class="grid-2">
        ${rewards.map((r) => `
          <div class="sub-card" style="border:2px solid ${r.reward_type === "productive" ? "#bbf7d0" : "#fed7aa"}">
            <div style="display:flex;justify-content:space-between;">
              <h4>${r.icon} ${r.name}</h4>
              <span class="mini-pill">${r.reward_type === "productive" ? t("productive") : t("luxury")}</span>
            </div>
            <div class="muted" style="margin:6px 0;">Cost: ${fmt(r.cost)} • +${r.reputation_bonus} Rep • Level ${r.level_required}+</div>
            ${owned.has(r.id)
              ? `<span class="positive">✓ Owned</span>`
              : `<button class="btn btn-sm ${r.reward_type === "productive" ? "btn-success" : "btn-primary"}" data-buyrew="${r.id}" ${state.game.player.current_level < r.level_required ? "disabled" : ""}>Buy for ${fmt(r.cost)}</button>`}
          </div>
        `).join("")}
      </div>
    `);
    document.querySelectorAll("[data-buyrew]").forEach((b) => {
      b.addEventListener("click", async () => {
        try {
          await api("/rewards/buy", {
            method: "POST",
            body: JSON.stringify({
              player_id: state.playerId,
              business_id: state.game.business.id,
              reward_id: b.dataset.buyrew,
            }),
          });
          AUDIO.playLevelUp();
          toast("Unlocked! Check your 3D Toy Shop!", "good");
          await refreshState();
          openRewardsPanel();
        } catch (err) {
          toast(err.message, "bad");
        }
      });
    });
  }

  function openRoadmapPanel() {
    const { levels, categories } = state.catalog;
    const prog = state.game.progression;
    openPanel("🏙️ 7-Level Empire Roadmap & 20 Industries", `Level ${prog.current_level} • Progress to Next: ${prog.progress_pct}%`, `
      <div class="grid-2" style="margin-bottom:14px;">
        ${levels.map((l) => `
          <div class="sub-card" style="border:2px solid ${l.level === state.game.player.current_level ? "var(--brand-orange)" : "var(--border)"}">
            <h4>L${l.level}: ${l.title}</h4>
            <div class="muted">Target Net Worth: <strong>${fmt(l.required_net_worth)}</strong> • Rep ${l.required_reputation}+ • Missions ${l.required_missions}+</div>
          </div>
        `).join("")}
      </div>
      <h4>All 20 Business Categories (Phase 1 MVP: Toy Shop playable)</h4>
      <div class="chip-row" style="margin-top:8px;">
        ${categories.map((c) => `<span class="mini-pill" style="background:${c.is_mvp_playable ? "#bbf7d0" : "#e2e8f0"};">${c.is_mvp_playable ? "▶ " : "🔒 "}${c.name} (L${c.unlock_level})</span>`).join("")}
      </div>
    `);
  }

  function openRealEstatePanel() {
    const props = state.catalog.properties || [];
    openPanel("🏘️ Real Estate Market (Unlocks Level 4)", "Inspect locations, rental income & maintenance before investing!", `
      <div class="grid-2">
        ${props.map((pr) => `
          <div class="sub-card">
            <h4>${pr.name}</h4>
            <div class="muted">Type: ${pr.property_type} • Location Score: ${pr.location_score}/100</div>
            <div style="margin-top:6px;font-size:13px;">
              Price: <strong>${fmt(pr.purchase_price)}</strong><br/>
              Rent Income: <span class="positive">${fmt(pr.monthly_rent_income)}/mo</span> • Maintenance: ${fmt(pr.maintenance_cost)}/mo
            </div>
          </div>
        `).join("")}
      </div>
      <p class="muted" style="margin-top:12px;">Reach Level 4 (Smart Investor — ₹5,00,000 net worth + strong reputation) to purchase & renovate properties!</p>
    `);
  }

  function openParentPanel() {
    if (!state.parentUnlocked) {
      openPanel(`🛡️ ${t("parent_dash")}`, "Enter Parent PIN (default: 1234 if unchanged)", `
        <div class="field"><label>Parent PIN</label><input id="p-pin-in" type="password" class="input" placeholder="1234" /></div>
        <button id="p-pin-go" class="btn btn-primary">Unlock Dashboard</button>
      `);
      $("p-pin-go").addEventListener("click", () => {
        state.parentUnlocked = true;
        state.cachedPin = $("p-pin-in").value || "1234";
        openParentPanel();
      });
      return;
    }
    const { skills, progress_stats, parent_controls, player } = state.game;
    openPanel(`🛡️ ${t("parent_dash")}`, `Child: ${player.display_name} • Age Band: ${player.age_band}`, `
      <div class="grid-3" style="margin-bottom:12px;">
        <div class="kpi-card"><div class="lbl">Sales Completed</div><div class="val positive">${progress_stats.total_sales_count}</div></div>
        <div class="kpi-card"><div class="lbl">Lessons Done</div><div class="val">${(progress_stats.completed_lessons || []).length}</div></div>
        <div class="kpi-card"><div class="lbl">Walk-aways</div><div class="val">${progress_stats.total_walkaways}</div></div>
      </div>
      <h4 style="margin:0 0 8px;">11 Educational Skills</h4>
      <div class="grid-2" style="margin-bottom:14px;">
        ${skills.map((s) => `
          <div class="sub-card" style="padding:10px;">
            <div style="display:flex;justify-content:space-between;font-size:12px;font-weight:700;">
              <span>${s.skill_name.replace(/_/g, " ")}</span><span>${s.score}/100</span>
            </div>
            <div class="prog-bar"><div class="prog-fill" style="width:${s.score}%"></div></div>
          </div>
        `).join("")}
      </div>
      <div class="sub-card">
        <h4>Safety & Play Controls</h4>
        <div class="grid-2">
          <div class="field"><label>Daily Play Limit (min)</label><input id="pc-max" type="number" class="input" value="${parent_controls.max_daily_minutes}" /></div>
          <div class="field"><label>Age Difficulty</label>
            <select id="pc-age" class="select">
              <option value="8-10" ${player.age_band === "8-10" ? "selected" : ""}>8–10</option>
              <option value="11-13" ${player.age_band === "11-13" ? "selected" : ""}>11–13</option>
              <option value="14-16" ${player.age_band === "14-16" ? "selected" : ""}>14–16</option>
            </select>
          </div>
        </div>
        <label style="display:flex;gap:8px;align-items:center;font-size:13px;font-weight:700;margin-bottom:10px;">
          <input id="pc-voice" type="checkbox" ${parent_controls.voice_allowed ? "checked" : ""} /> Allow Microphone Voice Interaction
        </label>
        <button id="pc-save" class="btn btn-primary btn-sm">Save Parent Controls</button>
      </div>
    `);
    $("pc-save").addEventListener("click", async () => {
      try {
        await api(`/players/${state.playerId}/parent-controls`, {
          method: "PUT",
          body: JSON.stringify({
            parent_pin: state.cachedPin || "1234",
            age_band: $("pc-age").value,
            max_daily_minutes: Number($("pc-max").value),
            voice_allowed: $("pc-voice").checked,
          }),
        });
        toast("Parent controls updated!", "good");
        await refreshState();
      } catch (err) {
        state.parentUnlocked = false;
        toast(err.message, "bad");
        openParentPanel();
      }
    });
  }

  function openSettingsPanel() {
    const s = state.game.settings;
    openPanel(`⚙️ ${t("settings")}`, "Customize language, audio, graphics & voice", `
      <div class="grid-2">
        <div class="field"><label>Language</label>
          <select id="st-lang" class="select">
            <option value="en" ${s.language_code === "en" ? "selected" : ""}>English</option>
            <option value="hi" ${s.language_code === "hi" ? "selected" : ""}>हिन्दी (Hindi)</option>
            <option value="mr" ${s.language_code === "mr" ? "selected" : ""}>मराठी (Marathi)</option>
          </select>
        </div>
        <div class="field"><label>3D Graphics Quality (Android Perf)</label>
          <select id="st-gfx" class="select">
            <option value="low" ${s.graphics_quality === "low" ? "selected" : ""}>Low (Battery Saver)</option>
            <option value="medium" ${s.graphics_quality === "medium" ? "selected" : ""}>Medium (Balanced)</option>
            <option value="high" ${s.graphics_quality === "high" ? "selected" : ""}>High (Crisp Shadows)</option>
          </select>
        </div>
        <div class="field"><label>SFX Volume (${s.sound_volume}%)</label><input id="st-sfx" type="range" min="0" max="100" value="${s.sound_volume}" style="width:100%" /></div>
        <div class="field"><label>Music Volume (${s.music_volume}%)</label><input id="st-mus" type="range" min="0" max="100" value="${s.music_volume}" style="width:100%" /></div>
      </div>
      <label style="display:flex;gap:8px;align-items:center;font-weight:700;font-size:13px;margin:8px 0;">
        <input id="st-voice" type="checkbox" ${s.voice_enabled ? "checked" : ""} /> Voice Interaction (STT & TTS)
      </label>
      <label style="display:flex;gap:8px;align-items:center;font-weight:700;font-size:13px;margin:8px 0;">
        <input id="st-cs" type="checkbox" ${s.code_switching_enabled ? "checked" : ""} /> Natural Code-Switching (Mix Hinglish/Marathi-English)
      </label>
      <div style="margin-top:14px;display:flex;gap:10px;justify-content:space-between;">
        <button id="st-reset" class="btn btn-danger btn-sm">New Player Profile</button>
        <button id="st-save" class="btn btn-primary">Save Settings</button>
      </div>
    `);
    $("st-save").addEventListener("click", async () => {
      await api(`/players/${state.playerId}/settings`, {
        method: "PUT",
        body: JSON.stringify({
          language_code: $("st-lang").value,
          graphics_quality: $("st-gfx").value,
          sound_volume: Number($("st-sfx").value),
          music_volume: Number($("st-mus").value),
          voice_enabled: $("st-voice").checked,
          code_switching_enabled: $("st-cs").checked,
        }),
      });
      toast("Settings saved!", "good");
      await refreshState();
      closePanel();
    });
    $("st-reset").addEventListener("click", () => {
      localStorage.removeItem(PLAYER_ID_KEY);
      window.location.reload();
    });
  }

  window.addEventListener("DOMContentLoaded", boot);
})();
