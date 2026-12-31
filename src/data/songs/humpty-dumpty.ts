import { Song } from '../../types/music';
import { RawEvent, buildEvents } from '../songTypes';

// 6/8 time (3.0 quarter beats/bar) · C Major · Humpty Dumpty
const HUMPTY_DUMPTY_MEASURES: RawEvent[][] = [
  [
    { note: 'E4', duration: 'quarter', lyric: 'Hump-' },
    { note: 'G4', duration: 'eighth', lyric: 'ty' },
    { note: 'F4', duration: 'quarter', lyric: 'Dump-' },
    { note: 'A4', duration: 'eighth', lyric: 'ty' },
  ],
  [
    { note: 'G4', duration: 'eighth', lyric: 'sat', beamGroup: 'hd1' },
    { note: 'A4', duration: 'eighth', lyric: 'on', beamGroup: 'hd1' },
    { note: 'B4', duration: 'eighth', lyric: 'a', beamGroup: 'hd1' },
    { note: 'C5', duration: 'dotted-quarter', lyric: 'wall,' },
  ],
  [
    { note: 'E4', duration: 'quarter', lyric: 'Hump-' },
    { note: 'G4', duration: 'eighth', lyric: 'ty' },
    { note: 'F4', duration: 'quarter', lyric: 'Dump-' },
    { note: 'A4', duration: 'eighth', lyric: 'ty' },
  ],
  [
    { note: 'G4', duration: 'quarter', lyric: 'had' },
    { note: 'E4', duration: 'eighth', lyric: 'a' },
    { note: 'D4', duration: 'dotted-quarter', lyric: 'fall.' },
  ],
  [
    { note: 'E4', duration: 'eighth', lyric: 'All', beamGroup: 'hd5' },
    { note: 'E4', duration: 'eighth', lyric: 'the', beamGroup: 'hd5' },
    { note: 'G4', duration: 'eighth', lyric: "king's", beamGroup: 'hd5' },
    { note: 'F4', duration: 'quarter', lyric: 'hor-' },
    { note: 'A4', duration: 'eighth', lyric: 'ses' },
  ],
  [
    { note: 'G4', duration: 'eighth', lyric: 'and', beamGroup: 'hd6' },
    { note: 'G4', duration: 'eighth', lyric: 'all', beamGroup: 'hd6' },
    { note: 'B4', duration: 'eighth', lyric: 'the', beamGroup: 'hd6' },
    { note: 'C5', duration: 'dotted-quarter', lyric: "king's" },
  ],
  [
    { note: 'A4', duration: 'eighth', lyric: 'men', beamGroup: 'hd7' },
    { note: 'G4', duration: 'eighth', lyric: "Could-", beamGroup: 'hd7' },
    { note: 'F4', duration: 'eighth', lyric: "n't", beamGroup: 'hd7' },
    { note: 'E4', duration: 'quarter', lyric: 'put' },
    { note: 'G4', duration: 'eighth', lyric: 'Hump-' },
  ],
  [
    { note: 'D4', duration: 'quarter', lyric: 'ty' },
    { note: 'D4', duration: 'eighth', lyric: 'a-' },
    { note: 'C4', duration: 'dotted-quarter', lyric: 'gain.' },
  ],
];

export const song: Song = {
  id: 'humpty-dumpty',
  title: 'Humpty Dumpty',
  subtitle: '6/8 Classic Nursery Rhyme · C Major',
  composer: 'Traditional',
  difficulty: 'Starter',
  keySignature: 'C Major',
  timeSignature: { beatsPerMeasure: 6, beatUnit: 8 },
  defaultBpm: 92,
  totalMeasures: 8,
  measuresPerSystem: 4,
  category: 'rhyme',
  popularityRank: 33,
  accentColor: '#D97706',
  practiceTip:
    'Keep a steady long-short lilt (quarter then eighth) across bars 1 and 3 before stepping smoothly up to C5.',
  events: buildEvents(HUMPTY_DUMPTY_MEASURES),
};

export default song;
