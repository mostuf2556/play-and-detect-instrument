import { LeftHandStyleId, MusicEvent, NOTE_NAMES, midiToNoteLabel } from '../types/music';

export interface ParsedKey {
  rootName: string;
  rootPc: number; // 0..11
  mode: 'major' | 'minor';
  label: string;
  scalePcs: number[];
}

export interface ChordOption {
  id: string;
  symbol: string; // e.g., 'C', 'Am', 'Em'
  roman: string; // e.g., 'I', 'vi', 'iii'
  feel: string; // Short plain-language mood description
  rootPc: number;
  quality: 'major' | 'minor' | 'dim';
  triadPcs: [number, number, number];
  /** Root MIDI positioned comfortably in the left-hand bass register (C3–B3) */
  rootMidi: number;
  /** Default triad midis in left-hand register */
  triadMidis: [number, number, number];
}

export interface LeftHandOption {
  id: LeftHandStyleId;
  label: string;
  difficulty: 'Easy' | 'Smooth' | 'Classic' | 'Full';
  description: string;
  /** Sounding MIDI notes to play with the left hand */
  midis: number[];
  /** Display sequence (may repeat notes for Alberti bass) */
  patternMidis: number[];
  /** Suggested left-hand piano fingers (5 = pinky, 1 = thumb) */
  fingers: number[];
  chordSymbol: string;
  noteLabels: string[];
}

const MAJOR_SCALE_STEPS = [0, 2, 4, 5, 7, 9, 11];
const MINOR_SCALE_STEPS = [0, 2, 3, 5, 7, 8, 10]; // natural minor

const MAJOR_QUALITIES: Array<'major' | 'minor' | 'dim'> = [
  'major',
  'minor',
  'minor',
  'major',
  'major',
  'minor',
  'dim',
];
const MAJOR_ROMANS = ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°'];
const MAJOR_FEELS = [
  'Bright & home',
  'Gentle & thoughtful',
  'Soft & wistful',
  'Warm & lifting',
  'Open & expectant',
  'Emotional & warm',
  'Tense & leading',
];
const MAJOR_PRIORITY = [0, 3, 4, 5, 1, 2, 6]; // Prefer I, IV, V, vi, ii, iii, vii°

const MINOR_QUALITIES: Array<'major' | 'minor' | 'dim'> = [
  'minor',
  'dim',
  'major',
  'minor',
  'minor',
  'major',
  'major',
];
const MINOR_ROMANS = ['i', 'ii°', 'III', 'iv', 'v', 'VI', 'VII'];
const MINOR_FEELS = [
  'Deep & home',
  'Tense & passing',
  'Bright & hopeful',
  'Moody & grounded',
  'Calm & steady',
  'Rich & soaring',
  'Bold & open',
];
const MINOR_PRIORITY = [0, 5, 2, 3, 6, 4, 1]; // Prefer i, VI, III, iv, VII, v, ii°

const NOTE_NAME_TO_PC: Record<string, number> = {
  C: 0,
  'C#': 1,
  Db: 1,
  D: 2,
  'D#': 3,
  Eb: 3,
  E: 4,
  F: 5,
  'F#': 6,
  Gb: 6,
  G: 7,
  'G#': 8,
  Ab: 8,
  A: 9,
  'A#': 10,
  Bb: 10,
  B: 11,
};

