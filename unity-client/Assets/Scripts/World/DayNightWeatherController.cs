using UnityEngine;

namespace MyBusinessEmpire.World
{
    /// <summary>
    /// Mobile-friendly Day/Night cycle & Monsoon Rain controller optimized for URP.
    /// </summary>
    public class DayNightWeatherController : MonoBehaviour
    {
        [SerializeField] private Light sunLight;
        [SerializeField] private ParticleSystem rainSystem;
        [SerializeField] private float cycleDurationSeconds = 240f;
        [Range(0f, 1f)] public float timeOfDay = 0.28f;

        private void Update()
        {
            if (sunLight == null) return;
            timeOfDay = (timeOfDay + Time.deltaTime / cycleDurationSeconds) % 1f;
            float angle = timeOfDay * 360f - 90f;
            sunLight.transform.rotation = Quaternion.Euler(angle, 170f, 0f);
            bool isDay = timeOfDay > 0.18f && timeOfDay < 0.78f;
            sunLight.intensity = isDay ? 1.5f : 0.35f;
        }

        public void SetRain(bool enabled)
        {
            if (rainSystem == null) return;
            if (enabled) rainSystem.Play();
            else rainSystem.Stop();
        }
    }
}
