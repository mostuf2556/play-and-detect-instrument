import { MusicEvent, NOTE_NAMES, NoteDuration, Song } from '../types/music';
import {
  DiagnosticLogEntry,
  NetworkExchange,
  NetworkRecord,
  getDiagnosticLogs,
  getNetworkExchanges,
  getNetworkRecords,
  logClient,
  logServer,
  recordNetworkRequest,
  recordNetworkResponse,
  redactHeaders,
  redactKnownSecrets,
  redactUrl,
  truncateBody,
} from './diagnosticLog';

export type AiProviderId =
  | 'openrouter'
  | 'gemini'
  | 'openai'
  | 'anthropic'
  | 'deepseek'
  | 'groq'
  | 'mistral'
  | 'custom';

export interface ProviderConfig {
  id: AiProviderId;
  label: string;
  keyPlaceholder: string;
  keyHelpUrl?: string;
  defaultModel: string;
  defaultBaseUrl?: string;
  supportsDynamicModels?: boolean;
  supportsParallelRace?: boolean;
  presetModels: Array<{ id: string; name: string; isFree?: boolean }>;
}

export const AI_PROVIDERS: ProviderConfig[] = [
  {
    id: 'openrouter',
    label: 'OpenRouter',
    keyPlaceholder: 'sk-or-v1-...',
    keyHelpUrl: 'https://openrouter.ai/keys',
    defaultModel: 'openrouter/auto:free',
    supportsDynamicModels: true,
    supportsParallelRace: true,
    presetModels: [
      { id: 'openrouter/auto:free', name: 'Auto Free Router (Default)', isFree: true },
      { id: 'openrouter/free', name: 'OpenRouter Free Router', isFree: true },
      { id: 'openrouter/auto', name: 'OpenRouter Auto (All Models)', isFree: false },
      { id: 'google/gemma-3-27b-it:free', name: 'Gemma 3 27B IT (Free)', isFree: true },
      { id: 'meta-llama/llama-3.3-70b-instruct:free', name: 'Llama 3.3 70B (Free)', isFree: true },
      { id: 'qwen/qwen-2.5-72b-instruct:free', name: 'Qwen 2.5 72B (Free)', isFree: true },
    ],
  },
  {
    id: 'gemini',
    label: 'Google Gemini',
    keyPlaceholder: 'AIza...',
    keyHelpUrl: 'https://aistudio.google.com/apikey',
    defaultModel: 'gemini-2.5-flash',
    presetModels: [
      { id: 'gemini-2.5-flash', name: 'Gemini 2.5 Flash' },
      { id: 'gemini-2.5-pro', name: 'Gemini 2.5 Pro' },
      { id: 'gemini-2.0-flash', name: 'Gemini 2.0 Flash' },
      { id: 'gemini-2.0-flash-lite', name: 'Gemini 2.0 Flash Lite' },
    ],
  },
  {
    id: 'openai',
    label: 'OpenAI',
    keyPlaceholder: 'sk-...',
    keyHelpUrl: 'https://platform.openai.com/api-keys',
    defaultModel: 'gpt-4o-mini',
    presetModels: [
      { id: 'gpt-4o-mini', name: 'GPT-4o mini' },
      { id: 'gpt-4o', name: 'GPT-4o' },
      { id: 'gpt-4.1-mini', name: 'GPT-4.1 mini' },
      { id: 'gpt-4.1', name: 'GPT-4.1' },
      { id: 'o4-mini', name: 'o4-mini' },
    ],
  },
  {
    id: 'anthropic',
    label: 'Anthropic Claude',
    keyPlaceholder: 'sk-ant-...',
    keyHelpUrl: 'https://console.anthropic.com/settings/keys',
    defaultModel: 'claude-sonnet-4-20250514',
    presetModels: [
      { id: 'claude-sonnet-4-20250514', name: 'Claude Sonnet 4' },
      { id: 'claude-3-5-sonnet-20241022', name: 'Claude 3.5 Sonnet' },
      { id: 'claude-3-5-haiku-20241022', name: 'Claude 3.5 Haiku' },
    ],
  },
  {
    id: 'deepseek',
    label: 'DeepSeek',
    keyPlaceholder: 'sk-...',
    keyHelpUrl: 'https://platform.deepseek.com/api_keys',
    defaultModel: 'deepseek-chat',
    presetModels: [
      { id: 'deepseek-chat', name: 'DeepSeek Chat (V3)' },
      { id: 'deepseek-reasoner', name: 'DeepSeek Reasoner (R1)' },
    ],
  },
  {
    id: 'groq',
    label: 'Groq',
    keyPlaceholder: 'gsk_...',
    keyHelpUrl: 'https://console.groq.com/keys',
    defaultModel: 'llama-3.3-70b-versatile',
    presetModels: [
      { id: 'llama-3.3-70b-versatile', name: 'Llama 3.3 70B Versatile' },
      { id: 'llama-3.1-8b-instant', name: 'Llama 3.1 8B Instant' },
      { id: 'gemma2-9b-it', name: 'Gemma 2 9B IT' },
    ],
  },
  {
    id: 'mistral',
    label: 'Mistral',
    keyPlaceholder: 'API key...',
    keyHelpUrl: 'https://console.mistral.ai/api-keys',
    defaultModel: 'mistral-small-latest',
    presetModels: [
      { id: 'mistral-small-latest', name: 'Mistral Small Latest' },
      { id: 'mistral-medium-latest', name: 'Mistral Medium Latest' },
      { id: 'mistral-large-latest', name: 'Mistral Large Latest' },
    ],
  },
  {
    id: 'custom',
    label: 'Custom OpenAI-Compatible',
    keyPlaceholder: 'API key (optional for local)',
    defaultModel: 'local-model',
    defaultBaseUrl: 'https://api.x.ai/v1',
    presetModels: [],
  },
];

export interface ProviderModelOption {
  id: string;
  name: string;
  isFree?: boolean;
}

export type ModelAttemptStatus =
  | 'queued'
  | 'running'
  | 'succeeded'
  | 'cancelled'
  | 'failed';

export interface ModelAttemptRecord {
  provider: AiProviderId;
  model: string;
  status: ModelAttemptStatus;
  wave: number;
  totalWaves: number;
  totalModels: number;
  durationMs?: number;
  httpStatus?: number;
  detail?: string;
  rawPreview?: string;
  stack?: string;
  networkExchangeId?: string;
  networkExchange?: NetworkExchange;
}

export interface SongGenerationReport {
  id: string;
  runId?: string;
  timestamp: string;
  query: string;
  provider: AiProviderId;
  providerLabel: string;
  winningModel?: string;
  success: boolean;
  totalDurationMs: number;
  totalCandidates: number;
  succeededCount: number;
  failedCount: number;
  cancelledCount: number;
  summary?: {
    title: string;
    composer: string;
    keySignature: string;
    bpm: number;
    measures: number;
    playableNotes: number;
    rests: number;
    lowestNote: string;
    highestNote: string;
    fretsUsed: string;
    normalizationNotes: string[];
  };
  attempts: ModelAttemptRecord[];
  errorMessage?: string;
  errorStack?: string;
  clientLogs?: DiagnosticLogEntry[];
  serverLogs?: DiagnosticLogEntry[];
  networkRecords?: NetworkRecord[];
  networkExchanges?: NetworkExchange[];
}

