// Multilingual Voice Interaction Layer with REAL Word/Syllable-Boundary Lip-Sync!
// Emits `onWord` on every spoken word (via SpeechSynthesisUtterance.onboundary) so characters
// snap mouth shapes open on actual spoken syllables and close cleanly on pauses/silence.
window.MBE_VOICE = (() => {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  let recognition = null;
  let listening = false;
  let enabled = true;
  let lipTimer = null;
  let syllableTimer = null;
  let cachedVoices = [];
  let unlocked = false;

  function loadVoices() {
    if (!window.speechSynthesis) return [];
    const list = window.speechSynthesis.getVoices() || [];
    if (list.length > 0) cachedVoices = list;
    return cachedVoices;
  }
  if (window.speechSynthesis) {
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
  }

  function unlock() {
    if (unlocked || !window.speechSynthesis) return;
    unlocked = true;
    try {
      window.speechSynthesis.resume();
      loadVoices();
    } catch (_) {}
  }

  function isSupportedSTT() { return Boolean(SR); }
  function isSupportedTTS() { return Boolean(window.speechSynthesis); }
  function setEnabled(val) { enabled = Boolean(val); if (!enabled) stopAll(); }
  function getStatus() {
    return { enabled, stt: isSupportedSTT(), tts: isSupportedTTS(), voicesCount: loadVoices().length };
  }

  function _clearTimers() {
    clearTimeout(lipTimer);
    clearInterval(syllableTimer);
    lipTimer = null;
    syllableTimer = null;
  }

  function stopAll() {
    _clearTimers();
    if (window.MBE_SCENE) window.MBE_SCENE.setCustomerTalking(false);
    try { if (recognition && listening) recognition.stop(); } catch (_) {}
    try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (_) {}
    listening = false;
  }

  function speak(text, locale = "en-IN", pitch = 1.0, rate = 1.0, callbacks = {}) {
    _clearTimers();
    if (!text) return;
    const estMs = Math.max(1200, Math.min(7000, text.length * 66));
    let sawBoundary = false;

    if (window.MBE_SCENE) window.MBE_SCENE.setCustomerTalking(true);
    if (callbacks.onStart) callbacks.onStart();

    const finish = () => {
      _clearTimers();
      if (window.MBE_SCENE) window.MBE_SCENE.setCustomerTalking(false);
      if (callbacks.onEnd) callbacks.onEnd();
    };

    const pulseMouth = (intensity = 1) => {
      if (window.MBE_SCENE && typeof window.MBE_SCENE.pulseCustomerMouth === "function") {
        window.MBE_SCENE.pulseCustomerMouth(intensity);
      }
      if (callbacks.onWord) callbacks.onWord(intensity);
    };

    // Fallback rhythmic syllable ticker only if browser TTS lacks onboundary events
    const startFallbackPulse = () => {
      if (syllableTimer) return;
      let step = 0;
      syllableTimer = setInterval(() => {
        if (sawBoundary) { clearInterval(syllableTimer); syllableTimer = null; return; }
        step++;
        pulseMouth((step % 4) + 1);
      }, 175);
    };

    if (!enabled || !isSupportedTTS()) {
      startFallbackPulse();
      lipTimer = setTimeout(finish, estMs);
      return;
    }

    try {
      window.speechSynthesis.resume();
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = locale;
      utter.pitch = Math.max(0.7, Math.min(1.4, pitch));
      utter.rate = Math.max(0.75, Math.min(1.25, rate));
      const voices = loadVoices();
      const langPrefix = locale.split("-")[0].toLowerCase();
      const match =
        voices.find((v) => v.lang.toLowerCase() === locale.toLowerCase()) ||
        voices.find((v) => v.lang.toLowerCase().startsWith(langPrefix) && /india|hindi|marathi|google|natural|heera|ravi/i.test(v.name)) ||
        voices.find((v) => v.lang.toLowerCase().startsWith(langPrefix)) ||
        voices.find((v) => /en-in/i.test(v.lang)) ||
        voices[0];
      if (match) utter.voice = match;

      // REAL word-boundary lip-sync!
      utter.onboundary = (ev) => {
        if (ev.name === "word" || ev.charLength > 0) {
          sawBoundary = true;
          const word = text.slice(ev.charIndex, ev.charIndex + (ev.charLength || 3)).toLowerCase();
          let viseme = 1; // open talk
          if (/[ou०ोौ]/.test(word)) viseme = 3; // round O
          else if (/[eiीेै]/.test(word)) viseme = 2; // wide smile/present
          else if (word.length >= 5) viseme = 4; // point gesture on emphasized long word
          pulseMouth(viseme);
        }
      };

      utter.onend = finish;
      utter.onerror = finish;
      startFallbackPulse();
      lipTimer = setTimeout(finish, estMs + 1800);
      // Small tick prevents Chrome from dropping the utterance right after .cancel()
      setTimeout(() => {
        try {
          window.speechSynthesis.resume();
          window.speechSynthesis.speak(utter);
        } catch (_) { finish(); }
      }, 40);
    } catch (_) {
      startFallbackPulse();
      lipTimer = setTimeout(finish, estMs);
    }
  }

  function startListening({ locale = "en-IN", onInterim, onResult, onState, onError }) {
    unlock();
    if (!enabled) { if (onError) onError("voice_disabled"); return; }
    if (!isSupportedSTT()) { if (onError) onError("unsupported"); return; }
    if (listening) { try { recognition.stop(); } catch (_) {} return; }
    try {
      recognition = new SR();
      recognition.lang = locale;
      recognition.interimResults = true;
      recognition.continuous = false;
      recognition.maxAlternatives = 1;
      listening = true;
      if (onState) onState(true);
      recognition.onresult = (event) => {
        let interim = "";
        let finalTxt = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const piece = event.results[i][0].transcript;
          if (event.results[i].isFinal) finalTxt += piece;
          else interim += piece;
        }
        if (interim && onInterim) onInterim(interim);
        if (finalTxt.trim() && onResult) onResult(finalTxt.trim());
      };
      recognition.onerror = (ev) => { listening = false; if (onState) onState(false); if (onError) onError(ev.error || "mic_error"); };
      recognition.onend = () => { listening = false; if (onState) onState(false); };
      recognition.start();
    } catch (err) {
      listening = false;
      if (onState) onState(false);
      if (onError) onError(err.message || "mic_error");
    }
  }

  return { unlock, isSupportedSTT, isSupportedTTS, getStatus, setEnabled, stopAll, speak, startListening };
})();
