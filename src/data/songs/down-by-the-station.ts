import { Song } from '../../types/music';
import { RawEvent, buildEvents } from '../songTypes';

// 4/4 time · G Major · Down by the Station
const DOWN_BY_STATION_MEASURES: RawEvent[][] = [
  [
    { note: 'D4', duration: 'quarter', lyric: 'Down' },
    { note: 'G4', duration: 'quarter', lyric: 'by' },
    { note: 'G4', duration: 'quarter', lyric: 'the' },
    { note: 'B4', duration: 'quarter', lyric: 'sta-' },
  ],
  [
    { note: 'B4', duration: 'half', lyric: 'tion,' },
    { note: 'D5', duration: 'quarter', lyric: 'ear-' },
    { note: 'B4', duration: 'quarter', lyric: 'ly' },
  ],
  [
    { note: 'C5', duration: 'quarter', lyric: 'in' },
    { note: 'A4', duration: 'quarter', lyric: 'the' },
    { note: 'G4', duration: 'half', lyric: 'morn-' },
  ],
  [
    { note: 'F#4', duration: 'quarter', lyric: 'ing,' },
    { note: 'D4', duration: 'quarter', lyric: 'See' },
    { note: 'G4', duration: 'quarter', lyric: 'the' },
    { note: 'A4', duration: 'quarter', lyric: 'lit-' },
  ],
  [
    { note: 'B4', duration: 'quarter', lyric: 'tle' },
    { note: 'G4', duration: 'quarter', lyric: 'puf-' },
    { note: 'A4', duration: 'quarter', lyric: 'fer-' },
    { note: 'B4', duration: 'quarter', lyric: 'bel-' },
  ],
  [
    { note: 'C5', duration: 'half', lyric: 'lies' },
    { note: 'A4', duration: 'quarter', lyric: 'all' },
    { note: 'G4', duration: 'quarter', lyric: 'in' },
  ],
  [
    { note: 'B4', duration: 'quarter', lyric: 'a' },
    { note: 'A4', duration: 'quarter', lyric: 'row!' },
    { note: 'F#4', duration: 'quarter', lyric: 'Toot,' },
    { note: 'D4', duration: 'quarter', lyric: 'toot!' },
  ],
  [
    { note: 'G4', duration: 'whole', lyric: '' },
  ],
];

export const song: Song = {
  id: 'down-by-the-station',
  title: 'Down by the Station',
  subtitle: 'Train Chugging Sing-Along Rhyme · G Major',
  composer: 'Traditional',
  difficulty: 'Starter',
  keySignature: 'G Major',
  timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
  defaultBpm: 104,
  totalMeasures: 8,
  measuresPerSystem: 4,
  category: 'rhyme',
  popularityRank: 64,
  accentColor: '#D97706',
  practiceTip:
    'Chug evenly through the quarter notes on open strings D4, G4, and B4—prepare F#4 cleanly before resolving.',
  events: buildEvents(DOWN_BY_STATION_MEASURES),
};

export default song;
