import { Song } from '../../types/music';
import { RawEvent, buildEvents } from '../songTypes';

// The Wheels on the Bus (C Major, 4/4, 8 measures)
const WHEELS_ON_BUS_MEASURES: RawEvent[][] = [
  [
    { note: 'G3', duration: 'quarter', lyric: 'The' },
    { note: 'C4', duration: 'quarter', lyric: 'wheels' },
    { note: 'C4', duration: 'eighth', lyric: 'on', beamGroup: 'wb1' },
    { note: 'C4', duration: 'eighth', lyric: 'the', beamGroup: 'wb1' },
    { note: 'C4', duration: 'quarter', lyric: 'bus' },
  ],
  [
    { note: 'E4', duration: 'quarter', lyric: 'go' },
    { note: 'G4', duration: 'quarter', lyric: 'round' },
    { note: 'E4', duration: 'quarter', lyric: 'and' },
    { note: 'C4', duration: 'quarter', lyric: 'round,' },
  ],
  [
    { note: 'D4', duration: 'half', lyric: 'round' },
    { note: 'B3', duration: 'quarter', lyric: 'and' },
    { note: 'G3', duration: 'quarter', lyric: 'round,' },
  ],
  [
    { note: 'E4', duration: 'quarter', lyric: 'round' },
    { note: 'C4', duration: 'quarter', lyric: 'and' },
    { note: 'G3', duration: 'half', lyric: 'round.' },
  ],
  [
    { note: 'G3', duration: 'quarter', lyric: 'The' },
    { note: 'C4', duration: 'quarter', lyric: 'wheels' },
    { note: 'C4', duration: 'eighth', lyric: 'on', beamGroup: 'wb2' },
    { note: 'C4', duration: 'eighth', lyric: 'the', beamGroup: 'wb2' },
    { note: 'C4', duration: 'quarter', lyric: 'bus' },
  ],
  [
    { note: 'E4', duration: 'quarter', lyric: 'go' },
    { note: 'G4', duration: 'quarter', lyric: 'round' },
    { note: 'E4', duration: 'quarter', lyric: 'and' },
    { note: 'C4', duration: 'quarter', lyric: 'round,' },
  ],
  [
    { note: 'D4', duration: 'quarter', lyric: 'all' },
    { note: 'G3', duration: 'quarter', lyric: 'through' },
    { note: 'G3', duration: 'quarter', lyric: 'the' },
    { note: 'C4', duration: 'quarter', lyric: 'town!' },
  ],
  [
    { note: 'C4', duration: 'whole', lyric: '' },
  ],
];

export const song: Song = {
    id: 'wheels-on-the-bus',
    title: 'The Wheels on the Bus',
    subtitle: 'Kids Sing-Along Rhyme · C Major',
    composer: 'Verna Hills',
    difficulty: 'Starter',
    keySignature: 'C Major',
    timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
    defaultBpm: 108,
    totalMeasures: 8,
    measuresPerSystem: 4,
    category: 'rhyme',
    popularityRank: 31,
    accentColor: '#EA580C',
    practiceTip:
      'Anchor the pickup open G string cleanly before climbing the bright C major arpeggio (C4–E4–G4).',
    events: buildEvents(WHEELS_ON_BUS_MEASURES),
};

export default song;
