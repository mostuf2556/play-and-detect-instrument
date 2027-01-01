import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRightLeft,
  Award,
  Check,
  Flame,
  Heart,
  HelpCircle,
  Infinity as InfinityIcon,
  Maximize2,
  Mic,
  MicOff,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  SlidersHorizontal,
  Star,
  Volume2,
  XCircle,
} from 'lucide-react';
import { GUITAR_STRINGS, PitchReading } from '../types/music';
import { guitarSynth } from '../audio/guitarSynth';
import { evaluateChordSpectrum, SpectrumFrame } from '../audio/chordDetector';
import { MicPermissionBanner } from './MicPermissionBanner';

export type GameLevelId = 1 | 2 | 3 | 4;

type GameScreenState = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'ROUND_SUMMARY' | 'GAME_OVER';
type DropPhase = 'WAITING_MIC' | 'FALLING' | 'HIT_BURST' | 'MISSED';
type DropSpeedPreset = 'very-slow' | 'gentle' | 'normal' | 'fast';
type RoundLengthOption = 5 | 8 | 10 | 15 | 0; // 0 = Endless
type HeartsModeOption = 'relaxed' | 3 | 5;
type BlockModeOption = 'auto' | 'single' | 'mix' | 'chords';
type ChordSizeOption = 2 | 3 | 'full' | 'all';
type ActiveFallDirection = 'up-to-down' | 'right-to-left';
type FallDirectionOption = ActiveFallDirection | 'both';
type BoardRotationOption = 0 | 90 | 180 | 270;

interface TargetNote {
  stringNumber: 1 | 2 | 3 | 4 | 5 | 6;
  fret: number;
  soundingMidi: number;
  blockColor: string;
}

interface ChordShape {
  id: string;
  label: string; // Structural label ONLY — zero note/chord names!
  sizeGroup: 2 | 3 | 'full';
  positions: Array<{ stringNumber: 1 | 2 | 3 | 4 | 5 | 6; fret: number }>;
}

interface StageDefinition {
  stage: number;
  title: string;
  description: string;
  strings: Array<1 | 2 | 3 | 4 | 5 | 6>;
  frets: number[];
  roundLength: number;
  dropDurationSec: number;
  /** Default block type when parent keeps Block Type on "Auto" */
  defaultBlockKind: 'single' | 'chords' | 'mix';
  /** Optional chord size filter for chord stages */
  chordSizes?: Array<2 | 3 | 'full'>;
}

interface FretTarget {
  id: string;
  notes: TargetNote[];
  isChord: boolean;
  /** Pure structural label (e.g., "3-String Shape") — NO note names! */
  shapeLabel?: string;
  accentColor: string;
  fallDir?: ActiveFallDirection;
}

interface BurstParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
}

interface StackedStone {
  id: string;
  stringNumber: 1 | 2 | 3 | 4 | 5 | 6;
  fret: number;
  rowFromBottom: number;
}

interface LevelProgress {
  unlockedStage: number;
  bestStarsByStage: Record<number, number>;
  totalClears: number;
}

interface KidGameSaveData {
  totalStars: number;
  bestStreak: number;
  levels: Record<GameLevelId, LevelProgress>;
}

interface KidCustomConfig {
  strings: Array<1 | 2 | 3 | 4 | 5 | 6>;
  frets: number[];
  dropSpeed: DropSpeedPreset;
  roundLength: RoundLengthOption;
  heartsMode: HeartsModeOption;
  blockMode: BlockModeOption;
  chordSize: ChordSizeOption;
  selectedChordShapeIds: string[];
  includeSingleNotesWithChords: boolean;
  fallDirection: FallDirectionOption;
  boardRotation: BoardRotationOption;
  alwaysShowGuideBeam: boolean;
  allowTapAlways: boolean;
}

interface DropRenderState {
  phase: DropPhase;
  fallProgress: number;
  hitProgress: number;
  missProgress: number;
  pulsePhase: number;
  particles: BurstParticle[];
}

interface GuitarKidsGameProps {
  micActive: boolean;
  micError: string | null;
  micPermission: 'prompt' | 'granted' | 'denied' | 'unsupported';
  latestPitch: PitchReading | null;
  onStartMic: () => Promise<boolean>;
  onStopMic: () => void;
  onRegisterMicHandler: (handler: ((reading: PitchReading) => void) | null) => void;
  onRegisterSpectrumHandler: (handler: ((frame: SpectrumFrame) => void) | null) => void;
  effectiveRmsThreshold?: number;
  onBackToPractice: () => void;
}

const SAVE_KEY = 'corda-note-kid-game-v1';
const CUSTOM_CONFIG_KEY = 'corda-note-kid-game-custom-v1';

const STRING_ORDER_X: Array<1 | 2 | 3 | 4 | 5 | 6> = [6, 5, 4, 3, 2, 1];
const ALL_FRETS: number[] = [0, 1, 2, 3, 4, 5];
const FRET_ROWS_TOP_DOWN: number[] = [5, 4, 3, 2, 1, 0];

// Distinct warm-arcade colors keyed by string (never note names!)
const STRING_BLOCK_COLORS: Record<1 | 2 | 3 | 4 | 5 | 6, string> = {
  1: '#10B981', // emerald
  2: '#0EA5E9', // sky
  3: '#6366F1', // indigo
  4: '#F59E0B', // amber
  5: '#F97316', // orange
  6: '#E11D48', // rose
};

const CHORD_BAR_COLOR = '#7C3AED'; // distinct violet connector for multi-note chords

const DEFAULT_KID_CONFIG: KidCustomConfig = {
  strings: [6, 5, 4, 3, 2, 1],
  frets: [0, 1, 2, 3],
  dropSpeed: 'gentle',
  roundLength: 8,
  heartsMode: 'relaxed',
  blockMode: 'auto',
  chordSize: 'all',
  selectedChordShapeIds: [],
  includeSingleNotesWithChords: true,
  fallDirection: 'up-to-down',
  boardRotation: 0,
  alwaysShowGuideBeam: true,
  allowTapAlways: false,
};

const DROP_SPEED_OPTIONS: Array<{
  value: DropSpeedPreset;
  label: string;
  multiplier: number;
}> = [
  { value: 'very-slow', label: 'Very Slow', multiplier: 1.55 },
  { value: 'gentle', label: 'Gentle', multiplier: 1.15 },
  { value: 'normal', label: 'Normal', multiplier: 0.88 },
  { value: 'fast', label: 'Fast', multiplier: 0.65 },
];

const DROP_SPEED_MULTIPLIERS: Record<DropSpeedPreset, number> = {
  'very-slow': 1.55,
  gentle: 1.15,
  normal: 0.88,
  fast: 0.65,
};

const ROUND_LENGTH_OPTIONS: Array<{ value: RoundLengthOption; label: string }> = [
  { value: 5, label: '5' },
  { value: 8, label: '8' },
  { value: 10, label: '10' },
  { value: 15, label: '15' },
  { value: 0, label: 'Endless' },
];

const HEARTS_MODE_OPTIONS: Array<{ value: HeartsModeOption; label: string }> = [
  { value: 'relaxed', label: 'Relaxed' },
  { value: 3, label: '3 Hearts' },
  { value: 5, label: '5 Hearts' },
];

const BLOCK_MODE_OPTIONS: Array<{ value: BlockModeOption; label: string }> = [
  { value: 'auto', label: 'Auto' },
  { value: 'single', label: 'Notes' },
  { value: 'mix', label: 'Mix' },
  { value: 'chords', label: 'Chords' },
];

const CHORD_SIZE_OPTIONS: Array<{ value: ChordSizeOption; label: string }> = [
  { value: 2, label: '2-Str' },
  { value: 3, label: '3-Str' },
  { value: 'full', label: '4–6' },
  { value: 'all', label: 'Any' },
];

const FALL_DIRECTION_OPTIONS: Array<{
  value: FallDirectionOption;
  label: string;
  shortLabel: string;
  hint: string;
}> = [
  {
    value: 'up-to-down',
    label: 'Up → Down',
    shortLabel: 'Up → Down',
    hint: 'Strings 1 → 6',
  },
  {
    value: 'right-to-left',
    label: 'Right → Left',
    shortLabel: 'Right → Left',
    hint: 'Fret 5 → Open',
  },
  {
    value: 'both',
    label: 'Both',
    shortLabel: 'Up → Down & Right → Left',
    hint: 'Mixes both',
  },
];

const BOARD_ROTATION_OPTIONS: Array<{ value: BoardRotationOption; label: string }> = [
  { value: 0, label: '0°' },
  { value: 90, label: '90°' },
  { value: 180, label: '180°' },
  { value: 270, label: '270°' },
];

// Built-in guitar chord shapes — strictly string/fret patterns, ZERO note names!
const CHORD_SHAPES: ChordShape[] = [
  // 2-String beginner shapes
  { id: '2-open-65', label: '2-String Open Pair', sizeGroup: 2, positions: [{ stringNumber: 6, fret: 0 }, { stringNumber: 5, fret: 0 }] },
  { id: '2-open-61', label: '2-String Outer Open', sizeGroup: 2, positions: [{ stringNumber: 6, fret: 0 }, { stringNumber: 1, fret: 0 }] },
  { id: '2-open-21', label: '2-String Top Open', sizeGroup: 2, positions: [{ stringNumber: 2, fret: 0 }, { stringNumber: 1, fret: 0 }] },
  { id: '2-pow-65', label: '2-String Low Grip', sizeGroup: 2, positions: [{ stringNumber: 6, fret: 0 }, { stringNumber: 5, fret: 2 }] },
  { id: '2-pow-54', label: '2-String Mid Grip', sizeGroup: 2, positions: [{ stringNumber: 5, fret: 0 }, { stringNumber: 4, fret: 2 }] },
  { id: '2-pow-43', label: '2-String Inner Grip', sizeGroup: 2, positions: [{ stringNumber: 4, fret: 0 }, { stringNumber: 3, fret: 2 }] },
  { id: '2-top-21', label: '2-String Upper Grip', sizeGroup: 2, positions: [{ stringNumber: 2, fret: 1 }, { stringNumber: 1, fret: 0 }] },
  { id: '2-mid-54', label: '2-String Step Grip', sizeGroup: 2, positions: [{ stringNumber: 5, fret: 3 }, { stringNumber: 4, fret: 2 }] },

  // 3-String intermediate shapes
  { id: '3-low-a', label: '3-String Low Grip', sizeGroup: 3, positions: [{ stringNumber: 6, fret: 0 }, { stringNumber: 5, fret: 2 }, { stringNumber: 4, fret: 2 }] },
  { id: '3-mid-a', label: '3-String Mid Grip', sizeGroup: 3, positions: [{ stringNumber: 5, fret: 0 }, { stringNumber: 4, fret: 2 }, { stringNumber: 3, fret: 2 }] },
  { id: '3-open-top', label: '3-String Open Top', sizeGroup: 3, positions: [{ stringNumber: 3, fret: 0 }, { stringNumber: 2, fret: 0 }, { stringNumber: 1, fret: 0 }] },
  { id: '3-tri-top', label: '3-String Triangle', sizeGroup: 3, positions: [{ stringNumber: 3, fret: 2 }, { stringNumber: 2, fret: 3 }, { stringNumber: 1, fret: 2 }] },
  { id: '3-step-mid', label: '3-String Stair Step', sizeGroup: 3, positions: [{ stringNumber: 5, fret: 3 }, { stringNumber: 4, fret: 2 }, { stringNumber: 3, fret: 0 }] },
  { id: '3-bright', label: '3-String Upper Grip', sizeGroup: 3, positions: [{ stringNumber: 4, fret: 2 }, { stringNumber: 3, fret: 2 }, { stringNumber: 2, fret: 1 }] },
  { id: '3-bass-wide', label: '3-String Bass Grip', sizeGroup: 3, positions: [{ stringNumber: 6, fret: 3 }, { stringNumber: 5, fret: 2 }, { stringNumber: 4, fret: 0 }] },

  // 4–6 String full chord strums
  { id: 'full-4-open', label: '4-String Open Strum', sizeGroup: 'full', positions: [{ stringNumber: 4, fret: 0 }, { stringNumber: 3, fret: 2 }, { stringNumber: 2, fret: 3 }, { stringNumber: 1, fret: 2 }] },
  { id: 'full-5-a', label: '5-String Open Grip A', sizeGroup: 'full', positions: [{ stringNumber: 5, fret: 0 }, { stringNumber: 4, fret: 2 }, { stringNumber: 3, fret: 2 }, { stringNumber: 2, fret: 1 }, { stringNumber: 1, fret: 0 }] },
  { id: 'full-5-b', label: '5-String Open Grip B', sizeGroup: 'full', positions: [{ stringNumber: 5, fret: 3 }, { stringNumber: 4, fret: 2 }, { stringNumber: 3, fret: 0 }, { stringNumber: 2, fret: 1 }, { stringNumber: 1, fret: 0 }] },
  { id: 'full-5-c', label: '5-String Straight Bar', sizeGroup: 'full', positions: [{ stringNumber: 5, fret: 0 }, { stringNumber: 4, fret: 2 }, { stringNumber: 3, fret: 2 }, { stringNumber: 2, fret: 2 }, { stringNumber: 1, fret: 0 }] },
  { id: 'full-6-a', label: '6-String Full Strum A', sizeGroup: 'full', positions: [{ stringNumber: 6, fret: 0 }, { stringNumber: 5, fret: 2 }, { stringNumber: 4, fret: 2 }, { stringNumber: 3, fret: 0 }, { stringNumber: 2, fret: 0 }, { stringNumber: 1, fret: 0 }] },
  { id: 'full-6-b', label: '6-String Full Strum B', sizeGroup: 'full', positions: [{ stringNumber: 6, fret: 0 }, { stringNumber: 5, fret: 2 }, { stringNumber: 4, fret: 2 }, { stringNumber: 3, fret: 1 }, { stringNumber: 2, fret: 0 }, { stringNumber: 1, fret: 0 }] },
  { id: 'full-6-c', label: '6-String Wide Strum', sizeGroup: 'full', positions: [{ stringNumber: 6, fret: 3 }, { stringNumber: 5, fret: 2 }, { stringNumber: 4, fret: 0 }, { stringNumber: 3, fret: 0 }, { stringNumber: 2, fret: 0 }, { stringNumber: 1, fret: 3 }] },
];

// Levels describe strings, frets & shapes ONLY — NO note names!
const LEVEL_STAGES: Record<GameLevelId, StageDefinition[]> = {
  1: [
    { stage: 1, title: 'Outer Strings', description: 'Open Strings 6 & 1', strings: [6, 1], frets: [0], roundLength: 6, dropDurationSec: 5.2, defaultBlockKind: 'single' },
    { stage: 2, title: 'Three Open Strings', description: 'Open Strings 6, 5 & 1', strings: [6, 5, 1], frets: [0], roundLength: 7, dropDurationSec: 4.8, defaultBlockKind: 'single' },
    { stage: 3, title: 'Four Open Strings', description: 'Open Strings 6, 5, 2 & 1', strings: [6, 5, 2, 1], frets: [0], roundLength: 8, dropDurationSec: 4.5, defaultBlockKind: 'single' },
    { stage: 4, title: 'All 6 Open Strings', description: 'Strings 6 → 1 (Open)', strings: [6, 5, 4, 3, 2, 1], frets: [0], roundLength: 10, dropDurationSec: 4.2, defaultBlockKind: 'single' },
  ],
  2: [
    { stage: 1, title: '2 Leftmost Spots', description: 'String 1 · Open & Fret 1', strings: [1], frets: [0, 1], roundLength: 6, dropDurationSec: 5.2, defaultBlockKind: 'single' },
    { stage: 2, title: '3 Leftmost Spots', description: 'String 1 · Frets 0–2', strings: [1], frets: [0, 1, 2], roundLength: 7, dropDurationSec: 4.8, defaultBlockKind: 'single' },
    { stage: 3, title: '4 Leftmost Spots', description: 'String 1 · Frets 0–3', strings: [1], frets: [0, 1, 2, 3], roundLength: 8, dropDurationSec: 4.5, defaultBlockKind: 'single' },
    { stage: 4, title: '5 Leftmost Spots', description: 'String 1 · Frets 0–4', strings: [1], frets: [0, 1, 2, 3, 4], roundLength: 9, dropDurationSec: 4.2, defaultBlockKind: 'single' },
    { stage: 5, title: 'Full First Position', description: 'String 1 · Frets 0–5', strings: [1], frets: [0, 1, 2, 3, 4, 5], roundLength: 10, dropDurationSec: 3.9, defaultBlockKind: 'single' },
  ],
  3: [
    { stage: 1, title: 'Bottom 2 Strings', description: 'Strings 6 & 5 · Frets 0–1', strings: [6, 5], frets: [0, 1], roundLength: 6, dropDurationSec: 5.4, defaultBlockKind: 'single' },
    { stage: 2, title: 'Rising to String 4', description: 'Strings 6–4 · Frets 0–2', strings: [6, 5, 4], frets: [0, 1, 2], roundLength: 7, dropDurationSec: 5.0, defaultBlockKind: 'single' },
    { stage: 3, title: 'Rising to String 3', description: 'Strings 6–3 · Frets 0–3', strings: [6, 5, 4, 3], frets: [0, 1, 2, 3], roundLength: 8, dropDurationSec: 4.7, defaultBlockKind: 'single' },
    { stage: 4, title: 'Rising to String 2', description: 'Strings 6–2 · Frets 0–3', strings: [6, 5, 4, 3, 2], frets: [0, 1, 2, 3], roundLength: 9, dropDurationSec: 4.4, defaultBlockKind: 'single' },
    { stage: 5, title: 'All 6 Strings · Full Neck', description: 'Strings 6 → 1 · Frets 0–3', strings: [6, 5, 4, 3, 2, 1], frets: [0, 1, 2, 3], roundLength: 10, dropDurationSec: 4.1, defaultBlockKind: 'single' },
  ],
  4: [
    { stage: 1, title: '2-String Chord Shapes', description: 'Strum 2 strings together', strings: [6, 5, 4, 3, 2, 1], frets: [0, 1, 2, 3], roundLength: 6, dropDurationSec: 6.8, defaultBlockKind: 'chords', chordSizes: [2] },
    { stage: 2, title: '3-String Chord Shapes', description: 'Strum 3 strings together', strings: [6, 5, 4, 3, 2, 1], frets: [0, 1, 2, 3], roundLength: 7, dropDurationSec: 7.4, defaultBlockKind: 'chords', chordSizes: [3] },
    { stage: 3, title: 'Full Open Chords', description: '4–6 string strum shapes', strings: [6, 5, 4, 3, 2, 1], frets: [0, 1, 2, 3], roundLength: 7, dropDurationSec: 8.2, defaultBlockKind: 'chords', chordSizes: ['full'] },
    { stage: 4, title: 'Notes + Chords Mix', description: 'Single notes & all shapes', strings: [6, 5, 4, 3, 2, 1], frets: [0, 1, 2, 3], roundLength: 9, dropDurationSec: 6.6, defaultBlockKind: 'mix', chordSizes: [2, 3, 'full'] },
  ],
};

const LEVEL_META: Record<
  GameLevelId,
  { name: string; subtitle: string; goalSummary: string; badge: string }
