using System;
using System.Collections;
using System.Text;
using UnityEngine;
using UnityEngine.Networking;

namespace MyBusinessEmpire.Network
{
    /// <summary>
    /// Talks strictly to the MY BUSINESS EMPIRE FastAPI backend.
    /// NEVER place OpenAI/Gemini/STT/TTS API keys inside Unity!
    /// </summary>
    public class BackendApiClient : MonoBehaviour
    {
        [Header("Backend Endpoint (No Secrets Here)")]
        [SerializeField] private string apiBaseUrl = "http://10.0.2.2:8000/api/v1"; // Android emulator localhost

        public void SetBaseUrl(string url) => apiBaseUrl = url.TrimEnd('/');

        public IEnumerator GetJson(string path, Action<string> onSuccess, Action<string> onError)
        {
            using var req = UnityWebRequest.Get($"{apiBaseUrl}{path}");
            yield return req.SendWebRequest();
            if (req.result == UnityWebRequest.Result.Success)
                onSuccess?.Invoke(req.downloadHandler.text);
            else
                onError?.Invoke(req.error);
        }

        public IEnumerator PostJson(string path, string jsonBody, Action<string> onSuccess, Action<string> onError)
        {
            using var req = new UnityWebRequest($"{apiBaseUrl}{path}", "POST");
            byte[] raw = Encoding.UTF8.GetBytes(jsonBody);
            req.uploadHandler = new UploadHandlerRaw(raw);
            req.downloadHandler = new DownloadHandlerBuffer();
            req.SetRequestHeader("Content-Type", "application/json");
            yield return req.SendWebRequest();
            if (req.result == UnityWebRequest.Result.Success)
                onSuccess?.Invoke(req.downloadHandler.text);
            else
                onError?.Invoke(req.downloadHandler.text ?? req.error);
        }
    }
}
