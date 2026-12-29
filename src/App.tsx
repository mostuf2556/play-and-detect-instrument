/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  GripHorizontal,
  Maximize2,
  Mic,
  MicOff,
  Play,
  RefreshCw,
  Repeat,
  RotateCcw,
  ScrollText,
  SkipForward,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import { guitarSynth } from './audio/guitarSynth';
import { MicrophonePitchEngine } from './audio/pitchDetector';
import { DiagnosticLogModal, DiagnosticLogPanel } from './components/DiagnosticLogModal';
import { GuitarFretboard } from './components/GuitarFretboard';
import { GuitarTabView } from './components/GuitarTabView';
import { PitchCoachPanel } from './components/PitchCoachPanel';
import { ReplaceSongModal } from './components/ReplaceSongModal';
import { SheetMusicStaff } from './components/SheetMusicStaff';
import { SongSearchReportPanel } from './components/SongSearchReportPanel';
import {
  getDiagnosticCounts,
  installGlobalDiagnosticListeners,
  logClient,
  subscribeDiagnosticLogs,
} from './services/diagnosticLog';
import {
  BUILT_IN_SONG_IDS,
  SONGS,
  getFirstPlayableIndex,
  getNextPlayableIndex,
  getPrevPlayableIndex,
} from './data/songs';
import {
  AI_PROVIDERS,
  AiProviderPrefs,
  DEFAULT_AI_PREFS,
  SongGenerationReport,
} from './services/aiProviders';
import {
  FeedbackState,
  LoopRange,
  NoteStatus,
  PitchReading,
  PracticeSettings,
  Song,
  midiToNoteLabel,
} from './types/music';

const STORAGE_KEY = 'corda-note-settings-v1';
const COMPLETED_KEY = 'corda-note-completed-v1';
const SONGS_KEY = 'corda-note-songs-v1';
const AI_PREFS_KEY = 'corda-note-ai-prefs-v1';
const LEGACY_OPENROUTER_PREFS_KEY = 'corda-note-openrouter-prefs-v1';
const ADVANCE_COOLDOWN_MS = 280; // Prevents decaying string from triggering next identical note

const DEFAULT_SETTINGS: PracticeSettings = {
  playMode: 'wait',
  matchMode: 'guitar-8vb',
  notationView: 'staff',
  showNoteNames: true,
  showSolfege: true,
  showLyrics: true,
  showStringHints: true,
  centsTolerance: 35,
  micSensitivity: 0.015,
  sensitivityScale: 1.0,
  holdDurationMs: 115,
  fretboardScale: 1.0,
  bpm: 92,
  playConfirmationTone: true,
};

function computeDetectionParams(s: PracticeSettings): {
  rmsThreshold: number;
  yinThreshold: number;
} {
  const scale = Math.max(0.4, Math.min(3.0, s.sensitivityScale || 1.0));
  const rmsThreshold = Math.max(0.002, Math.min(0.09, s.micSensitivity / scale));
  const yinThreshold =
    scale >= 1
      ? Math.min(0.24, 0.16 + (scale - 1) * 0.035)
      : Math.max(0.11, 0.16 - (1 - scale) * 0.08);
  return { rmsThreshold, yinThreshold };
}

function getLoopEventBounds(song: Song, startMeasure: number, endMeasure: number) {
  const s = Math.max(1, Math.min(startMeasure, song.totalMeasures));
  const e = Math.max(s, Math.min(endMeasure, song.totalMeasures));
  const startEventIdx = song.events.findIndex((ev) => ev.measure >= s);
  let endEventIdx = -1;
  for (let i = song.events.length - 1; i >= 0; i--) {
    if (song.events[i].measure <= e) {
      endEventIdx = i;
      break;
    }
  }
  const firstPlayableIdx = song.events.findIndex(
    (ev) => ev.measure >= s && ev.measure <= e && !ev.isRest
  );
  let lastPlayableIdx = -1;
  for (let i = song.events.length - 1; i >= 0; i--) {
    if (song.events[i].measure >= s && song.events[i].measure <= e && !song.events[i].isRest) {
      lastPlayableIdx = i;
      break;
    }
  }
  return {
    startMeasure: s,
    endMeasure: e,
    startEventIdx: startEventIdx >= 0 ? startEventIdx : 0,
    endEventIdx: endEventIdx >= 0 ? endEventIdx : song.events.length - 1,
    firstPlayableIdx: firstPlayableIdx >= 0 ? firstPlayableIdx : getFirstPlayableIndex(song),
    lastPlayableIdx: lastPlayableIdx >= 0 ? lastPlayableIdx : song.events.length - 1,
  };
}