> = {
  1: {
    name: 'Level 1 · String Drop',
    subtitle: 'Pluck each glowing open string on time',
    goalSummary: 'Watch the falling blocks and pluck the matching open string before it lands.',
    badge: 'Open Strings',
  },
  2: {
    name: 'Level 2 · Fretboard Lanes',
    subtitle: 'Hit falling targets along String 1',
    goalSummary: 'Blocks target frets 0–5 along String 1 in your chosen falling direction.',
    badge: 'String 1 · Frets 0–5',
  },
  3: {
    name: 'Level 3 · Full Neck Drop',
    subtitle: 'Match single notes across rising strings',
    goalSummary: 'Starts on Strings 6 & 5 and expands upward to all 6 strings (Frets 0–3).',
    badge: 'Strings 6–5 → All 6',
  },
  4: {
    name: 'Level 4 · Chord Drop',
    subtitle: 'Strum connected chord shapes together',
    goalSummary: 'Connected blocks drop across multiple strings at once — strum all strings together for live detection.',
    badge: 'Multi-Note Chords',
  },
};

function sanitizeStrings(raw: unknown): Array<1 | 2 | 3 | 4 | 5 | 6> {
  if (!Array.isArray(raw)) return DEFAULT_KID_CONFIG.strings;
  const valid = Array.from(
    new Set(
      raw.filter(
        (s): s is 1 | 2 | 3 | 4 | 5 | 6 =>
          typeof s === 'number' && s >= 1 && s <= 6 && Number.isInteger(s)
      )
    )
  ).sort((a, b) => b - a);
  return valid.length > 0 ? valid : DEFAULT_KID_CONFIG.strings;
}

function sanitizeFrets(raw: unknown): number[] {
  if (!Array.isArray(raw)) return DEFAULT_KID_CONFIG.frets;
  const valid = Array.from(
    new Set(
      raw.filter(
        (f): f is number => typeof f === 'number' && f >= 0 && f <= 5 && Number.isInteger(f)
      )
    )
  ).sort((a, b) => a - b);
  return valid.length > 0 ? valid : DEFAULT_KID_CONFIG.frets;
}

function loadKidConfig(): KidCustomConfig {
  try {
    const raw = localStorage.getItem(CUSTOM_CONFIG_KEY);
    if (!raw) return DEFAULT_KID_CONFIG;
    const parsed = JSON.parse(raw) as Partial<KidCustomConfig>;
    const dropSpeed: DropSpeedPreset =
      parsed.dropSpeed === 'very-slow' ||
      parsed.dropSpeed === 'gentle' ||
      parsed.dropSpeed === 'normal' ||
      parsed.dropSpeed === 'fast'
        ? parsed.dropSpeed
        : DEFAULT_KID_CONFIG.dropSpeed;
    const roundLength: RoundLengthOption =
      parsed.roundLength === 5 ||
      parsed.roundLength === 8 ||
      parsed.roundLength === 10 ||
      parsed.roundLength === 15 ||
      parsed.roundLength === 0
        ? parsed.roundLength
        : DEFAULT_KID_CONFIG.roundLength;
    const heartsMode: HeartsModeOption =
      parsed.heartsMode === 'relaxed' || parsed.heartsMode === 3 || parsed.heartsMode === 5
        ? parsed.heartsMode
        : DEFAULT_KID_CONFIG.heartsMode;
    const blockMode: BlockModeOption =
      parsed.blockMode === 'auto' ||
      parsed.blockMode === 'single' ||
      parsed.blockMode === 'mix' ||
      parsed.blockMode === 'chords'
        ? parsed.blockMode
        : DEFAULT_KID_CONFIG.blockMode;
    const chordSize: ChordSizeOption =
      parsed.chordSize === 2 ||
      parsed.chordSize === 3 ||
      parsed.chordSize === 'full' ||
      parsed.chordSize === 'all'
        ? parsed.chordSize
        : DEFAULT_KID_CONFIG.chordSize;
    const rawDir = (parsed as { fallDirection?: string }).fallDirection;
    const fallDirection: FallDirectionOption =
      rawDir === 'up-to-down' || rawDir === 'high-string-to-low-string'
        ? 'up-to-down'
        : rawDir === 'right-to-left' || rawDir === 'high-fret-to-open'
        ? 'right-to-left'
        : rawDir === 'both'
        ? 'both'
        : DEFAULT_KID_CONFIG.fallDirection;
    const validShapeIds = new Set(CHORD_SHAPES.map((s) => s.id));
    const selectedChordShapeIds = Array.isArray(parsed.selectedChordShapeIds)
      ? Array.from(
          new Set(
            parsed.selectedChordShapeIds.filter(
              (id): id is string => typeof id === 'string' && validShapeIds.has(id)
            )
          )
        )
      : DEFAULT_KID_CONFIG.selectedChordShapeIds;
    const includeSingleNotesWithChords =
      typeof parsed.includeSingleNotesWithChords === 'boolean'
        ? parsed.includeSingleNotesWithChords
        : DEFAULT_KID_CONFIG.includeSingleNotesWithChords;
    const boardRotation: BoardRotationOption =
      parsed.boardRotation === 0 ||
      parsed.boardRotation === 90 ||
      parsed.boardRotation === 180 ||
      parsed.boardRotation === 270
        ? parsed.boardRotation
        : DEFAULT_KID_CONFIG.boardRotation;

    return {
      strings: sanitizeStrings(parsed.strings),
      frets: sanitizeFrets(parsed.frets),
      dropSpeed,
      roundLength,
      heartsMode,
      blockMode,
      chordSize,
      selectedChordShapeIds,
      includeSingleNotesWithChords,
      fallDirection,
      boardRotation,
      alwaysShowGuideBeam:
        typeof parsed.alwaysShowGuideBeam === 'boolean'
          ? parsed.alwaysShowGuideBeam
          : DEFAULT_KID_CONFIG.alwaysShowGuideBeam,
      allowTapAlways:
        typeof parsed.allowTapAlways === 'boolean'
          ? parsed.allowTapAlways
          : DEFAULT_KID_CONFIG.allowTapAlways,
    };
  } catch {
    return DEFAULT_KID_CONFIG;
  }
}

const DEFAULT_SAVE: KidGameSaveData = {
  totalStars: 0,
  bestStreak: 0,
  levels: {
    1: { unlockedStage: 4, bestStarsByStage: {}, totalClears: 0 },
    2: { unlockedStage: 5, bestStarsByStage: {}, totalClears: 0 },
    3: { unlockedStage: 5, bestStarsByStage: {}, totalClears: 0 },
    4: { unlockedStage: 4, bestStarsByStage: {}, totalClears: 0 },
  },
};

function loadSaveData(): KidGameSaveData {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return DEFAULT_SAVE;
    const parsed = JSON.parse(raw) as Partial<KidGameSaveData>;
    return {
      totalStars: typeof parsed.totalStars === 'number' ? parsed.totalStars : 0,
      bestStreak: typeof parsed.bestStreak === 'number' ? parsed.bestStreak : 0,
      levels: {
        1: { ...DEFAULT_SAVE.levels[1], ...(parsed.levels?.[1] ?? {}), unlockedStage: 4 },
        2: { ...DEFAULT_SAVE.levels[2], ...(parsed.levels?.[2] ?? {}), unlockedStage: 5 },
        3: { ...DEFAULT_SAVE.levels[3], ...(parsed.levels?.[3] ?? {}), unlockedStage: 5 },
        4: { ...DEFAULT_SAVE.levels[4], ...(parsed.levels?.[4] ?? {}), unlockedStage: 4 },
      },
    };
  } catch {
    return DEFAULT_SAVE;
  }
}

function resolveFallDirection(option: FallDirectionOption): ActiveFallDirection {
  if (option === 'both') {
    return Math.random() < 0.5 ? 'up-to-down' : 'right-to-left';
  }
  return option;
}

function getEffectiveBoardRotation(
  activeDir: ActiveFallDirection,
  userRotation: BoardRotationOption
): BoardRotationOption {
  const base = activeDir === 'right-to-left' ? 90 : 0;
  return (((base + userRotation) % 360) as BoardRotationOption);
}

function buildCustomStageDef(cfg: KidCustomConfig): StageDefinition {
  const hasChords = cfg.selectedChordShapeIds.length > 0;
  const defaultBlockKind: 'single' | 'chords' | 'mix' = !hasChords
    ? 'single'
    : cfg.includeSingleNotesWithChords
    ? 'mix'
    : 'chords';
  const dirLabel =
    FALL_DIRECTION_OPTIONS.find((o) => o.value === cfg.fallDirection)?.shortLabel ?? 'Up → Down';
  const chordLabel = !hasChords
    ? 'Single notes'
    : cfg.includeSingleNotesWithChords
    ? `Notes + ${cfg.selectedChordShapeIds.length} chord${
        cfg.selectedChordShapeIds.length === 1 ? '' : 's'
      }`
    : `${cfg.selectedChordShapeIds.length} chord shape${
        cfg.selectedChordShapeIds.length === 1 ? '' : 's'
      }`;

  return {
    stage: 0,
    title: 'Fretboard Drop',
    description: `${dirLabel} · ${chordLabel}`,
    strings: [6, 5, 4, 3, 2, 1],
    frets: [0, 1, 2, 3],
    roundLength: cfg.roundLength,
    dropDurationSec: defaultBlockKind === 'chords' ? 7.2 : 5.6,
    defaultBlockKind,
    chordSizes: [2, 3, 'full'],
  };
}

function makeTargetNote(stringNumber: 1 | 2 | 3 | 4 | 5 | 6, fret: number): TargetNote {
  const info = GUITAR_STRINGS.find((gs) => gs.stringNumber === stringNumber)!;
  return {
    stringNumber,
    fret,
    soundingMidi: info.openMidi + fret,
    blockColor: STRING_BLOCK_COLORS[stringNumber],
  };
}

function getTargetKey(target: FretTarget): string {
  return target.notes
    .map((n) => `${n.stringNumber}-${n.fret}`)
    .sort()
    .join('|');
}

function getAllowedChordShapes(_stageDef: StageDefinition, cfg: KidCustomConfig): ChordShape[] {
  if (cfg.selectedChordShapeIds.length === 0) return [];
  const selectedSet = new Set(cfg.selectedChordShapeIds);
  return CHORD_SHAPES.filter((s) => selectedSet.has(s.id));
}

