import { MusicEvent, NoteDuration, Song } from '../types/music';

interface NoteSpec {
  written: string;
  writtenMidi: number;
  solfege: string;
  string: 1 | 2 | 3 | 4 | 5 | 6;
  fret: number;
  finger: 0 | 1 | 2 | 3 | 4;
  accidental?: 'sharp' | 'flat' | 'natural';
}

const GUITAR_NOTES: Record<string, NoteSpec> = {
  E3: { written: 'E3', writtenMidi: 52, solfege: 'Mi', string: 6, fret: 0, finger: 0 },
  F3: { written: 'F3', writtenMidi: 53, solfege: 'Fa', string: 6, fret: 1, finger: 1 },
  'F#3': {
    written: 'F#3',
    writtenMidi: 54,
    solfege: 'Fi',
    string: 6,
    fret: 2,
    finger: 2,
    accidental: 'sharp',
  },
  G3: { written: 'G3', writtenMidi: 55, solfege: 'Sol', string: 6, fret: 3, finger: 3 },
  Ab3: {
    written: 'Ab3',
    writtenMidi: 56,
    solfege: 'Le',
    string: 6,
    fret: 4,
    finger: 4,
    accidental: 'flat',
  },
  A3: { written: 'A3', writtenMidi: 57, solfege: 'La', string: 5, fret: 0, finger: 0 },
  Bb3: {
    written: 'Bb3',
    writtenMidi: 58,
    solfege: 'Te',
    string: 5,
    fret: 1,
    finger: 1,
    accidental: 'flat',
  },
  B3: { written: 'B3', writtenMidi: 59, solfege: 'Ti', string: 5, fret: 2, finger: 2 },
  C4: { written: 'C4', writtenMidi: 60, solfege: 'Do', string: 5, fret: 3, finger: 3 },
  'C#4': {
    written: 'C#4',
    writtenMidi: 61,
    solfege: 'Di',
    string: 5,
    fret: 4,
    finger: 4,
    accidental: 'sharp',
  },
  D4: { written: 'D4', writtenMidi: 62, solfege: 'Re', string: 4, fret: 0, finger: 0 },
  Eb4: {
    written: 'Eb4',
    writtenMidi: 63,
    solfege: 'Me',
    string: 4,
    fret: 1,
    finger: 1,
    accidental: 'flat',
  },
  E4: { written: 'E4', writtenMidi: 64, solfege: 'Mi', string: 4, fret: 2, finger: 2 },
  F4: { written: 'F4', writtenMidi: 65, solfege: 'Fa', string: 4, fret: 3, finger: 3 },
  'F#4': {
    written: 'F#4',
    writtenMidi: 66,
    solfege: 'Fi',
    string: 4,
    fret: 4,
    finger: 4,
    accidental: 'sharp',
  },
  G4: { written: 'G4', writtenMidi: 67, solfege: 'Sol', string: 3, fret: 0, finger: 0 },
  'G#4': {
    written: 'G#4',
    writtenMidi: 68,
    solfege: 'Si',
    string: 3,
    fret: 1,
    finger: 1,
    accidental: 'sharp',
  },
  Ab4: {
    written: 'Ab4',
    writtenMidi: 68,
    solfege: 'Le',
    string: 3,
    fret: 1,
    finger: 1,
    accidental: 'flat',
  },
  A4: { written: 'A4', writtenMidi: 69, solfege: 'La', string: 3, fret: 2, finger: 2 },
  Bb4: {
    written: 'Bb4',
    writtenMidi: 70,
    solfege: 'Te',
    string: 3,
    fret: 3,
    finger: 3,
    accidental: 'flat',
  },
  B4: { written: 'B4', writtenMidi: 71, solfege: 'Ti', string: 2, fret: 0, finger: 0 },
  C5: { written: 'C5', writtenMidi: 72, solfege: 'Do', string: 2, fret: 1, finger: 1 },
  'C#5': {
    written: 'C#5',
    writtenMidi: 73,
    solfege: 'Di',
    string: 2,
    fret: 2,
    finger: 2,
    accidental: 'sharp',
  },
  D5: { written: 'D5', writtenMidi: 74, solfege: 'Re', string: 2, fret: 3, finger: 3 },
  'D#5': {
    written: 'D#5',
    writtenMidi: 75,
    solfege: 'Ri',
    string: 2,
    fret: 4,
    finger: 4,
    accidental: 'sharp',
  },
  Eb5: {
    written: 'Eb5',
    writtenMidi: 75,
    solfege: 'Me',
    string: 2,
    fret: 4,
    finger: 4,
    accidental: 'flat',
  },
  E5: { written: 'E5', writtenMidi: 76, solfege: 'Mi', string: 1, fret: 0, finger: 0 },
  F5: { written: 'F5', writtenMidi: 77, solfege: 'Fa', string: 1, fret: 1, finger: 1 },
  'F#5': {
    written: 'F#5',
    writtenMidi: 78,
    solfege: 'Fi',
    string: 1,
    fret: 2,
    finger: 2,
    accidental: 'sharp',
  },
  G5: { written: 'G5', writtenMidi: 79, solfege: 'Sol', string: 1, fret: 3, finger: 3 },
  'G#5': {
    written: 'G#5',
    writtenMidi: 80,
    solfege: 'Si',
    string: 1,
    fret: 4,
    finger: 4,
    accidental: 'sharp',
  },
  A5: { written: 'A5', writtenMidi: 81, solfege: 'La', string: 1, fret: 5, finger: 4 },
};

const DURATION_BEATS: Record<NoteDuration, number> = {
  whole: 4,
  'dotted-half': 3,
  half: 2,
  'dotted-quarter': 1.5,
  quarter: 1,
  eighth: 0.5,
};

type RawEvent =
  | {
      note: keyof typeof GUITAR_NOTES;
      duration: NoteDuration;
      lyric?: string;
      beamGroup?: string;
    }
  | {
      rest: true;
      duration: NoteDuration;
    };

function buildEvents(measures: RawEvent[][]): MusicEvent[] {
  const events: MusicEvent[] = [];
  let counter = 0;

  measures.forEach((measureEvents, mIndex) => {
    const measureNumber = mIndex + 1;
    let beatCursor = 0;

    measureEvents.forEach((raw) => {
      const beats = DURATION_BEATS[raw.duration];
      counter += 1;

      if ('rest' in raw) {
        events.push({
          id: `e-${counter}`,
          measure: measureNumber,
          beatStart: beatCursor,
          beats,
          duration: raw.duration,
          isRest: true,
        });
      } else {
        const spec = GUITAR_NOTES[raw.note];
        events.push({
          id: `e-${counter}`,
          measure: measureNumber,
          beatStart: beatCursor,
          beats,
          duration: raw.duration,
          writtenNote: spec.written,
          writtenMidi: spec.writtenMidi,
          soundingMidi: spec.writtenMidi - 12, // Classical guitar sounds 1 octave lower (8vb)
          solfege: spec.solfege,
          lyric: raw.lyric,
          string: spec.string,
          fret: spec.fret,
          finger: spec.finger,
          accidental: spec.accidental,
          beamGroup: raw.beamGroup,
        });
      }

      beatCursor += beats;
    });
  });

  return events;
}

// 4/4 time · C Major · Do-Re-Mi (Do-a-Deer)
const DO_RE_MI_MEASURES: RawEvent[][] = [
  // 1: Doe, a deer, a
  [
    { note: 'C4', duration: 'dotted-quarter', lyric: 'Doe,' },
    { note: 'D4', duration: 'eighth', lyric: 'a' },
    { note: 'E4', duration: 'dotted-quarter', lyric: 'deer,' },
    { note: 'C4', duration: 'eighth', lyric: 'a' },
  ],
  // 2: fe-male deer,
  [
    { note: 'E4', duration: 'quarter', lyric: 'fe-' },
    { note: 'C4', duration: 'quarter', lyric: 'male' },
    { note: 'E4', duration: 'half', lyric: 'deer,' },
  ],
  // 3: Ray, a drop of gold-en
  [
    { note: 'D4', duration: 'dotted-quarter', lyric: 'Ray,' },
    { note: 'E4', duration: 'eighth', lyric: 'a' },
    { note: 'F4', duration: 'eighth', lyric: 'drop', beamGroup: 'm3a' },
    { note: 'F4', duration: 'eighth', lyric: 'of', beamGroup: 'm3a' },
    { note: 'E4', duration: 'eighth', lyric: 'gold-', beamGroup: 'm3b' },
    { note: 'D4', duration: 'eighth', lyric: 'en', beamGroup: 'm3b' },
  ],
  // 4: sun.
  [{ note: 'F4', duration: 'whole', lyric: 'sun.' }],
  // 5: Me, a name I
  [
    { note: 'E4', duration: 'dotted-quarter', lyric: 'Me,' },
    { note: 'F4', duration: 'eighth', lyric: 'a' },
    { note: 'G4', duration: 'dotted-quarter', lyric: 'name' },
    { note: 'E4', duration: 'eighth', lyric: 'I' },
  ],
  // 6: call my-self,
  [
    { note: 'G4', duration: 'quarter', lyric: 'call' },
    { note: 'E4', duration: 'quarter', lyric: 'my-' },
    { note: 'G4', duration: 'half', lyric: 'self,' },
  ],
  // 7: Far, a long, long way to
  [
    { note: 'F4', duration: 'dotted-quarter', lyric: 'Far,' },
    { note: 'G4', duration: 'eighth', lyric: 'a' },
    { note: 'A4', duration: 'eighth', lyric: 'long,', beamGroup: 'm7a' },
    { note: 'A4', duration: 'eighth', lyric: 'long', beamGroup: 'm7a' },
    { note: 'G4', duration: 'eighth', lyric: 'way', beamGroup: 'm7b' },
    { note: 'F4', duration: 'eighth', lyric: 'to', beamGroup: 'm7b' },
  ],
  // 8: run.
  [{ note: 'A4', duration: 'whole', lyric: 'run.' }],
  // 9: Sew, a nee-dle pull-ing
  [
    { note: 'G4', duration: 'dotted-quarter', lyric: 'Sew,' },
    { note: 'C4', duration: 'eighth', lyric: 'a' },
    { note: 'D4', duration: 'eighth', lyric: 'nee-', beamGroup: 'm9a' },
    { note: 'E4', duration: 'eighth', lyric: 'dle', beamGroup: 'm9a' },
    { note: 'F4', duration: 'eighth', lyric: 'pull-', beamGroup: 'm9b' },
    { note: 'G4', duration: 'eighth', lyric: 'ing', beamGroup: 'm9b' },
  ],
  // 10: thread,
  [{ note: 'A4', duration: 'whole', lyric: 'thread,' }],
  // 11: La, a note to fol-low
  [
    { note: 'A4', duration: 'dotted-quarter', lyric: 'La,' },
    { note: 'D4', duration: 'eighth', lyric: 'a' },
    { note: 'E4', duration: 'eighth', lyric: 'note', beamGroup: 'm11a' },
    { note: 'F#4', duration: 'eighth', lyric: 'to', beamGroup: 'm11a' },
    { note: 'G4', duration: 'eighth', lyric: 'fol-', beamGroup: 'm11b' },
    { note: 'A4', duration: 'eighth', lyric: 'low', beamGroup: 'm11b' },
  ],
  // 12: sew,
  [{ note: 'B4', duration: 'whole', lyric: 'sew,' }],
  // 13: Tea, a drink with jam and
  [
    { note: 'B4', duration: 'dotted-quarter', lyric: 'Tea,' },
    { note: 'E4', duration: 'eighth', lyric: 'a' },
    { note: 'F#4', duration: 'eighth', lyric: 'drink', beamGroup: 'm13a' },
    { note: 'G#4', duration: 'eighth', lyric: 'with', beamGroup: 'm13a' },
    { note: 'A4', duration: 'eighth', lyric: 'jam', beamGroup: 'm13b' },
    { note: 'B4', duration: 'eighth', lyric: 'and', beamGroup: 'm13b' },
  ],
  // 14: bread, (rest) That will
  [
    { note: 'C5', duration: 'half', lyric: 'bread,' },
    { rest: true, duration: 'quarter' },
    { note: 'C5', duration: 'eighth', lyric: 'That', beamGroup: 'm14a' },
    { note: 'B4', duration: 'eighth', lyric: 'will', beamGroup: 'm14a' },
  ],
  // 15: bring us back to
  [
    { note: 'A4', duration: 'quarter', lyric: 'bring' },
    { note: 'F4', duration: 'quarter', lyric: 'us' },
    { note: 'B4', duration: 'quarter', lyric: 'back' },
    { note: 'G4', duration: 'quarter', lyric: 'to' },
  ],
  // 16: Do!
  [{ note: 'C5', duration: 'whole', lyric: 'Do!' }],
];

