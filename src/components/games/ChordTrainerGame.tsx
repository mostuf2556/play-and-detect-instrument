import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Mic,
  MicOff,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Timer,
  Trophy,
  Volume2,
} from 'lucide-react';
import { GUITAR_STRINGS, NOTE_NAMES } from '../../types/music';
import { guitarSynth } from '../../audio/guitarSynth';
import {
  CHORD_METHOD_META,
  ChordCandidateDef,
  ChordCandidateScore,
  ChordDetectionConfig,
  ChordDetectionMethod,
  ChordStrictness,
  DEFAULT_CHORD_CONFIG,
  HarmonicSuppressionLevel,
  MethodComparisonRow,
  SpectrumFrame,
  compareChordMethods,
  detectOpenChordWithConfig,
} from '../../audio/chordDetector';
import { MicPermissionBanner } from '../MicPermissionBanner';

const CONFIG_SAVE_KEY = 'corda-note-chord-config-v1';

const SETUP_PRESETS: Array<{
  id: string;
  label: string;
  config: Partial<ChordDetectionConfig>;
}> = [
  {
    id: 'acoustic',
    label: 'Acoustic / Laptop',
    config: {
      method: 'chroma',
      strictness: 'balanced',
      rmsThreshold: 0.012,
      toleranceSemitones: 0.45,
      bassBoost: true,
      harmonicSuppression: 'medium',
      confirmFrames: 2,
    },
  },
  {
    id: 'quiet',
    label: 'Quiet mic',
    config: {
      method: 'chroma',
      strictness: 'relaxed',
      rmsThreshold: 0.006,
      toleranceSemitones: 0.55,
      bassBoost: true,
      harmonicSuppression: 'medium',
      confirmFrames: 2,
    },
  },
  {
    id: 'strict',
    label: 'Strict / Noisy room',
    config: {
      method: 'contrast',
      strictness: 'strict',
      rmsThreshold: 0.022,
      toleranceSemitones: 0.35,
      bassBoost: true,
      harmonicSuppression: 'high',
      confirmFrames: 3,
    },
  },
  {
    id: 'electric',
    label: 'Electric / Close mic',
    config: {
      method: 'fundamental',
      strictness: 'balanced',
      rmsThreshold: 0.015,
      toleranceSemitones: 0.35,
      bassBoost: false,
      harmonicSuppression: 'low',
      confirmFrames: 2,
    },
  },
];

function loadChordConfig(): ChordDetectionConfig {
  try {
    const raw = localStorage.getItem(CONFIG_SAVE_KEY);
    if (!raw) return DEFAULT_CHORD_CONFIG;
    const p = JSON.parse(raw) as Partial<ChordDetectionConfig>;
    return {
      method:
        p.method === 'chroma' ||
        p.method === 'fundamental' ||
        p.method === 'contrast' ||
        p.method === 'raw'
          ? p.method
          : DEFAULT_CHORD_CONFIG.method,
      strictness:
        p.strictness === 'relaxed' || p.strictness === 'balanced' || p.strictness === 'strict'
          ? p.strictness
          : DEFAULT_CHORD_CONFIG.strictness,
      rmsThreshold:
        typeof p.rmsThreshold === 'number' && p.rmsThreshold >= 0.004 && p.rmsThreshold <= 0.05
          ? p.rmsThreshold
          : DEFAULT_CHORD_CONFIG.rmsThreshold,
      toleranceSemitones:
        typeof p.toleranceSemitones === 'number' &&
        p.toleranceSemitones >= 0.2 &&
        p.toleranceSemitones <= 0.8
          ? p.toleranceSemitones
          : DEFAULT_CHORD_CONFIG.toleranceSemitones,
      bassBoost:
        typeof p.bassBoost === 'boolean' ? p.bassBoost : DEFAULT_CHORD_CONFIG.bassBoost,
      harmonicSuppression:
        p.harmonicSuppression === 'off' ||
        p.harmonicSuppression === 'low' ||
        p.harmonicSuppression === 'medium' ||
        p.harmonicSuppression === 'high'
          ? p.harmonicSuppression
          : DEFAULT_CHORD_CONFIG.harmonicSuppression,
      confirmFrames:
        typeof p.confirmFrames === 'number' && p.confirmFrames >= 1 && p.confirmFrames <= 6
          ? Math.round(p.confirmFrames)
          : DEFAULT_CHORD_CONFIG.confirmFrames,
    };
  } catch {
    return DEFAULT_CHORD_CONFIG;
  }
}

interface OpenChordDef {
  id: string;
  symbol: string;
  name: string;
  /** Fret per string 6 -> 1 (-1 = muted) */
  frets: [number, number, number, number, number, number];
  /** Suggested finger numbers 6 -> 1 */
  fingers: [number, number, number, number, number, number];
  color: string;
}

const OPEN_CHORDS: OpenChordDef[] = [
  { id: 'Em', symbol: 'Em', name: 'E minor', frets: [0, 2, 2, 0, 0, 0], fingers: [0, 2, 3, 0, 0, 0], color: '#1D4ED8' },
  { id: 'Am', symbol: 'Am', name: 'A minor', frets: [-1, 0, 2, 2, 1, 0], fingers: [0, 0, 2, 3, 1, 0], color: '#1D4ED8' },
  { id: 'E', symbol: 'E', name: 'E major', frets: [0, 2, 2, 1, 0, 0], fingers: [0, 2, 3, 1, 0, 0], color: '#1D4ED8' },
  { id: 'A', symbol: 'A', name: 'A major', frets: [-1, 0, 2, 2, 2, 0], fingers: [0, 0, 1, 2, 3, 0], color: '#1D4ED8' },
  { id: 'C', symbol: 'C', name: 'C major', frets: [-1, 3, 2, 0, 1, 0], fingers: [0, 3, 2, 0, 1, 0], color: '#1D4ED8' },
  { id: 'G', symbol: 'G', name: 'G major', frets: [3, 2, 0, 0, 0, 3], fingers: [2, 1, 0, 0, 0, 3], color: '#1D4ED8' },
  { id: 'D', symbol: 'D', name: 'D major', frets: [-1, -1, 0, 2, 3, 2], fingers: [0, 0, 0, 1, 3, 2], color: '#1D4ED8' },
  { id: 'Dm', symbol: 'Dm', name: 'D minor', frets: [-1, -1, 0, 2, 3, 1], fingers: [0, 0, 0, 2, 3, 1], color: '#1D4ED8' },
];

// String open MIDI ordered 6 -> 1 matching OPEN_CHORDS.frets index
const STRING_OPEN_MIDIS: [number, number, number, number, number, number] = [
  40, 45, 50, 55, 59, 64,
];

function getChordMidis(chord: OpenChordDef): number[] {
  const midis: number[] = [];
  chord.frets.forEach((f, idx) => {
    if (f >= 0) {
      const strNum = (6 - idx) as 1 | 2 | 3 | 4 | 5 | 6;
      const info = GUITAR_STRINGS.find((s) => s.stringNumber === strNum);
      if (info) midis.push(info.openMidi + f);
    }
  });
  return Array.from(new Set(midis));
}

