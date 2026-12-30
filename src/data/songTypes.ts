import { MusicEvent, NoteDuration, Song } from '../types/music';

/** Lightweight song metadata stored in the library index (no note events loaded until needed). */
export type SongSummary = Omit<Song, 'events'>;

export interface NoteSpec {
  written: string;
  writtenMidi: number;
  solfege: string;
  string: 1 | 2 | 3 | 4 | 5 | 6;
  fret: number;
  finger: 0 | 1 | 2 | 3 | 4;
  accidental?: 'sharp' | 'flat' | 'natural';
}

export const GUITAR_NOTES: Record<string, NoteSpec> = {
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

export const DURATION_BEATS: Record<NoteDuration, number> = {
  whole: 4,
  'dotted-half': 3,
  half: 2,
  'dotted-quarter': 1.5,
  quarter: 1,
  eighth: 0.5,
};

export type RawEvent =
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

export function buildEvents(measures: RawEvent[][]): MusicEvent[] {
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

export function getFirstPlayableIndex(song: Pick<Song, 'events'>): number {
  const idx = song.events.findIndex((e) => !e.isRest);
  return idx >= 0 ? idx : 0;
}

export function getNextPlayableIndex(
  song: Pick<Song, 'events'>,
  currentIndex: number
): number {
  for (let i = currentIndex + 1; i < song.events.length; i++) {
    if (!song.events[i].isRest) return i;
  }
  return -1;
}

export function getPrevPlayableIndex(
  song: Pick<Song, 'events'>,
  currentIndex: number
): number {
  for (let i = currentIndex - 1; i >= 0; i--) {
    if (!song.events[i].isRest) return i;
  }
  return -1;
}
