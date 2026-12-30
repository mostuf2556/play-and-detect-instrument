import { Song } from '../../types/music';
import { RawEvent, buildEvents } from '../songTypes';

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

export const song: Song = {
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
};

export default song;