function getChordPitchClasses(chord: OpenChordDef): number[] {
  const pcs = new Set<number>();
  chord.frets.forEach((f, idx) => {
    if (f >= 0) {
      pcs.add((STRING_OPEN_MIDIS[idx] + f) % 12);
    }
  });
  return Array.from(pcs).sort((a, b) => a - b);
}

const ALL_CHORD_CANDIDATES: ChordCandidateDef[] = OPEN_CHORDS.map((c) => ({
  id: c.id,
  symbol: c.symbol,
  targetMidis: getChordMidis(c),
}));

interface WrongDot {
  stringIdx: number; // 0 (S6) .. 5 (S1)
  fret: number; // 0 (open) .. 3
  pitchClass: number;
  label: string;
}

/**
 * Maps each detected wrong/extra pitch class to the most intuitive fret (0–3)
 * on the 6-string diagram so the player sees exactly which string/fret is off.
 * Prefers positions on the same string where a target note or muted string is off.
 */
function mapExtraPitchClassesToDots(
  chord: OpenChordDef,
  extraPitchClasses: number[],
  detectedChordId: string | null
): WrongDot[] {
  const detectedDef = detectedChordId
    ? OPEN_CHORDS.find((c) => c.id === detectedChordId) ?? null
    : null;
  const dots: WrongDot[] = [];
  const usedStrings = new Set<number>();

  for (const pc of extraPitchClasses) {
    let best: { stringIdx: number; fret: number; priority: number } | null = null;

    // 1. If a known wrong chord is detected (e.g. E instead of Em), highlight its exact differing fret position
    if (detectedDef) {
      for (let s = 0; s < 6; s++) {
        const df = detectedDef.frets[s];
        if (df >= 0 && (STRING_OPEN_MIDIS[s] + df) % 12 === pc && df !== chord.frets[s]) {
          const priority = usedStrings.has(s) ? 10 : 1;
          if (!best || priority < best.priority) {
            best = { stringIdx: s, fret: df, priority };
          }
        }
      }
    }

    // 2. Otherwise pick an unused low-fret position (preferring open muted string or fret 1–3)
    if (!best) {
      for (let s = 0; s < 6; s++) {
        const openPc = STRING_OPEN_MIDIS[s] % 12;
        for (let f = 0; f <= 3; f++) {
          if ((openPc + f) % 12 !== pc) continue;
          const isTarget = chord.frets[s] === f;
          if (isTarget) continue;
          let priority = 5 + f;
          if (f === 0 && chord.frets[s] === -1) priority = 2; // accidental open muted string
          else if (chord.frets[s] >= 0 && f === 0) priority = 3; // open string rung instead of fretted
          if (usedStrings.has(s)) priority += 10;
          if (!best || priority < best.priority) {
            best = { stringIdx: s, fret: f, priority };
          }
        }
      }
    }

    if (best) {
      usedStrings.add(best.stringIdx);
      dots.push({
        stringIdx: best.stringIdx,
        fret: best.fret,
        pitchClass: pc,
        label: NOTE_NAMES[pc],
      });
    }
  }

  return dots;
}

const SAVE_KEY = 'corda-note-chord-trainer-v1';

function loadBestChanges(): number {
  try {
    const val = Number(localStorage.getItem(SAVE_KEY) || 0);
    return Number.isFinite(val) ? val : 0;
  } catch {
    return 0;
  }
}

const TARGET_COLOR = '#1D4ED8'; // Cobalt — target positions waiting to be played
const MATCH_COLOR = '#0F6B4E'; // Emerald — detected & matched positions
const WRONG_COLOR = '#DC2626'; // Crimson — detected wrong / extra notes

