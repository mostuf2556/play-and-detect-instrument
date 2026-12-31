import { Song } from '../../types/music';
import { RawEvent, buildEvents } from '../songTypes';

// 4/4 time · G Major · Five Little Ducks
const FIVE_LITTLE_DUCKS_MEASURES: RawEvent[][] = [
  [
    { note: 'D4', duration: 'quarter', lyric: 'Five' },
    { note: 'G4', duration: 'quarter', lyric: 'lit-' },
    { note: 'G4', duration: 'quarter', lyric: 'tle' },
    { note: 'B4', duration: 'quarter', lyric: 'ducks' },
  ],
  [
    { note: 'A4', duration: 'quarter', lyric: 'went' },
    { note: 'G4', duration: 'quarter', lyric: 'out' },
    { note: 'A4', duration: 'half', lyric: 'one' },
  ],
  [
    { note: 'G4', duration: 'half', lyric: 'day,' },
    { note: 'D4', duration: 'quarter', lyric: 'O-' },
    { note: 'G4', duration: 'quarter', lyric: 'ver' },
  ],
  [
    { note: 'B4', duration: 'quarter', lyric: 'the' },
    { note: 'B4', duration: 'quarter', lyric: 'hill' },
    { note: 'A4', duration: 'half', lyric: 'and' },
  ],
  [
    { note: 'G4', duration: 'half', lyric: 'far' },
    { note: 'E4', duration: 'quarter', lyric: 'a-' },
    { note: 'D4', duration: 'quarter', lyric: 'way.' },
  ],
  [
    { note: 'G4', duration: 'quarter', lyric: 'Mo-' },
    { note: 'G4', duration: 'quarter', lyric: 'ther' },
    { note: 'B4', duration: 'quarter', lyric: 'duck' },
    { note: 'B4', duration: 'quarter', lyric: 'said,' },
  ],
  [
    { note: 'C5', duration: 'quarter', lyric: '"Quack,' },
    { note: 'B4', duration: 'quarter', lyric: 'quack,' },
    { note: 'A4', duration: 'quarter', lyric: 'quack,' },
    { note: 'G4', duration: 'quarter', lyric: 'quack,"' },
  ],
  [
    { note: 'A4', duration: 'quarter', lyric: 'Only' },
    { note: 'F#4', duration: 'quarter', lyric: 'four' },
    { note: 'G4', duration: 'half', lyric: 'came' },
  ],
];

export const song: Song = {
  id: 'five-little-ducks',
  title: 'Five Little Ducks',
  subtitle: 'Counting Sing-Along Rhyme · G Major',
  composer: 'Traditional',
  difficulty: 'Starter',
  keySignature: 'G Major',
  timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
  defaultBpm: 96,
  totalMeasures: 8,
  measuresPerSystem: 4,
  category: 'rhyme',
  popularityRank: 45,
  accentColor: '#CA8A04',
  practiceTip:
    'Built around the bright G major open triad (D4–G4–B4) with one crisp step up to C5 on the quacks.',
  events: buildEvents(FIVE_LITTLE_DUCKS_MEASURES),
};

export default song;
