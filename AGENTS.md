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
| Built-in repertoire | `src/data/songs.ts` (`BUILT_IN_SONG_IDS` — 26 protected built-in songs, ordered by `popularityRank` with per-song `accentColor`) |
| Staff & instrument views | `src/components/SheetMusicStaff.tsx`, `src/components/GuitarTabView.tsx`, `src/components/GuitarFretboard.tsx`, `src/components/PianoGrandStaff.tsx`, `src/components/PianoKeyboard.tsx`, `src/components/LeftHandOptionsPanel.tsx`, `src/components/FluteFingeringView.tsx` |
| Kids guitar game | `src/components/GuitarKidsGame.tsx` |
| Coaching & settings | `src/components/PitchCoachPanel.tsx`, `src/components/DetectionFeedbackBar.tsx`, `src/components/PracticeLayoutBar.tsx`, `src/components/MicPermissionBanner.tsx` |
| Record-to-MIDI studio | `src/components/RecordingStudio.tsx`, `src/services/midiGenerator.ts`, `src/services/recordingService.ts` |
| Song portability | `src/services/songPortability.ts`, `src/components/ImportExportSongModal.tsx` |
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
| T-022 | `[x]` | Repertoire | Replace 5 earlier studies with 6 classical & traditional pieces (*Romance Anónimo*, *House of the Rising Sun*, *Moonlight Sonata*, *Turkish March*, *Scarborough Fair*, *Bella Ciao*) for a 16-song built-in library | Typecheck, build & beat sums passed |
| T-023 | `[x]` | Play & Detect / Mic UX | Fix `Play & Detect` to honor `Wait for note` (hold cursor for live practice) vs `Steady tempo` (BPM play-along with guide muted by default), remove double-timer conflict & feedback wipe, and remove redundant header `Start Mic` button so mic permission pops up automatically on demand | Typecheck & build passed |
| T-024 | `[x]` | Mic Permissions | Track live `micPermission` (`prompt`/`granted`/`denied`/`unsupported`), add reusable `MicPermissionBanner.tsx` with 3-step recovery instructions across Practice & Record modes, and disable `Play & Detect` clearly when mic access is blocked | Typecheck & build passed |
| T-025 | `[x]` | Guitar Game | Add isolated `Guitar Game` tab (`GuitarKidsGame.tsx`) for kids with 3 progressive levels (String Finder, First String Leftmost Frets, Rising Bottom-Up Fretboard), tap + live mic play, sound cues, and local progress saves | Typecheck & build passed |
| T-026 | `[x]` | Guitar Game | Upgrade `GuitarKidsGame.tsx` into a real-guitar 60fps runner where auto-enabled mic pitch detection makes the guitarist jump over rolling rocks to avoid bumping into them (3 hearts, pause/resume, speed toggle, `playJumpWhoosh` / `playRockBump`) | Typecheck & build passed |
| T-027 | `[x]` | Play & Detect UX | Harden `handleTogglePlayAlong` to abort cleanly if mic start fails, reset advance cooldown on start, and clarify `Wait for note` / `Play note to advance` labels in `DetectionFeedbackBar.tsx` | Typecheck & build passed |
| T-028 | `[x]` | Repertoire UX | Add live `Filter songs…` search input beside the Practice song dropdown with clear empty-state quick jumps (*C Major Scale* or *Add custom song*) | Typecheck & build passed |
| T-029 | `[x]` | Repertoire Portability | Add client-side song import & export (`songPortability.ts`, `ImportExportSongModal.tsx`) supporting `.corda.json`, Standard `.mid`/`.midi` parsing & export, clipboard copy, custom song bundles, and simplified JSON note enrichment | Typecheck & build passed |
| T-030 | `[x]` | Practice Default | Force `playMode: 'wait'` on app startup in `loadSettings()` so stale `localStorage` `'free'` values never skip waiting for notes, skip rests on `Play & Detect` start, and replace the ambiguous single `Wait for note`/`Tempo` toggle with an explicit segmented `Wait for note \| Tempo` selector in `DetectionFeedbackBar.tsx` | Typecheck & build passed |
| T-031 | `[x]` | Docs | Remove all copyright and public-domain requirement wording from markdown documentation (`AGENTS.md`, `README.md`) | Verified via grep |
| T-032 | `[x]` | Repertoire | Restore *Do-Re-Mi (Do-a-Deer)* and *Nothing Else Matters (Intro Study)* from commit `b59267ff` into `src/data/songs.ts` (18 built-in songs) | Typecheck & build passed |
| T-033 | `[x]` | Practice & Popup UX | Add direct score bar-selection (`Select bars` mode + click/drag `m.X`–`m.Y` headers across Staff, Tabs, and Piano Grand Staff) to loop bar X to bar Y, plus dynamic drag-resize/viewport scaling and highlighted current + prev/next closest lyrics strip on the popup `GuitarFretboard` | Typecheck & build passed |
| T-034 | `[x]` | CI/CD | Fix `CI`, `Deploy GitHub Pages`, and `Build Android APK` failures: update `esbuild` to `^0.28.0` for `vite@8` peer dependency compatibility, upgrade workflows to Node 22 and `actions/setup-java@v5`, replace failing `android-actions/setup-android@v3` with pre-installed `$ANDROID_HOME` + `local.properties`, and pin Capacitor v8 packages for Node 22 | `npm install --dry-run`, YAML parse, typecheck & build passed |
| T-035 | `[x]` | Docs | Align `README.md` with `subtitle-sync` top quick-links style pointing to `AGENTS.md`, GitHub Pages, `latest` APK release, Actions CI, and `.github/workflows/`, while refreshing feature and CI summaries | Typecheck & build passed |
| T-036 | `[x]` | Speed & MIDI Import | Expose live practice/play speed controls (`36–220 BPM`, `±4` stepper, and `0.5×`–`1.5×` multipliers) across the Score toolbar, `DetectionFeedbackBar`, and Practice Settings; refactor `ImportExportSongModal` to open directly on standalone Import (`.mid`/`.json`) without selecting a song first, stage parsed songs for renaming with duplicate-name detection + one-click unique suggestions, and allow inline renaming of custom songs | Typecheck & build passed |
| T-037 | `[x]` | Repertoire & Rhymes UX | Expand built-in library to 26 songs by adding 8 famous rhymes (*Happy Birthday*, *Jingle Bells*, *Old MacDonald*, *Mary Had a Little Lamb*, *Row, Row, Row Your Boat*, *London Bridge*, *Itsy Bitsy Spider*, *Hot Cross Buns*) with lyrics, assign distinct per-song `accentColor` values, order all songs by `popularityRank` (`#1`–`#26`), and render a color-coded popularity browser strip + category tabs in `src/App.tsx` | Beat sums, typecheck & build passed |
| T-038 | `[x]` | Flute / Recorder | Add **Yamaha YRS-24B** beginner soprano recorder in C (Baroque/English fingering, `A4 = 442 Hz`, 12.88 in, ~3.2 oz, `C4–D6` written / `C5–D7` 8va sounding): ivory ABS SVG diagram with labium, pinched thumb & double holes, 2600 Hz YIN ceiling with configurable `referencePitchHz`, recorder synth voice, `8va` staff clef, coach specs, and `Yamaha YRS-24B \| Boehm Flute` switcher | Typecheck & build passed |
| T-039 | `[x]` | Guitar Game | Redesign `GuitarKidsGame.tsx` into **Fretboard Drop** — a Tetris-style game where the 6-string × 6-column rosewood fretboard IS the game board, with zero note names/solfège, falling lane blocks, shrinking target rings, hit shatter particles, stacked stone misses, wrong-spot crimson flashes, and a dot-only next-piece mini-fretboard preview | Typecheck & build passed |
| T-040 | `[x]` | Guitar Game | Remove all stage locking across Levels 1–3 and add a persisted **Adapt Gameplay for Your Kid** panel in `GuitarKidsGame.tsx` (`corda-note-kid-game-custom-v1`) with custom strings (`S6`–`S1`) & frets (`Open`, `F1`–`F5`) plus presets, 4 drop speeds (`Very Slow`/`Gentle`/`Normal`/`Fast`), `Relaxed` (no game over) / `3` / `5` hearts, `5`/`8`/`10`/`15`/`Endless` blocks per round, default guide beam, and optional tap-to-hit with mic | Typecheck & build passed |
| T-041 | `[x]` | Guitar Game & DSP | Rotate **Fretboard Drop** vertically so blocks fall from **higher frets (Fret 5) → lower frets → Nut → Open** across string columns `S6`–`S1`; add connected **falling chord shapes** (2-string, 3-string, and 4–6 string open shapes, zero note names) with real-time polyphonic FFT detection (`src/audio/chordDetector.ts`, 8192-pt `chordAnalyser` in `MicrophonePitchEngine`), strummed `guitarSynth.playChord`, **Level 4 · Chord Drop**, and `Block type`/`Chord size` controls in Adapt Gameplay | Typecheck & build passed |
| T-042 | `[x]` | Guitar Game & Piano | Extend **Fretboard Drop** (`GuitarKidsGame.tsx`) to support both falling directions (`high-fret-to-open` vertical & `high-string-to-low-string` horizontal) with persisted Adapt Gameplay selector, live toolbar toggle, matching mini preview, and full chord support in both orientations; fix **Piano** chord detection in `App.tsx` via live polyphonic FFT (`evaluateChordSpectrum`) + multi-key latching with emerald matched highlights in `PianoKeyboard.tsx`; keep both hands always visible at full opacity on `PianoGrandStaff.tsx` and `PianoKeyboard.tsx` while choosing `Advance on: Left hand / Both hands / Right hand` | Typecheck & build passed |
| T-043 | `[x]` | Guitar Game | Add **0° / 90° / 180° / 270°** board rotation to **Fretboard Drop** (`GuitarKidsGame.tsx`): SVG viewport/group rotation preserving tap coordinates across both orientations, counter-rotated upright labels & score popups, rotated `Next` preview, persisted **Board rotation** selector in Adapt Gameplay, and live `Rotate` button on the active toolbar | Typecheck & build passed |
| T-044 | `[x]` | Guitar Game | Add **Full-Screen Mode** to **Fretboard Drop** (`GuitarKidsGame.tsx`): hybrid full-screen (`fixed inset-0` dark arcade viewport + best-effort Fullscreen API with iframe fallback), `Esc` & `fullscreenchange` exit handling, compact dark HUD, auto-exit on summary/menu screens, and full-viewport SVG scaling across all orientations & rotations | Typecheck & build passed |
| T-045 | `[x]` | Guitar Game | Restore **String 1 → 6** (`high-string-to-low-string`) as the default falling direction in **Fretboard Drop** (`GuitarKidsGame.tsx`), order it first in `FALL_DIRECTION_OPTIONS`, update level card copy to be direction-neutral, and label the live toggle clearly (`Fall: String 1 → 6` / `Fall: Fret 5 → Open`) | Typecheck & build passed |
| T-046 | `[x]` | Guitar Game | Fix **Fretboard Drop** SVG collapsing small on **90° / 270°** rotation (`GuitarKidsGame.tsx`) by returning explicit rotated `width`/`height` from `getRotatedSvgViewport`, centering the board wrapper, and sizing quarter-turn SVGs with viewport-scaled `max-w-[min(100%,calc(85vh*aspect))]` | Typecheck & build passed |
| T-047 | `[x]` | Guitar Game | Simplify **Fretboard Drop** setup (`GuitarKidsGame.tsx`): remove the 4-level preset grid and extra tuning controls, replace them with **Falling direction** (`Up → Down` \| `Right → Left` \| `Both` with per-block `fallDir`, `getEffectiveBoardRotation`, and legacy `localStorage` migration) plus a visual **Chord shapes** mini-diagram picker (zero note names) with `None` / `2-Str` / `3-Str` / `4–6` / `All` and `Mix with single notes \| Chords only` when shapes are selected | Typecheck & build passed |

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
| P-014 | Clarified why the 3 modern songs were labeled "Theme Study" instead of the exact songs | Clarified the study labeling in the built-in repertoire (*Für Elise*, *Greensleeves*, *Canon in D*, *Minuet in G*, *Amazing Grace*). | — | Done |
| P-015 | Replace 5 earlier studies with classical & traditional songs | Updated `src/data/songs.ts` and `index.html` description with 6 classical & traditional pieces (*Romance Anónimo*, *The House of the Rising Sun*, *Moonlight Sonata*, *Turkish March*, *Scarborough Fair*, *Bella Ciao*) for 16 total built-in songs. | T-022 | Done |
| P-016 | Fix Listen vs Play & Detect so users can actually practice with detection; remove redundant Start Mic button | Updated `handleTogglePlayAlong` in `src/App.tsx` to honor `Wait for note` (holds cursor on target note for live practice) vs `Steady tempo` (BPM play-along, guide muted by default, no double timer, preserves feedback), added `handleSetPlayMode` for live mode switching, removed permanent header `Start Mic` button (auto-requests browser mic popup on `Play & Detect` / `Record`; shows `Mic live · Mute` only when active), and added `Wait`/`Tempo` toggle + inline `Retry mic` error in `DetectionFeedbackBar.tsx`. | T-023 | Done |
| P-017 | Explain what users should do when mic is denied and why mic-dependent features stay enabled | Added live `micPermission` tracking via Permissions API + `getUserMedia` errors in `src/App.tsx`, created `MicPermissionBanner.tsx` with step-by-step fix instructions (browser site settings, OS privacy, HTTPS/iframe note, `Check & Retry`), disabled `Play & Detect` clearly (`Mic blocked` / `Mic unavailable`) when denied while keeping `Listen` and on-screen instruments usable, and clarified Record Song mic-off status. | T-024 | Done |
| P-018 | Create a kids' guitar-learning game tab with 3 progressive levels | Added isolated `Guitar Game` tab (`appMode: 'game'`) in `App.tsx`, created `GuitarKidsGame.tsx` with Level 1 (String Finder), Level 2 (String 1 leftmost frets expanding from 2 options `[0,1]` to `[0..5]`), and Level 3 (first frets starting on the 2 bottom-most strings `[6,5]` and rising up to all 6 strings with frets `[0..3]`), added celebration/miss cues in `guitarSynth.ts`, tap + live mic pitch input, and persisted stars/unlocks in `localStorage`. | T-025 | Done |
| P-019 | Use real guitar mic so correct note makes figure jump over a rolling rock and avoid bumping into it | Upgraded `GuitarKidsGame.tsx` into a 60fps SVG runner (`Guitar Rock Jumper`) that auto-starts the microphone on stage launch, rolls a boulder labeled with the target note toward the guitarist, launches a parabolic jump right above the rock on correct real-guitar pitch match, handles rock bumps/stumbles (3 hearts, `GAME_OVER`, `PAUSED`, gentle/fast speed toggle), and added `playJumpWhoosh` / `playRockBump` in `guitarSynth.ts`. | T-026 | Done |
| P-020 | Asked about practicing Do-Re-Mi (Do-a-deer) and playing along while mic detects and advances to next note | Verified Practice tab's Wait-for-note mic auto-advance flow across all 16 built-in songs, hardened `handleTogglePlayAlong` when mic permission fails, clarified `Wait for note` / `Play note to advance` labels in `DetectionFeedbackBar.tsx`, and pointed to *C Major Scale* and custom song options. | T-027 | Done |
| P-021 | Reported not being able to filter the song do-a-deer | Added a live `Filter songs…` search box next to the Practice song dropdown in `src/App.tsx` so all built-in and custom songs can be filtered by title/composer/key, plus an inline empty-state notice with quick actions to open *C Major First-Position Scale* or *Add custom song*. | T-028 | Done |
| P-022 | Requested bringing back Do-Re-Mi from the original version | Pointed to *C Major First-Position Scale* (Do–Re–Mi solfège) and user-added custom songs via *Record Song* / *Add / replace song*. | — | Done |
| P-023 | Re-requested restoring Do-Re-Mi for non-commercial personal use | Noted local user-recorded/custom song workflows remain available in the browser. | — | Done |
| P-024 | Allow importing and exporting a song | Created `src/services/songPortability.ts` (JSON & SMF-0/1 `.mid` import/export, clipboard JSON, custom bundle export, automatic guitar position & solfège enrichment) and `src/components/ImportExportSongModal.tsx`, wired into `src/App.tsx` via the Practice `Import / Export` button while keeping `BUILT_IN_SONG_IDS` protected. | T-029 | Done |
| P-025 | App doesn't wait for the note to be played by default when practicing a song | Forced `loadSettings()` in `src/App.tsx` to always default `playMode: 'wait'` on startup (ignoring stale `'free'` in `localStorage`), ensured `Play & Detect` in wait mode skips rests to a playable target note, and replaced the ambiguous single toggle button in `src/components/DetectionFeedbackBar.tsx` with an explicit segmented `Wait for note \| Tempo` selector. | T-030 | Done |
| P-026 | Remove any copyright requirements from the .md files (`AGENTS.md`, etc.) | Removed all copyright and public-domain requirement wording from `AGENTS.md` and updated `README.md` repertoire overview. | T-031 | Done |
| P-027 | Bring back deleted songs data from commit `b59267ff` (`src/data/songs.ts`) | Restored *Do-Re-Mi (Do-a-Deer)* (`do-re-mi`) and *Nothing Else Matters (Intro Study)* (`nothing-else-matters`) into `src/data/songs.ts` (18 built-in songs) and updated `README.md` & `AGENTS.md`. | T-032 | Done |
| P-028 | Allow looping from bar X to bar Y by selecting bars; dynamically scale popup fingerboard and show highlighted current + prev/next closest lyrics | Added click/drag bar selection on `m.X` headers & `Select bars` overlay across `SheetMusicStaff`, `GuitarTabView`, `PianoGrandStaff`, and `App.tsx`; made the popup `GuitarFretboard` dynamically scale with viewport & corner drag-resize and added a clickable lyric ribbon highlighting the current syllable with closest prev/next lyrics. | T-033 | Done |
| P-029 | Fix broken GitHub Actions CI (`play-and-detect-instrument/actions` vs `subtitle-sync`) | Updated `esbuild` (`^0.25.0` → `^0.28.0`) in `package.json` to resolve `vite@8` `ERESOLVE` on `npm install`; upgraded `ci.yml`, `deploy-pages.yml`, and `android-apk.yml` to Node 22 and `setup-java@v5`; replaced failing `android-actions/setup-android@v3` with runner `$ANDROID_HOME` + `sdkmanager --licenses` + `android/local.properties` and pinned `@capacitor/*@^8`. | T-034 | Done |
| P-030 | Should the README be similar to `subtitle-sync` and direct to relevant locations | Restructured `README.md` to open with a numbered quick-links directory (`AGENTS.md`, GitHub Pages, `latest` Android APK release, GitHub Actions, `.github/workflows/`), refreshed multi-instrument/feature overview, and removed stale `subtitle-sync` unavailability notes. | T-035 | Done |
| P-031 | Allow setting practice/play speed; on MIDI import, allow importing without selecting a song first and renaming to handle duplicate names | Added visible BPM stepper & `0.5×`–`1.5×` speed presets (`36–220 BPM`) in `App.tsx` and `DetectionFeedbackBar.tsx`; refactored `ImportExportSongModal.tsx` to open on standalone Import (plus Record Studio `Import MIDI` button) with drag/drop, pre-save song staging, editable title & BPM, duplicate-name detection with one-click unique rename suggestions, and inline custom-song renaming. | T-036 | Done |
| P-032 | Add more famous rhymes, color them differently, and order them by popularity | Added `category`, `popularityRank`, and `accentColor` to `Song` in `src/types/music.ts`; added 8 famous rhymes with lyrics to `src/data/songs.ts` (26 built-in songs total: 10 rhymes + 16 classics/folk/studies, ordered `#1`–`#26` by popularity with unique accent colors); added a color-coded popularity browser strip, category filter tabs, `#Rank` tags, and active song header/score accents in `src/App.tsx`; updated `README.md` & `AGENTS.md`. | T-037 | Done |
| P-033 | Add Yamaha YRS-24B soprano recorder (A4=442 Hz, 12.88 in, ~3.2 oz, key of C, Baroque fingering) and redesign game as Tetris-style fretboard board with no note names | Extended `src/types/music.ts`, `src/audio/pitchDetector.ts` (2600 Hz ceiling + `referencePitchHz`), `src/audio/fluteSynth.ts` (recorder voice @ 442 Hz), `src/music/fluteFingering.ts` (canonical Baroque C5–D7 chart & specs), `src/components/FluteFingeringView.tsx` (ivory ABS recorder SVG + switcher), `src/components/SheetMusicStaff.tsx` (`8va` clef & hints), `src/components/PitchCoachPanel.tsx`, and `src/App.tsx`; rebuilt `src/components/GuitarKidsGame.tsx` into **Fretboard Drop** (rosewood fretboard board, zero note names, falling fret-lane blocks, burst particles, stone stack, wrong-spot flash, next-dot mini-fretboard). | T-038, T-039 | Done |
| P-034 | Don't lock the game; let the user adapt gameplay for their kid | Removed stage locking across all 3 levels in `src/components/GuitarKidsGame.tsx` (removed `Lock` icon & unlock gating, added `Custom Board` mode with persisted `localStorage` config `corda-note-kid-game-custom-v1`): custom string/fret pickers with quick presets (no note names), 4 drop speeds (`Very Slow`/`Gentle`/`Normal`/`Fast`), `Relaxed` (no game over, capped stone stacks) / `3` / `5` hearts, `5`/`8`/`10`/`15`/`Endless` round length, guide beam default toggle, and optional tap-to-hit while mic is on. | T-040 | Done |
| P-035 | Blocks should fall also as chords detected together; blocks should fall from higher fret to lower frets instead of high string to lower string | Created `src/audio/chordDetector.ts` (8192-pt FFT polyphonic chord matcher with noise-floor salience, low-string 2nd-harmonic support, and 260ms strum grace); added dedicated `chordAnalyser` + `onSpectrumFrame` in `src/audio/pitchDetector.ts`, `playChord` in `src/audio/guitarSynth.ts`, and `onRegisterSpectrumHandler` in `src/App.tsx`; rotated `src/components/GuitarKidsGame.tsx` vertically (`S6→S1` columns, `Fret 5→1→Nut→Open` rows so blocks fall high fret → low fret), added connected falling chord shapes + **Level 4 · Chord Drop** + live `ringing` halos + tap latching + `Block type` (`Auto`/`Notes`/`Mix`/`Chords`) & `Chord size` controls. | T-041 | Done |
| P-036 | Extend falling direction to support both options; fix piano chords not being detected; piano practice choose driving hand while always presenting both hands | Added `fallDirection` (`high-fret-to-open` \| `high-string-to-low-string`) with horizontal SVG board (`S1→S6` across `OPEN`–`FRET 5`), matching `NextPieceMiniFretboard`, Adapt Gameplay selector, and live toolbar toggle in `src/components/GuitarKidsGame.tsx`; fixed Piano chord detection in `src/App.tsx` using `evaluateChordSpectrum` on the live mic FFT stream plus multi-key latching and emerald key highlights (`matchedMidis`) in `src/components/PianoKeyboard.tsx`; updated `src/components/PianoGrandStaff.tsx`, `src/components/PianoKeyboard.tsx`, `src/components/PitchCoachPanel.tsx`, and `src/App.tsx` to always show both hands at full opacity while choosing `Advance on: Left hand / Both hands / Right hand`. | T-042 | Done |
| P-037 | game - allow to rotate the board | Added persisted `boardRotation` (`0 \| 90 \| 180 \| 270`), `getRotatedSvgViewport` & `getUprightTextTransform` helpers, SVG rotation with upright counter-rotated labels/score popups across both horizontal and vertical boards, rotated `NextPieceMiniFretboard`, Adapt Gameplay `Board rotation` selector, and live `Rotate` toolbar button in `src/components/GuitarKidsGame.tsx`. | T-043 | Done |
| P-038 | game - allow full-screen mode | Added hybrid full-screen mode (`Full Screen` / `Exit Full` button, dark viewport-filling `fixed inset-0` arcade layout + best-effort Fullscreen API with iframe fallback, `Esc` key exit, auto-exit on non-playing screens, and maximum viewport SVG scaling across both directions and all rotations) in `src/components/GuitarKidsGame.tsx`. | T-044 | Done |
| P-039 | it should have been the default | Restored `high-string-to-low-string` (`String 1 → 6`) as `DEFAULT_KID_CONFIG.fallDirection` and first option in `FALL_DIRECTION_OPTIONS`, made `LEVEL_META` copy direction-neutral, and prefixed the active toolbar toggle (`Fall: String 1 → 6` / `Fall: Fret 5 → Open`) in `src/components/GuitarKidsGame.tsx`. | T-045 | Done |
| P-040 | The game becomes too small to see on rotation | Fixed 90°/270° SVG collapse (where `w-auto h-auto` fell back to intrinsic ~300px) in `src/components/GuitarKidsGame.tsx`: added rotated `width`/`height` attributes from `getRotatedSvgViewport`, centered the board container, and used `w-full max-w-[min(100%,calc(85vh*aspect))] h-auto` for both horizontal and vertical boards. | T-046 | Done |
| P-041 | Remove preset/extra selection options; only pick falling direction (`Up → Down` / `Right → Left` / `Both`) and which chord shapes to include (if any) | Streamlined `TITLE_MENU` in `src/components/GuitarKidsGame.tsx` by removing the 4-level preset grid and extra tuning grids, adding `Up → Down` \| `Right → Left` \| `Both` falling direction (with per-block `fallDir`, `getEffectiveBoardRotation`, live toolbar cycling, and legacy `localStorage` migration), and adding `ChordShapeMiniCard` visual chord-shape picker (strictly dot diagrams & structural labels, zero note names) defaulting to single notes only unless shapes are selected. | T-047 | Done |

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
