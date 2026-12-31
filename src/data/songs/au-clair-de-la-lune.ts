import { Song } from '../../types/music';
import { RawEvent, buildEvents } from '../songTypes';

// 4/4 time · C Major · Au Clair de la Lune
const AU_CLAIR_MEASURES: RawEvent[][] = [
  [
    { note: 'C4', duration: 'quarter', lyric: 'Au' },
    { note: 'C4', duration: 'quarter', lyric: 'clair' },
    { note: 'C4', duration: 'quarter', lyric: 'de' },
    { note: 'D4', duration: 'quarter', lyric: 'la' },
  ],
  [
    { note: 'E4', duration: 'half', lyric: 'lu-' },
    { note: 'D4', duration: 'half', lyric: 'ne,' },
  ],
  [
    { note: 'C4', duration: 'quarter', lyric: 'Mon' },
    { note: 'E4', duration: 'quarter', lyric: 'a-' },
    { note: 'D4', duration: 'quarter', lyric: 'mi' },
    { note: 'D4', duration: 'quarter', lyric: 'Pier-' },
  ],
  [
    { note: 'C4', duration: 'whole', lyric: 'rot,' },
  ],
  [
    { note: 'D4', duration: 'quarter', lyric: 'Prê-' },
    { note: 'D4', duration: 'quarter', lyric: 'te-' },
    { note: 'D4', duration: 'quarter', lyric: 'moi' },
    { note: 'D4', duration: 'quarter', lyric: 'ta' },
  ],
  [
    { note: 'A3', duration: 'half', lyric: 'plu-' },
    { note: 'A3', duration: 'half', lyric: 'me,' },
  ],
  [
    { note: 'D4', duration: 'quarter', lyric: 'Pour' },
    { note: 'C4', duration: 'quarter', lyric: 'é-' },
    { note: 'B3', duration: 'quarter', lyric: 'crire' },
    { note: 'A3', duration: 'quarter', lyric: 'un' },
  ],
  [
    { note: 'G3', duration: 'whole', lyric: 'mot.' },
  ],
];

export const song: Song = {
  id: 'au-clair-de-la-lune',
  title: 'Au Clair de la Lune',
  subtitle: 'Traditional French Lullaby · C Major',
  composer: 'Traditional French',
  difficulty: 'Starter',
  keySignature: 'C Major',
  timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
  defaultBpm: 88,
  totalMeasures: 8,
  measuresPerSystem: 4,
  category: 'rhyme',
  popularityRank: 61,
  accentColor: '#3B82F6',
  practiceTip:
    'One of the gentlest melodies to start reading music: slow quarter and half notes moving smoothly between strings 6, 5, and 4.',
  events: buildEvents(AU_CLAIR_MEASURES),
};

export default song;
