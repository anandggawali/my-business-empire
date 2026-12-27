using UnityEngine;

namespace MyBusinessEmpire.Voice
{
    /// <summary>
    /// Android/Mobile Push-to-Talk Voice Manager.
    /// Zero audio recordings retained on device or server by default.
    /// </summary>
    public class VoiceInteractionManager : MonoBehaviour
    {
        public bool VoiceEnabled { get; set; } = true;
        public string ActiveLocale { get; set; } = "en-IN";
        public bool IsListening { get; private set; }

        public void SetLanguage(string code)
        {
            ActiveLocale = code switch
            {
                "hi" => "hi-IN",
                "mr" => "mr-IN",
                _ => "en-IN"
            };
        }

        public void StartPushToTalk()
        {
            if (!VoiceEnabled) return;
#if UNITY_ANDROID && !UNITY_EDITOR
            // Request android.permission.RECORD_AUDIO and call Android SpeechRecognizer intent
            // or stream short PCM chunks to the FastAPI STT endpoint (without persisting audio).
#endif
            IsListening = true;
            Debug.Log($"[Voice] Listening started for locale {ActiveLocale}");
        }

        public void StopPushToTalk()
        {
            IsListening = false;
            Debug.Log("[Voice] Listening stopped.");
        }

        public void SpeakCaption(string text, float pitch = 1.0f, float rate = 1.0f)
        {
            // Always update on-screen captions for accessibility & quiet classrooms.
            Debug.Log($"[TTS:{ActiveLocale} p={pitch:F2} r={rate:F2}] {text}");
        }
    }
}
