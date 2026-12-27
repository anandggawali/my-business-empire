// Runtime configuration — ZERO API secrets allowed in client code!
window.MBE_CONFIG = {
  IS_STATIC_HOST: window.location.hostname.endsWith("github.io") || window.location.protocol === "file:",
  API_BASE: (window.location.protocol.startsWith("http") && window.location.port === "8000")
    ? "/api/v1"
    : "http://127.0.0.1:8000/api/v1",
  STORAGE_KEY: "mbe_save_v1",
  PLAYER_ID_KEY: "mbe_player_id_v1",
  SUPPORTED_LANGS: [
    { code: "en", label: "English", native: "English", locale: "en-IN" },
    { code: "hi", label: "Hindi", native: "हिन्दी", locale: "hi-IN" },
    { code: "mr", label: "Marathi", native: "मराठी", locale: "mr-IN" },
  ],
};
