import { Song } from '../../types/music';
import { RawEvent, buildEvents } from '../songTypes';

// 4/4 time · G Major · Sing a Song of Sixpence
const SIXPENCE_MEASURES: RawEvent[][] = [
  [
    { note: 'G4', duration: 'quarter', lyric: 'Sing' },
    { note: 'G4', duration: 'quarter', lyric: 'a' },
    { note: 'A4', duration: 'quarter', lyric: 'song' },
    { note: 'F#4', duration: 'quarter', lyric: 'of' },
  ],
  [
    { note: 'G4', duration: 'half', lyric: 'six-' },
    { note: 'D4', duration: 'quarter', lyric: 'pence,' },
    { note: 'D4', duration: 'quarter', lyric: 'a' },
  ],
  [
    { note: 'G4', duration: 'quarter', lyric: 'pock-' },
    { note: 'G4', duration: 'quarter', lyric: 'et' },
    { note: 'A4', duration: 'quarter', lyric: 'full' },
    { note: 'F#4', duration: 'quarter', lyric: 'of' },
  ],
  [
    { note: 'G4', duration: 'dotted-half', lyric: 'rye.' },
    { note: 'D4', duration: 'quarter', lyric: 'Four' },
  ],
  [
    { note: 'B4', duration: 'quarter', lyric: 'and' },
    { note: 'B4', duration: 'quarter', lyric: 'twen-' },
    { note: 'C5', duration: 'quarter', lyric: 'ty' },
    { note: 'B4', duration: 'quarter', lyric: 'black-' },
  ],
  [
    { note: 'A4', duration: 'half', lyric: 'birds' },
    { note: 'G4', duration: 'quarter', lyric: 'baked' },
    { note: 'D4', duration: 'quarter', lyric: 'in' },
  ],
  [
    { note: 'E4', duration: 'quarter', lyric: 'a' },
    { note: 'G4', duration: 'quarter', lyric: 'pie!' },
    { note: 'A4', duration: 'quarter', lyric: 'When' },
    { note: 'F#4', duration: 'quarter', lyric: 'it' },
  ],
  [
    { note: 'G4', duration: 'whole', lyric: 'rings!' },
  ],
];

export const song: Song = {
  id: 'sing-a-song-of-sixpence',
  title: 'Sing a Song of Sixpence',
  subtitle: 'Traditional English Rhyme · G Major',
  composer: 'Traditional English',
  difficulty: 'Beginner',
  keySignature: 'G Major',
  timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
  defaultBpm: 108,
  totalMeasures: 8,
  measuresPerSystem: 4,
  category: 'rhyme',
  popularityRank: 54,
  accentColor: '#4338CA',
  practiceTip:
    'Enjoy the crisp open-G cadence and give the dotted-half "rye" three full steady beats before stepping up to B4.',
  events: buildEvents(SIXPENCE_MEASURES),
};

export default song;
