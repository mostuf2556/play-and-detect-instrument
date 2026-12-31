import { Song } from '../../types/music';
import { RawEvent, buildEvents } from '../songTypes';

// 3/4 time · G Major · Lavender's Blue (Dilly Dilly)
const LAVENDERS_BLUE_MEASURES: RawEvent[][] = [
  [
    { note: 'D4', duration: 'quarter', lyric: "La-" },
    { note: 'D5', duration: 'quarter', lyric: "ven-" },
    { note: 'D5', duration: 'quarter', lyric: "der's" },
  ],
  [
    { note: 'D5', duration: 'half', lyric: 'blue,' },
    { note: 'B4', duration: 'quarter', lyric: 'dil-' },
  ],
  [
    { note: 'C5', duration: 'half', lyric: 'ly,' },
    { note: 'A4', duration: 'quarter', lyric: 'dil-' },
  ],
  [
    { note: 'B4', duration: 'half', lyric: 'ly,' },
    { note: 'G4', duration: 'quarter', lyric: "La-" },
  ],
  [
    { note: 'D4', duration: 'quarter', lyric: "ven-" },
    { note: 'G4', duration: 'quarter', lyric: "der's" },
    { note: 'G4', duration: 'quarter', lyric: 'green;' },
  ],
  [
    { note: 'G4', duration: 'half', lyric: 'When' },
    { note: 'F#4', duration: 'quarter', lyric: 'I' },
  ],
  [
    { note: 'G4', duration: 'quarter', lyric: 'am' },
    { note: 'B4', duration: 'quarter', lyric: 'king,' },
    { note: 'A4', duration: 'quarter', lyric: 'dil-' },
  ],
  [
    { note: 'G4', duration: 'dotted-half', lyric: 'ly!' },
  ],
];

export const song: Song = {
  id: 'lavenders-blue',
  title: "Lavender's Blue (Dilly Dilly)",
  subtitle: '3/4 English Folk Rhyme · G Major',
  composer: 'Traditional English',
  difficulty: 'Beginner',
  keySignature: 'G Major',
  timeSignature: { beatsPerMeasure: 3, beatUnit: 4 },
  defaultBpm: 92,
  totalMeasures: 8,
  measuresPerSystem: 4,
  category: 'rhyme',
  popularityRank: 62,
  accentColor: '#8B5CF6',
  practiceTip:
    'Enjoy the expressive octave leap from open D4 to D5 in bar 1, then step gracefully down in 3/4 waltz time.',
  events: buildEvents(LAVENDERS_BLUE_MEASURES),
};

export default song;
