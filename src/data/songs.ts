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

// 3/4 time (3.0 beats/bar) · C Major · Happy Birthday to You
const HAPPY_BIRTHDAY_MEASURES: RawEvent[][] = [
  [
    { rest: true, duration: 'half' },
    { note: 'G4', duration: 'eighth', lyric: 'Hap-', beamGroup: 'hb1a' },
    { note: 'G4', duration: 'eighth', lyric: 'py', beamGroup: 'hb1a' },
  ],
  [
    { note: 'A4', duration: 'quarter', lyric: 'birth-' },
    { note: 'G4', duration: 'quarter', lyric: 'day' },
    { note: 'C5', duration: 'quarter', lyric: 'to' },
  ],
  [
    { note: 'B4', duration: 'half', lyric: 'you,' },
    { note: 'G4', duration: 'eighth', lyric: 'hap-', beamGroup: 'hb3a' },
    { note: 'G4', duration: 'eighth', lyric: 'py', beamGroup: 'hb3a' },
  ],
  [
    { note: 'A4', duration: 'quarter', lyric: 'birth-' },
    { note: 'G4', duration: 'quarter', lyric: 'day' },
    { note: 'D5', duration: 'quarter', lyric: 'to' },
  ],
  [
    { note: 'C5', duration: 'half', lyric: 'you,' },
    { note: 'G4', duration: 'eighth', lyric: 'hap-', beamGroup: 'hb5a' },
    { note: 'G4', duration: 'eighth', lyric: 'py', beamGroup: 'hb5a' },
  ],
  [
    { note: 'G5', duration: 'quarter', lyric: 'birth-' },
    { note: 'E5', duration: 'quarter', lyric: 'day' },
    { note: 'C5', duration: 'quarter', lyric: 'my' },
  ],
  [
    { note: 'B4', duration: 'quarter', lyric: 'dear' },
    { note: 'A4', duration: 'quarter', lyric: 'friend,' },
    { note: 'F5', duration: 'eighth', lyric: 'hap-', beamGroup: 'hb7a' },
    { note: 'F5', duration: 'eighth', lyric: 'py', beamGroup: 'hb7a' },
  ],
  [
    { note: 'E5', duration: 'quarter', lyric: 'birth-' },
    { note: 'C5', duration: 'quarter', lyric: 'day' },
    { note: 'D5', duration: 'quarter', lyric: 'to' },
  ],
  [{ note: 'C5', duration: 'dotted-half', lyric: 'you!' }],
];

// 4/4 time · C Major · Jingle Bells (Chorus)
const JINGLE_BELLS_MEASURES: RawEvent[][] = [
  [
    { note: 'E4', duration: 'quarter', lyric: 'Jin-' },
    { note: 'E4', duration: 'quarter', lyric: 'gle' },
    { note: 'E4', duration: 'half', lyric: 'bells,' },
  ],
  [
    { note: 'E4', duration: 'quarter', lyric: 'jin-' },
    { note: 'E4', duration: 'quarter', lyric: 'gle' },
    { note: 'E4', duration: 'half', lyric: 'bells,' },
  ],
  [
    { note: 'E4', duration: 'quarter', lyric: 'jin-' },
    { note: 'G4', duration: 'quarter', lyric: 'gle' },
    { note: 'C4', duration: 'dotted-quarter', lyric: 'all' },
    { note: 'D4', duration: 'eighth', lyric: 'the' },
  ],
  [{ note: 'E4', duration: 'whole', lyric: 'way!' }],
  [
    { note: 'F4', duration: 'quarter', lyric: 'Oh' },
    { note: 'F4', duration: 'quarter', lyric: 'what' },
    { note: 'F4', duration: 'dotted-quarter', lyric: 'fun' },
    { note: 'F4', duration: 'eighth', lyric: 'it' },
  ],
  [
    { note: 'F4', duration: 'quarter', lyric: 'is' },
    { note: 'E4', duration: 'quarter', lyric: 'to' },
    { note: 'E4', duration: 'quarter', lyric: 'ride' },
    { note: 'E4', duration: 'eighth', lyric: 'in', beamGroup: 'jb6a' },
    { note: 'E4', duration: 'eighth', lyric: 'a', beamGroup: 'jb6a' },
  ],
  [
    { note: 'E4', duration: 'quarter', lyric: 'one-' },
    { note: 'D4', duration: 'quarter', lyric: 'horse' },
    { note: 'D4', duration: 'quarter', lyric: 'o-' },
    { note: 'E4', duration: 'quarter', lyric: 'pen' },
  ],
  [
    { note: 'D4', duration: 'half', lyric: 'sleigh!' },
    { note: 'G4', duration: 'half', lyric: 'Hey!' },
  ],
  [
    { note: 'E4', duration: 'quarter', lyric: 'Jin-' },
    { note: 'E4', duration: 'quarter', lyric: 'gle' },
    { note: 'E4', duration: 'half', lyric: 'bells,' },
  ],
  [
    { note: 'E4', duration: 'quarter', lyric: 'jin-' },
    { note: 'E4', duration: 'quarter', lyric: 'gle' },
    { note: 'E4', duration: 'half', lyric: 'bells,' },
  ],
  [
    { note: 'E4', duration: 'quarter', lyric: 'jin-' },
    { note: 'G4', duration: 'quarter', lyric: 'gle' },
    { note: 'C4', duration: 'dotted-quarter', lyric: 'all' },
    { note: 'D4', duration: 'eighth', lyric: 'the' },
  ],
  [{ note: 'E4', duration: 'whole', lyric: 'way!' }],
  [
    { note: 'F4', duration: 'quarter', lyric: 'Oh' },
    { note: 'F4', duration: 'quarter', lyric: 'what' },
    { note: 'F4', duration: 'dotted-quarter', lyric: 'fun' },
    { note: 'F4', duration: 'eighth', lyric: 'it' },
  ],
  [
    { note: 'F4', duration: 'quarter', lyric: 'is' },
    { note: 'E4', duration: 'quarter', lyric: 'to' },
    { note: 'E4', duration: 'quarter', lyric: 'ride' },
    { note: 'E4', duration: 'eighth', lyric: 'in', beamGroup: 'jb14a' },
    { note: 'E4', duration: 'eighth', lyric: 'a', beamGroup: 'jb14a' },
  ],
  [
    { note: 'G4', duration: 'quarter', lyric: 'one-' },
    { note: 'G4', duration: 'quarter', lyric: 'horse' },
    { note: 'F4', duration: 'quarter', lyric: 'o-' },
    { note: 'D4', duration: 'quarter', lyric: 'pen' },
  ],
  [{ note: 'C4', duration: 'whole', lyric: 'sleigh!' }],
];