export interface AiProviderPrefs {
  activeProvider: AiProviderId;
  rememberKeys: boolean;
  keys: Partial<Record<AiProviderId, string>>;
  models: Partial<Record<AiProviderId, string>>;
  customBaseUrl: string;
  freeOnlyOnOpenRouter: boolean;
}

export const DEFAULT_AI_PREFS: AiProviderPrefs = {
  activeProvider: 'openrouter',
  rememberKeys: true,
  keys: {},
  models: {
    openrouter: 'openrouter/auto:free',
    gemini: 'gemini-2.5-flash',
    openai: 'gpt-4o-mini',
    anthropic: 'claude-sonnet-4-20250514',
    deepseek: 'deepseek-chat',
    groq: 'llama-3.3-70b-versatile',
    mistral: 'mistral-small-latest',
    custom: 'grok-2-latest',
  },
  customBaseUrl: 'https://api.x.ai/v1',
  freeOnlyOnOpenRouter: false,
};

// Detailed error carrying stack + HTTP metadata + raw payload preview + network exchange
export class AiRequestError extends Error {
  httpStatus?: number;
  rawPreview?: string;
  provider?: AiProviderId;
  model?: string;
  report?: SongGenerationReport;
  networkExchangeId?: string;
  networkExchange?: NetworkExchange;

  constructor(
    message: string,
    options?: {
      httpStatus?: number;
      rawPreview?: string;
      provider?: AiProviderId;
      model?: string;
      cause?: unknown;
      report?: SongGenerationReport;
      networkExchangeId?: string;
      networkExchange?: NetworkExchange;
    }
  ) {
    super(message);
    this.name = 'AiRequestError';
    this.httpStatus = options?.httpStatus;
    this.rawPreview = options?.rawPreview;
    this.provider = options?.provider;
    this.model = options?.model;
    this.report = options?.report;
    this.networkExchangeId = options?.networkExchangeId;
    this.networkExchange = options?.networkExchange;
    if (options?.cause instanceof Error && options.cause.stack) {
      this.stack = `${this.stack ?? this.message}\n\nCaused by:\n${options.cause.stack}`;
    }
  }
}

// Classical guitar standard open string sounding MIDI pitches (string 6 low E = 40, string 1 high e = 64)
const GUITAR_OPEN_WRITTEN_MIDI: Array<{ string: 1 | 2 | 3 | 4 | 5 | 6; openWrittenMidi: number }> = [
  { string: 1, openWrittenMidi: 76 }, // E5 written = E4 sounding
  { string: 2, openWrittenMidi: 71 }, // B4 written = B3 sounding
  { string: 3, openWrittenMidi: 67 }, // G4 written = G3 sounding
  { string: 4, openWrittenMidi: 62 }, // D4 written = D3 sounding
  { string: 5, openWrittenMidi: 57 }, // A3 written = A2 sounding
  { string: 6, openWrittenMidi: 52 }, // E3 written = E2 sounding
];

const LETTER_SEMITONE: Record<string, number> = {
  C: 0,
  D: 2,
  E: 4,
  F: 5,
  G: 7,
  A: 9,
  B: 11,
};

const SOLFEGE_BY_SEMITONE = [
  'Do',
  'Di',
  'Re',
  'Ri',
  'Mi',
  'Fa',
  'Fi',
  'Sol',
  'Si',
  'La',
  'Te',
  'Ti',
];

const DURATION_BEATS: Record<NoteDuration, number> = {
  whole: 4,
  'dotted-half': 3,
  half: 2,
  'dotted-quarter': 1.5,
  quarter: 1,
  eighth: 0.5,
};

function sanitizeText(val: unknown, fallback: string, maxLen: number): string {
  if (typeof val !== 'string') return fallback;
  const cleaned = val.replace(/\s+/g, ' ').trim();
  return cleaned ? cleaned.slice(0, maxLen) : fallback;
}

function stripJsonFences(text: string): string {
  const trimmed = text.trim();
  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch && fenceMatch[1]) {
    return fenceMatch[1].trim();
  }
  const firstBrace = trimmed.indexOf('{');
  const lastBrace = trimmed.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }
  return trimmed;
}

