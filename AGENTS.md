# AGENTS.md — Corda Note Engineering, Task Management & Prompt History

This file is the single source of truth for AI agents and human contributors working on **Corda Note**. Read it before making changes and update the **Task Board** and **Prompt History Log** at the end of every task.

> **Note:** Inspired by the structured `AGENTS.md` task-tracking and prompt-history workflow (external reference repository `mostuf2556/subtitle-sync` was not publicly accessible at generation time, so this version adds explicit task IDs, status flow, verification gates, prompt traceability, and CI/CD runbooks).

---

## 1. Agent Operating Protocol

1. **Read First:** Review this file, relevant source files, and existing conventions before editing code.
2. **Pure Client-Side Architecture:** Do **not** add a backend server or hardcode secrets/API keys. All audio synthesis, YIN pitch detection, MIDI generation, and `localStorage` persistence run strictly in the browser/WebView.
3. **Preserve Design System:** Warm conservatory palette (`#F8F7F4` canvas, `#FFFFFF` cards, `#1C1917` ink, `#0F6B4E` emerald match, `#1D4ED8` cobalt active, `#B91C1C` crimson error; `Fraunces` / `Plus Jakarta Sans` / `IBM Plex Mono`).
4. **Protect Built-In Songs:** Never overwrite or delete songs in `BUILT_IN_SONG_IDS` (`/src/data/songs.ts`). Store AI-fetched or recorded songs separately in `localStorage`.
5. **Isolate Record Song Mode:** Keep `appMode === 'record'` strictly decoupled from Practice cursor, keyboard shortcuts (`Space`, `ArrowLeft`, `ArrowRight`, `R`), and auto-scroll.
6. **AI Scope Rule:** MIDI generation is strictly deterministic/client-side (`midiGenerator.ts`). OpenRouter AI in Record Song is **only** used to identify the song name/artist from the auto-generated MIDI data.
7. **Always Verify Before Finishing:** Run `npm run lint` (`tsc --noEmit`) and `npm run build`. Never leave failing checks.
8. **Update This File Every Turn:**
   - Move completed/new items in **Section 4 — Task Board**.
   - Append a concise entry to **Section 5 — Prompt History Log** recording the user request, key changes, files touched, and verification result.
   - Keep entries factual and concise; never log API keys or secrets.

---

## 2. Project Map

| Area | Key Files |
| --- | --- |
| Core types & pitch colors | `src/types/music.ts` (`InstrumentMode = 'guitar' \| 'piano' \| 'flute'`, `NOTE_COLORS`, `NATURAL_NOTE_COLOR_LEGEND`) |
| Pitch detection (YIN) | `src/audio/pitchDetector.ts` (range up to `2200 Hz` / ~C7 for concert flute) |
| Web Audio synths | `src/audio/guitarSynth.ts`, `src/audio/pianoSynth.ts`, `src/audio/fluteSynth.ts` |
| Music theory helpers | `src/music/pianoHarmony.ts`, `src/music/fluteFingering.ts` |
| Built-in repertoire | `src/data/songs.ts` (`BUILT_IN_SONG_IDS` — 16 protected public-domain built-in songs) |
| Staff & instrument views | `src/components/SheetMusicStaff.tsx`, `src/components/GuitarTabView.tsx`, `src/components/GuitarFretboard.tsx`, `src/components/PianoGrandStaff.tsx`, `src/components/PianoKeyboard.tsx`, `src/components/LeftHandOptionsPanel.tsx`, `src/components/FluteFingeringView.tsx` |
| Coaching & settings | `src/components/PitchCoachPanel.tsx`, `src/components/DetectionFeedbackBar.tsx`, `src/components/PracticeLayoutBar.tsx` |
| Record-to-MIDI studio | `src/components/RecordingStudio.tsx`, `src/services/midiGenerator.ts`, `src/services/recordingService.ts` |
| AI song search & logs | `src/services/aiProviders.ts`, `src/services/diagnosticLog.ts`, `src/components/ReplaceSongModal.tsx`, `src/components/SongSearchReportPanel.tsx`, `src/components/DiagnosticLogModal.tsx` |
| App shell | `src/App.tsx` |
| Build & mobile config | `vite.config.ts`, `capacitor.config.json`, `package.json` |
| CI/CD workflows | `.github/workflows/ci.yml`, `.github/workflows/deploy-pages.yml`, `.github/workflows/android-apk.yml` |

---

## 3. Commands & CI/CD Runbook

### Local Development & Verification
```bash
npm install        # install dependencies
npm run dev        # start dev server on port 3000
npm run lint       # TypeScript typecheck (tsc --noEmit)
npm run build      # production Vite build -> dist/
```

