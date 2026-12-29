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

  function isSupportedSTT() { return Boolean(SR); }
  function isSupportedTTS() { return Boolean(window.speechSynthesis); }
  function setEnabled(val) { enabled = Boolean(val); if (!enabled) stopAll(); }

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
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = locale;
      utter.pitch = Math.max(0.7, Math.min(1.4, pitch));
      utter.rate = Math.max(0.75, Math.min(1.25, rate));
      const voices = window.speechSynthesis.getVoices();
      const langPrefix = locale.split("-")[0];
      const match =
        voices.find((v) => v.lang.toLowerCase() === locale.toLowerCase()) ||
        voices.find((v) => v.lang.toLowerCase().startsWith(langPrefix));
      if (match) utter.voice = match;

      // REAL word-boundary lip-sync!
      utter.onboundary = (ev) => {
        if (ev.name === "word" || ev.charLength > 0) {
          sawBoundary = true;
          const word = text.slice(ev.charIndex, ev.charIndex + (ev.charLength || 3)).toLowerCase();
          // Simple vowel/viseme mapping -> frame index hint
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
      lipTimer = setTimeout(finish, estMs + 1500);
      window.speechSynthesis.speak(utter);
    } catch (_) {
      startFallbackPulse();
      lipTimer = setTimeout(finish, estMs);
    }
  }

  function startListening({ locale = "en-IN", onResult, onState, onError }) {
    if (!enabled) { if (onError) onError("voice_disabled"); return; }
    if (!isSupportedSTT()) { if (onError) onError("unsupported"); return; }
    if (listening) { try { recognition.stop(); } catch (_) {} return; }
    try {
      recognition = new SR();
      recognition.lang = locale;
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;
      listening = true;
      if (onState) onState(true);
      recognition.onresult = (event) => { if (onResult) onResult(event.results[0][0].transcript); };
      recognition.onerror = (ev) => { listening = false; if (onState) onState(false); if (onError) onError(ev.error || "mic_error"); };
      recognition.onend = () => { listening = false; if (onState) onState(false); };
      recognition.start();
    } catch (err) {
      listening = false;
      if (onState) onState(false);
      if (onError) onError(err.message || "mic_error");
    }
  }

  return { isSupportedSTT, isSupportedTTS, setEnabled, stopAll, speak, startListening };
})();