function parseNoteToWrittenMidi(rawNote: string): {
  writtenMidi: number;
  accidental?: 'sharp' | 'flat';
} | null {
  const cleaned = rawNote.trim().replace('♯', '#').replace('♭', 'b');
  const match = cleaned.match(/^([A-Ga-g])([#b]?)(-?\d)?$/);
  if (!match) return null;
  const letter = match[1].toUpperCase();
  const acc = match[2];
  const octave = match[3] !== undefined ? parseInt(match[3], 10) : 4;
  let semi = LETTER_SEMITONE[letter] ?? 0;
  let accidental: 'sharp' | 'flat' | undefined;
  if (acc === '#') {
    semi += 1;
    accidental = 'sharp';
  } else if (acc === 'b') {
    semi -= 1;
    accidental = 'flat';
  }
  const midi = (octave + 1) * 12 + semi;
  return { writtenMidi: midi, accidental };
}

function writtenMidiToName(midi: number, preferFlat = false): string {
  const octave = Math.floor(midi / 12) - 1;
  const pc = ((midi % 12) + 12) % 12;
  const flatNames = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
  const name = preferFlat ? flatNames[pc] : NOTE_NAMES[pc];
  return `${name}${octave}`;
}

function findBestGuitarPosition(writtenMidi: number): {
  string: 1 | 2 | 3 | 4 | 5 | 6;
  fret: number;
  finger: 0 | 1 | 2 | 3 | 4;
} {
  // Prefer first position (frets 0-5), fall back up to fret 12
  const candidates: Array<{ string: 1 | 2 | 3 | 4 | 5 | 6; fret: number }> = [];
  for (const s of GUITAR_OPEN_WRITTEN_MIDI) {
    const fret = writtenMidi - s.openWrittenMidi;
    if (fret >= 0 && fret <= 12) {
      candidates.push({ string: s.string, fret });
    }
  }
  if (candidates.length === 0) {
    return { string: 3, fret: 0, finger: 0 };
  }
  candidates.sort((a, b) => {
    const aFirstPos = a.fret <= 4 ? 0 : 1;
    const bFirstPos = b.fret <= 4 ? 0 : 1;
    if (aFirstPos !== bFirstPos) return aFirstPos - bFirstPos;
    if (a.fret === 0 && b.fret !== 0) return -1;
    if (b.fret === 0 && a.fret !== 0) return 1;
    return a.fret - b.fret;
  });
  const best = candidates[0];
  const finger: 0 | 1 | 2 | 3 | 4 =
    best.fret === 0 ? 0 : best.fret <= 4 ? (best.fret as 1 | 2 | 3 | 4) : 1;
  return { string: best.string, fret: best.fret, finger };
}

function normalizeDuration(rawDuration: unknown): {
  duration: NoteDuration;
  beats: number;
} {
  if (typeof rawDuration === 'string' && rawDuration in DURATION_BEATS) {
    const key = rawDuration as NoteDuration;
    return { duration: key, beats: DURATION_BEATS[key] };
  }
  return { duration: 'quarter', beats: 1 };
}

function durationFromRemainingBeats(rem: number): {
  duration: NoteDuration;
  beats: number;
} {
  if (rem >= 4) return { duration: 'whole', beats: 4 };
  if (rem >= 3) return { duration: 'dotted-half', beats: 3 };
  if (rem >= 2) return { duration: 'half', beats: 2 };
  if (rem >= 1.5) return { duration: 'dotted-quarter', beats: 1.5 };
  if (rem >= 1) return { duration: 'quarter', beats: 1 };
  return { duration: 'eighth', beats: 0.5 };
}

function normalizeGeneratedSong(
  raw: Record<string, unknown>,
  requestedTitle: string,
  targetBars: number
): { song: Song; summary: NonNullable<SongGenerationReport['summary']> } {
  const title = sanitizeText(raw.title, requestedTitle, 100);
  const composer = sanitizeText(raw.composer, 'Classical Guitar Arrangement', 80);
  const keySignature = sanitizeText(raw.keySignature, 'C Major', 32);
  const difficulty = sanitizeText(raw.difficulty, 'Beginner', 32);
  const practiceTip = sanitizeText(
    raw.practiceTip,
    'Play slowly with relaxed fingers and listen for each note to ring cleanly before advancing.',
    260
  );
  const rawBpm = Number(raw.defaultBpm);
  const defaultBpm = Number.isFinite(rawBpm)
    ? Math.max(40, Math.min(180, Math.round(rawBpm)))
    : 88;

  const rawMeasures = Array.isArray(raw.measures) ? raw.measures.slice(0, 32) : [];
  if (rawMeasures.length === 0) {
    throw new Error('Model response JSON did not contain a non-empty "measures" array.');
  }

  const events: MusicEvent[] = [];
  const normalizationNotes: string[] = [];
  let foldedCount = 0;
  let paddedBarsCount = 0;
  let skippedTokens = 0;
  let eventCounter = 0;

  rawMeasures.forEach((m, mIdx) => {
    if (!Array.isArray(m)) return;
    const measureNum = mIdx + 1;
    let beatCursor = 0;
    const measureEvents: MusicEvent[] = [];

    for (const item of m) {
      if (beatCursor >= 4) break;
      if (!item || typeof item !== 'object') continue;
      const obj = item as Record<string, unknown>;
      const remaining = Math.round((4 - beatCursor) * 2) / 2;
      let { duration, beats } = normalizeDuration(obj.duration);
      if (beats > remaining) {
        const fitted = durationFromRemainingBeats(remaining);
        duration = fitted.duration;
        beats = fitted.beats;
      }

      eventCounter += 1;
      const isRest = Boolean(obj.rest || obj.isRest);
      if (isRest) {
        measureEvents.push({
          id: `gen-${eventCounter}`,
          measure: measureNum,
          beatStart: beatCursor,
          beats,
          duration: duration === 'eighth' ? 'quarter' : duration,
          isRest: true,
        });
      } else {
        const noteRaw = typeof obj.note === 'string' ? obj.note : '';
        const parsedNote = parseNoteToWrittenMidi(noteRaw);
        if (!parsedNote) {
          skippedTokens += 1;
          continue;
        }
        let { writtenMidi } = parsedNote;
        // Fold out-of-range notes into playable guitar range (E3=52 to E6=88) instead of dropping them
        while (writtenMidi < 52) {
          writtenMidi += 12;
          foldedCount += 1;
        }
        while (writtenMidi > 88) {
          writtenMidi -= 12;
          foldedCount += 1;
        }

        const preferFlat = parsedNote.accidental === 'flat';
        const writtenNote = writtenMidiToName(writtenMidi, preferFlat);
        const pos = findBestGuitarPosition(writtenMidi);
        const semitone = ((writtenMidi % 12) + 12) % 12;
        const lyric =
          typeof obj.lyric === 'string' && obj.lyric.trim()
            ? obj.lyric.trim().slice(0, 22)
            : undefined;

        measureEvents.push({
          id: `gen-${eventCounter}`,
          measure: measureNum,
          beatStart: beatCursor,
          beats,
          duration,
          writtenNote,
          writtenMidi,
          soundingMidi: writtenMidi - 12,
          solfege: SOLFEGE_BY_SEMITONE[semitone],
          lyric,
          string: pos.string,
          fret: pos.fret,
          finger: pos.finger,
          accidental: parsedNote.accidental,
        });
      }
      beatCursor = Math.round((beatCursor + beats) * 2) / 2;
    }

    if (measureEvents.length > 0 && beatCursor < 4) {
      paddedBarsCount += 1;
      const rem = Math.round((4 - beatCursor) * 2) / 2;
      const pad = durationFromRemainingBeats(rem);
      eventCounter += 1;
      measureEvents.push({
        id: `gen-${eventCounter}`,
        measure: measureNum,
        beatStart: beatCursor,
        beats: pad.beats,
        duration: pad.duration,
        isRest: true,
      });
    }

    // Group consecutive eighth notes for beamed stems
    let beamSeq = 0;
    for (let i = 0; i < measureEvents.length - 1; i++) {
      const a = measureEvents[i];
      const b = measureEvents[i + 1];
      if (
        !a.isRest &&
        !b.isRest &&
        a.duration === 'eighth' &&
        b.duration === 'eighth' &&
        !a.beamGroup &&
        !b.beamGroup
      ) {
        beamSeq += 1;
        const gid = `gm${measureNum}-${beamSeq}`;
        a.beamGroup = gid;
        b.beamGroup = gid;
      }
    }

    events.push(...measureEvents);
  });

  const playable = events.filter((e) => !e.isRest && e.writtenMidi !== undefined);
  if (playable.length === 0) {
    throw new Error('Model returned measures but zero recognizable musical notes.');
  }

  if (foldedCount > 0) {
    normalizationNotes.push(
      `Transposed ${foldedCount} out-of-range note${foldedCount === 1 ? '' : 's'} by octave into playable guitar range.`
    );
  }
  if (paddedBarsCount > 0) {
    normalizationNotes.push(
      `Padded ${paddedBarsCount} incomplete bar${paddedBarsCount === 1 ? '' : 's'} with rests to complete 4/4 timing.`
    );
  }
  if (skippedTokens > 0) {
    normalizationNotes.push(
      `Skipped ${skippedTokens} unparseable note token${skippedTokens === 1 ? '' : 's'}.`
    );
  }

  const totalMeasures = Math.max(
    1,
    Math.min(Math.max(targetBars, rawMeasures.length), Math.max(...events.map((e) => e.measure)))
  );

  const midis = playable.map((e) => e.writtenMidi!);
  const frets = playable.map((e) => e.fret ?? 0);
  const minMidi = Math.min(...midis);
  const maxMidi = Math.max(...midis);
  const minFret = Math.min(...frets);
  const maxFret = Math.max(...frets);

  const song: Song = {
    id: `custom-${Date.now()}`,
    title,
    subtitle: `${keySignature} · Classical Guitar Arrangement`,
    composer,
    difficulty,
    keySignature,
    timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
    defaultBpm,
    totalMeasures,
    measuresPerSystem: totalMeasures <= 5 ? totalMeasures : 4,
    practiceTip,
    events,
  };

  return {
    song,
    summary: {
      title,
      composer,
      keySignature,
      bpm: defaultBpm,
      measures: totalMeasures,
      playableNotes: playable.length,
      rests: events.length - playable.length,
      lowestNote: writtenMidiToName(minMidi),
      highestNote: writtenMidiToName(maxMidi),
      fretsUsed: `Frets ${minFret}–${maxFret}`,
      normalizationNotes,
    },
  };
}

let cachedOpenRouterModels: { expiresAt: number; models: ProviderModelOption[] } | null = null;

function isZeroPrice(value: unknown): boolean {
  if (value === undefined || value === null || value === '') return false;
  const num = Number(value);
  return Number.isFinite(num) && num === 0;
}

function isOpenRouterFreeModel(m: {
  id: string;
  pricing?: { prompt?: string | number; completion?: string | number; request?: string | number };
}): boolean {
  const lowerId = m.id.toLowerCase();
  if (lowerId.includes(':free') || lowerId.endsWith('/free')) return true;
  if (
    isZeroPrice(m.pricing?.prompt) &&
    isZeroPrice(m.pricing?.completion) &&
    (m.pricing?.request === undefined || m.pricing?.request === '' || isZeroPrice(m.pricing?.request))
  ) {
    return true;
  }
  return false;
}

function supportsTextOutput(m: {
  architecture?: { output_modalities?: string[]; modality?: string };
}): boolean {
  const outMods = m.architecture?.output_modalities;
  if (Array.isArray(outMods) && outMods.length > 0) {
    return outMods.some((x) => typeof x === 'string' && x.toLowerCase() === 'text');
  }
  const mod = m.architecture?.modality;
  if (typeof mod === 'string' && mod.includes('->')) {
    const outPart = mod.split('->')[1]?.toLowerCase() ?? '';
    if (outPart) return outPart.includes('text');
  }
  return true;
}

/**
 * Fetches ALL OpenRouter models without restricting to free-only models.
 * Free text-capable models are sorted first so exhaustive free searches run every working free model.
 */
export async function fetchOpenRouterAllModels(forceRefresh = false): Promise<ProviderModelOption[]> {
  const now = Date.now();
  if (
    !forceRefresh &&
    cachedOpenRouterModels &&
    cachedOpenRouterModels.expiresAt > now &&
    cachedOpenRouterModels.models.length > AI_PROVIDERS[0].presetModels.length
  ) {
    return cachedOpenRouterModels.models;
  }

  const defaults = AI_PROVIDERS[0].presetModels;
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 15000);
    const { resp, rawText, exchange } = await executeLoggedFetch({
      url: 'https://openrouter.ai/api/v1/models',
      method: 'GET',
      headers: { Accept: 'application/json' },
      provider: 'openrouter',
      label: forceRefresh ? 'Refresh OpenRouter models list' : 'Fetch OpenRouter models list',
      signal: controller.signal,
    });
    window.clearTimeout(timer);

    if (!resp.ok) {
      logClient(
        'warn',
        'model-fetch',
        `OpenRouter models list returned HTTP ${resp.status}, using preset fallback (${defaults.length} presets)`,
        { networkId: exchange.id }
      );
      return defaults;
    }

    const json = JSON.parse(rawText) as {
      data?: Array<{
        id?: string;
        name?: string;
        pricing?: {
          prompt?: string | number;
          completion?: string | number;
          request?: string | number;
        };
        architecture?: {
          output_modalities?: string[];
          modality?: string;
        };
      }>;
    };

    const items = Array.isArray(json.data) ? json.data : [];
    const seen = new Set<string>(['openrouter/auto:free', 'openrouter/free', 'openrouter/auto']);
    const freeTextModels: ProviderModelOption[] = [
      { id: 'openrouter/auto:free', name: 'Auto Free Router (Default)', isFree: true },
      { id: 'openrouter/free', name: 'OpenRouter Free Router', isFree: true },
    ];
    const freeOtherModels: ProviderModelOption[] = [];
    const paidTextModels: ProviderModelOption[] = [
      { id: 'openrouter/auto', name: 'OpenRouter Auto (All Models)', isFree: false },
    ];
    const paidOtherModels: ProviderModelOption[] = [];

    for (const m of items) {
      if (!m || typeof m.id !== 'string' || seen.has(m.id)) continue;
      seen.add(m.id);
      const isFree = isOpenRouterFreeModel({ id: m.id, pricing: m.pricing });
      const textCapable = supportsTextOutput({ architecture: m.architecture });
      const entry: ProviderModelOption = {
        id: m.id,
        name: sanitizeText(m.name, m.id, 72),
        isFree,
      };
      if (isFree) {
        if (textCapable) freeTextModels.push(entry);
        else freeOtherModels.push(entry);
      } else {
        if (textCapable) paidTextModels.push(entry);
        else paidOtherModels.push(entry);
      }
    }

    const combined = [
      ...freeTextModels,
      ...freeOtherModels,
      ...paidTextModels,
      ...paidOtherModels,
    ];
    const totalFree = freeTextModels.length + freeOtherModels.length;
    logClient(
      'info',
      'model-fetch',
      `Loaded ${combined.length} OpenRouter models (${totalFree} free [${freeTextModels.length} text-capable], ${paidTextModels.length + paidOtherModels.length} paid)`,
      {
        networkId: exchange.id,
        rawCatalogCount: items.length,
        freeCount: totalFree,
        freeModelIds: [...freeTextModels, ...freeOtherModels].map((m) => m.id),
      }
    );
    if (combined.length > defaults.length) {
      cachedOpenRouterModels = {
        expiresAt: now + 10 * 60 * 1000,
        models: combined,
      };
      return combined;
    }
  } catch (err) {
    logClient(
      'warn',
      'model-fetch',
      'Failed to fetch OpenRouter models list; using presets',
      undefined,
      { error: err }
    );
  }

  return defaults;
}

function buildPrompts(prompt: string, bars: number) {
  const systemPrompt = [
    'You are a classical guitar arranger writing playable solo melody sheets.',
    'Return ONLY a single valid JSON object (no markdown fences, no commentary, no extra prose).',
    'Write notes in treble clef (classical guitar 8vb). Prefer first position (A3 to G5), though any playable guitar note E3–E6 is allowed.',
    'Every measure in 4/4 time should sum to 4.0 beats.',
    'Allowed duration values: "whole" (4), "dotted-half" (3), "half" (2), "dotted-quarter" (1.5), "quarter" (1), "eighth" (0.5).',
    'Keep output concise and compact.',
    'Schema:',
    '{"title":"Song Title","composer":"Composer","keySignature":"C Major","difficulty":"Beginner","defaultBpm":88,"practiceTip":"Concise tip.","measures":[[{"note":"C4","duration":"quarter","lyric":"opt"}]]}',
  ].join('\n');

  const userPrompt = `Arrange "${prompt}" as an accurate, recognizable ${bars}-measure solo classical guitar melody. Return strictly ${bars} measures in 4/4 time as compact JSON only.`;

  return { systemPrompt, userPrompt };
}

interface GenericChoice {
  finish_reason?: string | null;
  text?: string | null;
  message?: {
    content?: string | Array<{ type?: string; text?: string }> | null;
    reasoning?: string | null;
    reasoning_content?: string | null;
  } | null;
}

function extractOpenAiStyleText(data: { choices?: GenericChoice[] }): string {
  const choice = data.choices?.[0];
  if (!choice) return '';
  const msg = choice.message;
  if (typeof msg?.content === 'string' && msg.content.trim()) {
    return msg.content.trim();
  }
  if (Array.isArray(msg?.content)) {
    const joined = msg.content
      .map((p) => (p && typeof p.text === 'string' ? p.text : ''))
      .join('\n')
      .trim();
    if (joined) return joined;
  }
  if (typeof choice.text === 'string' && choice.text.trim()) {
    return choice.text.trim();
  }
  const reasoning =
    (typeof msg?.reasoning === 'string' && msg.reasoning.trim()) ||
    (typeof msg?.reasoning_content === 'string' && msg.reasoning_content.trim()) ||
    '';
  if (reasoning && reasoning.includes('"measures"')) {
    return reasoning;
  }
  return '';
}

function readResponseHeaders(headers: Headers): Record<string, string> {
  const out: Record<string, string> = {};
  headers.forEach((value, key) => {
    out[key] = value;
  });
  return redactHeaders(out);
}

export async function executeLoggedFetch(params: {
  url: string;
  method: 'GET' | 'POST';
  headers: Record<string, string>;
  bodyObj?: unknown;
  provider?: string;
  model?: string;
  runId?: string;
  label?: string;
  secretToRedact?: string;
  signal: AbortSignal;
}): Promise<{ resp: Response; rawText: string; exchange: NetworkExchange }> {
  const startedAt = new Date().toISOString();
  const t0 = performance.now();
  const redactedUrl = redactUrl(params.url);
  const redactedReqHeaders = redactHeaders(params.headers);
  const secrets = params.secretToRedact ? [params.secretToRedact] : [];

  // Record outgoing REQUEST immediately before dispatching fetch()
  const { correlationId, requestRecord } = recordNetworkRequest({
    runId: params.runId,
    provider: params.provider,
    model: params.model,
    label: params.label,
    method: params.method,
    url: redactedUrl,
    headers: redactedReqHeaders,
    body: params.bodyObj ?? null,
  });

  try {
    const resp = await fetch(params.url, {
      method: params.method,
      signal: params.signal,
      headers: params.headers,
      body: params.bodyObj !== undefined ? JSON.stringify(params.bodyObj) : undefined,
    });

    const rawText = await resp.text();
    const durationMs = Math.round(performance.now() - t0);
    const respHeaders = readResponseHeaders(resp.headers);
    const safeBody = redactKnownSecrets(rawText, secrets);
    const truncated = truncateBody(safeBody);

    // Record incoming RESPONSE as a separate record linked via correlationId
    const { exchange } = recordNetworkResponse({
      correlationId,
      requestRecord,
      startedAt,
      durationMs,
      response: {
        status: resp.status,
        statusText: resp.statusText,
        ok: resp.ok,
        headers: respHeaders,
        bodyRaw: truncated.bodyRaw,
        bodyByteLength: truncated.bodyByteLength,
        truncated: truncated.truncated,
      },
    });

    // Summarize upstream server response metadata under the Server / Upstream log tab
    const upstreamMeta: Record<string, string | number> = {
      httpStatus: resp.status,
      durationMs,
      correlationId,
    };
    const metaKeys = [
      'server',
      'x-request-id',
      'request-id',
      'cf-ray',
      'openrouter-processing-time',
      'x-ratelimit-remaining',
      'x-ratelimit-reset',
      'content-type',
      'date',
    ];
    for (const k of metaKeys) {
      if (respHeaders[k]) upstreamMeta[k] = respHeaders[k];
    }
    logServer(
      resp.ok ? 'info' : 'error',
      params.provider ? `upstream:${params.provider}` : 'upstream',
      `Upstream ${params.model || params.provider || ''} responded HTTP ${resp.status}${
        resp.statusText ? ` ${resp.statusText}` : ''
      } in ${durationMs}ms (${truncated.bodyByteLength} bytes)`,
      upstreamMeta,
      { runId: params.runId, networkId: exchange.id, correlationId }
    );

    return { resp, rawText, exchange };
  } catch (err) {
    const durationMs = Math.round(performance.now() - t0);
    const errObj = err instanceof Error ? err : new Error(String(err));
    const isAbort = errObj.name === 'AbortError' || params.signal.aborted;
    const isCorsOrNetwork = !isAbort && errObj.name === 'TypeError';

    // Record network error RESPONSE as a separate record linked via correlationId
    const { exchange } = recordNetworkResponse({
      correlationId,
      requestRecord,
      startedAt,
      durationMs,
      error: {
        name: errObj.name,
        message: redactKnownSecrets(errObj.message, secrets),
        stack: errObj.stack ? redactKnownSecrets(errObj.stack, secrets) : undefined,
        isAbort,
        isCorsOrNetwork,
      },
    });

    logServer(
      isAbort ? 'warn' : 'error',
      params.provider ? `upstream:${params.provider}` : 'upstream',
      isAbort
        ? `Request aborted for ${params.model || params.provider || ''} after ${durationMs}ms`
        : `No HTTP response from ${params.provider || 'upstream'} (${errObj.name}: ${redactKnownSecrets(errObj.message, secrets)})`,
      {
        isAbort,
        isCorsOrNetwork,
        url: redactedUrl,
        durationMs,
        correlationId,
      },
      { runId: params.runId, networkId: exchange.id, correlationId, error: errObj }
    );

    if (params.runId) {
      throw new AiRequestError(redactKnownSecrets(errObj.message, secrets), {
        provider: params.provider as AiProviderId | undefined,
        model: params.model,
        cause: errObj,
        networkExchangeId: exchange.id,
        networkExchange: exchange,
      });
    }
    throw err;
  }
}

async function callProviderEndpoint(params: {
  provider: AiProviderId;
  apiKey: string;
  model: string;
  customBaseUrl?: string;
  prompt: string;
  bars: number;
  runId: string;
  signal: AbortSignal;
}): Promise<{
  text: string;
  usedModel: string;
  httpStatus: number;
  rawPreview: string;
  networkExchange: NetworkExchange;
}> {
  const { systemPrompt, userPrompt } = buildPrompts(params.prompt, params.bars);

  // Google Gemini native REST API
  if (params.provider === 'gemini') {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      params.model
    )}:generateContent?key=${encodeURIComponent(params.apiKey)}`;
    const bodyObj = {
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
      generationConfig: {
        temperature: 0.2,
        maxOutputTokens: 4096,
        responseMimeType: 'application/json',
      },
    };
    const { resp, rawText, exchange } = await executeLoggedFetch({
      url,
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      bodyObj,
      provider: params.provider,
      model: params.model,
      runId: params.runId,
      secretToRedact: params.apiKey,
      signal: params.signal,
    });
    const safePreview = redactKnownSecrets(rawText.slice(0, 600), [params.apiKey]);
    if (!resp.ok) {
      throw new AiRequestError(`Gemini HTTP ${resp.status}: ${safePreview || resp.statusText}`, {
        httpStatus: resp.status,
        rawPreview: safePreview,
        provider: params.provider,
        model: params.model,
        networkExchangeId: exchange.id,
        networkExchange: exchange,
      });
    }
    let json: {
      candidates?: Array<{
        finishReason?: string;
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };
    try {
      json = JSON.parse(rawText) as typeof json;
    } catch (parseErr) {
      throw new AiRequestError('Gemini returned non-JSON response body.', {
        httpStatus: resp.status,
        rawPreview: safePreview,
        provider: params.provider,
        model: params.model,
        cause: parseErr,
        networkExchangeId: exchange.id,
        networkExchange: exchange,
      });
    }
    const text =
      json.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('\n').trim() ?? '';
    return {
      text,
      usedModel: params.model,
      httpStatus: resp.status,
      rawPreview: text.slice(0, 400) || safePreview,
      networkExchange: exchange,
    };
  }

  // Anthropic Claude native Messages API
  if (params.provider === 'anthropic') {
    const bodyObj = {
      model: params.model,
      max_tokens: 4096,
      temperature: 0.2,
      system: systemPrompt,
      messages: [{ role: 'user', content: userPrompt }],
    };
    const { resp, rawText, exchange } = await executeLoggedFetch({
      url: 'https://api.anthropic.com/v1/messages',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': params.apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true',
      },
      bodyObj,
      provider: params.provider,
      model: params.model,
      runId: params.runId,
      secretToRedact: params.apiKey,
      signal: params.signal,
    });
    const safePreview = redactKnownSecrets(rawText.slice(0, 600), [params.apiKey]);
    if (!resp.ok) {
      throw new AiRequestError(`Anthropic HTTP ${resp.status}: ${safePreview || resp.statusText}`, {
        httpStatus: resp.status,
        rawPreview: safePreview,
        provider: params.provider,
        model: params.model,
        networkExchangeId: exchange.id,
        networkExchange: exchange,
      });
    }
    let json: {
      model?: string;
      content?: Array<{ type?: string; text?: string }>;
    };
    try {
      json = JSON.parse(rawText) as typeof json;
    } catch (parseErr) {
      throw new AiRequestError('Anthropic returned non-JSON response body.', {
        httpStatus: resp.status,
        rawPreview: safePreview,
        provider: params.provider,
        model: params.model,
        cause: parseErr,
        networkExchangeId: exchange.id,
        networkExchange: exchange,
      });
    }
    const text =
      json.content
        ?.filter((c) => c.type === 'text' || typeof c.text === 'string')
        .map((c) => c.text ?? '')
        .join('\n')
        .trim() ?? '';
    return {
      text,
      usedModel: json.model || params.model,
      httpStatus: resp.status,
      rawPreview: text.slice(0, 400) || safePreview,
      networkExchange: exchange,
    };
  }

  // OpenAI-compatible endpoints (OpenRouter, OpenAI, DeepSeek, Groq, Mistral, Custom)
  let endpoint = 'https://openrouter.ai/api/v1/chat/completions';
  if (params.provider === 'openai') endpoint = 'https://api.openai.com/v1/chat/completions';
  else if (params.provider === 'deepseek') endpoint = 'https://api.deepseek.com/chat/completions';
  else if (params.provider === 'groq')
    endpoint = 'https://api.groq.com/openai/v1/chat/completions';
  else if (params.provider === 'mistral')
    endpoint = 'https://api.mistral.ai/v1/chat/completions';
  else if (params.provider === 'custom') {
    const base = (params.customBaseUrl || '').trim().replace(/\/+$/, '');
    if (!/^https?:\/\//i.test(base)) {
      throw new AiRequestError('Custom base URL must start with http:// or https://', {
        provider: params.provider,
        model: params.model,
      });
    }
    endpoint = base.endsWith('/chat/completions') ? base : `${base}/chat/completions`;
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (params.apiKey.trim()) {
    headers.Authorization = `Bearer ${params.apiKey.trim()}`;
  }
  if (params.provider === 'openrouter') {
    headers['X-Title'] = 'Corda Note';
    if (typeof window !== 'undefined' && window.location.origin.startsWith('http')) {
      headers['HTTP-Referer'] = window.location.origin;
    }
  }

  const bodyPayload: Record<string, unknown> = {
    model: params.model,
    temperature: 0.2,
    max_tokens: 4096,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ],
  };

  const { resp, rawText, exchange } = await executeLoggedFetch({
    url: endpoint,
    method: 'POST',
    headers,
    bodyObj: bodyPayload,
    provider: params.provider,
    model: params.model,
    runId: params.runId,
    secretToRedact: params.apiKey,
    signal: params.signal,
  });
  const preview = redactKnownSecrets(rawText.slice(0, 800), [params.apiKey]);

  if (!resp.ok) {
    let msg = `${params.provider} HTTP ${resp.status}`;
    try {
      const parsedErr = JSON.parse(rawText) as { error?: { message?: string } | string };
      if (typeof parsedErr.error === 'string') msg += `: ${parsedErr.error}`;
      else if (parsedErr.error?.message) msg += `: ${parsedErr.error.message}`;
      else msg += `: ${preview}`;
    } catch {
      msg += `: ${preview || resp.statusText}`;
    }
    throw new AiRequestError(redactKnownSecrets(msg, [params.apiKey]), {
      httpStatus: resp.status,
      rawPreview: preview,
      provider: params.provider,
      model: params.model,
      networkExchangeId: exchange.id,
      networkExchange: exchange,
    });
  }

  let data: {
    model?: string;
    error?: { message?: string };
    choices?: GenericChoice[];
  };
  try {
    data = JSON.parse(rawText) as typeof data;
  } catch (parseErr) {
    throw new AiRequestError(`Non-JSON response body from ${params.provider}`, {
      httpStatus: resp.status,
      rawPreview: preview,
      provider: params.provider,
      model: params.model,
      cause: parseErr,
      networkExchangeId: exchange.id,
      networkExchange: exchange,
    });
  }

  if (data.error?.message) {
    throw new AiRequestError(`Upstream error: ${data.error.message}`, {
      httpStatus: resp.status,
      rawPreview: preview,
      provider: params.provider,
      model: params.model,
      networkExchangeId: exchange.id,
      networkExchange: exchange,
    });
  }

  const text = extractOpenAiStyleText(data);
  const finishReason = data.choices?.[0]?.finish_reason;
  return {
    text,
    usedModel: data.model || params.model,
    httpStatus: resp.status,
    rawPreview: text
      ? text.slice(0, 400)
      : `finish_reason=${String(finishReason)} | raw=${preview.slice(0, 350)}`,
    networkExchange: exchange,
  };
}

export async function generateSongWithProvider(params: {
  provider: AiProviderId;
  apiKey: string;
  model: string;
  customBaseUrl?: string;
  prompt: string;
  measures: number;
  modelsList?: ProviderModelOption[];
  raceAllModels?: boolean;
  freeOnlyOnRace?: boolean;
  concurrency?: number;
  signal?: AbortSignal;
  onAttemptUpdate?: (update: ModelAttemptRecord) => void;
}): Promise<{ song: Song; report: SongGenerationReport }> {
  const runId = `run-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const startTime = performance.now();
  const providerMeta = AI_PROVIDERS.find((p) => p.id === params.provider) ?? AI_PROVIDERS[0];
  const apiKey = params.apiKey.trim();

  if (!apiKey && params.provider !== 'custom') {
    const err = new AiRequestError(`Please enter your ${providerMeta.label} API key first.`, {
      provider: params.provider,
      model: params.model,
    });
    logClient('error', 'song-search', err.message, { provider: params.provider }, { runId, error: err });
    throw err;
  }

  const prompt = sanitizeText(params.prompt, '', 400);
  if (prompt.length < 1) {
    const err = new AiRequestError('Please enter a song title or melody request.');
    logClient('error', 'song-search', err.message, undefined, { runId, error: err });
    throw err;
  }

  const requestedModel = params.model.trim() || providerMeta.defaultModel;
  const bars = Math.max(1, Math.min(32, Math.round(params.measures || 8)));
  const shouldRace =
    params.provider === 'openrouter' && Boolean(params.raceAllModels);
  const waveSize = Math.max(1, Math.min(8, Math.round(params.concurrency ?? 4)));

  const candidateSet = new Set<string>();
  let freeCandidatesCount = 0;
  let paidCandidatesCount = 0;

  if (shouldRace) {
    const presetFloor = AI_PROVIDERS[0].presetModels.length;
    const pool =
      params.modelsList && params.modelsList.length > presetFloor
        ? params.modelsList
        : await fetchOpenRouterAllModels(true);

    // Put requested model first if it belongs in the requested pool
    const reqOption = pool.find((m) => m.id === requestedModel);
    const reqIsFree =
      reqOption?.isFree ?? isOpenRouterFreeModel({ id: requestedModel });
    if (!params.freeOnlyOnRace || reqIsFree) {
      candidateSet.add(requestedModel);
    }

    // Add every free model first
    for (const m of pool) {
      if (m.isFree && !candidateSet.has(m.id)) {
        candidateSet.add(m.id);
      }
    }

    // Then add paid models only when not in free-only race mode
    if (!params.freeOnlyOnRace) {
      for (const m of pool) {
        if (!m.isFree && !candidateSet.has(m.id)) {
          candidateSet.add(m.id);
        }
      }
    }

    const poolMap = new Map(pool.map((m) => [m.id, m]));
    for (const id of candidateSet) {
      const info = poolMap.get(id);
      const isFree = info?.isFree ?? isOpenRouterFreeModel({ id });
      if (isFree) freeCandidatesCount += 1;
      else paidCandidatesCount += 1;
    }
  } else {
    candidateSet.add(requestedModel);
    if (params.provider === 'openrouter') {
      if (isOpenRouterFreeModel({ id: requestedModel })) freeCandidatesCount = 1;
      else paidCandidatesCount = 1;
    }
  }

  const candidates = Array.from(candidateSet);
  const totalModels = candidates.length;
  const totalWaves = Math.ceil(totalModels / waveSize);

  logClient(
    'info',
    'song-search',
    `Starting song search "${prompt}" (${bars} bars) via ${providerMeta.label} (${totalModels} model${
      totalModels === 1 ? '' : 's'
    }${
      params.provider === 'openrouter'
        ? `: ${freeCandidatesCount} free, ${paidCandidatesCount} paid`
        : ''
    }, ${totalWaves} wave${totalWaves === 1 ? '' : 's'}, concurrency=${waveSize})`,
    {
      provider: params.provider,
      requestedModel,
      customBaseUrl: params.provider === 'custom' ? params.customBaseUrl : undefined,
      shouldRace,
      freeOnlyOnRace: Boolean(params.freeOnlyOnRace),
      freeCandidatesCount,
      paidCandidatesCount,
      candidates,
      hasApiKey: Boolean(apiKey),
      apiKeyLength: apiKey.length,
    },
    { runId }
  );
  logServer(
    'info',
    'architecture',
    `Direct browser-to-provider request mode (no app backend server). Target provider: ${providerMeta.label}`,
    { provider: params.provider, totalModels },
    { runId }
  );

  const attemptRecords: ModelAttemptRecord[] = [];
  const upsertAttempt = (rec: ModelAttemptRecord) => {
    const idx = attemptRecords.findIndex((a) => a.model === rec.model);
    if (idx >= 0) attemptRecords[idx] = rec;
    else attemptRecords.push(rec);
    params.onAttemptUpdate?.(rec);
  };

  let lastError: AiRequestError = new AiRequestError('No model returned a valid song.');

  for (let w = 0; w < totalWaves; w++) {
    if (params.signal?.aborted) {
      const cancelledErr = new AiRequestError('Song generation cancelled by user.');
      logClient('warn', 'song-search', cancelledErr.message, { wave: w + 1 }, { runId, error: cancelledErr });
      cancelledErr.report = buildReport({
        runId,
        query: prompt,
        provider: params.provider,
        providerLabel: providerMeta.label,
        startTime,
        totalCandidates: totalModels,
        attempts: attemptRecords,
        error: cancelledErr,
      });
      throw cancelledErr;
    }

    const waveNumber = w + 1;
    const waveModels = candidates.slice(w * waveSize, (w + 1) * waveSize);
    logClient(
      'info',
      'song-search',
      `Wave ${waveNumber}/${totalWaves} launched (${waveModels.length} model${waveModels.length === 1 ? '' : 's'})`,
      { models: waveModels },
      { runId }
    );
    const waveController = new AbortController();
    const onUserCancel = () => waveController.abort();
    if (params.signal) {
      params.signal.addEventListener('abort', onUserCancel, { once: true });
    }

    waveModels.forEach((mId) => {
      upsertAttempt({
        provider: params.provider,
        model: mId,
        status: 'running',
        wave: waveNumber,
        totalWaves,
        totalModels,
        detail: `Wave ${waveNumber}/${totalWaves}`,
      });
    });

    try {
      const winner = await new Promise<
        | {
            kind: 'won';
            song: Song;
            usedModel: string;
            summary: NonNullable<SongGenerationReport['summary']>;
          }
        | { kind: 'fatal'; err: AiRequestError }
        | { kind: 'none' }
      >((resolve) => {
        let settled = false;
        let remaining = waveModels.length;

        waveModels.forEach((mId) => {
          const modelStart = performance.now();
          const modelController = new AbortController();
          const onWaveAbort = () => modelController.abort();
          if (waveController.signal.aborted) {
            modelController.abort();
          } else {
            waveController.signal.addEventListener('abort', onWaveAbort, { once: true });
          }
          let timedOut = false;
          const timeoutId = window.setTimeout(() => {
            timedOut = true;
            modelController.abort();
          }, 36000);

          let lastExchange: NetworkExchange | undefined;

          (async () => {
            try {
              const result = await callProviderEndpoint({
                provider: params.provider,
                apiKey,
                model: mId,
                customBaseUrl: params.customBaseUrl,
                prompt,
                bars,
                runId,
                signal: modelController.signal,
              });
              lastExchange = result.networkExchange;
              window.clearTimeout(timeoutId);
              waveController.signal.removeEventListener('abort', onWaveAbort);
              const durationMs = Math.round(performance.now() - modelStart);

              if (!result.text) {
                throw new AiRequestError(
                  `Model ${result.usedModel} returned an empty response (${result.rawPreview}).`,
                  {
                    httpStatus: result.httpStatus,
                    rawPreview: result.rawPreview,
                    provider: params.provider,
                    model: mId,
                    networkExchangeId: result.networkExchange.id,
                    networkExchange: result.networkExchange,
                  }
                );
              }

              let parsed: Record<string, unknown>;
              try {
                parsed = JSON.parse(stripJsonFences(result.text)) as Record<string, unknown>;
              } catch (parseErr) {
                throw new AiRequestError(
                  `Model ${result.usedModel} returned invalid JSON.`,
                  {
                    httpStatus: result.httpStatus,
                    rawPreview: result.text.slice(0, 600),
                    provider: params.provider,
                    model: mId,
                    cause: parseErr,
                    networkExchangeId: result.networkExchange.id,
                    networkExchange: result.networkExchange,
                  }
                );
              }

              let normalized: { song: Song; summary: NonNullable<SongGenerationReport['summary']> };
              try {
                normalized = normalizeGeneratedSong(parsed, prompt, bars);
              } catch (normErr) {
                throw new AiRequestError(
                  normErr instanceof Error
                    ? `Normalization failed for ${result.usedModel}: ${normErr.message}`
                    : `Normalization failed for ${result.usedModel}.`,
                  {
                    httpStatus: result.httpStatus,
                    rawPreview: result.text.slice(0, 600),
                    provider: params.provider,
                    model: mId,
                    cause: normErr,
                    networkExchangeId: result.networkExchange.id,
                    networkExchange: result.networkExchange,
                  }
                );
              }

              const { song, summary } = normalized;

              if (!settled) {
                settled = true;
                logClient(
                  'info',
                  'song-search',
                  `Model ${result.usedModel} won in ${durationMs}ms (${summary.measures} bars, ${summary.playableNotes} playable notes)`,
                  {
                    summary,
                    networkId: result.networkExchange.id,
                  },
                  { runId, networkId: result.networkExchange.id }
                );
                upsertAttempt({
                  provider: params.provider,
                  model: mId,
                  status: 'succeeded',
                  wave: waveNumber,
                  totalWaves,
                  totalModels,
                  durationMs,
                  httpStatus: result.httpStatus,
                  detail: `Won (${result.usedModel}) · ${durationMs} ms`,
                  rawPreview: result.rawPreview,
                  networkExchangeId: result.networkExchange.id,
                  networkExchange: result.networkExchange,
                });
                waveController.abort();
                resolve({ kind: 'won', song, usedModel: result.usedModel, summary });
              }
            } catch (err) {
              window.clearTimeout(timeoutId);
              waveController.signal.removeEventListener('abort', onWaveAbort);
              const durationMs = Math.round(performance.now() - modelStart);
              const exFromErr =
                err instanceof AiRequestError ? err.networkExchange : lastExchange;
              const aiErr = timedOut
                ? new AiRequestError(`Model ${mId} timed out after 36 seconds.`, {
                    provider: params.provider,
                    model: mId,
                    cause: err,
                    networkExchangeId: exFromErr?.id,
                    networkExchange: exFromErr,
                  })
                : err instanceof AiRequestError
                ? err
                : new AiRequestError(
                    err instanceof Error ? err.message : String(err),
                    {
                      provider: params.provider,
                      model: mId,
                      cause: err,
                      networkExchangeId: exFromErr?.id,
                      networkExchange: exFromErr,
                    }
                  );

              if (waveController.signal.aborted && !aiErr.httpStatus) {
                upsertAttempt({
                  provider: params.provider,
                  model: mId,
                  status: 'cancelled',
                  wave: waveNumber,
                  totalWaves,
                  totalModels,
                  durationMs,
                  detail: settled ? 'Skipped (another won)' : 'Cancelled / timed out',
                  stack: aiErr.stack,
                  networkExchangeId: aiErr.networkExchangeId,
                  networkExchange: aiErr.networkExchange,
                });
              } else {
                lastError = aiErr;
                logClient(
                  'error',
                  'song-search',
                  `Model ${mId} failed: ${aiErr.message}`,
                  {
                    wave: waveNumber,
                    httpStatus: aiErr.httpStatus,
                    durationMs,
                    networkId: aiErr.networkExchangeId,
                  },
                  { runId, error: aiErr, networkId: aiErr.networkExchangeId }
                );
                upsertAttempt({
                  provider: params.provider,
                  model: mId,
                  status: 'failed',
                  wave: waveNumber,
                  totalWaves,
                  totalModels,
                  durationMs,
                  httpStatus: aiErr.httpStatus,
                  detail: aiErr.message,
                  rawPreview: aiErr.rawPreview,
                  stack: aiErr.stack,
                  networkExchangeId: aiErr.networkExchangeId,
                  networkExchange: aiErr.networkExchange,
                });
                // Only abort the entire race on HTTP 401 (invalid API key).
                // HTTP 403 on OpenRouter is commonly a per-model policy/region restriction,
                // so we keep searching every remaining free/candidate model.
                if (aiErr.httpStatus === 401 && !settled) {
                  settled = true;
                  waveController.abort();
                  resolve({ kind: 'fatal', err: aiErr });
                  return;
                }
              }
            } finally {
              remaining -= 1;
              if (!settled && remaining === 0) {
                resolve({ kind: 'none' });
              }
            }
          })();
        });
      });

      if (winner.kind === 'won') {
        const report = buildReport({
          runId,
          query: prompt,
          provider: params.provider,
          providerLabel: providerMeta.label,
          winningModel: winner.usedModel,
          startTime,
          totalCandidates: totalModels,
          attempts: attemptRecords,
          summary: winner.summary,
        });
        return { song: winner.song, report };
      }
      if (winner.kind === 'fatal') {
        winner.err.report = buildReport({
          runId,
          query: prompt,
          provider: params.provider,
          providerLabel: providerMeta.label,
          startTime,
          totalCandidates: totalModels,
          attempts: attemptRecords,
          error: winner.err,
        });
        throw winner.err;
      }
    } finally {
      if (params.signal) {
        params.signal.removeEventListener('abort', onUserCancel);
      }
    }
  }

  logClient(
    'error',
    'song-search',
    `All ${totalModels} model attempts failed. Last error: ${lastError.message}`,
    { provider: params.provider, totalModels },
    { runId, error: lastError, networkId: lastError.networkExchangeId }
  );

  lastError.report = buildReport({
    runId,
    query: prompt,
    provider: params.provider,
    providerLabel: providerMeta.label,
    startTime,
    totalCandidates: totalModels,
    attempts: attemptRecords,
    error: lastError,
  });
  throw lastError;
}