### Automated Pipelines (on every `git push` to `main` / `master`)
| Workflow | File | What It Does |
| --- | --- | --- |
| **CI** | `.github/workflows/ci.yml` | Runs `npm run lint` + `npm run build` and uploads `web-dist` artifact. |
| **Deploy GitHub Pages** | `.github/workflows/deploy-pages.yml` | Builds `dist/` with dynamic `VITE_BASE_PATH` (`/<repo>/` or `/` for `*.github.io`), adds `.nojekyll` + `404.html`, and deploys to GitHub Pages. |
| **Build Android APK** | `.github/workflows/android-apk.yml` | Builds Capacitor Android Debug + Release APKs, injects `RECORD_AUDIO` / `MODIFY_AUDIO_SETTINGS`, uploads artifacts, updates the rolling **`latest`** prerelease on every branch push, and publishes versioned releases on `v*` tags. |

### One-Time GitHub Repository Setup
1. **Enable GitHub Pages:** `Settings → Pages → Build and deployment → Source: GitHub Actions`.
2. **Allow Workflow Releases:** `Settings → Actions → General → Workflow permissions → Read and write permissions`.
3. **Optional Signed Release APK Secrets:** `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`. (Without these, unsigned release + installable debug APKs are still built and published.)

---

## 4. Task Board

Status legend: `[ ]` Backlog · `[~]` In Progress · `[x]` Done · `[!]` Blocked / Needs User Action