// 4/4 time · G Major · Old MacDonald Had a Farm
const OLD_MACDONALD_MEASURES: RawEvent[][] = [
  [
    { note: 'G4', duration: 'quarter', lyric: 'Old' },
    { note: 'G4', duration: 'quarter', lyric: 'Mac-' },
    { note: 'G4', duration: 'quarter', lyric: 'Don-' },
    { note: 'D4', duration: 'quarter', lyric: 'ald' },
  ],
  [
    { note: 'E4', duration: 'quarter', lyric: 'had' },
    { note: 'E4', duration: 'quarter', lyric: 'a' },
    { note: 'D4', duration: 'half', lyric: 'farm,' },
  ],
  [
    { note: 'B4', duration: 'quarter', lyric: 'E-' },
    { note: 'B4', duration: 'quarter', lyric: 'I-' },
    { note: 'A4', duration: 'quarter', lyric: 'E-' },
    { note: 'A4', duration: 'quarter', lyric: 'I-' },
  ],
  [
    { note: 'G4', duration: 'dotted-half', lyric: 'O!' },
    { note: 'D4', duration: 'quarter', lyric: 'And' },
  ],
  [
    { note: 'G4', duration: 'quarter', lyric: 'on' },
    { note: 'G4', duration: 'quarter', lyric: 'that' },
    { note: 'G4', duration: 'quarter', lyric: 'farm' },
    { note: 'D4', duration: 'quarter', lyric: 'he' },
  ],
  [
    { note: 'E4', duration: 'quarter', lyric: 'had' },
    { note: 'E4', duration: 'quarter', lyric: 'a' },
    { note: 'D4', duration: 'half', lyric: 'cow,' },
  ],
  [
    { note: 'B4', duration: 'quarter', lyric: 'E-' },
    { note: 'B4', duration: 'quarter', lyric: 'I-' },
    { note: 'A4', duration: 'quarter', lyric: 'E-' },
    { note: 'A4', duration: 'quarter', lyric: 'I-' },
  ],
  [
    { note: 'G4', duration: 'dotted-half', lyric: 'O!' },
    { note: 'D4', duration: 'eighth', lyric: 'With', beamGroup: 'om8a' },
    { note: 'D4', duration: 'eighth', lyric: 'a', beamGroup: 'om8a' },
  ],
  [
    { note: 'G4', duration: 'quarter', lyric: 'moo' },
    { note: 'G4', duration: 'quarter', lyric: 'moo' },
    { note: 'G4', duration: 'quarter', lyric: 'here,' },
    { note: 'D4', duration: 'eighth', lyric: 'and', beamGroup: 'om9a' },
    { note: 'D4', duration: 'eighth', lyric: 'a', beamGroup: 'om9a' },
  ],
  [
    { note: 'G4', duration: 'quarter', lyric: 'moo' },
    { note: 'G4', duration: 'quarter', lyric: 'moo' },
    { note: 'G4', duration: 'half', lyric: 'there,' },
  ],
  [
    { note: 'G4', duration: 'eighth', lyric: 'Here', beamGroup: 'om11a' },
    { note: 'G4', duration: 'eighth', lyric: 'a', beamGroup: 'om11a' },
    { note: 'G4', duration: 'quarter', lyric: 'moo,' },
    { note: 'G4', duration: 'eighth', lyric: 'there', beamGroup: 'om11b' },
    { note: 'G4', duration: 'eighth', lyric: 'a', beamGroup: 'om11b' },
    { note: 'G4', duration: 'quarter', lyric: 'moo,' },
  ],
  [
    { note: 'G4', duration: 'eighth', lyric: 'ev-', beamGroup: 'om12a' },
    { note: 'G4', duration: 'eighth', lyric: 'ry-', beamGroup: 'om12a' },
    { note: 'G4', duration: 'eighth', lyric: 'where', beamGroup: 'om12b' },
    { note: 'G4', duration: 'eighth', lyric: 'a', beamGroup: 'om12b' },
    { note: 'G4', duration: 'quarter', lyric: 'moo-' },
    { note: 'G4', duration: 'quarter', lyric: 'moo.' },
  ],
  [
    { note: 'G4', duration: 'quarter', lyric: 'Old' },
    { note: 'G4', duration: 'quarter', lyric: 'Mac-' },
    { note: 'G4', duration: 'quarter', lyric: 'Don-' },
    { note: 'D4', duration: 'quarter', lyric: 'ald' },
  ],
  [
    { note: 'E4', duration: 'quarter', lyric: 'had' },
    { note: 'E4', duration: 'quarter', lyric: 'a' },
    { note: 'D4', duration: 'half', lyric: 'farm,' },
  ],
  [
    { note: 'B4', duration: 'quarter', lyric: 'E-' },
    { note: 'B4', duration: 'quarter', lyric: 'I-' },
    { note: 'A4', duration: 'quarter', lyric: 'E-' },
    { note: 'A4', duration: 'quarter', lyric: 'I-' },
  ],
  [{ note: 'G4', duration: 'whole', lyric: 'O!' }],
];

// 4/4 time · C Major · Mary Had a Little Lamb
const MARY_LAMB_MEASURES: RawEvent[][] = [
  [
    { note: 'E4', duration: 'quarter', lyric: 'Ma-' },
    { note: 'D4', duration: 'quarter', lyric: 'ry' },
    { note: 'C4', duration: 'quarter', lyric: 'had' },
    { note: 'D4', duration: 'quarter', lyric: 'a' },
  ],
  [
    { note: 'E4', duration: 'quarter', lyric: 'lit-' },
    { note: 'E4', duration: 'quarter', lyric: 'tle' },
    { note: 'E4', duration: 'half', lyric: 'lamb,' },
  ],
  [
    { note: 'D4', duration: 'quarter', lyric: 'lit-' },
    { note: 'D4', duration: 'quarter', lyric: 'tle' },
    { note: 'D4', duration: 'half', lyric: 'lamb,' },
  ],
  [
    { note: 'E4', duration: 'quarter', lyric: 'lit-' },
    { note: 'G4', duration: 'quarter', lyric: 'tle' },
    { note: 'G4', duration: 'half', lyric: 'lamb.' },
  ],
  [
    { note: 'E4', duration: 'quarter', lyric: 'Ma-' },
    { note: 'D4', duration: 'quarter', lyric: 'ry' },
    { note: 'C4', duration: 'quarter', lyric: 'had' },
    { note: 'D4', duration: 'quarter', lyric: 'a' },
  ],
  [
    { note: 'E4', duration: 'quarter', lyric: 'lit-' },
    { note: 'E4', duration: 'quarter', lyric: 'tle' },
    { note: 'E4', duration: 'quarter', lyric: 'lamb,' },
    { note: 'E4', duration: 'quarter', lyric: 'Its' },
  ],
  [
    { note: 'D4', duration: 'quarter', lyric: 'fleece' },
    { note: 'D4', duration: 'quarter', lyric: 'was' },
    { note: 'E4', duration: 'quarter', lyric: 'white' },
    { note: 'D4', duration: 'quarter', lyric: 'as' },
  ],
  [{ note: 'C4', duration: 'whole', lyric: 'snow.' }],
];

