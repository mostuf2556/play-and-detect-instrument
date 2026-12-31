import { Song } from '../../types/music';
import { RawEvent, buildEvents } from '../songTypes';

// 4/4 time · G Major · Old King Cole
const OLD_KING_COLE_MEASURES: RawEvent[][] = [
  [
    { note: 'D4', duration: 'quarter', lyric: 'Old' },
    { note: 'G4', duration: 'quarter', lyric: 'King' },
    { note: 'G4', duration: 'quarter', lyric: 'Cole' },
    { note: 'G4', duration: 'quarter', lyric: 'was' },
  ],
  [
    { note: 'A4', duration: 'quarter', lyric: 'a' },
    { note: 'B4', duration: 'quarter', lyric: 'mer-' },
    { note: 'A4', duration: 'quarter', lyric: 'ry' },
    { note: 'G4', duration: 'quarter', lyric: 'old' },
  ],
  [
    { note: 'F#4', duration: 'half', lyric: 'soul,' },
    { note: 'D4', duration: 'quarter', lyric: 'And' },
    { note: 'D4', duration: 'quarter', lyric: 'a' },
  ],
  [
    { note: 'G4', duration: 'quarter', lyric: 'mer-' },
    { note: 'A4', duration: 'quarter', lyric: 'ry' },
    { note: 'B4', duration: 'quarter', lyric: 'old' },
    { note: 'G4', duration: 'quarter', lyric: 'soul' },
  ],
  [
    { note: 'A4', duration: 'quarter', lyric: 'was' },
    { note: 'D4', duration: 'quarter', lyric: 'he!' },
    { note: 'B4', duration: 'quarter', lyric: 'He' },
    { note: 'C5', duration: 'quarter', lyric: 'called' },
  ],
  [
    { note: 'D5', duration: 'quarter', lyric: 'for' },
    { note: 'D5', duration: 'quarter', lyric: 'his' },
    { note: 'C5', duration: 'quarter', lyric: 'pipe' },
    { note: 'B4', duration: 'quarter', lyric: 'and' },
  ],
  [
    { note: 'A4', duration: 'quarter', lyric: 'called' },
    { note: 'G4', duration: 'quarter', lyric: 'for' },
    { note: 'F#4', duration: 'quarter', lyric: 'his' },
    { note: 'D4', duration: 'quarter', lyric: 'bowl,' },
  ],
  [
    { note: 'G4', duration: 'quarter', lyric: 'And' },
    { note: 'A4', duration: 'quarter', lyric: 'fid-' },
    { note: 'G4', duration: 'half', lyric: 'dlers!' },
  ],
];

export const song: Song = {
  id: 'old-king-cole',
  title: 'Old King Cole',
  subtitle: 'Traditional English Rhyme · G Major',
  composer: 'Traditional English',
  difficulty: 'Beginner',
  keySignature: 'G Major',
  timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
  defaultBpm: 108,
  totalMeasures: 8,
  measuresPerSystem: 4,
  category: 'rhyme',
  popularityRank: 56,
  accentColor: '#9F1239',
  practiceTip:
    'Watch the clean jump down from A4 to open D4 in bar 5 before climbing up to D5 on the 2nd string.',
  events: buildEvents(OLD_KING_COLE_MEASURES),
};

export default song;
