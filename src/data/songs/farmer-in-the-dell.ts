import { Song } from '../../types/music';
import { RawEvent, buildEvents } from '../songTypes';

// 6/8 time (3.0 quarter beats/bar) · G Major · The Farmer in the Dell
const FARMER_IN_THE_DELL_MEASURES: RawEvent[][] = [
  [
    { note: 'D4', duration: 'eighth', lyric: 'The', beamGroup: 'fd1' },
    { note: 'G4', duration: 'quarter', lyric: 'far-' },
    { note: 'G4', duration: 'eighth', lyric: 'mer', beamGroup: 'fd1b' },
    { note: 'G4', duration: 'quarter', lyric: 'in' },
  ],
  [
    { note: 'G4', duration: 'eighth', lyric: 'the', beamGroup: 'fd2' },
    { note: 'G4', duration: 'quarter', lyric: 'dell,' },
    { note: 'A4', duration: 'dotted-quarter', lyric: '' },
  ],
  [
    { note: 'B4', duration: 'eighth', lyric: 'the', beamGroup: 'fd3' },
    { note: 'B4', duration: 'quarter', lyric: 'far-' },
    { note: 'B4', duration: 'eighth', lyric: 'mer', beamGroup: 'fd3b' },
    { note: 'B4', duration: 'quarter', lyric: 'in' },
  ],
  [
    { note: 'B4', duration: 'eighth', lyric: 'the', beamGroup: 'fd4' },
    { note: 'B4', duration: 'quarter', lyric: 'dell,' },
    { note: 'D5', duration: 'dotted-quarter', lyric: '' },
  ],
  [
    { note: 'D5', duration: 'quarter', lyric: 'Heigh-' },
    { note: 'D5', duration: 'eighth', lyric: 'ho,' },
    { note: 'E5', duration: 'quarter', lyric: 'the' },
    { note: 'D5', duration: 'eighth', lyric: 'der-' },
  ],
  [
    { note: 'B4', duration: 'quarter', lyric: 'ry-' },
    { note: 'G4', duration: 'eighth', lyric: 'oh,' },
    { note: 'A4', duration: 'quarter', lyric: 'the' },
    { note: 'B4', duration: 'eighth', lyric: 'far-' },
  ],
  [
    { note: 'A4', duration: 'quarter', lyric: 'mer' },
    { note: 'G4', duration: 'eighth', lyric: 'in' },
    { note: 'E4', duration: 'quarter', lyric: 'the' },
    { note: 'D4', duration: 'eighth', lyric: 'dell!' },
  ],
  [{ note: 'G4', duration: 'dotted-half', lyric: '' }],
];

export const song: Song = {
  id: 'farmer-in-the-dell',
  title: 'The Farmer in the Dell',
  subtitle: '6/8 Circle Singing Rhyme · G Major',
  composer: 'Traditional',
  difficulty: 'Starter',
  keySignature: 'G Major',
  timeSignature: { beatsPerMeasure: 6, beatUnit: 8 },
  defaultBpm: 96,
  totalMeasures: 8,
  measuresPerSystem: 4,
  category: 'rhyme',
  popularityRank: 51,
  accentColor: '#65A30D',
  practiceTip:
    'Uses all open G, D, B, and high E strings plus D5 on the 2nd string (3rd fret)—listen for a crisp bounce in 6/8.',
  events: buildEvents(FARMER_IN_THE_DELL_MEASURES),
};

export default song;
