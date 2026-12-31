import { Song } from '../../types/music';
import { RawEvent, buildEvents } from '../songTypes';

// 4/4 time · G Major · Skip to My Lou
const SKIP_TO_MY_LOU_MEASURES: RawEvent[][] = [
  [
    { note: 'B4', duration: 'quarter', lyric: 'Fly' },
    { note: 'B4', duration: 'quarter', lyric: 'in' },
    { note: 'G4', duration: 'quarter', lyric: 'the' },
    { note: 'G4', duration: 'quarter', lyric: 'but-' },
  ],
  [
    { note: 'B4', duration: 'quarter', lyric: 'ter-' },
    { note: 'B4', duration: 'quarter', lyric: 'milk,' },
    { note: 'G4', duration: 'half', lyric: 'shoo,' },
  ],
  [
    { note: 'A4', duration: 'quarter', lyric: 'fly,' },
    { note: 'A4', duration: 'quarter', lyric: 'shoo!' },
    { note: 'F#4', duration: 'half', lyric: '' },
  ],
  [
    { note: 'D4', duration: 'quarter', lyric: 'Skip' },
    { note: 'F#4', duration: 'quarter', lyric: 'to' },
    { note: 'A4', duration: 'quarter', lyric: 'my' },
    { note: 'G4', duration: 'quarter', lyric: 'Lou,' },
  ],
  [
    { note: 'B4', duration: 'quarter', lyric: 'Skip,' },
    { note: 'B4', duration: 'quarter', lyric: 'skip,' },
    { note: 'G4', duration: 'quarter', lyric: 'skip' },
    { note: 'G4', duration: 'quarter', lyric: 'to' },
  ],
  [
    { note: 'B4', duration: 'quarter', lyric: 'my' },
    { note: 'B4', duration: 'quarter', lyric: 'Lou!' },
    { note: 'G4', duration: 'half', lyric: '' },
  ],
  [
    { note: 'A4', duration: 'quarter', lyric: 'Skip' },
    { note: 'A4', duration: 'quarter', lyric: 'to' },
    { note: 'F#4', duration: 'quarter', lyric: 'my' },
    { note: 'D4', duration: 'quarter', lyric: 'Lou,' },
  ],
  [
    { note: 'B4', duration: 'quarter', lyric: 'my' },
    { note: 'A4', duration: 'quarter', lyric: 'dar-' },
    { note: 'G4', duration: 'half', lyric: 'ling.' },
  ],
];

export const song: Song = {
  id: 'skip-to-my-lou',
  title: 'Skip to My Lou',
  subtitle: 'Lively Folk Play-Party Rhyme · G Major',
  composer: 'Traditional',
  difficulty: 'Beginner',
  keySignature: 'G Major',
  timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
  defaultBpm: 112,
  totalMeasures: 8,
  measuresPerSystem: 4,
  category: 'rhyme',
  popularityRank: 50,
  accentColor: '#16A34A',
  practiceTip:
    'Alternates cleanly between G-chord open strings (G4, B4) and D7 chord tones (D4, F#4, A4).',
  events: buildEvents(SKIP_TO_MY_LOU_MEASURES),
};

export default song;