function makeTarget(
  stageDef: StageDefinition,
  cfg: KidCustomConfig,
  prevKey?: string
): FretTarget {
  const fallDir = resolveFallDirection(cfg.fallDirection);
  const selectedShapes = getAllowedChordShapes(stageDef, cfg);
  const spawnChord =
    selectedShapes.length > 0 &&
    (!cfg.includeSingleNotesWithChords || Math.random() < 0.5);

  if (spawnChord) {
    const candidates =
      selectedShapes.length > 1 && prevKey
        ? selectedShapes.filter(
            (sh) =>
              sh.positions
                .map((p) => `${p.stringNumber}-${p.fret}`)
                .sort()
                .join('|') !== prevKey
          )
        : selectedShapes;
    const pick =
      candidates[Math.floor(Math.random() * candidates.length)] ?? selectedShapes[0];
    const notes = pick.positions
      .map((p) => makeTargetNote(p.stringNumber, p.fret))
      .sort((a, b) => b.stringNumber - a.stringNumber); // S6 → S1

    return {
      id: `chd-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      notes,
      isChord: notes.length > 1,
      shapeLabel: pick.label,
      accentColor: notes.length > 1 ? CHORD_BAR_COLOR : notes[0].blockColor,
      fallDir,
    };
  }

  // Single-note drop
  const pool: Array<{ stringNumber: 1 | 2 | 3 | 4 | 5 | 6; fret: number }> = [];
  for (const s of stageDef.strings) {
    for (const f of stageDef.frets) {
      pool.push({ stringNumber: s, fret: f });
    }
  }
  const candidates =
    pool.length > 1 && prevKey
      ? pool.filter((p) => `${p.stringNumber}-${p.fret}` !== prevKey)
      : pool;
  const pick = candidates[Math.floor(Math.random() * candidates.length)];
  const note = makeTargetNote(pick.stringNumber, pick.fret);

  return {
    id: `blk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    notes: [note],
    isChord: false,
    accentColor: note.blockColor,
    fallDir,
  };
}

function findBestPosForMidiOnStage(
  soundingMidi: number,
  stageDef: StageDefinition
): { stringNumber: 1 | 2 | 3 | 4 | 5 | 6; fret: number } | null {
  for (const sNum of stageDef.strings) {
    const info = GUITAR_STRINGS.find((gs) => gs.stringNumber === sNum);
    if (!info) continue;
    const fret = soundingMidi - info.openMidi;
    if (stageDef.frets.includes(fret)) {
      return { stringNumber: sNum, fret };
    }
  }
  for (const info of GUITAR_STRINGS) {
    const fret = soundingMidi - info.openMidi;
    if (fret >= 0 && fret <= 5) {
      return { stringNumber: info.stringNumber, fret };
    }
  }
  return null;
}

// ---------------------------------------------------------------------------
// Vertical Fretboard Arena Geometry
// Falling strictly from HIGHER FRETS (top) -> LOWER FRETS -> NUT -> OPEN (bottom)
// Columns left -> right: S6 (thick low E) -> S1 (thin high e)
// ---------------------------------------------------------------------------
const BOARD_W = 820;
const BOARD_H = 568;
const BOARD_LEFT = 104;
const BOARD_RIGHT = 776;
const WELL_W = BOARD_RIGHT - BOARD_LEFT; // 672
const COL_W = WELL_W / 6; // 112 per string lane

const DROP_TOP_Y = 20;
const FRETBOARD_TOP_Y = 128; // Top edge of Fret 5
const FRET_ROW_H = 54;
const NUT_Y = FRETBOARD_TOP_Y + 5 * FRET_ROW_H; // 398
const NUT_H = 10;
const OPEN_TOP_Y = NUT_Y + NUT_H; // 408
const OPEN_BOTTOM_Y = OPEN_TOP_Y + FRET_ROW_H; // 462
const STRING_BADGE_Y = 470;
const STONE_TRAY_BOTTOM_Y = 556;

const HIT_BURST_SEC = 0.58;
const MISS_SEC = 0.68;

function getStringColIndex(stringNumber: 1 | 2 | 3 | 4 | 5 | 6): number {
  // 6 -> 0 (leftmost), 1 -> 5 (rightmost)
  return 6 - stringNumber;
}

function getStringColX(stringNumber: 1 | 2 | 3 | 4 | 5 | 6): number {
  return BOARD_LEFT + getStringColIndex(stringNumber) * COL_W;
}

function getStringCenterX(stringNumber: 1 | 2 | 3 | 4 | 5 | 6): number {
  return BOARD_LEFT + (getStringColIndex(stringNumber) + 0.5) * COL_W;
}

function getFretTopY(fret: number): number {
  if (fret === 0) return OPEN_TOP_Y;
  // Fret 5 -> row 0 (top), Fret 1 -> row 4 (just above Nut)
  const rowIdx = 5 - Math.max(1, Math.min(5, fret));
  return FRETBOARD_TOP_Y + rowIdx * FRET_ROW_H;
}

function getFretCenterY(fret: number): number {
  return getFretTopY(fret) + FRET_ROW_H / 2;
}

// ---------------------------------------------------------------------------
// Horizontal Fretboard Arena Geometry
// Falling strictly from HIGH STRING (S1 top) -> LOW STRING (S6 bottom)
// Columns left -> right: OPEN, FRET 1, FRET 2, FRET 3, FRET 4, FRET 5
// ---------------------------------------------------------------------------
const H_BOARD_W = 860;
const H_BOARD_H = 516;
const H_WELL_LEFT = 82;
const H_WELL_RIGHT = 834;
const H_WELL_W = H_WELL_RIGHT - H_WELL_LEFT; // 752
const H_COL_W = H_WELL_W / 6; // ~125.33 per fret lane
const H_DROP_TOP_Y = 22;
const H_FRETBOARD_TOP_Y = 178;
const H_STRING_GAP = 46;
const H_FIRST_STRING_Y = 214; // S1 top -> S6 bottom (444)
const H_FRETBOARD_BOTTOM_Y = 468;
const H_NUT_W = 9;
const H_STRING_ORDER_Y: Array<1 | 2 | 3 | 4 | 5 | 6> = [1, 2, 3, 4, 5, 6];

function getHorizontalFretColX(fret: number): number {
  return H_WELL_LEFT + Math.max(0, Math.min(5, fret)) * H_COL_W;
}

function getHorizontalFretCenterX(fret: number): number {
  return getHorizontalFretColX(fret) + H_COL_W / 2;
}

function getHorizontalStringY(stringNumber: 1 | 2 | 3 | 4 | 5 | 6): number {
  // 1 -> top (214), 6 -> bottom (444)
  return H_FIRST_STRING_Y + (stringNumber - 1) * H_STRING_GAP;
}

function getBoardPoint(
  stringNumber: 1 | 2 | 3 | 4 | 5 | 6,
  fret: number,
  direction: ActiveFallDirection
): { cx: number; cy: number } {
  if (direction === 'up-to-down') {
    return {
      cx: getHorizontalFretCenterX(fret),
      cy: getHorizontalStringY(stringNumber),
    };
  }
  return {
    cx: getStringCenterX(stringNumber),
    cy: getFretCenterY(fret),
  };
}

function getShapeDropOffsetY(
  notes: TargetNote[],
  fallProgress: number,
  direction: ActiveFallDirection
): number {
  if (notes.length === 0) return 0;
  const lowestTargetY = Math.max(
    ...notes.map((n) => getBoardPoint(n.stringNumber, n.fret, direction).cy)
  );
  return (1 - Math.min(1, fallProgress)) * (lowestTargetY - 48);
}

function makeParticles(cx: number, cy: number, color: string, count = 12): BurstParticle[] {
  return Array.from({ length: count }, (_, i) => {
    const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
    const speed = 80 + Math.random() * 145;
    return {
      x: cx,
      y: cy,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 35,
      size: 6 + Math.random() * 6,
      color: i % 3 === 0 ? '#FFFFFF' : i % 3 === 1 ? '#FDE68A' : color,
      life: 1,
    };
  });
}

const INITIAL_DROP_STATE: DropRenderState = {
  phase: 'WAITING_MIC',
  fallProgress: 0,
  hitProgress: 0,
  missProgress: 0,
  pulsePhase: 0,
  particles: [],
};

function getRotatedSvgViewport(
  baseW: number,
  baseH: number,
  rotation: BoardRotationOption
): {
  viewBox: string;
  width: number;
  height: number;
  transform?: string;
  isQuarterTurn: boolean;
} {
  if (rotation === 90) {
    return {
      viewBox: `0 0 ${baseH} ${baseW}`,
      width: baseH,
      height: baseW,
      transform: `translate(${baseH}, 0) rotate(90)`,
      isQuarterTurn: true,
    };
  }
  if (rotation === 180) {
    return {
      viewBox: `0 0 ${baseW} ${baseH}`,
      width: baseW,
      height: baseH,
      transform: `translate(${baseW}, ${baseH}) rotate(180)`,
      isQuarterTurn: false,
    };
  }
  if (rotation === 270) {
    return {
      viewBox: `0 0 ${baseH} ${baseW}`,
      width: baseH,
      height: baseW,
      transform: `translate(0, ${baseW}) rotate(270)`,
      isQuarterTurn: true,
    };
  }
  return {
    viewBox: `0 0 ${baseW} ${baseH}`,
    width: baseW,
    height: baseH,
    transform: undefined,
    isQuarterTurn: false,
  };
}

function getUprightTextTransform(
  x: number,
  y: number,
  rotation: BoardRotationOption
): string | undefined {
  return rotation === 0 ? undefined : `rotate(${-rotation}, ${x}, ${y})`;
}

// Compact visual chord-shape diagram card (zero note/chord letter names!)
const ChordShapeMiniCard: React.FC<{
  shape: ChordShape;
  selected: boolean;
  onToggle: (id: string) => void;
}> = ({ shape, selected, onToggle }) => {
  const sx = (s: number) => 10 + (6 - s) * 9.6;
  const fy = (f: number) => (f === 0 ? 11 : 19 + (f - 1) * 14 + 7);
  const posSet = new Set(shape.positions.map((p) => `${p.stringNumber}-${p.fret}`));

  return (
    <button
      type="button"
      onClick={() => onToggle(shape.id)}
      aria-pressed={selected}
      className={`group relative flex flex-col items-center gap-1.5 rounded-xl border p-2.5 text-center transition-colors cursor-pointer ${
        selected
          ? 'border-[#7C3AED] bg-[var(--cn-accent-2-soft)] shadow-sm'
          : 'border-[var(--cn-border)] bg-[var(--cn-surface-soft)] hover:border-[#7C3AED]/60 hover:bg-[var(--cn-surface)]'
      }`}
    >
      <span
        className={`absolute top-1.5 right-1.5 flex items-center justify-center w-4 h-4 rounded-full border transition-colors ${
          selected
            ? 'border-[#7C3AED] bg-[#7C3AED] text-white'
            : 'border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-transparent group-hover:border-[var(--cn-ink-subtle)]'
        }`}
        aria-hidden="true"
      >
        <Check className="w-2.5 h-2.5" strokeWidth={3} />
      </span>

      <svg viewBox="0 0 68 68" className="w-14 h-14 block" aria-hidden="true">
        {/* Fretboard body */}
        <rect x="8" y="18" width="52" height="44" rx="2.5" fill="#2A1E17" />
        {/* Thick ivory nut */}
        <rect x="7" y="16" width="54" height="3.2" rx="1" fill="#EFECE6" />
        {/* Fret wires 1..3 */}
        {[1, 2].map((row) => (
          <line
            key={row}
            x1="8"
            y1={19 + row * 14}
            x2="60"
            y2={19 + row * 14}
            stroke="#8C7E71"
            strokeWidth="0.9"
          />
        ))}
        {/* Vertical strings S6..S1 */}
        {[6, 5, 4, 3, 2, 1].map((s) => (
          <line
            key={s}
            x1={sx(s)}
            y1="18"
            x2={sx(s)}
            y2="62"
            stroke={s >= 4 ? '#C2B19B' : '#DFD9CF'}
            strokeWidth={0.6 + (s - 1) * 0.14}
            opacity={0.75}
          />
        ))}
        {/* Muted/unused strings vs active dots */}
        {shape.positions.map((p) => {
          const isOpen = p.fret === 0;
          return (
            <circle
              key={`${p.stringNumber}-${p.fret}`}
              cx={sx(p.stringNumber)}
              cy={fy(p.fret)}
              r={isOpen ? 3.2 : 4}
              fill={isOpen ? '#FFFFFF' : STRING_BLOCK_COLORS[p.stringNumber]}
              stroke={isOpen ? STRING_BLOCK_COLORS[p.stringNumber] : '#FFFFFF'}
              strokeWidth={isOpen ? 1.8 : 1.1}
            />
          );
        })}
        {[6, 5, 4, 3, 2, 1].map((s) => {
          const used = shape.positions.some((p) => p.stringNumber === s);
          if (used || posSet.size === 0) return null;
          return (
            <text
              key={`x-${s}`}
              x={sx(s)}
              y={13}
              textAnchor="middle"
              fontSize="7"
              fontWeight="700"
              fill="#A8A29E"
            >
              ×
            </text>
          );
        })}
      </svg>

      <span className="text-[11px] font-medium leading-tight text-[var(--cn-ink)] line-clamp-2">
        {shape.label}
      </span>
    </button>
  );
};

// Mini-Fretboard Preview matching active falling orientation & board rotation (ZERO note names!)
const NextPieceMiniFretboard: React.FC<{
  target: FretTarget | null;
  fallDirection: ActiveFallDirection;
  boardRotation: BoardRotationOption;
}> = ({ target, fallDirection, boardRotation }) => {
  const miniRot = boardRotation === 0 ? undefined : `rotate(${boardRotation}, 42, 42)`;

  if (fallDirection === 'up-to-down') {
    const miniX = (f: number) => (f === 0 ? 10 : 21 + (f - 1) * 13);
    const miniY = (s: number) => 12 + (s - 1) * 11.5;

    return (
      <div className="rounded-xl border border-[#3E2C22] bg-[#241913] px-2.5 py-2 flex flex-col items-center gap-1 shrink-0">
        <span className="text-[10px] font-mono font-semibold tracking-wider text-[#C8B8A3] uppercase">
          Next
        </span>
        <svg viewBox="0 0 84 84" className="w-[62px] h-[62px] block" aria-hidden="true">
          <g transform={miniRot}>
            <rect x="16" y="7" width="64" height="69" rx="4" fill="#32231B" stroke="#5A4234" strokeWidth="1" />
            {/* Ivory nut */}
            <rect x="15" y="7" width="3" height="69" rx="1" fill="#EFECE6" />
            {/* Fret wires */}
            {[1, 2, 3, 4].map((col) => (
              <line
                key={col}
                x1={16 + col * 12.8}
                y1="7"
                x2={16 + col * 12.8}
                y2="76"
                stroke="#8C7E71"
                strokeWidth="0.9"
              />
            ))}
            {/* Horizontal Strings S1..S6 */}
            {[1, 2, 3, 4, 5, 6].map((s) => (
              <line
                key={s}
                x1="4"
                y1={miniY(s)}
                x2="80"
                y2={miniY(s)}
                stroke={s >= 4 ? '#C2B19B' : '#DFD9CF'}
                strokeWidth={0.7 + (s - 1) * 0.16}
                opacity={0.7}
              />
            ))}
            {target && target.isChord && target.notes.length > 1 && (
              <polyline
                fill="none"
                stroke={CHORD_BAR_COLOR}
                strokeWidth={2.2}
                strokeOpacity={0.85}
                points={target.notes
                  .map((n) => `${miniX(n.fret)},${miniY(n.stringNumber)}`)
                  .join(' ')}
              />
            )}
            {target &&
              target.notes.map((n) => (
                <circle
                  key={`${n.stringNumber}-${n.fret}`}
                  cx={miniX(n.fret)}
                  cy={miniY(n.stringNumber)}
                  r={3.8}
                  fill={n.blockColor}
                  stroke="#FFFFFF"
                  strokeWidth={1.1}
                />
              ))}
          </g>
        </svg>
      </div>
    );
  }

  const miniX = (s: number) => 12 + (6 - s) * 12;
  const miniY = (f: number) => (f === 0 ? 74 : 11 + (5 - f) * 11.5);

  return (
    <div className="rounded-xl border border-[#3E2C22] bg-[#241913] px-2.5 py-2 flex flex-col items-center gap-1 shrink-0">
      <span className="text-[10px] font-mono font-semibold tracking-wider text-[#C8B8A3] uppercase">
        Next
      </span>
      <svg viewBox="0 0 84 84" className="w-[62px] h-[62px] block" aria-hidden="true">
        <g transform={miniRot}>
          <rect x="5" y="5" width="74" height="60" rx="4" fill="#32231B" stroke="#5A4234" strokeWidth="1" />
          {/* Fret wires */}
          {[1, 2, 3, 4].map((row) => (
            <line key={row} x1="5" y1={5 + row * 12} x2="79" y2={5 + row * 12} stroke="#8C7E71" strokeWidth="0.9" />
          ))}
          {/* Ivory nut */}
          <rect x="5" y="65" width="74" height="3" rx="1" fill="#EFECE6" />
          {/* Strings S6..S1 */}
          {[6, 5, 4, 3, 2, 1].map((s) => (
            <line
              key={s}
              x1={miniX(s)}
              y1="5"
              x2={miniX(s)}
              y2="79"
              stroke={s >= 4 ? '#C2B19B' : '#DFD9CF'}
              strokeWidth={0.7 + (s - 1) * 0.16}
              opacity={0.7}
            />
          ))}
          {target && target.isChord && target.notes.length > 1 && (
            <polyline
              fill="none"
              stroke={CHORD_BAR_COLOR}
              strokeWidth={2.2}
              strokeOpacity={0.85}
              points={target.notes.map((n) => `${miniX(n.stringNumber)},${miniY(n.fret)}`).join(' ')}
            />
          )}
          {target &&
            target.notes.map((n) => (
              <circle
                key={`${n.stringNumber}-${n.fret}`}
                cx={miniX(n.stringNumber)}
                cy={miniY(n.fret)}
                r={3.8}
                fill={n.blockColor}
                stroke="#FFFFFF"
                strokeWidth={1.1}
              />
            ))}
        </g>
      </svg>
    </div>
  );
};

export const GuitarKidsGame: React.FC<GuitarKidsGameProps> = ({
  micActive,
  micError,
  micPermission,
  latestPitch,
  onStartMic,
  onStopMic,
  onRegisterMicHandler,
  onRegisterSpectrumHandler,
  effectiveRmsThreshold = 0.015,
  onBackToPractice,
}) => {
  const rmsThresholdRef = useRef(effectiveRmsThreshold);
  useEffect(() => {
    rmsThresholdRef.current = effectiveRmsThreshold;
  }, [effectiveRmsThreshold]);
  const [saveData, setSaveData] = useState<KidGameSaveData>(loadSaveData);
  const [kidConfig, setKidConfig] = useState<KidCustomConfig>(loadKidConfig);
  const [isCustomMode, setIsCustomMode] = useState<boolean>(false);
  const [screen, setScreen] = useState<GameScreenState>('TITLE_MENU');
  const [activeLevel, setActiveLevel] = useState<GameLevelId>(1);
  const [activeStageNum, setActiveStageNum] = useState<number>(1);
  const [currentTarget, setCurrentTarget] = useState<FretTarget | null>(null);
  const [nextTarget, setNextTarget] = useState<FretTarget | null>(null);
  const [clearedCount, setClearedCount] = useState<number>(0);
  const [score, setScore] = useState<number>(0);
  const [hearts, setHearts] = useState<number>(3);
  const [missesCount, setMissesCount] = useState<number>(0);
  const [streak, setStreak] = useState<number>(0);
  const [showGuidePulse, setShowGuidePulse] = useState<boolean>(kidConfig.alwaysShowGuideBeam);
  const [roundStars, setRoundStars] = useState<number>(0);
  const [awaitingMic, setAwaitingMic] = useState<boolean>(false);
  const [allowTapHit, setAllowTapHit] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const boardContainerRef = useRef<HTMLElement | null>(null);
  const [stackedStones, setStackedStones] = useState<StackedStone[]>([]);
  const [chordMatchedMidis, setChordMatchedMidis] = useState<number[]>([]);
  const [chordStrengthByMidi, setChordStrengthByMidi] = useState<Record<number, number>>({});
  const [tapLatchedKeys, setTapLatchedKeys] = useState<string[]>([]);
  const [wrongFlash, setWrongFlash] = useState<{
    stringNumber: 1 | 2 | 3 | 4 | 5 | 6;
    fret: number;
    until: number;
  } | null>(null);
  const [lastHitPopup, setLastHitPopup] = useState<{
    x: number;
    y: number;
    label: string;
    points: number;
  } | null>(null);
  const [dropState, setDropState] = useState<DropRenderState>(INITIAL_DROP_STATE);
  const [statusLine, setStatusLine] = useState<{
    kind: 'ready' | 'hit' | 'miss' | 'wrong';
    text: string;
  }>({
    kind: 'ready',
    text: 'Play each glowing dot or strum chords together before the blocks land!',
  });

  const simRef = useRef<{
    phase: DropPhase;
    fallProgress: number;
    dropDurationSec: number;
    hitTimer: number;
    missTimer: number;
    pulsePhase: number;
    particles: BurstParticle[];
  }>({
    phase: 'WAITING_MIC',
    fallProgress: 0,
    dropDurationSec: 5.2,
    hitTimer: 0,
    missTimer: 0,
    pulsePhase: 0,
    particles: [],
  });

  const screenRef = useRef(screen);
  const isCustomModeRef = useRef(isCustomMode);
  const kidConfigRef = useRef(kidConfig);
  const activeLevelRef = useRef(activeLevel);
  const activeStageNumRef = useRef(activeStageNum);
  const clearedCountRef = useRef(clearedCount);
  const scoreRef = useRef(score);
  const heartsRef = useRef(hearts);
  const missesCountRef = useRef(missesCount);
  const streakRef = useRef(streak);
  const currentTargetRef = useRef(currentTarget);
  const nextTargetRef = useRef(nextTarget);
  const awaitingMicRef = useRef(awaitingMic);
  const micActiveRef = useRef(micActive);
  const allowTapHitRef = useRef(allowTapHit);
  const stackedStonesRef = useRef(stackedStones);
  const tapLatchedKeysRef = useRef<string[]>([]);

  const micHoldRef = useRef<{ midi: number; startedAt: number } | null>(null);
  const chordNoteLastSeenRef = useRef<Record<number, number>>({});
  const chordHoldStartedRef = useRef<number | null>(null);
  const lastChordUiUpdateRef = useRef<number>(0);
  const wrongFlashAtRef = useRef<number>(0);
  const micCooldownUntilRef = useRef<number>(0);

  useEffect(() => { screenRef.current = screen; }, [screen]);
  useEffect(() => { isCustomModeRef.current = isCustomMode; }, [isCustomMode]);
  useEffect(() => { kidConfigRef.current = kidConfig; }, [kidConfig]);
  useEffect(() => { activeLevelRef.current = activeLevel; }, [activeLevel]);
  useEffect(() => { activeStageNumRef.current = activeStageNum; }, [activeStageNum]);
  useEffect(() => { clearedCountRef.current = clearedCount; }, [clearedCount]);
  useEffect(() => { scoreRef.current = score; }, [score]);
  useEffect(() => { heartsRef.current = hearts; }, [hearts]);
  useEffect(() => { missesCountRef.current = missesCount; }, [missesCount]);
  useEffect(() => { streakRef.current = streak; }, [streak]);
  useEffect(() => { currentTargetRef.current = currentTarget; }, [currentTarget]);
  useEffect(() => { nextTargetRef.current = nextTarget; }, [nextTarget]);
  useEffect(() => { awaitingMicRef.current = awaitingMic; }, [awaitingMic]);
  useEffect(() => { micActiveRef.current = micActive; }, [micActive]);
  useEffect(() => { allowTapHitRef.current = allowTapHit; }, [allowTapHit]);
  useEffect(() => { stackedStonesRef.current = stackedStones; }, [stackedStones]);
  useEffect(() => { tapLatchedKeysRef.current = tapLatchedKeys; }, [tapLatchedKeys]);

  const stageList = LEVEL_STAGES[activeLevel];
  const activeStageDef = useMemo(
    () =>
      isCustomMode
        ? buildCustomStageDef(kidConfig)
        : stageList.find((s) => s.stage === activeStageNum) ?? stageList[0],
    [isCustomMode, kidConfig, stageList, activeStageNum]
  );

  const getActiveDefFromRefs = useCallback((): StageDefinition => {
    if (isCustomModeRef.current) {
      return buildCustomStageDef(kidConfigRef.current);
    }
    const defs = LEVEL_STAGES[activeLevelRef.current];
    return defs.find((d) => d.stage === activeStageNumRef.current) ?? defs[0];
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(saveData));
    } catch {
      // ignore storage errors
    }
  }, [saveData]);

  useEffect(() => {
    try {
      localStorage.setItem(CUSTOM_CONFIG_KEY, JSON.stringify(kidConfig));
    } catch {
      // ignore storage errors
    }
  }, [kidConfig]);

  useEffect(() => {
    return () => {
      onRegisterMicHandler(null);
      onRegisterSpectrumHandler(null);
    };
  }, [onRegisterMicHandler, onRegisterSpectrumHandler]);

  const toggleCustomString = useCallback((sNum: 1 | 2 | 3 | 4 | 5 | 6) => {
    setKidConfig((prev) => {
      const exists = prev.strings.includes(sNum);
      if (exists && prev.strings.length === 1) return prev;
      const next = exists
        ? prev.strings.filter((s) => s !== sNum)
        : [...prev.strings, sNum].sort((a, b) => b - a);
      return { ...prev, strings: next };
    });
  }, []);

  const toggleCustomFret = useCallback((fret: number) => {
    setKidConfig((prev) => {
      const exists = prev.frets.includes(fret);
      if (exists && prev.frets.length === 1) return prev;
      const next = exists
        ? prev.frets.filter((f) => f !== fret)
        : [...prev.frets, fret].sort((a, b) => a - b);
      return { ...prev, frets: next };
    });
  }, []);

  const playTargetPreview = useCallback((target: FretTarget) => {
    if (target.isChord && target.notes.length > 1) {
      guitarSynth.playChord(
        target.notes.map((n) => n.soundingMidi),
        1.5,
        0.24,
        34
      );
    } else if (target.notes[0]) {
      guitarSynth.playMidi(target.notes[0].soundingMidi, 0.9, 0.24);
    }
  }, []);

  const spawnNextBlock = useCallback(
    (def: StageDefinition, queued: FretTarget | null, waitForMic = false) => {
      const chosen = queued ?? makeTarget(def, kidConfigRef.current);
      const prevKey = getTargetKey(chosen);
      const upcoming = makeTarget(def, kidConfigRef.current, prevKey);
      const speedMul = DROP_SPEED_MULTIPLIERS[kidConfigRef.current.dropSpeed];
      const baseSec = chosen.isChord
        ? Math.max(def.dropDurationSec, 6.4 + chosen.notes.length * 0.22)
        : def.dropDurationSec;
      const nextPhase: DropPhase = waitForMic ? 'WAITING_MIC' : 'FALLING';

      simRef.current.phase = nextPhase;
      simRef.current.fallProgress = 0;
      simRef.current.dropDurationSec = baseSec * speedMul;
      simRef.current.hitTimer = 0;
      simRef.current.missTimer = 0;
      simRef.current.particles = [];

      chordNoteLastSeenRef.current = {};
      chordHoldStartedRef.current = null;
      tapLatchedKeysRef.current = [];
      setChordMatchedMidis([]);
      setChordStrengthByMidi({});
      setTapLatchedKeys([]);

      currentTargetRef.current = chosen;
      nextTargetRef.current = upcoming;
      setCurrentTarget(chosen);
      setNextTarget(upcoming);
      setShowGuidePulse(kidConfigRef.current.alwaysShowGuideBeam);
      setDropState((prev) => ({
        ...prev,
        phase: nextPhase,
        fallProgress: 0,
        hitProgress: 0,
        missProgress: 0,
        particles: [],
      }));
      return chosen;
    },
    []
  );

  const launchRound = useCallback(
    async (def: StageDefinition, customFlag: boolean, level: GameLevelId, stageNum: number) => {
      const maxHearts =
        kidConfigRef.current.heartsMode === 'relaxed' ? 3 : kidConfigRef.current.heartsMode;

      setIsCustomMode(customFlag);
      isCustomModeRef.current = customFlag;
      setActiveLevel(level);
      activeLevelRef.current = level;
      setActiveStageNum(stageNum);
      activeStageNumRef.current = stageNum;
      setClearedCount(0);
      clearedCountRef.current = 0;
      setScore(0);
      scoreRef.current = 0;
      setHearts(maxHearts);
      heartsRef.current = maxHearts;
      setMissesCount(0);
      missesCountRef.current = 0;
      setStreak(0);
      streakRef.current = 0;
      setStackedStones([]);
      stackedStonesRef.current = [];
      setWrongFlash(null);
      setLastHitPopup(null);
      micHoldRef.current = null;
      micCooldownUntilRef.current = performance.now() + 260;

      const needsMicStart =
        !micActiveRef.current &&
        micPermission !== 'denied' &&
        micPermission !== 'unsupported';

      const first = spawnNextBlock(def, null, needsMicStart);
      setScreen('PLAYING');
      screenRef.current = 'PLAYING';

      if (needsMicStart) {
        setAwaitingMic(true);
        awaitingMicRef.current = true;
        setStatusLine({
          kind: 'ready',
          text: 'Allow microphone access to shatter falling notes & chords with your real guitar!',
        });
        const ok = await onStartMic();
        setAwaitingMic(false);
        awaitingMicRef.current = false;

        if (screenRef.current === 'PLAYING') {
          if (ok) {
            simRef.current.phase = 'FALLING';
            setStatusLine({
              kind: 'ready',
              text: first.isChord
                ? `Chord dropping (${first.notes.length} strings)! Strum all glowing strings together!`
                : 'Mic active! Play the glowing string & fret before it drops!',
            });
            playTargetPreview(first);
          } else {
            simRef.current.phase = 'WAITING_MIC';
            setAllowTapHit(true);
            setStatusLine({
              kind: 'miss',
              text: 'Mic blocked — fix mic access above, or tap directly on the fretboard dots to shatter blocks.',
            });
          }
        }
      } else {
        if (!micActiveRef.current && (micPermission === 'denied' || micPermission === 'unsupported')) {
          setAllowTapHit(true);
          simRef.current.phase = 'FALLING';
          setStatusLine({
            kind: 'ready',
            text: first.isChord
              ? 'Tap every glowing dot in the chord shape to shatter it!'
              : 'Tap the glowing dot on the fretboard to shatter each block!',
          });
        } else {
          simRef.current.phase = 'FALLING';
          setStatusLine({
            kind: 'ready',
            text: first.isChord
              ? `Chord dropping (${first.notes.length} strings)! Strum all glowing strings together!`
              : 'Mic active! Match the falling block on your guitar!',
          });
        }
        window.setTimeout(() => playTargetPreview(first), 110);
      }
    },
    [micPermission, onStartMic, spawnNextBlock, playTargetPreview]
  );

  const startStageRound = useCallback(
    async (level: GameLevelId, stageNum: number) => {
      const defs = LEVEL_STAGES[level];
      const def = defs.find((d) => d.stage === stageNum) ?? defs[0];
      await launchRound(def, false, level, def.stage);
    },
    [launchRound]
  );

  const startCustomRound = useCallback(async () => {
    const def = buildCustomStageDef(kidConfigRef.current);
    await launchRound(def, true, activeLevelRef.current, 1);
  }, [launchRound]);

  const completeStageVictory = useCallback((finalMisses: number, finalStreak: number) => {
    const customFlag = isCustomModeRef.current;
    const lvl = activeLevelRef.current;
    const stg = activeStageNumRef.current;
    const stars = finalMisses === 0 ? 3 : finalMisses === 1 ? 2 : 1;
    setRoundStars(stars);

    setSaveData((prev) => {
      if (customFlag) {
        return {
          ...prev,
          bestStreak: Math.max(prev.bestStreak, finalStreak),
        };
      }
      const curLevel = prev.levels[lvl];
      const prevBest = curLevel.bestStarsByStage[stg] ?? 0;
      const starDelta = Math.max(0, stars - prevBest);
      return {
        totalStars: prev.totalStars + starDelta,
        bestStreak: Math.max(prev.bestStreak, finalStreak),
        levels: {
          ...prev.levels,
          [lvl]: {
            ...curLevel,
            bestStarsByStage: {
              ...curLevel.bestStarsByStage,
              [stg]: Math.max(prevBest, stars),
            },
            totalClears: curLevel.totalClears + 1,
          },
        },
      };
    });

    setScreen('ROUND_SUMMARY');
    screenRef.current = 'ROUND_SUMMARY';
  }, []);

  const triggerHit = useCallback(() => {
    const tgt = currentTargetRef.current;
    if (!tgt || screenRef.current !== 'PLAYING' || simRef.current.phase !== 'FALLING') return;

    micCooldownUntilRef.current = performance.now() + 620;
    micHoldRef.current = null;
    chordNoteLastSeenRef.current = {};
    chordHoldStartedRef.current = null;
    tapLatchedKeysRef.current = [];
    setTapLatchedKeys([]);
    setChordMatchedMidis(tgt.notes.map((n) => n.soundingMidi));

    const dir: ActiveFallDirection =
      tgt.fallDir ?? resolveFallDirection(kidConfigRef.current.fallDirection);
    const offsetUp = getShapeDropOffsetY(tgt.notes, simRef.current.fallProgress, dir);

    // Burst particles from EVERY note in the single block or chord!
    const allParticles: BurstParticle[] = [];
    const perNoteCount = tgt.isChord ? 8 : 14;
    for (const n of tgt.notes) {
      const pt = getBoardPoint(n.stringNumber, n.fret, dir);
      allParticles.push(...makeParticles(pt.cx, pt.cy - offsetUp, n.blockColor, perNoteCount));
    }

    simRef.current.phase = 'HIT_BURST';
    simRef.current.hitTimer = 0;
    simRef.current.particles = allParticles;

    const nextStreak = streakRef.current + 1;
    streakRef.current = nextStreak;
    setStreak(nextStreak);

    const speedBonus = Math.round((1 - simRef.current.fallProgress) * 60);
    const chordBonus = tgt.isChord ? tgt.notes.length * 35 : 0;
    const pts = 100 + chordBonus + speedBonus + Math.min(100, (nextStreak - 1) * 20);
    const nextScore = scoreRef.current + pts;
    scoreRef.current = nextScore;
    setScore(nextScore);

    // Clear one stacked stone from each hit lane (string in vertical mode, fret in horizontal mode)
    const hitStrings = new Set(tgt.notes.map((n) => n.stringNumber));
    const hitFrets = new Set(tgt.notes.map((n) => n.fret));
    if (
      stackedStonesRef.current.some((st) =>
        dir === 'up-to-down'
          ? hitFrets.has(st.fret)
          : hitStrings.has(st.stringNumber)
      )
    ) {
      setStackedStones((prev) => {
        const remaining = [...prev];
        if (dir === 'up-to-down') {
          hitFrets.forEach((f) => {
            const idx = remaining.findIndex((st) => st.fret === f);
            if (idx !== -1) remaining.splice(idx, 1);
          });
        } else {
          hitStrings.forEach((sNum) => {
            const idx = remaining.findIndex((st) => st.stringNumber === sNum);
            if (idx !== -1) remaining.splice(idx, 1);
          });
        }
        return remaining;
      });
    }

    const avgX =
      tgt.notes.reduce(
        (sum, n) => sum + getBoardPoint(n.stringNumber, n.fret, dir).cx,
        0
      ) / tgt.notes.length;
    const avgY =
      tgt.notes.reduce(
        (sum, n) => sum + (getBoardPoint(n.stringNumber, n.fret, dir).cy - offsetUp),
        0
      ) / tgt.notes.length;

    setLastHitPopup({
      x: avgX,
      y: Math.max(54, avgY - 16),
      label: tgt.isChord
        ? nextStreak >= 3
          ? `CHORD ×${nextStreak}`
          : 'CHORD HIT!'
        : nextStreak >= 3
        ? `COMBO ×${nextStreak}`
        : 'HIT!',
      points: pts,
    });

    setSaveData((prev) => ({
      ...prev,
      bestStreak: Math.max(prev.bestStreak, nextStreak),
    }));

    setStatusLine({
      kind: 'hit',
      text: tgt.isChord
        ? `Chord shattered! All ${tgt.notes.length} strings hit together! +${pts}`
        : `Direct hit on String ${tgt.notes[0].stringNumber}${
            tgt.notes[0].fret === 0 ? ' (Open)' : ` · Fret ${tgt.notes[0].fret}`
          }! +${pts}`,
    });
  }, []);

  const handleHearTarget = useCallback(() => {
    if (!currentTarget) return;
    playTargetPreview(currentTarget);
  }, [currentTarget, playTargetPreview]);

  // 60fps Vertical Fretboard Drop Loop
  useEffect(() => {
    if (screen !== 'PLAYING') return;

    let rafId = 0;
    let lastTs = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;

      const sim = simRef.current;
      sim.pulsePhase += dt * 5.2;

      const stageDef = getActiveDefFromRefs();
      const isRelaxed = kidConfigRef.current.heartsMode === 'relaxed';

      if (
        sim.phase === 'WAITING_MIC' &&
        (micActiveRef.current || allowTapHitRef.current || kidConfigRef.current.allowTapAlways) &&
        !awaitingMicRef.current
      ) {
        sim.phase = 'FALLING';
      }

      if (sim.phase === 'WAITING_MIC') {
        setDropState({
          phase: 'WAITING_MIC',
          fallProgress: 0,
          hitProgress: 0,
          missProgress: 0,
          pulsePhase: sim.pulsePhase,
          particles: [],
        });
      } else if (sim.phase === 'FALLING') {
        sim.fallProgress += dt / Math.max(1.2, sim.dropDurationSec);

        if (sim.fallProgress >= 1) {
          sim.fallProgress = 1;
          sim.phase = 'MISSED';
          sim.missTimer = 0;

          const tgt = currentTargetRef.current;
          if (tgt) {
            const dropCol = tgt.notes[0].stringNumber;
            const dropFret = tgt.notes[0].fret;
            const activeDir: ActiveFallDirection =
              tgt.fallDir ?? resolveFallDirection(kidConfigRef.current.fallDirection);
            const isHorizontal = activeDir === 'up-to-down';
            setStackedStones((prev) => {
              const colMatch = (st: StackedStone) =>
                isHorizontal ? st.fret === dropFret : st.stringNumber === dropCol;
              const colStones = prev.filter(colMatch);
              const cap = isRelaxed ? 2 : 3;
              const base =
                colStones.length >= cap
                  ? prev
                      .filter((st) => st.id !== colStones[0].id)
                      .map((st) =>
                        colMatch(st)
                          ? { ...st, rowFromBottom: Math.max(0, st.rowFromBottom - 1) }
                          : st
                      )
                  : prev;
              const nextColCount = base.filter(colMatch).length;
              return [
                ...base,
                {
                  id: `stone-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
                  stringNumber: dropCol,
                  fret: dropFret,
                  rowFromBottom: Math.min(2, nextColCount),
                },
              ];
            });
            setStatusLine({
              kind: 'miss',
              text: isRelaxed
                ? tgt.isChord
                  ? `No worries! Strum all ${tgt.notes.length} glowing strings together on the next chord.`
                  : `No worries! That block was on String ${tgt.notes[0].stringNumber}${
                      tgt.notes[0].fret === 0 ? ' (Open)' : ` · Fret ${tgt.notes[0].fret}`
                    }. Try the next one!`
                : tgt.isChord
                ? `Missed that ${tgt.notes.length}-string chord shape!`
                : `Missed! That block landed on String ${tgt.notes[0].stringNumber}${
                    tgt.notes[0].fret === 0 ? ' (Open)' : ` · Fret ${tgt.notes[0].fret}`
                  }.`,
            });
          }

          if (!isRelaxed) {
            const nextHearts = Math.max(0, heartsRef.current - 1);
            heartsRef.current = nextHearts;
            setHearts(nextHearts);
          }

          const nextMisses = missesCountRef.current + 1;
          missesCountRef.current = nextMisses;
          setMissesCount(nextMisses);

          streakRef.current = 0;
          setStreak(0);
        }

        setDropState({
          phase: sim.phase,
          fallProgress: sim.fallProgress,
          hitProgress: 0,
          missProgress: 0,
          pulsePhase: sim.pulsePhase,
          particles: [],
        });
      } else if (sim.phase === 'HIT_BURST') {
        sim.hitTimer += dt;
        const t = Math.min(1, sim.hitTimer / HIT_BURST_SEC);

        sim.particles = sim.particles.map((p) => ({
          ...p,
          x: p.x + p.vx * dt,
          y: p.y + p.vy * dt,
          vy: p.vy + 290 * dt,
          life: Math.max(0, 1 - t),
        }));

        setDropState({
          phase: 'HIT_BURST',
          fallProgress: sim.fallProgress,
          hitProgress: t,
          missProgress: 0,
          pulsePhase: sim.pulsePhase,
          particles: sim.particles,
        });

        if (t >= 1) {
          setLastHitPopup(null);
          const nextCleared = clearedCountRef.current + 1;
          clearedCountRef.current = nextCleared;
          setClearedCount(nextCleared);

          if (stageDef.roundLength > 0 && nextCleared >= stageDef.roundLength) {
            completeStageVictory(missesCountRef.current, streakRef.current);
            return;
          }

          spawnNextBlock(stageDef, nextTargetRef.current, false);
        }
      } else if (sim.phase === 'MISSED') {
        sim.missTimer += dt;
        const t = Math.min(1, sim.missTimer / MISS_SEC);

        setDropState({
          phase: 'MISSED',
          fallProgress: 1,
          hitProgress: 0,
          missProgress: t,
          pulsePhase: sim.pulsePhase,
          particles: [],
        });

        if (t >= 1) {
          if (!isRelaxed && heartsRef.current <= 0) {
            setScreen('GAME_OVER');
            screenRef.current = 'GAME_OVER';
            return;
          }
          spawnNextBlock(stageDef, nextTargetRef.current, false);
        }
      }

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [screen, completeStageVictory, spawnNextBlock, getActiveDefFromRefs]);

  // Handle single-note mic OR direct fretboard tap input
  const handleFretInput = useCallback(
    (
      soundingMidi: number,
      stringNumber: 1 | 2 | 3 | 4 | 5 | 6,
      fret: number,
      fromMic = false
    ) => {
      const tgt = currentTargetRef.current;
      if (screenRef.current !== 'PLAYING' || !tgt) return;

      const tapAllowed = allowTapHitRef.current || kidConfigRef.current.allowTapAlways;
      if (!fromMic) {
        guitarSynth.playMidi(soundingMidi, 0.85, 0.24);
        if (micActiveRef.current && !tapAllowed) {
          setStatusLine({
            kind: 'ready',
            text: `Previewed String ${stringNumber}${
              fret === 0 ? ' Open' : ` · Fret ${fret}`
            } — play on your real guitar (or enable tap-to-hit)!`,
          });
          return;
        }
      }

      if (simRef.current.phase !== 'FALLING') return;

      // CHORD MODE: taps latch each dot; real mic chords are evaluated by the polyphonic FFT stream!
      if (tgt.isChord) {
        if (fromMic) return; // handled by spectrum chord detector

        const matchNote = tgt.notes.find(
          (n) => n.stringNumber === stringNumber && n.fret === fret
        );
        if (matchNote) {
          const key = `${stringNumber}-${fret}`;
          const prevLatched = tapLatchedKeysRef.current;
          const nextLatched = prevLatched.includes(key) ? prevLatched : [...prevLatched, key];
          tapLatchedKeysRef.current = nextLatched;
          setTapLatchedKeys(nextLatched);

          if (nextLatched.length >= tgt.notes.length) {
            triggerHit();
          } else {
            setStatusLine({
              kind: 'ready',
              text: `${nextLatched.length} of ${tgt.notes.length} chord dots tapped — tap the rest!`,
            });
          }
          return;
        }

        const now = performance.now();
        setWrongFlash({ stringNumber, fret, until: now + 560 });
        setStatusLine({
          kind: 'wrong',
          text: 'That spot is not in the falling chord shape — aim for the glowing dots!',
        });
        return;
      }

      // SINGLE-NOTE MODE
      const note = tgt.notes[0];
      const def = getActiveDefFromRefs();
      let isMatch = false;
      if (fromMic) {
        const lowEHarmonic = note.fret === 0 && note.stringNumber === 6 && soundingMidi === 52;
        isMatch = soundingMidi === note.soundingMidi || lowEHarmonic;
      } else if (def.frets.length === 1 && def.frets[0] === 0) {
        isMatch = stringNumber === note.stringNumber;
      } else {
        isMatch = stringNumber === note.stringNumber && fret === note.fret;
      }

      if (isMatch) {
        triggerHit();
      } else {
        const now = performance.now();
        if (!fromMic || now - wrongFlashAtRef.current > 480) {
          wrongFlashAtRef.current = now;

          const wrongPos = fromMic
            ? findBestPosForMidiOnStage(soundingMidi, def)
            : { stringNumber, fret };

          if (wrongPos) {
            setWrongFlash({
              stringNumber: wrongPos.stringNumber,
              fret: wrongPos.fret,
              until: now + 620,
            });
            setStatusLine({
              kind: 'wrong',
              text: `Wrong spot (String ${wrongPos.stringNumber}${
                wrongPos.fret === 0 ? ' Open' : ` · Fret ${wrongPos.fret}`
              }) — aim for the glowing target!`,
            });
          } else {
            setStatusLine({
              kind: 'wrong',
              text: 'Not that pitch — aim for the glowing string and fret!',
            });
          }
        }
      }
    },
    [triggerHit, getActiveDefFromRefs]
  );

  // Subscribe to real guitar mic pitch (single notes) & FFT spectrum (chords) while PLAYING
  useEffect(() => {
    if (screen !== 'PLAYING') {
      onRegisterMicHandler(null);
      onRegisterSpectrumHandler(null);
      return;
    }

    onRegisterMicHandler((reading: PitchReading) => {
      const tgt = currentTargetRef.current;
      if (!tgt || tgt.isChord || simRef.current.phase !== 'FALLING') return;
      const now = performance.now();
      if (now < micCooldownUntilRef.current) return;

      if (!micHoldRef.current || micHoldRef.current.midi !== reading.midi) {
        micHoldRef.current = { midi: reading.midi, startedAt: now };
        return;
      }
      if (now - micHoldRef.current.startedAt < 70) return;

      handleFretInput(reading.midi, tgt.notes[0].stringNumber, tgt.notes[0].fret, true);
    });

    onRegisterSpectrumHandler((frame: SpectrumFrame) => {
      const tgt = currentTargetRef.current;
      if (!tgt || !tgt.isChord || simRef.current.phase !== 'FALLING') return;
      const now = frame.timestamp;
      if (now < micCooldownUntilRef.current) return;

      const targetMidis = Array.from(new Set(tgt.notes.map((n) => n.soundingMidi)));
      const res = evaluateChordSpectrum(frame, targetMidis, rmsThresholdRef.current);

      // Update per-note recency window (260ms grace so rolled acoustic strums register together!)
      const graceMs = 260;
      const seen = chordNoteLastSeenRef.current;
      if (res.isLoudEnough) {
        for (const m of res.matchedMidis) {
          seen[m] = now;
        }
      }

      const activeMatched = targetMidis.filter(
        (m) => seen[m] !== undefined && now - seen[m] <= graceMs
      );

      // Throttle visual meter updates (~18fps)
      if (now - lastChordUiUpdateRef.current > 55) {
        lastChordUiUpdateRef.current = now;
        setChordMatchedMidis(activeMatched);
        setChordStrengthByMidi(res.strengthByMidi);
      }

      if (activeMatched.length === targetMidis.length) {
        if (chordHoldStartedRef.current === null) {
          chordHoldStartedRef.current = now;
        } else if (now - chordHoldStartedRef.current >= 85) {
          triggerHit();
        }
      } else {
        chordHoldStartedRef.current = null;
      }
    });

    return () => {
      onRegisterMicHandler(null);
      onRegisterSpectrumHandler(null);
    };
  }, [screen, onRegisterMicHandler, onRegisterSpectrumHandler, handleFretInput, triggerHit]);

  useEffect(() => {
    if (!wrongFlash) return;
    const ms = Math.max(0, wrongFlash.until - performance.now());
    const id = window.setTimeout(() => setWrongFlash(null), ms);
    return () => window.clearTimeout(id);
  }, [wrongFlash]);

  const handleToggleMicInGame = useCallback(async () => {
    if (micActive) {
      onStopMic();
    } else {
      setAwaitingMic(true);
      const ok = await onStartMic();
      setAwaitingMic(false);
      if (ok && simRef.current.phase === 'WAITING_MIC') {
        simRef.current.phase = 'FALLING';
        setAllowTapHit(false);
      }
    }
  }, [micActive, onStartMic, onStopMic]);

  const exitFullscreen = useCallback(() => {
    setIsFullscreen(false);
    if (typeof document !== 'undefined' && document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
  }, []);

  const toggleFullscreen = useCallback(() => {
    if (isFullscreen) {
      exitFullscreen();
    } else {
      setIsFullscreen(true);
      const el = boardContainerRef.current;
      if (el && typeof el.requestFullscreen === 'function') {
        el.requestFullscreen().catch(() => {
          // Iframe/WebView may block native fullscreen; fixed viewport overlay stays active.
        });
      }
    }
  }, [isFullscreen, exitFullscreen]);

  useEffect(() => {
    let wasNativeFullscreen = Boolean(document.fullscreenElement);
    const onFullscreenChange = () => {
      const nowNative = Boolean(document.fullscreenElement);
      if (wasNativeFullscreen && !nowNative) {
        setIsFullscreen(false);
      }
      wasNativeFullscreen = nowNative;
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsFullscreen(false);
      }
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  useEffect(() => {
    if (isFullscreen && screen !== 'PLAYING' && screen !== 'PAUSED') {
      exitFullscreen();
    }
  }, [isFullscreen, screen, exitFullscreen]);

  // ---------------------------------------------------------------------------
  // SCREEN 1: TITLE_MENU (Focused Setup: Fall Direction + Optional Chord Shapes)
  // ---------------------------------------------------------------------------
  if (screen === 'TITLE_MENU') {
    const selectedCount = kidConfig.selectedChordShapeIds.length;
    const selectedSet = new Set(kidConfig.selectedChordShapeIds);

    const toggleChordShape = (shapeId: string) => {
      setKidConfig((prev) => {
        const exists = prev.selectedChordShapeIds.includes(shapeId);
        const nextIds = exists
          ? prev.selectedChordShapeIds.filter((id) => id !== shapeId)
          : [...prev.selectedChordShapeIds, shapeId];
        return { ...prev, selectedChordShapeIds: nextIds };
      });
    };

    const setChordGroupSelection = (mode: 'none' | 'all' | 2 | 3 | 'full') => {
      if (mode === 'none') {
        setKidConfig((p) => ({ ...p, selectedChordShapeIds: [] }));
        return;
      }
      if (mode === 'all') {
        setKidConfig((p) => ({ ...p, selectedChordShapeIds: CHORD_SHAPES.map((s) => s.id) }));
        return;
      }
      const groupIds = CHORD_SHAPES.filter((s) => s.sizeGroup === mode).map((s) => s.id);
      setKidConfig((p) => {
        const allInGroupSelected = groupIds.every((id) => p.selectedChordShapeIds.includes(id));
        const nextIds = allInGroupSelected
          ? p.selectedChordShapeIds.filter((id) => !groupIds.includes(id))
          : Array.from(new Set([...p.selectedChordShapeIds, ...groupIds]));
        return { ...p, selectedChordShapeIds: nextIds };
      });
    };

    const chordGroups: Array<{ title: string; sizeGroup: 2 | 3 | 'full' }> = [
      { title: '2-String Shapes', sizeGroup: 2 },
      { title: '3-String Shapes', sizeGroup: 3 },
      { title: '4–6 String Shapes', sizeGroup: 'full' },
    ];

    const directionLabel =
      FALL_DIRECTION_OPTIONS.find((o) => o.value === kidConfig.fallDirection)?.shortLabel ??
      'Up → Down';

    return (
      <section className="space-y-5" aria-label="Fretboard Drop Game">
        {/* Compact Header */}
        <div className="bg-[var(--cn-surface)] border border-[var(--cn-border)] rounded-2xl p-5 sm:p-6 shadow-[0_1px_2px_rgba(28,25,23,0.04)]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1.5 max-w-xl">
              <h1 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight text-[var(--cn-ink)]">
                Fretboard Drop
              </h1>
              <p className="text-sm text-[var(--cn-ink-2)]">
                Pick a falling direction and which chord shapes to include (if any), then play with your guitar mic.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-5 text-sm shrink-0">
              <div>
                <div className="text-xs text-[var(--cn-ink-muted)]">Stars</div>
                <div className="font-serif text-2xl font-semibold text-[var(--cn-ink)] tabular-nums flex items-center gap-1.5">
                  <Star className="w-5 h-5 fill-[#D97706] text-[#D97706]" />
                  {saveData.totalStars}
                </div>
              </div>
              <div>
                <div className="text-xs text-[var(--cn-ink-muted)]">Best streak</div>
                <div className="font-serif text-2xl font-semibold text-[var(--cn-ink)] tabular-nums flex items-center gap-1.5">
                  <Flame className="w-5 h-5 text-[#EA580C]" />
                  {saveData.bestStreak}
                </div>
              </div>
              <button
                type="button"
                onClick={startCustomRound}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--cn-accent)] text-white text-sm font-semibold hover:bg-[var(--cn-accent-hover)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Play className="w-4 h-4 fill-current" />
                Play
              </button>
            </div>
          </div>
        </div>

        {/* Focused Setup Card: Fall Direction + Chord Shapes */}
        <div className="bg-[var(--cn-surface)] border border-[var(--cn-border)] rounded-2xl p-5 sm:p-6 shadow-[0_1px_2px_rgba(28,25,23,0.04)] space-y-6">
          {/* 1. Fall direction */}
          <div className="space-y-2.5">
            <div className="flex items-center gap-2 text-[var(--cn-ink)]">
              <ArrowRightLeft className="w-4 h-4 text-[var(--cn-accent)]" />
              <h2 className="font-serif text-lg font-semibold">Falling direction</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {FALL_DIRECTION_OPTIONS.map((opt) => {
                const active = kidConfig.fallDirection === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setKidConfig((p) => ({ ...p, fallDirection: opt.value }))}
                    aria-pressed={active}
                    className={`flex flex-col items-start gap-0.5 rounded-xl border px-4 py-3 text-left transition-colors cursor-pointer ${
                      active
                        ? 'border-[var(--cn-accent)] bg-[var(--cn-accent-soft)] text-[var(--cn-ink)]'
                        : 'border-[var(--cn-border)] bg-[var(--cn-surface-soft)] text-[var(--cn-ink-2)] hover:border-[var(--cn-accent)]/60 hover:text-[var(--cn-ink)]'
                    }`}
                  >
                    <span className="text-sm font-semibold">{opt.label}</span>
                    <span className="text-[11px] text-[var(--cn-ink-muted)]">{opt.hint}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Chord shapes picker */}
          <div className="pt-5 border-t border-[var(--cn-border-subtle)] space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-0.5">
                <h2 className="font-serif text-lg font-semibold text-[var(--cn-ink)]">
                  Chord shapes
                </h2>
                <p className="text-xs text-[var(--cn-ink-2)]">
                  {selectedCount === 0
                    ? 'None selected — game plays single notes only.'
                    : `${selectedCount} chord shape${selectedCount === 1 ? '' : 's'} included in the game.`}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { label: 'None', action: 'none' as const },
                  { label: '2-Str', action: 2 as const },
                  { label: '3-Str', action: 3 as const },
                  { label: '4–6', action: 'full' as const },
                  { label: 'All', action: 'all' as const },
                ].map((btn) => (
                  <button
                    key={btn.label}
                    type="button"
                    onClick={() => setChordGroupSelection(btn.action)}
                    className="px-2.5 py-1 text-xs font-semibold rounded-lg border border-[var(--cn-border)] bg-[var(--cn-canvas)] text-[var(--cn-ink-2)] hover:border-[#7C3AED] hover:text-[#7C3AED] transition-colors cursor-pointer"
                  >
                    {btn.label}
                  </button>
                ))}
              </div>
            </div>

            {selectedCount > 0 && (
              <div className="inline-flex p-0.5 rounded-lg bg-[var(--cn-surface-well)] gap-0.5">
                <button
                  type="button"
                  onClick={() =>
                    setKidConfig((p) => ({ ...p, includeSingleNotesWithChords: true }))
                  }
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                    kidConfig.includeSingleNotesWithChords
                      ? 'bg-[var(--cn-surface)] text-[var(--cn-ink)] shadow-sm'
                      : 'text-[var(--cn-ink-2)] hover:text-[var(--cn-ink)]'
                  }`}
                >
                  Mix with single notes
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setKidConfig((p) => ({ ...p, includeSingleNotesWithChords: false }))
                  }
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                    !kidConfig.includeSingleNotesWithChords
                      ? 'bg-[var(--cn-surface)] text-[var(--cn-ink)] shadow-sm'
                      : 'text-[var(--cn-ink-2)] hover:text-[var(--cn-ink)]'
                  }`}
                >
                  Chords only
                </button>
              </div>
            )}

            <div className="space-y-4">
              {chordGroups.map((group) => {
                const shapes = CHORD_SHAPES.filter((s) => s.sizeGroup === group.sizeGroup);
                return (
                  <div key={group.sizeGroup} className="space-y-2">
                    <div className="text-xs font-semibold text-[var(--cn-ink-2)]">{group.title}</div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-2.5">
                      {shapes.map((shape) => (
                        <ChordShapeMiniCard
                          key={shape.id}
                          shape={shape}
                          selected={selectedSet.has(shape.id)}
                          onToggle={toggleChordShape}
                        />
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Bottom Start Action */}
          <div className="pt-4 border-t border-[var(--cn-border-subtle)] flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-[var(--cn-ink-2)]">
              <span className="font-semibold text-[var(--cn-ink)]">{directionLabel}</span> ·{' '}
              {selectedCount === 0
                ? 'Single notes only'
                : kidConfig.includeSingleNotesWithChords
                ? `Notes + ${selectedCount} chord shape${selectedCount === 1 ? '' : 's'}`
                : `${selectedCount} chord shape${selectedCount === 1 ? '' : 's'} only`}
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onBackToPractice}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl border border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink)] hover:bg-[var(--cn-surface-muted)] transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back to Practice
              </button>
              <button
                type="button"
                onClick={startCustomRound}
                className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-[var(--cn-accent)] text-white text-sm font-semibold hover:bg-[var(--cn-accent-hover)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Play className="w-4 h-4 fill-current" />
                Start Game
              </button>
            </div>
          </div>
        </div>
      </section>
    );
  }

  // ---------------------------------------------------------------------------
  // SCREEN 2: ROUND_SUMMARY
  // ---------------------------------------------------------------------------
  if (screen === 'ROUND_SUMMARY') {
    const hasNextStage = !isCustomMode && activeStageNum < stageList.length;

    return (
      <section className="max-w-xl mx-auto py-4" aria-label="Round Summary">
        <div className="bg-[var(--cn-surface)] border border-[var(--cn-border)] rounded-2xl p-6 sm:p-8 text-center space-y-6 shadow-[0_1px_2px_rgba(28,25,23,0.04)]">
          <div className="space-y-2">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-[var(--cn-accent-soft)] text-[var(--cn-accent)] mx-auto">
              <Award className="w-8 h-8" />
            </div>
            <p className="text-xs font-semibold text-[var(--cn-accent)]">
              {isCustomMode
                ? `Custom Board · ${activeStageDef.description}`
                : `${LEVEL_META[activeLevel].name} · Stage ${activeStageNum} Complete`}
            </p>
            <h2 className="font-serif text-3xl font-semibold text-[var(--cn-ink)]">
              Fretboard Cleared!
            </h2>
          </div>

          <div className="flex items-center justify-center gap-3 py-2">
            {[1, 2, 3].map((n) => (
              <Star
                key={n}
                className={`w-10 h-10 transition-transform ${
                  n <= roundStars
                    ? 'fill-[#D97706] text-[#D97706] scale-105'
                    : 'text-[var(--cn-border)]'
                }`}
              />
            ))}
          </div>

          <div className="grid grid-cols-4 gap-3 py-3 border-y border-[var(--cn-border-subtle)] text-center">
            <div>
              <div className="text-xs text-[var(--cn-ink-muted)]">Score</div>
              <div className="font-mono text-xl font-semibold text-[var(--cn-ink)] tabular-nums">
                {score}
              </div>
            </div>
            <div>
              <div className="text-xs text-[var(--cn-ink-muted)]">Hits</div>
              <div className="font-mono text-xl font-semibold text-[var(--cn-ink)] tabular-nums">
                {clearedCount}/{activeStageDef.roundLength}
              </div>
            </div>
            <div>
              <div className="text-xs text-[var(--cn-ink-muted)]">Misses</div>
              <div className="font-mono text-xl font-semibold text-[var(--cn-ink)] tabular-nums">
                {missesCount}
              </div>
            </div>
            <div>
              <div className="text-xs text-[var(--cn-ink-muted)]">Streak</div>
              <div className="font-mono text-xl font-semibold text-[var(--cn-ink)] tabular-nums">
                {streak}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            {hasNextStage && (
              <button
                type="button"
                onClick={() => startStageRound(activeLevel, activeStageNum + 1)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--cn-accent)] text-white text-sm font-semibold hover:bg-[var(--cn-accent-hover)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Play className="w-4 h-4 fill-current" />
                Next Stage (Stage {activeStageNum + 1})
              </button>
            )}
            <button
              type="button"
              onClick={() =>
                isCustomMode ? startCustomRound() : startStageRound(activeLevel, activeStageNum)
              }
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                isCustomMode
                  ? 'bg-[var(--cn-accent)] text-white hover:bg-[var(--cn-accent-hover)]'
                  : 'border border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink)] hover:bg-[var(--cn-surface-muted)]'
              }`}
            >
              <RotateCcw className="w-4 h-4" />
              Play Again
            </button>
            <button
              type="button"
              onClick={() => setScreen('TITLE_MENU')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-sm font-medium text-[var(--cn-ink-2)] hover:text-[var(--cn-ink)] hover:bg-[var(--cn-surface-muted)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Back to Setup
            </button>
          </div>
        </div>
      </section>
    );
  }

  // ---------------------------------------------------------------------------
  // SCREEN 3: GAME_OVER
  // ---------------------------------------------------------------------------
  if (screen === 'GAME_OVER') {
    const isEndless = activeStageDef.roundLength === 0;
    return (
      <section className="max-w-xl mx-auto py-4" aria-label="Game Over">
        <div className="bg-[var(--cn-surface)] border border-[var(--cn-border)] rounded-2xl p-6 sm:p-8 text-center space-y-6 shadow-[0_1px_2px_rgba(28,25,23,0.04)]">
          <div className="space-y-2">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-[var(--cn-danger-soft)] text-[var(--cn-danger)] mx-auto">
              <XCircle className="w-8 h-8" />
            </div>
            <p className="text-xs font-semibold text-[var(--cn-danger)]">
              {isCustomMode
                ? `Custom Board · ${activeStageDef.description}`
                : `${LEVEL_META[activeLevel].name} · Stage ${activeStageNum}`}
            </p>
            <h2 className="font-serif text-3xl font-semibold text-[var(--cn-ink)]">
              Blocks Stacked Up!
            </h2>
            <p className="text-sm text-[var(--cn-ink-2)]">
              {isEndless
                ? `You shattered ${clearedCount} blocks · Score ${score}.`
                : `You shattered ${clearedCount} of ${activeStageDef.roundLength} blocks · Score ${score}.`}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() =>
                isCustomMode ? startCustomRound() : startStageRound(activeLevel, activeStageNum)
              }
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--cn-accent)] text-white text-sm font-semibold hover:bg-[var(--cn-accent-hover)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-4 h-4" />
              Try Again
            </button>
            <button
              type="button"
              onClick={() => setScreen('TITLE_MENU')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-sm font-medium text-[var(--cn-ink-2)] hover:text-[var(--cn-ink)] hover:bg-[var(--cn-surface-muted)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Back to Setup
            </button>
          </div>
        </div>
      </section>
    );
  }

  // ---------------------------------------------------------------------------
  // SCREEN 4: PLAYING / PAUSED — DUAL ORIENTATION FRETBOARD
  // ---------------------------------------------------------------------------
  const isEndlessRound = activeStageDef.roundLength === 0;
  const maxHeartsDisplay = kidConfig.heartsMode === 'relaxed' ? 0 : kidConfig.heartsMode;
  const isRelaxedMode = kidConfig.heartsMode === 'relaxed';
  const progressPct = isEndlessRound
    ? 100
    : Math.min(100, Math.round((clearedCount / activeStageDef.roundLength) * 100));

  const fallDirection: ActiveFallDirection =
    currentTarget?.fallDir ?? resolveFallDirection(kidConfig.fallDirection);
  const isHorizontalBoard = fallDirection === 'up-to-down';
  const nextFallDirection: ActiveFallDirection =
    nextTarget?.fallDir ?? fallDirection;

  const pulse = 0.5 + 0.5 * Math.sin(dropState.pulsePhase);
  const ringRadius = Math.max(15, 40 - dropState.fallProgress * 25);
  const dangerLevel = Math.max(0, Math.min(1, (dropState.fallProgress - 0.68) / 0.32));

  const activeNotes = currentTarget?.notes ?? [];
  const targetStringSet = new Set(activeNotes.map((n) => n.stringNumber));
  const targetFretSet = new Set(activeNotes.map((n) => n.fret));
  const shapeDropOffsetY = getShapeDropOffsetY(activeNotes, dropState.fallProgress, fallDirection);

  const fallingBlockW = isHorizontalBoard
    ? Math.min(88, H_COL_W - 28)
    : Math.min(82, COL_W - 28);
  const fallingBlockH = 30;

  // Determine which notes are actively glowing green/detected on mic or tap
  const detectedChordCount = currentTarget?.isChord
    ? Math.max(
        chordMatchedMidis.filter((m) =>
          activeNotes.some((n) => n.soundingMidi === m)
        ).length,
        tapLatchedKeys.length
      )
    : 0;

  return (
    <section
      ref={boardContainerRef}
      className={
        isFullscreen
          ? 'fixed inset-0 z-50 bg-[#140E0A] text-[#F5EFE6] flex flex-col gap-2 p-2.5 sm:p-3.5 overflow-hidden'
          : 'space-y-3.5'
      }
      aria-label="Fretboard Drop Active Board"
    >
      {/* Compact Arcade HUD */}
      <div
        className={
          isFullscreen
            ? 'bg-[#1E1611] border border-[#3B2B20] rounded-xl px-3 py-2 flex flex-wrap items-center justify-between gap-2 shrink-0'
            : 'bg-[var(--cn-surface)] border border-[var(--cn-border)] rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-[0_1px_2px_rgba(0,0,0,0.06)]'
        }
      >
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => {
              if (isFullscreen) exitFullscreen();
              setScreen('TITLE_MENU');
            }}
            className={
              isFullscreen
                ? 'inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-lg border border-[#4A382B] bg-[#281D16] text-[#F5EFE6] hover:bg-[#33251C] transition-colors cursor-pointer whitespace-nowrap shrink-0'
                : 'inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink)] hover:bg-[var(--cn-surface-muted)] transition-colors cursor-pointer whitespace-nowrap shrink-0'
            }
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            All Levels
          </button>
          <div
            className={`text-xs sm:text-sm flex flex-wrap items-center gap-2 ${
              isFullscreen ? 'text-[#F5EFE6]' : 'text-[var(--cn-ink)]'
            }`}
          >
            <span className="font-semibold">
              {isCustomMode ? 'Custom Board' : LEVEL_META[activeLevel].name}
            </span>
            <span aria-hidden="true" className={isFullscreen ? 'text-[#7A685A]' : 'text-[var(--cn-ink-subtle)]'}>·</span>
            <span className={isFullscreen ? 'text-[#C8B8A3]' : 'text-[var(--cn-ink-muted)]'}>
              {isCustomMode
                ? activeStageDef.description
                : `Stage ${activeStageDef.stage}/${stageList.length}`}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3.5 text-xs sm:text-sm">
          {isRelaxedMode ? (
            <span
              className={`text-xs font-semibold inline-flex items-center gap-1 ${
                isFullscreen ? 'text-[#34D399]' : 'text-[var(--cn-accent)]'
              }`}
            >
              <Heart
                className={`w-3.5 h-3.5 ${
                  isFullscreen
                    ? 'fill-[#34D399] text-[#34D399]'
                    : 'fill-[var(--cn-accent)] text-[var(--cn-accent)]'
                }`}
              />
              Relaxed
            </span>
          ) : (
            <div
              className="flex items-center gap-1"
              aria-label={`${hearts} of ${maxHeartsDisplay} hearts`}
            >
              {Array.from({ length: maxHeartsDisplay }, (_, idx) => (
                <Heart
                  key={idx}
                  className={`w-4 h-4 ${
                    idx < hearts
                      ? 'fill-[#EF4444] text-[#EF4444]'
                      : isFullscreen
                      ? 'text-[#4A382B]'
                      : 'text-[var(--cn-border-strong)]'
                  }`}
                />
              ))}
            </div>
          )}

          <span
            className={`font-mono tabular-nums font-semibold ${
              isFullscreen ? 'text-[#FDE68A]' : 'text-[var(--cn-ink)]'
            }`}
          >
            {score} pts
          </span>

          <span
            className={`font-mono tabular-nums inline-flex items-center gap-1 ${
              isFullscreen ? 'text-[#C8B8A3]' : 'text-[var(--cn-ink-muted)]'
            }`}
          >
            {isEndlessRound ? (
              <>
                {clearedCount} / <InfinityIcon className="w-3.5 h-3.5" aria-label="Endless" />
              </>
            ) : (
              `${clearedCount}/${activeStageDef.roundLength}`
            )}
          </span>

          <span
            className={`font-mono tabular-nums font-semibold flex items-center gap-1 ${
              isFullscreen ? 'text-[#FB923C]' : 'text-[#EA580C]'
            }`}
          >
            <Flame className="w-4 h-4" />
            {streak}
          </span>

          <button
            type="button"
            onClick={() => setScreen((s) => (s === 'PAUSED' ? 'PLAYING' : 'PAUSED'))}
            className={
              isFullscreen
                ? 'inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-lg border border-[#4A382B] bg-[#281D16] text-[#F5EFE6] hover:bg-[#33251C] transition-colors cursor-pointer whitespace-nowrap shrink-0'
                : 'inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink)] hover:bg-[var(--cn-surface-muted)] transition-colors cursor-pointer whitespace-nowrap shrink-0'
            }
          >
            {screen === 'PAUSED' ? (
              <>
                <Play className="w-3.5 h-3.5 fill-current" />
                Resume
              </>
            ) : (
              <>
                <Pause className="w-3.5 h-3.5" />
                Pause
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleToggleMicInGame}
            disabled={!micActive && (micPermission === 'denied' || micPermission === 'unsupported')}
            className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 sm:py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
              micActive
                ? isFullscreen
                  ? 'border-[#10B981]/60 bg-[#064E3B]/60 text-[#6EE7B7] hover:bg-[#065F46]/70'
                  : 'border-[var(--cn-accent)] bg-[var(--cn-accent-soft)] text-[var(--cn-accent)]'
                : isFullscreen
                ? 'border-[#4A382B] bg-[#281D16] text-[#F5EFE6] hover:bg-[#33251C]'
                : 'border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink)] hover:bg-[var(--cn-surface-muted)]'
            }`}
          >
            {micActive ? <Mic className="w-3.5 h-3.5" /> : <MicOff className="w-3.5 h-3.5" />}
            {micActive ? 'Mic On' : awaitingMic ? 'Connecting…' : 'Mic'}
          </button>

          <button
            type="button"
            onClick={toggleFullscreen}
            title={isFullscreen ? 'Exit full screen (Esc)' : 'Enter full screen'}
            className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 sm:py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              isFullscreen
                ? 'border-[#60A5FA]/60 bg-[#1E3A8A]/45 text-[#BFDBFE] hover:bg-[#1E3A8A]/65'
                : 'border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink)] hover:bg-[var(--cn-surface-muted)]'
            }`}
          >
            {isFullscreen ? (
              <>
                <Minimize2 className="w-3.5 h-3.5" />
                Exit Full
              </>
            ) : (
              <>
                <Maximize2 className="w-3.5 h-3.5" />
                Full Screen
              </>
            )}
          </button>
        </div>
      </div>

      {/* Progress Strip */}
      <div
        className={`h-1.5 sm:h-2 w-full rounded-full overflow-hidden shrink-0 ${
          isFullscreen ? 'bg-[#2B1F18]' : 'bg-[var(--cn-surface-well)]'
        }`}
      >
        <div
          className={`h-full transition-[width] duration-200 ${
            isEndlessRound
              ? isFullscreen
                ? 'bg-[#10B981]/60'
                : 'bg-[var(--cn-accent)]/60'
              : isFullscreen
              ? 'bg-[#10B981]'
              : 'bg-[var(--cn-accent)]'
          }`}
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {!micActive && (micError || micPermission === 'denied' || micPermission === 'unsupported') && (
        <div className="shrink-0">
          <MicPermissionBanner
            micError={micError}
            micPermission={micPermission}
            onRetryMic={handleToggleMicInGame}
            compact
          />
        </div>
      )}

      {/* MAIN FRETBOARD CARD */}
      <div
        className={
          isFullscreen
            ? 'flex-1 min-h-0 flex flex-col gap-2'
            : 'bg-[var(--cn-surface)] border border-[var(--cn-border)] rounded-2xl p-4 sm:p-5 shadow-[0_1px_2px_rgba(0,0,0,0.06)] space-y-3'
        }
      >
        {/* Top prompt strip + Mini next preview */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <NextPieceMiniFretboard
              target={nextTarget}
              fallDirection={nextFallDirection}
              boardRotation={getEffectiveBoardRotation(nextFallDirection, kidConfig.boardRotation)}
            />
            <div className="space-y-0.5 min-w-0">
              <div
                className={`text-sm font-semibold flex flex-wrap items-center gap-2 ${
                  isFullscreen ? 'text-[#F5EFE6]' : 'text-[var(--cn-ink)]'
                }`}
              >
                {currentTarget?.isChord ? (
                  <>
                    <span className={isFullscreen ? 'text-[#C4B5FD]' : 'text-[#8B5CF6]'}>
                      {currentTarget.shapeLabel}
                    </span>
                    <span
                      className={`text-xs font-mono px-2 py-0.5 rounded-md tabular-nums border ${
                        isFullscreen
                          ? 'text-[#6EE7B7] bg-[#064E3B]/55 border-[#10B981]/50'
                          : 'text-[var(--cn-accent)] bg-[var(--cn-accent-soft)] border-[var(--cn-accent)]/35'
                      }`}
                    >
                      {detectedChordCount}/{activeNotes.length} ringing
                    </span>
                  </>
                ) : activeStageDef.frets.length === 1 && activeStageDef.frets[0] === 0 ? (
                  'Pluck the glowing open string'
                ) : (
                  'Play the falling block dot on your guitar'
                )}
              </div>
              <div
                className={`text-xs truncate ${
                  isFullscreen ? 'text-[#C8B8A3]' : 'text-[var(--cn-ink-muted)]'
                }`}
              >
                {statusLine.text}
              </div>
              {!isFullscreen && (
                <div className="text-[11px] text-[var(--cn-ink-subtle)] inline-flex items-center gap-1">
                  <ArrowDown className="w-3 h-3" />
                  <span>
                    {kidConfig.fallDirection === 'both'
                      ? isHorizontalBoard
                        ? 'Both mode · This block: Up → Down'
                        : 'Both mode · This block: Right → Left'
                      : isHorizontalBoard
                      ? 'Up → Down (Strings 1 → 6)'
                      : 'Right → Left (Fret 5 → Open)'}
                    {kidConfig.boardRotation !== 0 ? ` · Rotated ${kidConfig.boardRotation}°` : ''}
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                setKidConfig((p) => {
                  const nextDir: FallDirectionOption =
                    p.fallDirection === 'up-to-down'
                      ? 'right-to-left'
                      : p.fallDirection === 'right-to-left'
                      ? 'both'
                      : 'up-to-down';
                  return { ...p, fallDirection: nextDir };
                })
              }
              title="Switch falling block direction"
              className={
                isFullscreen
                  ? 'inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-[#4A382B] bg-[#281D16] text-[#F5EFE6] text-xs font-semibold hover:bg-[#33251C] transition-colors cursor-pointer whitespace-nowrap shrink-0'
                  : 'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[var(--cn-border-strong)] bg-[var(--cn-surface-soft)] text-[var(--cn-ink)] text-xs font-semibold hover:bg-[var(--cn-surface-muted)] transition-colors cursor-pointer whitespace-nowrap shrink-0'
              }
            >
              <ArrowDown className={`w-3.5 h-3.5 ${isFullscreen ? 'text-[#34D399]' : 'text-[var(--cn-accent)]'}`} />
              {kidConfig.fallDirection === 'up-to-down'
                ? 'Fall: Up → Down'
                : kidConfig.fallDirection === 'right-to-left'
                ? 'Fall: Right → Left'
                : 'Fall: Both'}
            </button>
            <button
              type="button"
              onClick={() =>
                setKidConfig((p) => ({
                  ...p,
                  boardRotation: (((p.boardRotation + 90) % 360) as BoardRotationOption),
                }))
              }
              title="Rotate the board 90° clockwise"
              className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                kidConfig.boardRotation !== 0
                  ? isFullscreen
                    ? 'border-[#60A5FA]/60 bg-[#1E3A8A]/45 text-[#BFDBFE]'
                    : 'border-[var(--cn-accent-2)] bg-[var(--cn-accent-2-soft)] text-[var(--cn-accent-2)]'
                  : isFullscreen
                  ? 'border-[#4A382B] bg-[#281D16] text-[#F5EFE6] hover:bg-[#33251C]'
                  : 'border-[var(--cn-border-strong)] bg-[var(--cn-surface-soft)] text-[var(--cn-ink)] hover:bg-[var(--cn-surface-muted)]'
              }`}
            >
              <RotateCw className="w-3.5 h-3.5" />
              {kidConfig.boardRotation === 0 ? 'Rotate' : `Rotate ${kidConfig.boardRotation}°`}
            </button>
            <button
              type="button"
              onClick={handleHearTarget}
              className={
                isFullscreen
                  ? 'inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#F5EFE6] text-[#1C1917] text-xs font-semibold hover:bg-white transition-colors cursor-pointer whitespace-nowrap shrink-0'
                  : 'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--cn-ink)] text-[var(--cn-canvas)] text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap shrink-0'
              }
            >
              <Volume2 className="w-3.5 h-3.5" />
              {currentTarget?.isChord ? 'Hear Chord' : 'Hear Sound'}
            </button>
            <button
              type="button"
              onClick={() => setShowGuidePulse((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                showGuidePulse
                  ? isFullscreen
                    ? 'border-[#60A5FA]/60 bg-[#1E3A8A]/45 text-[#BFDBFE]'
                    : 'border-[var(--cn-accent-2)] bg-[var(--cn-accent-2-soft)] text-[var(--cn-accent-2)]'
                  : isFullscreen
                  ? 'border-[#4A382B] bg-[#281D16] text-[#F5EFE6] hover:bg-[#33251C]'
                  : 'border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink)] hover:bg-[var(--cn-surface-muted)]'
              }`}
            >
              <HelpCircle className="w-3.5 h-3.5" />
              {showGuidePulse ? 'Hide Beam' : 'Guide Beam'}
            </button>
            {!micActive && (
              <button
                type="button"
                onClick={() => setAllowTapHit((v) => !v)}
                className={`text-xs font-medium hover:underline cursor-pointer whitespace-nowrap shrink-0 ${
                  isFullscreen ? 'text-[#93C5FD]' : 'text-[var(--cn-accent-2)]'
                }`}
              >
                {allowTapHit ? 'Tap-to-hit ON' : 'Enable tap-to-hit'}
              </button>
            )}
            {micActive && (
              <button
                type="button"
                onClick={() =>
                  setKidConfig((p) => ({ ...p, allowTapAlways: !p.allowTapAlways }))
                }
                className={`text-xs font-medium hover:underline cursor-pointer whitespace-nowrap shrink-0 ${
                  isFullscreen ? 'text-[#93C5FD]' : 'text-[var(--cn-accent-2)]'
                }`}
              >
                {kidConfig.allowTapAlways ? 'Tap + Mic ON' : 'Allow tap'}
              </button>
            )}
          </div>
        </div>

        {/* THE FRETBOARD GAME BOARD (Supports both High Fret → Open & High String → Low String + 90° Rotation + Fullscreen) */}
        <div
          className={
            isFullscreen
              ? 'relative flex-1 min-h-0 flex items-center justify-center rounded-2xl overflow-hidden border border-[#3B2B20] bg-[#1D1510]'
              : 'relative flex items-center justify-center rounded-2xl overflow-hidden border border-[#2C2018] bg-[#1D1510]'
          }
        >
          {(() => {
            const boardRotation = getEffectiveBoardRotation(
              fallDirection,
              kidConfig.boardRotation
            );
            const hSvgRot = getRotatedSvgViewport(H_BOARD_W, H_BOARD_H, boardRotation);
            const vSvgRot = getRotatedSvgViewport(BOARD_W, BOARD_H, boardRotation);
            return isHorizontalBoard ? (
            <svg
              width={hSvgRot.width}
              height={hSvgRot.height}
              viewBox={hSvgRot.viewBox}
              className={
                isFullscreen
                  ? 'w-full h-full max-w-full max-h-full block select-none'
                  : hSvgRot.isQuarterTurn
                  ? 'w-full max-w-[min(100%,calc(85vh*0.6))] h-auto mx-auto block select-none'
                  : 'w-full h-auto block select-none'
              }
              role="img"
              aria-label={`Horizontal Fretboard Drop game board falling from high strings to low strings rotated ${boardRotation} degrees`}
            >
              <defs>
                <linearGradient id="hWellBg" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#19120D" />
                  <stop offset="100%" stopColor="#2A1D16" />
                </linearGradient>
                <linearGradient id="hRosewoodSlab" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#2A1D16" />
                  <stop offset="35%" stopColor="#3B291F" />
                  <stop offset="100%" stopColor="#241811" />
                </linearGradient>
                <clipPath id="hBoardClip">
                  <rect x={H_WELL_LEFT - 10} y={0} width={H_WELL_W + 20} height={H_BOARD_H} />
                </clipPath>
              </defs>
              <g transform={hSvgRot.transform}>

              <rect x={0} y={0} width={H_BOARD_W} height={H_BOARD_H} fill="url(#hWellBg)" />

              {/* Left rail gravity indicator (S1 -> S6) */}
              <g transform={getUprightTextTransform(41, 61, boardRotation)}>
                <text
                  x={41}
                  y={58}
                  textAnchor="middle"
                  fontSize="10"
                  fontWeight="700"
                  fontFamily="IBM Plex Mono, monospace"
                  fill="#A89886"
                >
                  HIGH
                </text>
                <text
                  x={41}
                  y={72}
                  textAnchor="middle"
                  fontSize="10"
                  fontWeight="700"
                  fontFamily="IBM Plex Mono, monospace"
                  fill="#A89886"
                >
                  STR
                </text>
              </g>
              <path
                d="M 41 82 L 41 114 M 35 108 L 41 116 L 47 108"
                stroke="#C8B8A3"
                strokeWidth={1.8}
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />

              {/* Upper drop chute lanes (one column per fret: OPEN, FRET 1..5) */}
              {ALL_FRETS.map((fret) => {
                const colX = getHorizontalFretColX(fret);
                const isTargetFretCol = targetFretSet.has(fret);
                const unlocked = activeStageDef.frets.includes(fret) || isTargetFretCol;
                const fx = getHorizontalFretCenterX(fret);
                return (
                  <g key={`hchute-${fret}`}>
                    <rect
                      x={colX}
                      y={H_DROP_TOP_Y - 10}
                      width={H_COL_W}
                      height={H_FRETBOARD_TOP_Y - H_DROP_TOP_Y + 10}
                      fill={isTargetFretCol ? '#FDE68A' : '#231812'}
                      fillOpacity={isTargetFretCol ? 0.08 : unlocked ? 0.78 : 0.35}
                    />
                    <text
                      x={fx}
                      y={16}
                      transform={getUprightTextTransform(fx, 13, boardRotation)}
                      textAnchor="middle"
                      fontSize="10"
                      fontWeight="600"
                      fontFamily="IBM Plex Mono, monospace"
                      fill={isTargetFretCol ? '#FDE68A' : '#6D5C4E'}
                    >
                      {fret === 0 ? 'OPEN' : `F${fret}`}
                    </text>
                  </g>
                );
              })}

              {/* Open string bay (left of ivory nut) */}
              <rect
                x={H_WELL_LEFT}
                y={H_FRETBOARD_TOP_Y}
                width={H_COL_W}
                height={H_FRETBOARD_BOTTOM_Y - H_FRETBOARD_TOP_Y}
                rx={4}
                fill="#1C140F"
              />

              {/* Rosewood Fretboard (Frets 1..5) */}
              <rect
                x={H_WELL_LEFT + H_COL_W}
                y={H_FRETBOARD_TOP_Y}
                width={H_COL_W * 5}
                height={H_FRETBOARD_BOTTOM_Y - H_FRETBOARD_TOP_Y}
                rx={4}
                fill="url(#hRosewoodSlab)"
              />

              {/* Pearloid inlays on Frets 3 and 5 */}
              {[3, 5].map((fret) => (
                <circle
                  key={`hinlay-${fret}`}
                  cx={getHorizontalFretCenterX(fret)}
                  cy={(H_FRETBOARD_TOP_Y + H_FRETBOARD_BOTTOM_Y) / 2}
                  r={10}
                  fill="#EDE6D8"
                  opacity={0.18}
                />
              ))}

              {/* Dim inactive fret columns */}
              {ALL_FRETS.map((fret) => {
                const colUsed = activeNotes.some((n) => n.fret === fret);
                const unlocked = activeStageDef.frets.includes(fret) || colUsed;
                if (unlocked) return null;
                return (
                  <rect
                    key={`hdim-fret-${fret}`}
                    x={getHorizontalFretColX(fret)}
                    y={H_FRETBOARD_TOP_Y}
                    width={H_COL_W}
                    height={H_FRETBOARD_BOTTOM_Y - H_FRETBOARD_TOP_Y}
                    fill="#0D0907"
                    fillOpacity={0.5}
                  />
                );
              })}

              {/* Active falling guide beams (down to each target note!) */}
              {currentTarget &&
                dropState.phase === 'FALLING' &&
                activeNotes.map((n) => (
                  <rect
                    key={`hbeam-${n.stringNumber}-${n.fret}`}
                    x={getHorizontalFretColX(n.fret) + 8}
                    y={H_DROP_TOP_Y - 6}
                    width={H_COL_W - 16}
                    height={getHorizontalStringY(n.stringNumber) - H_DROP_TOP_Y + 6}
                    rx={6}
                    fill={n.blockColor}
                    fillOpacity={
                      showGuidePulse ? 0.14 + pulse * 0.08 : 0.06 + pulse * 0.03
                    }
                  />
                ))}

              {/* Vertical Metallic Fret Wires */}
              {[2, 3, 4, 5].map((fret) => (
                <line
                  key={`hfw-${fret}`}
                  x1={getHorizontalFretColX(fret)}
                  y1={H_FRETBOARD_TOP_Y}
                  x2={getHorizontalFretColX(fret)}
                  y2={H_FRETBOARD_BOTTOM_Y}
                  stroke="#B9B0A4"
                  strokeWidth={3}
                />
              ))}

              {/* Ivory Nut Bar between OPEN and FRET 1 */}
              <rect
                x={getHorizontalFretColX(1) - H_NUT_W / 2}
                y={H_FRETBOARD_TOP_Y - 3}
                width={H_NUT_W}
                height={H_FRETBOARD_BOTTOM_Y - H_FRETBOARD_TOP_Y + 6}
                rx={2}
                fill="#F3EDE0"
                stroke="#B5AA99"
                strokeWidth={1.2}
              />

              {/* Stacked Missed Stones inside bottom of each fret column */}
              {stackedStones.map((stone) => {
                const sx = getHorizontalFretColX(stone.fret) + 20;
                const sw = H_COL_W - 40;
                const sh = 10;
                const sy = H_FRETBOARD_BOTTOM_Y - 12 - stone.rowFromBottom * (sh + 3);
                return (
                  <rect
                    key={stone.id}
                    x={sx}
                    y={sy}
                    width={sw}
                    height={sh}
                    rx={3}
                    fill="#57534E"
                    stroke="#292524"
                    strokeWidth={1.2}
                    opacity={0.85}
                  />
                );
              })}

              {/* 6 Horizontal Guitar Strings (S1 top thinnest -> S6 bottom thickest) */}
              {H_STRING_ORDER_Y.map((sNum) => {
                const info = GUITAR_STRINGS.find((gs) => gs.stringNumber === sNum)!;
                const cy = getHorizontalStringY(sNum);
                const isTargetRow = targetStringSet.has(sNum);
                const stringUnlocked = activeStageDef.strings.includes(sNum) || isTargetRow;
                const waveY =
                  isTargetRow && dropState.phase === 'HIT_BURST'
                    ? Math.sin(dropState.hitProgress * Math.PI * 10) *
                      8 *
                      (1 - dropState.hitProgress)
                    : 0;

                return (
                  <g key={`hstr-${sNum}`} opacity={stringUnlocked ? 1 : 0.28}>
                    <path
                      d={`M ${H_WELL_LEFT} ${cy} Q ${(H_WELL_LEFT + H_WELL_RIGHT) / 2} ${cy + waveY} ${H_WELL_RIGHT} ${cy}`}
                      fill="none"
                      stroke={
                        isTargetRow
                          ? dropState.phase === 'HIT_BURST'
                            ? '#FDE68A'
                            : STRING_BLOCK_COLORS[sNum]
                          : info.isWound
                          ? '#D1BFA7'
                          : '#EFEAE1'
                      }
                      strokeWidth={isTargetRow ? info.thickness + 2.2 : info.thickness + 0.5}
                      opacity={isTargetRow ? 0.96 : 0.72}
                    />
                    {/* Left rail S1..S6 badge */}
                    <rect
                      x={16}
                      y={cy - 14}
                      width={52}
                      height={28}
                      rx={7}
                      fill={isTargetRow ? STRING_BLOCK_COLORS[sNum] : '#2B1F18'}
                      stroke={isTargetRow ? '#FFFFFF' : '#5B4538'}
                      strokeWidth={isTargetRow ? 1.8 : 1}
                    />
                    <text
                      x={42}
                      y={cy + 4.5}
                      transform={getUprightTextTransform(42, cy, boardRotation)}
                      textAnchor="middle"
                      fontSize="13"
                      fontWeight="800"
                      fontFamily="IBM Plex Mono, monospace"
                      fill={isTargetRow ? '#FFFFFF' : '#E7DCD0'}
                    >
                      S{sNum}
                    </text>
                  </g>
                );
              })}

              {/* Bottom Fret Column Labels */}
              {ALL_FRETS.map((fret) => {
                const isTargetCol = targetFretSet.has(fret);
                const unlocked = activeStageDef.frets.includes(fret) || isTargetCol;
                const fx = getHorizontalFretCenterX(fret);
                return (
                  <text
                    key={`hflbl-${fret}`}
                    x={fx}
                    y={494}
                    transform={getUprightTextTransform(fx, 490, boardRotation)}
                    textAnchor="middle"
                    fontSize="13"
                    fontWeight={isTargetCol ? '800' : '600'}
                    fontFamily="IBM Plex Mono, monospace"
                    fill={isTargetCol ? '#FDE68A' : unlocked ? '#D6C7B2' : '#655549'}
                  >
                    {fret === 0 ? 'OPEN' : `FRET ${fret}`}
                  </text>
                );
              })}
              <text
                x={getHorizontalFretColX(1)}
                y={494}
                transform={getUprightTextTransform(getHorizontalFretColX(1), 491, boardRotation)}
                textAnchor="middle"
                fontSize="8.5"
                fontWeight="700"
                fontFamily="IBM Plex Mono, monospace"
                fill="#E7DEC9"
                opacity={0.75}
              >
                NUT
              </text>

              {/* Interactive Tap Sockets */}
              {H_STRING_ORDER_Y.map((sNum) => {
                const info = GUITAR_STRINGS.find((gs) => gs.stringNumber === sNum)!;
                const cy = getHorizontalStringY(sNum);
                return ALL_FRETS.map((fret) => {
                  const isTargetNote = activeNotes.some(
                    (n) => n.stringNumber === sNum && n.fret === fret
                  );
                  const cellActive =
                    (activeStageDef.strings.includes(sNum) &&
                      activeStageDef.frets.includes(fret)) ||
                    isTargetNote;
                  if (!cellActive) return null;

                  const cx = getHorizontalFretCenterX(fret);
                  const soundingMidi = info.openMidi + fret;
                  const isWrongSpot =
                    wrongFlash?.stringNumber === sNum && wrongFlash?.fret === fret;

                  return (
                    <g
                      key={`hcell-${sNum}-${fret}`}
                      onClick={() => handleFretInput(soundingMidi, sNum, fret, false)}
                      className="cursor-pointer"
                    >
                      <rect
                        x={getHorizontalFretColX(fret)}
                        y={cy - H_STRING_GAP / 2}
                        width={H_COL_W}
                        height={H_STRING_GAP}
                        fill="transparent"
                      />
                      <circle
                        cx={cx}
                        cy={cy}
                        r={6}
                        fill="#1D1510"
                        fillOpacity={0.5}
                        stroke="#8E7B6A"
                        strokeWidth={1.1}
                      />
                      {isWrongSpot && (
                        <g>
                          <circle
                            cx={cx}
                            cy={cy}
                            r={22}
                            fill="#DC2626"
                            fillOpacity={0.3}
                            stroke="#EF4444"
                            strokeWidth={3}
                          />
                          <path
                            d={`M ${cx - 7} ${cy - 7} L ${cx + 7} ${cy + 7} M ${cx + 7} ${cy - 7} L ${cx - 7} ${cy + 7}`}
                            stroke="#FEE2E2"
                            strokeWidth={2.4}
                            strokeLinecap="round"
                          />
                        </g>
                      )}
                    </g>
                  );
                });
              })}

              {/* PULSING TARGET SOCKETS (Horizontal) */}
              {currentTarget && dropState.phase === 'FALLING' && (
                <g pointerEvents="none">
                  {currentTarget.isChord && activeNotes.length > 1 && (
                    <polyline
                      fill="none"
                      stroke={CHORD_BAR_COLOR}
                      strokeWidth={4}
                      strokeOpacity={0.55}
                      strokeDasharray="6 4"
                      points={activeNotes
                        .map((n) => `${getHorizontalFretCenterX(n.fret)},${getHorizontalStringY(n.stringNumber)}`)
                        .join(' ')}
                    />
                  )}
                  {activeNotes.map((n) => {
                    const tx = getHorizontalFretCenterX(n.fret);
                    const ty = getHorizontalStringY(n.stringNumber);
                    const isRinging =
                      chordMatchedMidis.includes(n.soundingMidi) ||
                      tapLatchedKeys.includes(`${n.stringNumber}-${n.fret}`);
                    const strength = chordStrengthByMidi[n.soundingMidi] ?? 0;

                    return (
                      <g key={`hsock-${n.stringNumber}-${n.fret}`}>
                        <line
                          x1={tx}
                          y1={Math.max(0, ty - shapeDropOffsetY + fallingBlockH / 2)}
                          x2={tx}
                          y2={ty}
                          stroke={isRinging ? '#10B981' : n.blockColor}
                          strokeWidth={showGuidePulse ? 3 : 1.8}
                          strokeDasharray="5 5"
                          opacity={showGuidePulse ? 0.92 : 0.55}
                        />
                        <circle
                          cx={tx}
                          cy={ty}
                          r={ringRadius}
                          fill="none"
                          stroke={
                            isRinging
                              ? '#10B981'
                              : dangerLevel > 0.25
                              ? '#EF4444'
                              : n.blockColor
                          }
                          strokeWidth={isRinging ? 3.2 : 2.3}
                          opacity={isRinging ? 0.95 : 0.78}
                        />
                        {currentTarget.isChord && strength > 0.2 && (
                          <circle
                            cx={tx}
                            cy={ty}
                            r={18 + strength * 8}
                            fill="#10B981"
                            fillOpacity={0.18 + strength * 0.22}
                          />
                        )}
                        <circle
                          cx={tx}
                          cy={ty}
                          r={14 + pulse * 2}
                          fill={isRinging ? '#10B981' : n.blockColor}
                          fillOpacity={isRinging ? 0.7 : 0.28}
                          stroke="#FFFFFF"
                          strokeWidth={2.4}
                        />
                        <circle cx={tx} cy={ty} r={6} fill="#FFFFFF" opacity={0.95} />
                      </g>
                    );
                  })}
                </g>
              )}

              {/* FALLING BLOCKS / CHORD SHAPE (Descending S1 → S6!) */}
              {currentTarget && dropState.phase === 'FALLING' && (
                <g pointerEvents="none" clipPath="url(#hBoardClip)">
                  {currentTarget.isChord && activeNotes.length > 1 && (
                    <polyline
                      fill="none"
                      stroke={CHORD_BAR_COLOR}
                      strokeWidth={8}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      opacity={0.85}
                      points={activeNotes
                        .map(
                          (n) =>
                            `${getHorizontalFretCenterX(n.fret)},${
                              getHorizontalStringY(n.stringNumber) - shapeDropOffsetY
                            }`
                        )
                        .join(' ')}
                    />
                  )}
                  {activeNotes.map((n) => {
                    const bx = getHorizontalFretCenterX(n.fret);
                    const by = getHorizontalStringY(n.stringNumber) - shapeDropOffsetY;
                    const isRinging =
                      chordMatchedMidis.includes(n.soundingMidi) ||
                      tapLatchedKeys.includes(`${n.stringNumber}-${n.fret}`);
                    const fillCol = isRinging
                      ? '#10B981'
                      : dangerLevel > 0.4
                      ? '#EF4444'
                      : n.blockColor;

                    return (
                      <g
                        key={`hfblk-${n.stringNumber}-${n.fret}`}
                        transform={`translate(${bx}, ${by})`}
                      >
                        <rect
                          x={-fallingBlockW / 2 - 4}
                          y={-fallingBlockH / 2 - 4}
                          width={fallingBlockW + 8}
                          height={fallingBlockH + 8}
                          rx={11}
                          fill={fillCol}
                          opacity={0.22 + pulse * 0.14}
                        />
                        <rect
                          x={-fallingBlockW / 2}
                          y={-fallingBlockH / 2}
                          width={fallingBlockW}
                          height={fallingBlockH}
                          rx={8}
                          fill={fillCol}
                          stroke="#FFFFFF"
                          strokeWidth={2.4}
                        />
                        {[0, 1, 2].map((seg) => {
                          const segW = fallingBlockW / 3;
                          const sx = -fallingBlockW / 2 + seg * segW;
                          return (
                            <g key={seg}>
                              {seg > 0 && (
                                <line
                                  x1={sx}
                                  y1={-fallingBlockH / 2 + 2}
                                  x2={sx}
                                  y2={fallingBlockH / 2 - 2}
                                  stroke="rgba(255,255,255,0.42)"
                                  strokeWidth={1.3}
                                />
                              )}
                              <rect
                                x={sx + 4}
                                y={-fallingBlockH / 2 + 4}
                                width={segW - 8}
                                height={7}
                                rx={3}
                                fill="rgba(255,255,255,0.34)"
                              />
                            </g>
                          );
                        })}
                        <circle cx={0} cy={3} r={4.8} fill="#FFFFFF" opacity={0.95} />
                      </g>
                    );
                  })}
                </g>
              )}

              {/* HIT LASER BEAMS & PARTICLES (Horizontal strings) */}
              {currentTarget && dropState.phase === 'HIT_BURST' && (
                <g pointerEvents="none">
                  {activeNotes.map((n) => (
                    <line
                      key={`hlaser-${n.stringNumber}-${n.fret}`}
                      x1={H_WELL_LEFT}
                      y1={getHorizontalStringY(n.stringNumber)}
                      x2={H_WELL_RIGHT}
                      y2={getHorizontalStringY(n.stringNumber)}
                      stroke="#FDE68A"
                      strokeWidth={10 * (1 - dropState.hitProgress)}
                      opacity={1 - dropState.hitProgress}
                    />
                  ))}
                  {dropState.particles.map((p, i) => (
                    <rect
                      key={i}
                      x={p.x - p.size / 2}
                      y={p.y - p.size / 2}
                      width={p.size}
                      height={p.size}
                      rx={2}
                      fill={p.color}
                      opacity={p.life}
                      transform={`rotate(${p.life * 180}, ${p.x}, ${p.y})`}
                    />
                  ))}
                </g>
              )}

              {/* MISS FLASH (Horizontal) */}
              {currentTarget && dropState.phase === 'MISSED' && (
                <g pointerEvents="none">
                  {activeNotes.map((n) => (
                    <rect
                      key={`hmiss-${n.stringNumber}-${n.fret}`}
                      x={getHorizontalFretColX(n.fret)}
                      y={H_FRETBOARD_TOP_Y}
                      width={H_COL_W}
                      height={H_FRETBOARD_BOTTOM_Y - H_FRETBOARD_TOP_Y}
                      fill="#DC2626"
                      fillOpacity={0.3 * (1 - dropState.missProgress)}
                    />
                  ))}
                </g>
              )}

              {/* Floating Score Popup */}
              {lastHitPopup && (
                <g
                  pointerEvents="none"
                  transform={`translate(${lastHitPopup.x}, ${
                    lastHitPopup.y - dropState.hitProgress * 32
                  })`}
                  opacity={Math.max(0, 1 - dropState.hitProgress)}
                >
                  <text
                    x={0}
                    y={0}
                    transform={getUprightTextTransform(0, 0, boardRotation)}
                    textAnchor="middle"
                    fontSize="20"
                    fontWeight="900"
                    fontFamily="Plus Jakarta Sans, sans-serif"
                    fill="#FDE68A"
                    stroke="#1C1917"
                    strokeWidth={4}
                    paintOrder="stroke"
                  >
                    {lastHitPopup.label} +{lastHitPopup.points}
                  </text>
                </g>
              )}
              </g>
            </svg>
          ) : (
            <svg
              width={vSvgRot.width}
              height={vSvgRot.height}
              viewBox={vSvgRot.viewBox}
              className={
                isFullscreen
                  ? 'w-full h-full max-w-full max-h-full block select-none'
                  : vSvgRot.isQuarterTurn
                  ? 'w-full max-w-[min(100%,calc(85vh*0.6927))] h-auto mx-auto block select-none'
                  : 'w-full h-auto block select-none'
              }
              role="img"
              aria-label={`Vertical Fretboard Drop game board falling from higher frets to lower frets rotated ${boardRotation} degrees`}
            >
            <defs>
              <linearGradient id="vWellBg" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#19120D" />
                <stop offset="100%" stopColor="#2A1D16" />
              </linearGradient>
              <linearGradient id="vRosewoodSlab" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#3B291F" />
                <stop offset="55%" stopColor="#302018" />
                <stop offset="100%" stopColor="#241811" />
              </linearGradient>
              <clipPath id="boardClip">
                <rect x={BOARD_LEFT - 10} y={0} width={WELL_W + 20} height={BOARD_H} />
              </clipPath>
            </defs>
            <g transform={vSvgRot.transform}>

            {/* Full backdrop */}
            <rect x={0} y={0} width={BOARD_W} height={BOARD_H} fill="url(#vWellBg)" />

            {/* Left rail gravity indicator (High Frets -> Low Frets) */}
            <g transform={getUprightTextTransform(52, 57, boardRotation)}>
              <text
                x={52}
                y={54}
                textAnchor="middle"
                fontSize="10"
                fontWeight="700"
                fontFamily="IBM Plex Mono, monospace"
                fill="#A89886"
              >
                HIGHER
              </text>
              <text
                x={52}
                y={68}
                textAnchor="middle"
                fontSize="10"
                fontWeight="700"
                fontFamily="IBM Plex Mono, monospace"
                fill="#A89886"
              >
                FRETS
              </text>
            </g>
            <path
              d="M 52 78 L 52 108 M 46 102 L 52 110 L 58 102"
              stroke="#C8B8A3"
              strokeWidth={1.8}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />

            {/* Upper drop chute lanes (one vertical lane per string S6..S1) */}
            {STRING_ORDER_X.map((sNum) => {
              const colX = getStringColX(sNum);
              const isTargetCol = targetStringSet.has(sNum);
              const colActive =
                activeStageDef.strings.includes(sNum) || isTargetCol;
              const sx = getStringCenterX(sNum);
              return (
                <g key={`chute-${sNum}`}>
                  <rect
                    x={colX}
                    y={DROP_TOP_Y - 10}
                    width={COL_W}
                    height={FRETBOARD_TOP_Y - DROP_TOP_Y + 10}
                    fill={isTargetCol ? STRING_BLOCK_COLORS[sNum] : '#231812'}
                    fillOpacity={isTargetCol ? 0.14 : colActive ? 0.78 : 0.35}
                  />
                  {/* Subtle top lane label */}
                  <text
                    x={sx}
                    y={16}
                    transform={getUprightTextTransform(sx, 13, boardRotation)}
                    textAnchor="middle"
                    fontSize="10"
                    fontWeight="600"
                    fontFamily="IBM Plex Mono, monospace"
                    fill={isTargetCol ? STRING_BLOCK_COLORS[sNum] : '#6D5C4E'}
                  >
                    S{sNum}
                  </text>
                </g>
              );
            })}

            {/* Rosewood Fretboard (Frets 5 -> 1) */}
            <rect
              x={BOARD_LEFT}
              y={FRETBOARD_TOP_Y}
              width={WELL_W}
              height={NUT_Y - FRETBOARD_TOP_Y}
              rx={4}
              fill="url(#vRosewoodSlab)"
            />

            {/* Open String Row Bay (below Ivory Nut) */}
            <rect
              x={BOARD_LEFT}
              y={OPEN_TOP_Y}
              width={WELL_W}
              height={FRET_ROW_H}
              rx={4}
              fill="#1C140F"
            />

            {/* Pearloid Fretboard Inlays on Fret 3 and Fret 5 */}
            {[3, 5].map((fret) => (
              <circle
                key={`inlay-${fret}`}
                cx={(BOARD_LEFT + BOARD_RIGHT) / 2}
                cy={getFretCenterY(fret)}
                r={10}
                fill="#EDE6D8"
                opacity={0.18}
              />
            ))}

            {/* Dim inactive fret rows */}
            {FRET_ROWS_TOP_DOWN.map((fret) => {
              const rowUsedByTarget = activeNotes.some((n) => n.fret === fret);
              const unlocked = activeStageDef.frets.includes(fret) || rowUsedByTarget;
              if (unlocked) return null;
              return (
                <rect
                  key={`dim-fret-${fret}`}
                  x={BOARD_LEFT}
                  y={getFretTopY(fret)}
                  width={WELL_W}
                  height={FRET_ROW_H}
                  fill="#0D0907"
                  fillOpacity={0.5}
                />
              );
            })}

            {/* Active falling column guide beams (down to each target note!) */}
            {currentTarget && dropState.phase === 'FALLING' &&
              activeNotes.map((n) => (
                <rect
                  key={`beam-${n.stringNumber}-${n.fret}`}
                  x={getStringColX(n.stringNumber) + 6}
                  y={DROP_TOP_Y - 6}
                  width={COL_W - 12}
                  height={getFretCenterY(n.fret) - DROP_TOP_Y + 6}
                  rx={6}
                  fill={n.blockColor}
                  fillOpacity={
                    showGuidePulse ? 0.14 + pulse * 0.08 : 0.06 + pulse * 0.03
                  }
                />
              ))}

            {/* Horizontal Metallic Fret Wires */}
            {[5, 4, 3, 2, 1].map((fret) => (
              <line
                key={`fw-${fret}`}
                x1={BOARD_LEFT}
                y1={getFretTopY(fret)}
                x2={BOARD_RIGHT}
                y2={getFretTopY(fret)}
                stroke={fret === 5 ? '#7D6E60' : '#B9B0A4'}
                strokeWidth={fret === 5 ? 2 : 3}
              />
            ))}

            {/* Ivory Nut Bar between Fret 1 and OPEN */}
            <rect
              x={BOARD_LEFT - 3}
              y={NUT_Y}
              width={WELL_W + 6}
              height={NUT_H}
              rx={2}
              fill="#F3EDE0"
              stroke="#B5AA99"
              strokeWidth={1.2}
            />

            {/* Left Rail Fret Labels (FRET 5 -> FRET 1 -> NUT -> OPEN) */}
            {FRET_ROWS_TOP_DOWN.map((fret) => {
              const isTargetRow = activeNotes.some((n) => n.fret === fret);
              const unlocked = activeStageDef.frets.includes(fret) || isTargetRow;
              const fy = getFretCenterY(fret);
              return (
                <text
                  key={`flbl-${fret}`}
                  x={BOARD_LEFT - 14}
                  y={fy + 4.5}
                  transform={getUprightTextTransform(BOARD_LEFT - 36, fy, boardRotation)}
                  textAnchor="end"
                  fontSize="12.5"
                  fontWeight={isTargetRow ? '800' : '600'}
                  fontFamily="IBM Plex Mono, monospace"
                  fill={isTargetRow ? '#FDE68A' : unlocked ? '#D6C7B2' : '#655549'}
                >
                  {fret === 0 ? 'OPEN' : `FRET ${fret}`}
                </text>
              );
            })}
            <text
              x={BOARD_LEFT - 14}
              y={NUT_Y + 8.5}
              transform={getUprightTextTransform(BOARD_LEFT - 26, NUT_Y + 5, boardRotation)}
              textAnchor="end"
              fontSize="9"
              fontWeight="700"
              fontFamily="IBM Plex Mono, monospace"
              fill="#E7DEC9"
              opacity={0.75}
            >
              NUT
            </text>

            {/* 6 Vertical Guitar Strings (S6 left thickest -> S1 right thinnest) */}
            {STRING_ORDER_X.map((sNum) => {
              const info = GUITAR_STRINGS.find((gs) => gs.stringNumber === sNum)!;
              const cx = getStringCenterX(sNum);
              const isTargetCol = targetStringSet.has(sNum);
              const stringUnlocked = activeStageDef.strings.includes(sNum) || isTargetCol;
              const waveX =
                isTargetCol && dropState.phase === 'HIT_BURST'
                  ? Math.sin(dropState.hitProgress * Math.PI * 10) *
                    8 *
                    (1 - dropState.hitProgress)
                  : 0;

              return (
                <g key={`str-${sNum}`} opacity={stringUnlocked ? 1 : 0.28}>
                  <path
                    d={`M ${cx} ${FRETBOARD_TOP_Y} Q ${cx + waveX} ${(FRETBOARD_TOP_Y + OPEN_BOTTOM_Y) / 2} ${cx} ${OPEN_BOTTOM_Y}`}
                    fill="none"
                    stroke={
                      isTargetCol
                        ? dropState.phase === 'HIT_BURST'
                          ? '#FDE68A'
                          : STRING_BLOCK_COLORS[sNum]
                        : info.isWound
                        ? '#D1BFA7'
                        : '#EFEAE1'
                    }
                    strokeWidth={isTargetCol ? info.thickness + 2.2 : info.thickness + 0.5}
                    opacity={isTargetCol ? 0.96 : 0.72}
                  />

                  {/* Bottom S6..S1 badge rail */}
                  <rect
                    x={cx - 28}
                    y={STRING_BADGE_Y}
                    width={56}
                    height={28}
                    rx={7}
                    fill={isTargetCol ? STRING_BLOCK_COLORS[sNum] : '#2B1F18'}
                    stroke={isTargetCol ? '#FFFFFF' : '#5B4538'}
                    strokeWidth={isTargetCol ? 1.8 : 1}
                  />
                  <text
                    x={cx}
                    y={STRING_BADGE_Y + 18.5}
                    transform={getUprightTextTransform(cx, STRING_BADGE_Y + 14, boardRotation)}
                    textAnchor="middle"
                    fontSize="13"
                    fontWeight="800"
                    fontFamily="IBM Plex Mono, monospace"
                    fill={isTargetCol ? '#FFFFFF' : '#E7DCD0'}
                  >
                    S{sNum}
                  </text>
                </g>
              );
            })}

            {/* Interactive Tap Sockets on every active cell */}
            {STRING_ORDER_X.map((sNum) => {
              const info = GUITAR_STRINGS.find((gs) => gs.stringNumber === sNum)!;
              const cx = getStringCenterX(sNum);
              return FRET_ROWS_TOP_DOWN.map((fret) => {
                const isTargetNote = activeNotes.some(
                  (n) => n.stringNumber === sNum && n.fret === fret
                );
                const cellActive =
                  (activeStageDef.strings.includes(sNum) &&
                    activeStageDef.frets.includes(fret)) ||
                  isTargetNote;
                if (!cellActive) return null;

                const cy = getFretCenterY(fret);
                const soundingMidi = info.openMidi + fret;
                const isWrongSpot =
                  wrongFlash?.stringNumber === sNum && wrongFlash?.fret === fret;

                return (
                  <g
                    key={`cell-${sNum}-${fret}`}
                    onClick={() => handleFretInput(soundingMidi, sNum, fret, false)}
                    className="cursor-pointer"
                  >
                    <rect
                      x={getStringColX(sNum)}
                      y={getFretTopY(fret)}
                      width={COL_W}
                      height={FRET_ROW_H}
                      fill="transparent"
                    />
                    <circle
                      cx={cx}
                      cy={cy}
                      r={6}
                      fill="#1D1510"
                      fillOpacity={0.5}
                      stroke="#8E7B6A"
                      strokeWidth={1.1}
                    />
                    {isWrongSpot && (
                      <g>
                        <circle
                          cx={cx}
                          cy={cy}
                          r={22}
                          fill="#DC2626"
                          fillOpacity={0.3}
                          stroke="#EF4444"
                          strokeWidth={3}
                        />
                        <path
                          d={`M ${cx - 7} ${cy - 7} L ${cx + 7} ${cy + 7} M ${cx + 7} ${cy - 7} L ${cx - 7} ${cy + 7}`}
                          stroke="#FEE2E2"
                          strokeWidth={2.4}
                          strokeLinecap="round"
                        />
                      </g>
                    )}
                  </g>
                );
              });
            })}

            {/* Stacked Missed Stone Tray below S6..S1 badges */}
            <rect
              x={BOARD_LEFT}
              y={506}
              width={WELL_W}
              height={52}
              rx={8}
              fill="#150F0B"
              stroke="#35261D"
              strokeWidth={1}
            />
            {stackedStones.map((stone) => {
              const sx = getStringColX(stone.stringNumber) + 18;
              const sw = COL_W - 36;
              const sh = 12;
              const sy = STONE_TRAY_BOTTOM_Y - 16 - stone.rowFromBottom * (sh + 3);
              return (
                <rect
                  key={stone.id}
                  x={sx}
                  y={sy}
                  width={sw}
                  height={sh}
                  rx={3}
                  fill="#57534E"
                  stroke="#292524"
                  strokeWidth={1.2}
                />
              );
            })}

            {/* PULSING TARGET SOCKETS (Single dot OR entire Chord Shape!) */}
            {currentTarget && dropState.phase === 'FALLING' && (
              <g pointerEvents="none">
                {/* Connecting chord shape outline at target sockets */}
                {currentTarget.isChord && activeNotes.length > 1 && (
                  <polyline
                    fill="none"
                    stroke={CHORD_BAR_COLOR}
                    strokeWidth={4}
                    strokeOpacity={0.55}
                    strokeDasharray="6 4"
                    points={activeNotes
                      .map((n) => `${getStringCenterX(n.stringNumber)},${getFretCenterY(n.fret)}`)
                      .join(' ')}
                  />
                )}
                {activeNotes.map((n) => {
                  const tx = getStringCenterX(n.stringNumber);
                  const ty = getFretCenterY(n.fret);
                  const isRinging =
                    chordMatchedMidis.includes(n.soundingMidi) ||
                    tapLatchedKeys.includes(`${n.stringNumber}-${n.fret}`);
                  const strength = chordStrengthByMidi[n.soundingMidi] ?? 0;

                  return (
                    <g key={`sock-${n.stringNumber}-${n.fret}`}>
                      {/* Vertical drop guide line straight from falling block to socket */}
                      <line
                        x1={tx}
                        y1={Math.max(0, ty - shapeDropOffsetY + fallingBlockH / 2)}
                        x2={tx}
                        y2={ty}
                        stroke={isRinging ? '#10B981' : n.blockColor}
                        strokeWidth={showGuidePulse ? 3 : 1.8}
                        strokeDasharray="5 5"
                        opacity={showGuidePulse ? 0.92 : 0.55}
                      />
                      {/* Shrinking timing ring */}
                      <circle
                        cx={tx}
                        cy={ty}
                        r={ringRadius}
                        fill="none"
                        stroke={
                          isRinging
                            ? '#10B981'
                            : dangerLevel > 0.25
                            ? '#EF4444'
                            : n.blockColor
                        }
                        strokeWidth={isRinging ? 3.2 : 2.3}
                        opacity={isRinging ? 0.95 : 0.78}
                      />
                      {/* Live mic energy halo on chord notes */}
                      {currentTarget.isChord && strength > 0.2 && (
                        <circle
                          cx={tx}
                          cy={ty}
                          r={18 + strength * 8}
                          fill="#10B981"
                          fillOpacity={0.18 + strength * 0.22}
                        />
                      )}
                      {/* Target socket dot */}
                      <circle
                        cx={tx}
                        cy={ty}
                        r={14 + pulse * 2}
                        fill={isRinging ? '#10B981' : n.blockColor}
                        fillOpacity={isRinging ? 0.7 : 0.28}
                        stroke="#FFFFFF"
                        strokeWidth={2.4}
                      />
                      <circle cx={tx} cy={ty} r={6} fill="#FFFFFF" opacity={0.95} />
                    </g>
                  );
                })}
              </g>
            )}

            {/* FALLING BLOCKS / CHORD SHAPE (Descending strictly high fret → low fret!) */}
            {currentTarget && dropState.phase === 'FALLING' && (
              <g pointerEvents="none" clipPath="url(#boardClip)">
                {/* Rigid chord bar connecting all falling notes together */}
                {currentTarget.isChord && activeNotes.length > 1 && (
                  <polyline
                    fill="none"
                    stroke={CHORD_BAR_COLOR}
                    strokeWidth={8}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity={0.85}
                    points={activeNotes
                      .map(
                        (n) =>
                          `${getStringCenterX(n.stringNumber)},${
                            getFretCenterY(n.fret) - shapeDropOffsetY
                          }`
                      )
                      .join(' ')}
                  />
                )}
                {activeNotes.map((n) => {
                  const bx = getStringCenterX(n.stringNumber);
                  const by = getFretCenterY(n.fret) - shapeDropOffsetY;
                  const isRinging =
                    chordMatchedMidis.includes(n.soundingMidi) ||
                    tapLatchedKeys.includes(`${n.stringNumber}-${n.fret}`);
                  const fillCol = isRinging
                    ? '#10B981'
                    : dangerLevel > 0.4
                    ? '#EF4444'
                    : n.blockColor;

                  return (
                    <g
                      key={`fblk-${n.stringNumber}-${n.fret}`}
                      transform={`translate(${bx}, ${by})`}
                    >
                      <rect
                        x={-fallingBlockW / 2 - 4}
                        y={-fallingBlockH / 2 - 4}
                        width={fallingBlockW + 8}
                        height={fallingBlockH + 8}
                        rx={11}
                        fill={fillCol}
                        opacity={0.22 + pulse * 0.14}
                      />
                      <rect
                        x={-fallingBlockW / 2}
                        y={-fallingBlockH / 2}
                        width={fallingBlockW}
                        height={fallingBlockH}
                        rx={8}
                        fill={fillCol}
                        stroke="#FFFFFF"
                        strokeWidth={2.4}
                      />
                      {/* Tetris bevel highlights (NO note letters!) */}
                      {[0, 1, 2].map((seg) => {
                        const segW = fallingBlockW / 3;
                        const sx = -fallingBlockW / 2 + seg * segW;
                        return (
                          <g key={seg}>
                            {seg > 0 && (
                              <line
                                x1={sx}
                                y1={-fallingBlockH / 2 + 2}
                                x2={sx}
                                y2={fallingBlockH / 2 - 2}
                                stroke="rgba(255,255,255,0.42)"
                                strokeWidth={1.3}
                              />
                            )}
                            <rect
                              x={sx + 4}
                              y={-fallingBlockH / 2 + 4}
                              width={segW - 8}
                              height={7}
                              rx={3}
                              fill="rgba(255,255,255,0.34)"
                            />
                          </g>
                        );
                      })}
                      <circle cx={0} cy={3} r={4.8} fill="#FFFFFF" opacity={0.95} />
                    </g>
                  );
                })}
              </g>
            )}

            {/* HIT LASER BEAMS & MULTI-NOTE PARTICLE BURSTS */}
            {currentTarget && dropState.phase === 'HIT_BURST' && (
              <g pointerEvents="none">
                {activeNotes.map((n) => (
                  <line
                    key={`laser-${n.stringNumber}`}
                    x1={getStringCenterX(n.stringNumber)}
                    y1={FRETBOARD_TOP_Y}
                    x2={getStringCenterX(n.stringNumber)}
                    y2={OPEN_BOTTOM_Y}
                    stroke="#FDE68A"
                    strokeWidth={10 * (1 - dropState.hitProgress)}
                    opacity={1 - dropState.hitProgress}
                  />
                ))}
                {dropState.particles.map((p, i) => (
                  <rect
                    key={i}
                    x={p.x - p.size / 2}
                    y={p.y - p.size / 2}
                    width={p.size}
                    height={p.size}
                    rx={2}
                    fill={p.color}
                    opacity={p.life}
                    transform={`rotate(${p.life * 180}, ${p.x}, ${p.y})`}
                  />
                ))}
              </g>
            )}

            {/* MISS FLASH */}
            {currentTarget && dropState.phase === 'MISSED' && (
              <g pointerEvents="none">
                {activeNotes.map((n) => (
                  <rect
                    key={`miss-${n.stringNumber}-${n.fret}`}
                    x={getStringColX(n.stringNumber)}
                    y={FRETBOARD_TOP_Y}
                    width={COL_W}
                    height={OPEN_BOTTOM_Y - FRETBOARD_TOP_Y}
                    fill="#DC2626"
                    fillOpacity={0.3 * (1 - dropState.missProgress)}
                  />
                ))}
              </g>
            )}

            {/* Floating Score Popup */}
            {lastHitPopup && (
              <g
                pointerEvents="none"
                transform={`translate(${lastHitPopup.x}, ${
                  lastHitPopup.y - dropState.hitProgress * 32
                })`}
                opacity={Math.max(0, 1 - dropState.hitProgress)}
              >
                <text
                  x={0}
                  y={0}
                  transform={getUprightTextTransform(0, 0, boardRotation)}
                  textAnchor="middle"
                  fontSize="20"
                  fontWeight="900"
                  fontFamily="Plus Jakarta Sans, sans-serif"
                  fill="#FDE68A"
                  stroke="#1C1917"
                  strokeWidth={4}
                  paintOrder="stroke"
                >
                  {lastHitPopup.label} +{lastHitPopup.points}
                </text>
              </g>
            )}
            </g>
          </svg>
          );
          })()}

          {/* Paused Overlay */}
          {screen === 'PAUSED' && (
            <div className="absolute inset-0 bg-black/55 backdrop-blur-[1px] flex items-center justify-center p-4">
              <div className="bg-[var(--cn-surface)] border border-[var(--cn-border)] rounded-2xl px-6 py-5 text-center space-y-3 shadow-lg max-w-xs w-full">
                <h3 className="font-serif text-xl font-semibold text-[var(--cn-ink)]">Paused</h3>
                <p className="text-xs text-[var(--cn-ink-muted)]">
                  Position your fingers over the fretboard and press Resume!
                </p>
                <button
                  type="button"
                  onClick={() => setScreen('PLAYING')}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--cn-accent)] text-white text-sm font-semibold hover:bg-[var(--cn-accent-hover)] transition-colors cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" />
                  Resume
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Minimal Status Footer (NO note names!) */}
        <div
          className={`flex flex-wrap items-center justify-between gap-2 text-xs shrink-0 ${
            isFullscreen ? 'text-[#C8B8A3]' : 'text-[var(--cn-ink-muted)]'
          }`}
        >
          <span>
            {isHorizontalBoard
              ? 'Top = S1 (thin high string) · Bottom = S6 (thick low string) · Ivory bar = Nut (Open on left)'
              : 'Left = S6 (thick low string) · Right = S1 (thin high string) · Ivory bar = Nut (Open below)'}
            {isFullscreen ? ' · Press Esc to exit full screen' : ''}
          </span>
          {micActive && (
            <span
              className={`font-mono tabular-nums ${
                isFullscreen ? 'text-[#34D399]' : 'text-[var(--cn-accent)]'
              }`}
            >
              Mic live ·{' '}
              {currentTarget?.isChord
                ? `Chord mode (${detectedChordCount}/${activeNotes.length})`
                : latestPitch
                ? 'Detecting vibration…'
                : 'Listening for guitar'}
            </span>
          )}
        </div>
      </div>
    </section>
  );
};
