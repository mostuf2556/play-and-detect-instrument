import { MusicEvent, midiToNoteLabel } from '../types/music';

export interface FluteFingering {
  midi: number;
  label: string;
  register: 'Low' | 'Middle' | 'High';
  airTip: string;
  /** Left hand: thumb + 1 (index) + 2 (middle) + 3 (ring) + pinky (G#) */
  lhThumb: boolean;
  lh1: boolean;
  lh2: boolean;
  lh3: boolean;
  lhPinky: boolean;
  /** Right hand: 1 (index) + 2 (middle) + 3 (ring) */
  rh1: boolean;
  rh2: boolean;
  rh3: boolean;
  /** Right-hand footjoint keys */
  rhEb: boolean;
  rhC: boolean;
  rhCSharp: boolean;
  summary: string;
}

type FingeringPattern = [
  boolean, // lhThumb
  boolean, // lh1
  boolean, // lh2
  boolean, // lh3
  boolean, // lhPinky (G#)
  boolean, // rh1
  boolean, // rh2
  boolean, // rh3
  boolean, // rhEb
  boolean, // rhC
  boolean  // rhCSharp
];

// Standard Boehm concert flute fingerings (C4 = 60 to C6 = 84)
const FLUTE_PATTERNS: Record<number, FingeringPattern> = {
  // Low octave (C4–B4)
  60: [true, true, true, true, false, true, true, true, false, true, true],   // C4
  61: [true, true, true, true, false, true, true, true, false, false, true],  // C#4
  62: [true, true, true, true, false, true, true, true, false, false, false], // D4
  63: [true, true, true, true, false, true, true, true, true, false, false],  // D#4 / Eb4
  64: [true, true, true, true, false, true, true, false, true, false, false], // E4
  65: [true, true, true, true, false, true, false, false, true, false, false],// F4
  66: [true, true, true, true, false, false, false, true, true, false, false],// F#4
  67: [true, true, true, true, false, false, false, false, true, false, false],// G4
  68: [true, true, true, true, true, false, false, false, true, false, false], // G#4
  69: [true, true, true, false, false, false, false, false, true, false, false],// A4
  70: [true, true, false, false, false, true, false, false, true, false, false],// A#4 / Bb4
  71: [true, true, false, false, false, false, false, false, true, false, false],// B4

  // Middle octave (C5–B5)
  72: [false, true, false, false, false, false, false, false, true, false, false], // C5
  73: [false, false, false, false, false, false, false, false, true, false, false],// C#5
  74: [true, false, true, true, false, true, true, true, false, false, false],     // D5
  75: [true, false, true, true, false, true, true, true, true, false, false],      // D#5 / Eb5
  76: [true, true, true, true, false, true, true, false, true, false, false],      // E5
  77: [true, true, true, true, false, true, false, false, true, false, false],     // F5
  78: [true, true, true, true, false, false, false, true, true, false, false],     // F#5
  79: [true, true, true, true, false, false, false, false, true, false, false],    // G5
  80: [true, true, true, true, true, false, false, false, true, false, false],     // G#5
  81: [true, true, true, false, false, false, false, false, true, false, false],   // A5
  82: [true, true, false, false, false, true, false, false, true, false, false],   // A#5 / Bb5
  83: [true, true, false, false, false, false, false, false, true, false, false],  // B5

  // High octave start (C6–F6)
  84: [false, true, false, false, false, false, false, false, true, false, false], // C6
  85: [false, false, false, false, false, false, false, false, true, false, false],// C#6
  86: [true, false, true, true, false, false, false, false, true, false, false],   // D6
  87: [true, true, true, true, true, true, true, true, true, false, false],        // D#6
  88: [true, true, true, false, false, true, true, false, true, false, false],     // E6
  89: [true, true, false, true, false, true, false, false, true, false, false],    // F6
};

function buildSummary(p: FingeringPattern): string {
  const lh: string[] = [];
  if (p[0]) lh.push('T');
  if (p[1]) lh.push('1');
  if (p[2]) lh.push('2');
  if (p[3]) lh.push('3');
  if (p[4]) lh.push('G♯');

  const rh: string[] = [];
  if (p[5]) rh.push('1');
  if (p[6]) rh.push('2');
  if (p[7]) rh.push('3');
  if (p[8]) rh.push('E♭');
  if (p[9]) rh.push('C');
  if (p[10]) rh.push('C♯');

  const lhStr = lh.length ? `LH ${lh.join('·')}` : 'LH open';
  const rhStr = rh.length ? `RH ${rh.join('·')}` : 'RH open';
  return `${lhStr}  |  ${rhStr}`;
}