// 4/4 time · C Major · Ode to Joy (Beethoven, 1824 — Public Domain)
const ODE_TO_JOY_MEASURES: RawEvent[][] = [
  [
    { note: 'E4', duration: 'quarter' },
    { note: 'E4', duration: 'quarter' },
    { note: 'F4', duration: 'quarter' },
    { note: 'G4', duration: 'quarter' },
  ],
  [
    { note: 'G4', duration: 'quarter' },
    { note: 'F4', duration: 'quarter' },
    { note: 'E4', duration: 'quarter' },
    { note: 'D4', duration: 'quarter' },
  ],
  [
    { note: 'C4', duration: 'quarter' },
    { note: 'C4', duration: 'quarter' },
    { note: 'D4', duration: 'quarter' },
    { note: 'E4', duration: 'quarter' },
  ],
  [
    { note: 'E4', duration: 'dotted-quarter' },
    { note: 'D4', duration: 'eighth' },
    { note: 'D4', duration: 'half' },
  ],
  [
    { note: 'E4', duration: 'quarter' },
    { note: 'E4', duration: 'quarter' },
    { note: 'F4', duration: 'quarter' },
    { note: 'G4', duration: 'quarter' },
  ],
  [
    { note: 'G4', duration: 'quarter' },
    { note: 'F4', duration: 'quarter' },
    { note: 'E4', duration: 'quarter' },
    { note: 'D4', duration: 'quarter' },
  ],
  [
    { note: 'C4', duration: 'quarter' },
    { note: 'C4', duration: 'quarter' },
    { note: 'D4', duration: 'quarter' },
    { note: 'E4', duration: 'quarter' },
  ],
  [
    { note: 'D4', duration: 'dotted-quarter' },
    { note: 'C4', duration: 'eighth' },
    { note: 'C4', duration: 'half' },
  ],
];

