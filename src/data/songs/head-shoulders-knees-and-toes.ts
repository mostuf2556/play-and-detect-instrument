import { Song } from '../../types/music';
import { RawEvent, buildEvents } from '../songTypes';

// 4/4 time · C Major · Head, Shoulders, Knees and Toes
const HEAD_SHOULDERS_MEASURES: RawEvent[][] = [
  [
    { note: 'C4', duration: 'quarter', lyric: 'Head,' },
    { note: 'D4', duration: 'quarter', lyric: 'shoul-' },
    { note: 'E4', duration: 'quarter', lyric: 'ders,' },
    { note: 'C4', duration: 'quarter', lyric: 'knees' },
  ],
  [
    { note: 'E4', duration: 'quarter', lyric: 'and' },
    { note: 'G4', duration: 'half', lyric: 'toes,' },
    { note: 'E4', duration: 'quarter', lyric: 'knees' },
  ],
  [
    { note: 'D4', duration: 'quarter', lyric: 'and' },
    { note: 'C4', duration: 'half', lyric: 'toes.' },
    { note: 'G4', duration: 'quarter', lyric: 'Head,' },
  ],
  [
    { note: 'F4', duration: 'quarter', lyric: 'shoul-' },
    { note: 'E4', duration: 'quarter', lyric: 'ders,' },
    { note: 'D4', duration: 'half', lyric: 'knees' },
  ],
  [
    { note: 'E4', duration: 'quarter', lyric: 'and' },
    { note: 'G4', duration: 'half', lyric: 'toes,' },
    { note: 'E4', duration: 'quarter', lyric: 'knees' },
  ],
  [
    { note: 'D4', duration: 'quarter', lyric: 'and' },
    { note: 'C4', duration: 'half', lyric: 'toes,' },
    { note: 'C4', duration: 'quarter', lyric: 'And' },
  ],
  [
    { note: 'A4', duration: 'quarter', lyric: 'eyes' },
    { note: 'G4', duration: 'quarter', lyric: 'and' },
    { note: 'F4', duration: 'quarter', lyric: 'ears' },
    { note: 'E4', duration: 'quarter', lyric: 'and' },
  ],
  [
    { note: 'D4', duration: 'quarter', lyric: 'mouth' },
    { note: 'E4', duration: 'quarter', lyric: 'and' },
    { note: 'C4', duration: 'half', lyric: 'nose!' },
  ],
];

export const song: Song = {
  id: 'head-shoulders-knees-and-toes',
  title: 'Head, Shoulders, Knees and Toes',
  subtitle: 'Action Sing-Along Rhyme · C Major',
  composer: 'Traditional',
  difficulty: 'Starter',
  keySignature: 'C Major',
  timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
  defaultBpm: 108,
  totalMeasures: 8,
  measuresPerSystem: 4,
  category: 'rhyme',
  popularityRank: 38,
  accentColor: '#E11D48',
  practiceTip:
    'Easy stepping scale patterns up and down between C4 and A4—try speeding up gradually once each note rings clean.',
  events: buildEvents(HEAD_SHOULDERS_MEASURES),
};

export default song;