function loadSettings(): PracticeSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function loadCompletedSongs(): Record<string, number> {
  try {
    const raw = localStorage.getItem(COMPLETED_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function loadSongs(): Song[] {
  try {
    const raw = localStorage.getItem(SONGS_KEY);
    if (!raw) return SONGS;
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(parsed) && parsed.length > 0) {
      const customSongs = parsed.filter(
        (s): s is Song =>
          Boolean(
            s &&
              typeof s === 'object' &&
              'id' in s &&
              typeof (s as Song).id === 'string' &&
              !BUILT_IN_SONG_IDS.has((s as Song).id) &&
              'events' in s &&
              Array.isArray((s as Song).events)
          )
      );
      return [...SONGS, ...customSongs];
    }
  } catch {
    // ignore corrupt storage
  }
  return SONGS;
}

function loadAiPrefs(): AiProviderPrefs {
  const base: AiProviderPrefs = {
    ...DEFAULT_AI_PREFS,
    keys: { ...DEFAULT_AI_PREFS.keys },
    models: { ...DEFAULT_AI_PREFS.models },
  };
  try {
    const raw = localStorage.getItem(AI_PREFS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AiProviderPrefs>;
      const rememberKeys =
        typeof parsed.rememberKeys === 'boolean' ? parsed.rememberKeys : base.rememberKeys;
      const validProvider = AI_PROVIDERS.some((p) => p.id === parsed.activeProvider)
        ? parsed.activeProvider!
        : base.activeProvider;
      const keys = { ...base.keys };
      if (rememberKeys && parsed.keys && typeof parsed.keys === 'object') {
        for (const p of AI_PROVIDERS) {
          const val = (parsed.keys as Record<string, unknown>)[p.id];
          if (typeof val === 'string') keys[p.id] = val;
        }
      }
      const models = { ...base.models };
      if (parsed.models && typeof parsed.models === 'object') {
        for (const p of AI_PROVIDERS) {
          const val = (parsed.models as Record<string, unknown>)[p.id];
          if (typeof val === 'string' && val.trim()) models[p.id] = val.trim();
        }
      }
      return {
        activeProvider: validProvider,
        keys,
        models,
        customBaseUrl:
          typeof parsed.customBaseUrl === 'string'
            ? parsed.customBaseUrl
            : base.customBaseUrl,
        rememberKeys,
        freeOnlyOnOpenRouter:
          typeof parsed.freeOnlyOnOpenRouter === 'boolean'
            ? parsed.freeOnlyOnOpenRouter
            : base.freeOnlyOnOpenRouter,
      };
    }

    // One-time migration from legacy OpenRouter-only preferences
    const legacyRaw = localStorage.getItem(LEGACY_OPENROUTER_PREFS_KEY);
    if (legacyRaw) {
      const legacy = JSON.parse(legacyRaw) as {
        apiKey?: string;
        rememberKey?: boolean;
        preferredModel?: string;
      };
      const rememberKeys =
        typeof legacy.rememberKey === 'boolean' ? legacy.rememberKey : true;
      if (rememberKeys && typeof legacy.apiKey === 'string') {
        base.keys.openrouter = legacy.apiKey;
      }
      if (typeof legacy.preferredModel === 'string' && legacy.preferredModel.trim()) {
        base.models.openrouter = legacy.preferredModel.trim();
      }
      base.rememberKeys = rememberKeys;
    }
  } catch {
    // ignore corrupt storage
  }
  return base;
}

export default function App() {
  const [songs, setSongs] = useState<Song[]>(loadSongs);
  const [selectedSongId, setSelectedSongId] = useState<string>(() => loadSongs()[0].id);
  const song = useMemo(
    () => songs.find((s) => s.id === selectedSongId) ?? songs[0],
    [songs, selectedSongId]
  );

  const [settings, setSettings] = useState<PracticeSettings>(loadSettings);
  const [aiPrefs, setAiPrefs] = useState<AiProviderPrefs>(loadAiPrefs);
  const [completedCounts, setCompletedCounts] =
    useState<Record<string, number>>(loadCompletedSongs);
  const [currentIndex, setCurrentIndex] = useState<number>(() =>
    getFirstPlayableIndex(loadSongs()[0])
  );
  const [loop, setLoop] = useState<LoopRange>(() => ({
    enabled: false,
    startMeasure: 1,
    endMeasure: loadSongs()[0].totalMeasures,
  }));
  const [noteStatuses, setNoteStatuses] = useState<Record<string, NoteStatus>>({});
  const [feedback, setFeedback] = useState<FeedbackState>({ kind: 'idle' });
  const [micActive, setMicActive] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const [rmsLevel, setRmsLevel] = useState(0);
  const [latestPitch, setLatestPitch] = useState<PitchReading | null>(null);
  const [isPlayingDemo, setIsPlayingDemo] = useState(false);
  const [isFretboardPopup, setIsFretboardPopup] = useState(false);
  const [isReplaceModalOpen, setIsReplaceModalOpen] = useState(false);
  const [isLogModalOpen, setIsLogModalOpen] = useState(false);
  const [logErrorCount, setLogErrorCount] = useState(0);
  const [replaceNotice, setReplaceNotice] = useState<string | null>(null);
  const [lastSearchReport, setLastSearchReport] = useState<SongGenerationReport | null>(null);
  const [popupPos, setPopupPos] = useState<{ x: number; y: number }>({ x: 24, y: 84 });
  const dragOffsetRef = useRef<{ dx: number; dy: number } | null>(null);

  useEffect(() => {
    installGlobalDiagnosticListeners();
    setLogErrorCount(getDiagnosticCounts().errors);
    return subscribeDiagnosticLogs(() => {
      setLogErrorCount(getDiagnosticCounts().errors);
    });
  }, []);

  // Refs for real-time audio loop without stale closures
  const micEngineRef = useRef<MicrophonePitchEngine | null>(null);
  const settingsRef = useRef(settings);
  const songRef = useRef(song);
  const currentIndexRef = useRef(currentIndex);
  const loopRef = useRef(loop);
  const pitchHistoryRef = useRef<number[]>([]);
  const holdStartRef = useRef<number | null>(null);
  const cooldownUntilRef = useRef<number>(0);
  const demoTimerRef = useRef<number | null>(null);
  const lastUiFrameRef = useRef<number>(0);

  useEffect(() => {
    settingsRef.current = settings;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // ignore storage quota errors
    }
  }, [settings]);

  useEffect(() => {
    try {
      const sanitizedKeys = aiPrefs.rememberKeys
        ? aiPrefs.keys
        : { ...DEFAULT_AI_PREFS.keys };
      localStorage.setItem(
        AI_PREFS_KEY,
        JSON.stringify({
          activeProvider: aiPrefs.activeProvider,
          keys: sanitizedKeys,
          models: aiPrefs.models,
          customBaseUrl: aiPrefs.customBaseUrl,
          rememberKeys: aiPrefs.rememberKeys,
          freeOnlyOnOpenRouter: aiPrefs.freeOnlyOnOpenRouter,
        })
      );
      if (!aiPrefs.rememberKeys) {
        localStorage.removeItem(LEGACY_OPENROUTER_PREFS_KEY);
      }
    } catch {
      // ignore storage quota errors
    }
  }, [aiPrefs]);

  useEffect(() => {
    songRef.current = song;
  }, [song]);

  useEffect(() => {
    currentIndexRef.current = currentIndex;
  }, [currentIndex]);

  useEffect(() => {
    loopRef.current = loop;
  }, [loop]);

  const playableEvents = useMemo(
    () => song.events.filter((e) => !e.isRest),
    [song]
  );

  const matchedCount = useMemo(
    () => playableEvents.filter((e) => noteStatuses[e.id] === 'matched').length,
    [playableEvents, noteStatuses]
  );

  const targetNote = song.events[currentIndex] ?? null;

  const stopDemoPlayback = useCallback(() => {
    if (demoTimerRef.current !== null) {
      window.clearTimeout(demoTimerRef.current);
      demoTimerRef.current = null;
    }
    setIsPlayingDemo(false);
  }, []);

  const advanceCursor = useCallback((markCurrentAs: NoteStatus) => {
    const activeSong = songRef.current;
    const idx = currentIndexRef.current;
    const currentEv = activeSong.events[idx];
    if (currentEv) {
      setNoteStatuses((prev) => ({ ...prev, [currentEv.id]: markCurrentAs }));
    }

    holdStartRef.current = null;
    pitchHistoryRef.current = [];
    cooldownUntilRef.current = performance.now() + ADVANCE_COOLDOWN_MS;

    const activeLoop = loopRef.current;
    const nextIdx = getNextPlayableIndex(activeSong, idx);

    if (activeLoop.enabled) {
      const bounds = getLoopEventBounds(
        activeSong,
        activeLoop.startMeasure,
        activeLoop.endMeasure
      );
      if (nextIdx === -1 || nextIdx > bounds.lastPlayableIdx) {
        // Wrap cleanly back to start of loop and refresh statuses inside loop
        setNoteStatuses((prev) => {
          const updated = { ...prev };
          for (const ev of activeSong.events) {
            if (ev.measure >= bounds.startMeasure && ev.measure <= bounds.endMeasure) {
              delete updated[ev.id];
            }
          }
          return updated;
        });
        setCurrentIndex(bounds.firstPlayableIdx);
        return;
      }
      setCurrentIndex(nextIdx);
      return;
    }

    if (nextIdx === -1) {
      setFeedback({ kind: 'complete' });
      if (markCurrentAs === 'matched') {
        setCompletedCounts((prev) => {
          const updated = {
            ...prev,
            [activeSong.id]: (prev[activeSong.id] ?? 0) + 1,
          };
          try {
            localStorage.setItem(COMPLETED_KEY, JSON.stringify(updated));
          } catch {
            // ignore
          }
          return updated;
        });
      }
    } else {
      setCurrentIndex(nextIdx);
    }
  }, []);

  const evaluatePitchAgainstTarget = useCallback(
    (reading: PitchReading, isInstantPluck = false) => {
      const now = performance.now();
      if (!isInstantPluck && now < cooldownUntilRef.current) return;

      const activeSong = songRef.current;
      const activeSettings = settingsRef.current;
      const ev = activeSong.events[currentIndexRef.current];
      if (!ev || ev.isRest || ev.soundingMidi === undefined) return;

      // Ignore transient octave/overtone glitches using a short median check
      if (!isInstantPluck) {
        pitchHistoryRef.current.push(reading.midi);
        if (pitchHistoryRef.current.length > 4) {
          pitchHistoryRef.current.shift();
        }
        const sorted = [...pitchHistoryRef.current].sort((a, b) => a - b);
        const medianMidi = sorted[Math.floor(sorted.length / 2)];
        if (Math.abs(reading.midi - medianMidi) > 1) {
          return;
        }
      }

      const targetSoundingMidi = ev.soundingMidi;
      let isSamePitchClass = false;
      let semitoneDiff = reading.midi - targetSoundingMidi;

      if (activeSettings.matchMode === 'guitar-8vb') {
        isSamePitchClass = reading.midi === targetSoundingMidi;
      } else {
        const modDiff = ((reading.midi - targetSoundingMidi) % 12 + 12) % 12;
        isSamePitchClass = modDiff === 0;
        if (isSamePitchClass) {
          semitoneDiff = 0;
        }
      }

      if (isSamePitchClass) {
        const absCents = Math.abs(reading.cents);
        if (isInstantPluck || absCents <= activeSettings.centsTolerance) {
          if (isInstantPluck) {
            if (activeSettings.playConfirmationTone) {
              guitarSynth.playMatchedChime();
            }
            setFeedback({
              kind: 'matched',
              detectedLabel: reading.label,
              cents: reading.cents,
            });
            window.setTimeout(() => {
              advanceCursor('matched');
              window.setTimeout(() => {
                setFeedback((f) => (f.kind === 'matched' ? { kind: micActive ? 'listening' : 'idle' } : f));
              }, 260);
            }, 140);
            return;
          }

          if (holdStartRef.current === null) {
            holdStartRef.current = now;
          }
          const elapsed = now - holdStartRef.current;
          const progress = Math.min(1, elapsed / Math.max(40, activeSettings.holdDurationMs));

          if (progress >= 1) {
            if (activeSettings.playConfirmationTone) {
              guitarSynth.playMatchedChime();
            }
            setFeedback({
              kind: 'matched',
              detectedLabel: reading.label,
              cents: reading.cents,
            });
            advanceCursor('matched');
            window.setTimeout(() => {
              setFeedback((prev) =>
                prev.kind === 'matched' ? { kind: 'listening' } : prev
              );
            }, 340);
          } else {
            setFeedback({
              kind: 'holding',
              detectedLabel: reading.label,
              cents: reading.cents,
              progress,
            });
          }
        } else {
          holdStartRef.current = null;
          setFeedback({
            kind: reading.cents > 0 ? 'close-sharp' : 'close-flat',
            detectedLabel: reading.label,
            cents: reading.cents,
          });
        }
      } else {
        holdStartRef.current = null;
        if (activeSettings.playMode === 'wait') {
          setFeedback({
            kind: 'wrong-note',
            detectedLabel: reading.label,
            detectedMidi: reading.midi,
            direction: semitoneDiff > 0 ? 'higher' : 'lower',
          });
        }
      }
    },
    [advanceCursor, micActive]
  );

  const stopMic = useCallback(() => {
    micEngineRef.current?.stop();
    setMicActive(false);
    setRmsLevel(0);
    holdStartRef.current = null;
    pitchHistoryRef.current = [];
    setFeedback((prev) => (prev.kind === 'complete' ? prev : { kind: 'idle' }));
  }, []);

  const startMic = useCallback(async () => {
    setMicError(null);
    stopDemoPlayback();
    if (!micEngineRef.current) {
      micEngineRef.current = new MicrophonePitchEngine();
    }
    try {
      await micEngineRef.current.start(
        (rms, reading) => {
          const now = performance.now();
          // Throttle visual level/pitch state updates smoothly (~20 fps)
          if (now - lastUiFrameRef.current > 45) {
            lastUiFrameRef.current = now;
            setRmsLevel(rms);
            if (reading) {
              setLatestPitch(reading);
            }
          }

          if (reading) {
            evaluatePitchAgainstTarget(reading, false);
          } else if (holdStartRef.current !== null && now - holdStartRef.current > 240) {
            holdStartRef.current = null;
          }
        },
        () => computeDetectionParams(settingsRef.current)
      );
      setMicActive(true);
      setFeedback((prev) => (prev.kind === 'complete' ? prev : { kind: 'listening' }));
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Could not access microphone. Please check browser permissions.';
      setMicError(
        msg.toLowerCase().includes('denied') || msg.toLowerCase().includes('permission')
          ? 'Microphone permission was blocked. Allow mic access in your browser bar, or click notes on the guitar fingerboard below to practice.'
          : msg
      );
      logClient('error', 'microphone', `Microphone start failed: ${msg}`, undefined, { error: err });
      setMicActive(false);
    }
  }, [evaluatePitchAgainstTarget, stopDemoPlayback]);

  // Free-flow auto-advance timer when user toggles Play Mode -> Free Flow
  useEffect(() => {
    if (settings.playMode !== 'free' || !micActive || feedback.kind === 'complete') {
      return;
    }
    const ev = song.events[currentIndex];
    if (!ev) return;
    const msPerBeat = 60000 / Math.max(40, settings.bpm);
    const timer = window.setTimeout(() => {
      advanceCursor('skipped');
    }, Math.max(450, ev.beats * msPerBeat));
    return () => window.clearTimeout(timer);
  }, [settings.playMode, settings.bpm, micActive, currentIndex, song, feedback.kind, advanceCursor]);

  useEffect(() => {
    return () => {
      stopDemoPlayback();
      micEngineRef.current?.stop();
    };
  }, [stopDemoPlayback]);

  const loopBounds = useMemo(
    () => getLoopEventBounds(song, loop.startMeasure, loop.endMeasure),
    [song, loop.startMeasure, loop.endMeasure]
  );

  const loopNoteCount = useMemo(
    () =>
      song.events.filter(
        (ev) =>
          !ev.isRest &&
          ev.measure >= loopBounds.startMeasure &&
          ev.measure <= loopBounds.endMeasure
      ).length,
    [song, loopBounds.startMeasure, loopBounds.endMeasure]
  );

  const handleToggleLoop = useCallback(() => {
    setLoop((prev) => {
      const nextEnabled = !prev.enabled;
      const clampedStart = Math.max(1, Math.min(prev.startMeasure, song.totalMeasures));
      const clampedEnd = Math.max(clampedStart, Math.min(prev.endMeasure, song.totalMeasures));
      if (nextEnabled) {
        const bounds = getLoopEventBounds(song, clampedStart, clampedEnd);
        const cur = currentIndexRef.current;
        if (cur < bounds.firstPlayableIdx || cur > bounds.lastPlayableIdx) {
          setCurrentIndex(bounds.firstPlayableIdx);
        }
        setFeedback((f) => (f.kind === 'complete' ? (micActive ? { kind: 'listening' } : { kind: 'idle' }) : f));
      }
      return {
        enabled: nextEnabled,
        startMeasure: clampedStart,
        endMeasure: clampedEnd,
      };
    });
  }, [song, micActive]);

  const handleLoopStartChange = useCallback(
    (measure: number) => {
      const clamped = Math.max(1, Math.min(measure, song.totalMeasures));
      setLoop((prev) => {
        const nextEnd = Math.max(clamped, prev.endMeasure);
        const bounds = getLoopEventBounds(song, clamped, nextEnd);
        if (prev.enabled && currentIndexRef.current < bounds.firstPlayableIdx) {
          setCurrentIndex(bounds.firstPlayableIdx);
        }
        return { ...prev, startMeasure: clamped, endMeasure: nextEnd };
      });
    },
    [song]
  );

  const handleLoopEndChange = useCallback(
    (measure: number) => {
      const clamped = Math.max(1, Math.min(measure, song.totalMeasures));
      setLoop((prev) => {
        const nextStart = Math.min(prev.startMeasure, clamped);
        const bounds = getLoopEventBounds(song, nextStart, clamped);
        if (prev.enabled && currentIndexRef.current > bounds.lastPlayableIdx) {
          setCurrentIndex(bounds.firstPlayableIdx);
        }
        return { ...prev, startMeasure: nextStart, endMeasure: clamped };
      });
    },
    [song]
  );

  const handleLoopCurrentMeasure = useCallback(() => {
    const activeEv = song.events[currentIndexRef.current];
    const m = activeEv ? activeEv.measure : 1;
    const bounds = getLoopEventBounds(song, m, m);
    setLoop({ enabled: true, startMeasure: m, endMeasure: m });
    setCurrentIndex(bounds.firstPlayableIdx);
    setFeedback(micActive ? { kind: 'listening' } : { kind: 'idle' });
  }, [song, micActive]);

  const handleClearLoop = useCallback(() => {
    setLoop({ enabled: false, startMeasure: 1, endMeasure: song.totalMeasures });
  }, [song.totalMeasures]);

  const handleReset = useCallback(() => {
    stopDemoPlayback();
    if (loopRef.current.enabled) {
      const bounds = getLoopEventBounds(
        song,
        loopRef.current.startMeasure,
        loopRef.current.endMeasure
      );
      setNoteStatuses((prev) => {
        const updated = { ...prev };
        for (const ev of song.events) {
          if (ev.measure >= bounds.startMeasure && ev.measure <= bounds.endMeasure) {
            delete updated[ev.id];
          }
        }
        return updated;
      });
      setCurrentIndex(bounds.firstPlayableIdx);
    } else {
      setNoteStatuses({});
      setCurrentIndex(getFirstPlayableIndex(song));
    }
    holdStartRef.current = null;
    pitchHistoryRef.current = [];
    setLatestPitch(null);
    setFeedback(micActive ? { kind: 'listening' } : { kind: 'idle' });
  }, [song, micActive, stopDemoPlayback]);

  const handleSongChange = (newSongId: string) => {
    stopDemoPlayback();
    const nextSong = songs.find((s) => s.id === newSongId);
    if (!nextSong) return;
    setSelectedSongId(newSongId);
    setLoop({ enabled: false, startMeasure: 1, endMeasure: nextSong.totalMeasures });
    setNoteStatuses({});
    setCurrentIndex(getFirstPlayableIndex(nextSong));
    setSettings((prev) => ({ ...prev, bpm: nextSong.defaultBpm }));
    holdStartRef.current = null;
    pitchHistoryRef.current = [];
    setFeedback(micActive ? { kind: 'listening' } : { kind: 'idle' });
  };

  const handleReplaceSong = (
    targetSongId: string,
    newSong: Song,
    report: SongGenerationReport
  ) => {
    stopDemoPlayback();
    setSongs((prev) => {
      // Never delete or overwrite built-in songs; save custom replacements separately
      const isReplacingCustom =
        targetSongId !== 'add-new' && !BUILT_IN_SONG_IDS.has(targetSongId);
      const existingCustom = prev.filter((s) => !BUILT_IN_SONG_IDS.has(s.id));
      const updatedCustom = isReplacingCustom
        ? existingCustom.map((s) => (s.id === targetSongId ? newSong : s))
        : [...existingCustom, newSong];
      try {
        localStorage.setItem(SONGS_KEY, JSON.stringify(updatedCustom));
      } catch {
        // ignore storage quota errors
      }
      return [...SONGS, ...updatedCustom];
    });
    setSelectedSongId(newSong.id);
    setLoop({ enabled: false, startMeasure: 1, endMeasure: newSong.totalMeasures });
    setNoteStatuses({});
    setCurrentIndex(getFirstPlayableIndex(newSong));
    setSettings((prev) => ({ ...prev, bpm: newSong.defaultBpm }));
    holdStartRef.current = null;
    pitchHistoryRef.current = [];
    setLatestPitch(null);
    setFeedback(micActive ? { kind: 'listening' } : { kind: 'idle' });
    setLastSearchReport(report);
    setReplaceNotice(null);
  };

  const handleRestoreDefaultSongs = () => {
    stopDemoPlayback();
    setSongs(SONGS);
    try {
      localStorage.removeItem(SONGS_KEY);
    } catch {
      // ignore
    }
    setSelectedSongId(SONGS[0].id);
    setLoop({ enabled: false, startMeasure: 1, endMeasure: SONGS[0].totalMeasures });
    setNoteStatuses({});
    setCurrentIndex(getFirstPlayableIndex(SONGS[0]));
    setSettings((prev) => ({ ...prev, bpm: SONGS[0].defaultBpm }));
    setFeedback(micActive ? { kind: 'listening' } : { kind: 'idle' });
    setReplaceNotice('Removed custom songs. All built-in songs are ready to play.');
  };

  const customSongs = useMemo(
    () => songs.filter((s) => !BUILT_IN_SONG_IDS.has(s.id)),
    [songs]
  );
  const hasCustomSongs = customSongs.length > 0;

  const handleHearTarget = useCallback(() => {
    if (!targetNote || targetNote.isRest || targetNote.soundingMidi === undefined) return;
    const secPerBeat = 60 / Math.max(40, settings.bpm);
    guitarSynth.playMidi(
      targetNote.soundingMidi,
      Math.max(0.85, targetNote.beats * secPerBeat * 1.15)
    );
  }, [targetNote, settings.bpm]);

  const handleToggleDemoPlay = useCallback(() => {
    if (isPlayingDemo) {
      stopDemoPlayback();
      return;
    }
    if (micActive) stopMic();
    setIsPlayingDemo(true);
    setFeedback({ kind: 'idle' });

    const activeLoop = loopRef.current;
    let startIdx =
      feedback.kind === 'complete' ? getFirstPlayableIndex(song) : currentIndex;

    if (activeLoop.enabled) {
      const bounds = getLoopEventBounds(
        song,
        activeLoop.startMeasure,
        activeLoop.endMeasure
      );
      if (startIdx < bounds.startEventIdx || startIdx > bounds.endEventIdx) {
        startIdx = bounds.startEventIdx;
      }
    }

    const stepEvent = (idx: number) => {
      const activeSong = songRef.current;
      const ev = activeSong.events[idx];
      if (!ev) {
        setIsPlayingDemo(false);
        return;
      }
      setCurrentIndex(idx);
      const msPerBeat = 60000 / Math.max(40, settingsRef.current.bpm);
      const durMs = ev.beats * msPerBeat;

      if (!ev.isRest && ev.soundingMidi !== undefined) {
        guitarSynth.playMidi(ev.soundingMidi, Math.max(0.45, (durMs / 1000) * 1.05));
      }

      const curLoop = loopRef.current;
      let nextIdx = idx + 1;
      if (curLoop.enabled) {
        const bounds = getLoopEventBounds(
          activeSong,
          curLoop.startMeasure,
          curLoop.endMeasure
        );
        if (nextIdx > bounds.endEventIdx) {
          nextIdx = bounds.startEventIdx;
        }
      }

      if (nextIdx >= 0 && nextIdx < activeSong.events.length) {
        demoTimerRef.current = window.setTimeout(() => stepEvent(nextIdx), durMs);
      } else {
        demoTimerRef.current = window.setTimeout(() => {
          setIsPlayingDemo(false);
        }, durMs);
      }
    };

    stepEvent(startIdx);
  }, [isPlayingDemo, stopDemoPlayback, micActive, stopMic, feedback.kind, song, currentIndex]);

  const handleSelectNote = (index: number) => {
    stopDemoPlayback();
    const ev = song.events[index];
    if (!ev || ev.isRest) return;
    setCurrentIndex(index);
    holdStartRef.current = null;
    pitchHistoryRef.current = [];
    setFeedback(micActive ? { kind: 'listening' } : { kind: 'idle' });
    if (ev.soundingMidi !== undefined) {
      guitarSynth.playMidi(ev.soundingMidi, 1.1);
    }
  };

  const handlePluckFretboard = (soundingMidi: number) => {
    guitarSynth.playMidi(soundingMidi, 1.25);
    if (feedback.kind === 'complete') return;

    const fakeReading: PitchReading = {
      frequency: 440 * Math.pow(2, (soundingMidi - 69) / 12),
      rms: 0.25,
      clarity: 1,
      midi: soundingMidi,
      noteName: midiToNoteLabel(soundingMidi).replace(/\d+$/, ''),
      octave: Math.floor(soundingMidi / 12) - 1,
      label: midiToNoteLabel(soundingMidi),
      cents: 0,
      timestamp: performance.now(),
    };
    setLatestPitch(fakeReading);
    evaluatePitchAgainstTarget(fakeReading, true);
  };

  const handlePrev = useCallback(() => {
    stopDemoPlayback();
    const prevIdx = getPrevPlayableIndex(song, currentIndex);
    if (prevIdx !== -1) {
      setCurrentIndex(prevIdx);
      setFeedback(micActive ? { kind: 'listening' } : { kind: 'idle' });
    }
  }, [song, currentIndex, micActive, stopDemoPlayback]);

  const handleSkip = useCallback(() => {
    stopDemoPlayback();
    advanceCursor('skipped');
    setFeedback((prev) =>
      prev.kind === 'complete' ? prev : micActive ? { kind: 'listening' } : { kind: 'idle' }
    );
  }, [advanceCursor, micActive, stopDemoPlayback]);

  // Keyboard shortcuts for hands-free desk practice
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        handleHearTarget();
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        handleSkip();
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        handlePrev();
      } else if (e.key === 'r' || e.key === 'R') {
        handleReset();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleHearTarget, handleSkip, handlePrev, handleReset]);

  const toggleSetting = (key: keyof PracticeSettings) => {
    setSettings((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handlePopupPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button, input')) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragOffsetRef.current = {
      dx: e.clientX - popupPos.x,
      dy: e.clientY - popupPos.y,
    };
  };

  const handlePopupPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragOffsetRef.current) return;
    const maxX = Math.max(12, window.innerWidth - 260);
    const maxY = Math.max(12, window.innerHeight - 160);
    setPopupPos({
      x: Math.max(12, Math.min(maxX, e.clientX - dragOffsetRef.current.dx)),
      y: Math.max(12, Math.min(maxY, e.clientY - dragOffsetRef.current.dy)),
    });
  };

  const handlePopupPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragOffsetRef.current) {
      dragOffsetRef.current = null;
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    }
  };

  const toggleFretboardPopup = () => {
    setIsFretboardPopup((prev) => {
      if (!prev && typeof window !== 'undefined') {
        const defaultWidth = Math.min(window.innerWidth - 48, 860 * settings.fretboardScale + 32);
        setPopupPos({
          x: Math.max(16, Math.round((window.innerWidth - defaultWidth) / 2)),
          y: Math.max(76, Math.round(window.innerHeight - 360)),
        });
      }
      return !prev;
    });
  };

  const effectiveDetection = useMemo(
    () => computeDetectionParams(settings),
    [settings.micSensitivity, settings.sensitivityScale]
  );

  const progressPct =
    playableEvents.length > 0
      ? Math.round((matchedCount / playableEvents.length) * 100)
      : 0;

  return (
    <div className="min-h-screen bg-[#F8F7F4] text-[#1C1917] flex flex-col">
      {/* Strict 3-zone Top Bar Contract */}
      <header className="w-full border-b border-[#E5E2DC] bg-[#F8F7F4]/95 sticky top-0 z-30 backdrop-blur-sm">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#sheet-music"
            className="font-serif text-xl font-semibold tracking-tight text-[#1C1917] whitespace-nowrap shrink-0"
          >
            Corda Note
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#57534E]">
            <a
              href="#sheet-music"
              className="hover:text-[#1C1917] transition-colors whitespace-nowrap shrink-0"
            >
              Sheet Music
            </a>
            <a
              href="#guitar-map"
              className="hover:text-[#1C1917] transition-colors whitespace-nowrap shrink-0"
            >
              Guitar Map
            </a>
            <a
              href="#practice-tips"
              className="hover:text-[#1C1917] transition-colors whitespace-nowrap shrink-0"
            >
              Practice Tips
            </a>
          </nav>

          <button
            type="button"
            onClick={micActive ? stopMic : startMic}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              micActive
                ? 'bg-[#B91C1C] text-white hover:bg-[#991B1B]'
                : 'bg-[#0F6B4E] text-white hover:bg-[#0B543D]'
            }`}
          >
            {micActive ? (
              <>
                <MicOff className="w-3.5 h-3.5" />
                Stop Mic
              </>
            ) : (
              <>
                <Mic className="w-3.5 h-3.5" />
                Start Mic
              </>
            )}
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-[1200px] w-full mx-auto px-4 sm:px-6 py-8 space-y-10">
        {/* Song Header & Selector */}
        <section id="sheet-music" className="space-y-5 scroll-mt-20">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <h1 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight text-[#1C1917] [text-wrap:balance]">
                {song.title}
              </h1>
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-[#57534E]">
                <span>{song.composer}</span>
                <span aria-hidden="true">·</span>
                <span>{song.keySignature}</span>
                <span aria-hidden="true">·</span>
                <span>
                  {song.timeSignature.beatsPerMeasure}/{song.timeSignature.beatUnit} time
                </span>
                <span aria-hidden="true">·</span>
                <span>{song.difficulty}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono text-xs tabular-nums text-[#1C1917]">
                  {matchedCount}/{playableEvents.length} notes ({progressPct}%)
                </span>
                {(completedCounts[song.id] ?? 0) > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#0F6B4E] font-medium tabular-nums">
                      Completed {completedCounts[song.id]}×
                    </span>
                  </>
                )}
              </div>
            </div>

            {/* Interactive Song Switcher + Replace Song + Logs */}
            <div className="flex flex-wrap items-center gap-2 self-start lg:self-auto">
              <div className="flex items-center gap-1.5">
                <label htmlFor="song-picker" className="sr-only">
                  Select song
                </label>
                <select
                  id="song-picker"
                  value={song.id}
                  onChange={(e) => handleSongChange(e.target.value)}
                  className="px-3 py-2 text-xs font-semibold rounded-lg border border-[#D6D3CD] bg-white text-[#1C1917] hover:bg-[#F8F7F4] focus:outline-none focus:ring-2 focus:ring-[#0F6B4E]/30 focus:border-[#0F6B4E] cursor-pointer max-w-[260px]"
                >
                  <optgroup label="Built-in songs">
                    {SONGS.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.title}
                      </option>
                    ))}
                  </optgroup>
                  {customSongs.length > 0 && (
                    <optgroup label="Custom songs">
                      {customSongs.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.title}
                        </option>
                      ))}
                    </optgroup>
                  )}
                </select>
              </div>
              <button
                type="button"
                onClick={() => setIsReplaceModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-[#D6D3CD] bg-white text-[#1C1917] hover:bg-[#F3F1EC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Add / replace song
              </button>
              <button
                type="button"
                onClick={() => {
                  const el = document.getElementById('diagnostic-log');
                  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  else setIsLogModalOpen(true);
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  logErrorCount > 0
                    ? 'border-[#FECACA] bg-[#FEF2F2] text-[#991B1B] hover:bg-[#FEE2E2]'
                    : 'border-[#D6D3CD] bg-white text-[#1C1917] hover:bg-[#F3F1EC]'
                }`}
              >
                <ScrollText className="w-3.5 h-3.5" />
                Logs{logErrorCount > 0 ? ` (${logErrorCount})` : ''}
              </button>
              {hasCustomSongs && (
                <button
                  type="button"
                  onClick={handleRestoreDefaultSongs}
                  className="text-xs text-[#57534E] hover:text-[#1C1917] underline underline-offset-2 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Clear custom
                </button>
              )}
            </div>
          </div>

          {lastSearchReport && (
            <SongSearchReportPanel
              report={lastSearchReport}
              onOpenFullLogs={() => setIsLogModalOpen(true)}
              onDismiss={() => setLastSearchReport(null)}
            />
          )}

          {replaceNotice && (
            <div className="flex items-center justify-between gap-3 py-2 px-3.5 rounded-lg bg-[#0F6B4E]/10 text-[#0F6B4E] text-xs font-medium">
              <span>{replaceNotice}</span>
              <button
                type="button"
                onClick={() => setReplaceNotice(null)}
                aria-label="Dismiss notice"
                className="p-0.5 rounded hover:bg-[#0F6B4E]/10 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Primary Engraved Sheet Music Surface */}
          <div className="bg-white border border-[#E5E2DC] rounded-2xl p-4 sm:p-6 shadow-[0_1px_2px_rgba(28,25,23,0.04)]">
            {/* Compact inline transport & notation layer toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-4 pb-5 mb-5 border-b border-[#EFECE6]">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleToggleDemoPlay}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isPlayingDemo
                      ? 'bg-[#1D4ED8] text-white hover:bg-[#1E40AF]'
                      : 'bg-[#1C1917] text-white hover:bg-[#292524]'
                  }`}
                >
                  {isPlayingDemo ? (
                    <>
                      <Square className="w-3.5 h-3.5 fill-current" />
                      Stop
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5 fill-current" />
                      Listen
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleHearTarget}
                  disabled={!targetNote || targetNote.isRest}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-[#E5E2DC] text-[#1C1917] hover:bg-[#F8F7F4] disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  Hear note
                </button>

                <div className="h-5 w-px bg-[#E5E2DC] mx-1 hidden sm:block" />

                <button
                  type="button"
                  onClick={handlePrev}
                  aria-label="Previous note"
                  className="p-2 rounded-lg border border-[#E5E2DC] text-[#44403C] hover:bg-[#F8F7F4] transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleSkip}
                  aria-label="Skip to next note"
                  className="inline-flex items-center gap-1 px-2.5 py-2 text-xs font-medium rounded-lg border border-[#E5E2DC] text-[#44403C] hover:bg-[#F8F7F4] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <SkipForward className="w-3.5 h-3.5" />
                  Skip
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  aria-label="Restart song"
                  className="p-2 rounded-lg border border-[#E5E2DC] text-[#44403C] hover:bg-[#F8F7F4] transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>

              {/* View switcher (Staff / Tabs / Both) + layer toggles + Fretboard popup */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1 p-1 bg-[#ECEAE4] rounded-lg">
                  {(
                    [
                      ['staff', 'Staff'],
                      ['tabs', 'Tabs'],
                      ['both', 'Both'],
                    ] as const
                  ).map(([mode, label]) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setSettings((s) => ({ ...s, notationView: mode }))}
                      className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        settings.notationView === mode
                          ? 'bg-white text-[#1C1917] shadow-sm'
                          : 'text-[#57534E] hover:text-[#1C1917]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F3F1EC] rounded-lg">
                  {(
                    [
                      ['showNoteNames', 'Notes'],
                      ['showSolfege', 'Solfège'],
                      ['showLyrics', 'Lyrics'],
                      ['showStringHints', settings.notationView === 'tabs' ? 'Fingers' : 'String·Fret'],
                    ] as const
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => toggleSetting(key)}
                      className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        settings[key]
                          ? 'bg-white text-[#1C1917] shadow-sm'
                          : 'text-[#78716C] hover:text-[#1C1917]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={toggleFretboardPopup}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isFretboardPopup
                      ? 'border-[#0F6B4E] bg-[#0F6B4E]/10 text-[#0F6B4E]'
                      : 'border-[#E5E2DC] bg-white text-[#44403C] hover:bg-[#F8F7F4]'
                  }`}
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                  Fretboard
                </button>
              </div>
            </div>

            {/* Compact measure loop selector */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-4 border-b border-[#EFECE6]">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleToggleLoop}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    loop.enabled
                      ? 'border-[#0F6B4E] bg-[#0F6B4E] text-white hover:bg-[#0B543D]'
                      : 'border-[#E5E2DC] bg-white text-[#44403C] hover:bg-[#F8F7F4]'
                  }`}
                >
                  <Repeat className="w-3.5 h-3.5" />
                  {loop.enabled ? 'Loop on' : 'Loop'}
                </button>

                <div className="flex items-center gap-1.5 text-xs text-[#57534E]">
                  <label htmlFor="loop-from" className="font-medium">
                    From
                  </label>
                  <select
                    id="loop-from"
                    value={loopBounds.startMeasure}
                    onChange={(e) => handleLoopStartChange(Number(e.target.value))}
                    className="px-2 py-1 text-xs font-mono font-semibold rounded-md border border-[#D6D3CD] bg-white text-[#1C1917] focus:outline-none focus:ring-2 focus:ring-[#0F6B4E]/30 focus:border-[#0F6B4E] cursor-pointer"
                  >
                    {Array.from({ length: song.totalMeasures }, (_, i) => i + 1).map((m) => (
                      <option key={m} value={m}>
                        m.{m}
                      </option>
                    ))}
                  </select>
                  <label htmlFor="loop-to" className="font-medium">
                    to
                  </label>
                  <select
                    id="loop-to"
                    value={loopBounds.endMeasure}
                    onChange={(e) => handleLoopEndChange(Number(e.target.value))}
                    className="px-2 py-1 text-xs font-mono font-semibold rounded-md border border-[#D6D3CD] bg-white text-[#1C1917] focus:outline-none focus:ring-2 focus:ring-[#0F6B4E]/30 focus:border-[#0F6B4E] cursor-pointer"
                  >
                    {Array.from({ length: song.totalMeasures }, (_, i) => i + 1).map((m) => (
                      <option key={m} value={m}>
                        m.{m}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  onClick={handleLoopCurrentMeasure}
                  className="px-2.5 py-1 text-xs font-medium rounded-md border border-[#E5E2DC] bg-[#FBFAF7] text-[#44403C] hover:bg-[#EFECE6] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  This bar
                </button>

                {loop.enabled && (
                  <button
                    type="button"
                    onClick={handleClearLoop}
                    className="text-xs text-[#57534E] hover:text-[#1C1917] underline underline-offset-2 whitespace-nowrap shrink-0 cursor-pointer ml-1"
                  >
                    Clear
                  </button>
                )}
              </div>

              <span className="text-xs text-[#78716C] font-mono tabular-nums">
                {loop.enabled
                  ? `Repeating m.${loopBounds.startMeasure}–m.${loopBounds.endMeasure} (${loopNoteCount} note${loopNoteCount === 1 ? '' : 's'})`
                  : `${song.totalMeasures} measures`}
              </span>
            </div>

            {/* Progress bar across entire piece */}
            <div className="mb-5 h-1 w-full bg-[#EFECE6] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#0F6B4E] transition-[width] duration-200"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            {/* Notation stage: 5-line Staff, 6-line Guitar Tabs, or Both stacked */}
            {settings.notationView === 'tabs' ? (
              <GuitarTabView
                song={song}
                currentIndex={currentIndex}
                noteStatuses={noteStatuses}
                feedback={feedback}
                settings={settings}
                detectedMidi={latestPitch?.midi ?? null}
                onSelectNote={handleSelectNote}
                loopRange={loop}
              />
            ) : (
              <SheetMusicStaff
                song={song}
                currentIndex={currentIndex}
                noteStatuses={noteStatuses}
                feedback={feedback}
                settings={settings}
                detectedMidi={latestPitch?.midi ?? null}
                onSelectNote={handleSelectNote}
                showStackedTabs={settings.notationView === 'both'}
                loopRange={loop}
              />
            )}

            <p className="mt-4 text-xs text-[#78716C]">
              {settings.notationView === 'tabs'
                ? 'Numbers show the exact fret to press on each string (0 = open string) · Click any fret to jump directly there'
                : settings.notationView === 'both'
                ? '5-line treble clef paired with synchronized 6-line guitar tablature below · Click any note or fret to jump directly there'
                : 'Blue diamond marks the active play cursor · Click any note to jump directly there · Guitar clef shows '}
              {settings.notationView === 'staff' && (
                <>
                  <span className="italic font-serif">8</span> beneath (sounds one octave lower than written)
                </>
              )}
            </p>
          </div>
        </section>

        {/* Two-Zone Coaching & Practice Control Section */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-2 border-t border-[#E5E2DC]">
          <div className="lg:col-span-7 pt-4">
            <PitchCoachPanel
              targetNote={targetNote}
              micActive={micActive}
              micError={micError}
              rmsLevel={rmsLevel}
              latestPitch={latestPitch}
              feedback={feedback}
              centsTolerance={settings.centsTolerance}
              effectiveRmsThreshold={effectiveDetection.rmsThreshold}
              onStartMic={startMic}
              onHearTarget={handleHearTarget}
              onReset={handleReset}
            />
          </div>

          <div className="lg:col-span-5 pt-4 lg:border-l lg:border-[#E5E2DC] lg:pl-8 space-y-5">
            <div>
              <h2 className="font-serif text-lg font-semibold text-[#1C1917]">
                Practice Settings
              </h2>
              <p className="text-xs text-[#78716C] mt-0.5">
                Adjust how the play cursor listens and waits for your guitar.
              </p>
            </div>

            {/* Cursor Mode */}
            <div className="space-y-2">
              <span className="text-xs font-medium text-[#57534E]">Cursor progression</span>
              <div className="grid grid-cols-2 gap-1 p-1 bg-[#ECEAE4] rounded-lg">
                <button
                  type="button"
                  onClick={() => setSettings((s) => ({ ...s, playMode: 'wait' }))}
                  className={`py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                    settings.playMode === 'wait'
                      ? 'bg-white text-[#1C1917] shadow-sm'
                      : 'text-[#57534E] hover:text-[#1C1917]'
                  }`}
                >
                  Wait for note
                </button>
                <button
                  type="button"
                  onClick={() => setSettings((s) => ({ ...s, playMode: 'free' }))}
                  className={`py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                    settings.playMode === 'free'
                      ? 'bg-white text-[#1C1917] shadow-sm'
                      : 'text-[#57534E] hover:text-[#1C1917]'
                  }`}
                >
                  Steady tempo
                </button>
              </div>
            </div>

            {/* Octave Matching */}
            <div className="space-y-2">
              <span className="text-xs font-medium text-[#57534E]">Pitch matching</span>
              <div className="grid grid-cols-2 gap-1 p-1 bg-[#ECEAE4] rounded-lg">
                <button
                  type="button"
                  onClick={() => setSettings((s) => ({ ...s, matchMode: 'guitar-8vb' }))}
                  className={`py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                    settings.matchMode === 'guitar-8vb'
                      ? 'bg-white text-[#1C1917] shadow-sm'
                      : 'text-[#57534E] hover:text-[#1C1917]'
                  }`}
                >
                  Guitar (8vb exact)
                </button>
                <button
                  type="button"
                  onClick={() => setSettings((s) => ({ ...s, matchMode: 'any-octave' }))}
                  className={`py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                    settings.matchMode === 'any-octave'
                      ? 'bg-white text-[#1C1917] shadow-sm'
                      : 'text-[#57534E] hover:text-[#1C1917]'
                  }`}
                >
                  Any octave
                </button>
              </div>
            </div>

            {/* Sliders with explicit numeric values & units */}
            <div className="space-y-4">
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <label htmlFor="bpm-slider" className="font-medium text-[#57534E]">
                    Listening tempo
                  </label>
                  <span className="font-mono tabular-nums text-[#1C1917]">
                    {settings.bpm} BPM
                  </span>
                </div>
                <input
                  id="bpm-slider"
                  type="range"
                  min={48}
                  max={136}
                  step={2}
                  value={settings.bpm}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, bpm: Number(e.target.value) }))
                  }
                  className="studio-slider w-full"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <label htmlFor="tol-slider" className="font-medium text-[#57534E]">
                    Tuning tolerance
                  </label>
                  <span className="font-mono tabular-nums text-[#1C1917]">
                    ±{settings.centsTolerance} cents
                  </span>
                </div>
                <input
                  id="tol-slider"
                  type="range"
                  min={15}
                  max={50}
                  step={1}
                  value={settings.centsTolerance}
                  onChange={(e) =>
                    setSettings((s) => ({
                      ...s,
                      centsTolerance: Number(e.target.value),
                    }))
                  }
                  className="studio-slider w-full"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <label htmlFor="sens-scale-slider" className="font-medium text-[#57534E]">
                    Detection sensitivity scale
                  </label>
                  <span className="font-mono tabular-nums text-[#1C1917]">
                    {settings.sensitivityScale.toFixed(1)}× ·{' '}
                    {settings.sensitivityScale >= 1.8
                      ? 'High'
                      : settings.sensitivityScale <= 0.75
                      ? 'Strict'
                      : 'Balanced'}
                  </span>
                </div>
                <input
                  id="sens-scale-slider"
                  type="range"
                  min={0.4}
                  max={3.0}
                  step={0.1}
                  value={settings.sensitivityScale}
                  onChange={(e) =>
                    setSettings((s) => ({
                      ...s,
                      sensitivityScale: Number(e.target.value),
                    }))
                  }
                  className="studio-slider w-full"
                />
                <div className="flex justify-between text-[11px] font-mono tabular-nums text-[#78716C]">
                  <span>Gate {(effectiveDetection.rmsThreshold * 1000).toFixed(1)} mRMS</span>
                  <span>Clarity ≥ {Math.round((1 - effectiveDetection.yinThreshold) * 100)}%</span>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <label htmlFor="sens-slider" className="font-medium text-[#57534E]">
                    Base noise gate
                  </label>
                  <span className="font-mono tabular-nums text-[#1C1917]">
                    {Math.round(settings.micSensitivity * 1000)} mRMS
                  </span>
                </div>
                <input
                  id="sens-slider"
                  type="range"
                  min={0.005}
                  max={0.055}
                  step={0.002}
                  value={settings.micSensitivity}
                  onChange={(e) =>
                    setSettings((s) => ({
                      ...s,
                      micSensitivity: Number(e.target.value),
                    }))
                  }
                  className="studio-slider w-full"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <label htmlFor="hold-slider" className="font-medium text-[#57534E]">
                    Note hold time
                  </label>
                  <span className="font-mono tabular-nums text-[#1C1917]">
                    {settings.holdDurationMs} ms
                  </span>
                </div>
                <input
                  id="hold-slider"
                  type="range"
                  min={50}
                  max={260}
                  step={5}
                  value={settings.holdDurationMs}
                  onChange={(e) =>
                    setSettings((s) => ({
                      ...s,
                      holdDurationMs: Number(e.target.value),
                    }))
                  }
                  className="studio-slider w-full"
                />
              </div>
            </div>

            <label className="flex items-center justify-between pt-1 cursor-pointer select-none">
              <span className="text-xs font-medium text-[#57534E]">
                Play soft chime when a note matches
              </span>
              <input
                type="checkbox"
                checked={settings.playConfirmationTone}
                onChange={() => toggleSetting('playConfirmationTone')}
                className="accent-[#0F6B4E] w-4 h-4 cursor-pointer"
              />
            </label>
          </div>
        </section>

        {/* Interactive Classical Guitar Neck */}
        <section
          id="guitar-map"
          className="pt-8 border-t border-[#E5E2DC] scroll-mt-20"
        >
          {isFretboardPopup ? (
            <div className="flex flex-wrap items-center justify-between gap-3 py-4 px-5 rounded-xl border border-dashed border-[#D6D3CD] bg-[#FBFAF7] text-sm text-[#57534E]">
              <span>Classical guitar fingerboard is open in a floating popup window.</span>
              <button
                type="button"
                onClick={toggleFretboardPopup}
                className="px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-white border border-[#D6D3CD] text-[#1C1917] hover:bg-[#F3F1EC] transition-colors cursor-pointer"
              >
                Dock back here
              </button>
            </div>
          ) : (
            <GuitarFretboard
              targetNote={targetNote}
              detectedMidi={latestPitch?.midi ?? null}
              isWrongNote={feedback.kind === 'wrong-note'}
              onPluckPosition={(midi) => handlePluckFretboard(midi)}
              scale={settings.fretboardScale}
              onScaleChange={(fretboardScale) =>
                setSettings((s) => ({ ...s, fretboardScale }))
              }
              onTogglePopup={toggleFretboardPopup}
            />
          )}
        </section>

        {/* Floating Draggable & Resizable Guitar Fingerboard Popup */}
        {isFretboardPopup && (
          <div
            style={{
              left: `${popupPos.x}px`,
              top: `${popupPos.y}px`,
              maxWidth: 'calc(100vw - 24px)',
            }}
            className="fixed z-50 bg-white border border-[#D6D3CD] rounded-2xl shadow-2xl overflow-hidden"
            role="dialog"
            aria-label="Floating classical guitar fingerboard"
          >
            <div
              onPointerDown={handlePopupPointerDown}
              onPointerMove={handlePopupPointerMove}
              onPointerUp={handlePopupPointerUp}
              onPointerCancel={handlePopupPointerUp}
              className="flex items-center justify-between gap-4 px-4 py-2.5 bg-[#F8F7F4] border-b border-[#E5E2DC] cursor-grab active:cursor-grabbing select-none touch-none"
            >
              <div className="flex items-center gap-2 text-xs font-semibold text-[#1C1917]">
                <GripHorizontal className="w-4 h-4 text-[#78716C]" />
                <span>Guitar Fingerboard</span>
                <span className="font-normal text-[#78716C] hidden sm:inline">
                  · Drag to move
                </span>
              </div>
              <button
                type="button"
                onClick={() => setIsFretboardPopup(false)}
                aria-label="Close popup and dock fingerboard"
                className="p-1 rounded-md text-[#57534E] hover:text-[#1C1917] hover:bg-[#ECEAE4] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 max-h-[70vh] overflow-auto">
              <GuitarFretboard
                targetNote={targetNote}
                detectedMidi={latestPitch?.midi ?? null}
                isWrongNote={feedback.kind === 'wrong-note'}
                onPluckPosition={(midi) => handlePluckFretboard(midi)}
                scale={settings.fretboardScale}
                onScaleChange={(fretboardScale) =>
                  setSettings((s) => ({ ...s, fretboardScale }))
                }
                isPopup
                onTogglePopup={toggleFretboardPopup}
              />
            </div>
          </div>
        )}

        {/* Classical Guitar Practice Tips */}
        <section
          id="practice-tips"
          className="pt-8 border-t border-[#E5E2DC] grid grid-cols-1 md:grid-cols-3 gap-8 scroll-mt-20"
        >
          <div className="space-y-1.5">
            <h3 className="font-serif text-base font-semibold text-[#1C1917]">
              01. Clean nylon tone
            </h3>
            <p className="text-sm text-[#57534E] leading-relaxed">
              {song.practiceTip}
            </p>
          </div>
          <div className="space-y-1.5">
            <h3 className="font-serif text-base font-semibold text-[#1C1917]">
              02. Reading guitar sheet music
            </h3>
            <p className="text-sm text-[#57534E] leading-relaxed">
              Classical guitar music is written in treble clef one octave higher than it sounds (shown by the small <span className="italic">8</span> below the clef). Switch to Any octave if you hum or test with a piano.
            </p>
          </div>
          <div className="space-y-1.5">
            <h3 className="font-serif text-base font-semibold text-[#1C1917]">
              03. Quiet-room microphone tips
            </h3>
            <p className="text-sm text-[#57534E] leading-relaxed">
              Seat your device near the soundhole and raise the noise gate slightly if fan noise flickers the needle. Use Space to hear the note or arrow keys to step freely.
            </p>
          </div>
        </section>

        {/* Inline Full Diagnostic Log (accessible directly outside any popup) */}
        <section
          id="diagnostic-log"
          className="pt-8 border-t border-[#E5E2DC] scroll-mt-20"
        >
          <div className="max-h-[560px] flex">
            <DiagnosticLogPanel
              compact
              initialTab={logErrorCount > 0 ? 'errors' : 'all'}
              onPopOut={() => setIsLogModalOpen(true)}
            />
          </div>
        </section>
      </main>

      <footer className="border-t border-[#E5E2DC] mt-10">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-6 flex flex-wrap items-center justify-between gap-4 text-xs text-[#78716C]">
          <span>Corda Note · Classical guitar sheet music &amp; real-time pitch coaching</span>
          <div className="flex flex-wrap items-center gap-4">
            <span>Shortcuts: Space hear note · ←/→ step cursor · R restart</span>
            <button
              type="button"
              onClick={() => setIsLogModalOpen(true)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                logErrorCount > 0
                  ? 'border-[#FECACA] bg-[#FEF2F2] text-[#991B1B] font-medium hover:bg-[#FEE2E2]'
                  : 'border-[#D6D3CD] bg-white text-[#44403C] hover:bg-[#F3F1EC]'
              }`}
            >
              <ScrollText className="w-3.5 h-3.5" />
              Diagnostic log{logErrorCount > 0 ? ` (${logErrorCount} error${logErrorCount === 1 ? '' : 's'})` : ''}
            </button>
          </div>
        </div>
      </footer>

      <ReplaceSongModal
        isOpen={isReplaceModalOpen}
        songs={songs}
        activeSongId={song.id}
        prefs={aiPrefs}
        onPrefsChange={setAiPrefs}
        onClose={() => setIsReplaceModalOpen(false)}
        onOpenFullLogs={() => setIsLogModalOpen(true)}
        onReplaceSong={handleReplaceSong}
      />

      <DiagnosticLogModal
        isOpen={isLogModalOpen}
        initialTab={logErrorCount > 0 ? 'errors' : 'all'}
        onClose={() => setIsLogModalOpen(false)}
      />
    </div>
  );
}
