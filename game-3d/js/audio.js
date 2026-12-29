// Procedural Web Audio SFX & gentle cheerful background loop (zero external MP3 files!).
window.MBE_AUDIO = (() => {
  let ctx = null;
  let soundVol = 0.8;
  let musicVol = 0.35;
  let musicTimer = null;
  let unlocked = false;

  function ensureCtx() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function unlock() {
    if (unlocked) return;
    unlocked = true;
    ensureCtx();
    startMusic();
  }

  function playTone(freq, dur, type = "sine", gainVal = 0.12, delay = 0) {
    const c = ensureCtx();
    if (!c || soundVol <= 0.01) return;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, c.currentTime + delay);
    g.gain.setValueAtTime(0.0001, c.currentTime + delay);
    g.gain.exponentialRampToValueAtTime(gainVal * soundVol, c.currentTime + delay + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + delay + dur);
    osc.connect(g);
    g.connect(c.destination);
    osc.start(c.currentTime + delay);
    osc.stop(c.currentTime + delay + dur + 0.02);
  }

  function playCashRegister() {
    playTone(1046.5, 0.1, "triangle", 0.16, 0);
    playTone(1318.5, 0.12, "triangle", 0.16, 0.08);
    playTone(1568.0, 0.28, "sine", 0.18, 0.16);
  }

  function playBuy() {
    playTone(523.25, 0.09, "sine", 0.14, 0);
    playTone(659.25, 0.13, "sine", 0.14, 0.07);
  }

  function playPop() {
    playTone(620, 0.06, "sine", 0.09, 0);
  }

  function playSad() {
    playTone(349, 0.16, "sawtooth", 0.07, 0);
    playTone(293, 0.24, "sawtooth", 0.07, 0.14);
  }

  function playLevelUp() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => playTone(n, 0.22, "triangle", 0.16, i * 0.1));
  }

  function playHorn() {
    // Classic warm dual-tone city car horn ("beep-beep!")
    playTone(392.0, 0.14, "sawtooth", 0.09, 0);
    playTone(493.88, 0.14, "sawtooth", 0.07, 0);
    playTone(392.0, 0.18, "sawtooth", 0.09, 0.20);
    playTone(493.88, 0.18, "sawtooth", 0.07, 0.20);
  }

  function startMusic() {
    if (musicTimer) return;
    const scale = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25];
    const pattern = [0, 2, 3, 2, 4, 3, 1, 2];
    let step = 0;
    musicTimer = setInterval(() => {
      const c = ensureCtx();
      if (!c || musicVol <= 0.01) return;
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = "sine";
      osc.frequency.value = scale[pattern[step % pattern.length]];
      step++;
      g.gain.setValueAtTime(0.0001, c.currentTime);
      g.gain.linearRampToValueAtTime(0.025 * musicVol, c.currentTime + 0.05);
      g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 0.55);
      osc.connect(g);
      g.connect(c.destination);
      osc.start();
      osc.stop(c.currentTime + 0.6);
    }, 620);
  }

  function setVolumes(sfxPct, musPct) {
    soundVol = Math.max(0, Math.min(1, sfxPct / 100));
    musicVol = Math.max(0, Math.min(1, musPct / 100));
  }

  return { unlock, playCashRegister, playBuy, playPop, playSad, playLevelUp, playHorn, setVolumes };
})();
