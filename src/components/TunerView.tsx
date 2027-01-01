import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Lock,
  Mic,
  MicOff,
  RotateCcw,
  Sparkles,
  Unlock,
  Volume2,
} from 'lucide-react';
import { guitarSynth } from '../audio/guitarSynth';
import { pianoSynth } from '../audio/pianoSynth';
import {
  A4_REFERENCE_PRESETS,
  GUITAR_TUNING_PRESETS,
  PIANO_MAX_MIDI,
  PIANO_MIN_MIDI,
  PianoTemperament,
  TOLERANCE_PRESETS,
  TunerMode,
  findClosestGuitarString,
  findClosestPianoKey,
  formatMidiLabelWithFlatHint,
  getCentsBetweenFrequencies,
  getPianoTargetFrequency,
  isBlackPianoKey,
} from '../music/tunings';
import { PitchReading, midiToFrequency } from '../types/music';
import { MicPermissionBanner } from './MicPermissionBanner';

const TUNER_CONFIG_KEY = 'corda-note-tuner-config-v1';
const IN_TUNE_HOLD_MS = 650;
const STALE_PITCH_MS = 1100;
const STRING_RINGING_MS = 900;
const HISTORY_LEN = 56;

interface StringDetectionSnapshot {
  measuredHz: number;
  cents: number;
  clarity: number;
  viaHarmonic: boolean;
  timestamp: number;
  inTune: boolean;
}

/**
 * When a guitar string is locked (especially wound bass strings E2/A2/D3 on phone/laptop mics),
 * detect whether the mic picked up the 2nd or 3rd harmonic and map it back to the fundamental.
 */
function resolveGuitarStringFrequency(
  rawHz: number,
  targetHz: number,
  allowHarmonicFallback: boolean
): { effectiveHz: number; cents: number; viaHarmonic: boolean } {
  const fundamentalCents = getCentsBetweenFrequencies(rawHz, targetHz);
  if (!allowHarmonicFallback || Math.abs(fundamentalCents) <= 250) {
    return { effectiveHz: rawHz, cents: fundamentalCents, viaHarmonic: false };
  }
  const h2Hz = rawHz / 2;
  const h2Cents = getCentsBetweenFrequencies(h2Hz, targetHz);
  if (Math.abs(h2Cents) <= 85) {
    return { effectiveHz: h2Hz, cents: h2Cents, viaHarmonic: true };
  }
  const h3Hz = rawHz / 3;
  const h3Cents = getCentsBetweenFrequencies(h3Hz, targetHz);
  if (Math.abs(h3Cents) <= 65) {
    return { effectiveHz: h3Hz, cents: h3Cents, viaHarmonic: true };
  }
  return { effectiveHz: rawHz, cents: fundamentalCents, viaHarmonic: false };
}

/**
 * Smart AUTO-mode guitar string matcher: checks direct fundamental pitch first,
 * and if the signal is clearly between open strings (common when phone/laptop mics
 * emphasize the 2nd or 3rd harmonic of wound bass strings E2/A2/D3), maps it back
 * to the true played bass string.
 */
function matchGuitarStringAuto(
  rawHz: number,
  preset: (typeof GUITAR_TUNING_PRESETS)[number],
  referenceHz: number
): {
  string: (typeof preset.strings)[number];
  targetHz: number;
  effectiveHz: number;
  cents: number;
  viaHarmonic: boolean;
} {
  const direct = findClosestGuitarString(rawHz, preset, referenceHz);
  let best = {
    string: direct.string,
    targetHz: direct.targetHz,
    effectiveHz: rawHz,
    cents: direct.cents,
    viaHarmonic: false,
  };

  // Only test harmonic fallback when direct match isn't already close to an open string
  if (Math.abs(direct.cents) > 85) {
    for (const s of preset.strings) {
      if (s.stringNumber < 4) continue; // Only wound bass strings (6, 5, 4) need overtone fallback
      const targetHz = midiToFrequency(s.midi, referenceHz);

      const h2Hz = rawHz / 2;
      const h2Cents = getCentsBetweenFrequencies(h2Hz, targetHz);
      if (Math.abs(h2Cents) <= 75 && Math.abs(h2Cents) + 25 < Math.abs(best.cents)) {
        best = { string: s, targetHz, effectiveHz: h2Hz, cents: h2Cents, viaHarmonic: true };
      }

      const h3Hz = rawHz / 3;
      const h3Cents = getCentsBetweenFrequencies(h3Hz, targetHz);
      if (Math.abs(h3Cents) <= 55 && Math.abs(h3Cents) + 35 < Math.abs(best.cents)) {
        best = { string: s, targetHz, effectiveHz: h3Hz, cents: h3Cents, viaHarmonic: true };
      }
    }
  }

  return best;
}

function formatHzDelta(deltaHz: number): string {
  if (!Number.isFinite(deltaHz)) return '0.0 Hz';
  const sign = deltaHz > 0.04 ? '+' : deltaHz < -0.04 ? '−' : '';
  const abs = Math.abs(deltaHz);
  return `${sign}${abs < 10 ? abs.toFixed(1) : Math.round(abs)} Hz`;
}

function formatSignedCents(cents: number): string {
  const rounded = Math.round(cents);
  if (rounded === 0) return '0¢';
  return rounded > 0 ? `+${rounded}¢` : `−${Math.abs(rounded)}¢`;
}

interface PersistedTunerConfig {
  tuningId: string;
  referenceHz: number;
  toleranceCents: number;
  pianoTemperament: PianoTemperament;
  autoDetect: boolean;
}

const DEFAULT_CONFIG: PersistedTunerConfig = {
  tuningId: 'standard',
  referenceHz: 440,
  toleranceCents: 5,
  pianoTemperament: 'equal',
  autoDetect: true,
};

function loadTunerConfig(): PersistedTunerConfig {
  if (typeof window === 'undefined') return DEFAULT_CONFIG;
  try {
    const raw = window.localStorage.getItem(TUNER_CONFIG_KEY);
    if (!raw) return DEFAULT_CONFIG;
    const parsed = JSON.parse(raw) as Partial<PersistedTunerConfig>;
    return {
      tuningId:
        typeof parsed.tuningId === 'string' &&
        GUITAR_TUNING_PRESETS.some((p) => p.id === parsed.tuningId)
          ? parsed.tuningId
          : DEFAULT_CONFIG.tuningId,
      referenceHz:
        typeof parsed.referenceHz === 'number' &&
        parsed.referenceHz >= 415 &&
        parsed.referenceHz <= 466
          ? Math.round(parsed.referenceHz)
          : DEFAULT_CONFIG.referenceHz,
      toleranceCents:
        parsed.toleranceCents === 2 ||
        parsed.toleranceCents === 5 ||
        parsed.toleranceCents === 10
          ? parsed.toleranceCents
          : DEFAULT_CONFIG.toleranceCents,
      pianoTemperament:
        parsed.pianoTemperament === 'stretch' ? 'stretch' : 'equal',
      autoDetect: typeof parsed.autoDetect === 'boolean' ? parsed.autoDetect : true,
    };
  } catch {
    return DEFAULT_CONFIG;
  }
}

export interface TunerDetectionParams {
  referencePitchHz: number;
  minFreqHz: number;
  maxFreqHz: number;
  yinThreshold: number;
}

interface TunerViewProps {
  mode: TunerMode;
  onModeChange: (nextMode: TunerMode) => void;
  micActive: boolean;
  micError: string | null;
  micPermission: 'prompt' | 'granted' | 'denied' | 'unsupported';
  rmsLevel: number;
  effectiveRmsThreshold: number;
  sensitivityScale: number;
  onSensitivityScaleChange: (scale: number) => void;
  onStartMic: () => Promise<boolean>;
  onStopMic: () => void;
  onRegisterMicHandler: (handler: ((reading: PitchReading) => void) | null) => void;
  onRegisterParams: (params: TunerDetectionParams | null) => void;
}

const SENSITIVITY_PRESETS: Array<{ label: string; scale: number }> = [
  { label: 'Low', scale: 0.6 },
  { label: 'Normal', scale: 1.0 },
  { label: 'High', scale: 1.6 },
  { label: 'Very High', scale: 2.3 },
];

const PIANO_OCTAVE_RANGES: Array<{ id: string; label: string; startMidi: number; endMidi: number }> = [
  { id: 'all-low', label: 'A0–B1', startMidi: 21, endMidi: 35 },
  { id: 'low-mid', label: 'C2–B3', startMidi: 36, endMidi: 59 },
  { id: 'mid', label: 'C4–B5', startMidi: 60, endMidi: 83 },
  { id: 'high', label: 'C6–C8', startMidi: 84, endMidi: 108 },
];

function formatHz(hz: number): string {
  if (!Number.isFinite(hz) || hz <= 0) return '—';
  return hz < 100 ? hz.toFixed(2) : hz < 1000 ? hz.toFixed(1) : hz.toFixed(0);
}

