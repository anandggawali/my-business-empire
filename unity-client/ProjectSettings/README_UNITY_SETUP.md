# Unity 3D Client Setup (URP, Android-First)

> Note: Unity Editor and .NET SDK were **not installed** on the development workstation during initial generation, so the C# scripts in `Assets/Scripts/` are provided as a ready-to-import blueprint synchronized with the live FastAPI backend.

1. Install **Unity Hub** + **Unity 6 LTS** (or `2022.3 LTS`) with **Android Build Support** (SDK, NDK, OpenJDK).
2. Create a new **3D (URP)** project and copy `Assets/Scripts/` and `Assets/StreamingAssets/` into it.
3. Install Unity packages: `TextMeshPro` (with Devanagari font asset for Hindi & Marathi!) and `Newtonsoft Json`.
4. Add `BackendApiClient`, `LocalizationManager`, `VoiceInteractionManager`, and `GameManager` to a persistent `GameRoot` object.
5. Set **Backend API URL** on `BackendApiClient` (`http://10.0.2.2:8000/api/v1` for Android Emulator, or your LAN IP / HTTPS server for real phones).
6. For Android APK build:
   - `File → Build Settings → Android → Switch Platform`
   - `Player Settings → Other Settings`:
     - Scripting Backend: **IL2CPP**
     - Target Architectures: **ARM64**
     - Minimum API Level: **Android 8.0 (API 26)**
     - Internet Access: **Require**
     - Microphone Permission: automatic when using `Microphone` / SpeechRecognizer
   - Set **URP Asset** shadow resolution to `1024` for smooth 60 FPS on mid-range Android phones.
   - Click **Build** to output `MyBusinessEmpire.apk`.