export function getFluteFingering(midi: number): FluteFingering {
  // Clamp gracefully into playable standard flute range (C4–F6)
  let m = Math.round(midi);
  while (m < 60) m += 12;
  while (m > 89) m -= 12;

  const p = FLUTE_PATTERNS[m] ?? FLUTE_PATTERNS[60];
  const register: FluteFingering['register'] =
    m < 72 ? 'Low' : m < 84 ? 'Middle' : 'High';
  const airTip =
    register === 'Low'
      ? 'Warm, gentle air aimed slightly downward'
      : register === 'Middle'
      ? 'Steady, focused air across the embouchure hole'
      : 'Faster, narrower air stream with gentle support';

  return {
    midi: m,
    label: midiToNoteLabel(m).replace('#', '♯'),
    register,
    airTip,
    lhThumb: p[0],
    lh1: p[1],
    lh2: p[2],
    lh3: p[3],
    lhPinky: p[4],
    rh1: p[5],
    rh2: p[6],
    rh3: p[7],
    rhEb: p[8],
    rhC: p[9],
    rhCSharp: p[10],
    summary: buildSummary(p),
  };
}

/**
 * Maps any song MusicEvent into the comfortable concert flute register (C4–C6).
 */
export function getFluteTargetMidi(event: MusicEvent | null | undefined): number | null {
  if (!event || event.isRest) return null;
  let m = event.writtenMidi ?? (event.soundingMidi !== undefined ? event.soundingMidi + 12 : 60);
  while (m < 60) m += 12;
  while (m > 84) m -= 12;
  return m;
}

// ---------------------------------------------------------------------------
// Yamaha YRS-24B Soprano Recorder (Key of C · Baroque / English Fingering)
// ---------------------------------------------------------------------------

export const YAMAHA_YRS24B_SPECS = {
  model: 'Yamaha YRS-24B',
  kind: 'Soprano Recorder in C',
  fingeringSystem: 'Baroque (English)',
  referencePitchHz: 442,
  lengthLabel: '12.88 in (327 mm)',
  weightLabel: '~3.2 oz (90 g)',
  bodyMaterial: 'ABS Resin (3-piece, straight windway)',
  writtenRange: 'C4–D6',
  soundingRange: 'C5–D7 (sounds 8va above written)',
  minSoundingMidi: 72, // C5 (written C4)
  maxSoundingMidi: 98, // D7 (written D6)
} as const;

export type RecorderHoleState = 'open' | 'half' | 'closed';

export interface RecorderFingering {
  /** Sounding MIDI pitch on soprano recorder (C5 = 72 to D7 = 98) */
  soundingMidi: number;
  /** Written MIDI pitch in treble clef (one octave lower: C4 = 60 to D6 = 86) */
  writtenMidi: number;
  /** Sounding pitch label, e.g. 'G5' */
  soundingLabel: string;
  /** Written pitch label, e.g. 'G4' */
  writtenLabel: string;
  register: 'Low' | 'Upper';
  airTip: string;
  /** Back thumb hole (0): 'half' = pinched thumb hole for high register */
  thumb: RecorderHoleState;
  /** Left hand: 1 (index), 2 (middle), 3 (ring) */
  lh1: boolean;
  lh2: boolean;
  lh3: boolean;
  /** Right hand: 4 (index), 5 (middle) */
  rh1: boolean;
  rh2: boolean;
  /** Right hand double tone holes: 6 (ring), 7 (pinky) */
  rh3: RecorderHoleState;
  rh4: RecorderHoleState;
  /** Human-readable Baroque chart summary */
  summary: string;
  /** Extra Baroque fingering tip for tricky notes */
  noteTip?: string;
}

type RecorderPattern = [
  RecorderHoleState, // 0 thumb
  boolean,           // 1 LH index
  boolean,           // 2 LH middle
  boolean,           // 3 LH ring
  boolean,           // 4 RH index
  boolean,           // 5 RH middle
  RecorderHoleState, // 6 RH ring (double hole)
  RecorderHoleState  // 7 RH pinky (double hole)
];

