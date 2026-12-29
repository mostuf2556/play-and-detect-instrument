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
  G3: { written: 'G3', writtenMidi: 55, solfege: 'Sol', string: 6, fret: 3, finger: 3 },
  A3: { written: 'A3', writtenMidi: 57, solfege: 'La', string: 5, fret: 0, finger: 0 },
  B3: { written: 'B3', writtenMidi: 59, solfege: 'Ti', string: 5, fret: 2, finger: 2 },
  C4: { written: 'C4', writtenMidi: 60, solfege: 'Do', string: 5, fret: 3, finger: 3 },
  D4: { written: 'D4', writtenMidi: 62, solfege: 'Re', string: 4, fret: 0, finger: 0 },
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
  A4: { written: 'A4', writtenMidi: 69, solfege: 'La', string: 3, fret: 2, finger: 2 },
  B4: { written: 'B4', writtenMidi: 71, solfege: 'Ti', string: 2, fret: 0, finger: 0 },
  C5: { written: 'C5', writtenMidi: 72, solfege: 'Do', string: 2, fret: 1, finger: 1 },
  D5: { written: 'D5', writtenMidi: 74, solfege: 'Re', string: 2, fret: 3, finger: 3 },
  E5: { written: 'E5', writtenMidi: 76, solfege: 'Mi', string: 1, fret: 0, finger: 0 },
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
    subtitle: 'Symphony No. 9 Theme · First-Position Melody',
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