export function parseKeySignature(keySignature: string): ParsedKey {
  const cleaned = (keySignature || 'C Major').trim();
  const match = cleaned.match(/^([A-G][#b]?)\s*(major|minor|maj|min|m)?/i);
  const rootRaw = match?.[1] ?? 'C';
  const rootName =
    rootRaw.charAt(0).toUpperCase() + (rootRaw.length > 1 ? rootRaw.charAt(1) : '');
  const rootPc = NOTE_NAME_TO_PC[rootName] ?? 0;
  const modeToken = (match?.[2] ?? 'major').toLowerCase();
  const mode: 'major' | 'minor' =
    modeToken === 'minor' || modeToken === 'min' || modeToken === 'm' ? 'minor' : 'major';
  const steps = mode === 'major' ? MAJOR_SCALE_STEPS : MINOR_SCALE_STEPS;
  const scalePcs = steps.map((s) => (rootPc + s) % 12);
  return {
    rootName,
    rootPc,
    mode,
    label: `${rootName} ${mode === 'major' ? 'Major' : 'Minor'}`,
    scalePcs,
  };
}

/** Return the concert-pitch piano MIDI number for a song event (C4 = 60). */
export function getPianoMelodyMidi(ev: MusicEvent | null | undefined): number | null {
  if (!ev || ev.isRest) return null;
  if (ev.writtenMidi !== undefined) return ev.writtenMidi;
  if (ev.soundingMidi !== undefined) return ev.soundingMidi + 12;
  return null;
}

/** Put a pitch class into a warm piano left-hand octave (e.g., C3=48 to B3=59). */
export function placeBassRootMidi(rootPc: number, targetMin = 43, targetMax = 55): number {
  let midi = 48 + rootPc; // octave 3
  while (midi > targetMax) midi -= 12;
  while (midi < targetMin) midi += 12;
  return midi;
}

export function buildTriadMidis(
  rootPc: number,
  quality: 'major' | 'minor' | 'dim'
): [number, number, number] {
  const thirdInterval = quality === 'major' ? 4 : 3;
  const fifthInterval = quality === 'dim' ? 6 : 7;
  // Keep triad snugly around G2–G4 (MIDI 43–60) so left hand sounds rich, never muddy
  const rootMidi = placeBassRootMidi(rootPc, 43, 53);
  return [rootMidi, rootMidi + thirdInterval, rootMidi + fifthInterval];
}

function formatChordSymbol(rootPc: number, quality: 'major' | 'minor' | 'dim'): string {
  const name = NOTE_NAMES[rootPc].replace('#', '♯');
  if (quality === 'minor') return `${name}m`;
  if (quality === 'dim') return `${name}°`;
  return name;
}

/**
 * Given a right-hand piano note (MIDI) and the song's key signature,
 * returns up to 3 harmonically fitting diatonic chord options ranked by musical stability.
 */
export function getChordOptionsForRightHandNote(
  rhMidi: number,
  keySignature: string
): ChordOption[] {
  const key = parseKeySignature(keySignature);
  const rhPc = ((rhMidi % 12) + 12) % 12;
  const qualities = key.mode === 'major' ? MAJOR_QUALITIES : MINOR_QUALITIES;
  const romans = key.mode === 'major' ? MAJOR_ROMANS : MINOR_ROMANS;
  const feels = key.mode === 'major' ? MAJOR_FEELS : MINOR_FEELS;
  const priority = key.mode === 'major' ? MAJOR_PRIORITY : MINOR_PRIORITY;

  const allChords: Array<ChordOption & { degree: number; rank: number }> = [];

  for (let d = 0; d < 7; d++) {
    const rootPc = key.scalePcs[d];
    const thirdPc = key.scalePcs[(d + 2) % 7];
    const fifthPc = key.scalePcs[(d + 4) % 7];
    const quality = qualities[d];
    const triadMidis = buildTriadMidis(rootPc, quality);

    allChords.push({
      id: `deg-${d}-${rootPc}-${quality}`,
      symbol: formatChordSymbol(rootPc, quality),
      roman: romans[d],
      feel: feels[d],
      rootPc,
      quality,
      triadPcs: [rootPc, thirdPc, fifthPc],
      rootMidi: triadMidis[0],
      triadMidis,
      degree: d,
      rank: priority.indexOf(d),
    });
  }

  // Prefer chords containing the exact right-hand melody note
  const matches = allChords
    .filter((c) => c.triadPcs.includes(rhPc))
    .sort((a, b) => a.rank - b.rank);

  if (matches.length >= 2) {
    return matches.slice(0, 3);
  }

  // Chromatic / accidental melody note (e.g. F#4 in C Major): suggest tonic + major/minor chord built on the pressed note itself
  const chromaticMajor = buildTriadMidis(rhPc, 'major');
  const chromaticMinor = buildTriadMidis(rhPc, 'minor');
  const extras: ChordOption[] = [
    {
      id: `chrom-maj-${rhPc}`,
      symbol: formatChordSymbol(rhPc, 'major'),
      roman: 'Chord',
      feel: 'Direct match (bright)',
      rootPc: rhPc,
      quality: 'major',
      triadPcs: [rhPc, (rhPc + 4) % 12, (rhPc + 7) % 12],
      rootMidi: chromaticMajor[0],
      triadMidis: chromaticMajor,
    },
    {
      id: `chrom-min-${rhPc}`,
      symbol: formatChordSymbol(rhPc, 'minor'),
      roman: 'Chord',
      feel: 'Direct match (moody)',
      rootPc: rhPc,
      quality: 'minor',
      triadPcs: [rhPc, (rhPc + 3) % 12, (rhPc + 7) % 12],
      rootMidi: chromaticMinor[0],
      triadMidis: chromaticMinor,
    },
  ];

  return [...matches, ...extras, allChords[0]].slice(0, 3);
}

export function buildLeftHandOption(
  style: LeftHandStyleId,
  chord: ChordOption
): LeftHandOption {
  const [r, t, f] = chord.triadMidis;
  const label = (m: number) => midiToNoteLabel(m).replace('#', '♯');
  const lowOctRoot = r >= 48 ? r - 12 : r;
  const highOctRoot = lowOctRoot + 12;

  switch (style) {
    case 'root-single':
      return {
        id: 'root-single',
        label: 'Single Bass',
        difficulty: 'Easy',
        description: 'Hold just the chord root on beat 1 to anchor your timing.',
        midis: [r],
        patternMidis: [r],
        fingers: [5],
        chordSymbol: chord.symbol,
        noteLabels: [label(r)],
      };
    case 'root-fifth': {
      const fifth = r + (chord.quality === 'dim' ? 6 : 7);
      return {
        id: 'root-fifth',
        label: 'Open Fifth',
        difficulty: 'Smooth',
        description: 'Warm, spacious two-note shell without crowded inner tones.',
        midis: [r, fifth],
        patternMidis: [r, fifth],
        fingers: [5, 1],
        chordSymbol: chord.symbol,
        noteLabels: [label(r), label(fifth)],
      };
    }
    case 'root-octave':
      return {
        id: 'root-octave',
        label: 'Octave Bass',
        difficulty: 'Full',
        description: 'Classic ballad foundation spanning one octave for rich depth.',
        midis: [lowOctRoot, highOctRoot],
        patternMidis: [lowOctRoot, highOctRoot],
        fingers: [5, 1],
        chordSymbol: chord.symbol,
        noteLabels: [label(lowOctRoot), label(highOctRoot)],
      };
    case 'triad-block':
      return {
        id: 'triad-block',
        label: 'Block Triad',
        difficulty: 'Full',
        description: 'Press all three chord tones together for a steady harmony bed.',
        midis: [r, t, f],
        patternMidis: [r, t, f],
        fingers: [5, 3, 1],
        chordSymbol: chord.symbol,
        noteLabels: [label(r), label(t), label(f)],
      };
    case 'broken-arpeggio':
      return {
        id: 'broken-arpeggio',
        label: 'Broken Chord',
        difficulty: 'Smooth',
        description: 'Roll low → middle → top smoothly to give melodies gentle motion.',
        midis: [r, t, f],
        patternMidis: [r, t, f],
        fingers: [5, 3, 1],
        chordSymbol: chord.symbol,
        noteLabels: [label(r), label(t), label(f)],
      };
    case 'alberti':
    default:
      return {
        id: 'alberti',
        label: 'Alberti Bass',
        difficulty: 'Classic',
        description: 'Rock low → top → middle → top like Mozart & classical etudes.',
        midis: [r, t, f],
        patternMidis: [r, f, t, f],
        fingers: [5, 1, 3, 1],
        chordSymbol: chord.symbol,
        noteLabels: [label(r), label(f), label(t), label(f)],
      };
  }
}

export const LEFT_HAND_STYLE_ORDER: LeftHandStyleId[] = [
  'root-single',
  'root-fifth',
  'root-octave',
  'triad-block',
  'broken-arpeggio',
  'alberti',
];

export function getAllLeftHandOptionsForChord(chord: ChordOption): LeftHandOption[] {
  return LEFT_HAND_STYLE_ORDER.map((id) => buildLeftHandOption(id, chord));
}

/** Suggest a comfortable beginner right-hand piano finger (1 = thumb .. 5 = pinky). */
export function getPianoRightHandFinger(rhMidi: number | null): number {
  if (rhMidi === null) return 1;
  // Standard C-position mapping around C4 (60) -> G4 (67) and shifting cleanly above
  const offset = rhMidi - 60;
  if (offset <= 0) return 1;
  if (offset <= 2) return 2;
  if (offset <= 4) return 3;
  if (offset <= 5) return 4;
  if (offset <= 7) return 5;
  if (offset <= 9) return 3;
  if (offset <= 11) return 4;
  return 5;
}

export function formatShortNoteName(midi: number): string {
  return midiToNoteLabel(midi).replace('#', '♯');
}

export function isBlackKey(midi: number): boolean {
  const pc = ((midi % 12) + 12) % 12;
  return pc === 1 || pc === 3 || pc === 6 || pc === 8 || pc === 10;
}
