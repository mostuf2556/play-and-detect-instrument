import { Song } from '../../types/music';
import { RawEvent, buildEvents } from '../songTypes';

// 3/4 time · G Major · Three Little Kittens
const THREE_KITTENS_MEASURES: RawEvent[][] = [
  [
    { note: 'D4', duration: 'quarter', lyric: 'The' },
    { note: 'G4', duration: 'quarter', lyric: 'three' },
    { note: 'G4', duration: 'quarter', lyric: 'lit-' },
  ],
  [
    { note: 'B4', duration: 'half', lyric: 'tle' },
    { note: 'G4', duration: 'quarter', lyric: 'kit-' },
  ],
  [
    { note: 'A4', duration: 'quarter', lyric: 'tens' },
    { note: 'F#4', duration: 'quarter', lyric: 'lost' },
    { note: 'D4', duration: 'quarter', lyric: 'their' },
  ],
  [
    { note: 'G4', duration: 'half', lyric: 'mit-' },
    { note: 'D4', duration: 'quarter', lyric: 'tens,' },
  ],
  [
    { note: 'B4', duration: 'quarter', lyric: 'And' },
    { note: 'C5', duration: 'quarter', lyric: 'they' },
    { note: 'D5', duration: 'quarter', lyric: 'be-' },
  ],
  [
    { note: 'C5', duration: 'half', lyric: 'gan' },
    { note: 'A4', duration: 'quarter', lyric: 'to' },
  ],
  [
    { note: 'B4', duration: 'quarter', lyric: 'cry,' },
    { note: 'A4', duration: 'quarter', lyric: '"Oh,' },
    { note: 'F#4', duration: 'quarter', lyric: 'mo-' },
  ],
  [
    { note: 'G4', duration: 'dotted-half', lyric: 'ther!"' },
  ],
];

export const song: Song = {
  id: 'three-little-kittens',
  title: 'Three Little Kittens',
  subtitle: '3/4 Classic Nursery Rhyme · G Major',
  composer: 'Eliza Lee Cabot Follen',
  difficulty: 'Beginner',
  keySignature: 'G Major',
  timeSignature: { beatsPerMeasure: 3, beatUnit: 4 },
  defaultBpm: 96,
  totalMeasures: 8,
  measuresPerSystem: 4,
  category: 'rhyme',
  popularityRank: 58,
  accentColor: '#DB2777',
  practiceTip:
    'Count a smooth 1-2-3 waltz feel and let your ring finger step cleanly up to D5 in bar 5.',
  events: buildEvents(THREE_KITTENS_MEASURES),
};

export default song;