// 6/8 time (3.0 quarter beats/bar) · C Major · Row, Row, Row Your Boat
const ROW_BOAT_MEASURES: RawEvent[][] = [
  [
    { note: 'C4', duration: 'dotted-quarter', lyric: 'Row,' },
    { note: 'C4', duration: 'dotted-quarter', lyric: 'row,' },
  ],
  [
    { note: 'C4', duration: 'quarter', lyric: 'row' },
    { note: 'D4', duration: 'eighth', lyric: 'your' },
    { note: 'E4', duration: 'dotted-quarter', lyric: 'boat,' },
  ],
  [
    { note: 'E4', duration: 'quarter', lyric: 'Gent-' },
    { note: 'D4', duration: 'eighth', lyric: 'ly' },
    { note: 'E4', duration: 'quarter', lyric: 'down' },
    { note: 'F4', duration: 'eighth', lyric: 'the' },
  ],
  [{ note: 'G4', duration: 'dotted-half', lyric: 'stream.' }],
  [
    { note: 'C5', duration: 'eighth', lyric: 'Mer-', beamGroup: 'rb5a' },
    { note: 'C5', duration: 'eighth', lyric: 'ri-', beamGroup: 'rb5a' },
    { note: 'C5', duration: 'eighth', lyric: 'ly,', beamGroup: 'rb5a' },
    { note: 'G4', duration: 'eighth', lyric: 'mer-', beamGroup: 'rb5b' },
    { note: 'G4', duration: 'eighth', lyric: 'ri-', beamGroup: 'rb5b' },
    { note: 'G4', duration: 'eighth', lyric: 'ly,', beamGroup: 'rb5b' },
  ],
  [
    { note: 'E4', duration: 'eighth', lyric: 'mer-', beamGroup: 'rb6a' },
    { note: 'E4', duration: 'eighth', lyric: 'ri-', beamGroup: 'rb6a' },
    { note: 'E4', duration: 'eighth', lyric: 'ly,', beamGroup: 'rb6a' },
    { note: 'C4', duration: 'eighth', lyric: 'mer-', beamGroup: 'rb6b' },
    { note: 'C4', duration: 'eighth', lyric: 'ri-', beamGroup: 'rb6b' },
    { note: 'C4', duration: 'eighth', lyric: 'ly,', beamGroup: 'rb6b' },
  ],
  [
    { note: 'G4', duration: 'quarter', lyric: 'Life' },
    { note: 'F4', duration: 'eighth', lyric: 'is' },
    { note: 'E4', duration: 'quarter', lyric: 'but' },
    { note: 'D4', duration: 'eighth', lyric: 'a' },
  ],
  [{ note: 'C4', duration: 'dotted-half', lyric: 'dream.' }],
];

// 4/4 time · C Major · London Bridge Is Falling Down
const LONDON_BRIDGE_MEASURES: RawEvent[][] = [
  [
    { note: 'G4', duration: 'dotted-quarter', lyric: 'Lon-' },
    { note: 'A4', duration: 'eighth', lyric: 'don' },
    { note: 'G4', duration: 'quarter', lyric: 'Bridge' },
    { note: 'F4', duration: 'quarter', lyric: 'is' },
  ],
  [
    { note: 'E4', duration: 'quarter', lyric: 'fall-' },
    { note: 'F4', duration: 'quarter', lyric: 'ing' },
    { note: 'G4', duration: 'half', lyric: 'down,' },
  ],
  [
    { note: 'D4', duration: 'quarter', lyric: 'Fall-' },
    { note: 'E4', duration: 'quarter', lyric: 'ing' },
    { note: 'F4', duration: 'half', lyric: 'down,' },
  ],
  [
    { note: 'E4', duration: 'quarter', lyric: 'fall-' },
    { note: 'F4', duration: 'quarter', lyric: 'ing' },
    { note: 'G4', duration: 'half', lyric: 'down.' },
  ],
  [
    { note: 'G4', duration: 'dotted-quarter', lyric: 'Lon-' },
    { note: 'A4', duration: 'eighth', lyric: 'don' },
    { note: 'G4', duration: 'quarter', lyric: 'Bridge' },
    { note: 'F4', duration: 'quarter', lyric: 'is' },
  ],
  [
    { note: 'E4', duration: 'quarter', lyric: 'fall-' },
    { note: 'F4', duration: 'quarter', lyric: 'ing' },
    { note: 'G4', duration: 'half', lyric: 'down,' },
  ],
  [
    { note: 'D4', duration: 'half', lyric: 'My' },
    { note: 'G4', duration: 'quarter', lyric: 'fair' },
    { note: 'E4', duration: 'quarter', lyric: 'la-' },
  ],
  [{ note: 'C4', duration: 'whole', lyric: 'dy.' }],
];

// 6/8 time (3.0 quarter beats/bar) · G Major · Itsy Bitsy Spider
const ITSY_BITSY_MEASURES: RawEvent[][] = [
  [
    { rest: true, duration: 'quarter' },
    { rest: true, duration: 'dotted-quarter' },
    { note: 'D4', duration: 'eighth', lyric: 'The' },
  ],
  [
    { note: 'G4', duration: 'quarter', lyric: 'it-' },
    { note: 'G4', duration: 'eighth', lyric: 'sy' },
    { note: 'G4', duration: 'quarter', lyric: 'bit-' },
    { note: 'A4', duration: 'eighth', lyric: 'sy' },
  ],
  [
    { note: 'B4', duration: 'dotted-quarter', lyric: 'spi-' },
    { note: 'B4', duration: 'quarter', lyric: 'der' },
    { note: 'B4', duration: 'eighth', lyric: 'climbed' },
  ],
  [
    { note: 'A4', duration: 'quarter', lyric: 'up' },
    { note: 'G4', duration: 'eighth', lyric: 'the' },
    { note: 'A4', duration: 'quarter', lyric: 'wa-' },
    { note: 'B4', duration: 'eighth', lyric: 'ter' },
  ],
  [{ note: 'G4', duration: 'dotted-half', lyric: 'spout.' }],
  [
    { rest: true, duration: 'quarter' },
    { rest: true, duration: 'dotted-quarter' },
    { note: 'B4', duration: 'eighth', lyric: 'Down' },
  ],
  [
    { note: 'B4', duration: 'quarter', lyric: 'came' },
    { note: 'B4', duration: 'eighth', lyric: 'the' },
    { note: 'C5', duration: 'quarter', lyric: 'rain' },
    { note: 'D5', duration: 'eighth', lyric: 'and' },
  ],
  [
    { note: 'D5', duration: 'quarter', lyric: 'washed' },
    { note: 'C5', duration: 'eighth', lyric: 'the' },
    { note: 'B4', duration: 'quarter', lyric: 'spi-' },
    { note: 'C5', duration: 'eighth', lyric: 'der' },
  ],
  [
    { note: 'D5', duration: 'quarter', lyric: 'out.' },
    { rest: true, duration: 'quarter' },
    { rest: true, duration: 'eighth' },
    { note: 'G4', duration: 'eighth', lyric: 'Out' },
  ],
  [
    { note: 'G4', duration: 'quarter', lyric: 'came' },
    { note: 'A4', duration: 'eighth', lyric: 'the' },
    { note: 'B4', duration: 'quarter', lyric: 'sun' },
    { note: 'B4', duration: 'eighth', lyric: 'and' },
  ],
  [
    { note: 'A4', duration: 'quarter', lyric: 'dried' },
    { note: 'G4', duration: 'eighth', lyric: 'up' },
    { note: 'A4', duration: 'quarter', lyric: 'all' },
    { note: 'B4', duration: 'eighth', lyric: 'the' },
  ],
  [
    { note: 'G4', duration: 'quarter', lyric: 'rain,' },
    { rest: true, duration: 'quarter' },
    { note: 'D4', duration: 'eighth', lyric: 'and', beamGroup: 'ibs12a' },
    { note: 'D4', duration: 'eighth', lyric: 'the', beamGroup: 'ibs12a' },
  ],
  [
    { note: 'G4', duration: 'quarter', lyric: 'it-' },
    { note: 'G4', duration: 'eighth', lyric: 'sy' },
    { note: 'G4', duration: 'quarter', lyric: 'bit-' },
    { note: 'A4', duration: 'eighth', lyric: 'sy' },
  ],
  [
    { note: 'B4', duration: 'dotted-quarter', lyric: 'spi-' },
    { note: 'B4', duration: 'quarter', lyric: 'der' },
    { note: 'B4', duration: 'eighth', lyric: 'climbed' },
  ],
  [
    { note: 'A4', duration: 'quarter', lyric: 'up' },
    { note: 'G4', duration: 'eighth', lyric: 'the' },
    { note: 'A4', duration: 'quarter', lyric: 'spout' },
    { note: 'B4', duration: 'eighth', lyric: 'a-' },
  ],
  [{ note: 'G4', duration: 'dotted-half', lyric: 'gain.' }],
];

