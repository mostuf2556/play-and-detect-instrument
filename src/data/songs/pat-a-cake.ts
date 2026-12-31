import { Song } from '../../types/music';
import { RawEvent, buildEvents } from '../songTypes';

// 4/4 time · C Major · Pat-a-Cake, Pat-a-Cake
const PAT_A_CAKE_MEASURES: RawEvent[][] = [
  [
    { note: 'C4', duration: 'eighth', lyric: 'Pat-', beamGroup: 'pc1' },
    { note: 'C4', duration: 'eighth', lyric: 'a-', beamGroup: 'pc1' },
    { note: 'G4', duration: 'quarter', lyric: 'cake,' },
    { note: 'C4', duration: 'eighth', lyric: 'pat-', beamGroup: 'pc1b' },
    { note: 'C4', duration: 'eighth', lyric: 'a-', beamGroup: 'pc1b' },
    { note: 'G4', duration: 'quarter', lyric: 'cake,' },
  ],
  [
    { note: 'A4', duration: 'quarter', lyric: "ba-" },
    { note: 'G4', duration: 'quarter', lyric: "ker's" },
    { note: 'E4', duration: 'half', lyric: 'man,' },
  ],
  [
    { note: 'F4', duration: 'quarter', lyric: 'Bake' },
    { note: 'F4', duration: 'quarter', lyric: 'me' },
    { note: 'E4', duration: 'quarter', lyric: 'a' },
    { note: 'E4', duration: 'quarter', lyric: 'cake' },
  ],
  [
    { note: 'D4', duration: 'eighth', lyric: 'as', beamGroup: 'pc4' },
    { note: 'E4', duration: 'eighth', lyric: 'fast', beamGroup: 'pc4' },
    { note: 'F4', duration: 'quarter', lyric: 'as' },
    { note: 'D4', duration: 'half', lyric: 'you' },
  ],
  [
    { note: 'C4', duration: 'quarter', lyric: 'can!' },
    { note: 'E4', duration: 'quarter', lyric: 'Pat' },
    { note: 'G4', duration: 'quarter', lyric: 'it' },
    { note: 'G4', duration: 'quarter', lyric: 'and' },
  ],
  [
    { note: 'A4', duration: 'quarter', lyric: 'prick' },
    { note: 'G4', duration: 'quarter', lyric: 'it' },
    { note: 'E4', duration: 'half', lyric: 'and' },
  ],
  [
    { note: 'F4', duration: 'quarter', lyric: 'mark' },
    { note: 'E4', duration: 'quarter', lyric: 'it' },
    { note: 'D4', duration: 'quarter', lyric: 'with' },
    { note: 'D4', duration: 'quarter', lyric: 'a' },
  ],
  [
    { note: 'E4', duration: 'quarter', lyric: 'B,' },
    { note: 'D4', duration: 'quarter', lyric: 'for' },
    { note: 'C4', duration: 'half', lyric: 'me!' },
  ],
];

export const song: Song = {
  id: 'pat-a-cake',
  title: 'Pat-a-Cake, Pat-a-Cake',
  subtitle: 'Clapping Nursery Rhyme · C Major',
  composer: 'Traditional',
  difficulty: 'Starter',
  keySignature: 'C Major',
  timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
  defaultBpm: 100,
  totalMeasures: 8,
  measuresPerSystem: 4,
  category: 'rhyme',
  popularityRank: 44,
  accentColor: '#F59E0B',
  practiceTip:
    'Enjoy the crisp jump from 3rd-fret C4 up to open G4 at the start—let your ring finger stay poised above C4.',
  events: buildEvents(PAT_A_CAKE_MEASURES),
};

export default song;
