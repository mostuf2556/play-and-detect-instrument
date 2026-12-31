import { Song } from '../../types/music';
import { RawEvent, buildEvents } from '../songTypes';

// 4/4 time · C Major · A-Tisket, A-Tasket
const ATISKET_MEASURES: RawEvent[][] = [
  [
    { note: 'G4', duration: 'quarter', lyric: 'A-' },
    { note: 'G4', duration: 'quarter', lyric: 'tis-' },
    { note: 'E4', duration: 'quarter', lyric: 'ket,' },
    { note: 'A4', duration: 'quarter', lyric: 'a-' },
  ],
  [
    { note: 'G4', duration: 'quarter', lyric: 'tas-' },
    { note: 'E4', duration: 'half', lyric: 'ket,' },
    { note: 'G4', duration: 'quarter', lyric: 'A' },
  ],
  [
    { note: 'G4', duration: 'quarter', lyric: 'green' },
    { note: 'E4', duration: 'quarter', lyric: 'and' },
    { note: 'A4', duration: 'quarter', lyric: 'yel-' },
    { note: 'G4', duration: 'quarter', lyric: 'low' },
  ],
  [
    { note: 'E4', duration: 'half', lyric: 'bas-' },
    { note: 'C4', duration: 'half', lyric: 'ket.' },
  ],
  [
    { note: 'G4', duration: 'quarter', lyric: 'I' },
    { note: 'G4', duration: 'quarter', lyric: 'wrote' },
    { note: 'E4', duration: 'quarter', lyric: 'a' },
    { note: 'A4', duration: 'quarter', lyric: 'let-' },
  ],
  [
    { note: 'G4', duration: 'quarter', lyric: 'ter' },
    { note: 'E4', duration: 'quarter', lyric: 'to' },
    { note: 'G4', duration: 'quarter', lyric: 'my' },
    { note: 'G4', duration: 'quarter', lyric: 'friend,' },
  ],
  [
    { note: 'A4', duration: 'quarter', lyric: 'And' },
    { note: 'G4', duration: 'quarter', lyric: 'on' },
    { note: 'F4', duration: 'quarter', lyric: 'the' },
    { note: 'E4', duration: 'quarter', lyric: 'way' },
  ],
  [
    { note: 'D4', duration: 'half', lyric: 'I' },
    { note: 'C4', duration: 'half', lyric: 'dropped' },
  ],
];

export const song: Song = {
  id: 'a-tisket-a-tasket',
  title: 'A-Tisket, A-Tasket',
  subtitle: 'Playground Circle Rhyme · C Major',
  composer: 'Traditional',
  difficulty: 'Starter',
  keySignature: 'C Major',
  timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
  defaultBpm: 104,
  totalMeasures: 8,
  measuresPerSystem: 4,
  category: 'rhyme',
  popularityRank: 60,
  accentColor: '#16A34A',
  practiceTip:
    'Built around the classic childhood G–E–A motif—stay relaxed on the 3rd string and resolve softly to C4.',
  events: buildEvents(ATISKET_MEASURES),
};

export default song;