// 4/4 time · C Major · Hot Cross Buns
const HOT_CROSS_BUNS_MEASURES: RawEvent[][] = [
  [
    { note: 'E4', duration: 'quarter', lyric: 'Hot' },
    { note: 'D4', duration: 'quarter', lyric: 'cross' },
    { note: 'C4', duration: 'half', lyric: 'buns,' },
  ],
  [
    { note: 'E4', duration: 'quarter', lyric: 'Hot' },
    { note: 'D4', duration: 'quarter', lyric: 'cross' },
    { note: 'C4', duration: 'half', lyric: 'buns,' },
  ],
  [
    { note: 'C4', duration: 'eighth', lyric: 'One', beamGroup: 'hcb3a' },
    { note: 'C4', duration: 'eighth', lyric: 'a', beamGroup: 'hcb3a' },
    { note: 'C4', duration: 'eighth', lyric: 'pen-', beamGroup: 'hcb3b' },
    { note: 'C4', duration: 'eighth', lyric: 'ny,', beamGroup: 'hcb3b' },
    { note: 'D4', duration: 'eighth', lyric: 'two', beamGroup: 'hcb3c' },
    { note: 'D4', duration: 'eighth', lyric: 'a', beamGroup: 'hcb3c' },
    { note: 'D4', duration: 'eighth', lyric: 'pen-', beamGroup: 'hcb3d' },
    { note: 'D4', duration: 'eighth', lyric: 'ny,', beamGroup: 'hcb3d' },
  ],
  [
    { note: 'E4', duration: 'quarter', lyric: 'Hot' },
    { note: 'D4', duration: 'quarter', lyric: 'cross' },
    { note: 'C4', duration: 'half', lyric: 'buns!' },
  ],
];

// Baa, Baa, Black Sheep (C Major, 4/4, 12 measures)
const BAA_BAA_BLACK_SHEEP_MEASURES: RawEvent[][] = [
  [
    { note: 'C4', duration: 'quarter', lyric: 'Baa,' },
    { note: 'C4', duration: 'quarter', lyric: 'baa,' },
    { note: 'G4', duration: 'quarter', lyric: 'black' },
    { note: 'G4', duration: 'quarter', lyric: 'sheep,' },
  ],
  [
    { note: 'A4', duration: 'eighth', lyric: 'have', beamGroup: 'bb1' },
    { note: 'A4', duration: 'eighth', lyric: 'you', beamGroup: 'bb1' },
    { note: 'A4', duration: 'eighth', lyric: 'a-', beamGroup: 'bb2' },
    { note: 'A4', duration: 'eighth', lyric: 'ny', beamGroup: 'bb2' },
    { note: 'G4', duration: 'half', lyric: 'wool?' },
  ],
  [
    { note: 'F4', duration: 'quarter', lyric: 'Yes' },
    { note: 'F4', duration: 'quarter', lyric: 'sir,' },
    { note: 'E4', duration: 'quarter', lyric: 'yes' },
    { note: 'E4', duration: 'quarter', lyric: 'sir,' },
  ],
  [
    { note: 'D4', duration: 'quarter', lyric: 'three' },
    { note: 'D4', duration: 'quarter', lyric: 'bags' },
    { note: 'C4', duration: 'half', lyric: 'full.' },
  ],
  [
    { note: 'G4', duration: 'quarter', lyric: 'One' },
    { note: 'G4', duration: 'eighth', lyric: 'for', beamGroup: 'bb3' },
    { note: 'G4', duration: 'eighth', lyric: 'the', beamGroup: 'bb3' },
    { note: 'F4', duration: 'quarter', lyric: 'mas-' },
    { note: 'F4', duration: 'quarter', lyric: 'ter,' },
  ],
  [
    { note: 'E4', duration: 'quarter', lyric: 'one' },
    { note: 'E4', duration: 'eighth', lyric: 'for', beamGroup: 'bb4' },
    { note: 'E4', duration: 'eighth', lyric: 'the', beamGroup: 'bb4' },
    { note: 'D4', duration: 'half', lyric: 'dame,' },
  ],
  [
    { note: 'G4', duration: 'quarter', lyric: 'and' },
    { note: 'G4', duration: 'eighth', lyric: 'one', beamGroup: 'bb5' },
    { note: 'G4', duration: 'eighth', lyric: 'for', beamGroup: 'bb5' },
    { note: 'F4', duration: 'eighth', lyric: 'the', beamGroup: 'bb6' },
    { note: 'F4', duration: 'eighth', lyric: 'lit-', beamGroup: 'bb6' },
    { note: 'F4', duration: 'eighth', lyric: 'tle', beamGroup: 'bb7' },
    { note: 'F4', duration: 'eighth', lyric: 'boy', beamGroup: 'bb7' },
  ],
  [
    { note: 'E4', duration: 'eighth', lyric: 'who', beamGroup: 'bb8' },
    { note: 'E4', duration: 'eighth', lyric: 'lives', beamGroup: 'bb8' },
    { note: 'E4', duration: 'eighth', lyric: 'down', beamGroup: 'bb9' },
    { note: 'E4', duration: 'eighth', lyric: 'the', beamGroup: 'bb9' },
    { note: 'D4', duration: 'half', lyric: 'lane.' },
  ],
  [
    { note: 'C4', duration: 'quarter', lyric: 'Baa,' },
    { note: 'C4', duration: 'quarter', lyric: 'baa,' },
    { note: 'G4', duration: 'quarter', lyric: 'black' },
    { note: 'G4', duration: 'quarter', lyric: 'sheep,' },
  ],
  [
    { note: 'A4', duration: 'eighth', lyric: 'have', beamGroup: 'bb10' },
    { note: 'A4', duration: 'eighth', lyric: 'you', beamGroup: 'bb10' },
    { note: 'A4', duration: 'eighth', lyric: 'a-', beamGroup: 'bb11' },
    { note: 'A4', duration: 'eighth', lyric: 'ny', beamGroup: 'bb11' },
    { note: 'G4', duration: 'half', lyric: 'wool?' },
  ],
  [
    { note: 'F4', duration: 'quarter', lyric: 'Yes' },
    { note: 'F4', duration: 'quarter', lyric: 'sir,' },
    { note: 'E4', duration: 'quarter', lyric: 'yes' },
    { note: 'E4', duration: 'quarter', lyric: 'sir,' },
  ],
  [
    { note: 'D4', duration: 'quarter', lyric: 'three' },
    { note: 'D4', duration: 'quarter', lyric: 'bags' },
    { note: 'C4', duration: 'half', lyric: 'full.' },
  ],
];

