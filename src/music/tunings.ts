import { NOTE_NAMES } from '../types/music';

export type TunerMode = 'guitar' | 'piano';
export type PianoTemperament = 'equal' | 'stretch';

export interface GuitarTuningString {
  /** 6 = lowest thick string, 1 = highest thin string */
  stringNumber: 1 | 2 | 3 | 4 | 5 | 6;
  label: string;
  noteName: string;
  octave: number;
  midi: number;
}

export interface GuitarTuningPreset {
  id: string;
  name: string;
  shortLabel: string;
  description: string;
  /** Ordered from string 6 (lowest) to string 1 (highest) */
  strings: GuitarTuningString[];
}

function makeString(stringNumber: 1 | 2 | 3 | 4 | 5 | 6, midi: number): GuitarTuningString {
  const noteName = NOTE_NAMES[((midi % 12) + 12) % 12];
  const octave = Math.floor(midi / 12) - 1;
  return {
    stringNumber,
    label: `${noteName}${octave}`,
    noteName,
    octave,
    midi,
  };
}

export const GUITAR_TUNING_PRESETS: GuitarTuningPreset[] = [
  {
    id: 'standard',
    name: 'Standard',
    shortLabel: 'E A D G B e',
    description: 'Classic E2–A2–D3–G3–B3–E4 tuning for classical & acoustic guitar',
    strings: [
      makeString(6, 40), // E2
      makeString(5, 45), // A2
      makeString(4, 50), // D3
      makeString(3, 55), // G3
      makeString(2, 59), // B3
      makeString(1, 64), // E4
    ],
  },
  {
    id: 'drop-d',
    name: 'Drop D',
    shortLabel: 'D A D G B e',
    description: 'Low 6th string dropped a whole step to D2 for rich resonance',
    strings: [
      makeString(6, 38), // D2
      makeString(5, 45), // A2
      makeString(4, 50), // D3
      makeString(3, 55), // G3
      makeString(2, 59), // B3
      makeString(1, 64), // E4
    ],
  },
  {
    id: 'half-step-down',
    name: 'Half-Step Down (E♭)',
    shortLabel: 'E♭ A♭ D♭ G♭ B♭ E♭',
    description: 'Every string lowered one semitone for softer tension & vocals',
    strings: [
      makeString(6, 39), // D#2 / Eb2
      makeString(5, 44), // G#2 / Ab2
      makeString(4, 49), // C#3 / Db3
      makeString(3, 54), // F#3 / Gb3
      makeString(2, 58), // A#3 / Bb3
      makeString(1, 63), // D#4 / Eb4
    ],
  },
  {
    id: 'open-g',
    name: 'Open G',
    shortLabel: 'D G D G B D',
    description: 'Strums an open G major chord with no fretting fingers',
    strings: [
      makeString(6, 38), // D2
      makeString(5, 43), // G2
      makeString(4, 50), // D3
      makeString(3, 55), // G3
      makeString(2, 59), // B3
      makeString(1, 62), // D4
    ],
  },
  {
    id: 'open-d',
    name: 'Open D',
    shortLabel: 'D A D F♯ A D',
    description: 'Strums an open D major chord—popular for folk & slide',
    strings: [
      makeString(6, 38), // D2
      makeString(5, 45), // A2
      makeString(4, 50), // D3
      makeString(3, 54), // F#3
      makeString(2, 57), // A3
      makeString(1, 62), // D4
    ],
  },
  {
    id: 'dadgad',
    name: 'DADGAD',
    shortLabel: 'D A D G A D',
    description: 'Suspended modal tuning ideal for Celtic & fingerstyle arrangements',
    strings: [
      makeString(6, 38), // D2
      makeString(5, 45), // A2
      makeString(4, 50), // D3
      makeString(3, 55), // G3
      makeString(2, 57), // A3
      makeString(1, 62), // D4
    ],
  },
];

export const PIANO_MIN_MIDI = 21; // A0 (27.5 Hz)
export const PIANO_MAX_MIDI = 108; // C8 (4186 Hz)

export const A4_REFERENCE_PRESETS: Array<{ hz: number; label: string }> = [
  { hz: 432, label: '432 Hz' },
  { hz: 440, label: '440 Hz' },
  { hz: 442, label: '442 Hz' },
  { hz: 444, label: '444 Hz' },
];

export const TOLERANCE_PRESETS: Array<{ cents: number; label: string; desc: string }> = [
  { cents: 2, label: '±2¢', desc: 'Concert' },
  { cents: 5, label: '±5¢', desc: 'Standard' },
  { cents: 10, label: '±10¢', desc: 'Relaxed' },
];