| ID | Status | Area | Task | Verification |
| --- | :---: | --- | --- | --- |
| T-001 | `[x]` | Logging | Pair HTTP request/response entries as correlated records in diagnostic logs | Typecheck & build passed |
| T-002 | `[x]` | Repertoire | Support switching between built-in songs and restore original *Do-Re-Mi* | Typecheck & build passed |
| T-003 | `[x]` | Repertoire & Practice | Add *Nothing Else Matters (Intro Study)* and measure-based `From m.X to m.Y` loop | Typecheck & build passed |
| T-004 | `[x]` | Piano | Add two-hand Piano mode (Grand Staff, C2–C6 keyboard, RH-driven LH harmony options) | Typecheck & build passed |
| T-005 | `[x]` | Recorder & MIDI | Add Record-to-MIDI studio with live notation, playback, local save, and OpenRouter song ID | Typecheck & build passed |
| T-006 | `[x]` | Recorder & MIDI | Fix live mic capture, auto-generate SMF Format 0 `.mid` locally without AI, restrict AI to song ID | Typecheck & build passed |
| T-007 | `[x]` | Recorder & UX | Strictly isolate Record Song mode from Practice shortcuts, cursor, and auto-scrolling | Typecheck & build passed |
| T-008 | `[x]` | MIDI Editor | Add inline MIDI editor (select, delete, pitch `±1/±Oct`, duration, trim short, close gaps, undo) | Typecheck & build passed |
| T-009 | `[x]` | Notation | Add pitch-class Color Notes mode across Staff, Tabs, Piano Grand Staff, and Recording Studio | Typecheck & build passed |
| T-010 | `[x]` | Flute | Add full Flute mode: `fluteSynth`, YIN 2200 Hz ceiling, Boehm fingering SVG, concert clef, coach hints, GM 73 MIDI export, and isolated recorder support | Typecheck & build passed |
| T-011 | `[x]` | CI/CD | Add GitHub Pages push deployment, rolling `latest` APK prerelease on push, dynamic Vite `base`, and lockfile-safe installs in CI workflows | Typecheck & build passed |
| T-012 | `[x]` | Governance | Create structured `AGENTS.md` with operating protocol, task board, prompt history log, and CI/CD runbook | Typecheck & build passed |
| T-013 | `[!]` | Repo Setup | User action: set GitHub `Settings → Pages → Source` to **GitHub Actions** and push to trigger live Pages + APK updates | Manual on GitHub |
| T-018 | `[x]` | Play & Detect | Enable simultaneous song playback and real-time mic pitch detection feedback with muteable guide audio and live accuracy stats (`DetectionFeedbackBar.tsx`) | Typecheck & build passed |
| T-019 | `[x]` | Layout & UX | Build composable Practice workspace (`PracticeLayoutBar.tsx`) with Compact/Split/Stack presets, independent panel toggles, reorder, and Half/Full width spans persisted in `localStorage` | Typecheck & build passed |
| T-020 | `[x]` | UX & Navigation | Add persisted `autoScroll` toggle gating automatic scrolling across `SheetMusicStaff`, `GuitarTabView`, `PianoGrandStaff`, and `RecordingStudio` | Typecheck & build passed |
| T-021 | `[x]` | Repertoire | Add 8 built-in songs (*Gangsta's Paradise*, *Fields of Gold*, *Wind of Change*, *Für Elise*, *Greensleeves*, *Canon in D*, *Minuet in G*, *Amazing Grace*) plus extended chromatic guitar notes in `src/data/songs.ts` | Superseded by T-022 |
| T-022 | `[x]` | Repertoire | Remove all 5 copyrighted/inspired songs (*Do-Re-Mi*, *Nothing Else Matters*, *Gangsta's Paradise*, *Fields of Gold*, *Wind of Change*) and add 6 real public-domain classics (*Romance Anónimo*, *House of the Rising Sun*, *Moonlight Sonata*, *Turkish March*, *Scarborough Fair*, *Bella Ciao*) for a 16-song public-domain library | Typecheck, build & beat sums passed |
| T-023 | `[x]` | Play & Detect / Mic UX | Fix `Play & Detect` to honor `Wait for note` (hold cursor for live practice) vs `Steady tempo` (BPM play-along with guide muted by default), remove double-timer conflict & feedback wipe, and remove redundant header `Start Mic` button so mic permission pops up automatically on demand | Typecheck & build passed |
| T-024 | `[x]` | Mic Permissions | Track live `micPermission` (`prompt`/`granted`/`denied`/`unsupported`), add reusable `MicPermissionBanner.tsx` with 3-step recovery instructions across Practice & Record modes, and disable `Play & Detect` clearly when mic access is blocked | Typecheck & build passed |

### Future Backlog Ideas
- `[ ]` **T-014 (Flute):** Add alternate/trill fingering options and upper-octave (`F6–C7`) chart entries.
- `[ ]` **T-015 (MIDI Editor):** Add drag-to-move timing on the Recording Studio timeline roll and `.mid` file import.
- `[ ]` **T-016 (Testing):** Add unit tests for `midiGenerator.ts`, `fluteFingering.ts`, and `pianoHarmony.ts` and run them in `ci.yml`.
- `[ ]` **T-017 (CI/CD):** Commit `package-lock.json` to enable deterministic `npm ci` caching across GitHub Actions workflows.

---

## 5. Prompt History Log

Chronological log of user prompts and resulting engineering changes. Append new prompts at the bottom using the template in Section 6.

| # | Prompt Summary | Changes & Key Files | Tasks | Status |
| ---: | --- | --- | --- | :---: |
| P-001 | Request/response couple (not as 1 record) | Paired API request and response logs cleanly in `diagnosticLog.ts`, `aiProviders.ts`, and `DiagnosticLogModal.tsx`. | T-001 | Done |
| P-002 | Allow switching between built-in songs (restore original song) | Expanded built-in repertoire switcher in `src/data/songs.ts` and restored *Do-Re-Mi*; protected built-ins via `BUILT_IN_SONG_IDS`. | T-002 | Done |
| P-003 | Add *Nothing Else Matters* & allow selecting/playing a loop (from, to) | Added *Nothing Else Matters (Intro Study)* plus `From m.X to m.Y` loop range UI, emerald brackets, and dimming veils in `App.tsx` and staff views. | T-003 | Done |
| P-004 | Good for learning two-hand piano; show LH options from RH press | Added `pianoSynth.ts`, `pianoHarmony.ts`, `PianoKeyboard.tsx`, `PianoGrandStaff.tsx`, and `LeftHandOptionsPanel.tsx`. | T-004 | Done |
| P-005 | Record played notes, visualize, play back, store, identify with OpenRouter | Added initial `RecordingStudio.tsx`, `recordingService.ts`, and OpenRouter melody identification integration. | T-005 | Done |
| P-006 | Fix mic recording & note display; auto-generate MIDI without AI (AI only names song) | Fixed auto-mic start + onset stabilization, built zero-dependency SMF-0 `midiGenerator.ts`, and narrowed OpenRouter prompt to song-name identification. | T-006 | Done |
| P-007 | Isolate Record Song so it doesn't auto-focus or scroll other elements | Split `appMode: 'practice' \| 'record'`, unmounted Practice views in Record mode, disabled Practice keyboard shortcuts, and added isolated input pad. | T-007 | Done |
| P-008 | Allow editing recorded MIDI (removing accidental notes, etc.) | Added selection across staff/roll/chips, delete, pitch/duration nudges, trim short, close gaps, undo stack (`Ctrl+Z`), and update/copy save actions. | T-008 | Done |
| P-009 | View notes and tab signs in colors | Added `colorNotes`, `NOTE_COLORS`, `NATURAL_NOTE_COLOR_LEGEND`, and legend across `SheetMusicStaff`, `GuitarTabView`, `PianoGrandStaff`, and `RecordingStudio`. | T-009 | Done |
| P-010 | Support playing flute; update GitHub Pages & APK on git push; manage tasks & prompt history in `AGENTS.md` | Added `fluteSynth.ts`, `fluteFingering.ts`, `FluteFingeringView.tsx`, 2200 Hz YIN pitch ceiling, concert-pitch staff, flute coach hints, GM 73 MIDI export, `deploy-pages.yml`, rolling `latest` APK release in `android-apk.yml`, lockfile-safe `ci.yml`, dynamic Vite `base`, and created `AGENTS.md`. | T-010, T-011, T-012 | Done |
| P-011 | Bring back play + note detection feedback; make app elements composable to view score bar & instrument pressings together | Added simultaneous `Play & Detect` mode (guide audio mute toggle + live accuracy tracking), `DetectionFeedbackBar.tsx` (target/heard/cents/RMS/match status), `PracticeLayoutBar.tsx` (Compact/Split/Stack presets, toggles, reorder, 1/2 vs Full spans), fixed `startMic` event-arg safety, and refactored Practice view into a composable 12-column grid persisted in `localStorage`. | T-018, T-019 | Done |
| P-012 | Allow toggling auto-scroll on/off | Added persisted `autoScroll` setting (default `true`) in `PracticeSettings` (`src/types/music.ts`), gated automatic scrolling in `SheetMusicStaff`, `GuitarTabView`, `PianoGrandStaff`, and `RecordingStudio`, and added `Auto-scroll` toggles in the Score toolbar, Practice Settings, and Recording Studio. | T-020 | Done |
| P-013 | Add *Gangsta's Paradise*, *Fields of Gold*, *Wind of Change*, and a few more classics | Extended `GUITAR_NOTES` with flats/sharps (`F3`, `F#3`, `Ab3`, `Bb3`, `C#4`, `Eb4`, `Ab4`, `Bb4`, `C#5`, `D#5`, `Eb5`, `F5`, `G#5`) and added 8 built-in songs to `src/data/songs.ts`: *Gangsta's Paradise (Theme Study)*, *Fields of Gold (Theme Study)*, *Wind of Change (Whistle Study)*, *Für Elise*, *Greensleeves*, *Canon in D*, *Minuet in G*, and *Amazing Grace*. | T-021 | Done |
| P-014 | Clarified why the 3 modern songs were labeled "Theme Study" instead of the exact songs | Explained copyright limitation clearly (cannot bundle exact copyrighted melodies/lyrics for *Gangsta's Paradise*, *Fields of Gold*, or *Wind of Change*); offered to remove the 3 inspired studies or expand the real public-domain classics (*Für Elise*, *Greensleeves*, *Canon in D*, *Minuet in G*, *Amazing Grace*). | — | Done |
| P-015 | Remove copyrighted songs and replace with real public-domain songs | Removed all 5 copyrighted/inspired built-in songs (*Do-Re-Mi*, *Nothing Else Matters*, *Gangsta's Paradise*, *Fields of Gold*, *Wind of Change*) from `src/data/songs.ts`, updated `index.html` description, and added 6 authentic public-domain classics (*Romance Anónimo*, *The House of the Rising Sun*, *Moonlight Sonata*, *Turkish March*, *Scarborough Fair*, *Bella Ciao*) for 16 total public-domain songs. | T-022 | Done |
| P-016 | Fix Listen vs Play & Detect so users can actually practice with detection; remove redundant Start Mic button | Updated `handleTogglePlayAlong` in `src/App.tsx` to honor `Wait for note` (holds cursor on target note for live practice) vs `Steady tempo` (BPM play-along, guide muted by default, no double timer, preserves feedback), added `handleSetPlayMode` for live mode switching, removed permanent header `Start Mic` button (auto-requests browser mic popup on `Play & Detect` / `Record`; shows `Mic live · Mute` only when active), and added `Wait`/`Tempo` toggle + inline `Retry mic` error in `DetectionFeedbackBar.tsx`. | T-023 | Done |
| P-017 | Explain what users should do when mic is denied and why mic-dependent features stay enabled | Added live `micPermission` tracking via Permissions API + `getUserMedia` errors in `src/App.tsx`, created `MicPermissionBanner.tsx` with step-by-step fix instructions (browser site settings, OS privacy, HTTPS/iframe note, `Check & Retry`), disabled `Play & Detect` clearly (`Mic blocked` / `Mic unavailable`) when denied while keeping `Listen` and on-screen instruments usable, and clarified Record Song mic-off status. | T-024 | Done |

---

## 6. Entry Templates (For Future Turns)

### Task Board Row Template
```markdown
| T-XXX | `[ ]` / `[~]` / `[x]` / `[!]` | Area | Concise outcome-focused task | Verification result |
```

### Prompt History Row Template
```markdown
| P-XXX | Short faithful summary of user prompt | Key files & functional changes | T-XXX | Done / In Progress / Blocked |
```

### Update Rules
- Never rewrite or delete prior prompt history rows; only append new rows and update task statuses.
- If a change alters architecture, scripts, or GitHub workflows, update Sections 2–3 in the same turn.