// Yankee Doodle (C Major, 4/4, 8 measures)
const YANKEE_DOODLE_MEASURES: RawEvent[][] = [
  [
    { note: 'C4', duration: 'quarter', lyric: 'Yan-' },
    { note: 'C4', duration: 'quarter', lyric: 'kee' },
    { note: 'D4', duration: 'quarter', lyric: 'Doo-' },
    { note: 'E4', duration: 'quarter', lyric: 'dle' },
  ],
  [
    { note: 'C4', duration: 'quarter', lyric: 'went' },
    { note: 'E4', duration: 'quarter', lyric: 'to' },
    { note: 'D4', duration: 'half', lyric: 'town,' },
  ],
  [
    { note: 'C4', duration: 'quarter', lyric: 'rid-' },
    { note: 'C4', duration: 'quarter', lyric: 'ing' },
    { note: 'D4', duration: 'quarter', lyric: 'on' },
    { note: 'E4', duration: 'quarter', lyric: 'a' },
  ],
  [
    { note: 'C4', duration: 'half', lyric: 'po-' },
    { note: 'B3', duration: 'half', lyric: 'ny.' },
  ],
  [
    { note: 'C4', duration: 'quarter', lyric: 'Stuck' },
    { note: 'C4', duration: 'quarter', lyric: 'a' },
    { note: 'D4', duration: 'quarter', lyric: 'feath-' },
    { note: 'E4', duration: 'quarter', lyric: 'er' },
  ],
  [
    { note: 'F4', duration: 'quarter', lyric: 'in' },
    { note: 'E4', duration: 'quarter', lyric: 'his' },
    { note: 'D4', duration: 'quarter', lyric: 'cap' },
    { note: 'C4', duration: 'quarter', lyric: 'and' },
  ],
  [
    { note: 'B3', duration: 'quarter', lyric: 'called' },
    { note: 'G3', duration: 'quarter', lyric: 'it' },
    { note: 'A3', duration: 'quarter', lyric: 'mac-' },
    { note: 'B3', duration: 'quarter', lyric: 'a-' },
  ],
  [
    { note: 'C4', duration: 'half', lyric: 'ro-' },
    { note: 'C4', duration: 'half', lyric: 'ni!' },
  ],
];

// Ring Around the Rosie (C Major, 4/4, 8 measures)
const RING_AROUND_ROSIE_MEASURES: RawEvent[][] = [
  [
    { note: 'G4', duration: 'quarter', lyric: 'Ring' },
    { note: 'G4', duration: 'eighth', lyric: 'a-', beamGroup: 'rr1' },
    { note: 'E4', duration: 'eighth', lyric: 'round', beamGroup: 'rr1' },
    { note: 'A4', duration: 'quarter', lyric: 'the' },
    { note: 'G4', duration: 'quarter', lyric: 'ro-' },
  ],
  [
    { note: 'E4', duration: 'half', lyric: 'sie,' },
    { rest: true, duration: 'half' },
  ],
  [
    { note: 'G4', duration: 'eighth', lyric: 'a', beamGroup: 'rr2' },
    { note: 'G4', duration: 'eighth', lyric: 'pock-', beamGroup: 'rr2' },
    { note: 'E4', duration: 'eighth', lyric: 'et', beamGroup: 'rr3' },
    { note: 'G4', duration: 'eighth', lyric: 'full', beamGroup: 'rr3' },
    { note: 'A4', duration: 'quarter', lyric: 'of' },
    { note: 'G4', duration: 'quarter', lyric: 'po-' },
  ],
  [
    { note: 'E4', duration: 'half', lyric: 'sies.' },
    { rest: true, duration: 'half' },
  ],
  [
    { note: 'G4', duration: 'quarter', lyric: 'Ash-' },
    { note: 'E4', duration: 'quarter', lyric: 'es,' },
    { note: 'G4', duration: 'quarter', lyric: 'ash-' },
    { note: 'E4', duration: 'quarter', lyric: 'es,' },
  ],
  [
    { note: 'G4', duration: 'quarter', lyric: 'we' },
    { note: 'G4', duration: 'quarter', lyric: 'all' },
    { note: 'E4', duration: 'quarter', lyric: 'fall' },
    { note: 'C4', duration: 'quarter', lyric: 'down!' },
  ],
  [
    { note: 'G4', duration: 'quarter', lyric: 'We' },
    { note: 'E4', duration: 'quarter', lyric: 'all' },
    { note: 'A4', duration: 'quarter', lyric: 'jump' },
    { note: 'G4', duration: 'quarter', lyric: 'up' },
  ],
  [
    { note: 'E4', duration: 'half', lyric: 'now' },
    { note: 'C4', duration: 'half', lyric: 'too!' },
  ],
];

// Three Blind Mice (C Major, 4/4, 8 measures)
const THREE_BLIND_MICE_MEASURES: RawEvent[][] = [
  [
    { note: 'E4', duration: 'quarter', lyric: 'Three' },
    { note: 'D4', duration: 'quarter', lyric: 'blind' },
    { note: 'C4', duration: 'half', lyric: 'mice,' },
  ],
  [
    { note: 'E4', duration: 'quarter', lyric: 'three' },
    { note: 'D4', duration: 'quarter', lyric: 'blind' },
    { note: 'C4', duration: 'half', lyric: 'mice.' },
  ],
  [
    { note: 'G4', duration: 'quarter', lyric: 'See' },
    { note: 'F4', duration: 'eighth', lyric: 'how', beamGroup: 'tm1' },
    { note: 'F4', duration: 'eighth', lyric: 'they', beamGroup: 'tm1' },
    { note: 'E4', duration: 'half', lyric: 'run,' },
  ],
  [
    { note: 'G4', duration: 'quarter', lyric: 'see' },
    { note: 'F4', duration: 'eighth', lyric: 'how', beamGroup: 'tm2' },
    { note: 'F4', duration: 'eighth', lyric: 'they', beamGroup: 'tm2' },
    { note: 'E4', duration: 'half', lyric: 'run.' },
  ],
  [
    { note: 'G4', duration: 'eighth', lyric: 'They', beamGroup: 'tm3' },
    { note: 'C5', duration: 'eighth', lyric: 'all', beamGroup: 'tm3' },
    { note: 'C5', duration: 'eighth', lyric: 'ran', beamGroup: 'tm4' },
    { note: 'B4', duration: 'eighth', lyric: 'af-', beamGroup: 'tm4' },
    { note: 'A4', duration: 'eighth', lyric: 'ter', beamGroup: 'tm5' },
    { note: 'B4', duration: 'eighth', lyric: 'the', beamGroup: 'tm5' },
    { note: 'C5', duration: 'eighth', lyric: 'far-', beamGroup: 'tm6' },
    { note: 'C5', duration: 'eighth', lyric: 'mer\'s', beamGroup: 'tm6' },
  ],
  [
    { note: 'G4', duration: 'half', lyric: 'wife,' },
    { note: 'G4', duration: 'eighth', lyric: 'who', beamGroup: 'tm7' },
    { note: 'C5', duration: 'eighth', lyric: 'cut', beamGroup: 'tm7' },
    { note: 'C5', duration: 'eighth', lyric: 'off', beamGroup: 'tm8' },
    { note: 'B4', duration: 'eighth', lyric: 'their', beamGroup: 'tm8' },
  ],
  [
    { note: 'A4', duration: 'eighth', lyric: 'tails', beamGroup: 'tm9' },
    { note: 'B4', duration: 'eighth', lyric: 'with', beamGroup: 'tm9' },
    { note: 'C5', duration: 'eighth', lyric: 'a', beamGroup: 'tm10' },
    { note: 'G4', duration: 'eighth', lyric: 'carv-', beamGroup: 'tm10' },
    { note: 'G4', duration: 'quarter', lyric: 'ing' },
    { note: 'G4', duration: 'quarter', lyric: 'knife.' },
  ],
  [
    { note: 'E4', duration: 'quarter', lyric: 'Three' },
    { note: 'D4', duration: 'quarter', lyric: 'blind' },
    { note: 'C4', duration: 'half', lyric: 'mice.' },
  ],
];

