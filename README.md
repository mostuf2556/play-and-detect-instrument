# Corda Note

1. [Project Guide & Task Board (`AGENTS.md`)](./AGENTS.md)
2. [Live Web App (GitHub Pages)](https://mostuf2556.github.io/play-and-detect-instrument/)
3. [Latest Android APK (GitHub Releases)](https://github.com/mostuf2556/play-and-detect-instrument/releases/tag/latest)
4. [CI & Build Workflows (GitHub Actions)](https://github.com/mostuf2556/play-and-detect-instrument/actions)
5. [Workflow Definitions (`.github/workflows/`)](./.github/workflows/)

A real-time sheet music teacher and pitch-detection practice studio for **Guitar**, **Piano**, and **Flute**, built as a pure client-side web and Capacitor Android app.

## Quick Overview

- **Multi-Instrument Practice**: Switch between classical guitar (treble `8vb` staff, TAB, and dynamically scalable fingerboard popup with highlighted lyrics), two-hand piano (Grand Staff, C2–C6 keyboard, and left-hand harmony options), and concert flute (Boehm fingering chart and pitch range up to `2200 Hz`).
- **Real-Time Pitch Detection & Looping**: Uses Web Audio API + YIN autocorrelation with **Wait for note** and **Steady tempo** modes, color-coded notes, clickable `m.X`–`m.Y` measure-range looping, and composable Practice panels.
- **Repertoire, Record & Game Modes**: Includes 26 built-in songs (10 popular rhymes and 16 classics/folk studies) color-coded and ordered by popularity, `.corda.json` / `.mid` import & export, optional client-side OpenRouter song replacement/identification, an isolated **Record Song** MIDI studio, and a microphone-driven **Guitar Game**.

## Local Development

```bash
npm install        # install dependencies
npm run dev        # start Vite dev server on port 3000
npm run lint       # TypeScript typecheck (tsc --noEmit)
npm run build      # production build -> dist/
```

## CI, GitHub Pages & Android APKs

- [`.github/workflows/ci.yml`](./.github/workflows/ci.yml): Runs `npm run lint` and `npm run build` on pushes and pull requests to `main`/`master`, uploading `web-dist`.
- [`.github/workflows/deploy-pages.yml`](./.github/workflows/deploy-pages.yml): Builds `dist/` with dynamic `VITE_BASE_PATH` and deploys to GitHub Pages (enable **Settings → Pages → Source: GitHub Actions** once in the repository).
- [`.github/workflows/android-apk.yml`](./.github/workflows/android-apk.yml): Packages `dist/` with Capacitor 8, injects `RECORD_AUDIO` and `MODIFY_AUDIO_SETTINGS` into `AndroidManifest.xml`, builds Debug and Release APKs, updates the rolling [`latest`](https://github.com/mostuf2556/play-and-detect-instrument/releases/tag/latest) prerelease on branch pushes, and publishes versioned releases on `v*` tags.
  - Optional signing secrets under **Settings → Secrets and variables → Actions**: `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, and `ANDROID_KEY_PASSWORD`.
