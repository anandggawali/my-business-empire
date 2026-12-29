// Multilingual Voice Interaction Layer with Real-Time Lip-Sync Callbacks (Web Speech API STT + TTS)
window.MBE_VOICE = (() => {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  let recognition = null;
  let listening = false;
  let enabled = true;
  let lipTimer = null;

  function isSupportedSTT() { return Boolean(SR); }
  function isSupportedTTS() { return Boolean(window.speechSynthesis); }
  function setEnabled(val) { enabled = Boolean(val); if (!enabled) stopAll(); }

  function stopAll() {
    clearTimeout(lipTimer);
    if (window.MBE_SCENE) window.MBE_SCENE.setCustomerTalking(false);
    try { if (recognition && listening) recognition.stop(); } catch (_) {}
    try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (_) {}
    listening = false;
  }

  function speak(text, locale = "en-IN", pitch = 1.0, rate = 1.0, callbacks = {}) {
    clearTimeout(lipTimer);
    if (!text) return;
    // Always animate lip-sync for ~duration even if browser blocks audio autoplay!
    const estMs = Math.max(1200, Math.min(6500, text.length * 68));
    if (window.MBE_SCENE) window.MBE_SCENE.setCustomerTalking(true);
    if (callbacks.onStart) callbacks.onStart();

    if (!enabled || !isSupportedTTS()) {
      lipTimer = setTimeout(() => {
        if (window.MBE_SCENE) window.MBE_SCENE.setCustomerTalking(false);
        if (callbacks.onEnd) callbacks.onEnd();
      }, estMs);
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

      utter.onend = () => {
        clearTimeout(lipTimer);
        if (window.MBE_SCENE) window.MBE_SCENE.setCustomerTalking(false);
        if (callbacks.onEnd) callbacks.onEnd();
      };
      utter.onerror = () => {
        clearTimeout(lipTimer);
        if (window.MBE_SCENE) window.MBE_SCENE.setCustomerTalking(false);
        if (callbacks.onEnd) callbacks.onEnd();
      };
      // Safety fallback in case a mobile browser skips onend
      lipTimer = setTimeout(() => {
        if (window.MBE_SCENE) window.MBE_SCENE.setCustomerTalking(false);
        if (callbacks.onEnd) callbacks.onEnd();
      }, estMs + 1500);
      window.speechSynthesis.speak(utter);
    } catch (_) {
      lipTimer = setTimeout(() => {
        if (window.MBE_SCENE) window.MBE_SCENE.setCustomerTalking(false);
        if (callbacks.onEnd) callbacks.onEnd();
      }, estMs);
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
