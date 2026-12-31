import { Song } from '../../types/music';
import { RawEvent, buildEvents } from '../songTypes';

// 4/4 time · C Major · Mary, Mary, Quite Contrary
const MARY_CONTRARY_MEASURES: RawEvent[][] = [
  [
    { note: 'E4', duration: 'quarter', lyric: 'Ma-' },
    { note: 'G4', duration: 'quarter', lyric: 'ry,' },
    { note: 'E4', duration: 'quarter', lyric: 'Ma-' },
    { note: 'G4', duration: 'quarter', lyric: 'ry,' },
  ],
  [
    { note: 'A4', duration: 'quarter', lyric: 'quite' },
    { note: 'G4', duration: 'quarter', lyric: 'con-' },
    { note: 'F4', duration: 'quarter', lyric: 'tra-' },
    { note: 'E4', duration: 'quarter', lyric: 'ry,' },
  ],
  [
    { note: 'D4', duration: 'quarter', lyric: 'How' },
    { note: 'E4', duration: 'quarter', lyric: 'does' },
    { note: 'F4', duration: 'quarter', lyric: 'your' },
    { note: 'D4', duration: 'quarter', lyric: 'gar-' },
  ],
  [
    { note: 'E4', duration: 'half', lyric: 'den' },
    { note: 'C4', duration: 'half', lyric: 'grow?' },
  ],
  [
    { note: 'G4', duration: 'quarter', lyric: 'With' },
    { note: 'C5', duration: 'quarter', lyric: 'sil-' },
    { note: 'C5', duration: 'quarter', lyric: 'ver' },
    { note: 'B4', duration: 'quarter', lyric: 'bells,' },
  ],
  [
    { note: 'A4', duration: 'quarter', lyric: 'and' },
    { note: 'G4', duration: 'quarter', lyric: 'cock-' },
    { note: 'F4', duration: 'quarter', lyric: 'le-' },
    { note: 'E4', duration: 'quarter', lyric: 'shells,' },
  ],
  [
    { note: 'D4', duration: 'quarter', lyric: 'And' },
    { note: 'E4', duration: 'quarter', lyric: 'pre-' },
    { note: 'F4', duration: 'quarter', lyric: 'tty' },
    { note: 'G4', duration: 'quarter', lyric: 'maids' },
  ],
  [
    { note: 'D4', duration: 'half', lyric: 'in' },
    { note: 'C4', duration: 'half', lyric: 'row.' },
  ],
];

export const song: Song = {
  id: 'mary-mary-quite-contrary',
  title: 'Mary, Mary, Quite Contrary',
  subtitle: 'Garden Nursery Rhyme · C Major',
  composer: 'Traditional',
  difficulty: 'Starter',
  keySignature: 'C Major',
  timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
  defaultBpm: 98,
  totalMeasures: 8,
  measuresPerSystem: 4,
  category: 'rhyme',
  popularityRank: 48,
  accentColor: '#10B981',
  practiceTip:
    'Even quarter notes make this great for alternating right-hand i-m plucking before descending from C5 in bar 5.',
  events: buildEvents(MARY_CONTRARY_MEASURES),
};

export default song;
