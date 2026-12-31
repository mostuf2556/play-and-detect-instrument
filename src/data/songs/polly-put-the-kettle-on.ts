import { Song } from '../../types/music';
import { RawEvent, buildEvents } from '../songTypes';

// 4/4 time · G Major · Polly Put the Kettle On
const POLLY_KETTLE_MEASURES: RawEvent[][] = [
  [
    { note: 'D5', duration: 'quarter', lyric: 'Pol-' },
    { note: 'D5', duration: 'quarter', lyric: 'ly' },
    { note: 'B4', duration: 'quarter', lyric: 'put' },
    { note: 'G4', duration: 'quarter', lyric: 'the' },
  ],
  [
    { note: 'C5', duration: 'quarter', lyric: 'ket-' },
    { note: 'C5', duration: 'quarter', lyric: 'tle' },
    { note: 'A4', duration: 'half', lyric: 'on,' },
  ],
  [
    { note: 'D5', duration: 'quarter', lyric: 'Pol-' },
    { note: 'D5', duration: 'quarter', lyric: 'ly' },
    { note: 'B4', duration: 'quarter', lyric: 'put' },
    { note: 'G4', duration: 'quarter', lyric: 'the' },
  ],
  [
    { note: 'A4', duration: 'quarter', lyric: 'ket-' },
    { note: 'F#4', duration: 'quarter', lyric: 'tle' },
    { note: 'D4', duration: 'half', lyric: 'on,' },
  ],
  [
    { note: 'D5', duration: 'quarter', lyric: 'Pol-' },
    { note: 'D5', duration: 'quarter', lyric: 'ly' },
    { note: 'B4', duration: 'quarter', lyric: 'put' },
    { note: 'G4', duration: 'quarter', lyric: 'the' },
  ],
  [
    { note: 'C5', duration: 'quarter', lyric: 'ket-' },
    { note: 'C5', duration: 'quarter', lyric: 'tle' },
    { note: 'A4', duration: 'half', lyric: 'on,' },
  ],
  [
    { note: 'B4', duration: 'quarter', lyric: "We'll" },
    { note: 'C5', duration: 'quarter', lyric: 'all' },
    { note: 'A4', duration: 'quarter', lyric: 'have' },
    { note: 'F#4', duration: 'quarter', lyric: 'tea.' },
  ],
  [
    { note: 'G4', duration: 'whole', lyric: '' },
  ],
];

export const song: Song = {
  id: 'polly-put-the-kettle-on',
  title: 'Polly Put the Kettle On',
  subtitle: 'Traditional British Rhyme · G Major',
  composer: 'Traditional English',
  difficulty: 'Beginner',
  keySignature: 'G Major',
  timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
  defaultBpm: 112,
  totalMeasures: 8,
  measuresPerSystem: 4,
  category: 'rhyme',
  popularityRank: 55,
  accentColor: '#DC2626',
  practiceTip:
    'Great sequence practice: bar 1 steps down G major (D5–B4–G4), bar 2 drops cleanly onto C5–A4.',
  events: buildEvents(POLLY_KETTLE_MEASURES),
};

export default song;
