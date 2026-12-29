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