// The Wheels on the Bus (C Major, 4/4, 8 measures)
const WHEELS_ON_BUS_MEASURES: RawEvent[][] = [
  [
    { note: 'G3', duration: 'quarter', lyric: 'The' },
    { note: 'C4', duration: 'quarter', lyric: 'wheels' },
    { note: 'C4', duration: 'eighth', lyric: 'on', beamGroup: 'wb1' },
    { note: 'C4', duration: 'eighth', lyric: 'the', beamGroup: 'wb1' },
    { note: 'C4', duration: 'quarter', lyric: 'bus' },
  ],
  [
    { note: 'E4', duration: 'quarter', lyric: 'go' },
    { note: 'G4', duration: 'quarter', lyric: 'round' },
    { note: 'E4', duration: 'quarter', lyric: 'and' },
    { note: 'C4', duration: 'quarter', lyric: 'round,' },
  ],
  [
    { note: 'D4', duration: 'half', lyric: 'round' },
    { note: 'B3', duration: 'quarter', lyric: 'and' },
    { note: 'G3', duration: 'quarter', lyric: 'round,' },
  ],
  [
    { note: 'E4', duration: 'quarter', lyric: 'round' },
    { note: 'C4', duration: 'quarter', lyric: 'and' },
    { note: 'G3', duration: 'half', lyric: 'round.' },
  ],
  [
    { note: 'G3', duration: 'quarter', lyric: 'The' },
    { note: 'C4', duration: 'quarter', lyric: 'wheels' },
    { note: 'C4', duration: 'eighth', lyric: 'on', beamGroup: 'wb2' },
    { note: 'C4', duration: 'eighth', lyric: 'the', beamGroup: 'wb2' },
    { note: 'C4', duration: 'quarter', lyric: 'bus' },
  ],
  [
    { note: 'E4', duration: 'quarter', lyric: 'go' },
    { note: 'G4', duration: 'quarter', lyric: 'round' },
    { note: 'E4', duration: 'quarter', lyric: 'and' },
    { note: 'C4', duration: 'quarter', lyric: 'round,' },
  ],
  [
    { note: 'D4', duration: 'quarter', lyric: 'all' },
    { note: 'G3', duration: 'quarter', lyric: 'through' },
    { note: 'G3', duration: 'quarter', lyric: 'the' },
    { note: 'C4', duration: 'quarter', lyric: 'town!' },
  ],
  [
    { note: 'C4', duration: 'whole', lyric: '' },
  ],
];

// Hickory Dickory Dock (C Major, 3/4, 8 measures)
const HICKORY_DICKORY_MEASURES: RawEvent[][] = [
  [
    { note: 'E4', duration: 'eighth', lyric: 'Hick-', beamGroup: 'hd1' },
    { note: 'F4', duration: 'eighth', lyric: 'o-', beamGroup: 'hd1' },
    { note: 'G4', duration: 'quarter', lyric: 'ry' },
    { note: 'G4', duration: 'quarter', lyric: 'dick-' },
  ],
  [
    { note: 'A4', duration: 'eighth', lyric: 'o-', beamGroup: 'hd2' },
    { note: 'G4', duration: 'eighth', lyric: 'ry', beamGroup: 'hd2' },
    { note: 'F4', duration: 'half', lyric: 'dock,' },
  ],
  [
    { note: 'G4', duration: 'eighth', lyric: 'the', beamGroup: 'hd3' },
    { note: 'G4', duration: 'eighth', lyric: 'mouse', beamGroup: 'hd3' },
    { note: 'E4', duration: 'quarter', lyric: 'ran' },
    { note: 'G4', duration: 'quarter', lyric: 'up' },
  ],
  [
    { note: 'F4', duration: 'quarter', lyric: 'the' },
    { note: 'D4', duration: 'half', lyric: 'clock.' },
  ],
  [
    { note: 'E4', duration: 'quarter', lyric: 'The' },
    { note: 'G4', duration: 'quarter', lyric: 'clock' },
    { note: 'C5', duration: 'quarter', lyric: 'struck' },
  ],
  [
    { note: 'C5', duration: 'half', lyric: 'one,' },
    { note: 'B4', duration: 'quarter', lyric: 'the' },
  ],
  [
    { note: 'A4', duration: 'quarter', lyric: 'mouse' },
    { note: 'G4', duration: 'quarter', lyric: 'ran' },
    { note: 'F4', duration: 'quarter', lyric: 'down,' },
  ],
  [
    { note: 'E4', duration: 'quarter', lyric: 'dick-' },
    { note: 'D4', duration: 'quarter', lyric: 'o-' },
    { note: 'C4', duration: 'quarter', lyric: 'ry!' },
  ],
];

