# Android APK Build Guide — MY BUSINESS EMPIRE

## Option A: Unity 3D Native Android APK (Target Architecture)

Because Unity Hub / Unity Editor is not installed on this machine, follow these steps on a machine with Unity installed:

1. Install **Unity Hub** and **Unity 6 LTS** (or `2022.3 LTS`) with modules:
   - **Android Build Support**
   - Android SDK & NDK Tools
   - OpenJDK
2. Create a new **3D (URP)** project and copy:
   - `unity-client/Assets/Scripts/` → `Assets/Scripts/`
   - `unity-client/Assets/StreamingAssets/` → `Assets/StreamingAssets/`
3. Add packages via Package Manager:
   - `TextMeshPro` (include a Devanagari font such as *Noto Sans Devanagari* so Hindi & Marathi render crisply!)
   - `com.unity.nuget.newtonsoft-json`
4. Configure `File → Build Settings → Android → Switch Platform`.
5. Under `Edit → Project Settings → Player → Android → Other Settings`:
   - Scripting Backend: **IL2CPP**
   - Target Architectures: **ARM64**
   - Minimum API Level: **Android 8.0 (API 26)**
   - Target API Level: **Automatic (highest installed)**
   - Internet Access: **Require**
6. Under `Assets/Settings/URP-Performant`:
   - Shadow Resolution: `1024`
   - HDR: Off (saves memory on mid-range phones)
   - MSAA: `2x` or `Disabled`
7. Set `BackendApiClient.apiBaseUrl` to:
   - Android Emulator: `http://10.0.2.2:8000/api/v1`
   - Physical phone on same Wi-Fi: `http://<YOUR_PC_LAN_IP>:8000/api/v1`
   - Production: `https://your-secure-api-domain/api/v1` (never expose API keys inside the APK!)
8. Click `Build` to generate `MyBusinessEmpire.apk` (or `Build App Bundle` `.aab` for Play Store).

## Option B: Package `game-3d/` as an Android APK Using Android Studio (Already Installed at `D:\Program Files\Android\Android Studio1`)

You can also wrap `game-3d/` quickly inside an Android WebView/Capacitor shell for instant device testing:
1. Initialize Capacitor inside `game-3d/` (`npx cap init`, `npx cap add android`).
2. Add `RECORD_AUDIO` and `INTERNET` permissions in `AndroidManifest.xml`.
3. Open `game-3d/android` in Android Studio and click **Build → Build APK(s)**.