// Canonical Yamaha Baroque (English) soprano recorder chart
// Indexed by sounding MIDI (C5 = 72 -> D7 = 98; written C4 -> D6)
const RECORDER_BAROQUE_PATTERNS: Record<number, { pattern: RecorderPattern; tip?: string }> = {
  // Low register (written C4–D5 / sounding C5–D6)
  72: { pattern: ['closed', true, true, true, true, true, 'closed', 'closed'], tip: 'All holes sealed gently with warm breath' }, // C5
  73: { pattern: ['closed', true, true, true, true, true, 'closed', 'half'], tip: 'Cover only the larger hole of double-hole 7' },     // C#5
  74: { pattern: ['closed', true, true, true, true, true, 'closed', 'open'] },                                                        // D5
  75: { pattern: ['closed', true, true, true, true, true, 'half', 'open'], tip: 'Cover half of double-hole 6' },                      // D#5
  76: { pattern: ['closed', true, true, true, true, true, 'open', 'open'] },                                                          // E5
  77: { pattern: ['closed', true, true, true, true, false, 'closed', 'closed'], tip: 'Baroque forked F (lift RH middle 5, close 6 & 7)' }, // F5
  78: { pattern: ['closed', true, true, true, false, true, 'closed', 'open'], tip: 'Baroque F♯ (lift RH index 4, close 5 & 6)' },   // F#5
  79: { pattern: ['closed', true, true, true, false, false, 'open', 'open'] },                                                        // G5
  80: { pattern: ['closed', true, true, false, true, true, 'half', 'open'], tip: 'Forked G♯ with half-covered double-hole 6' },       // G#5
  81: { pattern: ['closed', true, true, false, false, false, 'open', 'open'] },                                                       // A5
  82: { pattern: ['closed', true, false, true, true, false, 'open', 'open'], tip: 'Baroque B♭ (thumb + 1 + 3 + 4)' },                 // A#5 / Bb5
  83: { pattern: ['closed', true, false, false, false, false, 'open', 'open'] },                                                      // B5
  84: { pattern: ['closed', false, true, false, false, false, 'open', 'open'] },                                                      // C6
  85: { pattern: ['open', true, true, false, false, false, 'open', 'open'], tip: 'Open back thumb hole' },                            // C#6
  86: { pattern: ['open', false, true, false, false, false, 'open', 'open'], tip: 'Open back thumb hole, LH middle only' },           // D6
  87: { pattern: ['open', false, true, true, true, true, 'closed', 'open'] },                                                         // D#6

  // Upper register (pinched thumb: written E5–D6 / sounding E6–D7)
  88: { pattern: ['half', true, true, true, true, true, 'open', 'open'], tip: 'Pinch thumb hole ~1/3 open with thumbnail' },          // E6
  89: { pattern: ['half', true, true, true, true, false, 'closed', 'open'], tip: 'Pinched thumb Baroque F' },                         // F6
  90: { pattern: ['half', true, true, true, false, true, 'open', 'open'], tip: 'Pinched thumb Baroque F♯' },                          // F#6
  91: { pattern: ['half', true, true, true, false, false, 'open', 'open'] },                                                          // G6
  92: { pattern: ['half', true, true, false, true, false, 'open', 'open'] },                                                          // G#6
  93: { pattern: ['half', true, true, false, false, false, 'open', 'open'] },                                                         // A6
  94: { pattern: ['half', true, true, false, true, true, 'closed', 'open'] },                                                         // A#6 / Bb6
  95: { pattern: ['half', true, true, false, true, true, 'open', 'open'] },                                                           // B6
  96: { pattern: ['half', true, false, false, true, true, 'open', 'open'] },                                                          // C7
  97: { pattern: ['half', true, false, true, true, false, 'closed', 'half'], tip: 'Pinched thumb + half-hole 7' },                    // C#7
  98: { pattern: ['half', false, true, true, true, true, 'open', 'open'], tip: 'Highest standard soprano note (written D6)' },        // D7
};

function holeToken(state: RecorderHoleState | boolean, label: string): string | null {
  if (state === true || state === 'closed') return label;
  if (state === 'half') return `${label}◐`;
  return null;
}

