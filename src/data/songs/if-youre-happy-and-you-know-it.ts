import { Song } from '../../types/music';
import { RawEvent, buildEvents } from '../songTypes';

// 4/4 time · C Major · If You're Happy and You Know It
const IF_YOURE_HAPPY_MEASURES: RawEvent[][] = [
  [
    { rest: true, duration: 'half' },
    { note: 'G3', duration: 'eighth', lyric: 'If', beamGroup: 'iy1' },
    { note: 'G3', duration: 'eighth', lyric: "you're", beamGroup: 'iy1' },
    { note: 'C4', duration: 'eighth', lyric: 'hap-', beamGroup: 'iy1b' },
    { note: 'C4', duration: 'eighth', lyric: 'py', beamGroup: 'iy1b' },
  ],
  [
    { note: 'C4', duration: 'eighth', lyric: 'and', beamGroup: 'iy2' },
    { note: 'C4', duration: 'eighth', lyric: 'you', beamGroup: 'iy2' },
    { note: 'D4', duration: 'quarter', lyric: 'know' },
    { note: 'E4', duration: 'half', lyric: 'it,' },
  ],
  [
    { note: 'E4', duration: 'quarter', lyric: 'clap' },
    { note: 'D4', duration: 'quarter', lyric: 'your' },
    { note: 'C4', duration: 'quarter', lyric: 'hands!' },
    { rest: true, duration: 'quarter' },
  ],
  [
    { rest: true, duration: 'half' },
    { note: 'G3', duration: 'eighth', lyric: 'If', beamGroup: 'iy4' },
    { note: 'G3', duration: 'eighth', lyric: "you're", beamGroup: 'iy4' },
    { note: 'D4', duration: 'eighth', lyric: 'hap-', beamGroup: 'iy4b' },
    { note: 'D4', duration: 'eighth', lyric: 'py', beamGroup: 'iy4b' },
  ],
  [
    { note: 'D4', duration: 'eighth', lyric: 'and', beamGroup: 'iy5' },
    { note: 'D4', duration: 'eighth', lyric: 'you', beamGroup: 'iy5' },
    { note: 'E4', duration: 'quarter', lyric: 'know' },
    { note: 'F4', duration: 'half', lyric: 'it,' },
  ],
  [
    { note: 'F4', duration: 'quarter', lyric: 'clap' },
    { note: 'E4', duration: 'quarter', lyric: 'your' },
    { note: 'D4', duration: 'quarter', lyric: 'hands!' },
    { rest: true, duration: 'quarter' },
  ],
  [
    { note: 'G4', duration: 'eighth', lyric: 'Then', beamGroup: 'iy7a' },
    { note: 'G4', duration: 'eighth', lyric: 'your', beamGroup: 'iy7a' },
    { note: 'E4', duration: 'quarter', lyric: 'face' },
    { note: 'F4', duration: 'quarter', lyric: 'will' },
    { note: 'D4', duration: 'quarter', lyric: 'sure-' },
  ],
  [
    { note: 'E4', duration: 'quarter', lyric: 'ly' },
    { note: 'D4', duration: 'quarter', lyric: 'show' },
    { note: 'C4', duration: 'half', lyric: 'it!' },
  ],
];

export const song: Song = {
  id: 'if-youre-happy-and-you-know-it',
  title: "If You're Happy and You Know It",
  subtitle: 'Clap-Along Nursery Rhyme · C Major',
  composer: 'Traditional',
  difficulty: 'Starter',
  keySignature: 'C Major',
  timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
  defaultBpm: 112,
  totalMeasures: 8,
  measuresPerSystem: 4,
  category: 'rhyme',
  popularityRank: 39,
  accentColor: '#EA580C',
  practiceTip:
    'Leave crisp quarter rests right where the claps happen so the upbeat pickups pop cleanly.',
  events: buildEvents(IF_YOURE_HAPPY_MEASURES),
};

export default song;
