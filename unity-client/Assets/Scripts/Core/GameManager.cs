using UnityEngine;
using MyBusinessEmpire.Network;
using MyBusinessEmpire.Localization;
using MyBusinessEmpire.Voice;

namespace MyBusinessEmpire.Core
{
    /// <summary>
    /// Top-level Unity bootstrapper coordinating localization, backend API, voice, and player state.
    /// </summary>
    public class GameManager : MonoBehaviour
    {
        public static GameManager Instance { get; private set; }
        public BackendApiClient Api { get; private set; }
        public VoiceInteractionManager Voice { get; private set; }

        public string PlayerId { get; private set; }
        public string ActiveBusinessId { get; private set; }
        public decimal CashBalance { get; private set; } = 5000m;

        private void Awake()
        {
            if (Instance != null && Instance != this) { Destroy(gameObject); return; }
            Instance = this;
            DontDestroyOnLoad(gameObject);
            Api = GetComponent<BackendApiClient>();
            Voice = GetComponent<VoiceInteractionManager>();
        }

        public void ApplyLanguage(string langCode)
        {
            LocalizationManager.Instance?.SetLanguage(langCode);
            Voice?.SetLanguage(langCode);
        }
    }
}