/**
 * Gentle illustrative Railsback-style stretch curve (cents relative to 12-TET).
 * Zero at A4 (MIDI 69). Acoustic pianos vary widely by string length & scale design,
 * so this is offered strictly as an optional guide alongside pure Equal Temperament.
 */
export function getPianoStretchOffsetCents(midi: number): number {
  const diff = midi - 69;
  if (diff === 0) return 0;
  // Mild cubic-like curve: ~-12¢ at A0, 0¢ around A4, ~+16¢ at C8
  if (diff < 0) {
    const t = Math.min(1, Math.abs(diff) / 48); // A0 is 48 semitones below A4
    return -Math.round(Math.pow(t, 2.2) * 120) / 10;
  }
  const t = Math.min(1, diff / 39); // C8 is 39 semitones above A4
  return Math.round(Math.pow(t, 2.1) * 160) / 10;
}

export function getPianoTargetFrequency(
  midi: number,
  referenceHz: number,
  temperament: PianoTemperament
): { frequency: number; stretchCents: number } {
  const stretchCents = temperament === 'stretch' ? getPianoStretchOffsetCents(midi) : 0;
  const freq = referenceHz * Math.pow(2, (midi - 69 + stretchCents / 100) / 12);
  return { frequency: freq, stretchCents };
}

export function getCentsBetweenFrequencies(measuredHz: number, targetHz: number): number {
  if (!Number.isFinite(measuredHz) || !Number.isFinite(targetHz) || measuredHz <= 0 || targetHz <= 0) {
    return 0;
  }
  return 1200 * Math.log2(measuredHz / targetHz);
}

export function isBlackPianoKey(midi: number): boolean {
  const pc = ((midi % 12) + 12) % 12;
  return pc === 1 || pc === 3 || pc === 6 || pc === 8 || pc === 10;
}

export function formatMidiLabelWithFlatHint(midi: number): string {
  const pc = ((midi % 12) + 12) % 12;
  const octave = Math.floor(midi / 12) - 1;
  const name = NOTE_NAMES[pc];
  return `${name}${octave}`;
}

export function findClosestGuitarString(
  measuredHz: number,
  preset: GuitarTuningPreset,
  referenceHz: number
): { string: GuitarTuningString; targetHz: number; cents: number } {
  let best = preset.strings[0];
  let bestTargetHz = referenceHz * Math.pow(2, (best.midi - 69) / 12);
  let bestCents = getCentsBetweenFrequencies(measuredHz, bestTargetHz);

  for (let i = 1; i < preset.strings.length; i++) {
    const s = preset.strings[i];
    const targetHz = referenceHz * Math.pow(2, (s.midi - 69) / 12);
    const cents = getCentsBetweenFrequencies(measuredHz, targetHz);
    if (Math.abs(cents) < Math.abs(bestCents)) {
      best = s;
      bestTargetHz = targetHz;
      bestCents = cents;
    }
  }

  return { string: best, targetHz: bestTargetHz, cents: bestCents };
}

export function findClosestPianoKey(
  measuredHz: number,
  referenceHz: number,
  temperament: PianoTemperament
): { midi: number; targetHz: number; cents: number; stretchCents: number } {
  const rawMidi = 69 + 12 * Math.log2(measuredHz / referenceHz);
  const clamped = Math.max(PIANO_MIN_MIDI, Math.min(PIANO_MAX_MIDI, Math.round(rawMidi)));
  // Check neighboring semitones in case stretch offset shifts the nearest boundary slightly
  let bestMidi = clamped;
  let bestTarget = getPianoTargetFrequency(clamped, referenceHz, temperament);
  let bestCents = getCentsBetweenFrequencies(measuredHz, bestTarget.frequency);

  for (const cand of [clamped - 1, clamped + 1]) {
    if (cand < PIANO_MIN_MIDI || cand > PIANO_MAX_MIDI) continue;
    const t = getPianoTargetFrequency(cand, referenceHz, temperament);
    const c = getCentsBetweenFrequencies(measuredHz, t.frequency);
    if (Math.abs(c) < Math.abs(bestCents)) {
      bestMidi = cand;
      bestTarget = t;
      bestCents = c;
    }
  }

  return {
    midi: bestMidi,
    targetHz: bestTarget.frequency,
    cents: bestCents,
    stretchCents: bestTarget.stretchCents,
  };
}
