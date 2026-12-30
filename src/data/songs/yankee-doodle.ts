import { Song } from '../../types/music';
import { RawEvent, buildEvents } from '../songTypes';

// Yankee Doodle (C Major, 4/4, 8 measures)
const YANKEE_DOODLE_MEASURES: RawEvent[][] = [
  [
    { note: 'C4', duration: 'quarter', lyric: 'Yan-' },
    { note: 'C4', duration: 'quarter', lyric: 'kee' },
    { note: 'D4', duration: 'quarter', lyric: 'Doo-' },
    { note: 'E4', duration: 'quarter', lyric: 'dle' },
  ],
  [
    { note: 'C4', duration: 'quarter', lyric: 'went' },
    { note: 'E4', duration: 'quarter', lyric: 'to' },
    { note: 'D4', duration: 'half', lyric: 'town,' },
  ],
  [
    { note: 'C4', duration: 'quarter', lyric: 'rid-' },
    { note: 'C4', duration: 'quarter', lyric: 'ing' },
    { note: 'D4', duration: 'quarter', lyric: 'on' },
    { note: 'E4', duration: 'quarter', lyric: 'a' },
  ],
  [
    { note: 'C4', duration: 'half', lyric: 'po-' },
    { note: 'B3', duration: 'half', lyric: 'ny.' },
  ],
  [
    { note: 'C4', duration: 'quarter', lyric: 'Stuck' },
    { note: 'C4', duration: 'quarter', lyric: 'a' },
    { note: 'D4', duration: 'quarter', lyric: 'feath-' },
    { note: 'E4', duration: 'quarter', lyric: 'er' },
  ],
  [
    { note: 'F4', duration: 'quarter', lyric: 'in' },
    { note: 'E4', duration: 'quarter', lyric: 'his' },
    { note: 'D4', duration: 'quarter', lyric: 'cap' },
    { note: 'C4', duration: 'quarter', lyric: 'and' },
  ],
  [
    { note: 'B3', duration: 'quarter', lyric: 'called' },
    { note: 'G3', duration: 'quarter', lyric: 'it' },
    { note: 'A3', duration: 'quarter', lyric: 'mac-' },
    { note: 'B3', duration: 'quarter', lyric: 'a-' },
  ],
  [
    { note: 'C4', duration: 'half', lyric: 'ro-' },
    { note: 'C4', duration: 'half', lyric: 'ni!' },
  ],
];

export const song: Song = {
    id: 'yankee-doodle',
    title: 'Yankee Doodle',
    subtitle: 'Lively Traditional Rhyme · C Major',
    composer: 'Traditional',
    difficulty: 'Starter',
    keySignature: 'C Major',
    timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
    defaultBpm: 112,
    totalMeasures: 8,
    measuresPerSystem: 4,
    category: 'rhyme',
    popularityRank: 28,
    accentColor: '#2563EB',
    practiceTip:
      'Feel a crisp march pulse and watch the quick dip down to open B and G in measure 7 before resolving to C4.',
    events: buildEvents(YANKEE_DOODLE_MEASURES),
};

export default song;