/** Smooth analog arc needle gauge (-50¢ to +50¢) */
const TunerGaugeArc: React.FC<{
  cents: number | null;
  toleranceCents: number;
  status: 'idle' | 'flat' | 'in-tune' | 'sharp';
  activeLabel: string;
  targetLabel: string;
  measuredHz: number | null;
  targetHz: number;
  directionHint: string;
  clarity: number;
  history: number[];
}> = ({
  cents,
  toleranceCents,
  status,
  activeLabel,
  targetLabel,
  measuredHz,
  targetHz,
  directionHint,
  clarity,
  history,
}) => {
  const clampedCents = cents === null ? 0 : Math.max(-50, Math.min(50, cents));
  // Angle spans -70deg (left/-50c) to +70deg (right/+50c)
  const angleDeg = (clampedCents / 50) * 70;
  const cx = 210;
  const cy = 190;
  const r = 148;

  const polar = (degFromTop: number, radius: number) => {
    const rad = ((degFromTop - 90) * Math.PI) / 180;
    return {
      x: cx + radius * Math.cos(rad),
      y: cy + radius * Math.sin(rad),
    };
  };

  const describeArc = (startDeg: number, endDeg: number, radius: number) => {
    const s = polar(startDeg, radius);
    const e = polar(endDeg, radius);
    const largeArc = Math.abs(endDeg - startDeg) > 180 ? 1 : 0;
    return `M ${s.x.toFixed(2)} ${s.y.toFixed(2)} A ${radius} ${radius} 0 ${largeArc} 1 ${e.x.toFixed(2)} ${e.y.toFixed(2)}`;
  };

  const tolHalfDeg = Math.max(3, (toleranceCents / 50) * 70);
  const ticks = [-50, -40, -30, -20, -10, 0, 10, 20, 30, 40, 50];

  const statusColor =
    status === 'in-tune'
      ? 'var(--cn-accent)'
      : status === 'flat'
      ? 'var(--cn-accent-2)'
      : status === 'sharp'
      ? 'var(--cn-danger)'
      : 'var(--cn-ink-subtle)';

  const needleEnd = polar(angleDeg, r - 12);

  // Build stability graph polyline
  const gw = 320;
  const gh = 48;
  const gyMid = gh / 2;
  const tolBandPx = Math.max(3, (toleranceCents / 50) * (gh / 2));
  const polyPoints = history
    .map((c, idx) => {
      const x = history.length <= 1 ? gw : (idx / (HISTORY_LEN - 1)) * gw;
      const clamped = Math.max(-50, Math.min(50, c));
      const y = gyMid - (clamped / 50) * (gh / 2 - 4);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <div className="flex flex-col items-center">
      <div className="relative w-full max-w-[440px]">
        <svg viewBox="0 0 420 218" className="w-full h-auto block" role="img" aria-label="Pitch tuning gauge">
          {/* Base arc */}
          <path
            d={describeArc(-70, 70, r)}
            fill="none"
            stroke="var(--cn-border-strong)"
            strokeWidth="14"
            strokeLinecap="round"
            opacity="0.45"
          />
          {/* Flat / sharp soft zones */}
          <path
            d={describeArc(-70, -tolHalfDeg, r)}
            fill="none"
            stroke="var(--cn-accent-2)"
            strokeWidth="6"
            strokeLinecap="round"
            opacity="0.32"
          />
          <path
            d={describeArc(tolHalfDeg, 70, r)}
            fill="none"
            stroke="var(--cn-danger)"
            strokeWidth="6"
            strokeLinecap="round"
            opacity="0.32"
          />
          {/* Emerald in-tune center zone */}
          <path
            d={describeArc(-tolHalfDeg, tolHalfDeg, r)}
            fill="none"
            stroke="var(--cn-accent)"
            strokeWidth={status === 'in-tune' ? 16 : 12}
            strokeLinecap="round"
            opacity={status === 'in-tune' ? 1 : 0.72}
          />

          {/* Scale ticks */}
          {ticks.map((t) => {
            const deg = (t / 50) * 70;
            const isMajor = t === 0 || Math.abs(t) === 20 || Math.abs(t) === 50;
            const inner = polar(deg, r - (isMajor ? 22 : 14));
            const outer = polar(deg, r - 8);
            const labelPos = polar(deg, r - 34);
            return (
              <g key={t}>
                <line
                  x1={inner.x}
                  y1={inner.y}
                  x2={outer.x}
                  y2={outer.y}
                  stroke={t === 0 ? 'var(--cn-accent)' : 'var(--cn-ink-subtle)'}
                  strokeWidth={t === 0 ? 3 : isMajor ? 2 : 1.2}
                  strokeLinecap="round"
                  opacity={t === 0 ? 1 : 0.7}
                />
                {isMajor && (
                  <text
                    x={labelPos.x}
                    y={labelPos.y + 4}
                    textAnchor="middle"
                    fontSize="10"
                    fontFamily="IBM Plex Mono, monospace"
                    fill={t === 0 ? 'var(--cn-accent)' : 'var(--cn-ink-subtle)'}
                    fontWeight={t === 0 ? 700 : 500}
                  >
                    {t === 0 ? '0¢' : t > 0 ? `+${t}` : `${t}`}
                  </text>
                )}
              </g>
            );
          })}

          {/* Flat / Sharp labels */}
          <text
            x="40"
            y="180"
            textAnchor="start"
            fontSize="12"
            fontFamily="Plus Jakarta Sans, sans-serif"
            fontWeight="600"
            fill="var(--cn-accent-2)"
          >
            ♭ Flat
          </text>
          <text
            x="380"
            y="180"
            textAnchor="end"
            fontSize="12"
            fontFamily="Plus Jakarta Sans, sans-serif"
            fontWeight="600"
            fill="var(--cn-danger)"
          >
            Sharp ♯
          </text>

          {/* Needle */}
          {cents !== null && (
            <g style={{ transition: 'opacity 150ms ease' }}>
              <line
                x1={cx}
                y1={cy}
                x2={needleEnd.x}
                y2={needleEnd.y}
                stroke={statusColor}
                strokeWidth={status === 'in-tune' ? 4.5 : 3.5}
                strokeLinecap="round"
              />
              <circle cx={needleEnd.x} cy={needleEnd.y} r="5" fill={statusColor} />
            </g>
          )}
          <circle
            cx={cx}
            cy={cy}
            r="9"
            fill={cents !== null ? statusColor : 'var(--cn-border-strong)'}
          />
          <circle cx={cx} cy={cy} r="3.5" fill="var(--cn-surface)" />
        </svg>

        {/* Big Center Readout */}
        <div className="flex flex-col items-center -mt-3 space-y-1 text-center">
          <div className="flex items-baseline justify-center gap-3">
            <span
              className="font-serif text-5xl sm:text-6xl font-semibold tracking-tight leading-none transition-colors"
              style={{ color: statusColor }}
            >
              {activeLabel}
            </span>
            {cents !== null && (
              <span
                className="font-mono text-lg sm:text-xl font-semibold px-2 py-0.5 rounded-md border"
                style={{
                  color: statusColor,
                  borderColor: statusColor,
                  backgroundColor:
                    status === 'in-tune'
                      ? 'var(--cn-accent-soft)'
                      : status === 'flat'
                      ? 'var(--cn-accent-2-soft)'
                      : 'var(--cn-danger-soft)',
                }}
              >
                {cents > 0 ? `+${Math.round(cents)}¢` : `${Math.round(cents)}¢`}
              </span>
            )}
          </div>

          <p
            className="text-sm font-semibold min-h-[20px]"
            style={{ color: status === 'idle' ? 'var(--cn-ink-subtle)' : statusColor }}
          >
            {directionHint}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs font-mono text-[var(--cn-ink-muted)] pt-0.5">
            <span>
              Heard: <strong className="text-[var(--cn-ink)]">{measuredHz ? `${formatHz(measuredHz)} Hz` : '—'}</strong>
            </span>
            <span>
              Target ({targetLabel}):{' '}
              <strong className="text-[var(--cn-ink)]">{formatHz(targetHz)} Hz</strong>
            </span>
            {cents !== null && (
              <span>
                Clarity: <strong className="text-[var(--cn-ink)]">{Math.round(clarity * 100)}%</strong>
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Stability trace */}
      <div className="w-full max-w-[440px] mt-4 rounded-lg border border-[var(--cn-border)] bg-[var(--cn-surface-well)] px-3 py-2">
        <div className="flex items-center justify-between text-[10px] font-mono text-[var(--cn-ink-subtle)] mb-1">
          <span>Pitch stability (−50¢ to +50¢)</span>
          <span>Target band ±{toleranceCents}¢</span>
        </div>
        <svg viewBox={`0 0 ${gw} ${gh}`} className="w-full h-11 block" aria-hidden="true">
          <rect
            x="0"
            y={gyMid - tolBandPx}
            width={gw}
            height={tolBandPx * 2}
            fill="var(--cn-accent)"
            opacity="0.16"
          />
          <line
            x1="0"
            y1={gyMid}
            x2={gw}
            y2={gyMid}
            stroke="var(--cn-accent)"
            strokeWidth="1"
            strokeDasharray="4 4"
            opacity="0.7"
          />
          {history.length > 1 && (
            <polyline
              fill="none"
              stroke={statusColor}
              strokeWidth="2.2"
              strokeLinejoin="round"
              strokeLinecap="round"
              points={polyPoints}
            />
          )}
        </svg>
      </div>
    </div>
  );
};

function getGuitarTunaPitchColor(cents: number | null, toleranceCents: number): string {
  if (cents === null) return 'var(--cn-ink-subtle)';
  const abs = Math.abs(cents);
  if (abs <= toleranceCents) return 'var(--cn-accent)';
  if (abs <= Math.max(15, toleranceCents * 2.5)) return 'var(--cn-warn)';
  return 'var(--cn-danger)';
}

function getGuitarTunaPitchSoftBg(cents: number | null, toleranceCents: number): string {
  if (cents === null) return 'var(--cn-surface-well)';
  const abs = Math.abs(cents);
  if (abs <= toleranceCents) return 'var(--cn-accent-soft)';
  if (abs <= Math.max(15, toleranceCents * 2.5)) return 'var(--cn-warn-soft)';
  return 'var(--cn-danger-soft)';
}

/**
 * GuitarTuna-inspired vertical tuning stage:
 *   - Top horizontal -50¢..0..+50¢ ruler with sliding target orb & hold ring
 *   - Continuous vertical 0¢ centerline leading down into an interactive 3+3 acoustic headstock
 *   - Tappable circular pegs flanking left (D-A-E) and right (G-B-e)
 *   - Zero auto-beeps: sound plays only when explicitly tapping a Ref button
 */
const GuitarTunaStage: React.FC<{
  preset: (typeof GUITAR_TUNING_PRESETS)[number];
  tuningId: string;
  onTuningIdChange: (id: string) => void;
  referenceHz: number;
  toleranceCents: number;
  autoDetect: boolean;
  onToggleAutoDetect: () => void;
  guidedSweep: boolean;
  onToggleGuidedSweep: () => void;
  selectedStringNum: 1 | 2 | 3 | 4 | 5 | 6;
  tunedStrings: number[];
  stringReadings: Record<number, StringDetectionSnapshot>;
  liveReading: {
    midi: number;
    label: string;
    measuredHz: number;
    targetHz: number;
    cents: number;
    clarity: number;
    viaHarmonic?: boolean;
    stringNumber?: 1 | 2 | 3 | 4 | 5 | 6;
    timestamp: number;
  } | null;
  isReadingFresh: boolean;
  holdProgress: number;
  micActive: boolean;
  micDisabled: boolean;
  rmsBarPct: number;
  gateMarkerPct: number;
  rmsLevel: number;
  effectiveRmsThreshold: number;
  onStartMic: () => Promise<boolean>;
  onTapPeg: (stringNumber: 1 | 2 | 3 | 4 | 5 | 6) => void;
  onPlayRef: (stringNumber: 1 | 2 | 3 | 4 | 5 | 6) => void;
  onReset: () => void;
}> = ({
  preset,
  tuningId,
  onTuningIdChange,
  referenceHz,
  toleranceCents,
  autoDetect,
  onToggleAutoDetect,
  guidedSweep,
  onToggleGuidedSweep,
  selectedStringNum,
  tunedStrings,
  stringReadings,
  liveReading,
  isReadingFresh,
  holdProgress,
  micActive,
  micDisabled,
  rmsBarPct,
  gateMarkerPct,
  rmsLevel,
  effectiveRmsThreshold,
  onStartMic,
  onTapPeg,
  onPlayRef,
  onReset,
}) => {
  const activeString =
    preset.strings.find((s) => s.stringNumber === selectedStringNum) ?? preset.strings[0];
  const targetHz = midiToFrequency(activeString.midi, referenceHz);

  const activeCents = isReadingFresh && liveReading ? liveReading.cents : null;
  const activeMeasuredHz = isReadingFresh && liveReading ? liveReading.measuredHz : null;
  const activeDeltaHz = activeMeasuredHz !== null ? activeMeasuredHz - targetHz : null;
  const isInTune = activeCents !== null && Math.abs(activeCents) <= toleranceCents;
  const isFlat = activeCents !== null && activeCents < -toleranceCents;
  const isSharp = activeCents !== null && activeCents > toleranceCents;
  const isOffScaleLow = activeCents !== null && activeCents < -50;
  const isOffScaleHigh = activeCents !== null && activeCents > 50;
  const isFarOutOfTune = activeCents !== null && Math.abs(activeCents) >= 70;
  const pitchColor = getGuitarTunaPitchColor(activeCents, toleranceCents);

  // Actual heard chromatic note label when far out of tune (e.g. "D2")
  const heardNoteLabel = useMemo(() => {
    if (activeMeasuredHz === null || !Number.isFinite(activeMeasuredHz) || activeMeasuredHz <= 0) {
      return null;
    }
    const rawMidi = Math.round(69 + 12 * Math.log2(activeMeasuredHz / referenceHz));
    return formatMidiLabelWithFlatHint(rawMidi);
  }, [activeMeasuredHz, referenceHz]);

  // Most recently detected string snapshot (kept sticky after sound decays so user sees the gap while tuning!)
  const lastHeard = useMemo(() => {
    let bestNum: number | null = null;
    let bestSnap: StringDetectionSnapshot | null = null;
    for (const [k, snap] of Object.entries(stringReadings)) {
      if (!bestSnap || snap.timestamp > bestSnap.timestamp) {
        bestNum = Number(k);
        bestSnap = snap;
      }
    }
    if (bestNum === null || !bestSnap) return null;
    const str = preset.strings.find((s) => s.stringNumber === bestNum);
    if (!str) return null;
    const strTargetHz = midiToFrequency(str.midi, referenceHz);
    return {
      string: str,
      snap: bestSnap,
      targetHz: strTargetHz,
      deltaHz: bestSnap.measuredHz - strTargetHz,
    };
  }, [stringReadings, preset.strings, referenceHz]);

  // Horizontal sliding orb offset (-50¢ -> 6%, 0¢ -> 50%, +50¢ -> 94%)
  const clampedCents = activeCents === null ? 0 : Math.max(-50, Math.min(50, activeCents));
  const orbLeftPct = 50 + (clampedCents / 50) * 44;
  const tolHalfPct = Math.max(4, (toleranceCents / 50) * 44);
  const gapBarLeftPct = Math.min(50, orbLeftPct);
  const gapBarWidthPct = Math.abs(orbLeftPct - 50);

  // Steady hold SVG ring math
  const ringR = 26;
  const ringC = 2 * Math.PI * ringR;
  const ringOffset = ringC * (1 - (isInTune ? holdProgress : 0));

  const statusHeadline = !micActive
    ? 'Tap a peg or Start Mic to tune'
    : activeCents === null
    ? autoDetect && !guidedSweep
      ? 'Pluck any string to detect'
      : `Pluck string ${activeString.stringNumber} (${activeString.label})`
    : isInTune
    ? holdProgress >= 1
      ? `In tune! String ${activeString.stringNumber} (${activeString.label}) ✓`
      : 'On target — hold steady…'
    : isFlat
    ? 'Too low · Tighten peg →'
    : '← Loosen peg · Too high';

  // Standard 3+3 acoustic headstock peg layout (viewed from front, nut at bottom)
  // Left side (top -> bottom): 4 (D3), 5 (A2), 6 (E2)
  // Right side (top -> bottom): 3 (G3), 2 (B3), 1 (e4)
  const leftOrder: Array<1 | 2 | 3 | 4 | 5 | 6> = [4, 5, 6];
  const rightOrder: Array<1 | 2 | 3 | 4 | 5 | 6> = [3, 2, 1];

  const getStr = (num: 1 | 2 | 3 | 4 | 5 | 6) =>
    preset.strings.find((s) => s.stringNumber === num) ?? preset.strings[0];

  // Geometry inside the 340x295 SVG headstock canvas
  const postCoords: Record<number, { x: number; y: number; nutX: number; side: 'left' | 'right'; width: number }> = {
    6: { x: 118, y: 194, nutX: 140, side: 'left', width: 3.1 },
    5: { x: 118, y: 128, nutX: 152, side: 'left', width: 2.5 },
    4: { x: 118, y: 64, nutX: 164, side: 'left', width: 2.0 },
    3: { x: 222, y: 64, nutX: 176, side: 'right', width: 1.65 },
    2: { x: 222, y: 128, nutX: 188, side: 'right', width: 1.3 },
    1: { x: 222, y: 194, nutX: 200, side: 'right', width: 1.0 },
  };
  const nutY = 274;

  const renderPegButton = (num: 1 | 2 | 3 | 4 | 5 | 6) => {
    const s = getStr(num);
    const isSelected = selectedStringNum === num;
    const isLocked = isSelected && (!autoDetect || guidedSweep);
    const isChecked = tunedStrings.includes(num);
    const snap = stringReadings[num];
    const isRinging =
      micActive && snap !== undefined && performance.now() - snap.timestamp <= STRING_RINGING_MS;
    const isLiveHere = isReadingFresh && liveReading?.stringNumber === num;
    const pegColor = isLiveHere
      ? pitchColor
      : isChecked
      ? 'var(--cn-accent)'
      : isLocked
      ? 'var(--cn-accent-2)'
      : snap
      ? getGuitarTunaPitchColor(snap.cents, toleranceCents)
      : 'var(--cn-border-strong)';

    const noteLetter =
      num === 1 && s.noteName === 'E' && preset.id === 'standard'
        ? 'e'
        : s.noteName.replace('#', '♯');

    const badgeText = isLiveHere
      ? Math.abs(liveReading!.cents) <= toleranceCents
        ? 'In tune'
        : `${liveReading!.cents > 0 ? '+' : ''}${Math.round(liveReading!.cents)}¢`
      : isChecked
      ? 'Tuned'
      : snap
      ? `${snap.cents > 0 ? '+' : ''}${Math.round(snap.cents)}¢`
      : `S${num}`;

    return (
      <div
        key={num}
        className="flex flex-col items-center gap-0.5"
      >
        <button
          type="button"
          onClick={() => onTapPeg(num)}
          title={`Detect String ${num} (${s.label} · ${formatHz(midiToFrequency(s.midi, referenceHz))} Hz)`}
          className={`relative w-12 h-12 sm:w-14 sm:h-14 rounded-full border-2 flex flex-col items-center justify-center transition-all cursor-pointer select-none shadow-sm active:scale-95 ${
            isLiveHere
              ? 'scale-105 shadow-md'
              : isLocked
              ? 'scale-[1.03]'
              : 'hover:scale-105'
          }`}
          style={{
            backgroundColor: isChecked && !isLiveHere
              ? 'var(--cn-accent)'
              : isLiveHere && Math.abs(liveReading!.cents) <= toleranceCents
              ? 'var(--cn-accent)'
              : isLiveHere
              ? getGuitarTunaPitchSoftBg(liveReading!.cents, toleranceCents)
              : isLocked
              ? 'var(--cn-accent-2-soft)'
              : 'var(--cn-surface-soft)',
            borderColor: pegColor,
            color:
              (isChecked && !isLiveHere) ||
              (isLiveHere && Math.abs(liveReading!.cents) <= toleranceCents)
                ? '#ffffff'
                : isLiveHere
                ? pegColor
                : isLocked
                ? 'var(--cn-accent-2)'
                : 'var(--cn-ink)',
            boxShadow:
              isRinging || isLocked
                ? `0 0 0 4px ${isChecked || isInTune ? 'var(--cn-accent-soft)' : isLocked && !isLiveHere ? 'var(--cn-accent-2-soft)' : getGuitarTunaPitchSoftBg(liveReading?.cents ?? snap?.cents ?? null, toleranceCents)}`
                : undefined,
          }}
        >
          <span className="font-serif text-xl sm:text-2xl font-bold leading-none">
            {noteLetter}
          </span>
          <span className="text-[9px] font-mono font-semibold opacity-75 leading-none mt-0.5">
            {num}
          </span>

          {isChecked && (
            <span
              className="absolute -top-1 -right-1 w-4.5 h-4.5 rounded-full bg-[var(--cn-surface)] border border-[var(--cn-accent)] text-[var(--cn-accent)] flex items-center justify-center shadow-xs"
              aria-hidden="true"
            >
              <Check className="w-2.5 h-2.5 stroke-[3]" />
            </span>
          )}
        </button>
        <span
          className="text-[10px] font-mono font-semibold leading-none px-1.5 py-0.5 rounded bg-[var(--cn-surface)]/80"
          style={{
            color:
              isLiveHere || isChecked
                ? isLiveHere
                  ? pitchColor
                  : 'var(--cn-accent)'
                : snap
                ? getGuitarTunaPitchColor(snap.cents, toleranceCents)
                : 'var(--cn-ink-subtle)',
          }}
        >
          {badgeText}
        </span>
      </div>
    );
  };

  const rulerTicks = [-50, -40, -30, -20, -10, 0, 10, 20, 30, 40, 50];

  return (
    <div className="relative rounded-2xl border border-[var(--cn-border)] bg-[var(--cn-surface)] shadow-sm overflow-hidden">
      {/* Top GuitarTuna Control Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 px-4 sm:px-5 py-3 border-b border-[var(--cn-border)] bg-[var(--cn-surface-soft)]">
        <div className="flex items-center gap-2 min-w-0">
          <select
            id="guitar-tuning-preset"
            value={tuningId}
            onChange={(e) => onTuningIdChange(e.target.value)}
            aria-label="Guitar tuning preset"
            className="rounded-lg border border-[var(--cn-border-strong)] bg-[var(--cn-surface)] px-2.5 py-1.5 text-xs font-semibold text-[var(--cn-ink)] focus:outline-none focus:ring-2 focus:ring-[var(--cn-accent)]/40"
          >
            {GUITAR_TUNING_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.shortLabel})
              </option>
            ))}
          </select>
          {(tunedStrings.length > 0 || Object.keys(stringReadings).length > 0) && (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-[var(--cn-ink-muted)] hover:text-[var(--cn-ink)] cursor-pointer"
              title="Clear tuned checkmarks"
            >
              <RotateCcw className="w-3 h-3" />
              Reset ({tunedStrings.length}/6)
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          {/* Guided 6->1 sweep button */}
          <button
            type="button"
            onClick={onToggleGuidedSweep}
            disabled={micDisabled}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
              guidedSweep
                ? 'border-[var(--cn-accent)] bg-[var(--cn-accent-soft)] text-[var(--cn-accent)]'
                : 'border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink-2)] hover:bg-[var(--cn-surface-muted)]'
            }`}
          >
            <Mic className="w-3 h-3" />
            {guidedSweep ? `Sweep S${selectedStringNum}` : '6→1 Sweep'}
          </button>

          {/* Iconic GuitarTuna AUTO switch */}
          <button
            type="button"
            role="switch"
            aria-checked={autoDetect && !guidedSweep}
            onClick={onToggleAutoDetect}
            className="inline-flex items-center gap-2 pl-2.5 pr-1.5 py-1 rounded-full border border-[var(--cn-border-strong)] bg-[var(--cn-surface)] cursor-pointer transition-colors"
          >
            <span
              className={`text-[11px] font-bold tracking-wider uppercase ${
                autoDetect && !guidedSweep
                  ? 'text-[var(--cn-accent)]'
                  : 'text-[var(--cn-ink-subtle)]'
              }`}
            >
              Auto
            </span>
            <span
              className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                autoDetect && !guidedSweep
                  ? 'bg-[var(--cn-accent)]'
                  : 'bg-[var(--cn-border-strong)]'
              }`}
            >
              <span
                className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow transition-transform ${
                  autoDetect && !guidedSweep ? 'translate-x-[18px]' : 'translate-x-[3px]'
                }`}
              />
            </span>
          </button>
        </div>
      </div>

      {/* Main GuitarTuna Stage with continuous vertical centerline */}
      <div className="relative flex flex-col items-center pt-5 pb-4 px-3 sm:px-6">
        {/* Background vertical target line */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-[112px] bottom-[56px] left-1/2 -translate-x-1/2 w-px transition-colors duration-150"
          style={{
            backgroundColor: isInTune
              ? 'var(--cn-accent)'
              : 'var(--cn-border-strong)',
            opacity: isInTune ? 0.75 : 0.45,
          }}
        />

        {/* Big Detected String + Gap Pill Cluster */}
        <div className="relative z-10 flex flex-col items-center text-center mb-3 min-h-[78px] justify-center gap-1">
          <div className="flex flex-wrap items-center justify-center gap-2">
            <span
              className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border"
              style={{
                borderColor:
                  isReadingFresh && activeCents !== null
                    ? pitchColor
                    : 'var(--cn-border-strong)',
                backgroundColor:
                  isReadingFresh && activeCents !== null
                    ? getGuitarTunaPitchSoftBg(activeCents, toleranceCents)
                    : 'var(--cn-surface-soft)',
                color:
                  isReadingFresh && activeCents !== null
                    ? pitchColor
                    : 'var(--cn-ink-2)',
              }}
            >
              {isReadingFresh && activeCents !== null ? (
                <>
                  <span
                    className="w-1.5 h-1.5 rounded-full animate-pulse"
                    style={{ backgroundColor: pitchColor }}
                  />
                  {autoDetect && !guidedSweep ? 'Detected:' : 'String:'}{' '}
                  <strong>
                    S{activeString.stringNumber} ({activeString.label})
                  </strong>
                  {liveReading?.viaHarmonic && (
                    <span className="text-[9px] opacity-80">via harmonic</span>
                  )}
                </>
              ) : (
                <>
                  Target: <strong>S{activeString.stringNumber} ({activeString.label})</strong> ·{' '}
                  {formatHz(targetHz)} Hz
                </>
              )}
            </span>
          </div>

          <p
            className="text-base sm:text-lg font-bold tracking-tight transition-colors"
            style={{
              color: !micActive
                ? 'var(--cn-ink-muted)'
                : activeCents === null
                ? 'var(--cn-ink-2)'
                : pitchColor,
            }}
          >
            {statusHeadline}
          </p>

          {/* Prominent Gap Readout (Live or Sticky Last-Played) */}
          {isReadingFresh && activeCents !== null && activeDeltaHz !== null && activeMeasuredHz !== null ? (
            <div className="flex flex-wrap items-center justify-center gap-1.5 text-xs font-mono">
              <span
                className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg font-bold border"
                style={{
                  color: pitchColor,
                  borderColor: pitchColor,
                  backgroundColor: getGuitarTunaPitchSoftBg(activeCents, toleranceCents),
                }}
              >
                Gap {formatSignedCents(activeCents)}
                {(isOffScaleLow || isOffScaleHigh) && (
                  <span className="text-[10px] font-semibold opacity-85">
                    ({isOffScaleLow ? 'off scale low' : 'off scale high'})
                  </span>
                )}
              </span>
              <span className="inline-flex items-center px-2 py-0.5 rounded-lg border border-[var(--cn-border)] bg-[var(--cn-surface-soft)] text-[var(--cn-ink-2)] font-semibold">
                {formatHzDelta(activeDeltaHz)}
              </span>
              {isFarOutOfTune && heardNoteLabel && (
                <span className="text-[11px] font-sans font-medium text-[var(--cn-ink-muted)]">
                  Hearing <strong className="text-[var(--cn-ink)]">{heardNoteLabel}</strong> (≈{' '}
                  {(Math.abs(activeCents) / 100).toFixed(1)} semitones {activeCents < 0 ? 'low' : 'high'})
                </span>
              )}
              {!isFarOutOfTune && (
                <span className="text-[11px] text-[var(--cn-ink-subtle)]">
                  {formatHz(activeMeasuredHz)} → {formatHz(targetHz)} Hz
                </span>
              )}
            </div>
          ) : lastHeard ? (
            <div className="flex flex-wrap items-center justify-center gap-1.5 text-[11px] font-mono text-[var(--cn-ink-muted)]">
              <span>
                Last played:{' '}
                <strong className="text-[var(--cn-ink)]">
                  S{lastHeard.string.stringNumber} ({lastHeard.string.label})
                </strong>
              </span>
              <span
                className="font-semibold px-1.5 py-0.5 rounded border"
                style={{
                  color: getGuitarTunaPitchColor(lastHeard.snap.cents, toleranceCents),
                  borderColor: getGuitarTunaPitchColor(lastHeard.snap.cents, toleranceCents),
                  backgroundColor: getGuitarTunaPitchSoftBg(lastHeard.snap.cents, toleranceCents),
                }}
              >
                Gap {formatSignedCents(lastHeard.snap.cents)} · {formatHzDelta(lastHeard.deltaHz)}
              </span>
            </div>
          ) : (
            <div className="text-[11px] font-mono text-[var(--cn-ink-subtle)]">
              Target {formatHz(targetHz)} Hz · Gap shows as you pluck
            </div>
          )}

          {!micActive && !micDisabled && (
            <button
              type="button"
              onClick={() => {
                void onStartMic();
              }}
              className="mt-1.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--cn-accent)] text-white text-xs font-semibold hover:opacity-95 shadow-sm cursor-pointer"
            >
              <Mic className="w-3.5 h-3.5" />
              Start listening
            </button>
          )}
        </div>

        {/* Iconic Horizontal Ruler + Gap Bar + Sliding Orb Gauge */}
        <div className="relative z-10 w-full max-w-[460px] h-[86px] flex flex-col justify-center mb-1">
          {/* Ruler labels */}
          <div className="flex items-center justify-between text-[10px] font-mono font-semibold px-1 mb-1">
            <span className={isFlat ? 'text-[var(--cn-danger)]' : 'text-[var(--cn-ink-subtle)]'}>
              {isOffScaleLow ? '◀◀ ' : ''}−50¢ LOW
            </span>
            <span
              className={`transition-colors ${
                isInTune ? 'text-[var(--cn-accent)] font-bold' : 'text-[var(--cn-ink-subtle)]'
              }`}
            >
              0¢ TARGET
            </span>
            <span className={isSharp ? 'text-[var(--cn-danger)]' : 'text-[var(--cn-ink-subtle)]'}>
              HIGH +50¢{isOffScaleHigh ? ' ▶▶' : ''}
            </span>
          </div>

          {/* Horizontal ruler track */}
          <div className="relative h-14 flex items-center">
            {/* Base track line */}
            <div className="w-full h-2.5 rounded-full bg-[var(--cn-surface-well)] border border-[var(--cn-border)] overflow-hidden relative">
              {/* Target emerald band in center */}
              <div
                className="absolute top-0 bottom-0 transition-opacity"
                style={{
                  left: `${50 - tolHalfPct}%`,
                  width: `${tolHalfPct * 2}%`,
                  backgroundColor: 'var(--cn-accent)',
                  opacity: isInTune ? 0.95 : 0.35,
                }}
              />

              {/* Live glowing GAP ribbon stretching from 0¢ target centerline to played orb */}
              {activeCents !== null && !isInTune && gapBarWidthPct > 0.5 && (
                <div
                  className="absolute top-0 bottom-0 rounded-full"
                  style={{
                    left: `${gapBarLeftPct}%`,
                    width: `${gapBarWidthPct}%`,
                    backgroundColor: pitchColor,
                    opacity: 0.78,
                    transition: 'left 85ms linear, width 85ms linear, background-color 140ms ease',
                  }}
                />
              )}
            </div>

            {/* Tick marks along ruler */}
            <div className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2">
              {rulerTicks.map((t) => {
                const pct = 50 + (t / 50) * 44;
                const isCenter = t === 0;
                const isMajor = Math.abs(t) === 50 || Math.abs(t) === 20 || isCenter;
                return (
                  <div
                    key={t}
                    className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full"
                    style={{
                      left: `${pct}%`,
                      width: isCenter ? '3px' : isMajor ? '2px' : '1px',
                      height: isCenter ? '32px' : isMajor ? '18px' : '10px',
                      backgroundColor: isCenter
                        ? 'var(--cn-accent)'
                        : 'var(--cn-border-strong)',
                      opacity: isCenter ? 0.95 : 0.75,
                    }}
                  />
                );
              })}
            </div>

            {/* Top center diamond pointer */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 -top-0.5 -translate-x-1/2 w-2.5 h-2.5 rotate-45 rounded-[1px] transition-colors"
              style={{
                backgroundColor: isInTune ? 'var(--cn-accent)' : 'var(--cn-border-strong)',
              }}
            />

            {/* Sliding GuitarTuna Orb */}
            <div
              className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 will-change-transform"
              style={{
                left: `${orbLeftPct}%`,
                transition:
                  activeCents === null
                    ? 'left 260ms cubic-bezier(0.22, 1, 0.36, 1)'
                    : 'left 85ms linear',
              }}
            >
              <div className={`relative w-14 h-14 flex items-center justify-center ${isInTune ? 'animate-tuner-orb-pop' : ''}`}>
                {/* Circular hold-steady progress ring */}
                <svg className="absolute inset-0 w-14 h-14 -rotate-90" viewBox="0 0 60 60" aria-hidden="true">
                  <circle
                    cx="30"
                    cy="30"
                    r={ringR}
                    fill="none"
                    stroke="var(--cn-border)"
                    strokeWidth="2.5"
                    opacity={isInTune ? 0.35 : 0}
                  />
                  <circle
                    cx="30"
                    cy="30"
                    r={ringR}
                    fill="none"
                    stroke="var(--cn-accent)"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    strokeDasharray={ringC}
                    strokeDashoffset={ringOffset}
                    style={{ transition: 'stroke-dashoffset 60ms linear' }}
                  />
                </svg>

                {/* Glowing outer halo when active */}
                {activeCents !== null && (
                  <div
                    className="absolute inset-1 rounded-full blur-md opacity-30 pointer-events-none"
                    style={{ backgroundColor: pitchColor }}
                  />
                )}

                {/* Main orb circle */}
                <div
                  className="relative w-11 h-11 rounded-full border-2 flex items-center justify-center font-mono text-xs font-bold shadow-md transition-colors duration-150"
                  style={{
                    backgroundColor:
                      activeCents === null
                        ? 'var(--cn-surface-soft)'
                        : pitchColor,
                    borderColor:
                      activeCents === null
                        ? 'var(--cn-border-strong)'
                        : 'var(--cn-surface)',
                    color:
                      activeCents === null
                        ? 'var(--cn-ink-subtle)'
                        : '#ffffff',
                  }}
                >
                  {activeCents === null ? (
                    <span className="text-sm font-serif font-bold">
                      {activeString.noteName.replace('#', '♯')}
                    </span>
                  ) : isInTune ? (
                    <Check className="w-5 h-5 stroke-[3]" />
                  ) : (
                    <span>{`${activeCents > 0 ? '+' : ''}${Math.round(activeCents)}`}</span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Subtle inline RMS input meter */}
          <div className="flex items-center justify-center gap-2 mt-1">
            <div className="relative h-1 w-32 rounded-full bg-[var(--cn-surface-well)] overflow-hidden">
              <div
                className="h-full rounded-full transition-[width] duration-75"
                style={{
                  width: `${rmsBarPct}%`,
                  backgroundColor:
                    rmsLevel >= effectiveRmsThreshold
                      ? 'var(--cn-accent)'
                      : 'var(--cn-ink-subtle)',
                }}
              />
              <div
                className="absolute top-0 bottom-0 w-px bg-[var(--cn-ink)]/40"
                style={{ left: `${gateMarkerPct}%` }}
              />
            </div>
            <span className="text-[9px] font-mono text-[var(--cn-ink-subtle)] uppercase tracking-wider">
              {micActive ? (rmsLevel >= effectiveRmsThreshold ? 'Hearing' : 'Listening') : 'Mic off'}
            </span>
          </div>
        </div>

        {/* All 6 strings tuned celebration strip */}
        {tunedStrings.length === 6 && (
          <div className="relative z-10 mb-2 rounded-full border border-[var(--cn-accent)]/40 bg-[var(--cn-accent-soft)] px-4 py-1.5 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--cn-accent)]">
            <Check className="w-3.5 h-3.5 stroke-[2.75]" />
            All 6 strings in tune!
          </div>
        )}

        {/* Iconic 3+3 Acoustic Guitar Headstock + Flanking Tappable Pegs */}
        <div className="relative z-10 w-full max-w-[440px] flex items-center justify-center gap-2 sm:gap-4 my-1">
          {/* Left Peg Column: 4 (top), 5 (mid), 6 (bottom) */}
          <div className="flex flex-col justify-between h-[250px] sm:h-[268px] py-2 shrink-0 z-10">
            {leftOrder.map((num) => renderPegButton(num))}
          </div>

          {/* Center SVG Headstock */}
          <div className="relative flex-1 max-w-[270px] -mx-3 sm:-mx-5">
            <svg
              viewBox="0 0 340 292"
              className="w-full h-auto block drop-shadow-sm"
              role="img"
              aria-label="Interactive guitar headstock"
            >
              <defs>
                <linearGradient id="headstockWood" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#3b2619" />
                  <stop offset="48%" stopColor="#523523" />
                  <stop offset="100%" stopColor="#342015" />
                </linearGradient>
                <linearGradient id="headstockBevel" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#ffffff" stopOpacity="0.14" />
                  <stop offset="100%" stopColor="#000000" stopOpacity="0.22" />
                </linearGradient>
                <linearGradient id="nutIvory" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#faf7ef" />
                  <stop offset="100%" stopColor="#ddd4c2" />
                </linearGradient>
              </defs>

              {/* Horizontal leader lines from peg buttons into tuning machines */}
              {[6, 5, 4, 3, 2, 1].map((num) => {
                const p = postCoords[num];
                const isSelected = selectedStringNum === num;
                const isChecked = tunedStrings.includes(num);
                const isLiveHere = isReadingFresh && liveReading?.stringNumber === num;
                const lineColor = isLiveHere
                  ? pitchColor
                  : isChecked
                  ? 'var(--cn-accent)'
                  : isSelected
                  ? 'var(--cn-accent-2)'
                  : 'var(--cn-border-strong)';
                return (
                  <g key={`leader-${num}`}>
                    <line
                      x1={p.side === 'left' ? 4 : 336}
                      y1={p.y}
                      x2={p.x + (p.side === 'left' ? -30 : 30)}
                      y2={p.y}
                      stroke={lineColor}
                      strokeWidth={isSelected || isLiveHere ? 2.5 : 1.5}
                      strokeLinecap="round"
                      opacity={isSelected || isLiveHere ? 0.95 : 0.45}
                    />
                    {/* Tuning machine shaft & button stub */}
                    <rect
                      x={p.side === 'left' ? p.x - 42 : p.x + 14}
                      y={p.y - 5}
                      width="28"
                      height="10"
                      rx="3"
                      fill="#9ca3af"
                      stroke="#4b5563"
                      strokeWidth="1"
                    />
                    <rect
                      x={p.side === 'left' ? p.x - 52 : p.x + 36}
                      y={p.y - 10}
                      width="14"
                      height="20"
                      rx="4"
                      fill={isLiveHere ? pitchColor : isChecked ? '#10b981' : '#e5e7eb'}
                      stroke={isLiveHere || isChecked ? '#ffffff' : '#6b7280'}
                      strokeWidth="1.2"
                      className="cursor-pointer"
                      onClick={() => onTapPeg(num as 1 | 2 | 3 | 4 | 5 | 6)}
                    />
                  </g>
                );
              })}

              {/* Classic acoustic guitar headstock silhouette */}
              <path
                d="M 122 278
                   L 122 252
                   C 122 238, 92 224, 88 202
                   L 82 54
                   C 81 36, 94 24, 114 22
                   Q 170 15, 226 22
                   C 246 24, 259 36, 258 54
                   L 252 202
                   C 248 224, 218 238, 218 252
                   L 218 278 Z"
                fill="url(#headstockWood)"
                stroke="#23160f"
                strokeWidth="2.5"
              />
              {/* Subtle top wood bevel & inlay line */}
              <path
                d="M 124 276
                   L 124 252
                   C 124 238, 95 224, 91 202
                   L 85 55
                   C 84 39, 96 28, 115 26
                   Q 170 19, 225 26
                   C 244 28, 256 39, 255 55
                   L 249 202
                   C 245 224, 216 238, 216 252
                   L 216 276 Z"
                fill="url(#headstockBevel)"
              />
              {/* Decorative headstock truss-rod cover */}
              <path
                d="M 157 265 L 183 265 L 176 230 Q 170 222 164 230 Z"
                fill="#1b1411"
                stroke="#6b5648"
                strokeWidth="1"
                opacity="0.88"
              />
              <circle cx="170" cy="233" r="1.4" fill="#d1d5db" />
              <circle cx="170" cy="259" r="1.4" fill="#d1d5db" />

              {/* Subtle brand-free mother-of-pearl inlay bar */}
              <path
                d="M 148 39 Q 170 33 192 39"
                fill="none"
                stroke="#f3ece0"
                strokeWidth="2.2"
                strokeLinecap="round"
                opacity="0.55"
              />

              {/* Neck continuing below nut */}
              <rect x="122" y="274" width="96" height="18" fill="#2c1d14" />

              {/* Nut bar */}
              <rect
                x="119"
                y={nutY - 5}
                width="102"
                height="11"
                rx="2.5"
                fill="url(#nutIvory)"
                stroke="#78716c"
                strokeWidth="1"
              />

              {/* Strings running cleanly from nut slots to tuning posts */}
              {[6, 5, 4, 3, 2, 1].map((num) => {
                const p = postCoords[num];
                const isSelected = selectedStringNum === num;
                const isChecked = tunedStrings.includes(num);
                const snap = stringReadings[num];
                const isRinging =
                  micActive &&
                  snap !== undefined &&
                  performance.now() - snap.timestamp <= STRING_RINGING_MS;
                const isLiveHere = isReadingFresh && liveReading?.stringNumber === num;

                const strColor = isLiveHere
                  ? pitchColor
                  : isChecked
                  ? '#34d399'
                  : isSelected
                  ? '#93c5fd'
                  : num >= 4
                  ? '#d6b485'
                  : '#e5e7eb';

                return (
                  <g key={`str-${num}`}>
                    {/* Glowing aura when actively ringing or selected */}
                    {(isRinging || isLiveHere || isSelected) && (
                      <line
                        x1={p.nutX}
                        y1={292}
                        x2={p.x}
                        y2={p.y}
                        stroke={isLiveHere ? pitchColor : isChecked ? '#10b981' : '#60a5fa'}
                        strokeWidth={p.width + 6}
                        strokeLinecap="round"
                        opacity={isLiveHere || isRinging ? 0.55 : 0.25}
                        className={isLiveHere || isRinging ? 'animate-tuner-string-vib' : undefined}
                      />
                    )}
                    {/* Base string */}
                    <line
                      x1={p.nutX}
                      y1={292}
                      x2={p.x}
                      y2={p.y}
                      stroke={strColor}
                      strokeWidth={isLiveHere ? p.width + 0.8 : p.width}
                      strokeLinecap="round"
                    />
                    {/* Nut groove notch */}
                    <circle cx={p.nutX} cy={nutY} r="1.4" fill="#57534e" />
                  </g>
                );
              })}

              {/* 6 Metallic Tuning Posts */}
              {[6, 5, 4, 3, 2, 1].map((num) => {
                const p = postCoords[num];
                const isSelected = selectedStringNum === num;
                const isChecked = tunedStrings.includes(num);
                const isLiveHere = isReadingFresh && liveReading?.stringNumber === num;
                const postStroke = isLiveHere
                  ? pitchColor
                  : isChecked
                  ? '#10b981'
                  : isSelected
                  ? '#60a5fa'
                  : '#9ca3af';

                return (
                  <g
                    key={`post-${num}`}
                    className="cursor-pointer"
                    onClick={() => onTapPeg(num as 1 | 2 | 3 | 4 | 5 | 6)}
                  >
                    {/* Outer ferrule washer */}
                    <circle
                      cx={p.x}
                      cy={p.y}
                      r="14"
                      fill="#1f2937"
                      stroke={postStroke}
                      strokeWidth={isLiveHere || isSelected ? 3 : 1.6}
                    />
                    {/* Inner chrome post */}
                    <circle cx={p.x} cy={p.y} r="7.5" fill="#d1d5db" stroke="#4b5563" strokeWidth="1" />
                    <circle cx={p.x} cy={p.y} r="2.2" fill="#374151" />
                    {/* Subtle string coil highlight */}
                    <circle
                      cx={p.x}
                      cy={p.y}
                      r="10.2"
                      fill="none"
                      stroke={num >= 4 ? '#d6b485' : '#f3f4f6'}
                      strokeWidth="1.2"
                      opacity="0.7"
                    />
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Right Peg Column: 3 (top), 2 (mid), 1 (bottom) */}
          <div className="flex flex-col justify-between h-[250px] sm:h-[268px] py-2 shrink-0 z-10">
            {rightOrder.map((num) => renderPegButton(num))}
          </div>
        </div>

        {/* Bottom quick actions: play reference pluck for active string */}
        <div className="relative z-10 flex flex-wrap items-center justify-center gap-2 pt-2 border-t border-[var(--cn-border)] w-full mt-2">
          <button
            type="button"
            onClick={() => onPlayRef(selectedStringNum)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--cn-border-strong)] bg-[var(--cn-surface-soft)] text-xs font-semibold text-[var(--cn-ink)] hover:bg-[var(--cn-surface-muted)] transition-colors cursor-pointer"
          >
            <Volume2 className="w-3.5 h-3.5 text-[var(--cn-accent)]" />
            Hear {activeString.label} reference ({formatHz(targetHz)} Hz)
          </button>
          <span className="text-[11px] text-[var(--cn-ink-subtle)]">
            {autoDetect && !guidedSweep
              ? 'Auto mode — pluck any string, or tap a peg to lock'
              : guidedSweep
              ? 'Guided sweep — advances automatically when in tune'
              : `Locked to string ${selectedStringNum} (${activeString.label})`}
          </span>
        </div>
      </div>
    </div>
  );
};

export const TunerView: React.FC<TunerViewProps> = ({
  mode,
  onModeChange,
  micActive,
  micError,
  micPermission,
  rmsLevel,
  effectiveRmsThreshold,
  sensitivityScale,
  onSensitivityScaleChange,
  onStartMic,
  onStopMic,
  onRegisterMicHandler,
  onRegisterParams,
}) => {
  const [config, setConfig] = useState<PersistedTunerConfig>(loadTunerConfig);
  const [selectedStringNum, setSelectedStringNum] = useState<1 | 2 | 3 | 4 | 5 | 6>(6);
  const [selectedPianoMidi, setSelectedPianoMidi] = useState<number>(69); // A4
  const [pianoOctaveRangeId, setPianoOctaveRangeId] = useState<string>('mid');
  const [tunedStrings, setTunedStrings] = useState<number[]>([]);
  const [tunedPianoMidis, setTunedPianoMidis] = useState<number[]>([]);
  const [guidedSweep, setGuidedSweep] = useState<boolean>(false);
  const [showStringDetails, setShowStringDetails] = useState<boolean>(false);
  const [stringReadings, setStringReadings] = useState<Record<number, StringDetectionSnapshot>>({});

  // Live pitch detection UI state (smoothed & throttled cleanly)
  const [liveReading, setLiveReading] = useState<{
    midi: number;
    label: string;
    measuredHz: number;
    targetHz: number;
    cents: number;
    clarity: number;
    stretchCents: number;
    viaHarmonic?: boolean;
    stringNumber?: 1 | 2 | 3 | 4 | 5 | 6;
    timestamp: number;
  } | null>(null);
  const [centsHistory, setCentsHistory] = useState<number[]>([]);
  const [holdProgress, setHoldProgress] = useState<number>(0);

  // Refs for low-latency frame processing
  const smoothCentsRef = useRef<number | null>(null);
  const smoothFreqRef = useRef<number | null>(null);
  const lastTargetKeyRef = useRef<string>('');
  const lastReadingAtRef = useRef<number>(0);
  const lastUiPushRef = useRef<number>(0);
  const inTuneSinceRef = useRef<number | null>(null);
  const historyRef = useRef<number[]>([]);
  const configRef = useRef(config);
  const modeRef = useRef(mode);
  const selectedStringRef = useRef(selectedStringNum);
  const selectedPianoMidiRef = useRef(selectedPianoMidi);
  const guidedSweepRef = useRef(guidedSweep);
  const tunedStringsRef = useRef<number[]>(tunedStrings);
  const lastSweepAdvanceAtRef = useRef<number>(0);
  const pendingAutoStringRef = useRef<{ num: 1 | 2 | 3 | 4 | 5 | 6; count: number }>({
    num: 6,
    count: 0,
  });
  const pianoScrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    configRef.current = config;
    try {
      window.localStorage.setItem(TUNER_CONFIG_KEY, JSON.stringify(config));
    } catch {
      // ignore storage errors
    }
  }, [config]);

  useEffect(() => {
    modeRef.current = mode;
    // Reset smoothing and checks when switching instrument tuner
    smoothCentsRef.current = null;
    smoothFreqRef.current = null;
    lastTargetKeyRef.current = '';
    inTuneSinceRef.current = null;
    historyRef.current = [];
    setLiveReading(null);
    setCentsHistory([]);
    setHoldProgress(0);
  }, [mode]);

  useEffect(() => {
    selectedStringRef.current = selectedStringNum;
  }, [selectedStringNum]);

  useEffect(() => {
    selectedPianoMidiRef.current = selectedPianoMidi;
  }, [selectedPianoMidi]);

  useEffect(() => {
    guidedSweepRef.current = guidedSweep;
  }, [guidedSweep]);

  useEffect(() => {
    tunedStringsRef.current = tunedStrings;
  }, [tunedStrings]);

  const activePreset = useMemo(
    () =>
      GUITAR_TUNING_PRESETS.find((p) => p.id === config.tuningId) ??
      GUITAR_TUNING_PRESETS[0],
    [config.tuningId]
  );

  // Clear tuned checkmarks and per-string snapshots when changing guitar tuning preset or A4 reference
  useEffect(() => {
    setTunedStrings([]);
    setTunedPianoMidis([]);
    setStringReadings({});
  }, [config.tuningId, config.referenceHz, config.pianoTemperament]);

  // Register live YIN range & A4 reference parameters with parent mic engine
  useEffect(() => {
    onRegisterParams({
      referencePitchHz: config.referenceHz,
      minFreqHz: mode === 'piano' ? 27 : 52,
      maxFreqHz: mode === 'piano' ? 4200 : 1200,
      yinThreshold: mode === 'piano' ? 0.14 : 0.15,
    });
    return () => {
      onRegisterParams(null);
    };
  }, [mode, config.referenceHz, onRegisterParams]);

  // Handle incoming live mic pitch frames
  useEffect(() => {
    const handlePitch = (reading: PitchReading) => {
      const now = performance.now();
      const cfg = configRef.current;
      const curMode = modeRef.current;

      // Ignore noisy/weakly periodic frames so needle stays calm
      if (reading.clarity < 0.52) return;

      let targetMidi: number;
      let targetHz: number;
      let effectiveHz = reading.frequency;
      let rawCents: number;
      let stretchCents = 0;
      let viaHarmonic = false;
      let targetKey: string;
      let stringNumber: 1 | 2 | 3 | 4 | 5 | 6 | undefined;

      if (curMode === 'guitar') {
        const preset =
          GUITAR_TUNING_PRESETS.find((p) => p.id === cfg.tuningId) ??
          GUITAR_TUNING_PRESETS[0];
        if (cfg.autoDetect && !guidedSweepRef.current) {
          const match = matchGuitarStringAuto(reading.frequency, preset, cfg.referenceHz);
          let chosenString = match.string;
          let chosenTargetHz = match.targetHz;
          let chosenEffectiveHz = match.effectiveHz;
          let chosenCents = match.cents;
          let chosenViaHarmonic = match.viaHarmonic;

          // Brief hysteresis keeps the detected string stable on attack transients
          const prevStrNum = selectedStringRef.current;
          const isSilentBreak = now - lastReadingAtRef.current > 260;
          if (!isSilentBreak && chosenString.stringNumber !== prevStrNum) {
            const prevStr = preset.strings.find((s) => s.stringNumber === prevStrNum);
            const prevTargetHz = prevStr ? midiToFrequency(prevStr.midi, cfg.referenceHz) : 0;
            const prevResolved = prevStr
              ? resolveGuitarStringFrequency(reading.frequency, prevTargetHz, prevStr.stringNumber >= 4)
              : null;
            const clearlyCloser =
              !prevResolved || Math.abs(chosenCents) + 40 < Math.abs(prevResolved.cents);

            if (!clearlyCloser) {
              if (pendingAutoStringRef.current.num === chosenString.stringNumber) {
                pendingAutoStringRef.current.count += 1;
              } else {
                pendingAutoStringRef.current = { num: chosenString.stringNumber, count: 1 };
              }
              if (pendingAutoStringRef.current.count < 2 && prevStr && prevResolved) {
                chosenString = prevStr;
                chosenTargetHz = prevTargetHz;
                chosenEffectiveHz = prevResolved.effectiveHz;
                chosenCents = prevResolved.cents;
                chosenViaHarmonic = prevResolved.viaHarmonic;
              } else {
                pendingAutoStringRef.current = { num: chosenString.stringNumber, count: 0 };
              }
            } else {
              pendingAutoStringRef.current = { num: chosenString.stringNumber, count: 0 };
            }
          } else {
            pendingAutoStringRef.current = { num: chosenString.stringNumber, count: 0 };
          }

          targetMidi = chosenString.midi;
          targetHz = chosenTargetHz;
          effectiveHz = chosenEffectiveHz;
          rawCents = chosenCents;
          viaHarmonic = chosenViaHarmonic;
          stringNumber = chosenString.stringNumber;
          selectedStringRef.current = stringNumber;
          targetKey = `g-${chosenString.stringNumber}`;
        } else {
          const locked =
            preset.strings.find((s) => s.stringNumber === selectedStringRef.current) ??
            preset.strings[0];
          targetMidi = locked.midi;
          targetHz = midiToFrequency(locked.midi, cfg.referenceHz);
          const resolved = resolveGuitarStringFrequency(
            reading.frequency,
            targetHz,
            locked.stringNumber >= 4
          );
          effectiveHz = resolved.effectiveHz;
          rawCents = resolved.cents;
          viaHarmonic = resolved.viaHarmonic;
          stringNumber = locked.stringNumber;
          targetKey = `g-${locked.stringNumber}`;
        }
      } else {
        if (cfg.autoDetect) {
          const match = findClosestPianoKey(
            reading.frequency,
            cfg.referenceHz,
            cfg.pianoTemperament
          );
          targetMidi = match.midi;
          targetHz = match.targetHz;
          rawCents = match.cents;
          stretchCents = match.stretchCents;
          targetKey = `p-${match.midi}`;
        } else {
          const lockedMidi = selectedPianoMidiRef.current;
          const target = getPianoTargetFrequency(
            lockedMidi,
            cfg.referenceHz,
            cfg.pianoTemperament
          );
          targetMidi = lockedMidi;
          targetHz = target.frequency;
          rawCents = getCentsBetweenFrequencies(reading.frequency, targetHz);
          stretchCents = target.stretchCents;
          targetKey = `p-${lockedMidi}`;
        }
      }

      // Reset smoothing immediately on note switch so needle snaps crisply to new pitch
      const resetSmooth =
        targetKey !== lastTargetKeyRef.current ||
        now - lastReadingAtRef.current > 450 ||
        smoothCentsRef.current === null ||
        Math.abs(rawCents - smoothCentsRef.current) > 45;

      const alpha = resetSmooth ? 1 : 0.24;
      const smoothedCents = resetSmooth
        ? rawCents
        : smoothCentsRef.current! * (1 - alpha) + rawCents * alpha;
      const smoothedFreq = resetSmooth
        ? effectiveHz
        : smoothFreqRef.current! * (1 - alpha) + effectiveHz * alpha;

      smoothCentsRef.current = smoothedCents;
      smoothFreqRef.current = smoothedFreq;
      lastTargetKeyRef.current = targetKey;
      lastReadingAtRef.current = now;

      if (resetSmooth) {
        historyRef.current = [smoothedCents];
        inTuneSinceRef.current = null;
      } else {
        historyRef.current = [...historyRef.current.slice(-(HISTORY_LEN - 1)), smoothedCents];
      }

      // Track steady in-tune hold (visual checkmark only — no beep/chime!)
      const isInTuneNow = Math.abs(smoothedCents) <= cfg.toleranceCents;
      let progress = 0;
      if (isInTuneNow) {
        if (inTuneSinceRef.current === null) {
          inTuneSinceRef.current = now;
        }
        progress = Math.min(1, (now - inTuneSinceRef.current) / IN_TUNE_HOLD_MS);
        if (progress >= 1) {
          if (curMode === 'guitar' && stringNumber) {
            const curTuned = tunedStringsRef.current;
            const nextTuned = curTuned.includes(stringNumber)
              ? curTuned
              : [...curTuned, stringNumber];
            if (nextTuned !== curTuned) {
              tunedStringsRef.current = nextTuned;
              setTunedStrings(nextTuned);
            }
            // In guided 6 -> 1 sweep, automatically advance to the next untuned string (no beep!)
            if (
              guidedSweepRef.current &&
              now - lastSweepAdvanceAtRef.current > 900
            ) {
              const order: Array<1 | 2 | 3 | 4 | 5 | 6> = [6, 5, 4, 3, 2, 1];
              const nextTarget = order.find((n) => !nextTuned.includes(n));
              if (nextTarget) {
                lastSweepAdvanceAtRef.current = now;
                selectedStringRef.current = nextTarget;
                setSelectedStringNum(nextTarget);
                inTuneSinceRef.current = null;
                smoothCentsRef.current = null;
                smoothFreqRef.current = null;
                historyRef.current = [];
              } else {
                setGuidedSweep(false);
              }
            }
          } else if (curMode === 'piano') {
            setTunedPianoMidis((prev) =>
              prev.includes(targetMidi) ? prev : [...prev, targetMidi]
            );
          }
        }
      } else {
        inTuneSinceRef.current = null;
        progress = 0;
      }

      // Throttle React updates to ~22fps for crisp needle motion without main-thread churn
      if (resetSmooth || now - lastUiPushRef.current > 42) {
        lastUiPushRef.current = now;
        setLiveReading({
          midi: targetMidi,
          label: formatMidiLabelWithFlatHint(targetMidi),
          measuredHz: smoothedFreq,
          targetHz,
          cents: smoothedCents,
          clarity: reading.clarity,
          stretchCents,
          viaHarmonic,
          stringNumber,
          timestamp: now,
        });
        if (curMode === 'guitar' && stringNumber) {
          setStringReadings((prev) => ({
            ...prev,
            [stringNumber!]: {
              measuredHz: smoothedFreq,
              cents: smoothedCents,
              clarity: reading.clarity,
              viaHarmonic,
              timestamp: now,
              inTune: isInTuneNow,
            },
          }));
        }
        setCentsHistory(historyRef.current);
        setHoldProgress(progress);

        if (cfg.autoDetect && !guidedSweepRef.current) {
          if (curMode === 'guitar' && stringNumber) {
            setSelectedStringNum(stringNumber);
          } else if (curMode === 'piano') {
            setSelectedPianoMidi(targetMidi);
          }
        }
      }
    };

    onRegisterMicHandler(handlePitch);
    return () => {
      onRegisterMicHandler(null);
    };
  }, [onRegisterMicHandler]);

  // Gently clear stale live reading after silence
  useEffect(() => {
    if (!micActive) {
      setLiveReading(null);
      setHoldProgress(0);
      return;
    }
    const id = window.setInterval(() => {
      if (lastReadingAtRef.current > 0 && performance.now() - lastReadingAtRef.current > STALE_PITCH_MS) {
        setLiveReading(null);
        setHoldProgress(0);
        inTuneSinceRef.current = null;
      }
    }, 220);
    return () => window.clearInterval(id);
  }, [micActive]);

  const handlePlayGuitarString = useCallback(
    (stringNumber: 1 | 2 | 3 | 4 | 5 | 6) => {
      setSelectedStringNum(stringNumber);
      const s =
        activePreset.strings.find((st) => st.stringNumber === stringNumber) ??
        activePreset.strings[0];
      guitarSynth.playMidi(s.midi, 2.2, 0.3, config.referenceHz);
    },
    [activePreset, config.referenceHz]
  );

  const handleDetectGuitarString = useCallback(
    async (stringNumber: 1 | 2 | 3 | 4 | 5 | 6) => {
      setGuidedSweep(false);
      guidedSweepRef.current = false;
      setSelectedStringNum(stringNumber);
      selectedStringRef.current = stringNumber;
      setConfig((c) => (c.autoDetect ? { ...c, autoDetect: false } : c));
      smoothCentsRef.current = null;
      smoothFreqRef.current = null;
      inTuneSinceRef.current = null;
      historyRef.current = [];
      setHoldProgress(0);
      if (!micActive) {
        await onStartMic();
      }
    },
    [micActive, onStartMic]
  );

  const handleToggleGuidedSweep = useCallback(async () => {
    if (guidedSweepRef.current) {
      setGuidedSweep(false);
      guidedSweepRef.current = false;
      return;
    }
    const order: Array<1 | 2 | 3 | 4 | 5 | 6> = [6, 5, 4, 3, 2, 1];
    const firstUntuned = order.find((n) => !tunedStringsRef.current.includes(n)) ?? 6;
    if (!order.some((n) => !tunedStringsRef.current.includes(n))) {
      setTunedStrings([]);
      tunedStringsRef.current = [];
      setStringReadings({});
    }
    setSelectedStringNum(firstUntuned);
    selectedStringRef.current = firstUntuned;
    setGuidedSweep(true);
    guidedSweepRef.current = true;
    smoothCentsRef.current = null;
    smoothFreqRef.current = null;
    inTuneSinceRef.current = null;
    historyRef.current = [];
    setHoldProgress(0);
    if (!micActive) {
      const ok = await onStartMic();
      if (!ok) {
        setGuidedSweep(false);
        guidedSweepRef.current = false;
      }
    }
  }, [micActive, onStartMic]);

  const handlePlayPianoKey = useCallback(
    (midi: number) => {
      const clamped = Math.max(PIANO_MIN_MIDI, Math.min(PIANO_MAX_MIDI, midi));
      setSelectedPianoMidi(clamped);
      const target = getPianoTargetFrequency(clamped, config.referenceHz, config.pianoTemperament);
      pianoSynth.playMidi(clamped, 2.4, 0.28, 0, target.frequency);
    },
    [config.referenceHz, config.pianoTemperament]
  );

  const handleJumpOctaveRange = (rangeId: string) => {
    setPianoOctaveRangeId(rangeId);
    const range = PIANO_OCTAVE_RANGES.find((r) => r.id === rangeId);
    if (!range) return;
    const midKey = Math.round((range.startMidi + range.endMidi) / 2);
    if (pianoScrollRef.current) {
      const keyEl = pianoScrollRef.current.querySelector<HTMLElement>(
        `[data-tuner-midi="${range.startMidi}"]`
      );
      if (keyEl) {
        pianoScrollRef.current.scrollTo({
          left: Math.max(0, keyEl.offsetLeft - 16),
          behavior: 'smooth',
        });
      }
    }
    if (selectedPianoMidi < range.startMidi || selectedPianoMidi > range.endMidi) {
      setSelectedPianoMidi(midKey);
    }
  };

  // Compute current display target even when idle
  const activeGuitarString =
    activePreset.strings.find((s) => s.stringNumber === selectedStringNum) ??
    activePreset.strings[0];
  const activePianoTarget = getPianoTargetFrequency(
    selectedPianoMidi,
    config.referenceHz,
    config.pianoTemperament
  );

  const displayTargetLabel =
    mode === 'guitar'
      ? activeGuitarString.label
      : formatMidiLabelWithFlatHint(selectedPianoMidi);
  const displayTargetHz =
    mode === 'guitar'
      ? midiToFrequency(activeGuitarString.midi, config.referenceHz)
      : activePianoTarget.frequency;

  const isReadingFresh =
    micActive &&
    liveReading !== null &&
    performance.now() - liveReading.timestamp <= STALE_PITCH_MS + 100;

  const activeCents = isReadingFresh ? liveReading!.cents : null;
  const status: 'idle' | 'flat' | 'in-tune' | 'sharp' =
    activeCents === null
      ? 'idle'
      : Math.abs(activeCents) <= config.toleranceCents
      ? 'in-tune'
      : activeCents < 0
      ? 'flat'
      : 'sharp';

  const directionHint =
    !micActive
      ? 'Click Start Mic to tune live, or tap any string/key below for a reference tone'
      : status === 'idle'
      ? mode === 'guitar'
        ? config.autoDetect
          ? 'Pluck one guitar string cleanly…'
          : `Pluck string ${activeGuitarString.stringNumber} (${activeGuitarString.label})…`
        : config.autoDetect
        ? 'Play a single piano key cleanly…'
        : `Play ${displayTargetLabel} on your piano…`
      : status === 'in-tune'
      ? mode === 'guitar'
        ? `In tune! String ${activeGuitarString.stringNumber} looks spot on`
        : `In tune! ${displayTargetLabel} matches ${formatHz(displayTargetHz)} Hz`
      : status === 'flat'
      ? mode === 'guitar'
        ? 'Tune UP ↑ — gently tighten the peg'
        : 'Flat (too low) ↑ — raise pitch slightly'
      : mode === 'guitar'
      ? 'Tune DOWN ↓ — gently loosen the peg'
      : 'Sharp (too high) ↓ — lower pitch slightly';

  // Generate 88 piano keys (MIDI 21..108)
  const pianoKeys = useMemo(() => {
    const out: number[] = [];
    for (let m = PIANO_MIN_MIDI; m <= PIANO_MAX_MIDI; m++) out.push(m);
    return out;
  }, []);

  const whiteKeys = useMemo(() => pianoKeys.filter((m) => !isBlackPianoKey(m)), [pianoKeys]);
  const whiteKeyIndexMap = useMemo(() => {
    const map = new Map<number, number>();
    whiteKeys.forEach((m, i) => map.set(m, i));
    return map;
  }, [whiteKeys]);

  const rmsBarPct = Math.min(100, Math.round((rmsLevel / Math.max(0.05, effectiveRmsThreshold * 5)) * 100));
  const gateMarkerPct = Math.min(
    90,
    Math.round((effectiveRmsThreshold / Math.max(0.05, effectiveRmsThreshold * 5)) * 100)
  );

  return (
    <section id="instrument-tuner" className="space-y-5">
      {/* Header & mode switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--cn-ink)]">
            {mode === 'guitar' ? 'Guitar Tuner' : 'Piano Tuner'}
          </h1>
          <p className="text-sm text-[var(--cn-ink-muted)]">
            {mode === 'guitar'
              ? `${activePreset.name} (${activePreset.shortLabel}) · A4 = ${config.referenceHz} Hz`
              : `Full 88-key chromatic tuning (A0–C8) · ${
                  config.pianoTemperament === 'stretch' ? 'Gentle stretch curve' : 'Equal 12-TET'
                } · A4 = ${config.referenceHz} Hz`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            className="inline-flex items-center p-0.5 bg-[var(--cn-surface-well)] rounded-lg border border-[var(--cn-border)]"
            role="group"
            aria-label="Choose tuner instrument"
          >
            {(
              [
                ['guitar', 'Guitar'],
                ['piano', 'Piano'],
              ] as const
            ).map(([m, label]) => (
              <button
                key={m}
                type="button"
                onClick={() => onModeChange(m)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  mode === m
                    ? 'bg-[var(--cn-surface)] text-[var(--cn-ink)] shadow-sm'
                    : 'text-[var(--cn-ink-muted)] hover:text-[var(--cn-ink)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => (micActive ? onStopMic() : onStartMic())}
            disabled={micPermission === 'unsupported' || (!micActive && micPermission === 'denied')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
              micActive
                ? 'bg-[var(--cn-danger-soft)] text-[var(--cn-danger)] border border-[var(--cn-danger)]/40 hover:opacity-90'
                : 'bg-[var(--cn-accent)] text-white hover:opacity-95 shadow-sm'
            }`}
          >
            {micActive ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            {micActive ? 'Stop Mic' : 'Start Mic'}
          </button>
        </div>
      </div>

      <MicPermissionBanner
        micError={micError}
        micPermission={micPermission}
        onRetryMic={() => {
          void onStartMic();
        }}
      />

      {/* Main Tuner Stage: GuitarTuna headstock for Guitar, Arc Gauge for Piano */}
      {mode === 'guitar' ? (
        <>
          <GuitarTunaStage
            preset={activePreset}
            tuningId={config.tuningId}
            onTuningIdChange={(id) => setConfig((c) => ({ ...c, tuningId: id }))}
            referenceHz={config.referenceHz}
            toleranceCents={config.toleranceCents}
            autoDetect={config.autoDetect}
            onToggleAutoDetect={() => {
              setGuidedSweep(false);
              guidedSweepRef.current = false;
              setConfig((c) => ({ ...c, autoDetect: !c.autoDetect }));
            }}
            guidedSweep={guidedSweep}
            onToggleGuidedSweep={() => {
              void handleToggleGuidedSweep();
            }}
            selectedStringNum={selectedStringNum}
            tunedStrings={tunedStrings}
            stringReadings={stringReadings}
            liveReading={liveReading}
            isReadingFresh={isReadingFresh}
            holdProgress={holdProgress}
            micActive={micActive}
            micDisabled={micPermission === 'unsupported' || (!micActive && micPermission === 'denied')}
            rmsBarPct={rmsBarPct}
            gateMarkerPct={gateMarkerPct}
            rmsLevel={rmsLevel}
            effectiveRmsThreshold={effectiveRmsThreshold}
            onStartMic={onStartMic}
            onTapPeg={(sNum) => {
              void handleDetectGuitarString(sNum);
            }}
            onPlayRef={handlePlayGuitarString}
            onReset={() => {
              setTunedStrings([]);
              tunedStringsRef.current = [];
              setStringReadings({});
              setGuidedSweep(false);
              guidedSweepRef.current = false;
            }}
          />

          {/* Collapsible Per-String Hz & Reference Table */}
          <div className="rounded-2xl border border-[var(--cn-border)] bg-[var(--cn-surface)] shadow-sm overflow-hidden">
            <button
              type="button"
              onClick={() => setShowStringDetails((v) => !v)}
              className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left hover:bg-[var(--cn-surface-soft)] transition-colors cursor-pointer"
              aria-expanded={showStringDetails}
            >
              <span className="text-xs font-semibold text-[var(--cn-ink-2)]">
                All 6 Strings · Detailed Hz, Cents &amp; Reference Tones ({tunedStrings.length}/6 tuned)
              </span>
              {showStringDetails ? (
                <ChevronUp className="w-4 h-4 text-[var(--cn-ink-subtle)]" />
              ) : (
                <ChevronDown className="w-4 h-4 text-[var(--cn-ink-subtle)]" />
              )}
            </button>

            {showStringDetails && (
              <div className="p-4 pt-1 border-t border-[var(--cn-border)] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {activePreset.strings.map((s) => {
                  const targetHz = midiToFrequency(s.midi, config.referenceHz);
                  const isSelected = selectedStringNum === s.stringNumber;
                  const isLockedHere = isSelected && (!config.autoDetect || guidedSweep);
                  const isChecked = tunedStrings.includes(s.stringNumber);
                  const snap = stringReadings[s.stringNumber];
                  const isRingingNow =
                    micActive &&
                    snap !== undefined &&
                    performance.now() - snap.timestamp <= STRING_RINGING_MS;
                  const isLiveHere = isReadingFresh && liveReading?.stringNumber === s.stringNumber;
                  const isInTuneHere = isLiveHere && status === 'in-tune';
                  const displayCents = snap ? snap.cents : null;
                  const dotPct =
                    displayCents === null
                      ? 50
                      : 50 + (Math.max(-50, Math.min(50, displayCents)) / 50) * 46;
                  const tolHalfPct = Math.max(4, (config.toleranceCents / 50) * 46);

                  const cardStateColor = getGuitarTunaPitchColor(
                    displayCents,
                    config.toleranceCents
                  );

                  const statusText = isRingingNow
                    ? snap.inTune
                      ? 'In tune ✓'
                      : snap.cents < 0
                      ? 'Tune UP ↑'
                      : 'Tune DOWN ↓'
                    : snap
                    ? snap.inTune
                      ? 'Last: In tune'
                      : snap.cents < 0
                      ? 'Last: Low ↑'
                      : 'Last: High ↓'
                    : isLockedHere && micActive
                    ? 'Listening…'
                    : 'Not detected yet';

                  return (
                    <div
                      key={s.stringNumber}
                      className={`relative flex flex-col gap-2.5 rounded-xl border p-3.5 transition-all ${
                        isInTuneHere
                          ? 'border-[var(--cn-accent)] bg-[var(--cn-accent-soft)] shadow-sm'
                          : isRingingNow
                          ? 'border-[var(--cn-accent-2)] bg-[var(--cn-accent-2-soft)]/70 shadow-sm'
                          : isLockedHere
                          ? 'border-[var(--cn-accent-2)]/70 bg-[var(--cn-accent-2-soft)]/40'
                          : isChecked
                          ? 'border-[var(--cn-accent)]/45 bg-[var(--cn-surface)]'
                          : 'border-[var(--cn-border)] bg-[var(--cn-surface)]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-baseline gap-2.5">
                          <span
                            className={`font-serif text-3xl font-semibold leading-none ${
                              isInTuneHere || isChecked
                                ? 'text-[var(--cn-accent)]'
                                : isSelected
                                ? 'text-[var(--cn-accent-2)]'
                                : 'text-[var(--cn-ink)]'
                            }`}
                          >
                            {s.label}
                          </span>
                          <div className="flex flex-col">
                            <span className="text-[11px] font-semibold text-[var(--cn-ink-2)]">
                              String {s.stringNumber}
                            </span>
                            <span className="font-mono text-[10px] text-[var(--cn-ink-subtle)]">
                              Target {formatHz(targetHz)} Hz
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-col items-end gap-1">
                          <span
                            className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-semibold border"
                            style={{
                              color:
                                isChecked && !isRingingNow
                                  ? 'var(--cn-accent)'
                                  : cardStateColor,
                              borderColor:
                                isChecked && !isRingingNow
                                  ? 'var(--cn-accent)'
                                  : snap || isRingingNow
                                  ? cardStateColor
                                  : 'var(--cn-border)',
                              backgroundColor: 'var(--cn-surface)',
                            }}
                          >
                            {isRingingNow && (
                              <span
                                className="w-1.5 h-1.5 rounded-full animate-pulse"
                                style={{ backgroundColor: cardStateColor }}
                              />
                            )}
                            {isChecked && !isRingingNow && (
                              <Check className="w-2.5 h-2.5 stroke-[3]" />
                            )}
                            {statusText}
                          </span>
                          {snap?.viaHarmonic && (
                            <span className="text-[9px] font-mono text-[var(--cn-ink-subtle)]">
                              via harmonic
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="space-y-1">
                        <div className="relative h-2.5 w-full rounded-full bg-[var(--cn-surface-well)] border border-[var(--cn-border)] overflow-hidden">
                          <div
                            className="absolute top-0 bottom-0"
                            style={{
                              left: `${50 - tolHalfPct}%`,
                              width: `${tolHalfPct * 2}%`,
                              backgroundColor: 'var(--cn-accent)',
                              opacity: 0.25,
                            }}
                          />
                          <div
                            className="absolute top-0 bottom-0 w-px"
                            style={{
                              left: '50%',
                              backgroundColor: 'var(--cn-accent)',
                              opacity: 0.85,
                            }}
                          />
                          {displayCents !== null && (
                            <div
                              className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full border border-[var(--cn-surface)] shadow-sm transition-[left] duration-75"
                              style={{
                                left: `${dotPct}%`,
                                backgroundColor: cardStateColor,
                              }}
                            />
                          )}
                        </div>
                        <div className="flex items-center justify-between text-[10px] font-mono text-[var(--cn-ink-muted)]">
                          <span>
                            Heard:{' '}
                            <strong className="text-[var(--cn-ink)]">
                              {snap ? `${formatHz(snap.measuredHz)} Hz` : '—'}
                            </strong>
                          </span>
                          <span
                            className="font-semibold"
                            style={{
                              color:
                                displayCents !== null
                                  ? cardStateColor
                                  : 'var(--cn-ink-subtle)',
                            }}
                          >
                            {displayCents !== null
                              ? displayCents > 0
                                ? `+${Math.round(displayCents)}¢`
                                : `${Math.round(displayCents)}¢`
                              : '—'}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 pt-0.5">
                        <button
                          type="button"
                          onClick={() => {
                            void handleDetectGuitarString(s.stringNumber);
                          }}
                          disabled={
                            micPermission === 'unsupported' ||
                            (!micActive && micPermission === 'denied')
                          }
                          className={`flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                            isLockedHere && micActive
                              ? 'border-[var(--cn-accent-2)] bg-[var(--cn-accent-2)] text-white'
                              : 'border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink)] hover:bg-[var(--cn-surface-muted)]'
                          }`}
                        >
                          <Mic className="w-3 h-3" />
                          {isLockedHere && micActive ? 'Detecting…' : 'Detect sound'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handlePlayGuitarString(s.stringNumber)}
                          title={`Play ${s.label} reference tone (${formatHz(targetHz)} Hz)`}
                          className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink-2)] hover:bg-[var(--cn-surface-muted)] transition-colors cursor-pointer"
                        >
                          <Volume2 className="w-3 h-3 text-[var(--cn-accent)]" />
                          Ref
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      ) : (
        <>
          {/* Piano Gauge Card */}
          <div className="rounded-2xl border border-[var(--cn-border)] bg-[var(--cn-surface)] shadow-sm p-4 sm:p-6 space-y-5">
            <TunerGaugeArc
          cents={activeCents}
          toleranceCents={config.toleranceCents}
          status={status}
          activeLabel={isReadingFresh ? liveReading!.label : displayTargetLabel}
          targetLabel={displayTargetLabel}
          measuredHz={isReadingFresh ? liveReading!.measuredHz : null}
          targetHz={displayTargetHz}
          directionHint={directionHint}
          clarity={isReadingFresh ? liveReading!.clarity : 0}
          history={centsHistory}
        />

        {/* In-tune steady hold indicator */}
        {status === 'in-tune' && (
          <div className="max-w-[360px] mx-auto space-y-1">
            <div className="h-1.5 w-full rounded-full bg-[var(--cn-surface-well)] overflow-hidden">
              <div
                className="h-full rounded-full bg-[var(--cn-accent)] transition-[width] duration-75"
                style={{ width: `${Math.round(holdProgress * 100)}%` }}
              />
            </div>
            <p className="text-[11px] text-center font-medium text-[var(--cn-accent)]">
              {holdProgress >= 1 ? 'Checked in tune ✓' : 'Hold steady to confirm…'}
            </p>
          </div>
        )}

        {/* Live RMS bar & quick reference button */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--cn-border)]">
          <div className="flex items-center gap-2.5 flex-1 min-w-[200px] max-w-[340px]">
            <span className="text-[11px] font-medium text-[var(--cn-ink-subtle)] whitespace-nowrap">
              Input
            </span>
            <div className="relative h-2 flex-1 rounded-full bg-[var(--cn-surface-well)] overflow-hidden">
              <div
                className="h-full rounded-full transition-[width] duration-75"
                style={{
                  width: `${rmsBarPct}%`,
                  backgroundColor:
                    rmsLevel >= effectiveRmsThreshold
                      ? 'var(--cn-accent)'
                      : 'var(--cn-ink-subtle)',
                }}
              />
              <div
                className="absolute top-0 bottom-0 w-0.5 bg-[var(--cn-ink)]/50"
                style={{ left: `${gateMarkerPct}%` }}
                title="Noise gate threshold"
              />
            </div>
            <span className="text-[10px] font-mono text-[var(--cn-ink-subtle)] whitespace-nowrap">
              {micActive ? (rmsLevel >= effectiveRmsThreshold ? 'Hearing' : 'Quiet') : 'Mic off'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                setConfig((c) => ({ ...c, autoDetect: !c.autoDetect }))
              }
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                config.autoDetect
                  ? 'border-[var(--cn-accent)]/40 bg-[var(--cn-accent-soft)] text-[var(--cn-accent)]'
                  : 'border-[var(--cn-accent-2)]/40 bg-[var(--cn-accent-2-soft)] text-[var(--cn-accent-2)]'
              }`}
            >
              {config.autoDetect ? (
                <>
                  <Unlock className="w-3.5 h-3.5" />
                  Auto-detect
                </>
              ) : (
                <>
                  <Lock className="w-3.5 h-3.5" />
                  Locked: {displayTargetLabel}
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => handlePlayPianoKey(selectedPianoMidi)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-xs font-semibold text-[var(--cn-ink)] hover:bg-[var(--cn-surface-muted)] transition-colors cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5 text-[var(--cn-accent)]" />
              Play {displayTargetLabel} ({formatHz(displayTargetHz)} Hz)
            </button>
          </div>
        </div>
      </div>

      {/* Piano Keyboard Controls */}
      <div className="rounded-2xl border border-[var(--cn-border)] bg-[var(--cn-surface)] shadow-sm p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Temperament switcher */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-[var(--cn-ink-2)]">Temperament</span>
              <div className="inline-flex items-center p-0.5 bg-[var(--cn-surface-well)] rounded-lg border border-[var(--cn-border)]">
                {(
                  [
                    ['equal', 'Equal (12-TET)'],
                    ['stretch', 'Gentle Stretch'],
                  ] as const
                ).map(([tId, label]) => (
                  <button
                    key={tId}
                    type="button"
                    onClick={() => setConfig((c) => ({ ...c, pianoTemperament: tId }))}
                    className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors cursor-pointer ${
                      config.pianoTemperament === tId
                        ? 'bg-[var(--cn-surface)] text-[var(--cn-ink)] shadow-sm'
                        : 'text-[var(--cn-ink-muted)] hover:text-[var(--cn-ink)]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              {config.pianoTemperament === 'stretch' && (
                <span className="inline-flex items-center gap-1 text-[11px] font-mono text-[var(--cn-accent)]">
                  <Sparkles className="w-3 h-3" />
                  Offset at {displayTargetLabel}:{' '}
                  {activePianoTarget.stretchCents > 0
                    ? `+${activePianoTarget.stretchCents.toFixed(1)}¢`
                    : `${activePianoTarget.stretchCents.toFixed(1)}¢`}
                </span>
              )}
            </div>

            {/* Quick key jumps & steppers */}
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => handlePlayPianoKey(60)}
                className="px-2 py-1 rounded-md border border-[var(--cn-border-strong)] text-[11px] font-semibold text-[var(--cn-ink-2)] hover:bg-[var(--cn-surface-muted)] cursor-pointer"
              >
                C4
              </button>
              <button
                type="button"
                onClick={() => handlePlayPianoKey(69)}
                className="px-2 py-1 rounded-md border border-[var(--cn-border-strong)] text-[11px] font-semibold text-[var(--cn-ink-2)] hover:bg-[var(--cn-surface-muted)] cursor-pointer"
              >
                A4 ({config.referenceHz})
              </button>
              <button
                type="button"
                onClick={() => handlePlayPianoKey(selectedPianoMidi - 1)}
                disabled={selectedPianoMidi <= PIANO_MIN_MIDI}
                className="p-1.5 rounded-md border border-[var(--cn-border-strong)] text-[var(--cn-ink)] hover:bg-[var(--cn-surface-muted)] disabled:opacity-40 cursor-pointer"
                title="Previous semitone"
                aria-label="Previous semitone"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => handlePlayPianoKey(selectedPianoMidi + 1)}
                disabled={selectedPianoMidi >= PIANO_MAX_MIDI}
                className="p-1.5 rounded-md border border-[var(--cn-border-strong)] text-[var(--cn-ink)] hover:bg-[var(--cn-surface-muted)] disabled:opacity-40 cursor-pointer"
                title="Next semitone"
                aria-label="Next semitone"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
              {tunedPianoMidis.length > 0 && (
                <button
                  type="button"
                  onClick={() => setTunedPianoMidis([])}
                  className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-[var(--cn-ink-muted)] hover:text-[var(--cn-ink)] cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  Clear ({tunedPianoMidis.length})
                </button>
              )}
            </div>
          </div>

          {/* Octave range jump pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            {PIANO_OCTAVE_RANGES.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => handleJumpOctaveRange(r.id)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border transition-colors cursor-pointer ${
                  pianoOctaveRangeId === r.id
                    ? 'border-[var(--cn-accent)]/40 bg-[var(--cn-accent-soft)] text-[var(--cn-accent)]'
                    : 'border-[var(--cn-border)] bg-[var(--cn-surface-well)] text-[var(--cn-ink-muted)] hover:text-[var(--cn-ink)]'
                }`}
              >
                {r.label}
              </button>
            ))}
            <span className="text-[11px] text-[var(--cn-ink-subtle)] ml-1">
              Click any of the 88 keys to lock &amp; play its reference pitch
            </span>
          </div>

          {/* Scrollable 88-key Piano Tuner Keyboard */}
          <div
            ref={pianoScrollRef}
            className="overflow-x-auto pb-2 rounded-xl border border-[var(--cn-border)] bg-[var(--cn-surface-well)] p-2"
          >
            <div
              className="relative select-none"
              style={{ width: `${whiteKeys.length * 28}px`, height: '108px' }}
            >
              {/* White keys */}
              {whiteKeys.map((midi, idx) => {
                const isSelected = selectedPianoMidi === midi;
                const isChecked = tunedPianoMidis.includes(midi);
                const isLiveHere = isReadingFresh && liveReading?.midi === midi;
                const isInTuneHere = isLiveHere && status === 'in-tune';
                const isC = midi % 12 === 0;
                const label = formatMidiLabelWithFlatHint(midi);

                return (
                  <button
                    key={midi}
                    type="button"
                    data-tuner-midi={midi}
                    onClick={() => handlePlayPianoKey(midi)}
                    title={`${label} · ${formatHz(
                      getPianoTargetFrequency(midi, config.referenceHz, config.pianoTemperament)
                        .frequency
                    )} Hz`}
                    className={`absolute top-0 bottom-0 rounded-b-md border border-[#94A3B8]/60 flex flex-col items-center justify-end pb-1.5 transition-colors cursor-pointer ${
                      isInTuneHere
                        ? 'bg-[#10B981]/30 border-[#059669]'
                        : isSelected
                        ? 'bg-[#2563EB]/25 border-[#1D4ED8]'
                        : 'bg-white hover:bg-[#F1F5F9]'
                    }`}
                    style={{ left: `${idx * 28}px`, width: '27px' }}
                  >
                    {isChecked && (
                      <span
                        className="w-2 h-2 rounded-full bg-[#10B981] mb-1"
                        aria-hidden="true"
                      />
                    )}
                    <span
                      className={`text-[9px] font-mono leading-none ${
                        isC || midi === 69
                          ? 'font-bold text-[#0F172A]'
                          : 'text-[#64748B]'
                      }`}
                    >
                      {isC || midi === 69 || isSelected ? label : ''}
                    </span>
                  </button>
                );
              })}

              {/* Black keys */}
              {pianoKeys
                .filter((m) => isBlackPianoKey(m))
                .map((midi) => {
                  const prevWhiteIdx = whiteKeyIndexMap.get(midi - 1);
                  if (prevWhiteIdx === undefined) return null;
                  const isSelected = selectedPianoMidi === midi;
                  const isChecked = tunedPianoMidis.includes(midi);
                  const isLiveHere = isReadingFresh && liveReading?.midi === midi;
                  const isInTuneHere = isLiveHere && status === 'in-tune';
                  const label = formatMidiLabelWithFlatHint(midi);

                  return (
                    <button
                      key={midi}
                      type="button"
                      data-tuner-midi={midi}
                      onClick={() => handlePlayPianoKey(midi)}
                      title={`${label} · ${formatHz(
                        getPianoTargetFrequency(midi, config.referenceHz, config.pianoTemperament)
                          .frequency
                      )} Hz`}
                      className={`absolute top-0 rounded-b-md border border-[#0F172A] z-10 flex flex-col items-center justify-end pb-1 transition-colors cursor-pointer ${
                        isInTuneHere
                          ? 'bg-[#059669]'
                          : isSelected
                          ? 'bg-[#1D4ED8]'
                          : 'bg-[#1E293B] hover:bg-[#334155]'
                      }`}
                      style={{
                        left: `${prevWhiteIdx * 28 + 19}px`,
                        width: '17px',
                        height: '64px',
                      }}
                    >
                      {isChecked && (
                        <span
                          className="w-1.5 h-1.5 rounded-full bg-[#34D399]"
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  );
                })}
            </div>
          </div>

          <p className="text-xs text-[var(--cn-ink-subtle)] leading-relaxed">
            Note: Most acoustic piano keys strike 2 or 3 unison strings together and naturally exhibit slight overtone stretch. Use <strong>Equal (12-TET)</strong> for digital pianos/pitch checks, or <strong>Gentle Stretch</strong> as a soft guide across extreme bass and treble octaves. Lowest bass fundamentals (A0–E1) may read stronger via their overtones on small device microphones.
          </p>
        </div>
        </>
      )}

      {/* Calibration & Sensitivity Bar */}
      <div className="rounded-2xl border border-[var(--cn-border)] bg-[var(--cn-surface)] shadow-sm p-4 grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* A4 Reference */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--cn-ink-2)]">A4 Calibration</span>
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() =>
                  setConfig((c) => ({ ...c, referenceHz: Math.max(415, c.referenceHz - 1) }))
                }
                className="w-6 h-6 rounded border border-[var(--cn-border-strong)] text-xs font-bold text-[var(--cn-ink)] hover:bg-[var(--cn-surface-muted)] cursor-pointer"
                aria-label="Lower A4 frequency"
              >
                −
              </button>
              <span className="font-mono text-xs font-semibold text-[var(--cn-ink)] w-14 text-center">
                {config.referenceHz} Hz
              </span>
              <button
                type="button"
                onClick={() =>
                  setConfig((c) => ({ ...c, referenceHz: Math.min(466, c.referenceHz + 1) }))
                }
                className="w-6 h-6 rounded border border-[var(--cn-border-strong)] text-xs font-bold text-[var(--cn-ink)] hover:bg-[var(--cn-surface-muted)] cursor-pointer"
                aria-label="Raise A4 frequency"
              >
                +
              </button>
            </div>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {A4_REFERENCE_PRESETS.map((p) => (
              <button
                key={p.hz}
                type="button"
                onClick={() => setConfig((c) => ({ ...c, referenceHz: p.hz }))}
                className={`px-2 py-1 rounded-md text-[11px] font-mono font-semibold border transition-colors cursor-pointer ${
                  config.referenceHz === p.hz
                    ? 'border-[var(--cn-accent)]/40 bg-[var(--cn-accent-soft)] text-[var(--cn-accent)]'
                    : 'border-[var(--cn-border)] bg-[var(--cn-surface-well)] text-[var(--cn-ink-muted)] hover:text-[var(--cn-ink)]'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* Tolerance */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--cn-ink-2)]">In-Tune Window</span>
            <span className="font-mono text-xs text-[var(--cn-ink-subtle)]">
              ±{config.toleranceCents}¢
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {TOLERANCE_PRESETS.map((t) => (
              <button
                key={t.cents}
                type="button"
                onClick={() => setConfig((c) => ({ ...c, toleranceCents: t.cents }))}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border transition-colors cursor-pointer ${
                  config.toleranceCents === t.cents
                    ? 'border-[var(--cn-accent)]/40 bg-[var(--cn-accent-soft)] text-[var(--cn-accent)]'
                    : 'border-[var(--cn-border)] bg-[var(--cn-surface-well)] text-[var(--cn-ink-muted)] hover:text-[var(--cn-ink)]'
                }`}
              >
                {t.label} <span className="opacity-75">{t.desc}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Mic Sensitivity */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--cn-ink-2)]">Mic Sensitivity</span>
            <span className="font-mono text-xs text-[var(--cn-ink-subtle)]">
              {sensitivityScale.toFixed(1)}×
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {SENSITIVITY_PRESETS.map((sp) => {
              const active = Math.abs(sensitivityScale - sp.scale) < 0.16;
              return (
                <button
                  key={sp.label}
                  type="button"
                  onClick={() => onSensitivityScaleChange(sp.scale)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border transition-colors cursor-pointer ${
                    active
                      ? 'border-[var(--cn-accent)]/40 bg-[var(--cn-accent-soft)] text-[var(--cn-accent)]'
                      : 'border-[var(--cn-border)] bg-[var(--cn-surface-well)] text-[var(--cn-ink-muted)] hover:text-[var(--cn-ink)]'
                  }`}
                >
                  {sp.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
