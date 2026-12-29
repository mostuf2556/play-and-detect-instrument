# Corda Note

A real-time classical guitar sheet music teacher featuring a standard 5-line treble clef staff (`8vb`), YIN microphone pitch detection, a wait-for-note play cursor, and an interactive first-position fingerboard guide.

Includes 18 built-in classical, folk, and traditional guitar, piano, and flute studies plus a **C Major First-Position Scale** warm-up, custom song import/export, recording studio, and kids' guitar game.

## Features

- **5-Line Sheet Music Staff**: Engraved treble clef with `8vb` classical guitar reminder, `4/4` time signature, beams, dots, accidentals, rests, measure numbers, and clickable notes.
- **Wait-for-Note Play Cursor**: Holds on the pointed note until you play the matching pitch steadily, displays sharp/flat/wrong-note directional feedback directly on the staff (including a ghost marker for the pitch you played), and advances automatically.
- **Real-Time Pitch Detection**: Uses Web Audio API + YIN autocorrelation tuned for classical nylon-string guitar fundamentals (`70 Hz – 1100 Hz`), with adjustable noise gate, cents tolerance, and **Guitar (8vb exact)** or **Any octave** matching modes.
- **Interactive Classical Guitar Fingerboard**: Highlights the exact string, fret, and left-hand finger (`0–4`) for the pointed note, marks detected wrong notes on the neck, supports size presets (`S/M/L/XL`) and a draggable floating popup, and lets you click any string/fret to hear a warm synthesized nylon guitar pluck.
- **Client-Side OpenRouter Song Replacement**: Click **Replace song** to swap any song slot using free OpenRouter models (default `openrouter/auto:free`). No backend server is needed — enter your OpenRouter API key in the modal and optionally save it in browser preferences (`localStorage`).
- **Keyboard Shortcuts**: `Space` hear note · `←` / `→` step cursor · `R` restart.

## Local Development

```bash
npm install
npm run dev
```

Build and verify:

```bash
npm run lint
npm run build
```

## GitHub CI & Android APK Build

> **Note:** The referenced repository `mostuf2556/subtitle-sync` was not publicly accessible during generation, so standard Capacitor + GitHub Actions workflows were added. You can customize keystore secret names or package IDs in `capacitor.config.json` and `.github/workflows/android-apk.yml` to match your repository.

- `.github/workflows/ci.yml`: Runs `npm ci`, `npm run lint`, and `npm run build` on pushes and pull requests to `main`/`master`.
- `.github/workflows/android-apk.yml`: Packages `dist/` with Capacitor into an Android project, automatically injects `RECORD_AUDIO` and `MODIFY_AUDIO_SETTINGS` permissions into `AndroidManifest.xml`, compiles the debug and release APKs, uploads them as artifacts, and attaches them to GitHub Releases on `v*` tags.

### Optional Release Signing Secrets

To produce a signed release APK automatically in GitHub Actions, add these repository secrets under **Settings → Secrets and variables → Actions**:

- `ANDROID_KEYSTORE_BASE64`: Base64-encoded `.jks` / `.keystore` file
- `ANDROID_KEYSTORE_PASSWORD`: Keystore password
- `ANDROID_KEY_ALIAS`: Signing key alias
- `ANDROID_KEY_PASSWORD`: Signing key password (defaults to keystore password if omitted)