function buildReport(args: {
  runId: string;
  query: string;
  provider: AiProviderId;
  providerLabel: string;
  winningModel?: string;
  startTime: number;
  totalCandidates: number;
  attempts: ModelAttemptRecord[];
  summary?: SongGenerationReport['summary'];
  error?: Error;
}): SongGenerationReport {
  const runLogs = getDiagnosticLogs().filter((l) => l.runId === args.runId);
  const runRecords = getNetworkRecords().filter((r) => r.runId === args.runId);
  const runExchanges = getNetworkExchanges().filter((ex) => ex.runId === args.runId);

  return {
    id: `rpt-${Date.now()}`,
    runId: args.runId,
    timestamp: new Date().toLocaleTimeString(),
    query: args.query,
    provider: args.provider,
    providerLabel: args.providerLabel,
    winningModel: args.winningModel,
    success: !args.error,
    totalDurationMs: Math.round(performance.now() - args.startTime),
    totalCandidates: args.totalCandidates,
    succeededCount: args.attempts.filter((a) => a.status === 'succeeded').length,
    failedCount: args.attempts.filter((a) => a.status === 'failed').length,
    cancelledCount: args.attempts.filter((a) => a.status === 'cancelled').length,
    summary: args.summary,
    attempts: [...args.attempts],
    errorMessage: args.error?.message,
    errorStack: args.error?.stack,
    clientLogs: runLogs.filter((l) => l.source === 'client'),
    serverLogs: runLogs.filter((l) => l.source === 'server'),
    networkRecords: runRecords,
    networkExchanges: runExchanges,
  };
}
