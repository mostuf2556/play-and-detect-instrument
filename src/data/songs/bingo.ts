import { Song } from '../../types/music';
import { RawEvent, buildEvents } from '../songTypes';

// 4/4 time · G Major · B-I-N-G-O
const BINGO_MEASURES: RawEvent[][] = [
  [
    { note: 'D4', duration: 'quarter', lyric: 'There' },
    { note: 'G4', duration: 'quarter', lyric: 'was' },
    { note: 'G4', duration: 'quarter', lyric: 'a' },
    { note: 'G4', duration: 'quarter', lyric: 'far-' },
  ],
  [
    { note: 'D4', duration: 'quarter', lyric: 'mer' },
    { note: 'E4', duration: 'quarter', lyric: 'had' },
    { note: 'E4', duration: 'quarter', lyric: 'a' },
    { note: 'D4', duration: 'quarter', lyric: 'dog,' },
  ],
  [
    { note: 'B4', duration: 'quarter', lyric: 'And' },
    { note: 'B4', duration: 'quarter', lyric: 'Bin-' },
    { note: 'C5', duration: 'quarter', lyric: 'go' },
    { note: 'C5', duration: 'quarter', lyric: 'was' },
  ],
  [
    { note: 'A4', duration: 'quarter', lyric: 'his' },
    { note: 'G4', duration: 'half', lyric: 'name-' },
    { note: 'G4', duration: 'quarter', lyric: 'o.' },
  ],
  [
    { note: 'B4', duration: 'half', lyric: 'B-' },
    { note: 'B4', duration: 'half', lyric: 'I-' },
  ],
  [
    { note: 'C5', duration: 'quarter', lyric: 'N-' },
    { note: 'C5', duration: 'quarter', lyric: 'G-' },
    { note: 'C5', duration: 'half', lyric: 'O!' },
  ],
  [
    { note: 'A4', duration: 'quarter', lyric: 'A-' },
    { note: 'A4', duration: 'quarter', lyric: 'B-' },
    { note: 'B4', duration: 'quarter', lyric: 'I-' },
    { note: 'B4', duration: 'quarter', lyric: 'N-' },
  ],
  [
    { note: 'G4', duration: 'quarter', lyric: 'G-' },
    { note: 'A4', duration: 'quarter', lyric: 'O,' },
    { note: 'G4', duration: 'half', lyric: 'Bin-' },
  ],
];

export const song: Song = {
  id: 'bingo',
  title: 'B-I-N-G-O',
  subtitle: 'Spelling Dog Rhyme · G Major',
  composer: 'Traditional',
  difficulty: 'Starter',
  keySignature: 'G Major',
  timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
  defaultBpm: 108,
  totalMeasures: 8,
  measuresPerSystem: 4,
  category: 'rhyme',
  popularityRank: 41,
  accentColor: '#9A3412',
  practiceTip:
    'Built heavily on open D4, G4, and B4 strings—keep the big spelling half-notes steady in bar 5.',
  events: buildEvents(BINGO_MEASURES),
};

export default song;