const ChordDiagramSvg: React.FC<{
  chord: OpenChordDef;
  size?: 'sm' | 'lg';
  matchedPitchClasses?: Set<number>;
  wrongDots?: WrongDot[];
}> = ({ chord, size = 'lg', matchedPitchClasses, wrongDots = [] }) => {
  const isLg = size === 'lg';
  const width = isLg ? 204 : 96;
  const height = isLg ? 206 : 104;
  const left = isLg ? 32 : 16;
  const top = isLg ? 38 : 20;
  const colGap = isLg ? 28 : 12.5;
  const rowGap = isLg ? 36 : 17.5;
  const dotR = isLg ? 11 : 5;

  const wrongByStringFret = new Set(wrongDots.map((d) => `${d.stringIdx}-${d.fret}`));

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className={isLg ? 'w-52 h-auto mx-auto' : 'w-20 h-auto'}
    >
      {/* Nut */}
      <line
        x1={left}
        y1={top}
        x2={left + colGap * 5}
        y2={top}
        stroke="var(--cn-ink)"
        strokeWidth={isLg ? 4 : 2.5}
        strokeLinecap="round"
      />
      {/* Fret wires */}
      {[1, 2, 3, 4].map((r) => (
        <line
          key={r}
          x1={left}
          y1={top + r * rowGap}
          x2={left + colGap * 5}
          y2={top + r * rowGap}
          stroke="var(--cn-border-strong)"
          strokeWidth={1.2}
        />
      ))}
      {/* Fret numbers (large diagram) */}
      {isLg &&
        [1, 2, 3, 4].map((f) => (
          <text
            key={f}
            x={left - 16}
            y={top + (f - 0.5) * rowGap + 4}
            textAnchor="middle"
            fontSize={10}
            fontFamily="monospace"
            fill="var(--cn-ink-muted)"
          >
            {f}
          </text>
        ))}
      {/* Strings */}
      {[0, 1, 2, 3, 4, 5].map((c) => {
        const hasWrong = wrongDots.some((d) => d.stringIdx === c);
        const fret = chord.frets[c];
        const isMatchedString =
          fret >= 0 && matchedPitchClasses?.has((STRING_OPEN_MIDIS[c] + fret) % 12);
        return (
          <line
            key={c}
            x1={left + c * colGap}
            y1={top}
            x2={left + c * colGap}
            y2={top + 4 * rowGap}
            stroke={isLg && hasWrong ? WRONG_COLOR : isLg && isMatchedString ? MATCH_COLOR : 'var(--cn-ink-muted)'}
            strokeOpacity={isLg && (hasWrong || isMatchedString) ? 0.75 : 1}
            strokeWidth={isLg ? Math.max(1.1, 2.3 - c * 0.22) : 1}
          />
        );
      })}
      {/* String labels at bottom (large diagram) */}
      {isLg &&
        ['E', 'A', 'D', 'G', 'B', 'e'].map((lbl, idx) => (
          <text
            key={idx}
            x={left + idx * colGap}
            y={top + 4 * rowGap + 17}
            textAnchor="middle"
            fontSize={10}
            fontFamily="monospace"
            fill="var(--cn-ink-muted)"
          >
            {lbl}
          </text>
        ))}

      {/* Target Open / Mute markers & Finger dots */}
      {chord.frets.map((fret, idx) => {
        const x = left + idx * colGap;
        if (fret === -1) {
          const mutedWrong = isLg && wrongByStringFret.has(`${idx}-0`);
          return (
            <g key={idx}>
              {mutedWrong && (
                <circle
                  cx={x}
                  cy={top - 14}
                  r={9}
                  fill={WRONG_COLOR}
                  fillOpacity={0.18}
                  stroke={WRONG_COLOR}
                  strokeWidth={1.6}
                />
              )}
              <text
                x={x}
                y={top - (isLg ? 10 : 6)}
                textAnchor="middle"
                fontSize={isLg ? 13 : 8}
                fill={WRONG_COLOR}
                fontWeight={700}
              >
                ×
              </text>
            </g>
          );
        }
        const pc = (STRING_OPEN_MIDIS[idx] + fret) % 12;
        const isMatched = Boolean(matchedPitchClasses?.has(pc));
        const dotColor = isLg ? (isMatched ? MATCH_COLOR : TARGET_COLOR) : chord.color;

        if (fret === 0) {
          return (
            <g key={idx}>
              {isLg && isMatched && (
                <circle
                  cx={x}
                  cy={top - 14}
                  r={9.5}
                  fill={MATCH_COLOR}
                  fillOpacity={0.18}
                />
              )}
              <circle
                cx={x}
                cy={top - (isLg ? 14 : 7)}
                r={isLg ? 5.5 : 2.5}
                fill={isLg && isMatched ? MATCH_COLOR : 'none'}
                stroke={dotColor}
                strokeWidth={isLg ? 2 : 1.6}
              />
            </g>
          );
        }

        const y = top + (fret - 0.5) * rowGap;
        return (
          <g key={idx}>
            {isLg && isMatched && (
              <circle
                cx={x}
                cy={y}
                r={dotR + 4.5}
                fill={MATCH_COLOR}
                fillOpacity={0.22}
              />
            )}
            <circle cx={x} cy={y} r={dotR} fill={dotColor} />
            {isLg && chord.fingers[idx] > 0 && (
              <text
                x={x}
                y={y + 4}
                textAnchor="middle"
                fontSize={11}
                fill="#FFFFFF"
                fontWeight={700}
              >
                {chord.fingers[idx]}
              </text>
            )}
          </g>
        );
      })}

      {/* Detected WRONG / EXTRA dots in Crimson */}
      {isLg &&
        wrongDots.map((dot, idx) => {
          // If this wrong dot is on a muted string's open note, the crimson ring is already drawn around × above
          if (dot.fret === 0 && chord.frets[dot.stringIdx] === -1) return null;
          const x = left + dot.stringIdx * colGap;
          if (dot.fret === 0) {
            // Open string accidentally ringing where a fretted note is required
            return (
              <g key={`wrong-${idx}`}>
                <circle cx={x} cy={top - 14} r={8} fill={WRONG_COLOR} fillOpacity={0.2} />
                <circle cx={x} cy={top - 14} r={5.5} fill={WRONG_COLOR} stroke="#FFFFFF" strokeWidth={1.2} />
              </g>
            );
          }
          const y = top + (dot.fret - 0.5) * rowGap;
          return (
            <g key={`wrong-${idx}`}>
              <circle cx={x} cy={y} r={dotR + 3.5} fill={WRONG_COLOR} fillOpacity={0.2} />
              <circle
                cx={x}
                cy={y}
                r={dotR - 0.5}
                fill={WRONG_COLOR}
                stroke="#FFFFFF"
                strokeWidth={1.8}
              />
              <text
                x={x}
                y={y + 3.5}
                textAnchor="middle"
                fontSize={9.5}
                fill="#FFFFFF"
                fontWeight={700}
              >
                {dot.label}
              </text>
            </g>
          );
        })}
    </svg>
  );
};

interface ChordTrainerGameProps {
  micActive: boolean;
  micError: string | null;
  micPermission: 'prompt' | 'granted' | 'denied' | 'unsupported';
  effectiveRmsThreshold?: number;
  onStartMic: () => Promise<boolean>;
  onStopMic: () => void;
  onRegisterSpectrumHandler: (handler: ((frame: SpectrumFrame) => void) | null) => void;
  onBackToHub: () => void;
}

