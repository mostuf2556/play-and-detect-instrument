/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpDown,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ChevronsDown,
  Circle,
  Gamepad2,
  Gauge,
  Globe,
  GripHorizontal,
  LayoutGrid,
  Library,
  Maximize2,
  Mic,
  MicOff,
  Minus,
  Moon,
  Palette,
  Pencil,
  Play,
  Plus,
  Radio,
  RefreshCw,
  Repeat,
  RotateCcw,
  Rows2,
  ScrollText,
  SkipForward,
  SlidersHorizontal,
  Square,
  Sun,
  Upload,
  Volume2,
  X,
} from 'lucide-react';
import { fluteSynth } from './audio/fluteSynth';
import { guitarSynth } from './audio/guitarSynth';
import { pianoSynth } from './audio/pianoSynth';
import { evaluateChordSpectrum, SpectrumFrame } from './audio/chordDetector';
import { MicrophonePitchEngine } from './audio/pitchDetector';
import {
  applyOctaveShiftToSong,
  clampOctaveShift,
  formatOctaveShift,
  loadSongOctaveShifts,
  MAX_OCTAVE_SHIFT,
  MIN_OCTAVE_SHIFT,
  saveSongOctaveShifts,
} from './music/octaveShift';
import { DetectionFeedbackBar } from './components/DetectionFeedbackBar';
import { DiagnosticLogModal, DiagnosticLogPanel } from './components/DiagnosticLogModal';
import { FireworksOverlay } from './components/FireworksOverlay';
import { FluteFingeringView } from './components/FluteFingeringView';
import { GuitarFretboard } from './components/GuitarFretboard';
import { GuitarGamesHub } from './components/GuitarGamesHub';
import { GuitarTabView } from './components/GuitarTabView';
import { ImportExportSongModal } from './components/ImportExportSongModal';
import { LeftHandOptionsPanel } from './components/LeftHandOptionsPanel';
import { PianoGrandStaff } from './components/PianoGrandStaff';
import { PianoKeyboard } from './components/PianoKeyboard';
import { PitchCoachPanel } from './components/PitchCoachPanel';
import { PracticeLayoutBar } from './components/PracticeLayoutBar';
import { RecordingStudio } from './components/RecordingStudio';
import { ReplaceSongModal } from './components/ReplaceSongModal';
import { SheetMusicStaff } from './components/SheetMusicStaff';
import { SongsLibraryView } from './components/SongsLibraryView';
import { SongSearchReportPanel } from './components/SongSearchReportPanel';
import { TunerDetectionParams, TunerView } from './components/TunerView';
import {
  estimateBpmFromNotes,
  identifyRecordingWithOpenRouter,
  loadRecordedTakes,
  recordedTakeToSong,
  saveRecordedTakes,
} from './services/recordingService';
import {
  YAMAHA_YRS24B_SPECS,
  getWindFingeringInfo,
  getWindReferenceHz,
  getWindTargetMidi,
} from './music/fluteFingering';
import {
  ChordOption,
  LeftHandOption,
  buildLeftHandOption,
  getChordOptionsForRightHandNote,
  getPianoMelodyMidi,
  getPianoRightHandFinger,
} from './music/pianoHarmony';
import {
  getDiagnosticCounts,
  installGlobalDiagnosticListeners,
  logClient,
  subscribeDiagnosticLogs,
} from './services/diagnosticLog';
import {
  BUILT_IN_SONG_IDS,
  SONG_LIBRARY,
  createStubSong,
  getCachedBuiltInSong,
  loadBuiltInSong,
} from './data/library';
import {
  getFirstPlayableIndex,
  getNextPlayableIndex,
  getPrevPlayableIndex,
} from './data/songTypes';
import { ActiveGuitarGameId } from './components/GuitarGamesHub';
import {
  UrlSongCategory,
  UrlSongRegion,
  UrlSongViewMode,
  readUrlState,
  writeUrlState,
} from './services/urlState';
import {
  AI_PROVIDERS,
  AiProviderPrefs,
  DEFAULT_AI_PREFS,
  SongGenerationReport,
} from './services/aiProviders';
import {
  FluteModel,
  FeedbackState,
  LoopRange,
  NoteStatus,
  PitchReading,
  PracticePanelId,
  PracticeSettings,
  RecordedNote,
  RecordedTake,
  Song,
  SongIdentificationResult,
  SongRegion,
  ThemeMode,
  WorkspaceLayoutMode,
  WorkspaceLayoutState,
  getNoteColorLegend,
  midiToNoteLabel,
} from './types/music';

const STORAGE_KEY = 'corda-note-settings-v1';
const LAYOUT_KEY = 'corda-note-layout-v2';
const COMPLETED_KEY = 'corda-note-completed-v1';
const SONGS_KEY = 'corda-note-songs-v1';
const AI_PREFS_KEY = 'corda-note-ai-prefs-v1';
const LEGACY_OPENROUTER_PREFS_KEY = 'corda-note-openrouter-prefs-v1';
const ADVANCE_COOLDOWN_MS = 280; // Prevents decaying string from triggering next identical note

const CUSTOM_SONG_ACCENTS = [
  '#0F6B4E',
  '#1D4ED8',
  '#7C3AED',
  '#C2410C',
  '#0891B2',
  '#B45309',
  '#E11D48',
] as const;

function getSongAccentColor(song: Song, index = 0): string {
  return song.accentColor ?? CUSTOM_SONG_ACCENTS[index % CUSTOM_SONG_ACCENTS.length];
}

function getSongCategoryLabel(song: Song): string {
  if (!BUILT_IN_SONG_IDS.has(song.id)) return 'Custom';
  if (song.category === 'rhyme') return 'Rhyme';
  if (song.category === 'classical') return 'Classical';
  if (song.category === 'folk') return 'Folk';
  if (song.category === 'study') return 'Study';
  return 'Song';
}

function createLayoutPreset(mode: WorkspaceLayoutMode): WorkspaceLayoutState {
  if (mode === 'split') {
    return {
      mode: 'split',
      panels: [
        { id: 'detection', visible: true, span: 'full' },
        { id: 'score', visible: true, span: 'full' },
        { id: 'instrument', visible: false, span: 'half' },
        { id: 'lhOptions', visible: true, span: 'full' },
        { id: 'coach', visible: false, span: 'full' },
        { id: 'tips', visible: false, span: 'full' },
        { id: 'logs', visible: false, span: 'full' },
      ],
    };
  }
  if (mode === 'stack') {
    return {
      mode: 'stack',
      panels: [
        { id: 'score', visible: true, span: 'full' },
        { id: 'detection', visible: true, span: 'full' },
        { id: 'coach', visible: true, span: 'full' },
        { id: 'instrument', visible: false, span: 'full' },
        { id: 'lhOptions', visible: true, span: 'full' },
        { id: 'tips', visible: true, span: 'full' },
        { id: 'logs', visible: true, span: 'full' },
      ],
    };
  }
  // 'compact' — Score bar + Detection feedback bar; instrument opens as an optional popup
  return {
    mode: 'compact',
    panels: [
      { id: 'score', visible: true, span: 'full' },
      { id: 'detection', visible: true, span: 'full' },
      { id: 'instrument', visible: false, span: 'full' },
      { id: 'lhOptions', visible: true, span: 'full' },
      { id: 'coach', visible: false, span: 'full' },
      { id: 'tips', visible: false, span: 'full' },
      { id: 'logs', visible: false, span: 'full' },
    ],
  };
}

function loadLayout(): WorkspaceLayoutState {
  try {
    const raw = localStorage.getItem(LAYOUT_KEY);
    if (!raw) return createLayoutPreset('compact');
    const parsed = JSON.parse(raw) as Partial<WorkspaceLayoutState>;
    const validMode: WorkspaceLayoutMode =
      parsed.mode === 'compact' || parsed.mode === 'split' || parsed.mode === 'stack'
        ? parsed.mode
        : 'compact';
    const base = createLayoutPreset(validMode);
    if (!Array.isArray(parsed.panels)) return base;
    const validIds: PracticePanelId[] = [
      'score',
      'detection',
      'instrument',
      'lhOptions',
      'coach',
      'tips',
      'logs',
    ];
    const seen = new Set<PracticePanelId>();
    const panels = parsed.panels
      .filter((p): p is { id: PracticePanelId; visible: boolean; span: 'full' | 'half' } =>
        Boolean(p && validIds.includes(p.id) && !seen.has(p.id))
      )
      .map((p) => {
        seen.add(p.id);
        return {
          id: p.id,
          visible: typeof p.visible === 'boolean' ? p.visible : true,
          span: p.span === 'half' ? ('half' as const) : ('full' as const),
        };
      });
    for (const def of base.panels) {
      if (!seen.has(def.id)) panels.push(def);
    }
    return { mode: validMode, panels };
  } catch {
    return createLayoutPreset('compact');
  }
}

const DEFAULT_SETTINGS: PracticeSettings = {
  theme: 'light',
  instrument: 'guitar',
  fluteModel: 'yamaha-yrs24b',
  pianoHandPractice: 'both',
  leftHandStyle: 'triad-block',
  playMode: 'wait',
  matchMode: 'guitar-8vb',
  notationView: 'staff',
  showNoteNames: true,
  showSolfege: true,
  showLyrics: true,
  showStringHints: true,
  colorNotes: false,
  autoScroll: true,
  centsTolerance: 35,
  micSensitivity: 0.015,
  sensitivityScale: 1.0,
  holdDurationMs: 115,
  fretboardScale: 1.0,
  bpm: 92,
  playbackVolume: 1.4,
  playConfirmationTone: false,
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
    const parsed = JSON.parse(raw) as Partial<PracticeSettings>;
    const safeTheme: ThemeMode =
      parsed.theme === 'dark' || parsed.theme === 'dark-blue' || parsed.theme === 'light'
        ? parsed.theme
        : DEFAULT_SETTINGS.theme;
    const safeVol =
      typeof parsed.playbackVolume === 'number' && Number.isFinite(parsed.playbackVolume)
        ? Math.max(0, Math.min(3.0, parsed.playbackVolume))
        : DEFAULT_SETTINGS.playbackVolume;
    // Always default to 'wait' on startup and keep non-song confirmation chimes disabled
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      theme: safeTheme,
      playbackVolume: safeVol,
      playMode: 'wait',
      playConfirmationTone: false,
    };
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

function buildInitialBuiltInStubs(): Song[] {
  return SONG_LIBRARY.map((summary) => getCachedBuiltInSong(summary.id) ?? createStubSong(summary));
}

