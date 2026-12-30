# Qr Release Notes

## v1.1.0

### What's New & Highlights
- **Unified Monorepo & Release Pipeline:** Unified the Next.js Website (Vercel) and native Kotlin + Rust Android app (`qr-app/`) under `ikykalok/Qr-App-And-Website` with automated asset/token synchronization and permanent keystore-signed APK releases.
- **Museum-Grade Light Minimalist + Glassmorphism UI (`/unslop`):** Refined both the web experience and native Android UI around warm alabaster porcelain (`#F8F8FA`), frosted milk-glass surfaces, crisp `1px` hairlines, and `tabular-nums` General Sans typography.

### UI & Design Upgrades
- **Floating Glassmorphic Chrome & Sliding Mode Dock:** Sleek top navigation bar with the custom `Qr` finder brand mark and sculpted monochrome CTAs, paired with a floating frosted-glass bottom dock featuring a smooth animated active indicator pill across all 5 3D modes (`Spiral`, `Orbit`, `Helix`, `Tunnel`, `Wave`).
- **Optical Contrast Halo on Hero Headline:** Soft radial porcelain backing keeps `"Turn your QR code into art."` crisp and legible even as 3D cards glide behind and in front of it.
- **Refined Studio Workspace & FAQ:** Architectural dot-grid preview mat, frosted segmented console (`01 Content`, `02 Image`, `03 Subject`), emerald `Scan Ready · vX EC-H` badge, and silky height-animated FAQ accordion.

### New Features
- **One-Click Studio Style Presets:** Added `Balanced Art`, `Vivid Subject`, `High Scan Safety`, and `Postage Stamp` presets in both Web and Android Studio so users can apply curated looks in one tap and continue fine-tuning freely.
- **Surprise Me & Random Gallery Art:** Added a `Surprise Me` randomizer inside `ALL 222` (Web & Android) plus a `Random Art` quick-load action directly in Studio.
- **Copy PNG, Web Share & Shortcuts Popover:** Added `Copy PNG` clipboard export and native Web Share support in Web Studio, alongside a compact `?` keyboard-shortcuts popover on the 3D gallery.

### Performance & Speed Improvements
- **Snappy Frame-Rate-Independent 3D Motion:** Tightened entrance settle (~480ms), faster mode morphing (~360ms), and exponential `1 - exp(-dt * k)` physics across 60Hz–144Hz displays with strict frustum/alpha culling and high-priority preloading for the closest hero cards.
- **Zero-Lag Studio Slider Dragging:** Coalesced `requestAnimationFrame` (Web) and conflated coroutine `540px`/`900px` native Rust buffer rendering (Android) keep slider and subject-outline dragging completely fluid while debouncing live QR readability checks.

### Bug Fixes & Architecture
- **Vercel & CI Isolation:** Added `.vercelignore`, `tsconfig.json`, and `eslint.config.mjs` exclusions so Vercel builds stay ultra-fast without scanning Android/Rust sources.
- **Synced 222 Artworks & Tokens:** Verified 100% parity across all 222 WebP artworks (`thumbs/`, `gallery/`, `artworks-raw/`), exact 1–3 word titles, Instagram QR payloads, and light tokens via `scripts/sync-app-assets.mjs`.

## v1.0.1

### What's New & Highlights
- **Effortless, Ultra-Smooth Mobile Scrolling:** Re-engineered touch tracking and inertial fling physics for one-handed phone use with silky momentum across 60Hz, 90Hz, and 120Hz displays.
- **Portrait-Optimized 3D Gallery:** Re-calibrated all 5 3D formations (**Spiral**, **Orbit**, **Helix**, **Tunnel**, and **Wave**) for tall mobile portrait viewports (`9:19`–`9:21`) with edge-to-edge safe-area centering.

## v1.0.0

### What's New & Highlights
- Initial native Android release of **Qr** built 100% natively in **Kotlin (Jetpack Compose + Material 3)** and **Rust (JNI / `cargo-ndk`)** with zero WebView anywhere in the app.
- Bundled all 222 curated QR artworks, `General Sans` typography, native `rqrr` multi-scale scannability validation, `CARD`/`STAMP` formats, and `1×`–`8×` (`5,772px`) PNG export.
