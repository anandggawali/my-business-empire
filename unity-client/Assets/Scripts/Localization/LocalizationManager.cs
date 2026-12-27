using System;
using System.Collections.Generic;
using System.IO;
using UnityEngine;

namespace MyBusinessEmpire.Localization
{
    /// <summary>
    /// Central EN/HI/MR localization loader reading StreamingAssets/Localization/*.json.
    /// Falls back safely to English when a key is unavailable.
    /// </summary>
    public class LocalizationManager : MonoBehaviour
    {
        public static LocalizationManager Instance { get; private set; }
        public string CurrentLanguage { get; private set; } = "en";

        private Dictionary<string, string> _active = new();
        private Dictionary<string, string> _fallback = new();

        public event Action<string> OnLanguageChanged;

        private void Awake()
        {
            if (Instance != null && Instance != this) { Destroy(gameObject); return; }
            Instance = this;
            DontDestroyOnLoad(gameObject);
            _fallback = LoadDict("en");
            SetLanguage("en");
        }

        public void SetLanguage(string code)
        {
            CurrentLanguage = (code == "hi" || code == "mr") ? code : "en";
            _active = LoadDict(CurrentLanguage);
            OnLanguageChanged?.Invoke(CurrentLanguage);
        }

        public string Get(string key)
        {
            if (_active.TryGetValue(key, out var val) && !string.IsNullOrEmpty(val)) return val;
            if (_fallback.TryGetValue(key, out var fb) && !string.IsNullOrEmpty(fb)) return fb;
            return key;
        }

        private Dictionary<string, string> LoadDict(string code)
        {
            var dict = new Dictionary<string, string>();
            string path = Path.Combine(Application.streamingAssetsPath, "Localization", $"{code}.json");
            if (!File.Exists(path)) return dict;
            string json = File.ReadAllText(path);
            // Replace with Newtonsoft.Json / Unity Localization package in production Unity project
            var lines = json.Split('\n');
            foreach (var raw in lines)
            {
                var line = raw.Trim().TrimEnd(',');
                int idx = line.IndexOf("\": \"", StringComparison.Ordinal);
                if (idx > 1 && line.StartsWith("\"") && line.EndsWith("\""))
                {
                    string k = line.Substring(1, idx - 1);
                    string v = line.Substring(idx + 4, line.Length - (idx + 5));
                    dict[k] = v;
                }
            }
            return dict;
        }
    }
}
