import { Song } from '../../types/music';
import { RawEvent, buildEvents } from '../songTypes';

// 3/4 time · C Major · Rock-a-Bye Baby
const ROCK_A_BYE_MEASURES: RawEvent[][] = [
  [
    { note: 'E4', duration: 'half', lyric: 'Rock-' },
    { note: 'G4', duration: 'quarter', lyric: 'a-' },
  ],
  [{ note: 'E5', duration: 'dotted-half', lyric: 'bye' }],
  [
    { note: 'D5', duration: 'half', lyric: 'ba-' },
    { note: 'C5', duration: 'quarter', lyric: 'by,' },
  ],
  [
    { note: 'E4', duration: 'half', lyric: 'in' },
    { note: 'G4', duration: 'quarter', lyric: 'the' },
  ],
  [
    { note: 'C5', duration: 'half', lyric: 'tree-' },
    { note: 'A4', duration: 'quarter', lyric: 'top.' },
  ],
  [{ note: 'G4', duration: 'dotted-half', lyric: '' }],
  [
    { note: 'E4', duration: 'half', lyric: 'When' },
    { note: 'G4', duration: 'quarter', lyric: 'the' },
  ],
  [
    { note: 'C5', duration: 'half', lyric: 'wind' },
    { note: 'G4', duration: 'quarter', lyric: 'blows,' },
  ],
  [
    { note: 'A4', duration: 'half', lyric: 'the' },
    { note: 'F4', duration: 'quarter', lyric: 'cra-' },
  ],
  [
    { note: 'E4', duration: 'half', lyric: 'dle' },
    { note: 'D4', duration: 'quarter', lyric: 'will' },
  ],
  [{ note: 'G4', duration: 'dotted-half', lyric: 'rock.' }],
  [
    { note: 'E4', duration: 'half', lyric: 'Down' },
    { note: 'G4', duration: 'quarter', lyric: 'will' },
  ],
  [
    { note: 'E5', duration: 'half', lyric: 'come' },
    { note: 'D5', duration: 'quarter', lyric: 'ba-' },
  ],
  [
    { note: 'C5', duration: 'half', lyric: 'by,' },
    { note: 'A4', duration: 'quarter', lyric: 'cra-' },
  ],
  [
    { note: 'G4', duration: 'quarter', lyric: 'dle' },
    { note: 'E4', duration: 'quarter', lyric: 'and' },
    { note: 'D4', duration: 'quarter', lyric: 'all.' },
  ],
  [{ note: 'C4', duration: 'dotted-half', lyric: '' }],
];

export const song: Song = {
  id: 'rock-a-bye-baby',
  title: 'Rock-a-Bye Baby',
  subtitle: '3/4 Gentle Lullaby Rhyme · C Major',
  composer: 'Traditional',
  difficulty: 'Starter',
  keySignature: 'C Major',
  timeSignature: { beatsPerMeasure: 3, beatUnit: 4 },
  defaultBpm: 76,
  totalMeasures: 16,
  measuresPerSystem: 4,
  category: 'rhyme',
  popularityRank: 35,
  accentColor: '#7C3AED',
  practiceTip:
    'Let the open high E string sing warmly on beat 1 of bar 2, keeping a calm swaying 1-2-3 waltz feel.',
  events: buildEvents(ROCK_A_BYE_MEASURES),
};

export default song;
