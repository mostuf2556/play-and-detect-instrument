import { Song } from '../../types/music';
import { RawEvent, buildEvents } from '../songTypes';

// 4/4 time · C Major · I'm a Little Teapot
const LITTLE_TEAPOT_MEASURES: RawEvent[][] = [
  [
    { note: 'C4', duration: 'eighth', lyric: "I'm", beamGroup: 'tp1' },
    { note: 'D4', duration: 'eighth', lyric: 'a', beamGroup: 'tp1' },
    { note: 'E4', duration: 'quarter', lyric: 'lit-' },
    { note: 'F4', duration: 'quarter', lyric: 'tle' },
    { note: 'G4', duration: 'quarter', lyric: 'tea-' },
  ],
  [
    { note: 'C5', duration: 'half', lyric: 'pot,' },
    { note: 'A4', duration: 'quarter', lyric: 'short' },
    { note: 'C5', duration: 'quarter', lyric: 'and' },
  ],
  [
    { note: 'G4', duration: 'whole', lyric: 'stout.' },
  ],
  [
    { note: 'F4', duration: 'eighth', lyric: 'Here', beamGroup: 'tp4' },
    { note: 'F4', duration: 'eighth', lyric: 'is', beamGroup: 'tp4' },
    { note: 'F4', duration: 'quarter', lyric: 'my' },
    { note: 'E4', duration: 'quarter', lyric: 'han-' },
    { note: 'E4', duration: 'quarter', lyric: 'dle,' },
  ],
  [
    { note: 'D4', duration: 'eighth', lyric: 'here', beamGroup: 'tp5' },
    { note: 'D4', duration: 'eighth', lyric: 'is', beamGroup: 'tp5' },
    { note: 'D4', duration: 'quarter', lyric: 'my' },
    { note: 'C4', duration: 'half', lyric: 'spout.' },
  ],
  [
    { note: 'C4', duration: 'eighth', lyric: 'When', beamGroup: 'tp6' },
    { note: 'D4', duration: 'eighth', lyric: 'I', beamGroup: 'tp6' },
    { note: 'E4', duration: 'quarter', lyric: 'get' },
    { note: 'F4', duration: 'quarter', lyric: 'all' },
    { note: 'G4', duration: 'quarter', lyric: 'steamed' },
  ],
  [
    { note: 'C5', duration: 'half', lyric: 'up,' },
    { note: 'A4', duration: 'quarter', lyric: 'hear' },
    { note: 'C5', duration: 'quarter', lyric: 'me' },
  ],
  [
    { note: 'G4', duration: 'half', lyric: 'shout:' },
    { note: 'E4', duration: 'quarter', lyric: 'Tip' },
    { note: 'C4', duration: 'quarter', lyric: 'me!' },
  ],
];

export const song: Song = {
  id: 'im-a-little-teapot',
  title: "I'm a Little Teapot",
  subtitle: 'Action Sing-Along Rhyme · C Major',
  composer: 'George Harry Sanders & Clarence Z. Kelley',
  difficulty: 'Starter',
  keySignature: 'C Major',
  timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
  defaultBpm: 108,
  totalMeasures: 8,
  measuresPerSystem: 4,
  category: 'rhyme',
  popularityRank: 53,
  accentColor: '#0891B2',
  practiceTip:
    'The opening scale climbs straight up C4–D4–E4–F4–G4 onto high C5—keep your 1st finger ready for C5 on the 2nd string.',
  events: buildEvents(LITTLE_TEAPOT_MEASURES),
};

export default song;