// 3/4 time · A Minor · Für Elise (Beethoven, 1810 — Public Domain)
const FUR_ELISE_MEASURES: RawEvent[][] = [
  [
    { rest: true, duration: 'quarter' },
    { note: 'E5', duration: 'eighth', beamGroup: 'fe1a' },
    { note: 'D#5', duration: 'eighth', beamGroup: 'fe1a' },
    { note: 'E5', duration: 'eighth', beamGroup: 'fe1b' },
    { note: 'D#5', duration: 'eighth', beamGroup: 'fe1b' },
  ],
  [
    { note: 'E5', duration: 'eighth', beamGroup: 'fe2a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'fe2a' },
    { note: 'D5', duration: 'eighth', beamGroup: 'fe2b' },
    { note: 'C5', duration: 'eighth', beamGroup: 'fe2b' },
    { note: 'A4', duration: 'quarter' },
  ],
  [
    { rest: true, duration: 'eighth' },
    { note: 'C4', duration: 'eighth' },
    { note: 'E4', duration: 'eighth', beamGroup: 'fe3a' },
    { note: 'A4', duration: 'eighth', beamGroup: 'fe3a' },
    { note: 'B4', duration: 'quarter' },
  ],
  [
    { rest: true, duration: 'eighth' },
    { note: 'E4', duration: 'eighth' },
    { note: 'G#4', duration: 'eighth', beamGroup: 'fe4a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'fe4a' },
    { note: 'C5', duration: 'quarter' },
  ],
  [
    { rest: true, duration: 'eighth' },
    { note: 'E4', duration: 'eighth' },
    { note: 'E5', duration: 'eighth', beamGroup: 'fe5a' },
    { note: 'D#5', duration: 'eighth', beamGroup: 'fe5a' },
    { note: 'E5', duration: 'eighth', beamGroup: 'fe5b' },
    { note: 'D#5', duration: 'eighth', beamGroup: 'fe5b' },
  ],
  [
    { note: 'E5', duration: 'eighth', beamGroup: 'fe6a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'fe6a' },
    { note: 'D5', duration: 'eighth', beamGroup: 'fe6b' },
    { note: 'C5', duration: 'eighth', beamGroup: 'fe6b' },
    { note: 'A4', duration: 'quarter' },
  ],
  [
    { rest: true, duration: 'eighth' },
    { note: 'C4', duration: 'eighth' },
    { note: 'E4', duration: 'eighth', beamGroup: 'fe7a' },
    { note: 'A4', duration: 'eighth', beamGroup: 'fe7a' },
    { note: 'B4', duration: 'quarter' },
  ],
  [
    { rest: true, duration: 'eighth' },
    { note: 'E4', duration: 'eighth' },
    { note: 'C5', duration: 'eighth', beamGroup: 'fe8a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'fe8a' },
    { note: 'A4', duration: 'quarter' },
  ],
  [
    { rest: true, duration: 'eighth' },
    { note: 'B4', duration: 'eighth' },
    { note: 'C5', duration: 'eighth', beamGroup: 'fe9a' },
    { note: 'D5', duration: 'eighth', beamGroup: 'fe9a' },
    { note: 'E5', duration: 'quarter' },
  ],
  [
    { note: 'G4', duration: 'eighth', beamGroup: 'fe10a' },
    { note: 'F5', duration: 'eighth', beamGroup: 'fe10a' },
    { note: 'E5', duration: 'eighth', beamGroup: 'fe10b' },
    { note: 'D5', duration: 'eighth', beamGroup: 'fe10b' },
    { note: 'F4', duration: 'eighth', beamGroup: 'fe10c' },
    { note: 'E5', duration: 'eighth', beamGroup: 'fe10c' },
  ],
  [
    { note: 'D5', duration: 'eighth', beamGroup: 'fe11a' },
    { note: 'C5', duration: 'eighth', beamGroup: 'fe11a' },
    { note: 'E4', duration: 'eighth', beamGroup: 'fe11b' },
    { note: 'D5', duration: 'eighth', beamGroup: 'fe11b' },
    { note: 'C5', duration: 'eighth', beamGroup: 'fe11c' },
    { note: 'B4', duration: 'eighth', beamGroup: 'fe11c' },
  ],
  [{ note: 'A4', duration: 'dotted-half' }],
];

// 3/4 time · E Minor · Romance Anónimo / Spanish Romance (Traditional — Public Domain)
const ROMANCE_ANONIMO_MEASURES: RawEvent[][] = [
  [
    { note: 'B4', duration: 'eighth', beamGroup: 'ra1a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'ra1a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'ra1a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'ra1b' },
    { note: 'A4', duration: 'eighth', beamGroup: 'ra1b' },
    { note: 'G4', duration: 'eighth', beamGroup: 'ra1b' },
  ],
  [
    { note: 'G4', duration: 'eighth', beamGroup: 'ra2a' },
    { note: 'F#4', duration: 'eighth', beamGroup: 'ra2a' },
    { note: 'E4', duration: 'eighth', beamGroup: 'ra2a' },
    { note: 'E4', duration: 'eighth', beamGroup: 'ra2b' },
    { note: 'G4', duration: 'eighth', beamGroup: 'ra2b' },
    { note: 'B4', duration: 'eighth', beamGroup: 'ra2b' },
  ],
  [
    { note: 'E5', duration: 'eighth', beamGroup: 'ra3a' },
    { note: 'E5', duration: 'eighth', beamGroup: 'ra3a' },
    { note: 'E5', duration: 'eighth', beamGroup: 'ra3a' },
    { note: 'E5', duration: 'eighth', beamGroup: 'ra3b' },
    { note: 'D5', duration: 'eighth', beamGroup: 'ra3b' },
    { note: 'C5', duration: 'eighth', beamGroup: 'ra3b' },
  ],
  [
    { note: 'C5', duration: 'eighth', beamGroup: 'ra4a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'ra4a' },
    { note: 'A4', duration: 'eighth', beamGroup: 'ra4a' },
    { note: 'A4', duration: 'eighth', beamGroup: 'ra4b' },
    { note: 'B4', duration: 'eighth', beamGroup: 'ra4b' },
    { note: 'C5', duration: 'eighth', beamGroup: 'ra4b' },
  ],
  [
    { note: 'D5', duration: 'eighth', beamGroup: 'ra5a' },
    { note: 'C5', duration: 'eighth', beamGroup: 'ra5a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'ra5a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'ra5b' },
    { note: 'A4', duration: 'eighth', beamGroup: 'ra5b' },
    { note: 'G4', duration: 'eighth', beamGroup: 'ra5b' },
  ],
  [
    { note: 'F#4', duration: 'eighth', beamGroup: 'ra6a' },
    { note: 'G4', duration: 'eighth', beamGroup: 'ra6a' },
    { note: 'A4', duration: 'eighth', beamGroup: 'ra6a' },
    { note: 'A4', duration: 'eighth', beamGroup: 'ra6b' },
    { note: 'B4', duration: 'eighth', beamGroup: 'ra6b' },
    { note: 'A4', duration: 'eighth', beamGroup: 'ra6b' },
  ],
  [
    { note: 'G4', duration: 'eighth', beamGroup: 'ra7a' },
    { note: 'F#4', duration: 'eighth', beamGroup: 'ra7a' },
    { note: 'E4', duration: 'eighth', beamGroup: 'ra7a' },
    { note: 'E4', duration: 'eighth', beamGroup: 'ra7b' },
    { note: 'G4', duration: 'eighth', beamGroup: 'ra7b' },
    { note: 'B4', duration: 'eighth', beamGroup: 'ra7b' },
  ],
  [
    { note: 'E5', duration: 'eighth', beamGroup: 'ra8a' },
    { note: 'E5', duration: 'eighth', beamGroup: 'ra8a' },
    { note: 'E5', duration: 'eighth', beamGroup: 'ra8a' },
    { note: 'E5', duration: 'eighth', beamGroup: 'ra8b' },
    { note: 'D5', duration: 'eighth', beamGroup: 'ra8b' },
    { note: 'C5', duration: 'eighth', beamGroup: 'ra8b' },
  ],
  [
    { note: 'B4', duration: 'eighth', beamGroup: 'ra9a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'ra9a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'ra9a' },
    { note: 'C5', duration: 'eighth', beamGroup: 'ra9b' },
    { note: 'B4', duration: 'eighth', beamGroup: 'ra9b' },
    { note: 'A4', duration: 'eighth', beamGroup: 'ra9b' },
  ],
  [
    { note: 'G4', duration: 'eighth', beamGroup: 'ra10a' },
    { note: 'F#4', duration: 'eighth', beamGroup: 'ra10a' },
    { note: 'E4', duration: 'eighth', beamGroup: 'ra10a' },
    { note: 'F#4', duration: 'eighth', beamGroup: 'ra10b' },
    { note: 'G4', duration: 'eighth', beamGroup: 'ra10b' },
    { note: 'A4', duration: 'eighth', beamGroup: 'ra10b' },
  ],
  [
    { note: 'B4', duration: 'eighth', beamGroup: 'ra11a' },
    { note: 'A4', duration: 'eighth', beamGroup: 'ra11a' },
    { note: 'G4', duration: 'eighth', beamGroup: 'ra11a' },
    { note: 'F#4', duration: 'eighth', beamGroup: 'ra11b' },
    { note: 'E4', duration: 'eighth', beamGroup: 'ra11b' },
    { note: 'F#4', duration: 'eighth', beamGroup: 'ra11b' },
  ],
  [{ note: 'E4', duration: 'dotted-half' }],
];

// 6/8 time · A Minor · The House of the Rising Sun (Traditional Folk Ballad — Public Domain)
const HOUSE_RISING_SUN_MEASURES: RawEvent[][] = [
  [
    { note: 'A3', duration: 'eighth', beamGroup: 'hrs1a' },
    { note: 'C4', duration: 'eighth', beamGroup: 'hrs1a' },
    { note: 'E4', duration: 'eighth', beamGroup: 'hrs1a' },
    { note: 'A4', duration: 'eighth', beamGroup: 'hrs1b' },
    { note: 'E4', duration: 'eighth', beamGroup: 'hrs1b' },
    { note: 'C4', duration: 'eighth', beamGroup: 'hrs1b' },
  ],
  [
    { note: 'C4', duration: 'eighth', beamGroup: 'hrs2a' },
    { note: 'E4', duration: 'eighth', beamGroup: 'hrs2a' },
    { note: 'G4', duration: 'eighth', beamGroup: 'hrs2a' },
    { note: 'C5', duration: 'eighth', beamGroup: 'hrs2b' },
    { note: 'G4', duration: 'eighth', beamGroup: 'hrs2b' },
    { note: 'E4', duration: 'eighth', beamGroup: 'hrs2b' },
  ],
  [
    { note: 'D4', duration: 'eighth', beamGroup: 'hrs3a' },
    { note: 'F#4', duration: 'eighth', beamGroup: 'hrs3a' },
    { note: 'A4', duration: 'eighth', beamGroup: 'hrs3a' },
    { note: 'D5', duration: 'eighth', beamGroup: 'hrs3b' },
    { note: 'A4', duration: 'eighth', beamGroup: 'hrs3b' },
    { note: 'F#4', duration: 'eighth', beamGroup: 'hrs3b' },
  ],
  [
    { note: 'F3', duration: 'eighth', beamGroup: 'hrs4a' },
    { note: 'A3', duration: 'eighth', beamGroup: 'hrs4a' },
    { note: 'C4', duration: 'eighth', beamGroup: 'hrs4a' },
    { note: 'F4', duration: 'eighth', beamGroup: 'hrs4b' },
    { note: 'C4', duration: 'eighth', beamGroup: 'hrs4b' },
    { note: 'A3', duration: 'eighth', beamGroup: 'hrs4b' },
  ],
  [
    { note: 'A3', duration: 'eighth', beamGroup: 'hrs5a' },
    { note: 'C4', duration: 'eighth', beamGroup: 'hrs5a' },
    { note: 'E4', duration: 'eighth', beamGroup: 'hrs5a' },
    { note: 'A4', duration: 'eighth', beamGroup: 'hrs5b' },
    { note: 'E4', duration: 'eighth', beamGroup: 'hrs5b' },
    { note: 'C4', duration: 'eighth', beamGroup: 'hrs5b' },
  ],
  [
    { note: 'C4', duration: 'eighth', beamGroup: 'hrs6a' },
    { note: 'E4', duration: 'eighth', beamGroup: 'hrs6a' },
    { note: 'G4', duration: 'eighth', beamGroup: 'hrs6a' },
    { note: 'C5', duration: 'eighth', beamGroup: 'hrs6b' },
    { note: 'G4', duration: 'eighth', beamGroup: 'hrs6b' },
    { note: 'E4', duration: 'eighth', beamGroup: 'hrs6b' },
  ],
  [
    { note: 'E3', duration: 'eighth', beamGroup: 'hrs7a' },
    { note: 'G#4', duration: 'eighth', beamGroup: 'hrs7a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'hrs7a' },
    { note: 'E5', duration: 'eighth', beamGroup: 'hrs7b' },
    { note: 'B4', duration: 'eighth', beamGroup: 'hrs7b' },
    { note: 'G#4', duration: 'eighth', beamGroup: 'hrs7b' },
  ],
  [
    { note: 'E3', duration: 'eighth', beamGroup: 'hrs8a' },
    { note: 'G#4', duration: 'eighth', beamGroup: 'hrs8a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'hrs8a' },
    { note: 'E5', duration: 'eighth', beamGroup: 'hrs8b' },
    { note: 'B4', duration: 'eighth', beamGroup: 'hrs8b' },
    { note: 'G#4', duration: 'eighth', beamGroup: 'hrs8b' },
  ],
  [
    { note: 'A3', duration: 'eighth', beamGroup: 'hrs9a' },
    { note: 'C4', duration: 'eighth', beamGroup: 'hrs9a' },
    { note: 'E4', duration: 'eighth', beamGroup: 'hrs9a' },
    { note: 'A4', duration: 'eighth', beamGroup: 'hrs9b' },
    { note: 'E4', duration: 'eighth', beamGroup: 'hrs9b' },
    { note: 'C4', duration: 'eighth', beamGroup: 'hrs9b' },
  ],
  [
    { note: 'C4', duration: 'eighth', beamGroup: 'hrs10a' },
    { note: 'E4', duration: 'eighth', beamGroup: 'hrs10a' },
    { note: 'G4', duration: 'eighth', beamGroup: 'hrs10a' },
    { note: 'C5', duration: 'eighth', beamGroup: 'hrs10b' },
    { note: 'G4', duration: 'eighth', beamGroup: 'hrs10b' },
    { note: 'E4', duration: 'eighth', beamGroup: 'hrs10b' },
  ],
  [
    { note: 'D4', duration: 'eighth', beamGroup: 'hrs11a' },
    { note: 'F#4', duration: 'eighth', beamGroup: 'hrs11a' },
    { note: 'A4', duration: 'eighth', beamGroup: 'hrs11a' },
    { note: 'D5', duration: 'eighth', beamGroup: 'hrs11b' },
    { note: 'A4', duration: 'eighth', beamGroup: 'hrs11b' },
    { note: 'F#4', duration: 'eighth', beamGroup: 'hrs11b' },
  ],
  [
    { note: 'F3', duration: 'eighth', beamGroup: 'hrs12a' },
    { note: 'A3', duration: 'eighth', beamGroup: 'hrs12a' },
    { note: 'C4', duration: 'eighth', beamGroup: 'hrs12a' },
    { note: 'F4', duration: 'eighth', beamGroup: 'hrs12b' },
    { note: 'C4', duration: 'eighth', beamGroup: 'hrs12b' },
    { note: 'A3', duration: 'eighth', beamGroup: 'hrs12b' },
  ],
  [
    { note: 'A3', duration: 'eighth', beamGroup: 'hrs13a' },
    { note: 'C4', duration: 'eighth', beamGroup: 'hrs13a' },
    { note: 'E4', duration: 'eighth', beamGroup: 'hrs13a' },
    { note: 'A4', duration: 'eighth', beamGroup: 'hrs13b' },
    { note: 'E4', duration: 'eighth', beamGroup: 'hrs13b' },
    { note: 'C4', duration: 'eighth', beamGroup: 'hrs13b' },
  ],
  [
    { note: 'E3', duration: 'eighth', beamGroup: 'hrs14a' },
    { note: 'G#4', duration: 'eighth', beamGroup: 'hrs14a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'hrs14a' },
    { note: 'E5', duration: 'eighth', beamGroup: 'hrs14b' },
    { note: 'B4', duration: 'eighth', beamGroup: 'hrs14b' },
    { note: 'G#4', duration: 'eighth', beamGroup: 'hrs14b' },
  ],
  [
    { note: 'A3', duration: 'eighth', beamGroup: 'hrs15a' },
    { note: 'C4', duration: 'eighth', beamGroup: 'hrs15a' },
    { note: 'E4', duration: 'eighth', beamGroup: 'hrs15a' },
    { note: 'A4', duration: 'eighth', beamGroup: 'hrs15b' },
    { note: 'E4', duration: 'eighth', beamGroup: 'hrs15b' },
    { note: 'C4', duration: 'eighth', beamGroup: 'hrs15b' },
  ],
  [
    { note: 'A3', duration: 'eighth', beamGroup: 'hrs16a' },
    { note: 'C4', duration: 'eighth', beamGroup: 'hrs16a' },
    { note: 'E4', duration: 'eighth', beamGroup: 'hrs16a' },
    { note: 'A4', duration: 'dotted-quarter' },
  ],
];

// 6/8 time · A Minor · Moonlight Sonata (Op. 27, No. 2 — Beethoven, 1801, Public Domain)
const MOONLIGHT_SONATA_MEASURES: RawEvent[][] = [
  [
    { note: 'A3', duration: 'eighth', beamGroup: 'ms1a' },
    { note: 'C4', duration: 'eighth', beamGroup: 'ms1a' },
    { note: 'E4', duration: 'eighth', beamGroup: 'ms1a' },
    { note: 'A3', duration: 'eighth', beamGroup: 'ms1b' },
    { note: 'C4', duration: 'eighth', beamGroup: 'ms1b' },
    { note: 'E4', duration: 'eighth', beamGroup: 'ms1b' },
  ],
  [
    { note: 'G3', duration: 'eighth', beamGroup: 'ms2a' },
    { note: 'C4', duration: 'eighth', beamGroup: 'ms2a' },
    { note: 'E4', duration: 'eighth', beamGroup: 'ms2a' },
    { note: 'G3', duration: 'eighth', beamGroup: 'ms2b' },
    { note: 'C4', duration: 'eighth', beamGroup: 'ms2b' },
    { note: 'E4', duration: 'eighth', beamGroup: 'ms2b' },
  ],
  [
    { note: 'F3', duration: 'eighth', beamGroup: 'ms3a' },
    { note: 'A3', duration: 'eighth', beamGroup: 'ms3a' },
    { note: 'C4', duration: 'eighth', beamGroup: 'ms3a' },
    { note: 'F3', duration: 'eighth', beamGroup: 'ms3b' },
    { note: 'A3', duration: 'eighth', beamGroup: 'ms3b' },
    { note: 'C4', duration: 'eighth', beamGroup: 'ms3b' },
  ],
  [
    { note: 'E3', duration: 'eighth', beamGroup: 'ms4a' },
    { note: 'G#4', duration: 'eighth', beamGroup: 'ms4a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'ms4a' },
    { note: 'E3', duration: 'eighth', beamGroup: 'ms4b' },
    { note: 'G#4', duration: 'eighth', beamGroup: 'ms4b' },
    { note: 'B4', duration: 'eighth', beamGroup: 'ms4b' },
  ],
  [
    { note: 'A3', duration: 'eighth', beamGroup: 'ms5a' },
    { note: 'C4', duration: 'eighth', beamGroup: 'ms5a' },
    { note: 'E4', duration: 'eighth', beamGroup: 'ms5a' },
    { note: 'E5', duration: 'quarter' },
    { note: 'E5', duration: 'eighth' },
  ],
  [
    { note: 'A3', duration: 'eighth', beamGroup: 'ms6a' },
    { note: 'C4', duration: 'eighth', beamGroup: 'ms6a' },
    { note: 'E4', duration: 'eighth', beamGroup: 'ms6a' },
    { note: 'E5', duration: 'dotted-quarter' },
  ],
  [
    { note: 'F3', duration: 'eighth', beamGroup: 'ms7a' },
    { note: 'A3', duration: 'eighth', beamGroup: 'ms7a' },
    { note: 'C4', duration: 'eighth', beamGroup: 'ms7a' },
    { note: 'F5', duration: 'quarter' },
    { note: 'F5', duration: 'eighth' },
  ],
  [
    { note: 'E3', duration: 'eighth', beamGroup: 'ms8a' },
    { note: 'G#4', duration: 'eighth', beamGroup: 'ms8a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'ms8a' },
    { note: 'E5', duration: 'dotted-quarter' },
  ],
  [
    { note: 'A3', duration: 'eighth', beamGroup: 'ms9a' },
    { note: 'C4', duration: 'eighth', beamGroup: 'ms9a' },
    { note: 'E4', duration: 'eighth', beamGroup: 'ms9a' },
    { note: 'D5', duration: 'quarter' },
    { note: 'C5', duration: 'eighth' },
  ],
  [
    { note: 'G3', duration: 'eighth', beamGroup: 'ms10a' },
    { note: 'B3', duration: 'eighth', beamGroup: 'ms10a' },
    { note: 'D4', duration: 'eighth', beamGroup: 'ms10a' },
    { note: 'B4', duration: 'quarter' },
    { note: 'C5', duration: 'eighth' },
  ],
  [
    { note: 'E3', duration: 'eighth', beamGroup: 'ms11a' },
    { note: 'G#4', duration: 'eighth', beamGroup: 'ms11a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'ms11a' },
    { note: 'B4', duration: 'quarter' },
    { note: 'G#4', duration: 'eighth' },
  ],
  [
    { note: 'A3', duration: 'eighth', beamGroup: 'ms12a' },
    { note: 'C4', duration: 'eighth', beamGroup: 'ms12a' },
    { note: 'E4', duration: 'eighth', beamGroup: 'ms12a' },
    { note: 'A4', duration: 'dotted-quarter' },
  ],
];

// 4/4 time · A Minor · Turkish March / Rondo Alla Turca (Mozart, 1783 — Public Domain)
const TURKISH_MARCH_MEASURES: RawEvent[][] = [
  [
    { note: 'B4', duration: 'eighth', beamGroup: 'tm1a' },
    { note: 'A4', duration: 'eighth', beamGroup: 'tm1a' },
    { note: 'G#4', duration: 'eighth', beamGroup: 'tm1b' },
    { note: 'A4', duration: 'eighth', beamGroup: 'tm1b' },
    { note: 'C5', duration: 'half' },
  ],
  [
    { note: 'D5', duration: 'eighth', beamGroup: 'tm2a' },
    { note: 'C5', duration: 'eighth', beamGroup: 'tm2a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'tm2b' },
    { note: 'C5', duration: 'eighth', beamGroup: 'tm2b' },
    { note: 'E5', duration: 'half' },
  ],
  [
    { note: 'F5', duration: 'eighth', beamGroup: 'tm3a' },
    { note: 'E5', duration: 'eighth', beamGroup: 'tm3a' },
    { note: 'D#5', duration: 'eighth', beamGroup: 'tm3b' },
    { note: 'E5', duration: 'eighth', beamGroup: 'tm3b' },
    { note: 'B4', duration: 'eighth', beamGroup: 'tm3c' },
    { note: 'A4', duration: 'eighth', beamGroup: 'tm3c' },
    { note: 'G#4', duration: 'eighth', beamGroup: 'tm3d' },
    { note: 'A4', duration: 'eighth', beamGroup: 'tm3d' },
  ],
  [
    { note: 'B4', duration: 'eighth', beamGroup: 'tm4a' },
    { note: 'A4', duration: 'eighth', beamGroup: 'tm4a' },
    { note: 'G#4', duration: 'eighth', beamGroup: 'tm4b' },
    { note: 'A4', duration: 'eighth', beamGroup: 'tm4b' },
    { note: 'C5', duration: 'half' },
  ],
  [
    { note: 'A4', duration: 'eighth', beamGroup: 'tm5a' },
    { note: 'C5', duration: 'eighth', beamGroup: 'tm5a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'tm5b' },
    { note: 'A4', duration: 'eighth', beamGroup: 'tm5b' },
    { note: 'G4', duration: 'eighth', beamGroup: 'tm5c' },
    { note: 'A4', duration: 'eighth', beamGroup: 'tm5c' },
    { note: 'B4', duration: 'eighth', beamGroup: 'tm5d' },
    { note: 'A4', duration: 'eighth', beamGroup: 'tm5d' },
  ],
  [
    { note: 'G4', duration: 'eighth', beamGroup: 'tm6a' },
    { note: 'A4', duration: 'eighth', beamGroup: 'tm6a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'tm6b' },
    { note: 'A4', duration: 'eighth', beamGroup: 'tm6b' },
    { note: 'G4', duration: 'eighth', beamGroup: 'tm6c' },
    { note: 'F#4', duration: 'eighth', beamGroup: 'tm6c' },
    { note: 'E4', duration: 'quarter' },
  ],
  [
    { note: 'E5', duration: 'eighth', beamGroup: 'tm7a' },
    { note: 'F5', duration: 'eighth', beamGroup: 'tm7a' },
    { note: 'G5', duration: 'eighth', beamGroup: 'tm7b' },
    { note: 'G5', duration: 'eighth', beamGroup: 'tm7b' },
    { note: 'A5', duration: 'eighth', beamGroup: 'tm7c' },
    { note: 'G5', duration: 'eighth', beamGroup: 'tm7c' },
    { note: 'F5', duration: 'eighth', beamGroup: 'tm7d' },
    { note: 'E5', duration: 'eighth', beamGroup: 'tm7d' },
  ],
  [
    { note: 'D5', duration: 'half' },
    { note: 'E5', duration: 'eighth', beamGroup: 'tm8a' },
    { note: 'F5', duration: 'eighth', beamGroup: 'tm8a' },
    { note: 'G5', duration: 'quarter' },
  ],
  [
    { note: 'C5', duration: 'eighth', beamGroup: 'tm9a' },
    { note: 'D5', duration: 'eighth', beamGroup: 'tm9a' },
    { note: 'E5', duration: 'eighth', beamGroup: 'tm9b' },
    { note: 'E5', duration: 'eighth', beamGroup: 'tm9b' },
    { note: 'F5', duration: 'eighth', beamGroup: 'tm9c' },
    { note: 'E5', duration: 'eighth', beamGroup: 'tm9c' },
    { note: 'D5', duration: 'eighth', beamGroup: 'tm9d' },
    { note: 'C5', duration: 'eighth', beamGroup: 'tm9d' },
  ],
  [
    { note: 'B4', duration: 'half' },
    { note: 'B4', duration: 'eighth', beamGroup: 'tm10a' },
    { note: 'A4', duration: 'eighth', beamGroup: 'tm10a' },
    { note: 'G#4', duration: 'eighth', beamGroup: 'tm10b' },
    { note: 'A4', duration: 'eighth', beamGroup: 'tm10b' },
  ],
  [
    { note: 'C5', duration: 'quarter' },
    { note: 'D5', duration: 'eighth', beamGroup: 'tm11a' },
    { note: 'C5', duration: 'eighth', beamGroup: 'tm11a' },
    { note: 'B4', duration: 'quarter' },
    { note: 'A4', duration: 'eighth', beamGroup: 'tm11b' },
    { note: 'G#4', duration: 'eighth', beamGroup: 'tm11b' },
  ],
  [{ note: 'A4', duration: 'whole' }],
];

// 3/4 time · A Minor · Scarborough Fair (Traditional English Ballad — Public Domain)
const SCARBOROUGH_FAIR_MEASURES: RawEvent[][] = [
  [
    { note: 'A4', duration: 'half' },
    { note: 'A4', duration: 'quarter' },
  ],
  [
    { note: 'E5', duration: 'half' },
    { note: 'E5', duration: 'quarter' },
  ],
  [
    { note: 'B4', duration: 'dotted-quarter' },
    { note: 'C5', duration: 'eighth' },
    { note: 'B4', duration: 'quarter' },
  ],
  [{ note: 'A4', duration: 'dotted-half' }],
  [
    { rest: true, duration: 'quarter' },
    { note: 'E5', duration: 'quarter' },
    { note: 'G5', duration: 'quarter' },
  ],
  [
    { note: 'A5', duration: 'half' },
    { note: 'G5', duration: 'quarter' },
  ],
  [
    { note: 'F#5', duration: 'quarter' },
    { note: 'D5', duration: 'quarter' },
    { note: 'E5', duration: 'quarter' },
  ],
  [{ note: 'E5', duration: 'dotted-half' }],
  [
    { note: 'A5', duration: 'half' },
    { note: 'A5', duration: 'quarter' },
  ],
  [
    { note: 'G5', duration: 'half' },
    { note: 'E5', duration: 'quarter' },
  ],
  [
    { note: 'F#5', duration: 'quarter' },
    { note: 'E5', duration: 'quarter' },
    { note: 'D5', duration: 'quarter' },
  ],
  [{ note: 'B4', duration: 'dotted-half' }],
  [
    { rest: true, duration: 'quarter' },
    { note: 'E5', duration: 'quarter' },
    { note: 'D5', duration: 'quarter' },
  ],
  [
    { note: 'C5', duration: 'half' },
    { note: 'B4', duration: 'quarter' },
  ],
  [
    { note: 'G4', duration: 'quarter' },
    { note: 'A4', duration: 'quarter' },
    { note: 'B4', duration: 'quarter' },
  ],
  [{ note: 'A4', duration: 'dotted-half' }],
];

// 4/4 time · A Minor · Bella Ciao (Traditional Italian Folk Song — Public Domain)
const BELLA_CIAO_MEASURES: RawEvent[][] = [
  [
    { rest: true, duration: 'half' },
    { note: 'E4', duration: 'eighth', beamGroup: 'bc1a' },
    { note: 'A4', duration: 'eighth', beamGroup: 'bc1a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'bc1b' },
    { note: 'C5', duration: 'eighth', beamGroup: 'bc1b' },
  ],
  [
    { note: 'A4', duration: 'half' },
    { note: 'E4', duration: 'eighth', beamGroup: 'bc2a' },
    { note: 'A4', duration: 'eighth', beamGroup: 'bc2a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'bc2b' },
    { note: 'C5', duration: 'eighth', beamGroup: 'bc2b' },
  ],
  [
    { note: 'A4', duration: 'half' },
    { note: 'E4', duration: 'eighth', beamGroup: 'bc3a' },
    { note: 'A4', duration: 'eighth', beamGroup: 'bc3a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'bc3b' },
    { note: 'C5', duration: 'eighth', beamGroup: 'bc3b' },
  ],
  [
    { note: 'C5', duration: 'eighth', beamGroup: 'bc4a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'bc4a' },
    { note: 'A4', duration: 'eighth', beamGroup: 'bc4b' },
    { note: 'C5', duration: 'eighth', beamGroup: 'bc4b' },
    { note: 'B4', duration: 'eighth', beamGroup: 'bc4c' },
    { note: 'A4', duration: 'eighth', beamGroup: 'bc4c' },
    { note: 'E5', duration: 'quarter' },
  ],
  [
    { note: 'E5', duration: 'quarter' },
    { note: 'E5', duration: 'quarter' },
    { note: 'D5', duration: 'eighth', beamGroup: 'bc5a' },
    { note: 'E5', duration: 'eighth', beamGroup: 'bc5a' },
    { note: 'F5', duration: 'quarter' },
  ],
  [
    { note: 'F5', duration: 'half' },
    { note: 'F5', duration: 'eighth', beamGroup: 'bc6a' },
    { note: 'E5', duration: 'eighth', beamGroup: 'bc6a' },
    { note: 'D5', duration: 'eighth', beamGroup: 'bc6b' },
    { note: 'F5', duration: 'eighth', beamGroup: 'bc6b' },
  ],
  [
    { note: 'E5', duration: 'half' },
    { note: 'E5', duration: 'eighth', beamGroup: 'bc7a' },
    { note: 'D5', duration: 'eighth', beamGroup: 'bc7a' },
    { note: 'C5', duration: 'eighth', beamGroup: 'bc7b' },
    { note: 'B4', duration: 'eighth', beamGroup: 'bc7b' },
  ],
  [
    { note: 'E5', duration: 'quarter' },
    { note: 'B4', duration: 'quarter' },
    { note: 'C5', duration: 'quarter' },
    { note: 'B4', duration: 'quarter' },
  ],
  [
    { note: 'A4', duration: 'half' },
    { note: 'E4', duration: 'eighth', beamGroup: 'bc9a' },
    { note: 'A4', duration: 'eighth', beamGroup: 'bc9a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'bc9b' },
    { note: 'C5', duration: 'eighth', beamGroup: 'bc9b' },
  ],
  [
    { note: 'C5', duration: 'eighth', beamGroup: 'bc10a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'bc10a' },
    { note: 'A4', duration: 'eighth', beamGroup: 'bc10b' },
    { note: 'C5', duration: 'eighth', beamGroup: 'bc10b' },
    { note: 'B4', duration: 'eighth', beamGroup: 'bc10c' },
    { note: 'A4', duration: 'eighth', beamGroup: 'bc10c' },
    { note: 'E5', duration: 'quarter' },
  ],
  [
    { note: 'E5', duration: 'quarter' },
    { note: 'B4', duration: 'quarter' },
    { note: 'C5', duration: 'quarter' },
    { note: 'B4', duration: 'quarter' },
  ],
  [{ note: 'A4', duration: 'whole' }],
];

// 3/4 time · A Minor · Greensleeves (Traditional English Ballad — Public Domain)
const GREENSLEEVES_MEASURES: RawEvent[][] = [
  [
    { rest: true, duration: 'half' },
    { note: 'A4', duration: 'quarter' },
  ],
  [
    { note: 'C5', duration: 'half' },
    { note: 'D5', duration: 'quarter' },
  ],
  [
    { note: 'E5', duration: 'dotted-quarter' },
    { note: 'F5', duration: 'eighth' },
    { note: 'E5', duration: 'quarter' },
  ],
  [
    { note: 'D5', duration: 'half' },
    { note: 'B4', duration: 'quarter' },
  ],
  [
    { note: 'G4', duration: 'dotted-quarter' },
    { note: 'A4', duration: 'eighth' },
    { note: 'B4', duration: 'quarter' },
  ],
  [
    { note: 'C5', duration: 'half' },
    { note: 'A4', duration: 'quarter' },
  ],
  [
    { note: 'A4', duration: 'dotted-quarter' },
    { note: 'G#4', duration: 'eighth' },
    { note: 'A4', duration: 'quarter' },
  ],
  [
    { note: 'B4', duration: 'half' },
    { note: 'G#4', duration: 'quarter' },
  ],
  [
    { note: 'E4', duration: 'half' },
    { note: 'A4', duration: 'quarter' },
  ],
  [
    { note: 'C5', duration: 'half' },
    { note: 'D5', duration: 'quarter' },
  ],
  [
    { note: 'E5', duration: 'dotted-quarter' },
    { note: 'F5', duration: 'eighth' },
    { note: 'E5', duration: 'quarter' },
  ],
  [
    { note: 'D5', duration: 'half' },
    { note: 'B4', duration: 'quarter' },
  ],
  [
    { note: 'G4', duration: 'dotted-quarter' },
    { note: 'A4', duration: 'eighth' },
    { note: 'B4', duration: 'quarter' },
  ],
  [
    { note: 'C5', duration: 'dotted-quarter' },
    { note: 'B4', duration: 'eighth' },
    { note: 'A4', duration: 'quarter' },
  ],
  [
    { note: 'G#4', duration: 'dotted-quarter' },
    { note: 'F#4', duration: 'eighth' },
    { note: 'G#4', duration: 'quarter' },
  ],
  [{ note: 'A4', duration: 'dotted-half' }],
];

// 4/4 time · D Major · Canon in D (Johann Pachelbel, c. 1680 — Public Domain)
const CANON_IN_D_MEASURES: RawEvent[][] = [
  [
    { note: 'F#5', duration: 'half' },
    { note: 'E5', duration: 'half' },
  ],
  [
    { note: 'D5', duration: 'half' },
    { note: 'C#5', duration: 'half' },
  ],
  [
    { note: 'B4', duration: 'half' },
    { note: 'A4', duration: 'half' },
  ],
  [
    { note: 'B4', duration: 'half' },
    { note: 'C#5', duration: 'half' },
  ],
  [
    { note: 'D5', duration: 'quarter' },
    { note: 'F#5', duration: 'quarter' },
    { note: 'A5', duration: 'quarter' },
    { note: 'G5', duration: 'quarter' },
  ],
  [
    { note: 'F#5', duration: 'quarter' },
    { note: 'D5', duration: 'quarter' },
    { note: 'F#5', duration: 'quarter' },
    { note: 'E5', duration: 'quarter' },
  ],
  [
    { note: 'D5', duration: 'quarter' },
    { note: 'B4', duration: 'quarter' },
    { note: 'D5', duration: 'quarter' },
    { note: 'A4', duration: 'quarter' },
  ],
  [
    { note: 'B4', duration: 'quarter' },
    { note: 'D5', duration: 'quarter' },
    { note: 'E5', duration: 'quarter' },
    { note: 'C#5', duration: 'quarter' },
  ],
  [
    { note: 'F#5', duration: 'eighth', beamGroup: 'cd9a' },
    { note: 'E5', duration: 'eighth', beamGroup: 'cd9a' },
    { note: 'F#5', duration: 'eighth', beamGroup: 'cd9b' },
    { note: 'D5', duration: 'eighth', beamGroup: 'cd9b' },
    { note: 'E5', duration: 'quarter' },
    { note: 'C#5', duration: 'quarter' },
  ],
  [
    { note: 'D5', duration: 'eighth', beamGroup: 'cd10a' },
    { note: 'C#5', duration: 'eighth', beamGroup: 'cd10a' },
    { note: 'D5', duration: 'eighth', beamGroup: 'cd10b' },
    { note: 'B4', duration: 'eighth', beamGroup: 'cd10b' },
    { note: 'C#5', duration: 'quarter' },
    { note: 'A4', duration: 'quarter' },
  ],
  [
    { note: 'B4', duration: 'quarter' },
    { note: 'A4', duration: 'quarter' },
    { note: 'B4', duration: 'quarter' },
    { note: 'C#5', duration: 'quarter' },
  ],
  [{ note: 'D5', duration: 'whole' }],
];

// 3/4 time · G Major · Minuet in G (BWV Anh. 114, Petzold / J.S. Bach, 1725 — Public Domain)
const MINUET_IN_G_MEASURES: RawEvent[][] = [
  [
    { note: 'D5', duration: 'quarter' },
    { note: 'G4', duration: 'eighth', beamGroup: 'mg1a' },
    { note: 'A4', duration: 'eighth', beamGroup: 'mg1a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'mg1b' },
    { note: 'C5', duration: 'eighth', beamGroup: 'mg1b' },
  ],
  [
    { note: 'D5', duration: 'quarter' },
    { note: 'G4', duration: 'quarter' },
    { note: 'G4', duration: 'quarter' },
  ],
  [
    { note: 'E5', duration: 'quarter' },
    { note: 'C5', duration: 'eighth', beamGroup: 'mg3a' },
    { note: 'D5', duration: 'eighth', beamGroup: 'mg3a' },
    { note: 'E5', duration: 'eighth', beamGroup: 'mg3b' },
    { note: 'F#5', duration: 'eighth', beamGroup: 'mg3b' },
  ],
  [
    { note: 'G5', duration: 'quarter' },
    { note: 'G4', duration: 'quarter' },
    { note: 'G4', duration: 'quarter' },
  ],
  [
    { note: 'C5', duration: 'quarter' },
    { note: 'D5', duration: 'eighth', beamGroup: 'mg5a' },
    { note: 'C5', duration: 'eighth', beamGroup: 'mg5a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'mg5b' },
    { note: 'A4', duration: 'eighth', beamGroup: 'mg5b' },
  ],
  [
    { note: 'B4', duration: 'quarter' },
    { note: 'C5', duration: 'eighth', beamGroup: 'mg6a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'mg6a' },
    { note: 'A4', duration: 'eighth', beamGroup: 'mg6b' },
    { note: 'G4', duration: 'eighth', beamGroup: 'mg6b' },
  ],
  [
    { note: 'F#4', duration: 'quarter' },
    { note: 'G4', duration: 'eighth', beamGroup: 'mg7a' },
    { note: 'A4', duration: 'eighth', beamGroup: 'mg7a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'mg7b' },
    { note: 'G4', duration: 'eighth', beamGroup: 'mg7b' },
  ],
  [{ note: 'A4', duration: 'dotted-half' }],
  [
    { note: 'D5', duration: 'quarter' },
    { note: 'G4', duration: 'eighth', beamGroup: 'mg9a' },
    { note: 'A4', duration: 'eighth', beamGroup: 'mg9a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'mg9b' },
    { note: 'C5', duration: 'eighth', beamGroup: 'mg9b' },
  ],
  [
    { note: 'D5', duration: 'quarter' },
    { note: 'G4', duration: 'quarter' },
    { note: 'G4', duration: 'quarter' },
  ],
  [
    { note: 'E5', duration: 'quarter' },
    { note: 'C5', duration: 'eighth', beamGroup: 'mg11a' },
    { note: 'D5', duration: 'eighth', beamGroup: 'mg11a' },
    { note: 'E5', duration: 'eighth', beamGroup: 'mg11b' },
    { note: 'F#5', duration: 'eighth', beamGroup: 'mg11b' },
  ],
  [
    { note: 'G5', duration: 'quarter' },
    { note: 'G4', duration: 'quarter' },
    { note: 'G4', duration: 'quarter' },
  ],
  [
    { note: 'C5', duration: 'quarter' },
    { note: 'D5', duration: 'eighth', beamGroup: 'mg13a' },
    { note: 'C5', duration: 'eighth', beamGroup: 'mg13a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'mg13b' },
    { note: 'A4', duration: 'eighth', beamGroup: 'mg13b' },
  ],
  [
    { note: 'B4', duration: 'quarter' },
    { note: 'C5', duration: 'eighth', beamGroup: 'mg14a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'mg14a' },
    { note: 'A4', duration: 'eighth', beamGroup: 'mg14b' },
    { note: 'G4', duration: 'eighth', beamGroup: 'mg14b' },
  ],
  [
    { note: 'A4', duration: 'quarter' },
    { note: 'B4', duration: 'eighth', beamGroup: 'mg15a' },
    { note: 'A4', duration: 'eighth', beamGroup: 'mg15a' },
    { note: 'G4', duration: 'eighth', beamGroup: 'mg15b' },
    { note: 'F#4', duration: 'eighth', beamGroup: 'mg15b' },
  ],
  [{ note: 'G4', duration: 'dotted-half' }],
];

// 3/4 time · G Major · Amazing Grace (Traditional Hymn, 1779 — Public Domain)
const AMAZING_GRACE_MEASURES: RawEvent[][] = [
  [
    { rest: true, duration: 'half' },
    { note: 'D4', duration: 'quarter', lyric: 'A-' },
  ],
  [
    { note: 'G4', duration: 'half', lyric: 'maz-' },
    { note: 'B4', duration: 'eighth', lyric: 'ing', beamGroup: 'ag2a' },
    { note: 'G4', duration: 'eighth', beamGroup: 'ag2a' },
  ],
  [
    { note: 'B4', duration: 'half', lyric: 'grace,' },
    { note: 'A4', duration: 'quarter', lyric: 'how' },
  ],
  [
    { note: 'G4', duration: 'half', lyric: 'sweet' },
    { note: 'E4', duration: 'quarter', lyric: 'the' },
  ],
  [
    { note: 'D4', duration: 'half', lyric: 'sound,' },
    { note: 'D4', duration: 'quarter', lyric: 'That' },
  ],
  [
    { note: 'G4', duration: 'half', lyric: 'saved' },
    { note: 'B4', duration: 'eighth', lyric: 'a', beamGroup: 'ag6a' },
    { note: 'G4', duration: 'eighth', beamGroup: 'ag6a' },
  ],
  [
    { note: 'B4', duration: 'half', lyric: 'wretch' },
    { note: 'A4', duration: 'quarter', lyric: 'like' },
  ],
  [{ note: 'D5', duration: 'dotted-half', lyric: 'me!' }],
  [
    { rest: true, duration: 'half' },
    { note: 'B4', duration: 'quarter', lyric: 'I' },
  ],
  [
    { note: 'D5', duration: 'half', lyric: 'once' },
    { note: 'B4', duration: 'eighth', lyric: 'was', beamGroup: 'ag10a' },
    { note: 'G4', duration: 'eighth', beamGroup: 'ag10a' },
  ],
  [
    { note: 'B4', duration: 'half', lyric: 'lost,' },
    { note: 'A4', duration: 'quarter', lyric: 'but' },
  ],
  [
    { note: 'G4', duration: 'half', lyric: 'now' },
    { note: 'E4', duration: 'quarter', lyric: 'am' },
  ],
  [
    { note: 'D4', duration: 'half', lyric: 'found,' },
    { note: 'D4', duration: 'quarter', lyric: 'Was' },
  ],
  [
    { note: 'G4', duration: 'half', lyric: 'blind,' },
    { note: 'B4', duration: 'eighth', lyric: 'but', beamGroup: 'ag14a' },
    { note: 'G4', duration: 'eighth', beamGroup: 'ag14a' },
  ],
  [
    { note: 'B4', duration: 'half', lyric: 'now' },
    { note: 'A4', duration: 'quarter', lyric: 'I' },
  ],
  [{ note: 'G4', duration: 'dotted-half', lyric: 'see.' }],
];

// 4/4 time · C Major · Twinkle, Twinkle, Little Star (Traditional — Public Domain)
const TWINKLE_MEASURES: RawEvent[][] = [
  [
    { note: 'C4', duration: 'quarter', lyric: 'Twin-' },
    { note: 'C4', duration: 'quarter', lyric: 'kle,' },
    { note: 'G4', duration: 'quarter', lyric: 'twin-' },
    { note: 'G4', duration: 'quarter', lyric: 'kle,' },
  ],
  [
    { note: 'A4', duration: 'quarter', lyric: 'lit-' },
    { note: 'A4', duration: 'quarter', lyric: 'tle' },
    { note: 'G4', duration: 'half', lyric: 'star,' },
  ],
  [
    { note: 'F4', duration: 'quarter', lyric: 'How' },
    { note: 'F4', duration: 'quarter', lyric: 'I' },
    { note: 'E4', duration: 'quarter', lyric: 'won-' },
    { note: 'E4', duration: 'quarter', lyric: 'der' },
  ],
  [
    { note: 'D4', duration: 'quarter', lyric: 'what' },
    { note: 'D4', duration: 'quarter', lyric: 'you' },
    { note: 'C4', duration: 'half', lyric: 'are!' },
  ],
  [
    { note: 'G4', duration: 'quarter', lyric: 'Up' },
    { note: 'G4', duration: 'quarter', lyric: 'a-' },
    { note: 'F4', duration: 'quarter', lyric: 'bove' },
    { note: 'F4', duration: 'quarter', lyric: 'the' },
  ],
  [
    { note: 'E4', duration: 'quarter', lyric: 'world' },
    { note: 'E4', duration: 'quarter', lyric: 'so' },
    { note: 'D4', duration: 'half', lyric: 'high,' },
  ],
  [
    { note: 'G4', duration: 'quarter', lyric: 'Like' },
    { note: 'G4', duration: 'quarter', lyric: 'a' },
    { note: 'F4', duration: 'quarter', lyric: 'dia-' },
    { note: 'F4', duration: 'quarter', lyric: 'mond' },
  ],
  [
    { note: 'E4', duration: 'quarter', lyric: 'in' },
    { note: 'E4', duration: 'quarter', lyric: 'the' },
    { note: 'D4', duration: 'half', lyric: 'sky.' },
  ],
  [
    { note: 'C4', duration: 'quarter', lyric: 'Twin-' },
    { note: 'C4', duration: 'quarter', lyric: 'kle,' },
    { note: 'G4', duration: 'quarter', lyric: 'twin-' },
    { note: 'G4', duration: 'quarter', lyric: 'kle,' },
  ],
  [
    { note: 'A4', duration: 'quarter', lyric: 'lit-' },
    { note: 'A4', duration: 'quarter', lyric: 'tle' },
    { note: 'G4', duration: 'half', lyric: 'star,' },
  ],
  [
    { note: 'F4', duration: 'quarter', lyric: 'How' },
    { note: 'F4', duration: 'quarter', lyric: 'I' },
    { note: 'E4', duration: 'quarter', lyric: 'won-' },
    { note: 'E4', duration: 'quarter', lyric: 'der' },
  ],
  [
    { note: 'D4', duration: 'quarter', lyric: 'what' },
    { note: 'D4', duration: 'quarter', lyric: 'you' },
    { note: 'C4', duration: 'half', lyric: 'are!' },
  ],
];

// 4/4 time · C Major · Frère Jacques (Traditional French — Public Domain)
const FRERE_JACQUES_MEASURES: RawEvent[][] = [
  [
    { note: 'C4', duration: 'quarter', lyric: 'Frè-' },
    { note: 'D4', duration: 'quarter', lyric: 're' },
    { note: 'E4', duration: 'quarter', lyric: 'Jac-' },
    { note: 'C4', duration: 'quarter', lyric: 'ques,' },
  ],
  [
    { note: 'C4', duration: 'quarter', lyric: 'frè-' },
    { note: 'D4', duration: 'quarter', lyric: 're' },
    { note: 'E4', duration: 'quarter', lyric: 'Jac-' },
    { note: 'C4', duration: 'quarter', lyric: 'ques,' },
  ],
  [
    { note: 'E4', duration: 'quarter', lyric: 'Dor-' },
    { note: 'F4', duration: 'quarter', lyric: 'mez-' },
    { note: 'G4', duration: 'half', lyric: 'vous?' },
  ],
  [
    { note: 'E4', duration: 'quarter', lyric: 'Dor-' },
    { note: 'F4', duration: 'quarter', lyric: 'mez-' },
    { note: 'G4', duration: 'half', lyric: 'vous?' },
  ],
  [
    { note: 'G4', duration: 'eighth', lyric: 'Son-', beamGroup: 'fj5a' },
    { note: 'A4', duration: 'eighth', lyric: 'nez', beamGroup: 'fj5a' },
    { note: 'G4', duration: 'eighth', lyric: 'les', beamGroup: 'fj5b' },
    { note: 'F4', duration: 'eighth', lyric: 'ma-', beamGroup: 'fj5b' },
    { note: 'E4', duration: 'quarter', lyric: 'ti-' },
    { note: 'C4', duration: 'quarter', lyric: 'nes,' },
  ],
  [
    { note: 'G4', duration: 'eighth', lyric: 'son-', beamGroup: 'fj6a' },
    { note: 'A4', duration: 'eighth', lyric: 'nez', beamGroup: 'fj6a' },
    { note: 'G4', duration: 'eighth', lyric: 'les', beamGroup: 'fj6b' },
    { note: 'F4', duration: 'eighth', lyric: 'ma-', beamGroup: 'fj6b' },
    { note: 'E4', duration: 'quarter', lyric: 'ti-' },
    { note: 'C4', duration: 'quarter', lyric: 'nes,' },
  ],
  [
    { note: 'C4', duration: 'quarter', lyric: 'Din,' },
    { note: 'G3', duration: 'quarter', lyric: 'dan,' },
    { note: 'C4', duration: 'half', lyric: 'don!' },
  ],
  [
    { note: 'C4', duration: 'quarter', lyric: 'Din,' },
    { note: 'G3', duration: 'quarter', lyric: 'dan,' },
    { note: 'C4', duration: 'half', lyric: 'don!' },
  ],
];

// 4/4 time · C Major · Aura Lee (George R. Poulton, 1861 — Public Domain)
const AURA_LEE_MEASURES: RawEvent[][] = [
  [
    { note: 'G4', duration: 'quarter', lyric: 'As' },
    { note: 'C5', duration: 'quarter', lyric: 'the' },
    { note: 'B4', duration: 'quarter', lyric: 'black-' },
    { note: 'C5', duration: 'quarter', lyric: 'bird' },
  ],
  [
    { note: 'D5', duration: 'quarter', lyric: 'in' },
    { note: 'A4', duration: 'quarter', lyric: 'the' },
    { note: 'D5', duration: 'half', lyric: 'spring,' },
  ],
  [
    { note: 'C5', duration: 'quarter', lyric: "'Neath" },
    { note: 'B4', duration: 'quarter', lyric: 'the' },
    { note: 'A4', duration: 'quarter', lyric: 'wil-' },
    { note: 'B4', duration: 'quarter', lyric: 'low' },
  ],
  [{ note: 'C5', duration: 'whole', lyric: 'tree,' }],
  [
    { note: 'G4', duration: 'quarter', lyric: 'Sat' },
    { note: 'C5', duration: 'quarter', lyric: 'and' },
    { note: 'B4', duration: 'quarter', lyric: 'piped' },
    { note: 'C5', duration: 'quarter', lyric: 'I' },
  ],
  [
    { note: 'D5', duration: 'quarter', lyric: 'heard' },
    { note: 'A4', duration: 'quarter', lyric: 'him' },
    { note: 'D5', duration: 'half', lyric: 'sing,' },
  ],
  [
    { note: 'C5', duration: 'quarter', lyric: 'Sing-' },
    { note: 'B4', duration: 'quarter', lyric: 'ing' },
    { note: 'A4', duration: 'quarter', lyric: 'Au-' },
    { note: 'B4', duration: 'quarter', lyric: 'ra' },
  ],
  [{ note: 'C5', duration: 'whole', lyric: 'Lee.' }],
];

// 4/4 time · C Major · Scale warm-up (Traditional Study — Public Domain)
const C_MAJOR_SCALE_MEASURES: RawEvent[][] = [
  [
    { note: 'C4', duration: 'quarter' },
    { note: 'D4', duration: 'quarter' },
    { note: 'E4', duration: 'quarter' },
    { note: 'F4', duration: 'quarter' },
  ],
  [
    { note: 'G4', duration: 'quarter' },
    { note: 'A4', duration: 'quarter' },
    { note: 'B4', duration: 'quarter' },
    { note: 'C5', duration: 'quarter' },
  ],
  [
    { note: 'D5', duration: 'quarter' },
    { note: 'E5', duration: 'quarter' },
    { note: 'D5', duration: 'quarter' },
    { note: 'C5', duration: 'quarter' },
  ],
  [
    { note: 'B4', duration: 'quarter' },
    { note: 'A4', duration: 'quarter' },
    { note: 'G4', duration: 'quarter' },
    { note: 'F4', duration: 'quarter' },
  ],
  [
    { note: 'E4', duration: 'quarter' },
    { note: 'D4', duration: 'quarter' },
    { note: 'C4', duration: 'half' },
  ],
];

// 6/8 time (3.0 quarter-note beats per measure)
// First-position fingerstyle arpeggio study inspired by "Nothing Else Matters" (open Em intro)
const NOTHING_ELSE_MATTERS_MEASURES: RawEvent[][] = [
  // 1: Em open-string arpeggio (p-i-m-a-m-i)
  [
    { note: 'E3', duration: 'eighth', beamGroup: 'nem1a' },
    { note: 'G4', duration: 'eighth', beamGroup: 'nem1a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'nem1a' },
    { note: 'E5', duration: 'eighth', beamGroup: 'nem1b' },
    { note: 'B4', duration: 'eighth', beamGroup: 'nem1b' },
    { note: 'G4', duration: 'eighth', beamGroup: 'nem1b' },
  ],
  // 2: Em open-string arpeggio
  [
    { note: 'E3', duration: 'eighth', beamGroup: 'nem2a' },
    { note: 'G4', duration: 'eighth', beamGroup: 'nem2a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'nem2a' },
    { note: 'E5', duration: 'eighth', beamGroup: 'nem2b' },
    { note: 'B4', duration: 'eighth', beamGroup: 'nem2b' },
    { note: 'G4', duration: 'eighth', beamGroup: 'nem2b' },
  ],
  // 3: Em ascending treble voice (0-2-3 on high e)
  [
    { note: 'E3', duration: 'eighth', beamGroup: 'nem3a' },
    { note: 'G4', duration: 'eighth', beamGroup: 'nem3a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'nem3a' },
    { note: 'E5', duration: 'eighth', beamGroup: 'nem3b' },
    { note: 'F#5', duration: 'eighth', beamGroup: 'nem3b' },
    { note: 'G5', duration: 'eighth', beamGroup: 'nem3b' },
  ],
  // 4: Em descending treble voice (3-2-0 on high e)
  [
    { note: 'E3', duration: 'eighth', beamGroup: 'nem4a' },
    { note: 'G4', duration: 'eighth', beamGroup: 'nem4a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'nem4a' },
    { note: 'G5', duration: 'eighth', beamGroup: 'nem4b' },
    { note: 'F#5', duration: 'eighth', beamGroup: 'nem4b' },
    { note: 'E5', duration: 'eighth', beamGroup: 'nem4b' },
  ],
  // 5: Am arpeggio
  [
    { note: 'A3', duration: 'eighth', beamGroup: 'nem5a' },
    { note: 'E4', duration: 'eighth', beamGroup: 'nem5a' },
    { note: 'A4', duration: 'eighth', beamGroup: 'nem5a' },
    { note: 'C5', duration: 'eighth', beamGroup: 'nem5b' },
    { note: 'A4', duration: 'eighth', beamGroup: 'nem5b' },
    { note: 'E4', duration: 'eighth', beamGroup: 'nem5b' },
  ],
  // 6: C major arpeggio
  [
    { note: 'C4', duration: 'eighth', beamGroup: 'nem6a' },
    { note: 'G4', duration: 'eighth', beamGroup: 'nem6a' },
    { note: 'C5', duration: 'eighth', beamGroup: 'nem6a' },
    { note: 'E5', duration: 'eighth', beamGroup: 'nem6b' },
    { note: 'C5', duration: 'eighth', beamGroup: 'nem6b' },
    { note: 'G4', duration: 'eighth', beamGroup: 'nem6b' },
  ],
  // 7: D major arpeggio
  [
    { note: 'D4', duration: 'eighth', beamGroup: 'nem7a' },
    { note: 'A4', duration: 'eighth', beamGroup: 'nem7a' },
    { note: 'D5', duration: 'eighth', beamGroup: 'nem7a' },
    { note: 'F#5', duration: 'eighth', beamGroup: 'nem7b' },
    { note: 'D5', duration: 'eighth', beamGroup: 'nem7b' },
    { note: 'A4', duration: 'eighth', beamGroup: 'nem7b' },
  ],
  // 8: Em open return
  [
    { note: 'E3', duration: 'eighth', beamGroup: 'nem8a' },
    { note: 'G4', duration: 'eighth', beamGroup: 'nem8a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'nem8a' },
    { note: 'E5', duration: 'eighth', beamGroup: 'nem8b' },
    { note: 'B4', duration: 'eighth', beamGroup: 'nem8b' },
    { note: 'G4', duration: 'eighth', beamGroup: 'nem8b' },
  ],
  // 9: Em reach to 5th fret A5
  [
    { note: 'E3', duration: 'eighth', beamGroup: 'nem9a' },
    { note: 'G4', duration: 'eighth', beamGroup: 'nem9a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'nem9a' },
    { note: 'E5', duration: 'eighth', beamGroup: 'nem9b' },
    { note: 'G5', duration: 'eighth', beamGroup: 'nem9b' },
    { note: 'A5', duration: 'eighth', beamGroup: 'nem9b' },
  ],
  // 10: Em gentle fall back to B4
  [
    { note: 'E3', duration: 'eighth', beamGroup: 'nem10a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'nem10a' },
    { note: 'G5', duration: 'eighth', beamGroup: 'nem10a' },
    { note: 'F#5', duration: 'eighth', beamGroup: 'nem10b' },
    { note: 'E5', duration: 'eighth', beamGroup: 'nem10b' },
    { note: 'B4', duration: 'eighth', beamGroup: 'nem10b' },
  ],
  // 11: C to D cadence
  [
    { note: 'C4', duration: 'eighth', beamGroup: 'nem11a' },
    { note: 'G4', duration: 'eighth', beamGroup: 'nem11a' },
    { note: 'E5', duration: 'eighth', beamGroup: 'nem11a' },
    { note: 'D4', duration: 'eighth', beamGroup: 'nem11b' },
    { note: 'A4', duration: 'eighth', beamGroup: 'nem11b' },
    { note: 'F#5', duration: 'eighth', beamGroup: 'nem11b' },
  ],
  // 12: Em closing chord arpeggio
  [
    { note: 'E3', duration: 'eighth', beamGroup: 'nem12a' },
    { note: 'G4', duration: 'eighth', beamGroup: 'nem12a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'nem12a' },
    { note: 'E5', duration: 'dotted-quarter' },
  ],
];

export const SONGS: Song[] = [
  {
    id: 'do-re-mi',
    title: 'Do-Re-Mi (Do-a-Deer)',
    subtitle: 'From The Sound of Music · First-Position Classical Guitar',
    composer: 'Richard Rodgers',
    difficulty: 'Beginner',
    keySignature: 'C Major',
    timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
    defaultBpm: 92,
    totalMeasures: 16,
    measuresPerSystem: 4,
    practiceTip:
      'Keep your thumb behind the 2nd fret on the back of the neck and curl your left fingers so open strings (D, G, B) ring clearly.',
    events: buildEvents(DO_RE_MI_MEASURES),
  },
  {
    id: 'ode-to-joy',
    title: 'Ode to Joy',
    subtitle: 'Symphony No. 9 Theme · Public Domain',
    composer: 'Ludwig van Beethoven',
    difficulty: 'Starter',
    keySignature: 'C Major',
    timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
    defaultBpm: 88,
    totalMeasures: 8,
    measuresPerSystem: 4,
    practiceTip:
      'Keep your left hand relaxed near frets 2 and 3; almost every note stays on the 3rd, 4th, and 5th strings.',
    events: buildEvents(ODE_TO_JOY_MEASURES),
  },
  {
    id: 'fur-elise',
    title: 'Für Elise (Main Theme)',
    subtitle: 'Bagatelle No. 25 · Classic Rondo Motif (A Minor)',
    composer: 'Ludwig van Beethoven',
    difficulty: 'Intermediate',
    keySignature: 'A Minor',
    timeSignature: { beatsPerMeasure: 3, beatUnit: 4 },
    defaultBpm: 96,
    totalMeasures: 12,
    measuresPerSystem: 4,
    practiceTip:
      'Keep the opening E5–D#5 alternation crisp and even; use light fingers on the descending arpeggio sequence in measures 10–11.',
    events: buildEvents(FUR_ELISE_MEASURES),
  },
  {
    id: 'romance-anonimo',
    title: 'Romance Anónimo (Spanish Romance)',
    subtitle: '3/4 Classic Fingerstyle Melody · E Minor',
    composer: 'Traditional (Anonymous)',
    difficulty: 'Intermediate',
    keySignature: 'E Minor',
    timeSignature: { beatsPerMeasure: 3, beatUnit: 4 },
    defaultBpm: 84,
    totalMeasures: 12,
    measuresPerSystem: 4,
    practiceTip:
      'Let the open B and high e strings ring freely; shape each 3-note pulse with a gentle singing accent on beat 1.',
    events: buildEvents(ROMANCE_ANONIMO_MEASURES),
  },
  {
    id: 'house-of-the-rising-sun',
    title: 'The House of the Rising Sun',
    subtitle: '6/8 Traditional Folk Arpeggio · A Minor',
    composer: 'Traditional Folk',
    difficulty: 'Beginner',
    keySignature: 'A Minor',
    timeSignature: { beatsPerMeasure: 6, beatUnit: 8 },
    defaultBpm: 76,
    totalMeasures: 16,
    measuresPerSystem: 4,
    practiceTip:
      'Pluck the bass note with your thumb (p) and roll steadily across the treble strings (i-m-a-m-i) in a rocking 6/8 feel.',
    events: buildEvents(HOUSE_RISING_SUN_MEASURES),
  },
  {
    id: 'moonlight-sonata',
    title: 'Moonlight Sonata (Op. 27, No. 2)',
    subtitle: '6/8 Opening Adagio · A Minor Arrangement',
    composer: 'Ludwig van Beethoven',
    difficulty: 'Intermediate',
    keySignature: 'A Minor',
    timeSignature: { beatsPerMeasure: 6, beatUnit: 8 },
    defaultBpm: 60,
    totalMeasures: 12,
    measuresPerSystem: 4,
    practiceTip:
      'Play the lower arpeggio softly and evenly so the high sustained melody notes float clearly above it.',
    events: buildEvents(MOONLIGHT_SONATA_MEASURES),
  },
  {
    id: 'turkish-march',
    title: 'Turkish March (Rondo Alla Turca)',
    subtitle: 'Piano Sonata No. 11, K. 331 · A Minor',
    composer: 'Wolfgang Amadeus Mozart',
    difficulty: 'Intermediate',
    keySignature: 'A Minor',
    timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
    defaultBpm: 112,
    totalMeasures: 12,
    measuresPerSystem: 4,
    practiceTip:
      'Start around 80 BPM to keep every eighth-note run clean and crisp, especially the G#–A turns.',
    events: buildEvents(TURKISH_MARCH_MEASURES),
  },
  {
    id: 'canon-in-d',
    title: 'Canon in D (Melody)',
    subtitle: 'Baroque Theme & Running Variation · D Major',
    composer: 'Johann Pachelbel',
    difficulty: 'Intermediate',
    keySignature: 'D Major',
    timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
    defaultBpm: 72,
    totalMeasures: 12,
    measuresPerSystem: 4,
    practiceTip:
      'Start slowly in measures 1–4 to lock in the half-note pulse, then keep your fingers light as the rhythm moves into quarters and eighths.',
    events: buildEvents(CANON_IN_D_MEASURES),
  },
  {
    id: 'minuet-in-g',
    title: 'Minuet in G (BWV Anh. 114)',
    subtitle: 'Anna Magdalena Notebook Classic · G Major',
    composer: 'Christian Petzold (attr. J.S. Bach)',
    difficulty: 'Intermediate',
    keySignature: 'G Major',
    timeSignature: { beatsPerMeasure: 3, beatUnit: 4 },
    defaultBpm: 108,
    totalMeasures: 16,
    measuresPerSystem: 4,
    practiceTip:
      'Give the first beat of each bar a light dance lift and watch for F# on the 4th string (4th fret) and 1st string (2nd fret).',
    events: buildEvents(MINUET_IN_G_MEASURES),
  },
  {
    id: 'greensleeves',
    title: 'Greensleeves',
    subtitle: 'Traditional English Ballad · 3/4 Waltz (A Minor)',
    composer: 'Traditional English',
    difficulty: 'Beginner',
    keySignature: 'A Minor',
    timeSignature: { beatsPerMeasure: 3, beatUnit: 4 },
    defaultBpm: 92,
    totalMeasures: 16,
    measuresPerSystem: 4,
    practiceTip:
      'Feel a gentle 1-2-3 waltz pulse and bring out the bright raised G# in measures 7, 8, and 15.',
    events: buildEvents(GREENSLEEVES_MEASURES),
  },
  {
    id: 'scarborough-fair',
    title: 'Scarborough Fair',
    subtitle: 'Traditional English Ballad · 3/4 A Dorian',
    composer: 'Traditional English',
    difficulty: 'Beginner',
    keySignature: 'A Minor',
    timeSignature: { beatsPerMeasure: 3, beatUnit: 4 },
    defaultBpm: 92,
    totalMeasures: 16,
    measuresPerSystem: 4,
    practiceTip:
      'Lean gently into the Dorian F#5 notes in measures 7 and 11 — this ballad shines on flute and classical guitar.',
    events: buildEvents(SCARBOROUGH_FAIR_MEASURES),
  },
  {
    id: 'bella-ciao',
    title: 'Bella Ciao',
    subtitle: 'Traditional Italian Folk Song · A Minor',
    composer: 'Traditional Italian',
    difficulty: 'Beginner',
    keySignature: 'A Minor',
    timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
    defaultBpm: 112,
    totalMeasures: 12,
    measuresPerSystem: 4,
    practiceTip:
      'Count "1-2" before the opening pickup notes on beat 3, and keep the driving off-beat energy steady.',
    events: buildEvents(BELLA_CIAO_MEASURES),
  },
  {
    id: 'amazing-grace',
    title: 'Amazing Grace',
    subtitle: 'Classic Hymn · 3/4 Lyrical Melody (G Major)',
    composer: 'Traditional Hymn',
    difficulty: 'Starter',
    keySignature: 'G Major',
    timeSignature: { beatsPerMeasure: 3, beatUnit: 4 },
    defaultBpm: 78,
    totalMeasures: 16,
    measuresPerSystem: 4,
    practiceTip:
      'Count quietly "1-2" before the pickup note on beat 3, and let the open D, G, and B strings sing warmly.',
    events: buildEvents(AMAZING_GRACE_MEASURES),
  },
  {
    id: 'twinkle-twinkle',
    title: 'Twinkle, Twinkle, Little Star',
    subtitle: 'Classic Beginner Folk Melody · C Major',
    composer: 'Traditional',
    difficulty: 'Starter',
    keySignature: 'C Major',
    timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
    defaultBpm: 84,
    totalMeasures: 12,
    measuresPerSystem: 4,
    practiceTip:
      'Let the open G string ring warmly before lifting your index or middle finger onto the A note (2nd fret, 3rd string).',
    events: buildEvents(TWINKLE_MEASURES),
  },
  {
    id: 'frere-jacques',
    title: 'Frère Jacques',
    subtitle: 'Traditional French Round · With Low G Bass',
    composer: 'Traditional French',
    difficulty: 'Beginner',
    keySignature: 'C Major',
    timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
    defaultBpm: 86,
    totalMeasures: 8,
    measuresPerSystem: 4,
    practiceTip:
      'Use your ring finger on the 3rd fret of the 6th string for the closing low G notes and pluck with your right-hand thumb (p).',
    events: buildEvents(FRERE_JACQUES_MEASURES),
  },
  {
    id: 'aura-lee',
    title: 'Aura Lee',
    subtitle: 'Lyrical Treble-String Melody · Upper First Position',
    composer: 'George R. Poulton',
    difficulty: 'Beginner',
    keySignature: 'C Major',
    timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
    defaultBpm: 80,
    totalMeasures: 8,
    measuresPerSystem: 4,
    practiceTip:
      'Connect each phrase smoothly across the 2nd and 3rd strings by holding your finger gently until the next pluck.',
    events: buildEvents(AURA_LEE_MEASURES),
  },
  {
    id: 'c-major-scale',
    title: 'C Major First-Position Scale',
    subtitle: 'Open-string warm-up across strings 5 to 1',
    composer: 'Traditional Study',
    difficulty: 'Starter',
    keySignature: 'C Major',
    timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
    defaultBpm: 72,
    totalMeasures: 5,
    measuresPerSystem: 5,
    practiceTip:
      'Alternate your right-hand index (i) and middle (m) fingers on every pluck while letting each note ring gently.',
    events: buildEvents(C_MAJOR_SCALE_MEASURES),
  },
  {
    id: 'nothing-else-matters',
    title: 'Nothing Else Matters (Intro Study)',
    subtitle: '6/8 Open-String Arpeggio Study · First Position (Em)',
    composer: 'Metallica-inspired Arrangement',
    difficulty: 'Intermediate',
    keySignature: 'E Minor',
    timeSignature: { beatsPerMeasure: 6, beatUnit: 8 },
    defaultBpm: 72,
    totalMeasures: 12,
    measuresPerSystem: 4,
    practiceTip:
      'Pluck the bass strings (6, 5, 4) with your thumb (p) and assign index (i), middle (m), and ring (a) to the G, B, and high e strings so every open string rings smoothly.',
    events: buildEvents(NOTHING_ELSE_MATTERS_MEASURES),
  },
];

export const BUILT_IN_SONG_IDS = new Set(SONGS.map((s) => s.id));

export function getFirstPlayableIndex(song: Song): number {
  const idx = song.events.findIndex((e) => !e.isRest);
  return idx >= 0 ? idx : 0;
}

export function getNextPlayableIndex(song: Song, currentIndex: number): number {
  for (let i = currentIndex + 1; i < song.events.length; i++) {
    if (!song.events[i].isRest) return i;
  }
  return -1;
}

export function getPrevPlayableIndex(song: Song, currentIndex: number): number {
  for (let i = currentIndex - 1; i >= 0; i--) {
    if (!song.events[i].isRest) return i;
  }
  return -1;
}