// Built-in repertoire ordered by global popularity, with distinct accent colors per song/rhyme
export const SONGS: Song[] = [
  {
    id: 'twinkle-twinkle',
    title: 'Twinkle, Twinkle, Little Star',
    subtitle: 'Classic Nursery Rhyme · C Major',
    composer: 'Traditional',
    difficulty: 'Starter',
    keySignature: 'C Major',
    timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
    defaultBpm: 84,
    totalMeasures: 12,
    measuresPerSystem: 4,
    category: 'rhyme',
    popularityRank: 1,
    accentColor: '#D97706',
    practiceTip:
      'Let the open G string ring warmly before lifting your index or middle finger onto the A note (2nd fret, 3rd string).',
    events: buildEvents(TWINKLE_MEASURES),
  },
  {
    id: 'happy-birthday',
    title: 'Happy Birthday to You',
    subtitle: 'Classic Celebration Rhyme · 3/4 Waltz (C Major)',
    composer: 'Patty & Mildred Hill',
    difficulty: 'Beginner',
    keySignature: 'C Major',
    timeSignature: { beatsPerMeasure: 3, beatUnit: 4 },
    defaultBpm: 96,
    totalMeasures: 9,
    measuresPerSystem: 3,
    category: 'rhyme',
    popularityRank: 2,
    accentColor: '#E11D48',
    practiceTip:
      'Count "1-2" before the two pickup eighth notes on beat 3, and prepare your ring finger for G5 (3rd fret, 1st string) in bar 6.',
    events: buildEvents(HAPPY_BIRTHDAY_MEASURES),
  },
  {
    id: 'jingle-bells',
    title: 'Jingle Bells',
    subtitle: 'Holiday Rhyme Chorus · C Major',
    composer: 'James Lord Pierpont',
    difficulty: 'Starter',
    keySignature: 'C Major',
    timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
    defaultBpm: 112,
    totalMeasures: 16,
    measuresPerSystem: 4,
    category: 'rhyme',
    popularityRank: 3,
    accentColor: '#0F6B4E',
    practiceTip:
      'Keep the repeated E4 and F4 notes crisp and buoyant; use alternating i-m right-hand fingers on the eighth-note pickup.',
    events: buildEvents(JINGLE_BELLS_MEASURES),
  },
  {
    id: 'old-macdonald',
    title: 'Old MacDonald Had a Farm',
    subtitle: 'Barnyard Nursery Rhyme · G Major',
    composer: 'Traditional',
    difficulty: 'Starter',
    keySignature: 'G Major',
    timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
    defaultBpm: 100,
    totalMeasures: 16,
    measuresPerSystem: 4,
    category: 'rhyme',
    popularityRank: 4,
    accentColor: '#C2410C',
    practiceTip:
      'Almost the entire song uses open G, D, and B strings plus 2nd-fret E and A—keep your left hand hovering lightly over fret 2.',
    events: buildEvents(OLD_MACDONALD_MEASURES),
  },
  {
    id: 'mary-had-a-little-lamb',
    title: 'Mary Had a Little Lamb',
    subtitle: 'First-Position Nursery Rhyme · C Major',
    composer: 'Traditional',
    difficulty: 'Starter',
    keySignature: 'C Major',
    timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
    defaultBpm: 96,
    totalMeasures: 8,
    measuresPerSystem: 4,
    category: 'rhyme',
    popularityRank: 5,
    accentColor: '#2563EB',
    practiceTip:
      'Use only C, D, E, and open G—great for smooth transitions between 3rd fret (C), open D, 2nd fret (E), and open G.',
    events: buildEvents(MARY_LAMB_MEASURES),
  },
  {
    id: 'row-row-row-your-boat',
    title: 'Row, Row, Row Your Boat',
    subtitle: '6/8 Rolling Nursery Round · C Major',
    composer: 'Traditional',
    difficulty: 'Starter',
    keySignature: 'C Major',
    timeSignature: { beatsPerMeasure: 6, beatUnit: 8 },
    defaultBpm: 88,
    totalMeasures: 8,
    measuresPerSystem: 4,
    category: 'rhyme',
    popularityRank: 6,
    accentColor: '#0891B2',
    practiceTip:
      'Feel two gentle rocking pulses per bar in 6/8, then step cleanly down the C-major triad from C5 in bars 5–6.',
    events: buildEvents(ROW_BOAT_MEASURES),
  },
  {
    id: 'frere-jacques',
    title: 'Frère Jacques',
    subtitle: 'Traditional French Nursery Round · C Major',
    composer: 'Traditional French',
    difficulty: 'Beginner',
    keySignature: 'C Major',
    timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
    defaultBpm: 86,
    totalMeasures: 8,
    measuresPerSystem: 4,
    category: 'rhyme',
    popularityRank: 7,
    accentColor: '#7C3AED',
    practiceTip:
      'Use your ring finger on the 3rd fret of the 6th string for the closing low G notes and pluck with your right-hand thumb (p).',
    events: buildEvents(FRERE_JACQUES_MEASURES),
  },
  {
    id: 'london-bridge',
    title: 'London Bridge Is Falling Down',
    subtitle: 'Classic Singing Game Rhyme · C Major',
    composer: 'Traditional English',
    difficulty: 'Starter',
    keySignature: 'C Major',
    timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
    defaultBpm: 100,
    totalMeasures: 8,
    measuresPerSystem: 4,
    category: 'rhyme',
    popularityRank: 8,
    accentColor: '#B45309',
    practiceTip:
      'Watch the dotted-quarter to eighth rhythm on "Lon-don" in bars 1 and 5, keeping a steady foot tap on all four beats.',
    events: buildEvents(LONDON_BRIDGE_MEASURES),
  },
  {
    id: 'itsy-bitsy-spider',
    title: 'Itsy Bitsy Spider',
    subtitle: '6/8 Storytelling Rhyme · G Major',
    composer: 'Traditional',
    difficulty: 'Beginner',
    keySignature: 'G Major',
    timeSignature: { beatsPerMeasure: 6, beatUnit: 8 },
    defaultBpm: 84,
    totalMeasures: 16,
    measuresPerSystem: 4,
    category: 'rhyme',
    popularityRank: 9,
    accentColor: '#9333EA',
    practiceTip:
      'Shape the climbing G–A–B melody smoothly and count carefully through the short pickup rests between verses.',
    events: buildEvents(ITSY_BITSY_MEASURES),
  },
  {
    id: 'hot-cross-buns',
    title: 'Hot Cross Buns',
    subtitle: '3-Note Starter Rhyme · C Major',
    composer: 'Traditional English',
    difficulty: 'Starter',
    keySignature: 'C Major',
    timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
    defaultBpm: 88,
    totalMeasures: 4,
    measuresPerSystem: 4,
    category: 'rhyme',
    popularityRank: 10,
    accentColor: '#DC2626',
    practiceTip:
      'Built from just three notes (E, D, C)—focus on even eighth-note timing in bar 3 and clean tone on every pluck.',
    events: buildEvents(HOT_CROSS_BUNS_MEASURES),
  },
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
    category: 'folk',
    popularityRank: 11,
    accentColor: '#0284C7',
    practiceTip:
      'Keep your thumb behind the 2nd fret on the back of the neck and curl your left fingers so open strings (D, G, B) ring clearly.',
    events: buildEvents(DO_RE_MI_MEASURES),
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
    category: 'classical',
    popularityRank: 12,
    accentColor: '#4338CA',
    practiceTip:
      'Keep the opening E5–D#5 alternation crisp and even; use light fingers on the descending arpeggio sequence in measures 10–11.',
    events: buildEvents(FUR_ELISE_MEASURES),
  },
  {
    id: 'ode-to-joy',
    title: 'Ode to Joy',
    subtitle: 'Symphony No. 9 Theme · C Major',
    composer: 'Ludwig van Beethoven',
    difficulty: 'Starter',
    keySignature: 'C Major',
    timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
    defaultBpm: 88,
    totalMeasures: 8,
    measuresPerSystem: 4,
    category: 'classical',
    popularityRank: 13,
    accentColor: '#1D4ED8',
    practiceTip:
      'Keep your left hand relaxed near frets 2 and 3; almost every note stays on the 3rd, 4th, and 5th strings.',
    events: buildEvents(ODE_TO_JOY_MEASURES),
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
    category: 'classical',
    popularityRank: 14,
    accentColor: '#3730A3',
    practiceTip:
      'Play the lower arpeggio softly and evenly so the high sustained melody notes float clearly above it.',
    events: buildEvents(MOONLIGHT_SONATA_MEASURES),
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
    category: 'classical',
    popularityRank: 15,
    accentColor: '#0F766E',
    practiceTip:
      'Start slowly in measures 1–4 to lock in the half-note pulse, then keep your fingers light as the rhythm moves into quarters and eighths.',
    events: buildEvents(CANON_IN_D_MEASURES),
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
    category: 'folk',
    popularityRank: 16,
    accentColor: '#15803D',
    practiceTip:
      'Count quietly "1-2" before the pickup note on beat 3, and let the open D, G, and B strings sing warmly.',
    events: buildEvents(AMAZING_GRACE_MEASURES),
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
    category: 'study',
    popularityRank: 17,
    accentColor: '#334155',
    practiceTip:
      'Pluck the bass strings (6, 5, 4) with your thumb (p) and assign index (i), middle (m), and ring (a) to the G, B, and high e strings so every open string rings smoothly.',
    events: buildEvents(NOTHING_ELSE_MATTERS_MEASURES),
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
    category: 'classical',
    popularityRank: 18,
    accentColor: '#9F1239',
    practiceTip:
      'Start around 80 BPM to keep every eighth-note run clean and crisp, especially the G#–A turns.',
    events: buildEvents(TURKISH_MARCH_MEASURES),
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
    category: 'folk',
    popularityRank: 19,
    accentColor: '#166534',
    practiceTip:
      'Feel a gentle 1-2-3 waltz pulse and bring out the bright raised G# in measures 7, 8, and 15.',
    events: buildEvents(GREENSLEEVES_MEASURES),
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
    category: 'folk',
    popularityRank: 20,
    accentColor: '#9A3412',
    practiceTip:
      'Pluck the bass note with your thumb (p) and roll steadily across the treble strings (i-m-a-m-i) in a rocking 6/8 feel.',
    events: buildEvents(HOUSE_RISING_SUN_MEASURES),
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
    category: 'folk',
    popularityRank: 21,
    accentColor: '#B91C1C',
    practiceTip:
      'Count "1-2" before the opening pickup notes on beat 3, and keep the driving off-beat energy steady.',
    events: buildEvents(BELLA_CIAO_MEASURES),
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
    category: 'classical',
    popularityRank: 22,
    accentColor: '#6D28D9',
    practiceTip:
      'Give the first beat of each bar a light dance lift and watch for F# on the 4th string (4th fret) and 1st string (2nd fret).',
    events: buildEvents(MINUET_IN_G_MEASURES),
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
    category: 'classical',
    popularityRank: 23,
    accentColor: '#881337',
    practiceTip:
      'Let the open B and high e strings ring freely; shape each 3-note pulse with a gentle singing accent on beat 1.',
    events: buildEvents(ROMANCE_ANONIMO_MEASURES),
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
    category: 'folk',
    popularityRank: 24,
    accentColor: '#0D9488',
    practiceTip:
      'Lean gently into the Dorian F#5 notes in measures 7 and 11 — this ballad shines on flute and classical guitar.',
    events: buildEvents(SCARBOROUGH_FAIR_MEASURES),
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
    category: 'folk',
    popularityRank: 25,
    accentColor: '#A16207',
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
    category: 'study',
    popularityRank: 26,
    accentColor: '#57534E',
    practiceTip:
      'Alternate your right-hand index (i) and middle (m) fingers on every pluck while letting each note ring gently.',
    events: buildEvents(C_MAJOR_SCALE_MEASURES),
  },
  {
    id: 'baa-baa-black-sheep',
    title: 'Baa, Baa, Black Sheep',
    subtitle: 'Classic Nursery Rhyme · C Major',
    composer: 'Traditional',
    difficulty: 'Starter',
    keySignature: 'C Major',
    timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
    defaultBpm: 92,
    totalMeasures: 12,
    measuresPerSystem: 4,
    category: 'rhyme',
    popularityRank: 27,
    accentColor: '#475569',
    practiceTip:
      'Keep the steady quarter-note bounce in the opening line, then play the eighth notes lightly with alternating fingers.',
    events: buildEvents(BAA_BAA_BLACK_SHEEP_MEASURES),
  },
  {
    id: 'yankee-doodle',
    title: 'Yankee Doodle',
    subtitle: 'Lively Traditional Rhyme · C Major',
    composer: 'Traditional',
    difficulty: 'Starter',
    keySignature: 'C Major',
    timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
    defaultBpm: 112,
    totalMeasures: 8,
    measuresPerSystem: 4,
    category: 'rhyme',
    popularityRank: 28,
    accentColor: '#2563EB',
    practiceTip:
      'Feel a crisp march pulse and watch the quick dip down to open B and G in measure 7 before resolving to C4.',
    events: buildEvents(YANKEE_DOODLE_MEASURES),
  },
  {
    id: 'ring-around-the-rosie',
    title: 'Ring Around the Rosie',
    subtitle: 'Circle Game Rhyme · C Major',
    composer: 'Traditional',
    difficulty: 'Starter',
    keySignature: 'C Major',
    timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
    defaultBpm: 100,
    totalMeasures: 8,
    measuresPerSystem: 4,
    category: 'rhyme',
    popularityRank: 29,
    accentColor: '#EC4899',
    practiceTip:
      'Let the half-note rests breathe naturally between phrases, and brighten the tone on the higher A4 note.',
    events: buildEvents(RING_AROUND_ROSIE_MEASURES),
  },
  {
    id: 'three-blind-mice',
    title: 'Three Blind Mice',
    subtitle: 'Traditional Round Rhyme · C Major',
    composer: 'Traditional',
    difficulty: 'Beginner',
    keySignature: 'C Major',
    timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
    defaultBpm: 96,
    totalMeasures: 8,
    measuresPerSystem: 4,
    category: 'rhyme',
    popularityRank: 30,
    accentColor: '#059669',
    practiceTip:
      'Start slowly on measures 5–7 where the melody jumps up to C5 (1st fret, 2nd string) in running eighth notes.',
    events: buildEvents(THREE_BLIND_MICE_MEASURES),
  },
  {
    id: 'wheels-on-the-bus',
    title: 'The Wheels on the Bus',
    subtitle: 'Kids Sing-Along Rhyme · C Major',
    composer: 'Verna Hills',
    difficulty: 'Starter',
    keySignature: 'C Major',
    timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
    defaultBpm: 108,
    totalMeasures: 8,
    measuresPerSystem: 4,
    category: 'rhyme',
    popularityRank: 31,
    accentColor: '#EA580C',
    practiceTip:
      'Anchor the pickup open G string cleanly before climbing the bright C major arpeggio (C4–E4–G4).',
    events: buildEvents(WHEELS_ON_BUS_MEASURES),
  },
  {
    id: 'hickory-dickory-dock',
    title: 'Hickory Dickory Dock',
    subtitle: 'Waltz Time Nursery Rhyme · 3/4 (C Major)',
    composer: 'Traditional',
    difficulty: 'Beginner',
    keySignature: 'C Major',
    timeSignature: { beatsPerMeasure: 3, beatUnit: 4 },
    defaultBpm: 104,
    totalMeasures: 8,
    measuresPerSystem: 4,
    category: 'rhyme',
    popularityRank: 32,
    accentColor: '#9333EA',
    practiceTip:
      'Give beat 1 a gentle ticking accent in 3/4 time and reach smoothly up to C5 when the clock strikes one.',
    events: buildEvents(HICKORY_DICKORY_MEASURES),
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
