import { Song } from '../../types/music';
import { RawEvent, buildEvents } from '../songTypes';

// 4/4 time · C Major · Hot Cross Buns
const HOT_CROSS_BUNS_MEASURES: RawEvent[][] = [
  [
    { note: 'E4', duration: 'quarter', lyric: 'Hot' },
    { note: 'D4', duration: 'quarter', lyric: 'cross' },
    { note: 'C4', duration: 'half', lyric: 'buns,' },
  ],
  [
    { note: 'E4', duration: 'quarter', lyric: 'Hot' },
    { note: 'D4', duration: 'quarter', lyric: 'cross' },
    { note: 'C4', duration: 'half', lyric: 'buns,' },
  ],
  [
    { note: 'C4', duration: 'eighth', lyric: 'One', beamGroup: 'hcb3a' },
    { note: 'C4', duration: 'eighth', lyric: 'a', beamGroup: 'hcb3a' },
    { note: 'C4', duration: 'eighth', lyric: 'pen-', beamGroup: 'hcb3b' },
    { note: 'C4', duration: 'eighth', lyric: 'ny,', beamGroup: 'hcb3b' },
    { note: 'D4', duration: 'eighth', lyric: 'two', beamGroup: 'hcb3c' },
    { note: 'D4', duration: 'eighth', lyric: 'a', beamGroup: 'hcb3c' },
    { note: 'D4', duration: 'eighth', lyric: 'pen-', beamGroup: 'hcb3d' },
    { note: 'D4', duration: 'eighth', lyric: 'ny,', beamGroup: 'hcb3d' },
  ],
  [
    { note: 'E4', duration: 'quarter', lyric: 'Hot' },
    { note: 'D4', duration: 'quarter', lyric: 'cross' },
    { note: 'C4', duration: 'half', lyric: 'buns!' },
  ],
];

export const song: Song = {
    id: 'hot-cross-buns',
    title: 'Hot Cross Buns',
    subtitle: '3-Note Starter Rhyme · C Major',
    composer: 'Traditional English',
    difficulty: 'Starter',
    keySignature: 'C Major',
    timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
    defaultBpm: 88,
    totalMeasures: 4,
    measuresPerSystem: 4,
    category: 'rhyme',
    popularityRank: 10,
    accentColor: '#DC2626',
    practiceTip:
      'Built from just three notes (E, D, C)—focus on even eighth-note timing in bar 3 and clean tone on every pluck.',
    events: buildEvents(HOT_CROSS_BUNS_MEASURES),
};

export default song;