export const ChordTrainerGame: React.FC<ChordTrainerGameProps> = ({
  micActive,
  micError,
  micPermission,
  effectiveRmsThreshold,
  onStartMic,
  onStopMic,
  onRegisterSpectrumHandler,
  onBackToHub,
}) => {
  const [phase, setPhase] = useState<'menu' | 'playing' | 'summary'>('menu');
  const [selectedIds, setSelectedIds] = useState<string[]>(['Em', 'Am', 'C', 'G']);
  const [mode, setMode] = useState<'free' | '60s'>('60s');
  const [bestChanges, setBestChanges] = useState<number>(loadBestChanges);
  const [config, setConfig] = useState<ChordDetectionConfig>(loadChordConfig);
  const [showSetup, setShowSetup] = useState(false);

  const [currentChordId, setCurrentChordId] = useState<string>('Em');
  const [changes, setChanges] = useState(0);
  const [timeLeft, setTimeLeft] = useState(60);
  const [matchedPcs, setMatchedPcs] = useState<number[]>([]);
  const [extraPcs, setExtraPcs] = useState<number[]>([]);
  const [detectedChordId, setDetectedChordId] = useState<string | null>(null);
  const [detectedConfidence, setDetectedConfidence] = useState<number>(0);
  const [justMatched, setJustMatched] = useState(false);

  // Live diagnostics for tuning & method comparison
  const [liveRms, setLiveRms] = useState(0);
  const [liveChroma, setLiveChroma] = useState<number[]>(() => new Array(12).fill(0));
  const [rankedChords, setRankedChords] = useState<ChordCandidateScore[]>([]);
  const [comparisonRows, setComparisonRows] = useState<MethodComparisonRow[]>([]);

  const seenPcAtRef = useRef<Record<number, number>>({});
  const seenExtraPcAtRef = useRef<Record<number, number>>({});
  const lastDetectedChordRef = useRef<{ id: string | null; confidence: number; at: number }>({
    id: null,
    confidence: 0,
    at: 0,
  });
  const matchStreakRef = useRef(0);
  const cooldownRef = useRef(0);
  const lastUiRef = useRef(0);
  const lastCompareRef = useRef(0);
  const currentChordRef = useRef<OpenChordDef>(OPEN_CHORDS[0]);
  const poolRef = useRef<OpenChordDef[]>(OPEN_CHORDS.slice(0, 4));
  const configRef = useRef<ChordDetectionConfig>(config);
  const showSetupRef = useRef<boolean>(showSetup);

  useEffect(() => {
    configRef.current = config;
    try {
      localStorage.setItem(CONFIG_SAVE_KEY, JSON.stringify(config));
    } catch {
      // ignore storage errors
    }
  }, [config]);

  const prevHubRmsRef = useRef<number | undefined>(effectiveRmsThreshold);
  useEffect(() => {
    if (
      effectiveRmsThreshold !== undefined &&
      prevHubRmsRef.current !== undefined &&
      Math.abs(effectiveRmsThreshold - prevHubRmsRef.current) > 0.0005
    ) {
      const clamped = Math.max(0.005, Math.min(0.035, Math.round(effectiveRmsThreshold * 1000) / 1000));
      setConfig((prev) => ({ ...prev, rmsThreshold: clamped }));
    }
    prevHubRmsRef.current = effectiveRmsThreshold;
  }, [effectiveRmsThreshold]);

  useEffect(() => {
    showSetupRef.current = showSetup;
  }, [showSetup]);

  const chordPool = useMemo(
    () => OPEN_CHORDS.filter((c) => selectedIds.includes(c.id)),
    [selectedIds]
  );

  const currentChord = useMemo(
    () => OPEN_CHORDS.find((c) => c.id === currentChordId) ?? chordPool[0] ?? OPEN_CHORDS[0],
    [currentChordId, chordPool]
  );

  const targetMidis = useMemo(() => getChordMidis(currentChord), [currentChord]);
  const targetPcs = useMemo(() => getChordPitchClasses(currentChord), [currentChord]);
  const targetPcSet = useMemo(() => new Set(targetPcs), [targetPcs]);
  const matchedPcSet = useMemo(() => new Set(matchedPcs), [matchedPcs]);
  const extraPcSet = useMemo(() => new Set(extraPcs), [extraPcs]);
  const wrongDots = useMemo(
    () => mapExtraPitchClassesToDots(currentChord, extraPcs, detectedChordId),
    [currentChord, extraPcs, detectedChordId]
  );
  const detectedChordDef = useMemo(
    () => (detectedChordId ? OPEN_CHORDS.find((c) => c.id === detectedChordId) ?? null : null),
    [detectedChordId]
  );

  const activeMethodMeta = useMemo(
    () => CHORD_METHOD_META.find((m) => m.id === config.method) ?? CHORD_METHOD_META[0],
    [config.method]
  );

  useEffect(() => {
    currentChordRef.current = currentChord;
    poolRef.current = chordPool;
  }, [currentChord, chordPool]);

  const updateConfig = useCallback((patch: Partial<ChordDetectionConfig>) => {
    matchStreakRef.current = 0;
    setConfig((prev) => ({ ...prev, ...patch }));
  }, []);

  const advanceChord = useCallback((countAsMatch: boolean) => {
    const pool = poolRef.current;
    const prevId = currentChordRef.current.id;
    const candidates = pool.filter((c) => c.id !== prevId);
    const next =
      candidates.length > 0
        ? candidates[Math.floor(Math.random() * candidates.length)]
        : pool[0] ?? OPEN_CHORDS[0];

    seenPcAtRef.current = {};
    seenExtraPcAtRef.current = {};
    lastDetectedChordRef.current = { id: null, confidence: 0, at: 0 };
    matchStreakRef.current = 0;
    cooldownRef.current = performance.now() + 480;
    setMatchedPcs([]);
    setExtraPcs([]);
    setDetectedChordId(null);
    setDetectedConfidence(0);
    setRankedChords([]);
    setComparisonRows([]);

    if (countAsMatch) {
      setJustMatched(true);
      setChanges((c) => c + 1);
      window.setTimeout(() => {
        setJustMatched(false);
        setCurrentChordId(next.id);
      }, 300);
    } else {
      setCurrentChordId(next.id);
    }
  }, []);

  // Polyphonic FFT detector using user-selected method, harmonic suppression, and strict advance gate.
  useEffect(() => {
    if (phase !== 'playing') {
      onRegisterSpectrumHandler(null);
      return;
    }

    const handler = (frame: SpectrumFrame) => {
      const now = frame.timestamp;
      if (now < cooldownRef.current) return;

      const cfg = configRef.current;
      const chord = currentChordRef.current;
      const expectedPcs = getChordPitchClasses(chord);
      const expectedPcSet = new Set(expectedPcs);

      const detection = detectOpenChordWithConfig(frame, ALL_CHORD_CANDIDATES, chord.id, cfg);
      const { analysis, detectedChord, targetEvaluation, ranked } = detection;

      if (analysis.isLoudEnough) {
        for (const pc of analysis.activePitchClasses) {
          if (expectedPcSet.has(pc)) {
            seenPcAtRef.current[pc] = now;
          } else {
            seenExtraPcAtRef.current[pc] = now;
          }
        }
        if (detectedChord) {
          lastDetectedChordRef.current = {
            id: detectedChord.id,
            confidence: detectedChord.confidence,
            at: now,
          };
        }
      }

      const holdMs = 460;
      const activeMatchedPcs = expectedPcs.filter(
        (pc) => seenPcAtRef.current[pc] !== undefined && now - seenPcAtRef.current[pc] <= holdMs
      );
      const activeExtraPcs = Object.entries(seenExtraPcAtRef.current)
        .filter(([, ts]) => now - ts <= holdMs)
        .map(([pc]) => Number(pc))
        .filter((pc) => !expectedPcSet.has(pc))
        .sort((a, b) => a - b);

      const detectedFresh = now - lastDetectedChordRef.current.at <= holdMs;
      const activeDetectedId = detectedFresh ? lastDetectedChordRef.current.id : null;
      const activeConfidence = detectedFresh ? lastDetectedChordRef.current.confidence : 0;

      if (now - lastUiRef.current > 70) {
        lastUiRef.current = now;
        setLiveRms(frame.rms);
        setMatchedPcs(activeMatchedPcs);
        setExtraPcs(activeExtraPcs);
        setDetectedChordId(activeDetectedId);
        setDetectedConfidence(activeConfidence);
        if (analysis.isLoudEnough) {
          setLiveChroma(analysis.chroma);
          setRankedChords(ranked.slice(0, 3));
        }
      }

      // Evaluate all 4 methods on the same loud frame while Detection setup is open
      if (showSetupRef.current && analysis.isLoudEnough && now - lastCompareRef.current > 85) {
        lastCompareRef.current = now;
        setComparisonRows(compareChordMethods(frame, ALL_CHORD_CANDIDATES, chord.id, cfg));
      }

      // Hold the chord steady while the user is inspecting/tuning Detection setup
      if (showSetupRef.current) {
        matchStreakRef.current = 0;
        return;
      }

      // STRICT MATCH GATE:
      // Never step to the next chord unless the detected chord actually matches the target chord
      // and passes the selected strictness rule.
      const extraClean = cfg.strictness === 'relaxed' ? true : activeExtraPcs.length === 0;
      const isStrictMatch = Boolean(
        analysis.isLoudEnough &&
          detectedChord &&
          detectedChord.id === chord.id &&
          targetEvaluation?.isAcceptedMatch &&
          extraClean
      );

      if (isStrictMatch) {
        matchStreakRef.current += 1;
        if (matchStreakRef.current >= cfg.confirmFrames) {
          advanceChord(true);
        }
      } else {
        matchStreakRef.current = 0;
      }
    };

    onRegisterSpectrumHandler(handler);
    return () => onRegisterSpectrumHandler(null);
  }, [phase, onRegisterSpectrumHandler, advanceChord]);

  // Pause 60s countdown while Detection setup is open so tuning never steals time
  useEffect(() => {
    if (phase !== 'playing' || mode !== '60s' || showSetup) return;
    const id = window.setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          window.clearInterval(id);
          setPhase('summary');
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase, mode, showSetup]);

  useEffect(() => {
    if (phase === 'summary' && mode === '60s' && changes > bestChanges) {
      setBestChanges(changes);
      try {
        localStorage.setItem(SAVE_KEY, String(changes));
      } catch {
        // ignore
      }
    }
  }, [phase, mode, changes, bestChanges]);

  const toggleChord = (id: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) {
        if (prev.length <= 2) return prev; // Keep at least 2 chords for switching
        return prev.filter((x) => x !== id);
      }
      return [...prev, id];
    });
  };

  const startSession = () => {
    const startChord = chordPool[0] ?? OPEN_CHORDS[0];
    setCurrentChordId(startChord.id);
    setChanges(0);
    setTimeLeft(60);
    setMatchedPcs([]);
    setExtraPcs([]);
    setDetectedChordId(null);
    setDetectedConfidence(0);
    setRankedChords([]);
    setComparisonRows([]);
    seenPcAtRef.current = {};
    seenExtraPcAtRef.current = {};
    lastDetectedChordRef.current = { id: null, confidence: 0, at: 0 };
    matchStreakRef.current = 0;
    cooldownRef.current = 0;
    setJustMatched(false);
    setPhase('playing');
    guitarSynth.playChord(getChordMidis(startChord), 1.4, 0.24);
    if (!micActive && micPermission !== 'denied' && micPermission !== 'unsupported') {
      void onStartMic();
    }
  };

  const hasWrongChord = Boolean(detectedChordDef && detectedChordDef.id !== currentChord.id);
  const hasExtraNotes = extraPcs.length > 0;
  const statusMessage = justMatched
    ? { text: `Matched ${currentChord.symbol}!`, tone: 'match' as const }
    : hasWrongChord
    ? {
        text: `Heard ${detectedChordDef!.symbol}${detectedConfidence > 0 ? ` (${detectedConfidence}%)` : ''} — adjust red notes to match ${currentChord.symbol}`,
        tone: 'wrong' as const,
      }
    : hasExtraNotes
    ? {
        text: `Extra note${extraPcs.length === 1 ? '' : 's'} heard: ${extraPcs.map((pc) => NOTE_NAMES[pc]).join(', ')} — fix red dots`,
        tone: 'wrong' as const,
      }
    : matchedPcs.length > 0
    ? {
        text: `Hearing ${matchedPcs.length}/${targetPcs.length} chord notes (${matchedPcs.map((pc) => NOTE_NAMES[pc]).join(', ')})${
          showSetup && matchedPcs.length === targetPcs.length ? ' — held while setup is open' : ' — strum all strings cleanly'
        }`,
        tone: showSetup && matchedPcs.length === targetPcs.length ? ('match' as const) : ('partial' as const),
      }
    : {
        text: showSetup
          ? 'Setup open (chord held) — strum to compare all 4 engines'
          : 'Strum the chord — detected notes light up right on the diagram',
        tone: 'idle' as const,
      };

  const rmsBarMax = 0.05;
  const liveRmsPct = Math.min(100, (liveRms / rmsBarMax) * 100);
  const gatePct = Math.min(100, (config.rmsThreshold / rmsBarMax) * 100);
  const rmsClearsGate = liveRms >= config.rmsThreshold * 0.85;

  const renderDetectionSetupPanel = () => (
    <div className="bg-[var(--cn-surface-soft)] border border-[var(--cn-border)] rounded-2xl p-4 sm:p-5 space-y-4 text-left">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="font-serif text-base font-semibold text-[var(--cn-ink)]">
            Detection setup & comparison
          </h3>
          <p className="text-xs text-[var(--cn-ink-2)]">
            {phase === 'playing'
              ? 'Chord & timer are paused while setup is open. Strum once to compare all 4 engines.'
              : 'Pick a preset or tune how the mic identifies open guitar chords. Saved automatically.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => updateConfig(DEFAULT_CHORD_CONFIG)}
          className="px-2.5 py-1 text-[11px] font-semibold rounded-md border border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink-2)] hover:text-[var(--cn-ink)] cursor-pointer"
        >
          Reset defaults
        </button>
      </div>

      {/* Quick Presets */}
      <div className="space-y-1.5">
        <span className="text-[11px] font-semibold text-[var(--cn-ink-2)]">Quick presets</span>
        <div className="flex flex-wrap gap-1.5">
          {SETUP_PRESETS.map((preset) => {
            const isActive =
              config.method === preset.config.method &&
              config.strictness === preset.config.strictness &&
              config.harmonicSuppression === preset.config.harmonicSuppression &&
              Math.abs(config.rmsThreshold - (preset.config.rmsThreshold ?? config.rmsThreshold)) < 0.001;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => updateConfig(preset.config)}
                className={`px-2.5 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                  isActive
                    ? 'border-[var(--cn-accent-2)] bg-[var(--cn-accent-2)] text-white'
                    : 'border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink)] hover:bg-[var(--cn-surface-muted)]'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Detection engine */}
        <div className="space-y-1.5">
          <span className="text-[11px] font-semibold text-[var(--cn-ink-2)]">Detection engine</span>
          <div className="grid grid-cols-4 p-1 bg-[var(--cn-surface-well)] rounded-lg gap-0.5">
            {CHORD_METHOD_META.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => updateConfig({ method: m.id as ChordDetectionMethod })}
                className={`px-2 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  config.method === m.id
                    ? 'bg-[var(--cn-surface)] text-[var(--cn-ink)] shadow-sm'
                    : 'text-[var(--cn-ink-2)] hover:text-[var(--cn-ink)]'
                }`}
              >
                {m.shortLabel}
              </button>
            ))}
          </div>
          <p className="text-[11px] text-[var(--cn-ink-muted)]">{activeMethodMeta.hint}</p>
        </div>

        {/* Strictness */}
        <div className="space-y-1.5">
          <span className="text-[11px] font-semibold text-[var(--cn-ink-2)]">Match strictness</span>
          <div className="grid grid-cols-3 p-1 bg-[var(--cn-surface-well)] rounded-lg gap-0.5">
            {(
              [
                { id: 'relaxed', label: 'Relaxed' },
                { id: 'balanced', label: 'Balanced' },
                { id: 'strict', label: 'Strict' },
              ] as Array<{ id: ChordStrictness; label: string }>
            ).map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => updateConfig({ strictness: s.id })}
                className={`px-2 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  config.strictness === s.id
                    ? 'bg-[var(--cn-surface)] text-[var(--cn-ink)] shadow-sm'
                    : 'text-[var(--cn-ink-2)] hover:text-[var(--cn-ink)]'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
          <p className="text-[11px] text-[var(--cn-ink-muted)]">
            {config.strictness === 'relaxed'
              ? 'Accepts most notes matching with light extra-overtone tolerance.'
              : config.strictness === 'strict'
              ? 'Requires all chord tones cleanly and zero extra notes (≥65% confidence).'
              : 'Requires all chord tones and zero extra notes (≥55% confidence).'}
          </p>
        </div>

        {/* Harmonic suppression */}
        <div className="space-y-1.5">
          <span className="text-[11px] font-semibold text-[var(--cn-ink-2)]">
            Harmonic cleanup (stops F#/G# ghosts)
          </span>
          <div className="grid grid-cols-4 p-1 bg-[var(--cn-surface-well)] rounded-lg gap-0.5">
            {(
              [
                { id: 'off', label: 'Off' },
                { id: 'low', label: 'Low' },
                { id: 'medium', label: 'Medium' },
                { id: 'high', label: 'High' },
              ] as Array<{ id: HarmonicSuppressionLevel; label: string }>
            ).map((lvl) => (
              <button
                key={lvl.id}
                type="button"
                onClick={() => updateConfig({ harmonicSuppression: lvl.id })}
                className={`px-2 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  config.harmonicSuppression === lvl.id
                    ? 'bg-[var(--cn-surface)] text-[var(--cn-ink)] shadow-sm'
                    : 'text-[var(--cn-ink-2)] hover:text-[var(--cn-ink)]'
                }`}
              >
                {lvl.label}
              </button>
            ))}
          </div>
        </div>

        {/* Pitch tolerance */}
        <div className="space-y-1.5">
          <span className="text-[11px] font-semibold text-[var(--cn-ink-2)]">Pitch tolerance</span>
          <div className="grid grid-cols-3 p-1 bg-[var(--cn-surface-well)] rounded-lg gap-0.5">
            {[
              { value: 0.25, label: 'Tight ±25¢' },
              { value: 0.45, label: 'Std ±45¢' },
              { value: 0.7, label: 'Wide ±70¢' },
            ].map((tol) => {
              const active = Math.abs(config.toleranceSemitones - tol.value) < 0.08;
              return (
                <button
                  key={tol.value}
                  type="button"
                  onClick={() => updateConfig({ toleranceSemitones: tol.value })}
                  className={`px-2 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                    active
                      ? 'bg-[var(--cn-surface)] text-[var(--cn-ink)] shadow-sm'
                      : 'text-[var(--cn-ink-2)] hover:text-[var(--cn-ink)]'
                  }`}
                >
                  {tol.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Mic gate + bass boost + confirm frames */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
        <div className="space-y-2">
          <div className="flex items-center justify-between text-[11px] font-semibold text-[var(--cn-ink-2)]">
            <span>Mic sensitivity gate</span>
            <span className="font-mono tabular-nums text-[var(--cn-ink)]">
              {config.rmsThreshold.toFixed(3)}
            </span>
          </div>
          <input
            type="range"
            min={0.005}
            max={0.035}
            step={0.001}
            value={config.rmsThreshold}
            onChange={(e) => updateConfig({ rmsThreshold: Number(e.target.value) })}
            className="w-full accent-[var(--cn-accent)] cursor-pointer"
            aria-label="Mic sensitivity gate"
          />
          {phase === 'playing' && (
            <div className="space-y-1">
              <div className="relative h-2 rounded-full bg-[var(--cn-border)] overflow-hidden">
                <div
                  className={`h-full transition-all duration-75 ${
                    rmsClearsGate ? 'bg-[var(--cn-accent)]' : 'bg-[var(--cn-ink-muted)]'
                  }`}
                  style={{ width: `${liveRmsPct}%` }}
                />
                <div
                  className="absolute top-0 bottom-0 w-0.5 bg-[var(--cn-ink)]"
                  style={{ left: `${gatePct}%` }}
                  title="Threshold gate"
                />
              </div>
              <div className="flex items-center justify-between text-[10px] font-mono tabular-nums text-[var(--cn-ink-muted)]">
                <span>Live RMS: {liveRms.toFixed(4)}</span>
                <span className={rmsClearsGate ? 'text-[var(--cn-accent)] font-semibold' : ''}>
                  {rmsClearsGate ? 'Clearing gate' : 'Below gate — lower slider or strum louder'}
                </span>
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <div className="space-y-1.5">
            <span className="block text-[11px] font-semibold text-[var(--cn-ink-2)]">
              Bass boost (low strings)
            </span>
            <div className="inline-flex p-0.5 bg-[var(--cn-surface-well)] rounded-lg">
              {[
                { val: true, label: 'On' },
                { val: false, label: 'Off' },
              ].map((b) => (
                <button
                  key={String(b.val)}
                  type="button"
                  onClick={() => updateConfig({ bassBoost: b.val })}
                  className={`px-3 py-1 text-xs font-semibold rounded-md cursor-pointer ${
                    config.bassBoost === b.val
                      ? 'bg-[var(--cn-surface)] text-[var(--cn-ink)] shadow-sm'
                      : 'text-[var(--cn-ink-2)]'
                  }`}
                >
                  {b.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="block text-[11px] font-semibold text-[var(--cn-ink-2)]">
              Confirm frames
            </span>
            <div className="inline-flex p-0.5 bg-[var(--cn-surface-well)] rounded-lg">
              {[1, 2, 3].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => updateConfig({ confirmFrames: n })}
                  className={`px-3 py-1 text-xs font-semibold rounded-md cursor-pointer ${
                    config.confirmFrames === n
                      ? 'bg-[var(--cn-surface)] text-[var(--cn-ink)] shadow-sm'
                      : 'text-[var(--cn-ink-2)]'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Live diagnostics: chroma + top 3 + 4-method comparison table */}
      {phase === 'playing' && (
        <div className="border-t border-[var(--cn-border)] pt-4 space-y-4">
          {/* 12-note chroma bar */}
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-[var(--cn-ink-2)]">
                Live note energy (12-note chroma)
              </span>
              {rankedChords.length > 0 && (
                <span className="text-[11px] font-mono text-[var(--cn-ink-2)]">
                  Top 3:{' '}
                  {rankedChords.map((r, i) => (
                    <span
                      key={r.id}
                      className={
                        r.id === currentChord.id ? 'text-[var(--cn-accent)] font-semibold' : 'text-[var(--cn-ink)]'
                      }
                    >
                      {i > 0 ? ' · ' : ''}
                      {r.symbol} {r.confidence}%
                    </span>
                  ))}
                </span>
              )}
            </div>
            <div className="grid grid-cols-12 gap-1 items-end h-14 bg-[var(--cn-surface)] border border-[var(--cn-border)] rounded-lg p-2">
              {NOTE_NAMES.map((noteName, pc) => {
                const val = liveChroma[pc] ?? 0;
                const isTarget = targetPcSet.has(pc);
                const isMatched = matchedPcSet.has(pc);
                const isWrong = extraPcSet.has(pc);
                const barColor = isWrong
                  ? 'bg-[var(--cn-danger)]'
                  : isMatched
                  ? 'bg-[var(--cn-accent)]'
                  : isTarget
                  ? 'bg-[var(--cn-accent-2)]/75'
                  : 'bg-[var(--cn-border-strong)]';
                return (
                  <div key={noteName} className="flex flex-col items-center gap-0.5 h-full justify-end">
                    <div
                      className={`w-full rounded-t-sm transition-all duration-75 ${barColor}`}
                      style={{ height: `${Math.max(6, Math.round(val * 100))}%` }}
                      title={`${noteName}: ${Math.round(val * 100)}%`}
                    />
                    <span
                      className={`text-[9px] font-mono leading-none ${
                        isTarget
                          ? 'text-[var(--cn-accent-2)] font-bold'
                          : isWrong
                          ? 'text-[var(--cn-danger)] font-bold'
                          : 'text-[var(--cn-ink-muted)]'
                      }`}
                    >
                      {noteName}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 4-method comparison table */}
          <div className="space-y-1.5">
            <span className="text-[11px] font-semibold text-[var(--cn-ink-2)]">
              Compare all 4 engines on your last strum (target: {currentChord.symbol})
            </span>
            {comparisonRows.length === 0 ? (
              <p className="text-xs text-[var(--cn-ink-muted)] bg-[var(--cn-surface)] border border-[var(--cn-border)] rounded-lg px-3 py-2.5">
                Strum {currentChord.symbol} once while the mic is on to see all 4 engines side by side.
              </p>
            ) : (
              <div className="overflow-x-auto bg-[var(--cn-surface)] border border-[var(--cn-border)] rounded-lg">
                <table className="w-full text-xs text-left">
                  <thead className="bg-[var(--cn-surface-muted)] text-[var(--cn-ink-2)] text-[11px]">
                    <tr>
                      <th className="px-3 py-2 font-semibold">Engine</th>
                      <th className="px-3 py-2 font-semibold">Heard</th>
                      <th className="px-3 py-2 font-semibold">Conf.</th>
                      <th className="px-3 py-2 font-semibold">Tones</th>
                      <th className="px-3 py-2 font-semibold">Extra</th>
                      <th className="px-3 py-2 font-semibold text-right">Pick</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--cn-border-subtle)]">
                    {comparisonRows.map((row) => {
                      const isCurrent = config.method === row.method;
                      return (
                        <tr
                          key={row.method}
                          className={row.accepted ? 'bg-[var(--cn-accent-soft)]' : ''}
                        >
                          <td className="px-3 py-2 font-semibold text-[var(--cn-ink)]">
                            {row.label}
                            {isCurrent && (
                              <span className="ml-1.5 text-[10px] font-mono text-[var(--cn-accent-2)]">
                                (active)
                              </span>
                            )}
                          </td>
                          <td
                            className={`px-3 py-2 font-mono font-semibold ${
                              row.accepted
                                ? 'text-[var(--cn-accent)]'
                                : row.detectedId && row.detectedId !== currentChord.id
                                ? 'text-[var(--cn-danger)]'
                                : 'text-[var(--cn-ink-2)]'
                            }`}
                          >
                            {row.detectedSymbol ?? '—'}
                          </td>
                          <td className="px-3 py-2 font-mono tabular-nums text-[var(--cn-ink-2)]">
                            {row.confidence}%
                          </td>
                          <td className="px-3 py-2 font-mono tabular-nums text-[var(--cn-ink)]">
                            {row.targetMatched}/{row.targetTotal}
                          </td>
                          <td
                            className={`px-3 py-2 font-mono tabular-nums ${
                              row.extraCount > 0 ? 'text-[var(--cn-danger)] font-semibold' : 'text-[var(--cn-ink-muted)]'
                            }`}
                          >
                            {row.extraCount}
                          </td>
                          <td className="px-3 py-2 text-right">
                            <button
                              type="button"
                              onClick={() => updateConfig({ method: row.method })}
                              disabled={isCurrent}
                              className={`px-2.5 py-1 text-[11px] font-semibold rounded-md border cursor-pointer ${
                                isCurrent
                                  ? 'border-[var(--cn-accent)]/45 bg-[var(--cn-accent-soft)] text-[var(--cn-accent)] cursor-default'
                                  : 'border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink)] hover:bg-[var(--cn-surface-muted)]'
                              }`}
                            >
                              {isCurrent ? 'Active' : 'Use'}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackToHub}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink)] hover:bg-[var(--cn-surface-muted)] cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          All Games
        </button>
        <span className="text-xs text-[var(--cn-ink-2)] tabular-nums">
          Best 60s switches: <strong className="text-[var(--cn-accent)]">{bestChanges}</strong>
        </span>
      </div>

      {phase === 'menu' && (
        <div className="bg-[var(--cn-surface)] border border-[var(--cn-border)] rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="space-y-1.5 max-w-xl">
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[var(--cn-ink)]">
              Chord Change Trainer
            </h2>
            <p className="text-sm text-[var(--cn-ink-2)] leading-relaxed">
              Pick the open chords you want to drill. Live mic detection shows your matched notes in green and wrong/extra notes in red directly on the diagram — and only advances when the detected chord matches.
            </p>
          </div>

          <div className="space-y-2.5">
            <span className="text-xs font-semibold text-[var(--cn-ink-2)]">
              Choose 2–8 chords ({selectedIds.length} selected)
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
              {OPEN_CHORDS.map((c) => {
                const active = selectedIds.includes(c.id);
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => toggleChord(c.id)}
                    aria-pressed={active}
                    className={`rounded-xl border p-2.5 flex flex-col items-center gap-1 transition-all cursor-pointer ${
                      active
                        ? 'border-[var(--cn-accent-2)] bg-[var(--cn-surface-soft)] shadow-sm'
                        : 'border-[var(--cn-border)] bg-[var(--cn-surface)] opacity-60 hover:opacity-100'
                    }`}
                  >
                    <div className="flex items-center gap-1">
                      <span className="font-serif text-base font-semibold text-[var(--cn-ink)]">
                        {c.symbol}
                      </span>
                      {active && <Check className="w-3.5 h-3.5 text-[var(--cn-accent)]" />}
                    </div>
                    <ChordDiagramSvg chord={c} size="sm" />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex p-1 bg-[var(--cn-surface-well)] rounded-lg">
              <button
                type="button"
                onClick={() => setMode('60s')}
                className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  mode === '60s'
                    ? 'bg-[var(--cn-surface)] text-[var(--cn-ink)] shadow-sm'
                    : 'text-[var(--cn-ink-2)] hover:text-[var(--cn-ink)]'
                }`}
              >
                60s Challenge
              </button>
              <button
                type="button"
                onClick={() => setMode('free')}
                className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  mode === 'free'
                    ? 'bg-[var(--cn-surface)] text-[var(--cn-ink)] shadow-sm'
                    : 'text-[var(--cn-ink-2)] hover:text-[var(--cn-ink)]'
                }`}
              >
                Free Practice
              </button>
            </div>

            <button
              type="button"
              onClick={startSession}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-xl bg-[var(--cn-accent)] text-white hover:bg-[var(--cn-accent-hover)] transition-colors cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              Start Trainer
            </button>

            <button
              type="button"
              onClick={() => setShowSetup((v) => !v)}
              aria-expanded={showSetup}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold rounded-xl border transition-colors cursor-pointer ${
                showSetup
                  ? 'border-[var(--cn-accent-2)] bg-[var(--cn-accent-2)] text-white'
                  : 'border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink)] hover:bg-[var(--cn-surface-muted)]'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              Detection setup ({activeMethodMeta.shortLabel})
            </button>
          </div>

          {showSetup && renderDetectionSetupPanel()}
        </div>
      )}

      {phase === 'playing' && (
        <div className="space-y-4">
          <div className="bg-[var(--cn-surface)] border border-[var(--cn-border)] rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-4 text-sm tabular-nums">
              {mode === '60s' && (
                <div className="inline-flex items-center gap-1.5 font-mono font-bold">
                  <Timer className={`w-4 h-4 ${timeLeft <= 10 ? 'text-[var(--cn-danger)]' : 'text-[var(--cn-accent-2)]'}`} />
                  <span className={timeLeft <= 10 ? 'text-[var(--cn-danger)]' : 'text-[var(--cn-ink)]'}>
                    {timeLeft}s{showSetup ? ' (paused)' : ''}
                  </span>
                </div>
              )}
              <div>
                <span className="text-xs text-[var(--cn-ink-muted)] mr-1.5">Matches</span>
                <strong className="font-mono text-[var(--cn-accent)]">{changes}</strong>
              </div>
              <div className="text-xs text-[var(--cn-ink-2)]">
                Tones:{' '}
                <strong className="font-mono text-[var(--cn-accent)]">
                  {matchedPcs.length}/{targetPcs.length}
                </strong>
                {extraPcs.length > 0 && (
                  <span className="ml-2 font-mono font-semibold text-[var(--cn-danger)]">
                    +{extraPcs.length} wrong
                  </span>
                )}
              </div>
              <span className="text-[11px] font-mono text-[var(--cn-ink-muted)]">
                Engine: {activeMethodMeta.shortLabel}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowSetup((v) => !v)}
                aria-expanded={showSetup}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer ${
                  showSetup
                    ? 'border-[var(--cn-accent-2)] bg-[var(--cn-accent-2)] text-white'
                    : 'border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink)] hover:bg-[var(--cn-surface-muted)]'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                Detection setup
              </button>
              <button
                type="button"
                onClick={() => (micActive ? onStopMic() : onStartMic())}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer ${
                  micActive
                    ? 'border-[var(--cn-accent)]/45 bg-[var(--cn-accent-soft)] text-[var(--cn-accent)]'
                    : 'border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink-2)]'
                }`}
              >
                {micActive ? <Mic className="w-3.5 h-3.5" /> : <MicOff className="w-3.5 h-3.5" />}
                {micActive ? 'Mic on' : 'Mic off'}
              </button>
              <button
                type="button"
                onClick={() => setPhase('summary')}
                className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink)] hover:bg-[var(--cn-surface-muted)] cursor-pointer"
              >
                Finish
              </button>
            </div>
          </div>

          {!micActive && (micError || micPermission === 'denied' || micPermission === 'unsupported') && (
            <MicPermissionBanner
              micError={micError}
              micPermission={micPermission}
              onRetryMic={() => onStartMic()}
              compact
            />
          )}

          {showSetup && renderDetectionSetupPanel()}

          <div
            className={`rounded-2xl border p-6 sm:p-8 text-center space-y-4 transition-colors duration-150 max-w-lg mx-auto ${
              justMatched
                ? 'bg-[var(--cn-accent-soft)] border-[var(--cn-accent)]'
                : hasWrongChord || hasExtraNotes
                ? 'bg-[var(--cn-danger-soft)] border-[var(--cn-danger)]/60'
                : 'bg-[var(--cn-surface)] border-[var(--cn-border)]'
            }`}
          >
            <div>
              <p className="text-xs font-medium text-[var(--cn-ink-muted)]">Target chord</p>
              <h3 className="font-serif text-6xl font-semibold mt-0.5 text-[var(--cn-accent-2)]">
                {currentChord.symbol}
              </h3>
              <p className="text-sm text-[var(--cn-ink-2)]">{currentChord.name}</p>
            </div>

            <ChordDiagramSvg
              chord={currentChord}
              size="lg"
              matchedPitchClasses={matchedPcSet}
              wrongDots={wrongDots}
            />

            {/* Distinct color legend */}
            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] font-medium text-[var(--cn-ink-2)]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#1D4ED8]" aria-hidden="true" />
                Target
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#0F6B4E]" aria-hidden="true" />
                Detected match
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#DC2626]" aria-hidden="true" />
                Wrong / extra note
              </span>
            </div>

            {/* Live feedback status */}
            <div
              className={`rounded-lg px-3 py-2 text-xs font-semibold ${
                statusMessage.tone === 'match'
                  ? 'bg-[var(--cn-accent-soft)] text-[var(--cn-accent)]'
                  : statusMessage.tone === 'wrong'
                  ? 'bg-[var(--cn-danger-soft)] text-[var(--cn-danger)]'
                  : statusMessage.tone === 'partial'
                  ? 'bg-[var(--cn-accent-2-soft)] text-[var(--cn-accent-2)]'
                  : 'bg-[var(--cn-surface-muted)] text-[var(--cn-ink-2)]'
              }`}
              role="status"
              aria-live="polite"
            >
              {statusMessage.text}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => guitarSynth.playChord(targetMidis, 1.5, 0.25)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-[var(--cn-border-strong)] bg-[var(--cn-surface-soft)] text-[var(--cn-ink)] hover:bg-[var(--cn-surface-muted)] cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" />
                Hear strum
              </button>
              <button
                type="button"
                onClick={() => advanceChord(false)}
                className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink-2)] hover:bg-[var(--cn-surface-muted)] hover:text-[var(--cn-ink)] cursor-pointer"
              >
                Skip chord
              </button>
            </div>
          </div>
        </div>
      )}

      {phase === 'summary' && (
        <div className="bg-[var(--cn-surface)] border border-[var(--cn-border)] rounded-2xl p-8 text-center space-y-5 max-w-md mx-auto">
          <Trophy className="w-9 h-9 text-[var(--cn-warn)] mx-auto" />
          <div className="space-y-1">
            <h2 className="font-serif text-3xl font-semibold text-[var(--cn-ink)]">
              {changes} chord {changes === 1 ? 'match' : 'matches'}
            </h2>
            <p className="text-sm text-[var(--cn-ink-2)]">
              {mode === '60s' ? 'In 60 seconds' : 'Free practice session'} · {selectedIds.join(', ')}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={startSession}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 text-sm font-semibold rounded-xl bg-[var(--cn-accent)] text-white hover:bg-[var(--cn-accent-hover)] cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Drill Again
            </button>
            <button
              type="button"
              onClick={() => setPhase('menu')}
              className="px-4 py-2.5 text-sm font-semibold rounded-xl border border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink)] hover:bg-[var(--cn-surface-muted)] cursor-pointer"
            >
              Change Chords
            </button>
          </div>
        </div>
      )}
    </div>
  );
};


