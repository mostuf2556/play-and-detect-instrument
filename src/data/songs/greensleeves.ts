import { Song } from '../../types/music';
import { RawEvent, buildEvents } from '../songTypes';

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

export const song: Song = {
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
};

export default song;
