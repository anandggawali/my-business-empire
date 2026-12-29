/* 3–4 Player Competition Engine (Online WebSocket Rooms + Cross-Tab BroadcastChannel + Smart AI Rivals)
 * Powers live Shop-vs-Shop competitions, Open-World presence, and Business King of the Day!
 */
window.MBE_MULTIPLAYER = (() => {
  const DEFAULT_RIVALS = [
    { id: "rival_vikram", name: "Vikram", shop_name: "Toy Zone", color: "#2563eb", jacket: "#1e40af", x: -10.5, z: -0.2, rot: 0, daily_sales: 320, net_worth: 5250, trophies: 1, stage: 1, isAI: true, rate: 1.0 },
    { id: "rival_meera", name: "Meera", shop_name: "Fun Mart", color: "#10b981", jacket: "#047857", x: 10.5, z: -0.2, rot: 0, daily_sales: 450, net_worth: 5400, trophies: 0, stage: 1, isAI: true, rate: 1.15 },
    { id: "rival_kabir", name: "Kabir", shop_name: "Mega Toys", color: "#9333ea", jacket: "#6b21a8", x: -11.5, z: 16.5, rot: Math.PI, daily_sales: 260, net_worth: 5150, trophies: 0, stage: 1, isAI: true, rate: 0.9 },
  ];

  let ws = null;
  let roomCode = "EMPIRE";
  let mode = "rivals_ai"; // "ws_online" | "tab_sync" | "rivals_ai"
  let bc = null;
  let peers = {};
  let aiRivals = JSON.parse(JSON.stringify(DEFAULT_RIVALS));
  let onUpdate = null;
  let rivalTimer = null;
  let localState = null;

  function init({ callback }) {
    onUpdate = callback;
    if (typeof BroadcastChannel !== "undefined") {
      bc = new BroadcastChannel("mbe_shop_arena_v1");
      bc.onmessage = (ev) => {
        const msg = ev.data;
        if (msg && msg.type === "player_ping" && msg.state && (!localState || msg.state.id !== localState.id)) {
          peers[msg.state.id] = { ...msg.state, lastSeen: Date.now(), isTabPeer: true };
          if (mode === "rivals_ai") mode = "tab_sync";
          emit();
        }
      };
    }
    if (!rivalTimer) {
      rivalTimer = setInterval(() => {
        // AI rivals dynamically earn sales every 9 seconds so the competition feels alive!
        const active = aiRivals[Math.floor(Math.random() * aiRivals.length)];
        const sale = Math.round((80 + Math.random() * 260) * active.rate / 10) * 10;
        active.daily_sales += sale;
        active.net_worth += Math.round(sale * 0.36);
        active.stage = active.net_worth >= 30000 ? 4 : active.net_worth >= 15000 ? 3 : active.net_worth >= 8000 ? 2 : 1;
        // Prune stale tab peers (>12s)
        const now = Date.now();
        Object.keys(peers).forEach((k) => {
          if (peers[k].isTabPeer && now - peers[k].lastSeen > 12000) delete peers[k];
        });
        emit();
      }, 9000);
    }
  }

  function joinRoom(code, playerState) {
    roomCode = (code || "EMPIRE").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8) || "EMPIRE";
    localState = { ...playerState };
    if (ws) { try { ws.close(); } catch (_) {} ws = null; }

    // Try real WebSocket only when hosted on FastAPI (not GitHub Pages)
    if (!window.MBE_CONFIG.IS_STATIC_HOST && window.location.protocol.startsWith("http")) {
      const proto = window.location.protocol === "https:" ? "wss" : "ws";
      const host = window.location.port === "8000" ? window.location.host : "127.0.0.1:8000";
      try {
        ws = new WebSocket(`${proto}://${host}/ws/room/${roomCode}/${playerState.id}`);
        ws.onopen = () => {
          mode = "ws_online";
          ws.send(JSON.stringify(localState));
          emit();
        };
        ws.onmessage = (ev) => {
          const data = JSON.parse(ev.data || "{}");
          if (data.event === "room_state" && Array.isArray(data.players)) {
            peers = {};
            data.players.forEach((p) => {
              if (!localState || p.id !== localState.id) peers[p.id] = p;
            });
            emit();
          }
        };
        ws.onerror = () => {
          mode = bc ? "tab_sync" : "rivals_ai";
          emit();
        };
        ws.onclose = () => {
          if (mode === "ws_online") mode = "rivals_ai";
          emit();
        };
      } catch (_) {
        mode = "rivals_ai";
      }
    } else {
      mode = bc ? "tab_sync" : "rivals_ai";
    }
    publishState(playerState);
    emit();
  }

  function publishState(playerState) {
    localState = { ...playerState };
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(localState));
    }
    if (bc) {
      bc.postMessage({ type: "player_ping", room: roomCode, state: localState });
    }
  }

  function getLeaderboard() {
    const entries = [];
    if (localState) entries.push({ ...localState, isYou: true });
    Object.values(peers).forEach((p) => entries.push({ ...p, isYou: false }));
    // Always fill up to 4 competing shops with smart AI rivals!
    for (const r of aiRivals) {
      if (entries.length >= 4) break;
      entries.push({ ...r, isYou: false });
    }
    entries.sort((a, b) => (b.daily_sales - a.daily_sales) || (b.net_worth - a.net_worth));
    const king = entries.length > 0 ? entries[0] : null;
    return entries.map((e, idx) => ({
      ...e,
      rank: idx + 1,
      isKing: king && e.id === king.id && e.daily_sales > 0,
    }));
  }

  function resetDailySales(winnerId) {
    if (winnerId) {
      const rival = aiRivals.find((r) => r.id === winnerId);
      if (rival) rival.trophies += 1;
    }
    aiRivals.forEach((r) => { r.daily_sales = Math.round(50 + Math.random() * 140); });
    if (localState) localState.daily_sales = 0;
    emit();
  }

  function emit() {
    if (onUpdate) {
      const board = getLeaderboard();
      onUpdate({ mode, roomCode, leaderboard: board, peers: Object.values(peers), rivals: aiRivals });
    }
  }

  return { init, joinRoom, publishState, getLeaderboard, resetDailySales, getMode: () => mode, getRoomCode: () => roomCode };
})();
