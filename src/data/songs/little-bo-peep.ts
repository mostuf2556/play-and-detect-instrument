import { Song } from '../../types/music';
import { RawEvent, buildEvents } from '../songTypes';

// 6/8 time (3.0 quarter beats/bar) · G Major · Little Bo-Peep
const LITTLE_BO_PEEP_MEASURES: RawEvent[][] = [
  [
    { note: 'D4', duration: 'quarter', lyric: 'Lit-' },
    { note: 'E4', duration: 'eighth', lyric: 'tle' },
    { note: 'G4', duration: 'quarter', lyric: 'Bo-' },
    { note: 'A4', duration: 'eighth', lyric: 'Peep' },
  ],
  [
    { note: 'B4', duration: 'quarter', lyric: 'has' },
    { note: 'A4', duration: 'eighth', lyric: 'lost' },
    { note: 'G4', duration: 'dotted-quarter', lyric: 'her' },
  ],
  [
    { note: 'E4', duration: 'quarter', lyric: 'sheep,' },
    { note: 'G4', duration: 'eighth', lyric: 'And' },
    { note: 'A4', duration: 'quarter', lyric: "does-" },
    { note: 'B4', duration: 'eighth', lyric: "n't" },
  ],
  [
    { note: 'A4', duration: 'quarter', lyric: 'know' },
    { note: 'G4', duration: 'eighth', lyric: 'where' },
    { note: 'D4', duration: 'dotted-quarter', lyric: 'to' },
  ],
  [
    { note: 'G4', duration: 'dotted-quarter', lyric: 'find' },
    { note: 'A4', duration: 'dotted-quarter', lyric: 'them.' },
  ],
  [
    { note: 'B4', duration: 'quarter', lyric: 'Leave' },
    { note: 'B4', duration: 'eighth', lyric: 'them' },
    { note: 'C5', duration: 'quarter', lyric: 'a-' },
    { note: 'B4', duration: 'eighth', lyric: 'lone,' },
  ],
  [
    { note: 'A4', duration: 'quarter', lyric: 'and' },
    { note: 'G4', duration: 'eighth', lyric: "they'll" },
    { note: 'E4', duration: 'quarter', lyric: 'come' },
    { note: 'D4', duration: 'eighth', lyric: 'home,' },
  ],
  [
    { note: 'A4', duration: 'quarter', lyric: 'wag-' },
    { note: 'F#4', duration: 'eighth', lyric: 'ging' },
    { note: 'G4', duration: 'dotted-quarter', lyric: 'home.' },
  ],
];

export const song: Song = {
  id: 'little-bo-peep',
  title: 'Little Bo-Peep',
  subtitle: '6/8 Shepherdess Rhyme · G Major',
  composer: 'Traditional',
  difficulty: 'Beginner',
  keySignature: 'G Major',
  timeSignature: { beatsPerMeasure: 6, beatUnit: 8 },
  defaultBpm: 92,
  totalMeasures: 8,
  measuresPerSystem: 4,
  category: 'rhyme',
  popularityRank: 47,
  accentColor: '#EC4899',
  practiceTip:
    'Keep a relaxed pastoral 6/8 swing and prepare your 4th finger cleanly for the leading F#4 in the final bar.',
  events: buildEvents(LITTLE_BO_PEEP_MEASURES),
};

export default song;