function buildRecorderSummary(p: RecorderPattern): string {
  const lh = [
    holeToken(p[0], 'T'),
    holeToken(p[1], '1'),
    holeToken(p[2], '2'),
    holeToken(p[3], '3'),
  ].filter(Boolean) as string[];
  const rh = [
    holeToken(p[4], '4'),
    holeToken(p[5], '5'),
    holeToken(p[6], '6'),
    holeToken(p[7], '7'),
  ].filter(Boolean) as string[];

  const lhStr = lh.length ? `LH ${lh.join('·')}` : 'LH open';
  const rhStr = rh.length ? `RH ${rh.join('·')}` : 'RH open';
  return `${lhStr}  |  ${rhStr}`;
}

export function getRecorderFingering(soundingMidi: number): RecorderFingering {
  let m = Math.round(soundingMidi);
  while (m < YAMAHA_YRS24B_SPECS.minSoundingMidi) m += 12;
  while (m > YAMAHA_YRS24B_SPECS.maxSoundingMidi) m -= 12;

  const entry = RECORDER_BAROQUE_PATTERNS[m] ?? RECORDER_BAROQUE_PATTERNS[79];
  const p = entry.pattern;
  const register: RecorderFingering['register'] = m < 88 ? 'Low' : 'Upper';
  const writtenMidi = m - 12;

  const airTip =
    entry.tip ??
    (register === 'Low'
      ? 'Gentle, steady breath — say "du" smoothly'
      : 'Pinch thumb hole slightly with faster, supported air');

  return {
    soundingMidi: m,
    writtenMidi,
    soundingLabel: midiToNoteLabel(m).replace('#', '♯'),
    writtenLabel: midiToNoteLabel(writtenMidi).replace('#', '♯'),
    register,
    airTip,
    thumb: p[0],
    lh1: p[1],
    lh2: p[2],
    lh3: p[3],
    rh1: p[4],
    rh2: p[5],
    rh3: p[6],
    rh4: p[7],
    summary: buildRecorderSummary(p),
    noteTip: entry.tip,
  };
}

/**
 * Maps any song MusicEvent into the Yamaha YRS-24B soprano recorder sounding range (C5–D7).
 * Soprano recorders sound one octave higher than written treble-clef notation.
 */
export function getRecorderTargetMidi(event: MusicEvent | null | undefined): number | null {
  if (!event || event.isRest) return null;
  const baseWritten = event.writtenMidi ?? (event.soundingMidi !== undefined ? event.soundingMidi + 12 : 60);
  let sounding = baseWritten + 12;
  while (sounding < YAMAHA_YRS24B_SPECS.minSoundingMidi) sounding += 12;
  while (sounding > YAMAHA_YRS24B_SPECS.maxSoundingMidi) sounding -= 12;
  return sounding;
}

export function getWindTargetMidi(
  event: MusicEvent | null | undefined,
  model: 'boehm-flute' | 'yamaha-yrs24b'
): number | null {
  return model === 'yamaha-yrs24b' ? getRecorderTargetMidi(event) : getFluteTargetMidi(event);
}

export function getWindReferenceHz(model: 'boehm-flute' | 'yamaha-yrs24b'): number {
  return model === 'yamaha-yrs24b' ? YAMAHA_YRS24B_SPECS.referencePitchHz : 440;
}

export function getWindFingeringInfo(
  midi: number,
  model: 'boehm-flute' | 'yamaha-yrs24b'
): {
  midi: number;
  label: string;
  register: string;
  summary: string;
  airTip: string;
  referenceHz: number;
  writtenLabel?: string;
} {
  if (model === 'yamaha-yrs24b') {
    const r = getRecorderFingering(midi);
    return {
      midi: r.soundingMidi,
      label: r.soundingLabel,
      writtenLabel: r.writtenLabel,
      register: r.register,
      summary: r.summary,
      airTip: r.airTip,
      referenceHz: YAMAHA_YRS24B_SPECS.referencePitchHz,
    };
  }
  const f = getFluteFingering(midi);
  return {
    midi: f.midi,
    label: f.label,
    register: f.register,
    summary: f.summary,
    airTip: f.airTip,
    referenceHz: 440,
  };
}