function loadSongs(): Song[] {
  const builtIns = buildInitialBuiltInStubs();
  try {
    const raw = localStorage.getItem(SONGS_KEY);
    if (!raw) return builtIns;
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
      return [...builtIns, ...customSongs];
    }
  } catch {
    // ignore corrupt storage
  }
  return builtIns;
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
  const initialUrlRef = useRef(readUrlState());
  const [songs, setSongs] = useState<Song[]>(loadSongs);
  const [selectedSongId, setSelectedSongId] = useState<string>(() => {
    const requestedId = initialUrlRef.current.songId;
    if (requestedId && loadSongs().some((s) => s.id === requestedId)) {
      return requestedId;
    }
    return SONG_LIBRARY[0].id;
  });
  const [isLoadingSong, setIsLoadingSong] = useState<boolean>(false);
  // Collapsible disclosure & tab states to keep Practice calm and uncluttered
  const [showSongActions, setShowSongActions] = useState(false);
  const [showLayoutControls, setShowLayoutControls] = useState(false);
  const [showScoreDisplayOptions, setShowScoreDisplayOptions] = useState(false);
  const [showHeaderColorsMenu, setShowHeaderColorsMenu] = useState(false);
  const [mobileDualView, setMobileDualView] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    try {
      const saved = window.localStorage.getItem('corda-note-mobile-dual-v1');
      return saved === null ? true : saved === '1';
    } catch {
      return true;
    }
  });
  useEffect(() => {
    try {
      window.localStorage.setItem('corda-note-mobile-dual-v1', mobileDualView ? '1' : '0');
    } catch {
      // ignore storage errors
    }
  }, [mobileDualView]);
  const [minimizedMenus, setMinimizedMenus] = useState<{
    header: boolean;
    songHeader: boolean;
    scoreToolbar: boolean;
  }>(() => {
    const fallback = { header: false, songHeader: false, scoreToolbar: false };
    if (typeof window === 'undefined') return fallback;
    try {
      const raw = window.localStorage.getItem('corda-note-minimized-menus-v1');
      if (!raw) return fallback;
      const parsed = JSON.parse(raw) as Partial<typeof fallback>;
      return {
        header: Boolean(parsed.header),
        songHeader: Boolean(parsed.songHeader),
        scoreToolbar: Boolean(parsed.scoreToolbar),
      };
    } catch {
      return fallback;
    }
  });
  useEffect(() => {
    try {
      window.localStorage.setItem('corda-note-minimized-menus-v1', JSON.stringify(minimizedMenus));
    } catch {
      // ignore storage errors
    }
  }, [minimizedMenus]);
  const toggleMenuMinimized = useCallback((key: 'header' | 'songHeader' | 'scoreToolbar') => {
    setMinimizedMenus((prev) => ({ ...prev, [key]: !prev[key] }));
  }, []);
  const [showLoopControls, setShowLoopControls] = useState(false);
  const [activeToolsTab, setActiveToolsTab] = useState<'coach' | 'settings' | 'tips' | 'logs' | null>(null);
  const [songOctaveShifts, setSongOctaveShifts] = useState<Record<string, number>>(
    loadSongOctaveShifts
  );
  const rawSong = useMemo(
    () => songs.find((s) => s.id === selectedSongId) ?? songs[0],
    [songs, selectedSongId]
  );
  const currentOctaveShift = clampOctaveShift(songOctaveShifts[rawSong.id] ?? 0);
  const song = useMemo(
    () => applyOctaveShiftToSong(rawSong, currentOctaveShift),
    [rawSong, currentOctaveShift]
  );

  const [settings, setSettings] = useState<PracticeSettings>(() => {
    const base = loadSettings();
    const u = initialUrlRef.current;
    return {
      ...base,
      ...(u.theme ? { theme: u.theme } : {}),
      ...(u.instrument ? { instrument: u.instrument } : {}),
      ...(u.fluteModel ? { fluteModel: u.fluteModel } : {}),
      ...(u.bpm !== undefined ? { bpm: u.bpm } : {}),
      ...(u.autoScroll !== undefined ? { autoScroll: u.autoScroll } : {}),
      ...(u.colorNotes !== undefined ? { colorNotes: u.colorNotes } : {}),
    };
  });
  const isDarkTheme = settings.theme !== 'light';
  const [aiPrefs, setAiPrefs] = useState<AiProviderPrefs>(loadAiPrefs);
  const [completedCounts, setCompletedCounts] =
    useState<Record<string, number>>(loadCompletedSongs);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [loop, setLoop] = useState<LoopRange>(() => {
    const u = initialUrlRef.current;
    const initialSong =
      (u.songId && loadSongs().find((s) => s.id === u.songId)) || SONG_LIBRARY[0];
    if (u.loopStart !== undefined && u.loopEnd !== undefined) {
      const start = Math.max(1, Math.min(initialSong.totalMeasures, u.loopStart));
      const end = Math.max(start, Math.min(initialSong.totalMeasures, u.loopEnd));
      return { enabled: true, startMeasure: start, endMeasure: end };
    }
    return {
      enabled: false,
      startMeasure: 1,
      endMeasure: initialSong.totalMeasures,
    };
  });
  const [noteStatuses, setNoteStatuses] = useState<Record<string, NoteStatus>>({});
  const [feedback, setFeedback] = useState<FeedbackState>({ kind: 'idle' });
  const [micActive, setMicActive] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const [micPermission, setMicPermission] = useState<
    'prompt' | 'granted' | 'denied' | 'unsupported'
  >('prompt');
  const [rmsLevel, setRmsLevel] = useState(0);
  const [latestPitch, setLatestPitch] = useState<PitchReading | null>(null);
  const [isPlayingDemo, setIsPlayingDemo] = useState(false);
  const [isPlayAlong, setIsPlayAlong] = useState(false);
  const [completedMode, setCompletedMode] = useState<'practice' | 'listen'>('listen');
  const [showFireworks, setShowFireworks] = useState(false);
  const [playAlongGuideAudio, setPlayAlongGuideAudio] = useState(false);
  const [playAlongStats, setPlayAlongStats] = useState({ matched: 0, attempted: 0 });
  const [workspaceLayout, setWorkspaceLayout] = useState<WorkspaceLayoutState>(loadLayout);
  const [isFretboardPopup, setIsFretboardPopup] = useState(false);
  const [isReplaceModalOpen, setIsReplaceModalOpen] = useState(false);
  const [isImportExportOpen, setIsImportExportOpen] = useState(false);
  const [importExportTab, setImportExportTab] = useState<'import' | 'export'>('import');
  const [isRenamingSongTitle, setIsRenamingSongTitle] = useState(false);
  const [songTitleDraft, setSongTitleDraft] = useState('');
  const [isLogModalOpen, setIsLogModalOpen] = useState(false);
  const [logErrorCount, setLogErrorCount] = useState(0);
  const [replaceNotice, setReplaceNotice] = useState<string | null>(null);
  const [lastSearchReport, setLastSearchReport] = useState<SongGenerationReport | null>(null);
  const [popupPos, setPopupPos] = useState<{ x: number; y: number }>({ x: 24, y: 84 });
  const [viewportWidth, setViewportWidth] = useState<number>(() =>
    typeof window !== 'undefined' ? window.innerWidth : 1280
  );
  const dragOffsetRef = useRef<{ dx: number; dy: number } | null>(null);
  const popupResizeRef = useRef<{ startX: number; startWidth: number } | null>(null);
  const isSongCompletedRef = useRef(false);
  // Direct bar-selection state for looping from bar X to bar Y
  const [pendingLoopStart, setPendingLoopStart] = useState<number | null>(null);
  const [isBarSelectMode, setIsBarSelectMode] = useState(false);
  const [loopDragPreview, setLoopDragPreview] = useState<{
    startMeasure: number;
    endMeasure: number;
  } | null>(null);
  const barDragRef = useRef<{
    startMeasure: number;
    currentMeasure: number;
    moved: boolean;
    startX: number;
    startY: number;
  } | null>(null);
  // Piano two-hand interactive state
  const [customPianoRhMidi, setCustomPianoRhMidi] = useState<number | null>(null);
  const [customChordId, setCustomChordId] = useState<string | null>(null);
  const [measureChordOverrides, setMeasureChordOverrides] = useState<Record<number, ChordOption>>({});
  const [lastPressedPianoMidi, setLastPressedPianoMidi] = useState<number | null>(null);
  const [isLhMenuExpanded, setIsLhMenuExpanded] = useState(false);
  const progressHighWaterRef = useRef<number>(0);
  // Top-level workspace isolation: Practice vs Songs vs Record Song vs Games vs Tuner
  const [appMode, setAppMode] = useState<'practice' | 'songs' | 'record' | 'game' | 'tuner'>(
    () => initialUrlRef.current.mode ?? 'practice'
  );
  const [activeGameId, setActiveGameId] = useState<ActiveGuitarGameId>(
    () => initialUrlRef.current.gameId ?? 'hub'
  );
  const [songsLibraryFilter, setSongsLibraryFilter] = useState<{
    viewMode: UrlSongViewMode;
    category: UrlSongCategory;
    region: UrlSongRegion;
    query: string;
  }>(() => ({
    viewMode: initialUrlRef.current.songsView ?? 'grid',
    category: initialUrlRef.current.songsCategory ?? 'all',
    region: initialUrlRef.current.songsRegion ?? 'all',
    query: initialUrlRef.current.songsQuery ?? '',
  }));
  const [practiceRegionFilter, setPracticeRegionFilter] = useState<UrlSongRegion>('all');
  const [showRecordInputPad, setShowRecordInputPad] = useState(false);
  // Recording Studio state (live note capture, playback, persistence, OpenRouter ID)
  const [isRecording, setIsRecording] = useState(false);
  const [recStartingMic, setRecStartingMic] = useState(false);
  const [recElapsedMs, setRecElapsedMs] = useState(0);
  const [recordedNotes, setRecordedNotes] = useState<RecordedNote[]>([]);
  const [isPlayingRecording, setIsPlayingRecording] = useState(false);
  const [activePlaybackNoteId, setActivePlaybackNoteId] = useState<string | null>(null);
  const [playbackTimeMs, setPlaybackTimeMs] = useState(0);
  const [savedTakes, setSavedTakes] = useState<RecordedTake[]>(loadRecordedTakes);
  const [loadedTakeId, setLoadedTakeId] = useState<string | null>(null);
  const [recUndoStack, setRecUndoStack] = useState<RecordedNote[][]>([]);
  const [currentIdentification, setCurrentIdentification] =
    useState<SongIdentificationResult | null>(null);
  const [isIdentifying, setIsIdentifying] = useState(false);
  const [identifyStatus, setIdentifyStatus] = useState<string | null>(null);
  const [identifyError, setIdentifyError] = useState<string | null>(null);

  const appModeRef = useRef(appMode);
  const isPlayAlongRef = useRef(false);
  const playAlongGuideAudioRef = useRef(true);
  const playAlongMatchedIdsRef = useRef<Set<string>>(new Set());
  const playbackEventTimingRef = useRef<{
    index: number;
    startAtMs: number;
    durMs: number;
  } | null>(null);
  const getActiveEventTiming = useCallback(() => playbackEventTimingRef.current, []);
  const isRecordingRef = useRef(false);
  const recStartRef = useRef(0);
  const recStartedMicRef = useRef(false);
  const recNotesRef = useRef<RecordedNote[]>([]);
  const recLastMicSeenRef = useRef<{ midi: number; lastMs: number } | null>(null);
  const recMicCandidateRef = useRef<{ midi: number; count: number; firstMs: number; lastMs: number } | null>(null);
  const recLastSilenceAtRef = useRef<number | null>(null);
  const recCounterRef = useRef(0);
  const recTimerRef = useRef<number | null>(null);
  const recPlayTimersRef = useRef<number[]>([]);
  const recPlayRafRef = useRef<number | null>(null);
  const recPlayStartRef = useRef(0);
  const [pianoMatchedMidis, setPianoMatchedMidis] = useState<number[]>([]);
  const pianoNoteLastSeenRef = useRef<Record<number, number>>({});
  const pianoChordHoldStartRef = useRef<number | null>(null);
  const lastPianoChordUiRef = useRef<number>(0);
  const lastPitchSeenAtRef = useRef<number>(0);
  const gameMicHandlerRef = useRef<((reading: PitchReading) => void) | null>(null);
  const registerGameMicHandler = useCallback(
    (handler: ((reading: PitchReading) => void) | null) => {
      gameMicHandlerRef.current = handler;
    },
    []
  );
  const gameSpectrumHandlerRef = useRef<((frame: SpectrumFrame) => void) | null>(null);
  const registerGameSpectrumHandler = useCallback(
    (handler: ((frame: SpectrumFrame) => void) | null) => {
      gameSpectrumHandlerRef.current = handler;
    },
    []
  );
  const tunerMicHandlerRef = useRef<((reading: PitchReading) => void) | null>(null);
  const registerTunerMicHandler = useCallback(
    (handler: ((reading: PitchReading) => void) | null) => {
      tunerMicHandlerRef.current = handler;
    },
    []
  );
  const tunerParamsRef = useRef<TunerDetectionParams | null>(null);
  const registerTunerParams = useCallback((params: TunerDetectionParams | null) => {
    tunerParamsRef.current = params;
  }, []);

  useEffect(() => {
    appModeRef.current = appMode;
  }, [appMode]);

  useEffect(() => {
    isPlayAlongRef.current = isPlayAlong;
  }, [isPlayAlong]);

  useEffect(() => {
    playAlongGuideAudioRef.current = playAlongGuideAudio;
  }, [playAlongGuideAudio]);

  useEffect(() => {
    guitarSynth.setMasterVolume(settings.playbackVolume);
    pianoSynth.setMasterVolume(settings.playbackVolume);
    fluteSynth.setMasterVolume(settings.playbackVolume);
  }, [settings.playbackVolume]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    root.classList.remove('dark', 'theme-dark', 'theme-dark-blue');
    if (settings.theme === 'dark') {
      root.classList.add('dark', 'theme-dark');
    } else if (settings.theme === 'dark-blue') {
      root.classList.add('dark', 'theme-dark-blue');
    }
  }, [settings.theme]);

  useEffect(() => {
    try {
      localStorage.setItem(LAYOUT_KEY, JSON.stringify(workspaceLayout));
    } catch {
      // ignore storage quota errors
    }
  }, [workspaceLayout]);

  useEffect(() => {
    isRecordingRef.current = isRecording;
  }, [isRecording]);

  useEffect(() => {
    recNotesRef.current = recordedNotes;
  }, [recordedNotes]);

  const appendRecordedNote = useCallback(
    (midi: number, source: RecordedNote['source'], defaultDurationMs = 360) => {
      if (!isRecordingRef.current) return;
      const nowOffset = Math.max(0, Math.round(performance.now() - recStartRef.current));

      if (source === 'mic') {
        recLastSilenceAtRef.current = null;
        const lastMic = recLastMicSeenRef.current;
        if (lastMic && lastMic.midi === midi && nowOffset - lastMic.lastMs <= 220) {
          // Extend active held note cleanly instead of spamming duplicate events
          recLastMicSeenRef.current = { midi, lastMs: nowOffset };
          recMicCandidateRef.current = null;
          setRecordedNotes((prev) => {
            if (prev.length === 0) return prev;
            const copy = [...prev];
            const last = copy[copy.length - 1];
            if (last.source === 'mic' && last.midi === midi) {
              const nextDur = Math.max(last.durationMs, nowOffset - last.startMs + 90);
              if (nextDur !== last.durationMs) {
                copy[copy.length - 1] = {
                  ...last,
                  durationMs: nextDur,
                };
              }
            }
            return copy;
          });
          return;
        }

        // Brief 2-frame onset stabilizer avoids single-frame harmonic glitches
        const cand = recMicCandidateRef.current;
        if (!cand || cand.midi !== midi || nowOffset - cand.lastMs > 180) {
          recMicCandidateRef.current = { midi, count: 1, firstMs: nowOffset, lastMs: nowOffset };
          return;
        }
        cand.count += 1;
        cand.lastMs = nowOffset;
        if (cand.count < 2) return;

        const onsetStart = cand.firstMs;
        recMicCandidateRef.current = null;
        recLastMicSeenRef.current = { midi, lastMs: nowOffset };
        recCounterRef.current += 1;
        const note: RecordedNote = {
          id: `rn-${Date.now()}-${recCounterRef.current}`,
          midi,
          label: midiToNoteLabel(midi).replace('#', '♯'),
          startMs: onsetStart,
          durationMs: Math.max(160, nowOffset - onsetStart + 120),
          source,
        };
        setRecordedNotes((prev) => [...prev, note]);
        return;
      }

      recCounterRef.current += 1;
      const note: RecordedNote = {
        id: `rn-${Date.now()}-${recCounterRef.current}`,
        midi,
        label: midiToNoteLabel(midi).replace('#', '♯'),
        startMs: nowOffset,
        durationMs: defaultDurationMs,
        source,
      };
      setRecordedNotes((prev) => [...prev, note]);
    },
    []
  );

  const stopRecordingPlayback = useCallback(() => {
    for (const id of recPlayTimersRef.current) {
      window.clearTimeout(id);
    }
    recPlayTimersRef.current = [];
    if (recPlayRafRef.current !== null) {
      cancelAnimationFrame(recPlayRafRef.current);
      recPlayRafRef.current = null;
    }
    setIsPlayingRecording(false);
    setActivePlaybackNoteId(null);
    setPlaybackTimeMs(0);
  }, []);

  const stopRecordingSession = useCallback(() => {
    if (recTimerRef.current !== null) {
      window.clearInterval(recTimerRef.current);
      recTimerRef.current = null;
    }
    setIsRecording(false);
    isRecordingRef.current = false;
    recLastMicSeenRef.current = null;
    recMicCandidateRef.current = null;
    recLastSilenceAtRef.current = null;
  }, []);

  useEffect(() => {
    return () => {
      if (recTimerRef.current !== null) window.clearInterval(recTimerRef.current);
      for (const id of recPlayTimersRef.current) window.clearTimeout(id);
      if (recPlayRafRef.current !== null) cancelAnimationFrame(recPlayRafRef.current);
    };
  }, []);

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
  const songOctaveShiftsRef = useRef(songOctaveShifts);
  const currentIndexRef = useRef(currentIndex);
  const loopRef = useRef(loop);
  const pitchHistoryRef = useRef<number[]>([]);
  const holdStartRef = useRef<number | null>(null);
  const cooldownUntilRef = useRef<number>(0);
  const demoTimerRef = useRef<number | null>(null);
  const lastUiFrameRef = useRef<number>(0);
  const songLoadSeqRef = useRef<number>(0);
  const pendingAutoPlayRef = useRef<string | null>(null);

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
    songOctaveShiftsRef.current = songOctaveShifts;
    saveSongOctaveShifts(songOctaveShifts);
  }, [songOctaveShifts]);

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
  const activeMeasure = targetNote?.measure ?? 1;
  const songRhMidi = getPianoMelodyMidi(targetNote);
  const activePianoRhMidi = customPianoRhMidi ?? songRhMidi ?? 60;

  const chordOptions = useMemo(
    () => getChordOptionsForRightHandNote(activePianoRhMidi, song.keySignature),
    [activePianoRhMidi, song.keySignature]
  );

  const activeChord = useMemo(() => {
    if (customPianoRhMidi !== null && customChordId) {
      return chordOptions.find((c) => c.id === customChordId) ?? chordOptions[0];
    }
    return measureChordOverrides[activeMeasure] ?? chordOptions[0];
  }, [customPianoRhMidi, customChordId, chordOptions, measureChordOverrides, activeMeasure]);

  const activeLhOption = useMemo(
    () => buildLeftHandOption(settings.leftHandStyle, activeChord),
    [settings.leftHandStyle, activeChord]
  );

  const activeRhFinger = useMemo(
    () => getPianoRightHandFinger(activePianoRhMidi),
    [activePianoRhMidi]
  );

  const activeFluteMidi = useMemo(
    () => getWindTargetMidi(targetNote, settings.fluteModel),
    [targetNote, settings.fluteModel]
  );
  const activeFluteHint = useMemo(() => {
    if (activeFluteMidi === null) return undefined;
    return getWindFingeringInfo(activeFluteMidi, settings.fluteModel);
  }, [activeFluteMidi, settings.fluteModel]);

  const handleFluteModelChange = useCallback((fluteModel: FluteModel) => {
    setSettings((s) => ({ ...s, fluteModel }));
    settingsRef.current = { ...settingsRef.current, fluteModel };
  }, []);

  const getFluteSynthOptions = useCallback(
    (model?: FluteModel) => {
      const m = model ?? settingsRef.current.fluteModel;
      return m === 'yamaha-yrs24b'
        ? { voice: 'recorder' as const, referenceHz: YAMAHA_YRS24B_SPECS.referencePitchHz }
        : { voice: 'boehm' as const, referenceHz: 440 };
    },
    []
  );

  const measureChordOverridesRef = useRef(measureChordOverrides);
  const activeLhOptionRef = useRef(activeLhOption);
  useEffect(() => {
    measureChordOverridesRef.current = measureChordOverrides;
  }, [measureChordOverrides]);
  useEffect(() => {
    activeLhOptionRef.current = activeLhOption;
  }, [activeLhOption]);

  const stopDemoPlayback = useCallback(() => {
    if (demoTimerRef.current !== null) {
      window.clearTimeout(demoTimerRef.current);
      demoTimerRef.current = null;
    }
    pianoSynth.stopScheduled();
    playbackEventTimingRef.current = null;
    setIsPlayingDemo(false);
    setIsPlayAlong(false);
    isPlayAlongRef.current = false;
  }, []);

  const advanceCursor = useCallback((markCurrentAs: NoteStatus) => {
    if (isSongCompletedRef.current) return;
    const activeSong = songRef.current;
    const idx = currentIndexRef.current;
    const currentEv = activeSong.events[idx];
    if (currentEv) {
      setNoteStatuses((prev) => ({ ...prev, [currentEv.id]: markCurrentAs }));
    }

    holdStartRef.current = null;
    pitchHistoryRef.current = [];
    pianoNoteLastSeenRef.current = {};
    pianoChordHoldStartRef.current = null;
    setPianoMatchedMidis([]);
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
        progressHighWaterRef.current = 0;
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
      isSongCompletedRef.current = true;
      if (demoTimerRef.current !== null) {
        window.clearTimeout(demoTimerRef.current);
        demoTimerRef.current = null;
      }
      setIsPlayAlong(false);
      isPlayAlongRef.current = false;
      setFeedback({ kind: 'complete' });
      setCompletedMode('practice');
      setShowFireworks(true);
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

  const getPianoExpectedMidis = useCallback(
    (ev: Song['events'][number], activeSettings: PracticeSettings): number[] => {
      const rhMidi = getPianoMelodyMidi(ev);
      const lhMidis = activeLhOptionRef.current.midis;
      if (activeSettings.pianoHandPractice === 'right') {
        return rhMidi !== null ? [rhMidi] : [];
      }
      if (activeSettings.pianoHandPractice === 'left') {
        return Array.from(new Set(lhMidis));
      }
      return Array.from(new Set([...(lhMidis ?? []), ...(rhMidi !== null ? [rhMidi] : [])]));
    },
    []
  );

  const completePianoChordMatch = useCallback(
    (ev: Song['events'][number], expectedMidis: number[], isInstantPluck: boolean) => {
      const activeSettings = settingsRef.current;
      const label = expectedMidis.map((m) => midiToNoteLabel(m).replace(/\d+$/, '')).join('+');
      const isTimedPlayAlong = isPlayAlongRef.current && activeSettings.playMode === 'free';

      setPianoMatchedMidis(expectedMidis);
      pitchHistoryRef.current = [];
      setFeedback({
        kind: 'matched',
        detectedLabel: label,
        cents: 0,
      });

      if (isTimedPlayAlong) {
        setNoteStatuses((prev) => ({ ...prev, [ev.id]: 'matched' }));
        if (!playAlongMatchedIdsRef.current.has(ev.id)) {
          playAlongMatchedIdsRef.current.add(ev.id);
          setPlayAlongStats((prev) => ({ ...prev, matched: prev.matched + 1 }));
        }
        return;
      }

      if (isPlayAlongRef.current && !playAlongMatchedIdsRef.current.has(ev.id)) {
        playAlongMatchedIdsRef.current.add(ev.id);
        setPlayAlongStats((prev) => ({
          matched: prev.matched + 1,
          attempted: prev.attempted + 1,
        }));
      }

      const delayMs = isInstantPluck ? 140 : 0;
      window.setTimeout(() => {
        advanceCursor('matched');
        window.setTimeout(() => {
          setFeedback((f) =>
            f.kind === 'matched'
              ? { kind: micEngineRef.current?.isRunning() || isPlayAlongRef.current ? 'listening' : 'idle' }
              : f
          );
        }, 300);
      }, delayMs);
    },
    [advanceCursor]
  );

  const evaluatePianoChordSpectrum = useCallback(
    (frame: SpectrumFrame) => {
      if (isSongCompletedRef.current) return;
      const now = frame.timestamp;
      if (now < cooldownUntilRef.current) return;

      const activeSong = songRef.current;
      const activeSettings = settingsRef.current;
      if (activeSettings.instrument !== 'piano') return;
      const ev = activeSong.events[currentIndexRef.current];
      if (!ev || ev.isRest || ev.soundingMidi === undefined) return;

      const expectedMidis = getPianoExpectedMidis(ev, activeSettings);
      if (expectedMidis.length <= 1) return; // single-note targets handled by fast YIN

      const base = computeDetectionParams(activeSettings);
      const res = evaluateChordSpectrum(frame, expectedMidis, base.rmsThreshold);

      const isBrokenStyle =
        activeSettings.leftHandStyle === 'broken-arpeggio' ||
        activeSettings.leftHandStyle === 'alberti';
      const graceMs = isBrokenStyle ? 1500 : 420;
      const seen = pianoNoteLastSeenRef.current;

      if (res.isLoudEnough) {
        for (const m of res.matchedMidis) {
          seen[m] = now;
        }
      }

      // If any-octave match is enabled, also accept octave-shifted matches from spectrum
      const activeMatched = expectedMidis.filter(
        (m) => seen[m] !== undefined && now - seen[m] <= graceMs
      );

      if (now - lastPianoChordUiRef.current > 55) {
        lastPianoChordUiRef.current = now;
        setPianoMatchedMidis(activeMatched);
        if (activeMatched.length > 0 && activeMatched.length < expectedMidis.length) {
          const detectedLabel = activeMatched
            .map((m) => midiToNoteLabel(m).replace(/\d+$/, ''))
            .join('+');
          setFeedback({
            kind: 'holding',
            detectedLabel: `${detectedLabel} (${activeMatched.length}/${expectedMidis.length})`,
            cents: 0,
            progress: activeMatched.length / expectedMidis.length,
          });
        }
      }

      if (activeMatched.length === expectedMidis.length) {
        if (pianoChordHoldStartRef.current === null) {
          pianoChordHoldStartRef.current = now;
        } else if (now - pianoChordHoldStartRef.current >= 70) {
          pianoChordHoldStartRef.current = null;
          completePianoChordMatch(ev, expectedMidis, false);
        }
      } else {
        pianoChordHoldStartRef.current = null;
      }
    },
    [getPianoExpectedMidis, completePianoChordMatch]
  );

  const evaluatePitchAgainstTarget = useCallback(
    (reading: PitchReading, isInstantPluck = false) => {
      if (isSongCompletedRef.current) return;
      const now = performance.now();
      if (!isInstantPluck && now < cooldownUntilRef.current) return;

      const activeSong = songRef.current;
      const activeSettings = settingsRef.current;
      const ev = activeSong.events[currentIndexRef.current];
      if (!ev || ev.isRest || ev.soundingMidi === undefined) return;

      const isPiano = activeSettings.instrument === 'piano';
      const isFlute = activeSettings.instrument === 'flute';

      // For multi-note piano targets (Left-hand chord or Both hands), latch matching notes cleanly
      // and only show wrong-note feedback when no target note is currently ringing and a mic pitch
      // is stable (avoiding false flashes from chord harmonics or roll transients).
      if (isPiano) {
        const expectedMidis = getPianoExpectedMidis(ev, activeSettings);
        if (expectedMidis.length > 1) {
          const isBrokenStyle =
            activeSettings.leftHandStyle === 'broken-arpeggio' ||
            activeSettings.leftHandStyle === 'alberti';
          const graceMs = isInstantPluck
            ? 1800
            : isBrokenStyle
            ? 1500
            : 480;
          const seen = pianoNoteLastSeenRef.current;
          const matchTarget = expectedMidis.find((tMidi) =>
            activeSettings.matchMode === 'guitar-8vb'
              ? reading.midi === tMidi
              : ((reading.midi - tMidi) % 12 + 12) % 12 === 0
          );

          if (matchTarget !== undefined) {
            pitchHistoryRef.current = [];
            seen[matchTarget] = now;
            const activeMatched = expectedMidis.filter(
              (m) => seen[m] !== undefined && now - seen[m] <= graceMs
            );
            setPianoMatchedMidis(activeMatched);

            if (activeMatched.length === expectedMidis.length) {
              completePianoChordMatch(ev, expectedMidis, isInstantPluck);
            } else {
              const detectedLabel = activeMatched
                .map((m) => midiToNoteLabel(m).replace(/\d+$/, ''))
                .join('+');
              setFeedback({
                kind: 'holding',
                detectedLabel: `${detectedLabel} (${activeMatched.length}/${expectedMidis.length})`,
                cents: reading.cents,
                progress: activeMatched.length / expectedMidis.length,
              });
            }
          } else if (activeSettings.playMode === 'wait' || isPlayAlongRef.current) {
            const activeMatched = expectedMidis.filter(
              (m) => seen[m] !== undefined && now - seen[m] <= graceMs
            );
            const nearest = expectedMidis.reduce(
              (best, m) =>
                Math.abs(m - reading.midi) < Math.abs(best - reading.midi) ? m : best,
              expectedMidis[0] ?? reading.midi
            );
            if (isInstantPluck) {
              setFeedback({
                kind: 'wrong-note',
                detectedLabel: reading.label,
                detectedMidi: reading.midi,
                direction: reading.midi > nearest ? 'higher' : 'lower',
              });
            } else if (activeMatched.length === 0) {
              pitchHistoryRef.current.push(reading.midi);
              if (pitchHistoryRef.current.length > 4) {
                pitchHistoryRef.current.shift();
              }
              const sorted = [...pitchHistoryRef.current].sort((a, b) => a - b);
              const medianMidi = sorted[Math.floor(sorted.length / 2)];
              if (
                pitchHistoryRef.current.length >= 2 &&
                Math.abs(reading.midi - medianMidi) <= 1
              ) {
                setFeedback({
                  kind: 'wrong-note',
                  detectedLabel: reading.label,
                  detectedMidi: reading.midi,
                  direction: reading.midi > nearest ? 'higher' : 'lower',
                });
              }
            }
          }
          // When mic hears a complex chord, let evaluatePianoChordSpectrum handle full detection
          return;
        }
      }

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

      const targetSoundingMidi = isPiano
        ? getPianoExpectedMidis(ev, activeSettings)[0] ?? getPianoMelodyMidi(ev) ?? 60
        : isFlute
        ? getWindTargetMidi(ev, activeSettings.fluteModel) ?? 79
        : ev.soundingMidi;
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
          // Play & Detect in Steady tempo mode: mark note matched without overriding the BPM cursor
          const isTimedPlayAlong =
            isPlayAlongRef.current && activeSettings.playMode === 'free';
          if (isTimedPlayAlong) {
            setNoteStatuses((prev) => ({ ...prev, [ev.id]: 'matched' }));
            if (!playAlongMatchedIdsRef.current.has(ev.id)) {
              playAlongMatchedIdsRef.current.add(ev.id);
              setPlayAlongStats((prev) => ({ ...prev, matched: prev.matched + 1 }));
            }
            setFeedback({
              kind: 'matched',
              detectedLabel: reading.label,
              cents: reading.cents,
            });
            return;
          }

          if (isInstantPluck) {
            if (isPlayAlongRef.current && !playAlongMatchedIdsRef.current.has(ev.id)) {
              playAlongMatchedIdsRef.current.add(ev.id);
              setPlayAlongStats((prev) => ({
                matched: prev.matched + 1,
                attempted: prev.attempted + 1,
              }));
            }
            setFeedback({
              kind: 'matched',
              detectedLabel: reading.label,
              cents: reading.cents,
            });
            window.setTimeout(() => {
              advanceCursor('matched');
              window.setTimeout(() => {
                setFeedback((f) =>
                  f.kind === 'matched'
                    ? { kind: micEngineRef.current?.isRunning() || isPlayAlongRef.current ? 'listening' : 'idle' }
                    : f
                );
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
            if (isPlayAlongRef.current && !playAlongMatchedIdsRef.current.has(ev.id)) {
              playAlongMatchedIdsRef.current.add(ev.id);
              setPlayAlongStats((prev) => ({
                matched: prev.matched + 1,
                attempted: prev.attempted + 1,
              }));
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
        if (activeSettings.playMode === 'wait' || isPlayAlongRef.current) {
          setFeedback({
            kind: 'wrong-note',
            detectedLabel: reading.label,
            detectedMidi: reading.midi,
            direction: semitoneDiff > 0 ? 'higher' : 'lower',
          });
        }
      }
    },
    [advanceCursor, getPianoExpectedMidis, completePianoChordMatch]
  );

  const stopMic = useCallback(() => {
    micEngineRef.current?.stop();
    setMicActive(false);
    setRmsLevel(0);
    holdStartRef.current = null;
    pitchHistoryRef.current = [];
    setFeedback((prev) => (prev.kind === 'complete' ? prev : { kind: 'idle' }));
  }, []);

  const startMic = useCallback(async (keepPlayback = false): Promise<boolean> => {
    setMicError(null);
    if (!keepPlayback && !isPlayAlongRef.current) {
      stopDemoPlayback();
    }
    if (!micEngineRef.current) {
      micEngineRef.current = new MicrophonePitchEngine();
    }
    if (micEngineRef.current.isRunning()) {
      setMicActive(true);
      return true;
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
              lastPitchSeenAtRef.current = now;
              setLatestPitch(reading);
            } else if (lastPitchSeenAtRef.current > 0 && now - lastPitchSeenAtRef.current > 450) {
              setLatestPitch(null);
            }
          }

          if (reading) {
            if (isRecordingRef.current) {
              appendRecordedNote(reading.midi, 'mic', 280);
            } else if (appModeRef.current === 'tuner') {
              tunerMicHandlerRef.current?.(reading);
            } else if (appModeRef.current === 'game') {
              gameMicHandlerRef.current?.(reading);
            } else if (appModeRef.current !== 'record') {
              evaluatePitchAgainstTarget(reading, false);
            }
          } else {
            if (isRecordingRef.current) {
              if (recLastSilenceAtRef.current === null) {
                recLastSilenceAtRef.current = now;
              } else if (now - recLastSilenceAtRef.current > 130) {
                // Clear held-note latch after a brief silence so repeated same notes split cleanly
                recLastMicSeenRef.current = null;
                recMicCandidateRef.current = null;
              }
            }
            if (holdStartRef.current !== null && now - holdStartRef.current > 240) {
              holdStartRef.current = null;
            }
          }
        },
        () => {
          const base = computeDetectionParams(settingsRef.current);
          if (appModeRef.current === 'tuner' && tunerParamsRef.current) {
            return {
              rmsThreshold: Math.max(0.003, base.rmsThreshold * 0.8),
              yinThreshold: tunerParamsRef.current.yinThreshold,
              referencePitchHz: tunerParamsRef.current.referencePitchHz,
              minFreqHz: tunerParamsRef.current.minFreqHz,
              maxFreqHz: tunerParamsRef.current.maxFreqHz,
            };
          }
          const referencePitchHz =
            appModeRef.current !== 'game' && settingsRef.current.instrument === 'flute'
              ? getWindReferenceHz(settingsRef.current.fluteModel)
              : 440;
          // Slightly more forgiving clarity/gate while freely recording melodies
          if (isRecordingRef.current || appModeRef.current === 'record') {
            return {
              rmsThreshold: Math.max(0.004, base.rmsThreshold * 0.72),
              yinThreshold: Math.min(0.24, base.yinThreshold + 0.04),
              referencePitchHz,
            };
          }
          return { ...base, referencePitchHz };
        },
        (frame) => {
          if (appModeRef.current === 'game') {
            gameSpectrumHandlerRef.current?.(frame);
          } else if (
            appModeRef.current !== 'record' &&
            appModeRef.current !== 'tuner' &&
            settingsRef.current.instrument === 'piano'
          ) {
            evaluatePianoChordSpectrum(frame);
          }
        }
      );
      setMicActive(true);
      setMicPermission('granted');
      setFeedback((prev) => (prev.kind === 'complete' ? prev : { kind: 'listening' }));
      return true;
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Could not access microphone. Please check browser permissions.';
      const lower = msg.toLowerCase();
      if (
        lower.includes('denied') ||
        lower.includes('permission') ||
        (err instanceof DOMException && err.name === 'NotAllowedError')
      ) {
        setMicPermission('denied');
        setMicError(
          'Microphone permission was blocked. Allow mic access in your browser site settings, or continue practicing with the on-screen instrument.'
        );
      } else if (
        lower.includes('not supported') ||
        lower.includes('mediadevices') ||
        lower.includes('https')
      ) {
        setMicPermission('unsupported');
        setMicError(msg);
      } else {
        setMicError(msg);
      }
      logClient('error', 'microphone', `Microphone start failed: ${msg}`, undefined, { error: err });
      setMicActive(false);
      return false;
    }
  }, [appendRecordedNote, evaluatePitchAgainstTarget, evaluatePianoChordSpectrum, stopDemoPlayback]);

  // Monitor browser microphone permission changes so UI updates automatically when the user unblocks access
  useEffect(() => {
    if (typeof navigator === 'undefined') return;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setMicPermission('unsupported');
      return;
    }
    if (!navigator.permissions?.query) return;
    let status: PermissionStatus | null = null;
    let cancelled = false;
    navigator.permissions
      .query({ name: 'microphone' as PermissionName })
      .then((res) => {
        if (cancelled) return;
        status = res;
        if (res.state === 'granted' || res.state === 'denied' || res.state === 'prompt') {
          setMicPermission(res.state);
          if (res.state === 'granted') {
            setMicError(null);
          }
        }
        res.onchange = () => {
          if (res.state === 'granted' || res.state === 'denied' || res.state === 'prompt') {
            setMicPermission(res.state);
            if (res.state === 'granted') {
              setMicError(null);
            }
          }
        };
      })
      .catch(() => {
        // Ignore on browsers/WebViews that don't support microphone permission queries
      });
    return () => {
      cancelled = true;
      if (status) status.onchange = null;
    };
  }, []);

  // Free-flow auto-advance timer when user toggles Steady tempo with mic active (not during Play & Detect sequence)
  useEffect(() => {
    if (
      settings.playMode !== 'free' ||
      !micActive ||
      isPlayAlong ||
      isPlayingDemo ||
      feedback.kind === 'complete' ||
      isSongCompletedRef.current
    ) {
      return;
    }
    const ev = song.events[currentIndex];
    if (!ev) return;
    const msPerBeat = 60000 / Math.max(36, settings.bpm);
    const timer = window.setTimeout(() => {
      advanceCursor('skipped');
    }, Math.max(450, ev.beats * msPerBeat));
    return () => window.clearTimeout(timer);
  }, [settings.playMode, settings.bpm, micActive, isPlayAlong, isPlayingDemo, currentIndex, song, feedback.kind, advanceCursor]);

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

  const applyLoopRange = useCallback(
    (startMeasure: number, endMeasure: number) => {
      const s = Math.max(1, Math.min(startMeasure, song.totalMeasures));
      const e = Math.max(s, Math.min(endMeasure, song.totalMeasures));
      const bounds = getLoopEventBounds(song, s, e);
      setLoop({ enabled: true, startMeasure: s, endMeasure: e });
      const cur = currentIndexRef.current;
      if (cur < bounds.firstPlayableIdx || cur > bounds.lastPlayableIdx) {
        setCurrentIndex(bounds.firstPlayableIdx);
      }
      setFeedback((f) =>
        f.kind === 'complete' ? (micActive ? { kind: 'listening' } : { kind: 'idle' }) : f
      );
    },
    [song, micActive]
  );

  const handleMeasureClickForLoop = useCallback(
    (measure: number) => {
      const clamped = Math.max(1, Math.min(measure, song.totalMeasures));
      setPendingLoopStart((prevStart) => {
        if (prevStart === null) {
          return clamped;
        }
        const s = Math.min(prevStart, clamped);
        const e = Math.max(prevStart, clamped);
        applyLoopRange(s, e);
        setIsBarSelectMode(false);
        return null;
      });
    },
    [song.totalMeasures, applyLoopRange]
  );

  const handleMeasurePointerDown = useCallback(
    (measure: number, e: React.PointerEvent<SVGElement>) => {
      if (e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();
      const clamped = Math.max(1, Math.min(measure, song.totalMeasures));
      if (!isBarSelectMode) {
        const idx = song.events.findIndex((ev) => ev.measure >= clamped && !ev.isRest);
        if (idx !== -1) {
          stopDemoPlayback();
          progressHighWaterRef.current = 0;
          setCurrentIndex(idx);
          setCustomPianoRhMidi(null);
          setCustomChordId(null);
          holdStartRef.current = null;
          pitchHistoryRef.current = [];
          setFeedback(micActive ? { kind: 'listening' } : { kind: 'idle' });
        }
        return;
      }
      barDragRef.current = {
        startMeasure: clamped,
        currentMeasure: clamped,
        moved: false,
        startX: e.clientX,
        startY: e.clientY,
      };
      setLoopDragPreview({ startMeasure: clamped, endMeasure: clamped });
    },
    [song, isBarSelectMode, stopDemoPlayback, micActive]
  );

  useEffect(() => {
    if (!loopDragPreview) return;

    const handlePointerMove = (ev: PointerEvent) => {
      const drag = barDragRef.current;
      if (!drag) return;
      if (Math.hypot(ev.clientX - drag.startX, ev.clientY - drag.startY) > 6) {
        drag.moved = true;
      }
      const el = document
        .elementFromPoint(ev.clientX, ev.clientY)
        ?.closest('[data-loop-measure]') as HTMLElement | null;
      if (el) {
        const m = Number(el.dataset.loopMeasure);
        if (Number.isFinite(m) && m >= 1 && m <= song.totalMeasures) {
          if (m !== drag.startMeasure) {
            drag.moved = true;
          }
          if (m !== drag.currentMeasure) {
            drag.currentMeasure = m;
            setLoopDragPreview({
              startMeasure: Math.min(drag.startMeasure, m),
              endMeasure: Math.max(drag.startMeasure, m),
            });
          }
        }
      }
    };

    const handlePointerUp = () => {
      const drag = barDragRef.current;
      barDragRef.current = null;
      setLoopDragPreview(null);
      if (!drag) return;
      if (drag.moved) {
        const s = Math.min(drag.startMeasure, drag.currentMeasure);
        const e = Math.max(drag.startMeasure, drag.currentMeasure);
        applyLoopRange(s, e);
        setPendingLoopStart(null);
        setIsBarSelectMode(false);
      } else {
        handleMeasureClickForLoop(drag.startMeasure);
      }
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [loopDragPreview !== null, song.totalMeasures, applyLoopRange, handleMeasureClickForLoop]);

  const handleLoopCurrentMeasure = useCallback(() => {
    const activeEv = song.events[currentIndexRef.current];
    const m = activeEv ? activeEv.measure : 1;
    setPendingLoopStart(null);
    setIsBarSelectMode(false);
    applyLoopRange(m, m);
  }, [song, applyLoopRange]);

  const handleClearLoop = useCallback(() => {
    setPendingLoopStart(null);
    setIsBarSelectMode(false);
    setLoop({ enabled: false, startMeasure: 1, endMeasure: song.totalMeasures });
  }, [song.totalMeasures]);

  const handleReset = useCallback(() => {
    stopDemoPlayback();
    progressHighWaterRef.current = 0;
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
    setShowFireworks(false);
    isSongCompletedRef.current = false;
  }, [song, micActive, stopDemoPlayback]);

  const handleSongChange = (newSongId: string, autoPlay = false) => {
    stopDemoPlayback();
    progressHighWaterRef.current = 0;
    setShowFireworks(false);
    isSongCompletedRef.current = false;
    const existing = songs.find((s) => s.id === newSongId);
    if (!existing) return;

    const nextSong =
      BUILT_IN_SONG_IDS.has(newSongId) && existing.events.length === 0
        ? getCachedBuiltInSong(newSongId) ?? existing
        : existing;

    const firstIdx = nextSong.events.length > 0 ? getFirstPlayableIndex(nextSong) : 0;
    const nextLoop: LoopRange = {
      enabled: false,
      startMeasure: 1,
      endMeasure: nextSong.totalMeasures,
    };
    const nextBpm = Math.max(36, Math.min(220, nextSong.defaultBpm || 92));
    const nextShift = clampOctaveShift(songOctaveShiftsRef.current[nextSong.id] ?? 0);
    const shiftedNextSong = applyOctaveShiftToSong(nextSong, nextShift);
    // Keep refs synced immediately so instant playback reads the new song, octave shift & tempo
    songRef.current = shiftedNextSong;
    loopRef.current = nextLoop;
    settingsRef.current = { ...settingsRef.current, bpm: nextBpm };

    setSelectedSongId(newSongId);
    setIsRenamingSongTitle(false);
    setPendingLoopStart(null);
    setIsBarSelectMode(false);
    setLoop(nextLoop);
    setCustomPianoRhMidi(null);
    setCustomChordId(null);
    setMeasureChordOverrides({});
    setNoteStatuses({});
    setCurrentIndex(firstIdx);
    setSettings((prev) => ({ ...prev, bpm: nextBpm }));
    holdStartRef.current = null;
    pitchHistoryRef.current = [];
    setFeedback(micActive ? { kind: 'listening' } : { kind: 'idle' });

    if (nextSong.events.length > 0) {
      pendingAutoPlayRef.current = null;
      setIsLoadingSong(false);
      if (nextSong !== existing) {
        setSongs((prev) => prev.map((s) => (s.id === nextSong.id ? nextSong : s)));
      }
      if (autoPlay) {
        runPlaybackSequence(false, {
          songOverride: nextSong,
          startIndexOverride: Math.max(0, firstIdx),
          loopOverride: nextLoop,
        });
      }
      return;
    }

    // Hydration effect will fetch the lazy song chunk and start playback if pendingAutoPlayRef matches.
    pendingAutoPlayRef.current = autoPlay && BUILT_IN_SONG_IDS.has(newSongId) ? newSongId : null;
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
      const existingBuiltIns = prev.filter((s) => BUILT_IN_SONG_IDS.has(s.id));
      const existingCustom = prev.filter((s) => !BUILT_IN_SONG_IDS.has(s.id));
      const updatedCustom = isReplacingCustom
        ? existingCustom.map((s) => (s.id === targetSongId ? newSong : s))
        : [...existingCustom, newSong];
      try {
        localStorage.setItem(SONGS_KEY, JSON.stringify(updatedCustom));
      } catch {
        // ignore storage quota errors
      }
      return [...existingBuiltIns, ...updatedCustom];
    });
    setSelectedSongId(newSong.id);
    setPendingLoopStart(null);
    setIsBarSelectMode(false);
    setLoop({ enabled: false, startMeasure: 1, endMeasure: newSong.totalMeasures });
    setCustomPianoRhMidi(null);
    setCustomChordId(null);
    setMeasureChordOverrides({});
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
    const builtIns = buildInitialBuiltInStubs();
    const first = builtIns[0];
    setSongs(builtIns);
    try {
      localStorage.removeItem(SONGS_KEY);
    } catch {
      // ignore
    }
    setSelectedSongId(first.id);
    setPendingLoopStart(null);
    setIsBarSelectMode(false);
    setLoop({ enabled: false, startMeasure: 1, endMeasure: first.totalMeasures });
    setCustomPianoRhMidi(null);
    setCustomChordId(null);
    setMeasureChordOverrides({});
    setNoteStatuses({});
    setCurrentIndex(first.events.length > 0 ? getFirstPlayableIndex(first) : 0);
    setSettings((prev) => ({ ...prev, bpm: first.defaultBpm }));
    setFeedback(micActive ? { kind: 'listening' } : { kind: 'idle' });
    setReplaceNotice('Removed custom songs. All built-in songs are ready to play.');
  };

  const handleImportSongs = useCallback(
    (imported: Song[]) => {
      if (imported.length === 0) return;
      stopDemoPlayback();
      progressHighWaterRef.current = 0;
      const importedIds = new Set(imported.map((s) => s.id));
      setSongs((prev) => {
        // Protect built-in songs and avoid duplicate custom IDs
        const existingBuiltIns = prev.filter((s) => BUILT_IN_SONG_IDS.has(s.id));
        const existingCustom = prev.filter(
          (s) => !BUILT_IN_SONG_IDS.has(s.id) && !importedIds.has(s.id)
        );
        const updatedCustom = [...existingCustom, ...imported];
        try {
          localStorage.setItem(SONGS_KEY, JSON.stringify(updatedCustom));
        } catch {
          // ignore storage quota errors
        }
        return [...existingBuiltIns, ...updatedCustom];
      });
      const first = imported[0];
      setAppMode('practice');
      appModeRef.current = 'practice';
      setIsRenamingSongTitle(false);
      setSelectedSongId(first.id);
      setPendingLoopStart(null);
      setIsBarSelectMode(false);
      setLoop({ enabled: false, startMeasure: 1, endMeasure: first.totalMeasures });
      setCustomPianoRhMidi(null);
      setCustomChordId(null);
      setMeasureChordOverrides({});
      setNoteStatuses({});
      setCurrentIndex(getFirstPlayableIndex(first));
      const nextBpm = Math.max(36, Math.min(220, first.defaultBpm || 92));
      setSettings((prev) => ({ ...prev, bpm: nextBpm }));
      settingsRef.current = { ...settingsRef.current, bpm: nextBpm };
      holdStartRef.current = null;
      pitchHistoryRef.current = [];
      setLatestPitch(null);
      setFeedback(micActive ? { kind: 'listening' } : { kind: 'idle' });
      setReplaceNotice(
        imported.length === 1
          ? `Imported "${first.title}" (${first.totalMeasures} bars) into custom songs.`
          : `Imported ${imported.length} songs (${first.title} and ${imported.length - 1} more).`
      );
    },
    [micActive]
  );

  const handleRenameCustomSong = useCallback((songId: string, rawTitle: string) => {
    if (BUILT_IN_SONG_IDS.has(songId)) return;
    const trimmed = rawTitle.trim().slice(0, 100);
    if (!trimmed) return;
    setSongs((prev) => {
      const updated = prev.map((s) => (s.id === songId ? { ...s, title: trimmed } : s));
      const customOnly = updated.filter((s) => !BUILT_IN_SONG_IDS.has(s.id));
      try {
        localStorage.setItem(SONGS_KEY, JSON.stringify(customOnly));
      } catch {
        // ignore storage quota errors
      }
      return updated;
    });
    setReplaceNotice(`Renamed song to "${trimmed}".`);
  }, []);

  const handleDeleteCustomSong = useCallback(
    (songId: string) => {
      if (BUILT_IN_SONG_IDS.has(songId)) return;
      const target = songs.find((s) => s.id === songId);
      setSongs((prev) => {
        const updated = prev.filter((s) => s.id !== songId || BUILT_IN_SONG_IDS.has(s.id));
        const customOnly = updated.filter((s) => !BUILT_IN_SONG_IDS.has(s.id));
        try {
          if (customOnly.length > 0) {
            localStorage.setItem(SONGS_KEY, JSON.stringify(customOnly));
          } else {
            localStorage.removeItem(SONGS_KEY);
          }
        } catch {
          // ignore storage quota errors
        }
        return updated;
      });
      if (selectedSongId === songId) {
        const fallback =
          getCachedBuiltInSong(SONG_LIBRARY[0].id) ?? createStubSong(SONG_LIBRARY[0]);
        setSelectedSongId(fallback.id);
        setLoop({ enabled: false, startMeasure: 1, endMeasure: fallback.totalMeasures });
        setCurrentIndex(fallback.events.length > 0 ? getFirstPlayableIndex(fallback) : 0);
        setNoteStatuses({});
      }
      setSongOctaveShifts((prev) => {
        if (!(songId in prev)) return prev;
        const next = { ...prev };
        delete next[songId];
        songOctaveShiftsRef.current = next;
        return next;
      });
      if (target) {
        setReplaceNotice(`Removed "${target.title}" from custom songs.`);
      }
    },
    [songs, selectedSongId]
  );

  const handleSetBpm = useCallback((nextBpm: number) => {
    const clamped = Math.max(36, Math.min(220, Math.round(nextBpm)));
    setSettings((s) => ({ ...s, bpm: clamped }));
    settingsRef.current = { ...settingsRef.current, bpm: clamped };
  }, []);

  const handleShiftSongOctave = useCallback(
    (nextOctave: number) => {
      const clamped = clampOctaveShift(nextOctave);
      const id = rawSong.id;
      setSongOctaveShifts((prev) => {
        const next = { ...prev };
        if (clamped === 0) {
          delete next[id];
        } else {
          next[id] = clamped;
        }
        songOctaveShiftsRef.current = next;
        return next;
      });
      songRef.current = applyOctaveShiftToSong(rawSong, clamped);
      setCustomPianoRhMidi(null);
      setCustomChordId(null);
      setMeasureChordOverrides({});
    },
    [rawSong]
  );

  const openImportExportModal = useCallback((tab: 'import' | 'export' = 'import') => {
    setImportExportTab(tab);
    setIsImportExportOpen(true);
  }, []);

  const customSongs = useMemo(
    () => songs.filter((s) => !BUILT_IN_SONG_IDS.has(s.id)),
    [songs]
  );
  const hasCustomSongs = customSongs.length > 0;

  const builtInOrdered = useMemo(
    () =>
      [...SONG_LIBRARY].sort(
        (a, b) => (a.popularityRank ?? Number.MAX_SAFE_INTEGER) - (b.popularityRank ?? Number.MAX_SAFE_INTEGER)
      ),
    []
  );
  const practiceRegionCounts = useMemo(() => {
    const counts = new Map<UrlSongRegion, number>();
    for (const s of builtInOrdered) {
      const r: UrlSongRegion = s.region ?? 'International';
      counts.set(r, (counts.get(r) ?? 0) + 1);
    }
    for (const s of customSongs) {
      const r: UrlSongRegion = s.region ?? 'Custom';
      counts.set(r, (counts.get(r) ?? 0) + 1);
    }
    return counts;
  }, [builtInOrdered, customSongs]);
  const filteredBuiltInForPicker = useMemo(() => {
    if (practiceRegionFilter === 'all') return builtInOrdered;
    return builtInOrdered.filter((s) => (s.region ?? 'International') === practiceRegionFilter);
  }, [builtInOrdered, practiceRegionFilter]);
  const filteredCustomForPicker = useMemo(() => {
    if (practiceRegionFilter === 'all') return customSongs;
    return customSongs.filter((s) => (s.region ?? 'Custom') === practiceRegionFilter);
  }, [customSongs, practiceRegionFilter]);
  const activeSongAccent = useMemo(() => {
    const idx = Math.max(0, songs.findIndex((s) => s.id === song.id));
    return getSongAccentColor(song, idx);
  }, [song, songs]);

  const handleHearTarget = useCallback(() => {
    if (!targetNote || targetNote.isRest) return;
    const secPerBeat = 60 / Math.max(36, settings.bpm);
    const dur = Math.max(0.95, targetNote.beats * secPerBeat * 1.15);

    if (settings.instrument === 'piano') {
      const rh = getPianoMelodyMidi(targetNote);
      if (settings.pianoHandPractice === 'right') {
        if (rh !== null) pianoSynth.playMidi(rh, dur, 0.28);
      } else if (settings.pianoHandPractice === 'left') {
        pianoSynth.playBothHands(null, activeLhOption.midis, settings.leftHandStyle, dur);
      } else {
        pianoSynth.playBothHands(rh, activeLhOption.midis, settings.leftHandStyle, dur);
      }
      return;
    }

    if (settings.instrument === 'flute') {
      const fm = getWindTargetMidi(targetNote, settings.fluteModel);
      if (fm !== null) fluteSynth.playMidi(fm, dur, 0.24, getFluteSynthOptions(settings.fluteModel));
      return;
    }

    if (targetNote.soundingMidi === undefined) return;
    guitarSynth.playMidi(targetNote.soundingMidi, dur);
  }, [targetNote, settings.bpm, settings.instrument, settings.fluteModel, settings.pianoHandPractice, settings.leftHandStyle, activeLhOption, getFluteSynthOptions]);

  const runPlaybackSequence = useCallback(
    (
      withDetection: boolean,
      overrides?: {
        songOverride?: Song;
        startIndexOverride?: number;
        loopOverride?: LoopRange;
      }
    ) => {
      if (demoTimerRef.current !== null) {
        window.clearTimeout(demoTimerRef.current);
        demoTimerRef.current = null;
      }
      const targetSong = overrides?.songOverride ?? song;
      const activeLoop = overrides?.loopOverride ?? loopRef.current;
      const firstPlayable = Math.max(0, getFirstPlayableIndex(targetSong));
      const hasLaterPlayable = getNextPlayableIndex(targetSong, currentIndex) !== -1;
      const isAtSongEnd =
        feedback.kind === 'complete' ||
        currentIndex >= targetSong.events.length - 1 ||
        !hasLaterPlayable;
      let startIdx =
        overrides?.startIndexOverride !== undefined
          ? overrides.startIndexOverride
          : isAtSongEnd
          ? firstPlayable
          : currentIndex;

      if (activeLoop.enabled) {
        const bounds = getLoopEventBounds(
          targetSong,
          activeLoop.startMeasure,
          activeLoop.endMeasure
        );
        if (
          startIdx < bounds.startEventIdx ||
          startIdx > bounds.endEventIdx ||
          (overrides?.startIndexOverride === undefined &&
            (feedback.kind === 'complete' || startIdx >= bounds.lastPlayableIdx))
        ) {
          startIdx = bounds.firstPlayableIdx;
        }
      }

      if (overrides?.startIndexOverride === undefined && (feedback.kind === 'complete' || (withDetection && isAtSongEnd))) {
        setNoteStatuses({});
      }

      setShowFireworks(false);
      isSongCompletedRef.current = false;

      if (withDetection) {
        playAlongMatchedIdsRef.current = new Set();
        setPlayAlongStats({ matched: 0, attempted: 0 });
        setIsPlayAlong(true);
        isPlayAlongRef.current = true;
        setIsPlayingDemo(false);
        setFeedback({ kind: 'listening' });
      } else {
        setIsPlayingDemo(true);
        setIsPlayAlong(false);
        isPlayAlongRef.current = false;
        setFeedback({ kind: 'idle' });
      }

      let lastPlayedMeasure = -1;

      const stepEvent = (idx: number) => {
        const activeSong = overrides?.songOverride ?? songRef.current;
        const activeSettings = settingsRef.current;
        const ev = activeSong.events[idx];
        if (!ev) {
          isSongCompletedRef.current = true;
          if (demoTimerRef.current !== null) {
            window.clearTimeout(demoTimerRef.current);
            demoTimerRef.current = null;
          }
          setIsPlayingDemo(false);
          setIsPlayAlong(false);
          isPlayAlongRef.current = false;
          if (withDetection) {
            setFeedback({ kind: 'complete' });
          }
          setCompletedMode(withDetection ? 'practice' : 'listen');
          setShowFireworks(true);
          return;
        }
        setCurrentIndex(idx);
        holdStartRef.current = null;
        pitchHistoryRef.current = [];
        if (withDetection && !ev.isRest) {
          setPlayAlongStats((prev) => ({ ...prev, attempted: prev.attempted + 1 }));
        }

        const msPerBeat = 60000 / Math.max(36, activeSettings.bpm);
        const durMs = ev.beats * msPerBeat;
        playbackEventTimingRef.current = {
          index: idx,
          startAtMs: performance.now(),
          durMs,
        };
        const shouldPlayGuide = !withDetection || playAlongGuideAudioRef.current;

        if (activeSettings.instrument !== 'piano') {
          lastPlayedMeasure = -1;
        }

        if (shouldPlayGuide) {
          if (activeSettings.instrument === 'piano') {
            // Always play both hands shown on the Grand Staff during playback
            // ("Advance on" only selects which hand(s) drive cursor advancement in practice).
            const rh = !ev.isRest ? getPianoMelodyMidi(ev) : null;
            const shouldPlayLh = ev.measure !== lastPlayedMeasure;

            if (shouldPlayLh) {
              lastPlayedMeasure = ev.measure;
              const anchorEv = activeSong.events.find(
                (e) => e.measure === ev.measure && !e.isRest
              );
              const anchorMidi = getPianoMelodyMidi(anchorEv) ?? 60;
              const measureChord =
                measureChordOverridesRef.current[ev.measure] ??
                getChordOptionsForRightHandNote(anchorMidi, activeSong.keySignature)[0];
              const lhOpt = buildLeftHandOption(activeSettings.leftHandStyle, measureChord);
              const measureSec =
                (activeSong.timeSignature.beatsPerMeasure *
                  (4 / activeSong.timeSignature.beatUnit) *
                  msPerBeat) /
                1000;
              pianoSynth.playBothHands(
                rh,
                lhOpt.midis,
                activeSettings.leftHandStyle,
                measureSec
              );
            } else if (rh !== null) {
              pianoSynth.playMidi(rh, Math.max(0.45, (durMs / 1000) * 1.15), 0.24);
            }
          } else if (activeSettings.instrument === 'flute' && !ev.isRest) {
            const fm = getWindTargetMidi(ev, activeSettings.fluteModel);
            if (fm !== null) {
              fluteSynth.playMidi(
                fm,
                Math.max(0.42, (durMs / 1000) * 1.02),
                0.24,
                getFluteSynthOptions(activeSettings.fluteModel)
              );
            }
          } else if (!ev.isRest && ev.soundingMidi !== undefined) {
            guitarSynth.playMidi(ev.soundingMidi, Math.max(0.45, (durMs / 1000) * 1.05));
          }
        }

        const curLoop = overrides?.loopOverride ?? loopRef.current;
        let nextIdx = idx + 1;
        if (curLoop.enabled) {
          const bounds = getLoopEventBounds(
            activeSong,
            curLoop.startMeasure,
            curLoop.endMeasure
          );
          if (nextIdx > bounds.endEventIdx) {
            nextIdx = bounds.startEventIdx;
            lastPlayedMeasure = -1;
            if (withDetection) {
              playAlongMatchedIdsRef.current = new Set();
            }
          }
        }

        if (nextIdx >= 0 && nextIdx < activeSong.events.length) {
          demoTimerRef.current = window.setTimeout(() => stepEvent(nextIdx), durMs);
        } else {
          demoTimerRef.current = window.setTimeout(() => {
            isSongCompletedRef.current = true;
            demoTimerRef.current = null;
            playbackEventTimingRef.current = null;
            setIsPlayingDemo(false);
            setIsPlayAlong(false);
            isPlayAlongRef.current = false;
            if (withDetection) {
              setFeedback({ kind: 'complete' });
            }
            setCompletedMode(withDetection ? 'practice' : 'listen');
            setShowFireworks(true);
          }, durMs);
        }
      };

      stepEvent(startIdx);
    },
    [feedback.kind, song, currentIndex, getFluteSynthOptions]
  );

  // Hydrate the active built-in song on demand if it is still a metadata stub
  useEffect(() => {
    if (!BUILT_IN_SONG_IDS.has(selectedSongId)) return;
    const current = songs.find((s) => s.id === selectedSongId);
    if (current && current.events.length > 0) return;

    const resolveHydratedLoop = (loaded: Song): LoopRange => {
      const prev = loopRef.current;
      if (prev.enabled && prev.startMeasure >= 1 && prev.endMeasure >= prev.startMeasure) {
        const start = Math.max(1, Math.min(loaded.totalMeasures, prev.startMeasure));
        const end = Math.max(start, Math.min(loaded.totalMeasures, prev.endMeasure));
        return { enabled: true, startMeasure: start, endMeasure: end };
      }
      return { enabled: false, startMeasure: 1, endMeasure: loaded.totalMeasures };
    };

    const reqId = ++songLoadSeqRef.current;
    const cached = getCachedBuiltInSong(selectedSongId);
    if (cached) {
      const shouldAutoPlay = pendingAutoPlayRef.current === cached.id;
      if (shouldAutoPlay) pendingAutoPlayRef.current = null;
      const loadedFirstIdx = getFirstPlayableIndex(cached);
      const loadedLoop = resolveHydratedLoop(cached);
      const shiftedCached = applyOctaveShiftToSong(
        cached,
        clampOctaveShift(songOctaveShiftsRef.current[cached.id] ?? 0)
      );
      setSongs((prev) => prev.map((s) => (s.id === cached.id ? cached : s)));
      songRef.current = shiftedCached;
      loopRef.current = loadedLoop;
      setLoop(loadedLoop);
      setCurrentIndex(loadedFirstIdx);
      setIsLoadingSong(false);
      if (shouldAutoPlay && shiftedCached.events.length > 0) {
        runPlaybackSequence(false, {
          songOverride: shiftedCached,
          startIndexOverride: Math.max(0, loadedFirstIdx),
          loopOverride: loadedLoop,
        });
      }
      return;
    }

    setIsLoadingSong(true);
    loadBuiltInSong(selectedSongId)
      .then((loaded) => {
        if (songLoadSeqRef.current !== reqId) return;
        const shouldAutoPlay = pendingAutoPlayRef.current === loaded.id;
        if (shouldAutoPlay) pendingAutoPlayRef.current = null;
        const loadedFirstIdx = getFirstPlayableIndex(loaded);
        const loadedLoop = resolveHydratedLoop(loaded);
        const shiftedLoaded = applyOctaveShiftToSong(
          loaded,
          clampOctaveShift(songOctaveShiftsRef.current[loaded.id] ?? 0)
        );
        setSongs((prev) => prev.map((s) => (s.id === loaded.id ? loaded : s)));
        songRef.current = shiftedLoaded;
        loopRef.current = loadedLoop;
        setLoop(loadedLoop);
        setCurrentIndex(loadedFirstIdx);
        if (shouldAutoPlay && shiftedLoaded.events.length > 0) {
          runPlaybackSequence(false, {
            songOverride: shiftedLoaded,
            startIndexOverride: Math.max(0, loadedFirstIdx),
            loopOverride: loadedLoop,
          });
        }
      })
      .catch((err) => {
        if (songLoadSeqRef.current !== reqId) return;
        pendingAutoPlayRef.current = null;
        logClient('error', 'song-load', `Failed to load built-in song "${selectedSongId}"`, String(err));
      })
      .finally(() => {
        if (songLoadSeqRef.current === reqId) {
          setIsLoadingSong(false);
        }
      });
  }, [selectedSongId, songs, runPlaybackSequence]);

  // Persist app navigation and practice state into URL query parameters
  const lastPushKeyRef = useRef<string>('');
  useEffect(() => {
    const pushKey = `${appMode}|${appMode === 'game' ? activeGameId : ''}|${
      appMode === 'practice' ? selectedSongId : ''
    }`;
    const shouldPush = lastPushKeyRef.current !== '' && lastPushKeyRef.current !== pushKey;
    lastPushKeyRef.current = pushKey;

    writeUrlState(
      {
        mode: appMode,
        theme: settings.theme,
        songId: selectedSongId,
        defaultSongId: SONG_LIBRARY[0].id,
        instrument: settings.instrument,
        fluteModel: settings.fluteModel,
        bpm: settings.bpm,
        songDefaultBpm: song.defaultBpm || 92,
        loopEnabled: loop.enabled,
        loopStart: loop.startMeasure,
        loopEnd: loop.endMeasure,
        autoScroll: settings.autoScroll,
        colorNotes: settings.colorNotes,
        gameId: activeGameId,
        songsView: songsLibraryFilter.viewMode,
        songsCategory: songsLibraryFilter.category,
        songsRegion: songsLibraryFilter.region,
        songsQuery: songsLibraryFilter.query,
      },
      shouldPush ? 'push' : 'replace'
    );
  }, [
    appMode,
    activeGameId,
    selectedSongId,
    settings.theme,
    settings.instrument,
    settings.fluteModel,
    settings.bpm,
    settings.autoScroll,
    settings.colorNotes,
    song.defaultBpm,
    loop.enabled,
    loop.startMeasure,
    loop.endMeasure,
    songsLibraryFilter.viewMode,
    songsLibraryFilter.category,
    songsLibraryFilter.region,
    songsLibraryFilter.query,
  ]);

  // Sync browser Back/Forward navigation back into React state
  useEffect(() => {
    const onPopState = () => {
      const u = readUrlState();
      const nextMode = u.mode ?? 'practice';
      setAppMode(nextMode);
      appModeRef.current = nextMode;
      setActiveGameId(u.gameId ?? 'hub');
      const nextSongId = u.songId ?? SONG_LIBRARY[0].id;
      setSelectedSongId((prev) =>
        songs.some((s) => s.id === nextSongId) ? nextSongId : prev
      );
      setSettings((prev) => ({
        ...prev,
        ...(u.theme ? { theme: u.theme } : {}),
        instrument: u.instrument ?? 'guitar',
        ...(u.fluteModel ? { fluteModel: u.fluteModel } : {}),
        ...(u.bpm !== undefined ? { bpm: u.bpm } : {}),
        autoScroll: u.autoScroll ?? true,
        colorNotes: u.colorNotes ?? false,
      }));
      if (u.loopStart !== undefined && u.loopEnd !== undefined) {
        setLoop({ enabled: true, startMeasure: u.loopStart, endMeasure: u.loopEnd });
      } else {
        setLoop((prev) => (prev.enabled ? { ...prev, enabled: false } : prev));
      }
      if (nextMode === 'songs') {
        setSongsLibraryFilter({
          viewMode: u.songsView ?? 'grid',
          category: u.songsCategory ?? 'all',
          region: u.songsRegion ?? 'all',
          query: u.songsQuery ?? '',
        });
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [songs]);

  const handleToggleDemoPlay = useCallback(() => {
    if (isPlayingDemo) {
      stopDemoPlayback();
      return;
    }
    if (isPlayAlong) stopDemoPlayback();
    runPlaybackSequence(false);
  }, [isPlayingDemo, isPlayAlong, stopDemoPlayback, runPlaybackSequence]);

  const startPracticeSession = useCallback(
    async (forceRestart = false) => {
      stopDemoPlayback();
      setShowFireworks(false);
      isSongCompletedRef.current = false;
      playAlongMatchedIdsRef.current = new Set();
      setPlayAlongStats({ matched: 0, attempted: 0 });
      setIsPlayAlong(true);
      isPlayAlongRef.current = true;

      if (
        !micEngineRef.current?.isRunning() &&
        micPermission !== 'denied' &&
        micPermission !== 'unsupported'
      ) {
        await startMic(true);
      }

      cooldownUntilRef.current = 0;

      if (settingsRef.current.playMode === 'free') {
        if (forceRestart) {
          progressHighWaterRef.current = 0;
          setNoteStatuses({});
          runPlaybackSequence(true, {
            startIndexOverride: Math.max(0, getFirstPlayableIndex(song)),
          });
        } else {
          runPlaybackSequence(true);
        }
        return;
      }

      const hasLaterPlayable = getNextPlayableIndex(song, currentIndex) !== -1;
      const isAtSongEnd =
        !loopRef.current.enabled &&
        (feedback.kind === 'complete' ||
          currentIndex >= song.events.length - 1 ||
          !hasLaterPlayable);
      if (forceRestart || feedback.kind === 'complete' || isAtSongEnd) {
        progressHighWaterRef.current = 0;
        setNoteStatuses({});
        setCurrentIndex(Math.max(0, getFirstPlayableIndex(song)));
      } else if (song.events[currentIndex]?.isRest) {
        const nextPlayable = getNextPlayableIndex(song, currentIndex);
        setCurrentIndex(nextPlayable >= 0 ? nextPlayable : Math.max(0, getFirstPlayableIndex(song)));
      }
      setFeedback({
        kind: micEngineRef.current?.isRunning() ? 'listening' : 'idle',
      });
    },
    [stopDemoPlayback, micPermission, startMic, runPlaybackSequence, feedback.kind, song, currentIndex]
  );

  const handleTogglePlayAlong = useCallback(async () => {
    if (isPlayAlong) {
      stopDemoPlayback();
      stopMic();
      return;
    }
    await startPracticeSession(false);
  }, [isPlayAlong, stopDemoPlayback, stopMic, startPracticeSession]);

  const handleSetPlayMode = useCallback(
    (nextMode: 'wait' | 'free') => {
      setSettings((s) => ({ ...s, playMode: nextMode }));
      settingsRef.current = { ...settingsRef.current, playMode: nextMode };
      if (!isPlayAlongRef.current) return;

      if (nextMode === 'wait') {
        if (demoTimerRef.current !== null) {
          window.clearTimeout(demoTimerRef.current);
          demoTimerRef.current = null;
        }
        pianoSynth.stopScheduled();
        setFeedback({ kind: 'listening' });
      } else {
        if (demoTimerRef.current !== null) {
          window.clearTimeout(demoTimerRef.current);
          demoTimerRef.current = null;
        }
        runPlaybackSequence(true);
      }
    },
    [runPlaybackSequence]
  );

  const handleSelectLayoutMode = useCallback((mode: WorkspaceLayoutMode) => {
    setWorkspaceLayout(createLayoutPreset(mode));
  }, []);

  const handleTogglePanel = useCallback((id: PracticePanelId) => {
    setWorkspaceLayout((prev) => ({
      ...prev,
      panels: prev.panels.map((p) => (p.id === id ? { ...p, visible: !p.visible } : p)),
    }));
  }, []);

  const handleMovePanel = useCallback((id: PracticePanelId, dir: -1 | 1) => {
    setWorkspaceLayout((prev) => {
      const idx = prev.panels.findIndex((p) => p.id === id);
      const targetIdx = idx + dir;
      if (idx === -1 || targetIdx < 0 || targetIdx >= prev.panels.length) return prev;
      const next = [...prev.panels];
      const [item] = next.splice(idx, 1);
      next.splice(targetIdx, 0, item);
      return { ...prev, panels: next };
    });
  }, []);

  const handleTogglePanelSpan = useCallback((id: PracticePanelId) => {
    setWorkspaceLayout((prev) => ({
      ...prev,
      panels: prev.panels.map((p) =>
        p.id === id ? { ...p, span: p.span === 'half' ? 'full' : 'half' } : p
      ),
    }));
  }, []);

  const handleResetLayout = useCallback(() => {
    setWorkspaceLayout(createLayoutPreset('compact'));
  }, []);

  const handleSelectNote = (index: number) => {
    stopDemoPlayback();
    setShowFireworks(false);
    isSongCompletedRef.current = false;
    const ev = song.events[index];
    if (!ev || ev.isRest) return;
    if (index < currentIndex) {
      progressHighWaterRef.current = 0;
    }
    setCurrentIndex(index);
    setCustomPianoRhMidi(null);
    setCustomChordId(null);
    holdStartRef.current = null;
    pitchHistoryRef.current = [];
    setFeedback(micActive ? { kind: 'listening' } : { kind: 'idle' });
    if (settings.instrument === 'piano') {
      const rh = getPianoMelodyMidi(ev);
      const anchorEv = song.events.find(
        (e) => e.measure === ev.measure && !e.isRest
      );
      const anchorMidi = getPianoMelodyMidi(anchorEv) ?? rh ?? 60;
      const measureChord =
        measureChordOverridesRef.current[ev.measure] ??
        getChordOptionsForRightHandNote(anchorMidi, song.keySignature)[0];
      const lhOpt = buildLeftHandOption(settings.leftHandStyle, measureChord);
      pianoSynth.playBothHands(rh, lhOpt.midis, settings.leftHandStyle, 1.45);
    } else if (settings.instrument === 'flute') {
      const fm = getWindTargetMidi(ev, settings.fluteModel);
      if (fm !== null) fluteSynth.playMidi(fm, 1.05, 0.24, getFluteSynthOptions(settings.fluteModel));
    } else if (ev.soundingMidi !== undefined) {
      guitarSynth.playMidi(ev.soundingMidi, 1.1);
    }
  };

  const handlePluckFretboard = (soundingMidi: number) => {
    guitarSynth.playMidi(soundingMidi, 1.25);
    if (isRecordingRef.current) {
      appendRecordedNote(soundingMidi, 'guitar', 420);
    }
    // In Record Song mode, keep interaction strictly isolated from Practice cursor/coach
    if (appModeRef.current === 'record' || feedback.kind === 'complete') return;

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

  const handlePlayFluteNote = (midi: number) => {
    const refHz = getWindReferenceHz(settings.fluteModel);
    fluteSynth.playMidi(midi, 1.1, 0.24, getFluteSynthOptions(settings.fluteModel));
    if (isRecordingRef.current) {
      appendRecordedNote(midi, 'flute', 420);
    }
    if (appModeRef.current === 'record' || feedback.kind === 'complete') return;

    const fakeReading: PitchReading = {
      frequency: refHz * Math.pow(2, (midi - 69) / 12),
      rms: 0.25,
      clarity: 1,
      midi,
      noteName: midiToNoteLabel(midi).replace(/\d+$/, ''),
      octave: Math.floor(midi / 12) - 1,
      label: midiToNoteLabel(midi),
      cents: 0,
      timestamp: performance.now(),
    };
    setLatestPitch(fakeReading);
    evaluatePitchAgainstTarget(fakeReading, true);
  };

  const handlePressPianoKey = useCallback(
    (midi: number) => {
      pianoSynth.playMidi(midi, 1.35, 0.26);
      setLastPressedPianoMidi(midi);
      window.setTimeout(() => {
        setLastPressedPianoMidi((cur) => (cur === midi ? null : cur));
      }, 280);

      if (isRecordingRef.current) {
        appendRecordedNote(midi, 'piano', 420);
      }

      // In Record Song mode, do NOT touch practice chords, cursor, or auto-scroll
      if (appModeRef.current === 'record') return;

      // Right-hand key press immediately updates Left-Hand accompaniment options!
      if (midi >= 60) {
        setCustomPianoRhMidi(midi);
        setCustomChordId(null);
      }

      if (feedback.kind === 'complete') return;

      const fakeReading: PitchReading = {
        frequency: 440 * Math.pow(2, (midi - 69) / 12),
        rms: 0.25,
        clarity: 1,
        midi,
        noteName: midiToNoteLabel(midi).replace(/\d+$/, ''),
        octave: Math.floor(midi / 12) - 1,
        label: midiToNoteLabel(midi),
        cents: 0,
        timestamp: performance.now(),
      };
      setLatestPitch(fakeReading);
      evaluatePitchAgainstTarget(fakeReading, true);
    },
    [evaluatePitchAgainstTarget, feedback.kind, appendRecordedNote]
  );

  const handleToggleRecord = useCallback(async () => {
    if (isRecordingRef.current) {
      stopRecordingSession();
      if (recStartedMicRef.current) {
        recStartedMicRef.current = false;
        stopMic();
      }
      return;
    }
    stopDemoPlayback();
    stopRecordingPlayback();
    setCurrentIdentification(null);
    setIdentifyError(null);
    setRecordedNotes([]);
    setRecUndoStack([]);
    setLoadedTakeId(null);
    setRecElapsedMs(0);
    recLastMicSeenRef.current = null;
    recMicCandidateRef.current = null;
    recLastSilenceAtRef.current = null;

    // Automatically open the microphone when the user presses Record
    if (!micEngineRef.current?.isRunning()) {
      setRecStartingMic(true);
      const started = await startMic();
      setRecStartingMic(false);
      recStartedMicRef.current = started;
    } else {
      recStartedMicRef.current = false;
    }

    recStartRef.current = performance.now();
    isRecordingRef.current = true;
    setIsRecording(true);
    recTimerRef.current = window.setInterval(() => {
      setRecElapsedMs(Math.max(0, performance.now() - recStartRef.current));
    }, 60);
  }, [stopRecordingSession, stopDemoPlayback, stopRecordingPlayback, startMic, stopMic]);

  const playNotesSequence = useCallback(
    (notes: RecordedNote[], inst: PracticeSettings['instrument']) => {
      if (notes.length === 0) return;
      stopDemoPlayback();
      stopRecordingSession();
      stopRecordingPlayback();

      setIsPlayingRecording(true);
      const firstStart = notes[0].startMs;
      const last = notes[notes.length - 1];
      const totalMs = Math.max(400, last.startMs - firstStart + last.durationMs + 250);
      recPlayStartRef.current = performance.now();

      const synth =
        inst === 'piano' ? pianoSynth : inst === 'flute' ? fluteSynth : guitarSynth;
      notes.forEach((n) => {
        const delay = Math.max(0, n.startMs - firstStart);
        const durSec = Math.max(0.28, n.durationMs / 1000);
        const t = window.setTimeout(() => {
          setActivePlaybackNoteId(n.id);
          synth.playMidi(n.midi, durSec, 0.26);
        }, delay);
        recPlayTimersRef.current.push(t);
      });

      const endTimer = window.setTimeout(() => {
        stopRecordingPlayback();
      }, totalMs);
      recPlayTimersRef.current.push(endTimer);

      const tick = () => {
        const elapsed = performance.now() - recPlayStartRef.current;
        setPlaybackTimeMs(firstStart + elapsed);
        if (elapsed < totalMs) {
          recPlayRafRef.current = requestAnimationFrame(tick);
        }
      };
      recPlayRafRef.current = requestAnimationFrame(tick);
    },
    [stopDemoPlayback, stopRecordingSession, stopRecordingPlayback]
  );

  const handleToggleRecordingPlayback = useCallback(() => {
    if (isPlayingRecording) {
      stopRecordingPlayback();
      return;
    }
    playNotesSequence(recordedNotes, settings.instrument);
  }, [isPlayingRecording, stopRecordingPlayback, playNotesSequence, recordedNotes, settings.instrument]);

  const handleClearRecording = useCallback(() => {
    stopRecordingSession();
    stopRecordingPlayback();
    setRecordedNotes([]);
    setRecUndoStack([]);
    setLoadedTakeId(null);
    setRecElapsedMs(0);
    setCurrentIdentification(null);
    setIdentifyError(null);
    setIdentifyStatus(null);
  }, [stopRecordingSession, stopRecordingPlayback]);

  const pushRecUndo = useCallback((snapshot: RecordedNote[]) => {
    setRecUndoStack((prev) => [...prev.slice(-24), snapshot]);
  }, []);

  const handleUndoRecordingEdit = useCallback(() => {
    setRecUndoStack((prev) => {
      if (prev.length === 0) return prev;
      const last = prev[prev.length - 1];
      setRecordedNotes(last);
      setCurrentIdentification(null);
      return prev.slice(0, -1);
    });
  }, []);

  const handleDeleteRecordedNote = useCallback(
    (noteId: string) => {
      setRecordedNotes((prev) => {
        const next = prev.filter((n) => n.id !== noteId);
        if (next.length === prev.length) return prev;
        pushRecUndo(prev);
        return next;
      });
      setCurrentIdentification(null);
    },
    [pushRecUndo]
  );

  const handleNudgeRecordedNotePitch = useCallback(
    (noteId: string, semitones: number) => {
      setRecordedNotes((prev) => {
        const idx = prev.findIndex((n) => n.id === noteId);
        if (idx === -1) return prev;
        const target = prev[idx];
        const nextMidi = Math.max(21, Math.min(108, target.midi + semitones));
        if (nextMidi === target.midi) return prev;
        pushRecUndo(prev);
        const copy = [...prev];
        copy[idx] = {
          ...target,
          midi: nextMidi,
          label: midiToNoteLabel(nextMidi).replace('#', '♯'),
        };
        if (settingsRef.current.instrument === 'piano') pianoSynth.playMidi(nextMidi, 0.7, 0.24);
        else if (settingsRef.current.instrument === 'flute')
          fluteSynth.playMidi(nextMidi, 0.7, 0.24, getFluteSynthOptions());
        else guitarSynth.playMidi(nextMidi, 0.7);
        return copy;
      });
      setCurrentIdentification(null);
    },
    [pushRecUndo]
  );

  const handleNudgeRecordedNoteDuration = useCallback(
    (noteId: string, deltaMs: number) => {
      setRecordedNotes((prev) => {
        const idx = prev.findIndex((n) => n.id === noteId);
        if (idx === -1) return prev;
        const target = prev[idx];
        const nextDur = Math.max(80, Math.min(4000, Math.round(target.durationMs + deltaMs)));
        if (nextDur === target.durationMs) return prev;
        pushRecUndo(prev);
        const copy = [...prev];
        copy[idx] = { ...target, durationMs: nextDur };
        return copy;
      });
      setCurrentIdentification(null);
    },
    [pushRecUndo]
  );

  const handleTrimShortNotes = useCallback(
    (minDurationMs = 150) => {
      setRecordedNotes((prev) => {
        const next = prev.filter((n) => n.durationMs >= minDurationMs);
        if (next.length === prev.length || next.length === 0) return prev;
        pushRecUndo(prev);
        return next;
      });
      setCurrentIdentification(null);
    },
    [pushRecUndo]
  );

  const handleCompactRecordingGaps = useCallback(() => {
    setRecordedNotes((prev) => {
      if (prev.length < 2) return prev;
      pushRecUndo(prev);
      let cursor = 0;
      return prev.map((n) => {
        const next = { ...n, startMs: cursor };
        cursor += Math.max(120, n.durationMs + 40);
        return next;
      });
    });
    setCurrentIdentification(null);
  }, [pushRecUndo]);

  const handleSaveTake = useCallback(
    (name: string) => {
      if (recordedNotes.length === 0) return;
      const take: RecordedTake = {
        id: `take-${Date.now()}`,
        name,
        createdAt: new Date().toISOString(),
        instrument: settings.instrument,
        estimatedBpm: estimateBpmFromNotes(recordedNotes),
        notes: recordedNotes,
        identification: currentIdentification ?? undefined,
      };
      setSavedTakes((prev) => {
        const next = [take, ...prev].slice(0, 40);
        saveRecordedTakes(next);
        return next;
      });
      setLoadedTakeId(take.id);
      setReplaceNotice(`Saved recording "${name}".`);
    },
    [recordedNotes, settings.instrument, currentIdentification]
  );

  const handleUpdateLoadedTake = useCallback(() => {
    if (!loadedTakeId || recordedNotes.length === 0) return;
    setSavedTakes((prev) => {
      const next = prev.map((t) =>
        t.id === loadedTakeId
          ? {
              ...t,
              estimatedBpm: estimateBpmFromNotes(recordedNotes),
              notes: recordedNotes,
              identification: currentIdentification ?? undefined,
            }
          : t
      );
      saveRecordedTakes(next);
      return next;
    });
  }, [loadedTakeId, recordedNotes, currentIdentification]);

  const handleLoadTake = useCallback(
    (take: RecordedTake) => {
      stopRecordingSession();
      stopRecordingPlayback();
      setRecordedNotes(take.notes);
      setRecUndoStack([]);
      setLoadedTakeId(take.id);
      setCurrentIdentification(take.identification ?? null);
      setIdentifyError(null);
      setIdentifyStatus(null);
      const last = take.notes[take.notes.length - 1];
      setRecElapsedMs(last ? last.startMs + last.durationMs : 0);
    },
    [stopRecordingSession, stopRecordingPlayback]
  );

  const handlePlayTake = useCallback(
    (take: RecordedTake) => {
      handleLoadTake(take);
      playNotesSequence(take.notes, take.instrument);
    },
    [handleLoadTake, playNotesSequence]
  );

  const handleDeleteTake = useCallback((takeId: string) => {
    setSavedTakes((prev) => {
      const next = prev.filter((t) => t.id !== takeId);
      saveRecordedTakes(next);
      return next;
    });
    setLoadedTakeId((cur) => (cur === takeId ? null : cur));
  }, []);

  const handleOpenRecordingOnStaff = useCallback(
    (take?: RecordedTake) => {
      const targetTake: RecordedTake | null = take
        ? take
        : recordedNotes.length > 0
        ? {
            id: `live-${Date.now()}`,
            name:
              currentIdentification?.bestGuess &&
              currentIdentification.bestGuess !== 'See AI analysis below'
                ? currentIdentification.bestGuess
                : `${
                    settings.instrument === 'piano'
                      ? 'Piano'
                      : settings.instrument === 'flute'
                      ? 'Flute'
                      : 'Guitar'
                  } Recording`,
            createdAt: new Date().toISOString(),
            instrument: settings.instrument,
            estimatedBpm: estimateBpmFromNotes(recordedNotes),
            notes: recordedNotes,
            identification: currentIdentification ?? undefined,
          }
        : null;
      if (!targetTake) return;

      const newSong = recordedTakeToSong(targetTake);
      setSongs((prev) => {
        const existingBuiltIns = prev.filter((s) => BUILT_IN_SONG_IDS.has(s.id));
        const existingCustom = prev.filter(
          (s) => !BUILT_IN_SONG_IDS.has(s.id) && s.id !== newSong.id
        );
        const updatedCustom = [...existingCustom, newSong];
        try {
          localStorage.setItem(SONGS_KEY, JSON.stringify(updatedCustom));
        } catch {
          // ignore
        }
        return [...existingBuiltIns, ...updatedCustom];
      });
      setSelectedSongId(newSong.id);
      setLoop({ enabled: false, startMeasure: 1, endMeasure: newSong.totalMeasures });
      setCustomPianoRhMidi(null);
      setCustomChordId(null);
      setMeasureChordOverrides({});
      setNoteStatuses({});
      setCurrentIndex(getFirstPlayableIndex(newSong));
      setSettings((prev) => ({
        ...prev,
        instrument: targetTake.instrument,
        bpm: newSong.defaultBpm,
      }));
      setReplaceNotice(`Opened "${newSong.title}" on the main staff.`);
      setAppMode('practice');
      appModeRef.current = 'practice';
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    },
    [recordedNotes, currentIdentification, settings.instrument]
  );

  const handleSwitchMode = useCallback(
    (nextMode: 'practice' | 'songs' | 'record' | 'game' | 'tuner') => {
      if (nextMode === appModeRef.current) return;
      stopDemoPlayback();
      stopRecordingPlayback();
      if (appModeRef.current === 'record' && isRecordingRef.current) {
        stopRecordingSession();
        if (recStartedMicRef.current) {
          recStartedMicRef.current = false;
          stopMic();
        }
      }
      if (appModeRef.current === 'game' && nextMode !== 'game') {
        gameMicHandlerRef.current = null;
        gameSpectrumHandlerRef.current = null;
      }
      if (appModeRef.current === 'tuner' && nextMode !== 'tuner') {
        tunerMicHandlerRef.current = null;
        tunerParamsRef.current = null;
      }
      if (nextMode !== 'practice') {
        setIsFretboardPopup(false);
      }
      setAppMode(nextMode);
      appModeRef.current = nextMode;
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    },
    [stopDemoPlayback, stopRecordingPlayback, stopRecordingSession, stopMic]
  );

  const handleIdentifyRecording = useCallback(async () => {
    if (recordedNotes.length < 3) {
      setIdentifyError('Record at least 3 notes first so AI can identify the melody.');
      return;
    }
    setIsIdentifying(true);
    setIdentifyError(null);
    setIdentifyStatus('Connecting to OpenRouter…');
    try {
      const result = await identifyRecordingWithOpenRouter({
        apiKey: aiPrefs.keys.openrouter ?? '',
        model: aiPrefs.models.openrouter ?? 'openrouter/auto:free',
        notes: recordedNotes,
        instrument: settings.instrument,
        onStatus: (msg) => setIdentifyStatus(msg),
      });
      setCurrentIdentification(result);
      setIdentifyStatus(null);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setIdentifyError(msg);
      logClient('error', 'recorder', `OpenRouter identify failed: ${msg}`, undefined, { error: err });
    } finally {
      setIsIdentifying(false);
    }
  }, [recordedNotes, aiPrefs.keys.openrouter, aiPrefs.models.openrouter, settings.instrument]);

  const handleSelectChordOption = (chord: ChordOption) => {
    if (customPianoRhMidi !== null) {
      setCustomChordId(chord.id);
    } else {
      setMeasureChordOverrides((prev) => ({ ...prev, [activeMeasure]: chord }));
    }
    const preview = buildLeftHandOption(settings.leftHandStyle, chord);
    pianoSynth.playBothHands(activePianoRhMidi, preview.midis, settings.leftHandStyle, 1.5);
  };

  const handleSelectLeftHandStyle = (style: PracticeSettings['leftHandStyle'], option: LeftHandOption) => {
    setSettings((s) => ({ ...s, leftHandStyle: style }));
    pianoSynth.playBothHands(activePianoRhMidi, option.midis, style, 1.5);
  };

  const handleAuditionLeftHandOption = (option: LeftHandOption) => {
    pianoSynth.playBothHands(activePianoRhMidi, option.midis, option.id, 1.6);
  };

  const handlePrev = useCallback(() => {
    stopDemoPlayback();
    setShowFireworks(false);
    isSongCompletedRef.current = false;
    const prevIdx = getPrevPlayableIndex(song, currentIndex);
    if (prevIdx !== -1) {
      progressHighWaterRef.current = 0;
      setCurrentIndex(prevIdx);
      setCustomPianoRhMidi(null);
      setCustomChordId(null);
      setFeedback(micActive ? { kind: 'listening' } : { kind: 'idle' });
    }
  }, [song, currentIndex, micActive, stopDemoPlayback]);

  const handleSkip = useCallback(() => {
    stopDemoPlayback();
    setCustomPianoRhMidi(null);
    setCustomChordId(null);
    advanceCursor('skipped');
    setFeedback((prev) =>
      prev.kind === 'complete' ? prev : micActive ? { kind: 'listening' } : { kind: 'idle' }
    );
  }, [advanceCursor, micActive, stopDemoPlayback]);

  const handleDismissFireworks = useCallback(() => {
    setShowFireworks(false);
    if (demoTimerRef.current !== null) {
      window.clearTimeout(demoTimerRef.current);
      demoTimerRef.current = null;
    }
    pianoSynth.stopScheduled();
    playbackEventTimingRef.current = null;
    setIsPlayingDemo(false);
    setIsPlayAlong(false);
    isPlayAlongRef.current = false;
    isSongCompletedRef.current = true;
  }, []);

  // Keyboard shortcuts for hands-free desk practice (+ live piano keys in Piano mode)
  useEffect(() => {
    const PIANO_KEY_MAP: Record<string, number> = {
      z: 48, x: 50, c: 52, v: 53, b: 55, n: 57, m: 59, // LH C3–B3
      a: 60, s: 62, d: 64, f: 65, g: 67, h: 69, j: 71, k: 72, // RH C4–C5
      w: 61, e: 63, t: 66, y: 68, u: 70, // RH sharps
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (
        appModeRef.current === 'game' ||
        appModeRef.current === 'songs' ||
        appModeRef.current === 'tuner'
      ) {
        // Keep Games, Songs library, and Tuner isolated from Practice shortcuts & piano hotkeys
        return;
      }
      if (appModeRef.current === 'record') {
        // In Record Song mode, block all Practice shortcuts (Space, arrows, R)
        if (settingsRef.current.instrument === 'piano' && !e.repeat) {
          const mappedMidi = PIANO_KEY_MAP[e.key.toLowerCase()];
          if (mappedMidi !== undefined) {
            e.preventDefault();
            handlePressPianoKey(mappedMidi);
          }
        }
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
      } else if (e.key === 'Escape') {
        if (showFireworks) {
          handleDismissFireworks();
          return;
        }
        if (isFretboardPopup) {
          setIsFretboardPopup(false);
          return;
        }
        if (isReplaceModalOpen) {
          setIsReplaceModalOpen(false);
          return;
        }
        if (isImportExportOpen) {
          setIsImportExportOpen(false);
          return;
        }
        if (isLogModalOpen) {
          setIsLogModalOpen(false);
          return;
        }
        if (showHeaderColorsMenu) {
          setShowHeaderColorsMenu(false);
          return;
        }
        setPendingLoopStart(null);
        setIsBarSelectMode(false);
      } else if (settingsRef.current.instrument === 'piano' && !e.repeat) {
        const mappedMidi = PIANO_KEY_MAP[e.key.toLowerCase()];
        if (mappedMidi !== undefined) {
          e.preventDefault();
          handlePressPianoKey(mappedMidi);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    handleHearTarget,
    handleSkip,
    handlePrev,
    handleReset,
    handlePressPianoKey,
    showFireworks,
    handleDismissFireworks,
    isFretboardPopup,
    isReplaceModalOpen,
    isImportExportOpen,
    isLogModalOpen,
    showHeaderColorsMenu,
  ]);

  const toggleSetting = (key: keyof PracticeSettings) => {
    setSettings((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handlePopupPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as Element).closest?.('button, input, [role="button"]')) return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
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

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onResize = () => setViewportWidth(window.innerWidth);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    if (!isFretboardPopup || typeof window === 'undefined') return;
    setPopupPos((prev) => ({
      x: Math.max(12, Math.min(prev.x, Math.max(12, viewportWidth - 280))),
      y: Math.max(12, Math.min(prev.y, Math.max(12, window.innerHeight - 160))),
    }));
  }, [viewportWidth, isFretboardPopup]);

  const handlePopupResizePointerDown = (
    e: React.PointerEvent<HTMLButtonElement>,
    currentWidth: number
  ) => {
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    popupResizeRef.current = { startX: e.clientX, startWidth: currentWidth };
  };

  const handlePopupResizePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!popupResizeRef.current) return;
    const maxAllowedWidth = Math.max(280, viewportWidth - popupPos.x - 12);
    const nextWidth = Math.max(
      280,
      Math.min(maxAllowedWidth, popupResizeRef.current.startWidth + (e.clientX - popupResizeRef.current.startX))
    );
    const nextScale = Math.max(0.4, Math.min(1.4, (nextWidth - 32) / 860));
    setSettings((s) => ({
      ...s,
      fretboardScale: Math.round(nextScale * 100) / 100,
    }));
  };

  const handlePopupResizePointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (popupResizeRef.current) {
      popupResizeRef.current = null;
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
          y: Math.max(76, Math.round(window.innerHeight - 390)),
        });
      }
      return !prev;
    });
  };

  const effectiveDetection = useMemo(
    () => computeDetectionParams(settings),
    [settings.micSensitivity, settings.sensitivityScale]
  );

  const currentPlayableCount = useMemo(() => {
    if (feedback.kind === 'complete') return playableEvents.length;
    let count = 0;
    for (let i = 0; i < currentIndex && i < song.events.length; i++) {
      if (!song.events[i].isRest) count += 1;
    }
    return count;
  }, [feedback.kind, currentIndex, song.events, playableEvents.length]);

  const rawProgressCount = isPlayingDemo
    ? currentPlayableCount
    : Math.max(matchedCount, isPlayAlong ? currentPlayableCount : 0);
  const rawProgressPct =
    playableEvents.length > 0
      ? Math.min(100, Math.round((rawProgressCount / playableEvents.length) * 100))
      : 0;
  if (rawProgressPct > progressHighWaterRef.current) {
    progressHighWaterRef.current = rawProgressPct;
  }
  const progressPct =
    feedback.kind === 'complete'
      ? 100
      : Math.max(rawProgressPct, progressHighWaterRef.current);

  return (
    <div className="min-h-screen bg-[var(--cn-canvas)] text-[var(--cn-ink)] flex flex-col">
      {/* Strict 3-zone Top Bar Contract */}
      <header className="w-full border-b border-[var(--cn-border)] bg-[var(--cn-header-bg)] sticky top-0 z-30 backdrop-blur-sm">
        {minimizedMenus.header ? (
          <div className="max-w-[1200px] mx-auto px-3 sm:px-5 h-8 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={() => handleSwitchMode('practice')}
                className="font-serif text-sm font-semibold tracking-tight text-[var(--cn-ink)] whitespace-nowrap shrink-0 cursor-pointer"
              >
                Corda Note
              </button>
              <span className="text-[11px] font-medium text-[var(--cn-ink-subtle)] capitalize truncate">
                {appMode} · {settings.instrument}
              </span>
              {micActive && (
                <button
                  type="button"
                  onClick={stopMic}
                  title="Microphone is active — click to mute"
                  className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-semibold rounded border border-[var(--cn-danger)]/40 bg-[var(--cn-danger-soft)] text-[var(--cn-danger)] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-[var(--cn-danger)] animate-pulse" />
                  Mic
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => toggleMenuMinimized('header')}
              aria-expanded={false}
              title="Show top navigation menu"
              className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold rounded border border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink)] hover:bg-[var(--cn-surface-muted)] cursor-pointer whitespace-nowrap shrink-0"
            >
              <ChevronDown className="w-3 h-3" />
              Show menu
            </button>
          </div>
        ) : (
        <div className="max-w-[1200px] mx-auto px-3 sm:px-5 h-12 flex items-center justify-between gap-2 sm:gap-4 overflow-x-auto">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0 shrink-0">
            <button
              type="button"
              onClick={() => handleSwitchMode('practice')}
              className="font-serif text-base sm:text-lg font-semibold tracking-tight text-[var(--cn-ink)] whitespace-nowrap shrink-0 cursor-pointer"
            >
              Corda Note
            </button>
            {appMode !== 'game' && (
              <div
                className="inline-flex items-center p-0.5 bg-[var(--cn-surface-well)] rounded-md shrink-0"
                role="group"
                aria-label="Choose instrument"
              >
                {(
                  [
                    ['guitar', 'Guitar'],
                    ['piano', 'Piano'],
                    ['flute', 'Flute'],
                  ] as const
                ).map(([inst, label]) => (
                  <button
                    key={inst}
                    type="button"
                    onClick={() => {
                      if (settingsRef.current.instrument === inst) return;
                      if (settingsRef.current.instrument === 'piano') {
                        pianoSynth.stopScheduled();
                      }
                      // Update ref immediately so active playback & live mic switch seamlessly without stopping
                      settingsRef.current = { ...settingsRef.current, instrument: inst };
                      holdStartRef.current = null;
                      pitchHistoryRef.current = [];
                      pianoNoteLastSeenRef.current = {};
                      pianoChordHoldStartRef.current = null;
                      setPianoMatchedMidis([]);
                      setCustomPianoRhMidi(null);
                      setCustomChordId(null);
                      setSettings((s) => ({ ...s, instrument: inst }));
                    }}
                    className={`px-2 py-0.5 text-[11px] font-semibold rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      settings.instrument === inst
                        ? 'bg-[var(--cn-surface)] text-[var(--cn-ink)] shadow-sm'
                        : 'text-[var(--cn-ink-muted)] hover:text-[var(--cn-ink)]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <nav
            className="inline-flex items-center p-0.5 bg-[var(--cn-surface-well)] rounded-md shrink-0"
            aria-label="Workspace mode"
          >
            <button
              type="button"
              onClick={() => handleSwitchMode('practice')}
              className={`px-2.5 py-0.5 text-[11px] font-semibold rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                appMode === 'practice'
                  ? 'bg-[var(--cn-surface)] text-[var(--cn-ink)] shadow-sm'
                  : 'text-[var(--cn-ink-muted)] hover:text-[var(--cn-ink)]'
              }`}
            >
              Practice
            </button>
            <button
              type="button"
              onClick={() => handleSwitchMode('songs')}
              className={`inline-flex items-center gap-1 px-2.5 py-0.5 text-[11px] font-semibold rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                appMode === 'songs'
                  ? 'bg-[var(--cn-surface)] text-[var(--cn-ink)] shadow-sm'
                  : 'text-[var(--cn-ink-muted)] hover:text-[var(--cn-ink)]'
              }`}
            >
              <Library className="w-3 h-3" />
              Songs
            </button>
            <button
              type="button"
              onClick={() => handleSwitchMode('record')}
              className={`inline-flex items-center gap-1 px-2.5 py-0.5 text-[11px] font-semibold rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                appMode === 'record'
                  ? 'bg-[var(--cn-surface)] text-[var(--cn-ink)] shadow-sm'
                  : 'text-[var(--cn-ink-muted)] hover:text-[var(--cn-ink)]'
              }`}
            >
              <Circle
                className={`w-2 h-2 ${
                  isRecording
                    ? 'fill-[var(--cn-danger)] text-[var(--cn-danger)] animate-pulse'
                    : 'fill-[#DC2626] text-[#DC2626]'
                }`}
              />
              Record
            </button>
            <button
              type="button"
              onClick={() => handleSwitchMode('game')}
              className={`inline-flex items-center gap-1 px-2.5 py-0.5 text-[11px] font-semibold rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                appMode === 'game'
                  ? 'bg-[var(--cn-surface)] text-[var(--cn-accent)] shadow-sm'
                  : 'text-[var(--cn-ink-muted)] hover:text-[var(--cn-ink)]'
              }`}
            >
              <Gamepad2 className="w-3 h-3" />
              Games
            </button>
            <button
              type="button"
              onClick={() => handleSwitchMode('tuner')}
              className={`inline-flex items-center gap-1 px-2.5 py-0.5 text-[11px] font-semibold rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                appMode === 'tuner'
                  ? 'bg-[var(--cn-surface)] text-[var(--cn-accent)] shadow-sm'
                  : 'text-[var(--cn-ink-muted)] hover:text-[var(--cn-ink)]'
              }`}
            >
              <Gauge className="w-3 h-3" />
              Tuner
            </button>
          </nav>

          <div className="flex items-center gap-1.5 shrink-0">
            <div
              className="inline-flex items-center p-0.5 bg-[var(--cn-surface-well)] rounded-md shrink-0"
              role="group"
              aria-label="Color theme"
            >
              {(
                [
                  { id: 'light' as ThemeMode, label: 'Light', title: 'Light Conservatory theme' },
                  { id: 'dark' as ThemeMode, label: 'Black', title: 'Black / Obsidian dark theme' },
                  { id: 'dark-blue' as ThemeMode, label: 'Blue', title: 'Midnight Dark-Blue theme' },
                ] as const
              ).map((t) => {
                const active = settings.theme === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSettings((s) => ({ ...s, theme: t.id }))}
                    aria-pressed={active}
                    title={t.title}
                    className={`inline-flex items-center gap-1 px-1.5 sm:px-2 py-0.5 text-[11px] font-semibold rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? t.id === 'dark-blue'
                          ? 'bg-[#17305C] text-[#7DD3FC] shadow-sm'
                          : t.id === 'dark'
                          ? 'bg-[#1F2430] text-[#F5F5F4] shadow-sm'
                          : 'bg-[var(--cn-surface)] text-[var(--cn-ink)] shadow-sm'
                        : 'text-[var(--cn-ink-muted)] hover:text-[var(--cn-ink)]'
                    }`}
                  >
                    {t.id === 'light' ? (
                      <Sun className="w-3 h-3" />
                    ) : t.id === 'dark' ? (
                      <Moon className="w-3 h-3" />
                    ) : (
                      <span className="w-2 h-2 rounded-full bg-[#38BDF8] shrink-0" aria-hidden="true" />
                    )}
                    <span className="hidden md:inline">{t.label}</span>
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => setShowHeaderColorsMenu((v) => !v)}
              aria-expanded={showHeaderColorsMenu}
              title="Color options: note colors & app theme"
              className={`inline-flex items-center gap-1.5 px-2 py-1 text-[11px] font-semibold rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                showHeaderColorsMenu || settings.colorNotes
                  ? 'border-[var(--cn-accent)]/50 bg-[var(--cn-accent-soft)] text-[var(--cn-accent)]'
                  : 'border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink-2)] hover:text-[var(--cn-ink)]'
              }`}
            >
              <Palette className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Colors</span>
              {settings.colorNotes && (
                <span className="inline-flex items-center gap-0.5" aria-hidden="true">
                  {getNoteColorLegend(isDarkTheme).slice(0, 3).map((sw) => (
                    <span
                      key={sw.note}
                      className="w-1.5 h-1.5 rounded-full"
                      style={{ backgroundColor: sw.color }}
                    />
                  ))}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => toggleSetting('autoScroll')}
              aria-pressed={settings.autoScroll}
              title={settings.autoScroll ? 'Auto-scroll is on — click to disable' : 'Auto-scroll is off — click to enable'}
              className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                settings.autoScroll
                  ? 'border-[var(--cn-accent)]/40 bg-[var(--cn-accent-soft)] text-[var(--cn-accent)]'
                  : 'border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink-subtle)] hover:text-[var(--cn-ink)]'
              }`}
            >
              <ChevronsDown className="w-3 h-3" />
              <span className="hidden sm:inline">Auto-scroll</span>
              <span className="sm:hidden">Scroll</span>
            </button>
            {micActive && (
              <button
                type="button"
                onClick={stopMic}
                title="Microphone is active — click to mute"
                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold rounded-md border border-[var(--cn-danger)]/40 bg-[var(--cn-danger-soft)] text-[var(--cn-danger)] hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--cn-danger)] animate-pulse" />
                <span className="hidden md:inline">Mic live</span>
                <span className="md:hidden">Mic</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => toggleMenuMinimized('header')}
              aria-expanded={true}
              title="Minimize top navigation menu"
              className="inline-flex items-center justify-center p-1 rounded-md border border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink-muted)] hover:text-[var(--cn-ink)] hover:bg-[var(--cn-surface-muted)] transition-colors shrink-0 cursor-pointer"
            >
              <ChevronUp className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
        )}

        {/* Expandable Header Color Options Drawer (never clipped on narrow screens) */}
        {!minimizedMenus.header && showHeaderColorsMenu && (
          <div className="border-t border-[var(--cn-border)] bg-[var(--cn-surface-soft)]">
            <div className="max-w-[1200px] mx-auto px-3 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                {/* Color notes toggle */}
                <button
                  type="button"
                  role="switch"
                  aria-checked={settings.colorNotes}
                  onClick={() => toggleSetting('colorNotes')}
                  className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                    settings.colorNotes
                      ? 'border-[var(--cn-accent)] bg-[var(--cn-accent-soft)] text-[var(--cn-accent)]'
                      : 'border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink)] hover:bg-[var(--cn-surface-muted)]'
                  }`}
                >
                  <Palette className="w-3.5 h-3.5" />
                  Color notes: {settings.colorNotes ? 'On' : 'Off'}
                </button>

                {/* Diverse non-red 7-note swatch strip */}
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px]">
                  {getNoteColorLegend(isDarkTheme).map((item) => (
                    <span
                      key={item.note}
                      className={`inline-flex items-center gap-1 font-mono font-semibold ${
                        settings.colorNotes ? 'text-[var(--cn-ink)]' : 'text-[var(--cn-ink-subtle)] opacity-75'
                      }`}
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0 border border-black/10"
                        style={{ backgroundColor: item.color }}
                      />
                      {item.note}
                      <span className="font-sans font-normal text-[var(--cn-ink-subtle)]">{item.solfege}</span>
                    </span>
                  ))}
                  <span className="text-[10px] text-[var(--cn-ink-subtle)] hidden sm:inline">
                    (Red reserved for errors)
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <div
                  className="inline-flex items-center p-0.5 bg-[var(--cn-surface-well)] rounded-md border border-[var(--cn-border)]"
                  role="group"
                  aria-label="Theme color"
                >
                  {(
                    [
                      { id: 'light' as ThemeMode, label: 'Light' },
                      { id: 'dark' as ThemeMode, label: 'Black' },
                      { id: 'dark-blue' as ThemeMode, label: 'Blue' },
                    ] as const
                  ).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setSettings((s) => ({ ...s, theme: t.id }))}
                      className={`px-2 py-1 text-[11px] font-semibold rounded transition-colors cursor-pointer ${
                        settings.theme === t.id
                          ? 'bg-[var(--cn-surface)] text-[var(--cn-ink)] shadow-sm'
                          : 'text-[var(--cn-ink-muted)] hover:text-[var(--cn-ink)]'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setShowHeaderColorsMenu(false)}
                  aria-label="Close color menu"
                  className="p-1 rounded-md text-[var(--cn-ink-subtle)] hover:text-[var(--cn-ink)] hover:bg-[var(--cn-surface-well)] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        )}
      </header>

      <main
        className={`flex-1 w-full mx-auto px-2 sm:px-6 transition-[max-width] duration-200 ${
          appMode === 'practice' &&
          (workspaceLayout.mode === 'split' ||
            workspaceLayout.panels.some((p) => p.visible && p.span === 'half'))
            ? 'max-w-[1440px]'
            : 'max-w-[1200px]'
        } ${
          appMode === 'practice' && (workspaceLayout.mode === 'compact' || mobileDualView)
            ? 'py-2.5 sm:py-4 space-y-2.5 sm:space-y-4'
            : 'py-5 sm:py-8 space-y-5 sm:space-y-6'
        }`}
      >
        {appMode === 'record' ? (
          <section id="record-studio" className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => handleSwitchMode('practice')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink)] hover:bg-[var(--cn-surface-muted)] transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back to Practice
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => openImportExportModal('import')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink-2)] hover:bg-[var(--cn-surface-muted)] transition-colors cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Import MIDI
                </button>
                <button
                  type="button"
                  onClick={() => setShowRecordInputPad((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink-2)] hover:bg-[var(--cn-surface-muted)] transition-colors cursor-pointer"
                >
                  {showRecordInputPad
                    ? settings.instrument === 'piano'
                      ? 'Hide piano keys'
                      : settings.instrument === 'flute'
                      ? 'Hide flute keys'
                      : 'Hide fretboard'
                    : settings.instrument === 'piano'
                    ? 'Show piano keys'
                    : settings.instrument === 'flute'
                    ? 'Show flute keys'
                    : 'Show fretboard'}
                </button>
                <button
                  type="button"
                  onClick={() => setIsLogModalOpen(true)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    logErrorCount > 0
                      ? 'border-[var(--cn-danger)]/40 bg-[var(--cn-danger-soft)] text-[var(--cn-danger)] hover:opacity-90'
                      : 'border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink)] hover:bg-[var(--cn-surface-muted)]'
                  }`}
                >
                  <ScrollText className="w-3.5 h-3.5" />
                  Logs{logErrorCount > 0 ? ` (${logErrorCount})` : ''}
                </button>
              </div>
            </div>

            <RecordingStudio
              instrument={settings.instrument}
              isRecording={isRecording}
              isStartingMic={recStartingMic}
              micActive={micActive}
              micError={micError}
              micPermission={micPermission}
              rmsLevel={rmsLevel}
              effectiveRmsThreshold={effectiveDetection.rmsThreshold}
              latestPitch={latestPitch}
              elapsedMs={recElapsedMs}
              recordedNotes={recordedNotes}
              isPlayingBack={isPlayingRecording}
              activePlaybackNoteId={activePlaybackNoteId}
              playbackTimeMs={playbackTimeMs}
              savedTakes={savedTakes}
              loadedTakeId={loadedTakeId}
              canUndoEdit={recUndoStack.length > 0}
              colorNotes={settings.colorNotes}
              isDarkTheme={isDarkTheme}
              onToggleColorNotes={() => toggleSetting('colorNotes')}
              autoScroll={settings.autoScroll}
              onToggleAutoScroll={() => toggleSetting('autoScroll')}
              currentIdentification={currentIdentification}
              isIdentifying={isIdentifying}
              identifyStatus={identifyStatus}
              identifyError={identifyError}
              aiPrefs={aiPrefs}
              onAiPrefsChange={setAiPrefs}
              onToggleRecord={handleToggleRecord}
              onRetryMic={() => startMic(false)}
              onTogglePlayback={handleToggleRecordingPlayback}
              onAuditionNote={(midi) => {
                if (settings.instrument === 'piano') pianoSynth.playMidi(midi, 1.1, 0.25);
                else if (settings.instrument === 'flute')
                  fluteSynth.playMidi(midi, 1.0, 0.24, getFluteSynthOptions(settings.fluteModel));
                else guitarSynth.playMidi(midi, 1.1);
              }}
              onDeleteNote={handleDeleteRecordedNote}
              onNudgeNotePitch={handleNudgeRecordedNotePitch}
              onNudgeNoteDuration={handleNudgeRecordedNoteDuration}
              onTrimShortNotes={() => handleTrimShortNotes(150)}
              onCompactGaps={handleCompactRecordingGaps}
              onUndoEdit={handleUndoRecordingEdit}
              onClear={handleClearRecording}
              onSaveTake={handleSaveTake}
              onUpdateLoadedTake={handleUpdateLoadedTake}
              onOpenOnStaff={handleOpenRecordingOnStaff}
              onLoadTake={handleLoadTake}
              onPlayTake={handlePlayTake}
              onDeleteTake={handleDeleteTake}
              onIdentify={handleIdentifyRecording}
              onOpenLogs={() => setIsLogModalOpen(true)}
            />

            {showRecordInputPad && (
              <div className="bg-[var(--cn-surface)] border border-[var(--cn-border)] rounded-2xl p-4 sm:p-5 shadow-[0_1px_2px_rgba(0,0,0,0.05)] space-y-2">
                <p className="text-xs text-[var(--cn-ink-muted)]">
                  Isolated recording input — notes played here only go to the recorder and MIDI generator above (never affects Practice songs).
                </p>
                {settings.instrument === 'piano' ? (
                  <PianoKeyboard
                    rightHandMidi={lastPressedPianoMidi ?? 60}
                    rightHandFinger={undefined}
                    leftHandMidis={[]}
                    leftHandFingers={[]}
                    pressedMidi={lastPressedPianoMidi}
                    detectedMidi={latestPitch?.midi ?? null}
                    isWrongNote={false}
                    handPractice="right"
                    onPressKey={handlePressPianoKey}
                    scale={settings.fretboardScale}
                    onScaleChange={(fretboardScale) =>
                      setSettings((s) => ({ ...s, fretboardScale }))
                    }
                  />
                ) : settings.instrument === 'flute' ? (
                  <FluteFingeringView
                    targetMidi={latestPitch?.midi ?? (settings.fluteModel === 'yamaha-yrs24b' ? 79 : 72)}
                    detectedMidi={latestPitch?.midi ?? null}
                    isWrongNote={false}
                    colorNotes={settings.colorNotes}
                    isDarkTheme={isDarkTheme}
                    fluteModel={settings.fluteModel}
                    onFluteModelChange={handleFluteModelChange}
                    onPlayNote={handlePlayFluteNote}
                    scale={settings.fretboardScale}
                    onScaleChange={(fretboardScale) =>
                      setSettings((s) => ({ ...s, fretboardScale }))
                    }
                  />
                ) : (
                  <GuitarFretboard
                    targetNote={null}
                    detectedMidi={latestPitch?.midi ?? null}
                    isWrongNote={false}
                    onPluckPosition={(midi) => handlePluckFretboard(midi)}
                    scale={settings.fretboardScale}
                    onScaleChange={(fretboardScale) =>
                      setSettings((s) => ({ ...s, fretboardScale }))
                    }
                  />
                )}
              </div>
            )}
          </section>
        ) : appMode === 'songs' ? (
          <SongsLibraryView
            songs={songs}
            activeSongId={song.id}
            completedCounts={completedCounts}
            hasCustomSongs={hasCustomSongs}
            initialViewMode={songsLibraryFilter.viewMode}
            initialCategory={songsLibraryFilter.category}
            initialRegion={songsLibraryFilter.region}
            initialQuery={songsLibraryFilter.query}
            onFilterStateChange={setSongsLibraryFilter}
            onSelectSong={(id) => {
              handleSwitchMode('practice');
              handleSongChange(id, false);
            }}
            onOpenAddReplace={() => setIsReplaceModalOpen(true)}
            onOpenImportExport={(tab) => openImportExportModal(tab ?? 'import')}
            onRenameCustomSong={handleRenameCustomSong}
            onDeleteCustomSong={handleDeleteCustomSong}
            onClearCustomSongs={handleRestoreDefaultSongs}
          />
        ) : appMode === 'game' ? (
          <GuitarGamesHub
            activeGame={activeGameId}
            onActiveGameChange={setActiveGameId}
            micActive={micActive}
            micError={micError}
            micPermission={micPermission}
            latestPitch={latestPitch}
            sensitivityScale={settings.sensitivityScale}
            effectiveRmsThreshold={effectiveDetection.rmsThreshold}
            onSensitivityScaleChange={(nextScale) =>
              setSettings((s) => ({
                ...s,
                sensitivityScale: Math.max(0.4, Math.min(3.0, Math.round(nextScale * 100) / 100)),
              }))
            }
            onStartMic={() => startMic(false)}
            onStopMic={stopMic}
            onRegisterMicHandler={registerGameMicHandler}
            onRegisterSpectrumHandler={registerGameSpectrumHandler}
            onBackToPractice={() => handleSwitchMode('practice')}
          />
        ) : appMode === 'tuner' ? (
          <TunerView
            mode={settings.instrument === 'piano' ? 'piano' : 'guitar'}
            onModeChange={(nextTunerMode) => {
              settingsRef.current = { ...settingsRef.current, instrument: nextTunerMode };
              setSettings((s) => ({ ...s, instrument: nextTunerMode }));
            }}
            micActive={micActive}
            micError={micError}
            micPermission={micPermission}
            rmsLevel={rmsLevel}
            effectiveRmsThreshold={effectiveDetection.rmsThreshold}
            sensitivityScale={settings.sensitivityScale}
            onSensitivityScaleChange={(nextScale) =>
              setSettings((s) => ({
                ...s,
                sensitivityScale: Math.max(0.4, Math.min(3.0, Math.round(nextScale * 100) / 100)),
              }))
            }
            onStartMic={() => startMic(false)}
            onStopMic={stopMic}
            onRegisterMicHandler={registerTunerMicHandler}
            onRegisterParams={registerTunerParams}
          />
        ) : (
          <>
        {/* Song Header & Selector */}
        <section id="sheet-music" className={minimizedMenus.songHeader ? 'space-y-2 scroll-mt-20' : 'space-y-5 scroll-mt-20'}>
          {minimizedMenus.songHeader ? (
            <div className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl border border-[var(--cn-border)] bg-[var(--cn-surface)]">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: activeSongAccent }}
                  aria-hidden="true"
                />
                <span className="font-serif text-sm font-semibold text-[var(--cn-ink)] truncate">
                  {song.title}
                </span>
                <span className="font-mono text-[11px] text-[var(--cn-ink-subtle)] whitespace-nowrap shrink-0 hidden sm:inline">
                  {song.totalMeasures} bars · {progressPct}%
                </span>
              </div>
              <button
                type="button"
                onClick={() => toggleMenuMinimized('songHeader')}
                aria-expanded={false}
                title="Expand song header and controls"
                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold rounded-md border border-[var(--cn-border-strong)] bg-[var(--cn-surface-soft)] text-[var(--cn-ink)] hover:bg-[var(--cn-surface-well)] cursor-pointer whitespace-nowrap shrink-0"
              >
                <ChevronDown className="w-3.5 h-3.5" />
                Show controls
              </button>
            </div>
          ) : (
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="space-y-1.5">
              {isRenamingSongTitle && !BUILT_IN_SONG_IDS.has(song.id) ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (songTitleDraft.trim()) {
                      handleRenameCustomSong(song.id, songTitleDraft);
                    }
                    setIsRenamingSongTitle(false);
                  }}
                  className="flex flex-wrap items-center gap-2"
                >
                  <input
                    type="text"
                    value={songTitleDraft}
                    onChange={(e) => setSongTitleDraft(e.target.value)}
                    maxLength={100}
                    autoFocus
                    aria-label="Rename custom song"
                    className="font-serif text-2xl sm:text-3xl font-semibold text-[var(--cn-ink)] px-3 py-1 rounded-lg border border-[var(--cn-accent)] bg-[var(--cn-surface)] focus:outline-none focus:ring-2 focus:ring-[var(--cn-accent)]/30 max-w-md"
                  />
                  <button
                    type="submit"
                    className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-[var(--cn-accent)] text-white hover:bg-[var(--cn-accent-hover)] cursor-pointer"
                  >
                    Save
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsRenamingSongTitle(false)}
                    className="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink-muted)] hover:bg-[var(--cn-surface-muted)] cursor-pointer"
                  >
                    Cancel
                  </button>
                </form>
              ) : (
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight text-[var(--cn-ink)] [text-wrap:balance]">
                    {song.title}
                  </h1>
                  {!BUILT_IN_SONG_IDS.has(song.id) && (
                    <button
                      type="button"
                      onClick={() => {
                        setSongTitleDraft(song.title);
                        setIsRenamingSongTitle(true);
                      }}
                      title="Rename this custom song"
                      className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-lg border border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink-muted)] hover:text-[var(--cn-ink)] hover:bg-[var(--cn-surface-muted)] transition-colors cursor-pointer"
                    >
                      <Pencil className="w-3 h-3" />
                      Rename
                    </button>
                  )}
                </div>
              )}
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-[var(--cn-ink-muted)]">
                <span className="inline-flex items-center gap-1.5 font-medium" style={{ color: activeSongAccent }}>
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: activeSongAccent }}
                    aria-hidden="true"
                  />
                  {song.popularityRank ? `#${song.popularityRank} ` : ''}
                  {getSongCategoryLabel(song)}
                </span>
                {song.region && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--cn-ink-2)]">
                      <Globe className="w-3 h-3 text-[var(--cn-ink-subtle)]" />
                      {song.region}
                    </span>
                  </>
                )}
                <span aria-hidden="true">·</span>
                <span>{song.composer}</span>
                <span aria-hidden="true">·</span>
                <span>{song.keySignature}</span>
                <span aria-hidden="true">·</span>
                <span>
                  {song.timeSignature.beatsPerMeasure}/{song.timeSignature.beatUnit}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono text-xs tabular-nums">
                  {song.totalMeasures} bars
                </span>
                <span aria-hidden="true">·</span>
                <span>{song.difficulty}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono text-xs tabular-nums text-[var(--cn-ink)]">
                  {isLoadingSong ? 'Loading…' : `${matchedCount}/${playableEvents.length} (${progressPct}%)`}
                </span>
                {(completedCounts[song.id] ?? 0) > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-[var(--cn-accent)] font-medium tabular-nums">
                      Done {completedCounts[song.id]}×
                    </span>
                  </>
                )}
              </div>
            </div>

            {/* Compact Song Switcher + Origin Filter + Folded Actions & Layout */}
            <div className="flex flex-wrap items-center gap-2 self-start lg:self-auto">
              <div className="flex flex-wrap items-center gap-1.5">
                <label htmlFor="practice-region-filter" className="sr-only">
                  Filter songs by origin
                </label>
                <select
                  id="practice-region-filter"
                  value={practiceRegionFilter}
                  onChange={(e) => setPracticeRegionFilter(e.target.value as UrlSongRegion)}
                  title="Filter quick song selector by origin / tradition"
                  className="px-2.5 py-2 text-xs font-semibold rounded-lg border border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink)] hover:bg-[var(--cn-surface-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--cn-accent)]/30 focus:border-[var(--cn-accent)] cursor-pointer max-w-[140px]"
                >
                  <option value="all">All origins ({songs.length})</option>
                  {(
                    [
                      'Israeli / Hebrew',
                      'Italian',
                      'English',
                      'American',
                      'French',
                      'German / Austrian',
                      'Spanish',
                      'International',
                    ] as SongRegion[]
                  ).map((region) => {
                    const count = practiceRegionCounts.get(region) ?? 0;
                    if (count === 0) return null;
                    return (
                      <option key={region} value={region}>
                        {region} ({count})
                      </option>
                    );
                  })}
                  {(practiceRegionCounts.get('Custom') ?? 0) > 0 && (
                    <option value="Custom">
                      Custom ({practiceRegionCounts.get('Custom')})
                    </option>
                  )}
                </select>

                <label htmlFor="song-picker" className="sr-only">
                  Quick switch song
                </label>
                <select
                  id="song-picker"
                  value={song.id}
                  onChange={(e) => handleSongChange(e.target.value)}
                  className="px-3 py-2 text-xs font-semibold rounded-lg border border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink)] hover:bg-[var(--cn-surface-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--cn-accent)]/30 focus:border-[var(--cn-accent)] cursor-pointer max-w-[230px]"
                >
                  {practiceRegionFilter !== 'all' &&
                    !filteredBuiltInForPicker.some((s) => s.id === song.id) &&
                    !filteredCustomForPicker.some((s) => s.id === song.id) && (
                      <option value={song.id}>Current: {song.title}</option>
                    )}
                  {filteredBuiltInForPicker.length > 0 && (
                    <optgroup
                      label={
                        practiceRegionFilter === 'all'
                          ? `Built-in (${filteredBuiltInForPicker.length})`
                          : `${practiceRegionFilter} (${filteredBuiltInForPicker.length})`
                      }
                    >
                      {filteredBuiltInForPicker.map((s, idx) => (
                        <option key={s.id} value={s.id}>
                          #{s.popularityRank ?? idx + 1} · {s.title}
                        </option>
                      ))}
                    </optgroup>
                  )}
                  {filteredCustomForPicker.length > 0 && (
                    <optgroup label={`Custom (${filteredCustomForPicker.length})`}>
                      {filteredCustomForPicker.map((s) => (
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
                onClick={() => handleSwitchMode('songs')}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink)] hover:bg-[var(--cn-surface-muted)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Library className="w-3.5 h-3.5" />
                All songs ({songs.length})
              </button>

              <button
                type="button"
                onClick={() => setShowSongActions((v) => !v)}
                aria-expanded={showSongActions}
                className={`inline-flex items-center gap-1.5 px-2.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  showSongActions
                    ? 'border-[var(--cn-ink)] bg-[var(--cn-ink)] text-[var(--cn-canvas)]'
                    : 'border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink-2)] hover:bg-[var(--cn-surface-muted)]'
                }`}
              >
                <Plus className="w-3.5 h-3.5" />
                Manage
                {showSongActions ? (
                  <ChevronUp className="w-3 h-3" />
                ) : (
                  <ChevronDown className="w-3 h-3" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setShowLayoutControls((v) => !v)}
                aria-expanded={showLayoutControls}
                className={`inline-flex items-center gap-1.5 px-2.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  showLayoutControls
                    ? 'border-[var(--cn-ink)] bg-[var(--cn-ink)] text-[var(--cn-canvas)]'
                    : 'border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink-2)] hover:bg-[var(--cn-surface-muted)]'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                Layout
                {showLayoutControls ? (
                  <ChevronUp className="w-3 h-3" />
                ) : (
                  <ChevronDown className="w-3 h-3" />
                )}
              </button>

              <button
                type="button"
                onClick={() => toggleMenuMinimized('songHeader')}
                aria-expanded={true}
                title="Minimize song header and controls"
                className="inline-flex items-center justify-center p-2 rounded-lg border border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink-muted)] hover:text-[var(--cn-ink)] hover:bg-[var(--cn-surface-muted)] transition-colors shrink-0 cursor-pointer"
              >
                <ChevronUp className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
          )}

          {!minimizedMenus.songHeader && showSongActions && (
            <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border border-[var(--cn-border)] bg-[var(--cn-surface)]">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsReplaceModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-[var(--cn-border-strong)] bg-[var(--cn-surface-soft)] text-[var(--cn-ink)] hover:bg-[var(--cn-surface-muted)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Add / replace song
                </button>
                <button
                  type="button"
                  onClick={() => openImportExportModal('import')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-[var(--cn-border-strong)] bg-[var(--cn-surface-soft)] text-[var(--cn-ink)] hover:bg-[var(--cn-surface-muted)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <ArrowUpDown className="w-3.5 h-3.5" />
                  Import / Export
                </button>
                <button
                  type="button"
                  onClick={() => handleSwitchMode('record')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isRecording
                      ? 'border-[var(--cn-danger)] bg-[var(--cn-danger-soft)] text-[var(--cn-danger)]'
                      : 'border-[var(--cn-border-strong)] bg-[var(--cn-surface-soft)] text-[var(--cn-ink)] hover:bg-[var(--cn-surface-muted)]'
                  }`}
                >
                  <Circle
                    className={`w-2.5 h-2.5 ${
                      isRecording
                        ? 'fill-[var(--cn-danger)] text-[var(--cn-danger)] animate-pulse'
                        : 'fill-[#DC2626] text-[#DC2626]'
                    }`}
                  />
                  {isRecording ? 'Recording…' : 'Record new song'}
                </button>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setIsLogModalOpen(true)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    logErrorCount > 0
                      ? 'border-[var(--cn-danger)]/40 bg-[var(--cn-danger-soft)] text-[var(--cn-danger)] hover:opacity-90'
                      : 'border-[var(--cn-border)] bg-[var(--cn-surface)] text-[var(--cn-ink-muted)] hover:bg-[var(--cn-surface-muted)]'
                  }`}
                >
                  <ScrollText className="w-3.5 h-3.5" />
                  Logs{logErrorCount > 0 ? ` (${logErrorCount})` : ''}
                </button>
                {hasCustomSongs && (
                  <button
                    type="button"
                    onClick={handleRestoreDefaultSongs}
                    className="text-xs text-[var(--cn-ink-muted)] hover:text-[var(--cn-danger)] underline underline-offset-2 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Clear custom ({customSongs.length})
                  </button>
                )}
              </div>
            </div>
          )}

          {lastSearchReport && (
            <SongSearchReportPanel
              report={lastSearchReport}
              onOpenFullLogs={() => setIsLogModalOpen(true)}
              onDismiss={() => setLastSearchReport(null)}
            />
          )}

          {replaceNotice && (
            <div className="flex items-center justify-between gap-3 py-2 px-3.5 rounded-lg bg-[var(--cn-accent-soft)] text-[var(--cn-accent)] text-xs font-medium">
              <span>{replaceNotice}</span>
              <button
                type="button"
                onClick={() => setReplaceNotice(null)}
                aria-label="Dismiss notice"
                className="p-0.5 rounded hover:bg-[var(--cn-accent)]/15 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Folded Composable Workspace Toolbar */}
          {!minimizedMenus.songHeader && showLayoutControls && (
            <PracticeLayoutBar
              layout={workspaceLayout}
              instrument={settings.instrument}
              onSelectMode={handleSelectLayoutMode}
              onTogglePanel={handleTogglePanel}
              onMovePanel={handleMovePanel}
              onTogglePanelSpan={handleTogglePanelSpan}
              onResetLayout={handleResetLayout}
            />
          )}
        </section>

        {/* Piano Left-Hand Expandable Top Menu */}
        {settings.instrument === 'piano' &&
          workspaceLayout.panels.some((p) => p.id === 'lhOptions' && p.visible) && (
            <LeftHandOptionsPanel
              topMenu
              expanded={isLhMenuExpanded}
              onToggleExpand={() => setIsLhMenuExpanded((v) => !v)}
              handPractice={settings.pianoHandPractice}
              onSelectHandPractice={(mode) => {
                pianoNoteLastSeenRef.current = {};
                pianoChordHoldStartRef.current = null;
                setPianoMatchedMidis([]);
                setSettings((s) => ({ ...s, pianoHandPractice: mode }));
              }}
              rightHandMidi={activePianoRhMidi}
              isCustomPress={customPianoRhMidi !== null}
              keySignature={song.keySignature}
              chordOptions={chordOptions}
              selectedChordId={activeChord.id}
              onSelectChord={handleSelectChordOption}
              selectedStyle={settings.leftHandStyle}
              onSelectStyle={handleSelectLeftHandStyle}
              onAuditionOption={handleAuditionLeftHandOption}
              onResetToSongNote={() => {
                setCustomPianoRhMidi(null);
                setCustomChordId(null);
              }}
            />
          )}

        {/* Composable Practice Workspace Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {workspaceLayout.panels.map((panel) => {
            if (!panel.visible) return null;
            if (panel.id === 'lhOptions') return null;

            const colSpanClass =
              panel.span === 'half' ? 'lg:col-span-6' : 'lg:col-span-12';

            if (panel.id === 'detection') {
              return (
                <div key={panel.id} className={colSpanClass}>
                  <DetectionFeedbackBar
                    instrument={settings.instrument}
                    targetNote={targetNote}
                    micActive={micActive}
                    micError={micError}
                    micPermission={micPermission}
                    playMode={settings.playMode}
                    bpm={settings.bpm}
                    defaultBpm={song.defaultBpm}
                    isPlayAlong={isPlayAlong}
                    playAlongGuideAudio={playAlongGuideAudio}
                    playAlongMatched={playAlongStats.matched}
                    playAlongAttempted={playAlongStats.attempted}
                    latestPitch={latestPitch}
                    rmsLevel={rmsLevel}
                    effectiveRmsThreshold={effectiveDetection.rmsThreshold}
                    centsTolerance={settings.centsTolerance}
                    feedback={feedback}
                    pianoSummary={`RH f${getPianoRightHandFinger(songRhMidi)} · LH ${activeChord.symbol}`}
                    fluteSummary={
                      activeFluteHint
                        ? `${activeFluteHint.register} · ${activeFluteHint.summary}`
                        : undefined
                    }
                    onTogglePlayAlong={handleTogglePlayAlong}
                    onSelectPlayMode={handleSetPlayMode}
                    onChangeBpm={handleSetBpm}
                    onToggleGuideAudio={() => setPlayAlongGuideAudio((v) => !v)}
                    onToggleMic={() => (micActive ? stopMic() : startMic(isPlayAlong))}
                  />
                </div>
              );
            }

            if (panel.id === 'score') {
              return (
                <div
                  key={panel.id}
                  style={{ borderTopWidth: '3px', borderTopColor: activeSongAccent }}
                  className={`${colSpanClass} bg-[var(--cn-surface)] border border-[var(--cn-border)] rounded-2xl shadow-[0_1px_2px_rgba(0,0,0,0.06)] ${
                    workspaceLayout.mode === 'compact' || mobileDualView
                      ? 'p-2.5 sm:p-4'
                      : 'p-4 sm:p-6'
                  }`}
                >
            {/* Compact inline transport & notation layer toolbar */}
            {minimizedMenus.scoreToolbar ? (
              <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-[var(--cn-border-subtle)]">
                <div className="flex items-center gap-1.5 min-w-0">
                  <button
                    type="button"
                    onClick={handleTogglePlayAlong}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isPlayAlong
                        ? 'bg-[var(--cn-accent-2)] text-white'
                        : 'bg-[var(--cn-accent)] text-white hover:bg-[var(--cn-accent-hover)]'
                    }`}
                  >
                    {isPlayAlong ? <Square className="w-3 h-3 fill-current" /> : <Radio className="w-3 h-3" />}
                    {isPlayAlong ? 'Stop' : 'Start'}
                  </button>
                  <button
                    type="button"
                    onClick={handleToggleDemoPlay}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isPlayingDemo
                        ? 'bg-[var(--cn-accent-2)] text-white'
                        : 'bg-[var(--cn-ink)] text-[var(--cn-canvas)]'
                    }`}
                  >
                    {isPlayingDemo ? <Square className="w-3 h-3 fill-current" /> : <Play className="w-3 h-3 fill-current" />}
                    {isPlayingDemo ? 'Stop' : 'Listen'}
                  </button>
                  <span className="font-mono text-[11px] text-[var(--cn-ink-subtle)] tabular-nums whitespace-nowrap">
                    {settings.bpm} BPM
                  </span>
                  {currentOctaveShift !== 0 && (
                    <span className="font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[var(--cn-accent-soft)] text-[var(--cn-accent)] tabular-nums whitespace-nowrap">
                      Oct {formatOctaveShift(currentOctaveShift)}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={toggleFretboardPopup}
                    aria-pressed={isFretboardPopup}
                    title={isFretboardPopup ? 'Hide instrument popup' : 'Show instrument popup'}
                    className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isFretboardPopup
                        ? 'border-[var(--cn-accent)] bg-[var(--cn-accent-soft)] text-[var(--cn-accent)]'
                        : 'border-[var(--cn-border-strong)] bg-[var(--cn-surface-soft)] text-[var(--cn-ink)] hover:bg-[var(--cn-surface-well)]'
                    }`}
                  >
                    <Maximize2 className="w-3 h-3" />
                    {isFretboardPopup
                      ? 'Hide'
                      : settings.instrument === 'piano'
                      ? 'Piano'
                      : settings.instrument === 'flute'
                      ? 'Flute'
                      : 'Guitar'}
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleMenuMinimized('scoreToolbar')}
                    aria-expanded={false}
                    title="Expand score toolbar"
                    className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold rounded-md border border-[var(--cn-border-strong)] bg-[var(--cn-surface-soft)] text-[var(--cn-ink)] hover:bg-[var(--cn-surface-well)] cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <ChevronDown className="w-3.5 h-3.5" />
                    Toolbar
                  </button>
                </div>
              </div>
            ) : (
            <div
              className={`flex flex-wrap items-center justify-between gap-2 sm:gap-3 border-b border-[var(--cn-border-subtle)] ${
                workspaceLayout.mode === 'compact' || mobileDualView
                  ? 'pb-2 mb-2 sm:pb-3 sm:mb-3'
                  : 'pb-5 mb-5'
              }`}
            >
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleTogglePlayAlong}
                  title={
                    !isPlayAlong &&
                    !micActive &&
                    (micPermission === 'denied' || micPermission === 'unsupported')
                      ? 'Start practicing with the on-screen instrument (enable microphone anytime to grade real sound)'
                      : isPlayAlong
                      ? 'Stop active practice session'
                      : 'Start practicing this song'
                  }
                  className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isPlayAlong
                      ? 'bg-[var(--cn-accent-2)] text-white hover:opacity-90'
                      : 'bg-[var(--cn-accent)] text-white hover:bg-[var(--cn-accent-hover)]'
                  }`}
                >
                  {isPlayAlong ? (
                    <>
                      <Square className="w-3.5 h-3.5 fill-current" />
                      Stop Practice
                    </>
                  ) : (
                    <>
                      <Radio className="w-3.5 h-3.5" />
                      {feedback.kind === 'complete' ? 'Practice again' : 'Start Practice'}
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleToggleDemoPlay}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isPlayingDemo
                      ? 'bg-[var(--cn-accent-2)] text-white hover:opacity-90'
                      : 'bg-[var(--cn-ink)] text-[var(--cn-canvas)] hover:opacity-90'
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
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-[var(--cn-border)] text-[var(--cn-ink)] hover:bg-[var(--cn-surface-muted)] disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  Hear note
                </button>

                <div className="h-5 w-px bg-[var(--cn-border)] mx-1 hidden sm:block" />

                <button
                  type="button"
                  onClick={handlePrev}
                  aria-label="Previous note"
                  className="p-2 rounded-lg border border-[var(--cn-border)] text-[var(--cn-ink-2)] hover:bg-[var(--cn-surface-muted)] transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleSkip}
                  aria-label="Skip to next note"
                  className="inline-flex items-center gap-1 px-2.5 py-2 text-xs font-medium rounded-lg border border-[var(--cn-border)] text-[var(--cn-ink-2)] hover:bg-[var(--cn-surface-muted)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <SkipForward className="w-3.5 h-3.5" />
                  Skip
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  aria-label="Restart song"
                  className="p-2 rounded-lg border border-[var(--cn-border)] text-[var(--cn-ink-2)] hover:bg-[var(--cn-surface-muted)] transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>

                <div className="h-5 w-px bg-[var(--cn-border)] mx-1 hidden sm:block" />

                {/* Practice & Play Speed controls */}
                <div
                  className="inline-flex flex-wrap items-center gap-1.5"
                  role="group"
                  aria-label="Practice and playback speed"
                >
                  <div className="inline-flex items-center rounded-lg border border-[var(--cn-border)] bg-[var(--cn-surface-soft)]">
                    <button
                      type="button"
                      onClick={() => handleSetBpm(settings.bpm - 4)}
                      disabled={settings.bpm <= 36}
                      aria-label="Decrease speed by 4 BPM"
                      title="Slower (-4 BPM)"
                      className="p-1.5 text-[var(--cn-ink-muted)] hover:text-[var(--cn-ink)] hover:bg-[var(--cn-surface-well)] rounded-l-lg disabled:opacity-35 transition-colors cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSetBpm(song.defaultBpm)}
                      title={`Practice / play speed (song default: ${song.defaultBpm} BPM). Click to reset to 1×.`}
                      className="px-2 py-1 font-mono text-xs font-semibold tabular-nums text-[var(--cn-ink)] hover:bg-[var(--cn-surface-well)] transition-colors whitespace-nowrap cursor-pointer"
                    >
                      {settings.bpm} BPM
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSetBpm(settings.bpm + 4)}
                      disabled={settings.bpm >= 220}
                      aria-label="Increase speed by 4 BPM"
                      title="Faster (+4 BPM)"
                      className="p-1.5 text-[var(--cn-ink-muted)] hover:text-[var(--cn-ink)] hover:bg-[var(--cn-surface-well)] rounded-r-lg disabled:opacity-35 transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Per-song octave shift (-2..+2) */}
                  <div
                    className={`inline-flex items-center rounded-lg border ${
                      currentOctaveShift !== 0
                        ? 'border-[var(--cn-accent)] bg-[var(--cn-accent-soft)]'
                        : 'border-[var(--cn-border)] bg-[var(--cn-surface-soft)]'
                    }`}
                    role="group"
                    aria-label="Shift song octave up or down"
                  >
                    <button
                      type="button"
                      onClick={() => handleShiftSongOctave(currentOctaveShift - 1)}
                      disabled={currentOctaveShift <= MIN_OCTAVE_SHIFT}
                      aria-label="Shift song down one octave"
                      title="Shift down 1 octave (-12 semitones)"
                      className="p-1.5 text-[var(--cn-ink-muted)] hover:text-[var(--cn-ink)] hover:bg-[var(--cn-surface-well)] rounded-l-lg disabled:opacity-35 transition-colors cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleShiftSongOctave(0)}
                      title={`Octave shift saved for "${song.title}" (${formatOctaveShift(currentOctaveShift)} oct / ${currentOctaveShift * 12} st). Click to reset to 0.`}
                      className={`px-2 py-1 font-mono text-xs font-semibold tabular-nums hover:bg-[var(--cn-surface-well)] transition-colors whitespace-nowrap cursor-pointer ${
                        currentOctaveShift !== 0 ? 'text-[var(--cn-accent)]' : 'text-[var(--cn-ink)]'
                      }`}
                    >
                      Oct {formatOctaveShift(currentOctaveShift)}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleShiftSongOctave(currentOctaveShift + 1)}
                      disabled={currentOctaveShift >= MAX_OCTAVE_SHIFT}
                      aria-label="Shift song up one octave"
                      title="Shift up 1 octave (+12 semitones)"
                      className="p-1.5 text-[var(--cn-ink-muted)] hover:text-[var(--cn-ink)] hover:bg-[var(--cn-surface-well)] rounded-r-lg disabled:opacity-35 transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Compact playback volume boost (0%–300%) */}
                  <div
                    className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg border border-[var(--cn-border)] bg-[var(--cn-surface-soft)]"
                    title="Playback volume (up to 300% boost with soft limiter)"
                  >
                    <Volume2 className="w-3.5 h-3.5 text-[var(--cn-ink-muted)] shrink-0" />
                    <label htmlFor="toolbar-volume-slider" className="sr-only">
                      Playback volume
                    </label>
                    <input
                      id="toolbar-volume-slider"
                      type="range"
                      min={0}
                      max={3}
                      step={0.05}
                      value={settings.playbackVolume}
                      onChange={(e) =>
                        setSettings((s) => ({
                          ...s,
                          playbackVolume: Number(e.target.value),
                        }))
                      }
                      className="studio-slider w-16 sm:w-20"
                    />
                    <span className="font-mono text-[11px] font-semibold tabular-nums text-[var(--cn-ink)] w-9 text-right">
                      {Math.round(settings.playbackVolume * 100)}%
                    </span>
                  </div>
                </div>
              </div>

              {/* Quick Guitar Notes/Tab view switcher + Fit both (mobile) + Display/Loop toggles */}
              <div className="flex flex-wrap items-center gap-1.5 ml-auto">
                    {settings.instrument === 'guitar' && (
                      <div
                        className="inline-flex items-center p-0.5 bg-[var(--cn-surface-well)] rounded-lg border border-[var(--cn-border)]"
                        role="group"
                        aria-label="Guitar notation view"
                      >
                        {(
                          [
                            ['staff', 'Notes'],
                            ['both', 'Notes+Tab'],
                            ['tabs', 'Tab'],
                          ] as const
                        ).map(([mode, label]) => (
                          <button
                            key={mode}
                            type="button"
                            onClick={() => setSettings((s) => ({ ...s, notationView: mode }))}
                            title={
                              mode === 'staff'
                                ? 'Show only musical notes (standard notation)'
                                : mode === 'tabs'
                                ? 'Show only guitar tablature'
                                : 'Show both musical notes and guitar tabs'
                            }
                            className={`px-2 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                              settings.notationView === mode
                                ? 'bg-[var(--cn-surface)] text-[var(--cn-ink)] shadow-sm'
                                : 'text-[var(--cn-ink-muted)] hover:text-[var(--cn-ink)]'
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    )}

                    {/* Direct instrument popup toggle (disabled by default) */}
                    <button
                      type="button"
                      onClick={toggleFretboardPopup}
                      aria-pressed={isFretboardPopup}
                      title={isFretboardPopup ? 'Hide floating instrument popup' : 'Open floating instrument popup'}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        isFretboardPopup
                          ? 'border-[var(--cn-accent)] bg-[var(--cn-accent-soft)] text-[var(--cn-accent)]'
                          : 'border-[var(--cn-border)] bg-[var(--cn-surface-soft)] text-[var(--cn-ink-2)] hover:bg-[var(--cn-surface-muted)]'
                      }`}
                    >
                      <Maximize2 className="w-3.5 h-3.5" />
                      {isFretboardPopup
                        ? `Hide ${settings.instrument === 'piano' ? 'piano' : settings.instrument === 'flute' ? 'flute' : 'guitar'}`
                        : `Show ${settings.instrument === 'piano' ? 'piano' : settings.instrument === 'flute' ? 'flute' : 'guitar'}`}
                    </button>

                    {/* Small-screen quick toggle to keep both Notes/Tabs and inline Instrument visible together */}
                    {workspaceLayout.panels.some((p) => p.id === 'instrument' && p.visible) && (
                      <button
                        type="button"
                        onClick={() => setMobileDualView((v) => !v)}
                        aria-pressed={mobileDualView}
                        title="Keep both the notes/tabs and the instrument visible together on small screens"
                        className={`lg:hidden inline-flex items-center gap-1 px-2 py-1.5 text-[11px] font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          mobileDualView
                            ? 'border-[var(--cn-accent)] bg-[var(--cn-accent-soft)] text-[var(--cn-accent)]'
                            : 'border-[var(--cn-border)] bg-[var(--cn-surface-soft)] text-[var(--cn-ink-2)]'
                        }`}
                      >
                        <Rows2 className="w-3.5 h-3.5" />
                        Fit both
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setShowScoreDisplayOptions((v) => !v)}
                      aria-expanded={showScoreDisplayOptions}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        showScoreDisplayOptions
                          ? 'border-[var(--cn-ink)] bg-[var(--cn-ink)] text-[var(--cn-canvas)]'
                          : 'border-[var(--cn-border)] bg-[var(--cn-surface-soft)] text-[var(--cn-ink-2)] hover:bg-[var(--cn-surface-muted)]'
                      }`}
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5" />
                      Display
                      {showScoreDisplayOptions ? (
                        <ChevronUp className="w-3 h-3" />
                      ) : (
                        <ChevronDown className="w-3 h-3" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowLoopControls((v) => !v)}
                      aria-expanded={showLoopControls || loop.enabled || isBarSelectMode || pendingLoopStart !== null}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        loop.enabled || isBarSelectMode || pendingLoopStart !== null
                          ? 'border-[var(--cn-accent)] bg-[var(--cn-accent-soft)] text-[var(--cn-accent)] font-semibold'
                          : showLoopControls
                          ? 'border-[var(--cn-ink)] bg-[var(--cn-ink)] text-[var(--cn-canvas)]'
                          : 'border-[var(--cn-border)] bg-[var(--cn-surface-soft)] text-[var(--cn-ink-2)] hover:bg-[var(--cn-surface-muted)]'
                      }`}
                    >
                      <Repeat className="w-3.5 h-3.5" />
                      {loop.enabled
                        ? `m.${loopBounds.startMeasure}–${loopBounds.endMeasure}`
                        : 'Loop'}
                      {showLoopControls || loop.enabled || isBarSelectMode || pendingLoopStart !== null ? (
                        <ChevronUp className="w-3 h-3" />
                      ) : (
                        <ChevronDown className="w-3 h-3" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleMenuMinimized('scoreToolbar')}
                      aria-expanded={true}
                      title="Minimize score toolbar"
                      className="inline-flex items-center justify-center p-1.5 rounded-lg border border-[var(--cn-border)] bg-[var(--cn-surface-soft)] text-[var(--cn-ink-muted)] hover:text-[var(--cn-ink)] hover:bg-[var(--cn-surface-well)] transition-colors shrink-0 cursor-pointer"
                    >
                      <ChevronUp className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
            )}

                {/* Folded Display Options & Speed Multipliers */}
                {!minimizedMenus.scoreToolbar && showScoreDisplayOptions && (
                  <div className="flex flex-wrap items-center justify-between gap-2.5 pb-3.5 mb-3.5 border-b border-[var(--cn-border-subtle)]">
                    <div className="flex flex-wrap items-center gap-2">
                      {settings.instrument === 'piano' ? (
                        <div
                          className="flex items-center gap-1 p-1 bg-[var(--cn-surface-well)] rounded-lg"
                          title="Choose which hand(s) drive cursor advancement (both hands are always shown)"
                        >
                          <span className="pl-2 pr-1 text-[11px] font-medium text-[var(--cn-ink-subtle)] whitespace-nowrap hidden sm:inline">
                            Advance on:
                          </span>
                          {(
                            [
                              ['left', 'Left hand'],
                              ['both', 'Both hands'],
                              ['right', 'Right hand'],
                            ] as const
                          ).map(([mode, label]) => (
                            <button
                              key={mode}
                              type="button"
                              onClick={() => {
                                pianoNoteLastSeenRef.current = {};
                                pianoChordHoldStartRef.current = null;
                                setPianoMatchedMidis([]);
                                setSettings((s) => ({ ...s, pianoHandPractice: mode }));
                              }}
                              className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                                settings.pianoHandPractice === mode
                                  ? 'bg-[var(--cn-surface)] text-[var(--cn-ink)] shadow-sm'
                                  : 'text-[var(--cn-ink-muted)] hover:text-[var(--cn-ink)]'
                              }`}
                            >
                              {label}
                            </button>
                          ))}
                        </div>
                      ) : settings.instrument === 'flute' ? (
                        <span className="px-2.5 py-1 text-xs font-semibold rounded-md bg-[var(--cn-surface-well)] text-[var(--cn-ink-2)]">
                          {settings.fluteModel === 'yamaha-yrs24b'
                            ? 'Yamaha YRS-24B · 8va (A4=442)'
                            : 'Concert Treble Staff'}
                        </span>
                      ) : (
                        <div className="flex items-center gap-1 p-1 bg-[var(--cn-surface-well)] rounded-lg">
                          {(
                            [
                              ['staff', 'Notes only'],
                              ['both', 'Notes + Tab'],
                              ['tabs', 'Tab only'],
                            ] as const
                          ).map(([mode, label]) => (
                            <button
                              key={mode}
                              type="button"
                              onClick={() => setSettings((s) => ({ ...s, notationView: mode }))}
                              className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                                settings.notationView === mode
                                  ? 'bg-[var(--cn-surface)] text-[var(--cn-ink)] shadow-sm'
                                  : 'text-[var(--cn-ink-muted)] hover:text-[var(--cn-ink)]'
                              }`}
                            >
                              {label}
                            </button>
                          ))}
                        </div>
                      )}

                      <div className="flex flex-wrap items-center gap-1 p-1 bg-[var(--cn-surface-muted)] rounded-lg">
                        {(
                          [
                            ['showNoteNames', settings.instrument === 'guitar' ? 'Note labels' : 'Notes'],
                            ['showSolfege', 'Solfège'],
                            ['showLyrics', 'Lyrics'],
                            [
                              'showStringHints',
                              settings.instrument === 'piano'
                                ? 'Fingering'
                                : settings.instrument === 'flute'
                                ? 'Register'
                                : settings.notationView === 'tabs'
                                ? 'Fingers'
                                : 'String·Fret',
                            ],
                            ['colorNotes', 'Colors'],
                            ['autoScroll', 'Auto-scroll'],
                          ] as const
                        ).map(([key, label]) => (
                          <button
                            key={key}
                            type="button"
                            onClick={() => toggleSetting(key)}
                            className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                              settings[key]
                                ? 'bg-[var(--cn-surface)] text-[var(--cn-ink)] shadow-sm'
                                : 'text-[var(--cn-ink-subtle)] hover:text-[var(--cn-ink)]'
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <div className="inline-flex items-center p-0.5 rounded-lg bg-[var(--cn-surface-well)]">
                        {([0.5, 0.75, 1, 1.25, 1.5] as const).map((mult) => {
                          const targetBpm = Math.max(
                            36,
                            Math.min(220, Math.round(song.defaultBpm * mult))
                          );
                          const isActive = Math.abs(settings.bpm - targetBpm) <= 1;
                          return (
                            <button
                              key={mult}
                              type="button"
                              onClick={() => handleSetBpm(targetBpm)}
                              title={`${mult}× song speed (${targetBpm} BPM)`}
                              className={`px-2 py-1 text-[11px] font-mono font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                                isActive
                                  ? 'bg-[var(--cn-surface)] text-[var(--cn-ink)] shadow-sm'
                                  : 'text-[var(--cn-ink-muted)] hover:text-[var(--cn-ink)]'
                              }`}
                            >
                              {mult}×
                            </button>
                          );
                        })}
                      </div>

                      <button
                        type="button"
                        onClick={toggleFretboardPopup}
                        aria-pressed={isFretboardPopup}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          isFretboardPopup
                            ? 'border-[var(--cn-accent)] bg-[var(--cn-accent-soft)] text-[var(--cn-accent)]'
                            : 'border-[var(--cn-border)] bg-[var(--cn-surface)] text-[var(--cn-ink-2)] hover:bg-[var(--cn-surface-muted)]'
                        }`}
                      >
                        <Maximize2 className="w-3.5 h-3.5" />
                        {isFretboardPopup ? 'Hide' : 'Show'}{' '}
                        {settings.instrument === 'piano'
                          ? 'keyboard popup'
                          : settings.instrument === 'flute'
                          ? 'fingering popup'
                          : 'fretboard popup'}
                      </button>
                    </div>
                  </div>
                )}

            {/* Folded measure loop selector (auto-opens when looping or picking bars) */}
            {!minimizedMenus.scoreToolbar && (showLoopControls || loop.enabled || isBarSelectMode || pendingLoopStart !== null) && (
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-4 border-b border-[var(--cn-border-subtle)]">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleToggleLoop}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    loop.enabled
                      ? 'border-[var(--cn-accent)] bg-[var(--cn-accent)] text-white hover:bg-[var(--cn-accent-hover)]'
                      : 'border-[var(--cn-border)] bg-[var(--cn-surface)] text-[var(--cn-ink-2)] hover:bg-[var(--cn-surface-muted)]'
                  }`}
                >
                  <Repeat className="w-3.5 h-3.5" />
                  {loop.enabled ? 'Loop on' : 'Loop'}
                </button>

                <div className="flex items-center gap-1.5 text-xs text-[var(--cn-ink-muted)]">
                  <label htmlFor="loop-from" className="font-medium">
                    From
                  </label>
                  <select
                    id="loop-from"
                    value={loopBounds.startMeasure}
                    onChange={(e) => handleLoopStartChange(Number(e.target.value))}
                    className="px-2 py-1 text-xs font-mono font-semibold rounded-md border border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink)] focus:outline-none focus:ring-2 focus:ring-[var(--cn-accent)]/30 focus:border-[var(--cn-accent)] cursor-pointer"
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
                    className="px-2 py-1 text-xs font-mono font-semibold rounded-md border border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink)] focus:outline-none focus:ring-2 focus:ring-[var(--cn-accent)]/30 focus:border-[var(--cn-accent)] cursor-pointer"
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
                  className="px-2.5 py-1 text-xs font-medium rounded-md border border-[var(--cn-border)] bg-[var(--cn-surface-soft)] text-[var(--cn-ink-2)] hover:bg-[var(--cn-surface-muted)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  This bar
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (isBarSelectMode || pendingLoopStart !== null) {
                      setIsBarSelectMode(false);
                      setPendingLoopStart(null);
                    } else {
                      setIsBarSelectMode(true);
                    }
                  }}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isBarSelectMode || pendingLoopStart !== null
                      ? 'border-[var(--cn-accent-2)] bg-[var(--cn-accent-2-soft)] text-[var(--cn-accent-2)] font-semibold'
                      : 'border-[var(--cn-border)] bg-[var(--cn-surface-soft)] text-[var(--cn-ink-2)] hover:bg-[var(--cn-surface-muted)]'
                  }`}
                  title="Click or drag bar X to bar Y directly on the score"
                >
                  {isBarSelectMode || pendingLoopStart !== null ? 'Cancel bar pick' : 'Select bars'}
                </button>

                {loop.enabled && (
                  <button
                    type="button"
                    onClick={handleClearLoop}
                    className="text-xs text-[var(--cn-ink-muted)] hover:text-[var(--cn-ink)] underline underline-offset-2 whitespace-nowrap shrink-0 cursor-pointer ml-1"
                  >
                    Clear
                  </button>
                )}
              </div>

              <span className="text-xs text-[var(--cn-ink-subtle)] font-mono tabular-nums">
                {pendingLoopStart !== null
                  ? `Start: m.${pendingLoopStart} — click end bar on score (or m.${pendingLoopStart} again)`
                  : isBarSelectMode
                  ? 'Click or drag bar X to bar Y on the score'
                  : loop.enabled
                  ? `Repeating m.${loopBounds.startMeasure}–m.${loopBounds.endMeasure} (${loopNoteCount} note${loopNoteCount === 1 ? '' : 's'}) · use Select bars to change`
                  : `${song.totalMeasures} measures · click m.X to jump, or Select bars to loop`}
              </span>
            </div>
            )}

            {/* Progress bar across entire piece */}
            <div className="mb-2.5 sm:mb-4 h-1 w-full bg-[var(--cn-border-subtle)] rounded-full overflow-hidden">
              <div
                className="h-full bg-[var(--cn-accent)] transition-[width] duration-200"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            {/* Notation stage: scrollable viewport-capped on small screens in Fit-both mode so Instrument stays visible below */}
            <div
              className={
                mobileDualView && workspaceLayout.panels.some((p) => p.id === 'instrument' && p.visible)
                  ? 'max-h-[42svh] overflow-y-auto overscroll-contain lg:max-h-none lg:overflow-visible pr-0.5'
                  : undefined
              }
            >
            {settings.instrument === 'piano' ? (
              <PianoGrandStaff
                song={song}
                currentIndex={currentIndex}
                noteStatuses={noteStatuses}
                feedback={feedback}
                settings={settings}
                detectedMidi={
                  feedback.kind === 'wrong-note'
                    ? feedback.detectedMidi
                    : (latestPitch?.midi ?? null)
                }
                onSelectNote={handleSelectNote}
                loopRange={loop}
                loopSelectionPendingStart={pendingLoopStart}
                loopPreviewRange={loopDragPreview}
                isBarSelectMode={isBarSelectMode}
                onMeasurePointerDown={handleMeasurePointerDown}
                measureChordOverrides={measureChordOverrides}
                onPlayLeftHand={(midis) =>
                  pianoSynth.playBothHands(null, midis, 'triad-block', 1.4)
                }
                isPlaying={
                  isPlayingDemo || (isPlayAlong && settings.playMode === 'free')
                }
                getActiveEventTiming={getActiveEventTiming}
              />
            ) : settings.instrument === 'guitar' && settings.notationView === 'tabs' ? (
              <GuitarTabView
                song={song}
                currentIndex={currentIndex}
                noteStatuses={noteStatuses}
                feedback={feedback}
                settings={settings}
                detectedMidi={
                  feedback.kind === 'wrong-note'
                    ? feedback.detectedMidi
                    : (latestPitch?.midi ?? null)
                }
                onSelectNote={handleSelectNote}
                loopRange={loop}
                loopSelectionPendingStart={pendingLoopStart}
                loopPreviewRange={loopDragPreview}
                isBarSelectMode={isBarSelectMode}
                onMeasurePointerDown={handleMeasurePointerDown}
              />
            ) : (
              <SheetMusicStaff
                song={song}
                currentIndex={currentIndex}
                noteStatuses={noteStatuses}
                feedback={feedback}
                settings={settings}
                detectedMidi={
                  feedback.kind === 'wrong-note'
                    ? feedback.detectedMidi
                    : (latestPitch?.midi ?? null)
                }
                onSelectNote={handleSelectNote}
                showStackedTabs={
                  settings.instrument === 'guitar' && settings.notationView === 'both'
                }
                loopRange={loop}
                loopSelectionPendingStart={pendingLoopStart}
                loopPreviewRange={loopDragPreview}
                isBarSelectMode={isBarSelectMode}
                onMeasurePointerDown={handleMeasurePointerDown}
                instrument={settings.instrument}
              />
            )}
            </div>

            {settings.colorNotes && (
              <div className="mt-4 pt-3 border-t border-[var(--cn-border-subtle)] flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-[11px]">
                <span className="font-semibold text-[var(--cn-ink-muted)]">Note colors:</span>
                {getNoteColorLegend(isDarkTheme).map((item) => (
                  <span key={item.note} className="inline-flex items-center gap-1.5 font-mono font-semibold text-[var(--cn-ink)]">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: item.color }}
                    />
                    {item.note}
                    <span className="font-sans font-normal text-[var(--cn-ink-subtle)]">{item.solfege}</span>
                  </span>
                ))}
              </div>
            )}

            <p className="mt-4 text-xs text-[var(--cn-ink-subtle)]">
              {settings.instrument === 'piano'
                ? 'Grand Staff pairs treble clef (Right Hand, emerald) with bass clef (Left Hand, cobalt) · Change the chord or LH pattern below to update both staves live'
                : settings.instrument === 'flute'
                ? settings.fluteModel === 'yamaha-yrs24b'
                  ? 'Yamaha YRS-24B soprano recorder in C · Baroque fingering · A4 = 442 Hz · 12.88 in, ~3.2 oz (8va above written)'
                  : 'Standard concert-pitch treble clef (no 8vb) · Click any note to jump directly there · Boehm key chart below updates automatically'
                : settings.notationView === 'tabs'
                ? 'Numbers show the exact fret to press on each string (0 = open string) · Click any fret to jump directly there'
                : settings.notationView === 'both'
                ? '5-line treble clef paired with synchronized 6-line guitar tablature below · Click any note or fret to jump directly there'
                : 'Blue diamond marks the active play cursor · Click any note to jump directly there · Guitar clef shows '}
              {settings.instrument === 'guitar' && settings.notationView === 'staff' && (
                <>
                  <span className="italic font-serif">8</span> beneath (sounds one octave lower than written)
                </>
              )}
            </p>
                </div>
              );
            }

            if (panel.id === 'coach') {
              return (
                <section
                  key={panel.id}
                  className={`${colSpanClass} bg-[var(--cn-surface)] border border-[var(--cn-border)] rounded-2xl p-4 sm:p-6 shadow-[0_1px_2px_rgba(0,0,0,0.06)]`}
                >
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                    <div className="lg:col-span-7">
                      <PitchCoachPanel
                        targetNote={targetNote}
                        micActive={micActive}
                        micError={micError}
                        micPermission={micPermission}
                        rmsLevel={rmsLevel}
                        latestPitch={latestPitch}
                        feedback={feedback}
                        centsTolerance={settings.centsTolerance}
                        effectiveRmsThreshold={effectiveDetection.rmsThreshold}
                        onStartMic={() => startMic(isPlayAlong)}
                        onHearTarget={handleHearTarget}
                        onReset={handleReset}
              instrument={settings.instrument}
              pianoHint={{
                rhMidi: songRhMidi ?? 60,
                rhFinger: getPianoRightHandFinger(songRhMidi),
                chordSymbol: activeChord.symbol,
                lhNotes: activeLhOption.noteLabels.join('·'),
                handPractice: settings.pianoHandPractice,
              }}
              fluteHint={activeFluteHint}
            />
          </div>

          <div className="lg:col-span-5 pt-4 lg:border-l lg:border-[var(--cn-border)] lg:pl-8 space-y-5">
            <div>
              <h2 className="font-serif text-lg font-semibold text-[var(--cn-ink)]">
                Practice Settings
              </h2>
              <p className="text-xs text-[var(--cn-ink-subtle)] mt-0.5">
                {settings.instrument === 'piano'
                  ? 'Adjust how the play cursor listens and waits for your piano.'
                  : settings.instrument === 'flute'
                  ? 'Adjust how the play cursor listens and waits for your flute.'
                  : 'Adjust how the play cursor listens and waits for your guitar.'}
              </p>
            </div>

            {/* Color Theme */}
            <div className="space-y-2">
              <span className="text-xs font-medium text-[var(--cn-ink-muted)]">Color theme</span>
              <div className="grid grid-cols-3 gap-1 p-1 bg-[var(--cn-surface-well)] rounded-lg">
                {(
                  [
                    { id: 'light', label: 'Light' },
                    { id: 'dark', label: 'Black' },
                    { id: 'dark-blue', label: 'Dark Blue' },
                  ] as const
                ).map((t) => {
                  const active = settings.theme === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setSettings((s) => ({ ...s, theme: t.id }))}
                      aria-pressed={active}
                      className={`py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                        active
                          ? 'bg-[var(--cn-surface)] text-[var(--cn-ink)] shadow-sm'
                          : 'text-[var(--cn-ink-muted)] hover:text-[var(--cn-ink)]'
                      }`}
                    >
                      {t.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Cursor Mode */}
            <div className="space-y-2">
              <span className="text-xs font-medium text-[var(--cn-ink-muted)]">Cursor progression</span>
              <div className="grid grid-cols-2 gap-1 p-1 bg-[var(--cn-surface-well)] rounded-lg">
                <button
                  type="button"
                  onClick={() => handleSetPlayMode('wait')}
                  className={`py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                    settings.playMode === 'wait'
                      ? 'bg-[var(--cn-surface)] text-[var(--cn-ink)] shadow-sm'
                      : 'text-[var(--cn-ink-muted)] hover:text-[var(--cn-ink)]'
                  }`}
                >
                  Wait for note
                </button>
                <button
                  type="button"
                  onClick={() => handleSetPlayMode('free')}
                  className={`py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                    settings.playMode === 'free'
                      ? 'bg-[var(--cn-surface)] text-[var(--cn-ink)] shadow-sm'
                      : 'text-[var(--cn-ink-muted)] hover:text-[var(--cn-ink)]'
                  }`}
                >
                  Steady tempo
                </button>
              </div>
            </div>

            {/* Octave Matching */}
            <div className="space-y-2">
              <span className="text-xs font-medium text-[var(--cn-ink-muted)]">Pitch matching</span>
              <div className="grid grid-cols-2 gap-1 p-1 bg-[var(--cn-surface-well)] rounded-lg">
                <button
                  type="button"
                  onClick={() => setSettings((s) => ({ ...s, matchMode: 'guitar-8vb' }))}
                  className={`py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                    settings.matchMode === 'guitar-8vb'
                      ? 'bg-[var(--cn-surface)] text-[var(--cn-ink)] shadow-sm'
                      : 'text-[var(--cn-ink-muted)] hover:text-[var(--cn-ink)]'
                  }`}
                >
                  {settings.instrument === 'piano' || settings.instrument === 'flute'
                    ? 'Exact octave'
                    : 'Guitar (8vb exact)'}
                </button>
                <button
                  type="button"
                  onClick={() => setSettings((s) => ({ ...s, matchMode: 'any-octave' }))}
                  className={`py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                    settings.matchMode === 'any-octave'
                      ? 'bg-[var(--cn-surface)] text-[var(--cn-ink)] shadow-sm'
                      : 'text-[var(--cn-ink-muted)] hover:text-[var(--cn-ink)]'
                  }`}
                >
                  Any octave
                </button>
              </div>
            </div>

            {/* Sliders with explicit numeric values & units */}
            <div className="space-y-4">
              <div className="space-y-2">
                <div className="flex justify-between text-xs">
                  <label htmlFor="inline-volume-slider" className="font-medium text-[var(--cn-ink-muted)]">
                    Playback volume
                  </label>
                  <span className="font-mono tabular-nums text-[var(--cn-ink)]">
                    {Math.round(settings.playbackVolume * 100)}%
                    {settings.playbackVolume > 1.05 ? ' (Boost)' : ''}
                  </span>
                </div>
                <input
                  id="inline-volume-slider"
                  type="range"
                  min={0}
                  max={3}
                  step={0.05}
                  value={settings.playbackVolume}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, playbackVolume: Number(e.target.value) }))
                  }
                  className="studio-slider w-full"
                />
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-xs">
                  <label htmlFor="bpm-slider" className="font-medium text-[var(--cn-ink-muted)]">
                    Practice / play speed
                  </label>
                  <span className="font-mono tabular-nums text-[var(--cn-ink)]">
                    {settings.bpm} BPM ·{' '}
                    {(settings.bpm / Math.max(1, song.defaultBpm))
                      .toFixed(2)
                      .replace(/\.?0+$/, '')}
                    ×
                  </span>
                </div>
                <input
                  id="bpm-slider"
                  type="range"
                  min={36}
                  max={220}
                  step={2}
                  value={settings.bpm}
                  onChange={(e) => handleSetBpm(Number(e.target.value))}
                  className="studio-slider w-full"
                />
                <div className="flex flex-wrap items-center gap-1.5">
                  {([0.5, 0.75, 1, 1.25, 1.5] as const).map((mult) => {
                    const targetBpm = Math.max(
                      36,
                      Math.min(220, Math.round(song.defaultBpm * mult))
                    );
                    const active = Math.abs(settings.bpm - targetBpm) <= 1;
                    return (
                      <button
                        key={mult}
                        type="button"
                        onClick={() => handleSetBpm(targetBpm)}
                        className={`px-2 py-1 text-[11px] font-mono font-semibold rounded-md border transition-colors cursor-pointer ${
                          active
                            ? 'border-[var(--cn-accent)] bg-[var(--cn-accent-soft)] text-[var(--cn-accent)]'
                            : 'border-[var(--cn-border)] bg-[var(--cn-surface)] text-[var(--cn-ink-muted)] hover:text-[var(--cn-ink)]'
                        }`}
                      >
                        {mult === 1 ? `1× (${song.defaultBpm})` : `${mult}×`}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <label htmlFor="tol-slider" className="font-medium text-[var(--cn-ink-muted)]">
                    Tuning tolerance
                  </label>
                  <span className="font-mono tabular-nums text-[var(--cn-ink)]">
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
                  <label htmlFor="sens-scale-slider" className="font-medium text-[var(--cn-ink-muted)]">
                    Detection sensitivity scale
                  </label>
                  <span className="font-mono tabular-nums text-[var(--cn-ink)]">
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
                <div className="flex justify-between text-[11px] font-mono tabular-nums text-[var(--cn-ink-subtle)]">
                  <span>Gate {(effectiveDetection.rmsThreshold * 1000).toFixed(1)} mRMS</span>
                  <span>Clarity ≥ {Math.round((1 - effectiveDetection.yinThreshold) * 100)}%</span>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <label htmlFor="sens-slider" className="font-medium text-[var(--cn-ink-muted)]">
                    Base noise gate
                  </label>
                  <span className="font-mono tabular-nums text-[var(--cn-ink)]">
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
                  <label htmlFor="hold-slider" className="font-medium text-[var(--cn-ink-muted)]">
                    Note hold time
                  </label>
                  <span className="font-mono tabular-nums text-[var(--cn-ink)]">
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
              <span className="text-xs font-medium text-[var(--cn-ink-muted)]">
                Auto-scroll active staff line
              </span>
              <input
                type="checkbox"
                checked={settings.autoScroll}
                onChange={() => toggleSetting('autoScroll')}
                className="accent-[var(--cn-accent)] w-4 h-4 cursor-pointer"
              />
            </label>
          </div>
                  </div>
                </section>
              );
            }

            if (panel.id === 'instrument') {
              return (
                <section
                  key={panel.id}
                  id="guitar-map"
                  className={`${colSpanClass} bg-[var(--cn-surface)] border border-[var(--cn-border)] rounded-2xl scroll-mt-20 ${
                    mobileDualView && !isFretboardPopup
                      ? 'sticky bottom-0 z-20 lg:static shadow-[0_-6px_24px_rgba(0,0,0,0.12)] lg:shadow-[0_1px_2px_rgba(0,0,0,0.06)] p-2.5 sm:p-4 max-h-[42svh] overflow-y-auto lg:max-h-none lg:overflow-visible'
                      : workspaceLayout.mode === 'compact'
                      ? 'shadow-[0_1px_2px_rgba(0,0,0,0.06)] p-3.5 sm:p-4'
                      : 'shadow-[0_1px_2px_rgba(0,0,0,0.06)] p-4 sm:p-5'
                  }`}
                >
                  {settings.instrument === 'piano' ? (
                    isFretboardPopup ? (
                      <div className="flex flex-wrap items-center justify-between gap-3 py-4 px-5 rounded-xl border border-dashed border-[var(--cn-border-strong)] bg-[var(--cn-surface-soft)] text-sm text-[var(--cn-ink-muted)]">
                        <span>Piano keyboard is open in a floating popup window.</span>
                        <button
                          type="button"
                          onClick={toggleFretboardPopup}
                          className="px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-[var(--cn-surface)] border border-[var(--cn-border-strong)] text-[var(--cn-ink)] hover:bg-[var(--cn-surface-muted)] transition-colors cursor-pointer"
                        >
                          Dock back here
                        </button>
                      </div>
                    ) : (
                      <PianoKeyboard
                        rightHandMidi={activePianoRhMidi}
                        rightHandFinger={activeRhFinger}
                        leftHandMidis={activeLhOption.midis}
                        leftHandFingers={activeLhOption.fingers}
                        pressedMidi={lastPressedPianoMidi}
                        matchedMidis={pianoMatchedMidis}
                        detectedMidi={latestPitch?.midi ?? null}
                        isWrongNote={feedback.kind === 'wrong-note'}
                        handPractice={settings.pianoHandPractice}
                        onPressKey={handlePressPianoKey}
                        scale={settings.fretboardScale}
                        onScaleChange={(fretboardScale) =>
                          setSettings((s) => ({ ...s, fretboardScale }))
                        }
                        onTogglePopup={toggleFretboardPopup}
                      />
                    )
                  ) : settings.instrument === 'flute' ? (
                    isFretboardPopup ? (
                      <div className="flex flex-wrap items-center justify-between gap-3 py-4 px-5 rounded-xl border border-dashed border-[var(--cn-border-strong)] bg-[var(--cn-surface-soft)] text-sm text-[var(--cn-ink-muted)]">
                        <span>Flute fingering chart is open in a floating popup window.</span>
                        <button
                          type="button"
                          onClick={toggleFretboardPopup}
                          className="px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-[var(--cn-surface)] border border-[var(--cn-border-strong)] text-[var(--cn-ink)] hover:bg-[var(--cn-surface-muted)] transition-colors cursor-pointer"
                        >
                          Dock back here
                        </button>
                      </div>
                    ) : (
                      <FluteFingeringView
                        targetMidi={activeFluteMidi}
                        detectedMidi={latestPitch?.midi ?? null}
                        isWrongNote={feedback.kind === 'wrong-note'}
                        colorNotes={settings.colorNotes}
                        isDarkTheme={isDarkTheme}
                        fluteModel={settings.fluteModel}
                        onFluteModelChange={handleFluteModelChange}
                        onPlayNote={handlePlayFluteNote}
                        scale={settings.fretboardScale}
                        onScaleChange={(fretboardScale) =>
                          setSettings((s) => ({ ...s, fretboardScale }))
                        }
                        onTogglePopup={toggleFretboardPopup}
                      />
                    )
                  ) : isFretboardPopup ? (
                    <div className="flex flex-wrap items-center justify-between gap-3 py-4 px-5 rounded-xl border border-dashed border-[var(--cn-border-strong)] bg-[var(--cn-surface-soft)] text-sm text-[var(--cn-ink-muted)]">
                      <span>Classical guitar fingerboard is open in a floating popup window.</span>
                      <button
                        type="button"
                        onClick={toggleFretboardPopup}
                        className="px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-[var(--cn-surface)] border border-[var(--cn-border-strong)] text-[var(--cn-ink)] hover:bg-[var(--cn-surface-muted)] transition-colors cursor-pointer"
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
                      events={song.events}
                      currentIndex={currentIndex}
                      onSelectNote={handleSelectNote}
                    />
                  )}
                </section>
              );
            }

            if (panel.id === 'tips') {
              return (
                <section
                  key={panel.id}
                  id="practice-tips"
                  className={`${colSpanClass} bg-[var(--cn-surface)] border border-[var(--cn-border)] rounded-2xl p-5 grid grid-cols-1 md:grid-cols-3 gap-6 scroll-mt-20`}
                >
                  {settings.instrument === 'piano' ? (
                    <>
                      <div className="space-y-1.5">
                        <h3 className="font-serif text-base font-semibold text-[var(--cn-ink)]">
                          01. Pairing both hands
                        </h3>
                        <p className="text-sm text-[var(--cn-ink-muted)] leading-relaxed">
                          Start with <strong className="text-[var(--cn-ink)]">Single Bass</strong> or <strong className="text-[var(--cn-ink)]">Open Fifth</strong> on beat 1 while your right hand plays the melody. Once steady, upgrade to Broken Chord or Alberti Bass.
                        </p>
                      </div>
                      <div className="space-y-1.5">
                        <h3 className="font-serif text-base font-semibold text-[var(--cn-ink)]">
                          02. Reading the Grand Staff
                        </h3>
                        <p className="text-sm text-[var(--cn-ink-muted)] leading-relaxed">
                          The top treble clef guides your right hand (emerald) at true concert pitch, while the lower bass clef updates live to show your chosen left-hand voicing (cobalt).
                        </p>
                      </div>
                      <div className="space-y-1.5">
                        <h3 className="font-serif text-base font-semibold text-[var(--cn-ink)]">
                          03. Explore chords live
                        </h3>
                        <p className="text-sm text-[var(--cn-ink-muted)] leading-relaxed">
                          Click any right-hand key on the piano (or press A–K on your computer keyboard) to instantly see and hear matching left-hand chords and accompaniment styles.
                        </p>
                      </div>
                    </>
                  ) : settings.instrument === 'flute' ? (
                    settings.fluteModel === 'yamaha-yrs24b' ? (
                      <>
                        <div className="space-y-1.5">
                          <h3 className="font-serif text-base font-semibold text-[var(--cn-ink)]">
                            01. Yamaha YRS-24B specs
                          </h3>
                          <p className="text-sm text-[var(--cn-ink-muted)] leading-relaxed">
                            Key of C beginner soprano recorder with <strong className="text-[var(--cn-ink)]">Baroque (English)</strong> fingering · tuned to <strong className="text-[var(--cn-ink)]">A4 = 442 Hz</strong> · 12.88 in long, ~3.2 oz ABS body.
                          </p>
                        </div>
                        <div className="space-y-1.5">
                          <h3 className="font-serif text-base font-semibold text-[var(--cn-ink)]">
                            02. Reading 8va &amp; forked F
                          </h3>
                          <p className="text-sm text-[var(--cn-ink-muted)] leading-relaxed">
                            Soprano recorder sounds one octave above written treble clef (marked with <span className="italic">8</span> above). On Baroque fingering, low F uses <strong className="text-[var(--cn-ink)]">T·1·2·3 | 4·–·6·7</strong>.
                          </p>
                        </div>
                        <div className="space-y-1.5">
                          <h3 className="font-serif text-base font-semibold text-[var(--cn-ink)]">
                            03. Breath &amp; mic placement
                          </h3>
                          <p className="text-sm text-[var(--cn-ink-muted)] leading-relaxed">
                            Use gentle &ldquo;du&rdquo; air for low notes and pinch the back thumb hole for upper register (E5–D6 written). Keep your mic 40–60 cm away; tracker reads up to 2600 Hz @ 442 Hz.
                          </p>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="space-y-1.5">
                          <h3 className="font-serif text-base font-semibold text-[var(--cn-ink)]">
                            01. Breath &amp; embouchure
                          </h3>
                          <p className="text-sm text-[var(--cn-ink-muted)] leading-relaxed">
                            Keep shoulders relaxed and aim a steady, focused airstream across the far edge of the embouchure hole. Use warm, gentle air for Low (C4–B4) and slightly faster air for Middle/High octaves.
                          </p>
                        </div>
                        <div className="space-y-1.5">
                          <h3 className="font-serif text-base font-semibold text-[var(--cn-ink)]">
                            02. Reading concert pitch
                          </h3>
                          <p className="text-sm text-[var(--cn-ink-muted)] leading-relaxed">
                            Concert flute reads standard treble clef at sounding pitch (no <span className="italic">8</span> below). Toggle <strong className="text-[var(--cn-ink)]">Register</strong> hints above the staff to spot octave shifts quickly.
                          </p>
                        </div>
                        <div className="space-y-1.5">
                          <h3 className="font-serif text-base font-semibold text-[var(--cn-ink)]">
                            03. Microphone placement
                          </h3>
                          <p className="text-sm text-[var(--cn-ink-muted)] leading-relaxed">
                            Place your mic 30–60 cm to the side of the headjoint so breath blasts don&apos;t clip the level meter. The pitch tracker supports flute and recorder notes up to 2600 Hz.
                          </p>
                        </div>
                      </>
                    )
                  ) : (
                    <>
                      <div className="space-y-1.5">
                        <h3 className="font-serif text-base font-semibold text-[var(--cn-ink)]">
                          01. Clean nylon tone
                        </h3>
                        <p className="text-sm text-[var(--cn-ink-muted)] leading-relaxed">
                          {song.practiceTip}
                        </p>
                      </div>
                      <div className="space-y-1.5">
                        <h3 className="font-serif text-base font-semibold text-[var(--cn-ink)]">
                          02. Reading guitar sheet music
                        </h3>
                        <p className="text-sm text-[var(--cn-ink-muted)] leading-relaxed">
                          Classical guitar music is written in treble clef one octave higher than it sounds (shown by the small <span className="italic">8</span> below the clef). Switch to Any octave if you hum or test with a piano.
                        </p>
                      </div>
                      <div className="space-y-1.5">
                        <h3 className="font-serif text-base font-semibold text-[var(--cn-ink)]">
                          03. Quiet-room microphone tips
                        </h3>
                        <p className="text-sm text-[var(--cn-ink-muted)] leading-relaxed">
                          Seat your device near the soundhole and raise the noise gate slightly if fan noise flickers the needle. Use Space to hear the note or arrow keys to step freely.
                        </p>
                      </div>
                    </>
                  )}
                </section>
              );
            }

            if (panel.id === 'logs') {
              return (
                <section
                  key={panel.id}
                  id="diagnostic-log"
                  className={`${colSpanClass} scroll-mt-20`}
                >
                  <div className="max-h-[560px] flex">
                    <DiagnosticLogPanel
                      compact
                      initialTab={logErrorCount > 0 ? 'errors' : 'all'}
                      onPopOut={() => setIsLogModalOpen(true)}
                    />
                  </div>
                </section>
              );
            }

            return null;
          })}
        </div>

        {/* Collapsible Tabbed Practice Tools Drawer (Coach | Settings | Tips | Logs) */}
        {(() => {
          const coachVisibleInline = workspaceLayout.panels.some((p) => p.id === 'coach' && p.visible);
          const tipsVisibleInline = workspaceLayout.panels.some((p) => p.id === 'tips' && p.visible);
          const logsVisibleInline = workspaceLayout.panels.some((p) => p.id === 'logs' && p.visible);
          const tabs: Array<{ id: 'coach' | 'settings' | 'tips' | 'logs'; label: string }> = [
            ...(!coachVisibleInline
              ? [
                  { id: 'coach' as const, label: 'Coach' },
                  { id: 'settings' as const, label: 'Settings' },
                ]
              : []),
            ...(!tipsVisibleInline ? [{ id: 'tips' as const, label: 'Tips' }] : []),
            ...(!logsVisibleInline
              ? [{ id: 'logs' as const, label: logErrorCount > 0 ? `Logs (${logErrorCount})` : 'Logs' }]
              : []),
          ];
          if (tabs.length === 0) return null;
          const activeTab = activeToolsTab && tabs.some((t) => t.id === activeToolsTab) ? activeToolsTab : null;

          return (
            <section className="bg-[var(--cn-surface)] border border-[var(--cn-border)] rounded-2xl shadow-[0_1px_2px_rgba(0,0,0,0.06)] overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-[var(--cn-surface-soft)] border-b border-[var(--cn-border-subtle)]">
                <div className="flex flex-wrap items-center gap-1" role="tablist" aria-label="Practice tools">
                  {tabs.map((tab) => {
                    const isOpen = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={isOpen}
                        onClick={() => setActiveToolsTab((curr) => (curr === tab.id ? null : tab.id))}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          isOpen
                            ? 'bg-[var(--cn-ink)] text-[var(--cn-surface)]'
                            : tab.id === 'logs' && logErrorCount > 0
                            ? 'text-[var(--cn-danger)] bg-[var(--cn-danger-soft)] hover:opacity-90'
                            : 'text-[var(--cn-ink-muted)] hover:text-[var(--cn-ink)] hover:bg-[var(--cn-surface-well)]'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
                {activeTab && (
                  <button
                    type="button"
                    onClick={() => setActiveToolsTab(null)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[var(--cn-ink-subtle)] hover:text-[var(--cn-ink)] px-2 py-1 rounded-md hover:bg-[var(--cn-surface-well)] cursor-pointer"
                  >
                    Hide
                    <ChevronUp className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {activeTab === 'coach' && (
                <div className="p-4 sm:p-6">
                  <PitchCoachPanel
                    targetNote={targetNote}
                    micActive={micActive}
                    micError={micError}
                    micPermission={micPermission}
                    rmsLevel={rmsLevel}
                    latestPitch={latestPitch}
                    feedback={feedback}
                    centsTolerance={settings.centsTolerance}
                    effectiveRmsThreshold={effectiveDetection.rmsThreshold}
                    onStartMic={() => startMic(isPlayAlong)}
                    onHearTarget={handleHearTarget}
                    onReset={handleReset}
                    instrument={settings.instrument}
                    pianoHint={{
                      rhMidi: songRhMidi ?? 60,
                      rhFinger: getPianoRightHandFinger(songRhMidi),
                      chordSymbol: activeChord.symbol,
                      lhNotes: activeLhOption.noteLabels.join('·'),
                      handPractice: settings.pianoHandPractice,
                    }}
                    fluteHint={activeFluteHint}
                  />
                </div>
              )}

              {activeTab === 'settings' && (
                <div className="p-4 sm:p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <span className="text-xs font-medium text-[var(--cn-ink-muted)]">Color theme</span>
                      <div className="grid grid-cols-3 gap-1 p-1 bg-[var(--cn-surface-well)] rounded-lg">
                        {(
                          [
                            { id: 'light', label: 'Light' },
                            { id: 'dark', label: 'Black' },
                            { id: 'dark-blue', label: 'Dark Blue' },
                          ] as const
                        ).map((t) => {
                          const active = settings.theme === t.id;
                          return (
                            <button
                              key={t.id}
                              type="button"
                              onClick={() => setSettings((s) => ({ ...s, theme: t.id }))}
                              aria-pressed={active}
                              className={`py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                                active
                                  ? 'bg-[var(--cn-surface)] text-[var(--cn-ink)] shadow-sm'
                                  : 'text-[var(--cn-ink-muted)] hover:text-[var(--cn-ink)]'
                              }`}
                            >
                              {t.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <span className="text-xs font-medium text-[var(--cn-ink-muted)]">Cursor progression</span>
                      <div className="grid grid-cols-2 gap-1 p-1 bg-[var(--cn-surface-well)] rounded-lg">
                        <button
                          type="button"
                          onClick={() => handleSetPlayMode('wait')}
                          className={`py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                            settings.playMode === 'wait'
                              ? 'bg-[var(--cn-surface)] text-[var(--cn-ink)] shadow-sm'
                              : 'text-[var(--cn-ink-muted)] hover:text-[var(--cn-ink)]'
                          }`}
                        >
                          Wait for note
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSetPlayMode('free')}
                          className={`py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                            settings.playMode === 'free'
                              ? 'bg-[var(--cn-surface)] text-[var(--cn-ink)] shadow-sm'
                              : 'text-[var(--cn-ink-muted)] hover:text-[var(--cn-ink)]'
                          }`}
                        >
                          Steady tempo
                        </button>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <span className="text-xs font-medium text-[var(--cn-ink-muted)]">Pitch matching</span>
                      <div className="grid grid-cols-2 gap-1 p-1 bg-[var(--cn-surface-well)] rounded-lg">
                        <button
                          type="button"
                          onClick={() => setSettings((s) => ({ ...s, matchMode: 'guitar-8vb' }))}
                          className={`py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                            settings.matchMode === 'guitar-8vb'
                              ? 'bg-[var(--cn-surface)] text-[var(--cn-ink)] shadow-sm'
                              : 'text-[var(--cn-ink-muted)] hover:text-[var(--cn-ink)]'
                          }`}
                        >
                          {settings.instrument === 'piano' || settings.instrument === 'flute'
                            ? 'Exact octave'
                            : 'Guitar (8vb exact)'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setSettings((s) => ({ ...s, matchMode: 'any-octave' }))}
                          className={`py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                            settings.matchMode === 'any-octave'
                              ? 'bg-[var(--cn-surface)] text-[var(--cn-ink)] shadow-sm'
                              : 'text-[var(--cn-ink-muted)] hover:text-[var(--cn-ink)]'
                          }`}
                        >
                          Any octave
                        </button>
                      </div>
                    </div>

                    <label className="flex items-center justify-between pt-1 cursor-pointer select-none">
                      <span className="text-xs font-medium text-[var(--cn-ink-muted)]">
                        Auto-scroll active staff line
                      </span>
                      <input
                        type="checkbox"
                        checked={settings.autoScroll}
                        onChange={() => toggleSetting('autoScroll')}
                        className="accent-[var(--cn-accent)] w-4 h-4 cursor-pointer"
                      />
                    </label>
                  </div>

                  <div className="space-y-4">
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-xs">
                        <label htmlFor="drawer-volume-slider" className="font-medium text-[var(--cn-ink-muted)]">
                          Playback volume
                        </label>
                        <span className="font-mono tabular-nums text-[var(--cn-ink)]">
                          {Math.round(settings.playbackVolume * 100)}%
                          {settings.playbackVolume > 1.05 ? ' (Boost)' : ''}
                        </span>
                      </div>
                      <input
                        id="drawer-volume-slider"
                        type="range"
                        min={0}
                        max={3}
                        step={0.05}
                        value={settings.playbackVolume}
                        onChange={(e) =>
                          setSettings((s) => ({ ...s, playbackVolume: Number(e.target.value) }))
                        }
                        className="studio-slider w-full"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-xs">
                        <label htmlFor="drawer-bpm-slider" className="font-medium text-[var(--cn-ink-muted)]">
                          Practice / play speed
                        </label>
                        <span className="font-mono tabular-nums text-[var(--cn-ink)]">
                          {settings.bpm} BPM
                        </span>
                      </div>
                      <input
                        id="drawer-bpm-slider"
                        type="range"
                        min={36}
                        max={220}
                        step={2}
                        value={settings.bpm}
                        onChange={(e) => handleSetBpm(Number(e.target.value))}
                        className="studio-slider w-full"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-xs">
                        <label htmlFor="drawer-tol-slider" className="font-medium text-[var(--cn-ink-muted)]">
                          Tuning tolerance
                        </label>
                        <span className="font-mono tabular-nums text-[var(--cn-ink)]">
                          ±{settings.centsTolerance} cents
                        </span>
                      </div>
                      <input
                        id="drawer-tol-slider"
                        type="range"
                        min={15}
                        max={50}
                        step={1}
                        value={settings.centsTolerance}
                        onChange={(e) =>
                          setSettings((s) => ({ ...s, centsTolerance: Number(e.target.value) }))
                        }
                        className="studio-slider w-full"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-xs">
                        <label htmlFor="drawer-sens-slider" className="font-medium text-[var(--cn-ink-muted)]">
                          Detection sensitivity scale
                        </label>
                        <span className="font-mono tabular-nums text-[var(--cn-ink)]">
                          {settings.sensitivityScale.toFixed(1)}×
                        </span>
                      </div>
                      <input
                        id="drawer-sens-slider"
                        type="range"
                        min={0.4}
                        max={3.0}
                        step={0.1}
                        value={settings.sensitivityScale}
                        onChange={(e) =>
                          setSettings((s) => ({ ...s, sensitivityScale: Number(e.target.value) }))
                        }
                        className="studio-slider w-full"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-xs">
                        <label htmlFor="drawer-hold-slider" className="font-medium text-[var(--cn-ink-muted)]">
                          Note hold time
                        </label>
                        <span className="font-mono tabular-nums text-[var(--cn-ink)]">
                          {settings.holdDurationMs} ms
                        </span>
                      </div>
                      <input
                        id="drawer-hold-slider"
                        type="range"
                        min={50}
                        max={260}
                        step={5}
                        value={settings.holdDurationMs}
                        onChange={(e) =>
                          setSettings((s) => ({ ...s, holdDurationMs: Number(e.target.value) }))
                        }
                        className="studio-slider w-full"
                      />
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'tips' && (
                <div className="p-4 sm:p-6 grid grid-cols-1 md:grid-cols-3 gap-6">
                  {settings.instrument === 'piano' ? (
                    <>
                      <div className="space-y-1.5">
                        <h3 className="font-serif text-base font-semibold text-[var(--cn-ink)]">
                          01. Pairing both hands
                        </h3>
                        <p className="text-sm text-[var(--cn-ink-muted)] leading-relaxed">
                          Start with <strong className="text-[var(--cn-ink)]">Single Bass</strong> or <strong className="text-[var(--cn-ink)]">Open Fifth</strong> on beat 1 while your right hand plays the melody. Once steady, upgrade to Broken Chord or Alberti Bass.
                        </p>
                      </div>
                      <div className="space-y-1.5">
                        <h3 className="font-serif text-base font-semibold text-[var(--cn-ink)]">
                          02. Reading the Grand Staff
                        </h3>
                        <p className="text-sm text-[var(--cn-ink-muted)] leading-relaxed">
                          The top treble clef guides your right hand (emerald) at true concert pitch, while the lower bass clef updates live to show your chosen left-hand voicing (cobalt).
                        </p>
                      </div>
                      <div className="space-y-1.5">
                        <h3 className="font-serif text-base font-semibold text-[var(--cn-ink)]">
                          03. Explore chords live
                        </h3>
                        <p className="text-sm text-[var(--cn-ink-muted)] leading-relaxed">
                          Click any right-hand key on the piano (or press A–K on your computer keyboard) to instantly see and hear matching left-hand chords and accompaniment styles.
                        </p>
                      </div>
                    </>
                  ) : settings.instrument === 'flute' ? (
                    <>
                      <div className="space-y-1.5">
                        <h3 className="font-serif text-base font-semibold text-[var(--cn-ink)]">
                          01. Breath &amp; tone
                        </h3>
                        <p className="text-sm text-[var(--cn-ink-muted)] leading-relaxed">
                          Use gentle, steady air for low notes and slightly faster air (or pinched thumb hole on recorder) for upper octaves.
                        </p>
                      </div>
                      <div className="space-y-1.5">
                        <h3 className="font-serif text-base font-semibold text-[var(--cn-ink)]">
                          02. Reading pitch
                        </h3>
                        <p className="text-sm text-[var(--cn-ink-muted)] leading-relaxed">
                          {settings.fluteModel === 'yamaha-yrs24b'
                            ? 'Yamaha YRS-24B soprano recorder sounds one octave above written treble clef (A4 = 442 Hz, Baroque fingering).'
                            : 'Concert flute reads standard treble clef at sounding pitch. Toggle Register inside Display to spot octave shifts.'}
                        </p>
                      </div>
                      <div className="space-y-1.5">
                        <h3 className="font-serif text-base font-semibold text-[var(--cn-ink)]">
                          03. Mic placement
                        </h3>
                        <p className="text-sm text-[var(--cn-ink-muted)] leading-relaxed">
                          Keep the mic 40–60 cm to the side so breath blasts never clip the signal. Tracking supports notes up to 2600 Hz.
                        </p>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="space-y-1.5">
                        <h3 className="font-serif text-base font-semibold text-[var(--cn-ink)]">
                          01. Clean nylon tone
                        </h3>
                        <p className="text-sm text-[var(--cn-ink-muted)] leading-relaxed">{song.practiceTip}</p>
                      </div>
                      <div className="space-y-1.5">
                        <h3 className="font-serif text-base font-semibold text-[var(--cn-ink)]">
                          02. Reading guitar sheet music
                        </h3>
                        <p className="text-sm text-[var(--cn-ink-muted)] leading-relaxed">
                          Classical guitar music is written in treble clef one octave higher than it sounds. Switch to Any octave if you hum or test with a piano.
                        </p>
                      </div>
                      <div className="space-y-1.5">
                        <h3 className="font-serif text-base font-semibold text-[var(--cn-ink)]">
                          03. Quiet-room mic tips
                        </h3>
                        <p className="text-sm text-[var(--cn-ink-muted)] leading-relaxed">
                          Seat your device near the soundhole and raise the noise gate slightly if fan noise flickers the needle. Use Space to hear the note or arrow keys to step freely.
                        </p>
                      </div>
                    </>
                  )}
                </div>
              )}

              {activeTab === 'logs' && (
                <div className="p-3 max-h-[520px] flex" id="diagnostic-log">
                  <DiagnosticLogPanel
                    compact
                    initialTab={logErrorCount > 0 ? 'errors' : 'all'}
                    onPopOut={() => setIsLogModalOpen(true)}
                  />
                </div>
              )}
            </section>
          );
        })()}

        {/* Floating Draggable Instrument Popup */}
        {isFretboardPopup && (() => {
          const isGuitarPopup = settings.instrument === 'guitar';
          const clampedScale = Math.max(
            isGuitarPopup ? 0.4 : 0.6,
            Math.min(1.4, settings.fretboardScale)
          );
          const desiredPopupWidth = isGuitarPopup
            ? Math.round(860 * clampedScale) + 32
            : settings.instrument === 'piano'
            ? Math.min(Math.round(1044 * Math.min(1.3, clampedScale)) + 48, viewportWidth - 24)
            : Math.round(860 * Math.min(1.25, clampedScale)) + 64;
          const dynamicPopupWidth = Math.max(
            280,
            Math.min(viewportWidth - 24, desiredPopupWidth)
          );
          const safeLeft = Math.max(
            12,
            Math.min(popupPos.x, Math.max(12, viewportWidth - dynamicPopupWidth - 12))
          );

          return (
            <div
              style={{
                left: `${safeLeft}px`,
                top: `${popupPos.y}px`,
                width: `${dynamicPopupWidth}px`,
                maxWidth: 'calc(100vw - 24px)',
              }}
              className="fixed z-50 bg-[var(--cn-surface)] border border-[var(--cn-border-strong)] rounded-2xl shadow-2xl overflow-hidden"
              role="dialog"
              aria-label={
                settings.instrument === 'piano'
                  ? 'Floating piano keyboard'
                  : settings.instrument === 'flute'
                  ? 'Floating flute fingering chart'
                  : 'Floating classical guitar fingerboard'
              }
            >
              <div
                onPointerDown={handlePopupPointerDown}
                onPointerMove={handlePopupPointerMove}
                onPointerUp={handlePopupPointerUp}
                onPointerCancel={handlePopupPointerUp}
                className="flex items-center justify-between gap-4 px-4 py-2.5 bg-[var(--cn-surface-soft)] border-b border-[var(--cn-border)] cursor-grab active:cursor-grabbing select-none touch-none"
              >
                <div className="flex items-center gap-2 text-xs font-semibold text-[var(--cn-ink)]">
                  <GripHorizontal className="w-4 h-4 text-[var(--cn-ink-subtle)]" />
                  <span>
                    {settings.instrument === 'piano'
                      ? 'Piano Keyboard'
                      : settings.instrument === 'flute'
                      ? 'Flute Fingering Chart'
                      : 'Guitar Fingerboard'}
                  </span>
                  <span className="font-normal text-[var(--cn-ink-subtle)] hidden sm:inline">
                    · Drag to move{isGuitarPopup ? ' · Resize corner to scale' : ''}
                  </span>
                </div>
                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsFretboardPopup(false);
                  }}
                  aria-label="Close instrument popup"
                  className="p-1 rounded-md text-[var(--cn-ink-muted)] hover:text-[var(--cn-ink)] hover:bg-[var(--cn-surface-well)] transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-4 max-h-[75vh] overflow-y-auto overflow-x-hidden">
                {settings.instrument === 'piano' ? (
                  <PianoKeyboard
                    rightHandMidi={activePianoRhMidi}
                    rightHandFinger={activeRhFinger}
                    leftHandMidis={activeLhOption.midis}
                    leftHandFingers={activeLhOption.fingers}
                    pressedMidi={lastPressedPianoMidi}
                    matchedMidis={pianoMatchedMidis}
                    detectedMidi={latestPitch?.midi ?? null}
                    isWrongNote={feedback.kind === 'wrong-note'}
                    handPractice={settings.pianoHandPractice}
                    onPressKey={handlePressPianoKey}
                    scale={settings.fretboardScale}
                    onScaleChange={(fretboardScale) =>
                      setSettings((s) => ({ ...s, fretboardScale }))
                    }
                    isPopup
                    onTogglePopup={toggleFretboardPopup}
                  />
                ) : settings.instrument === 'flute' ? (
                  <FluteFingeringView
                    targetMidi={activeFluteMidi}
                    detectedMidi={latestPitch?.midi ?? null}
                    isWrongNote={feedback.kind === 'wrong-note'}
                    colorNotes={settings.colorNotes}
                    isDarkTheme={isDarkTheme}
                    fluteModel={settings.fluteModel}
                    onFluteModelChange={handleFluteModelChange}
                    onPlayNote={handlePlayFluteNote}
                    scale={settings.fretboardScale}
                    onScaleChange={(fretboardScale) =>
                      setSettings((s) => ({ ...s, fretboardScale }))
                    }
                    isPopup
                    onTogglePopup={toggleFretboardPopup}
                  />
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
                    isPopup
                    onTogglePopup={toggleFretboardPopup}
                    events={song.events}
                    currentIndex={currentIndex}
                    onSelectNote={handleSelectNote}
                  />
                )}
              </div>
              {isGuitarPopup && (
                <button
                  type="button"
                  onPointerDown={(e) => handlePopupResizePointerDown(e, dynamicPopupWidth)}
                  onPointerMove={handlePopupResizePointerMove}
                  onPointerUp={handlePopupResizePointerUp}
                  onPointerCancel={handlePopupResizePointerUp}
                  aria-label="Drag to resize fingerboard popup"
                  title="Drag horizontally to scale fingerboard"
                  className="absolute bottom-1 right-1 w-5 h-5 flex items-end justify-end p-1 text-[var(--cn-ink-subtle)] hover:text-[var(--cn-ink)] cursor-nwse-resize touch-none"
                >
                  <svg viewBox="0 0 12 12" className="w-3 h-3" aria-hidden="true">
                    <path
                      d="M11 3L3 11M11 7L7 11"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                    />
                  </svg>
                </button>
              )}
            </div>
          );
        })()}

          </>
        )}
      </main>

      <footer className="border-t border-[var(--cn-border)] mt-10">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-6 flex flex-wrap items-center justify-between gap-4 text-xs text-[var(--cn-ink-subtle)]">
          <span>Corda Note · Classical guitar, two-hand piano &amp; concert flute trainer</span>
          <div className="flex flex-wrap items-center gap-4">
            <span>
              {appMode === 'game'
                ? 'Guitar Games · Pick a drill to practice pitch, memory, and chord switches'
                : appMode === 'tuner'
                ? 'Instrument Tuner · Calibrated guitar & 88-key piano tuning with reference tones'
                : appMode === 'songs'
                ? 'Songs Library · Browse in Grid or List view with instant filtering'
                : appMode === 'record'
                ? settings.instrument === 'piano'
                  ? 'Shortcuts: A–K / Z–M play piano notes while recording'
                  : settings.instrument === 'flute'
                  ? 'Click Record to capture live flute notes & MIDI (GM 73)'
                  : 'Click Record to capture live notes & MIDI automatically'
                : 'Shortcuts: Space hear note · ←/→ step cursor · R restart'}
            </span>
            <button
              type="button"
              onClick={() => setIsLogModalOpen(true)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                logErrorCount > 0
                  ? 'border-[var(--cn-danger)]/40 bg-[var(--cn-danger-soft)] text-[var(--cn-danger)] font-medium hover:opacity-90'
                  : 'border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink-2)] hover:bg-[var(--cn-surface-muted)]'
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

      <ImportExportSongModal
        isOpen={isImportExportOpen}
        initialTab={importExportTab}
        activeSong={rawSong}
        existingSongs={songs}
        customSongs={customSongs}
        instrument={settings.instrument}
        onClose={() => setIsImportExportOpen(false)}
        onImportSongs={handleImportSongs}
        onRenameCustomSong={handleRenameCustomSong}
      />

      <DiagnosticLogModal
        isOpen={isLogModalOpen}
        initialTab={logErrorCount > 0 ? 'errors' : 'all'}
        onClose={() => setIsLogModalOpen(false)}
      />

      <FireworksOverlay
        visible={showFireworks && appMode === 'practice'}
        songTitle={song.title}
        completedMode={completedMode}
        onDismiss={handleDismissFireworks}
        onPractice={() => {
          handleDismissFireworks();
          void startPracticeSession(true);
        }}
        onReplay={() => {
          handleDismissFireworks();
          progressHighWaterRef.current = 0;
          runPlaybackSequence(false, {
            startIndexOverride: Math.max(0, getFirstPlayableIndex(song)),
          });
        }}
        onBrowseSongs={() => {
          handleDismissFireworks();
          handleSwitchMode('songs');
        }}
      />
    </div>
  );
}
