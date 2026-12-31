import { Song } from '../../types/music';
import { RawEvent, buildEvents } from '../songTypes';

// 4/4 time · C Major · Hush, Little Baby
const HUSH_LITTLE_BABY_MEASURES: RawEvent[][] = [
  [
    { note: 'G4', duration: 'quarter', lyric: 'Hush,' },
    { note: 'E4', duration: 'eighth', lyric: 'lit-', beamGroup: 'hlb1' },
    { note: 'E4', duration: 'eighth', lyric: 'tle', beamGroup: 'hlb1' },
    { note: 'E4', duration: 'quarter', lyric: 'ba-' },
    { note: 'F4', duration: 'quarter', lyric: 'by,' },
  ],
  [
    { note: 'G4', duration: 'quarter', lyric: "don't" },
    { note: 'E4', duration: 'quarter', lyric: 'say' },
    { note: 'D4', duration: 'half', lyric: 'a' },
  ],
  [
    { note: 'D4', duration: 'half', lyric: 'word,' },
    { note: 'G4', duration: 'quarter', lyric: "Ma-" },
    { note: 'F4', duration: 'quarter', lyric: "ma's" },
  ],
  [
    { note: 'F4', duration: 'eighth', lyric: 'gon-', beamGroup: 'hlb4' },
    { note: 'F4', duration: 'eighth', lyric: 'na', beamGroup: 'hlb4' },
    { note: 'D4', duration: 'quarter', lyric: 'buy' },
    { note: 'D4', duration: 'quarter', lyric: 'you' },
    { note: 'E4', duration: 'quarter', lyric: 'a' },
  ],
  [
    { note: 'G4', duration: 'quarter', lyric: 'mock-' },
    { note: 'E4', duration: 'quarter', lyric: 'ing-' },
    { note: 'C4', duration: 'half', lyric: 'bird.' },
  ],
  [
    { note: 'E4', duration: 'quarter', lyric: 'And' },
    { note: 'G4', duration: 'quarter', lyric: 'if' },
    { note: 'G4', duration: 'quarter', lyric: 'that' },
    { note: 'A4', duration: 'quarter', lyric: 'mock-' },
  ],
  [
    { note: 'G4', duration: 'eighth', lyric: 'ing-', beamGroup: 'hlb7' },
    { note: 'F4', duration: 'eighth', lyric: 'bird', beamGroup: 'hlb7' },
    { note: 'E4', duration: 'quarter', lyric: "don't" },
    { note: 'D4', duration: 'half', lyric: 'sing,' },
  ],
  [
    { note: 'G4', duration: 'quarter', lyric: "Ma-" },
    { note: 'F4', duration: 'quarter', lyric: "ma's" },
    { note: 'D4', duration: 'quarter', lyric: 'gon-' },
    { note: 'C4', duration: 'quarter', lyric: 'na' },
  ],
];

export const song: Song = {
  id: 'hush-little-baby',
  title: 'Hush, Little Baby',
  subtitle: 'Traditional Folk Lullaby · C Major',
  composer: 'Traditional',
  difficulty: 'Starter',
  keySignature: 'C Major',
  timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
  defaultBpm: 84,
  totalMeasures: 8,
  measuresPerSystem: 4,
  category: 'rhyme',
  popularityRank: 37,
  accentColor: '#0D9488',
  practiceTip:
    'All melody notes stay cleanly within C4–A4 on strings 5, 4, and 3—ideal for relaxed bedtime tone.',
  events: buildEvents(HUSH_LITTLE_BABY_MEASURES),
};

export default song;
