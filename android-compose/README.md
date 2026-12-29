# Kotlin / Jetpack Compose — `AnimatedBusinessOwner`

Drop-in character animation controller & market district preview matching your **transparent Young CEO sprite frames** and **6 Indian market backgrounds**.

## Files Included
- `src/main/java/com/mybusinessempire/ui/components/AnimatedBusinessOwner.kt`
  - `OwnerAnimationState`: `IDLE`, `GREETING`, `SPEAKING`, `CELEBRATING`
  - `MarketDistrict`: `DALAL_STREET`, `ZAVERI_BAZAAR`, `CRAWFORD_MARKET`, `LINKING_ROAD`, `CHANDNI_CHOWK`, `BKC`
  - `AnimatedBusinessOwner(...)`: instant cartoon frame swaps (no blurry crossfade!), 3s `IDLE` alternation + `±3dp` breathing bob, `175ms` `SPEAKING` lip-sync loop, `CELEBRATING` upward bounce + scaling oval sneaker shadow, and horizontal flip (`scaleX = -1f`).
  - `BusinessOwnerMarketPreviewScreen(...)`: full-screen market switcher + speech bubble + auto-return-to-`IDLE` + preview button bar (`Idle`, `Greet`, `Speak`, `Party`, `←/→`).
- `src/main/res/drawable/`
  - **8 sliced 32-bit transparent PNG frames (`256×288`):** `ceo_idle.png`, `ceo_confident.png`, `ceo_wave.png`, `ceo_talk_open.png`, `ceo_present.png`, `ceo_talk_o.png`, `ceo_point_talk.png`, `ceo_happy_laugh.png`.
  - **6 market backgrounds:** `bg_dalal_street.jpg`, `bg_zaveri_bazaar.jpg`, `bg_crawford_market.jpg`, `bg_linking_road.jpg`, `bg_chandni_chowk.jpg`, `bg_bkc.jpg` *(note: `.jpg` keeps APK size compact and works identically with `R.drawable.bg_*` in Compose!)*.

## How to Use in Android Studio
1. Copy `src/main/java/com/mybusinessempire/ui/components/AnimatedBusinessOwner.kt` into your app module (adjust `import com.mybusinessempire.R` to your app's package name if different).
2. Copy everything in `src/main/res/drawable/` into your app's `app/src/main/res/drawable/`.
3. Call `BusinessOwnerMarketPreviewScreen()` inside `setContent { ... }` in `MainActivity.kt` to preview every state and market right away!
4. Hook up live speech/TTS: pass `state = if (isSpeaking) OwnerAnimationState.SPEAKING else OwnerAnimationState.IDLE` — lip-sync stops and returns to `IDLE` automatically when audio ends!
