# YouTube WebView With DOM bridge.js Hooks (Ads & Videos)

A clean, modular, zero-dependency JavaScript DOM bridge (`bridge.js`) with Android WebView Kotlin integration, automated unit tests, local HTML harness, and GitHub Actions CI.

## Project Structure

- `src/bridge/config.js` — Selectors, timing defaults, and hook configuration.
- `src/bridge/logger.js` — Ring-buffered structured logger forwarding to `AndroidBridge.onLog`.
- `src/bridge/ad_detector.js` — Detects video ads, clicks skip buttons, hides banners, and safely mutes/fast-forwards fallback ads while restoring playback state.
- `src/bridge/video_hooks.js` — Attaches `<video>` lifecycle listeners (`play`, `pause`, `ended`, `timeupdate`, `ratechange`, `loadedmetadata`, `volumechange`) and executes native playback commands.
- `src/bridge/dom_observer.js` — `MutationObserver` and SPA navigation listener (`yt-navigate-finish`, `popstate`, `hashchange`).
- `src/bridge/bridge.js` — `YouTubeDOMBridge` orchestrator exposed on `window.__YT_BRIDGE__`.
- `scripts/build_bundle.js` — Zero-dependency bundler outputting `dist/bridge.bundle.js` for Android WebView injection.
- `android/` — Kotlin `MainActivity`, `YouTubeJsBridge` (`@JavascriptInterface`), `YouTubeWebViewClient`, `AndroidManifest.xml`, and `activity_main.xml`.
- `public/index.html` — Local DOM harness simulating YouTube player, ads, and `AndroidBridge` logs.
- `tests/` — Deterministic unit and VM smoke test suites (`mock_dom.js`, `test_ad_detector.js`, `test_video_hooks.js`, `test_bridge.js`, `run_tests.js`).
- `.github/workflows/ci.yml` — GitHub Actions workflow that builds, syntax-checks, tests, and uploads `dist/bridge.bundle.js`.

## Build & Test

```sh
node scripts/build_bundle.js
node tests/run_tests.js
```

## Android Integration

1. Copy `dist/bridge.bundle.js` into `android/app/src/main/assets/bridge.bundle.js`.
2. Include the Kotlin classes in `android/app/src/main/java/com/ytbridge/webview/`.
3. Wire `YouTubeJsBridge` as `"AndroidBridge"` and `YouTubeWebViewClient` on your `WebView`.
