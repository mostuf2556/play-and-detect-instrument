import { Song } from '../../types/music';
import { RawEvent, buildEvents } from '../songTypes';

// Hickory Dickory Dock (C Major, 3/4, 8 measures)
const HICKORY_DICKORY_MEASURES: RawEvent[][] = [
  [
    { note: 'E4', duration: 'eighth', lyric: 'Hick-', beamGroup: 'hd1' },
    { note: 'F4', duration: 'eighth', lyric: 'o-', beamGroup: 'hd1' },
    { note: 'G4', duration: 'quarter', lyric: 'ry' },
    { note: 'G4', duration: 'quarter', lyric: 'dick-' },
  ],
  [
    { note: 'A4', duration: 'eighth', lyric: 'o-', beamGroup: 'hd2' },
    { note: 'G4', duration: 'eighth', lyric: 'ry', beamGroup: 'hd2' },
    { note: 'F4', duration: 'half', lyric: 'dock,' },
  ],
  [
    { note: 'G4', duration: 'eighth', lyric: 'the', beamGroup: 'hd3' },
    { note: 'G4', duration: 'eighth', lyric: 'mouse', beamGroup: 'hd3' },
    { note: 'E4', duration: 'quarter', lyric: 'ran' },
    { note: 'G4', duration: 'quarter', lyric: 'up' },
  ],
  [
    { note: 'F4', duration: 'quarter', lyric: 'the' },
    { note: 'D4', duration: 'half', lyric: 'clock.' },
  ],
  [
    { note: 'E4', duration: 'quarter', lyric: 'The' },
    { note: 'G4', duration: 'quarter', lyric: 'clock' },
    { note: 'C5', duration: 'quarter', lyric: 'struck' },
  ],
  [
    { note: 'C5', duration: 'half', lyric: 'one,' },
    { note: 'B4', duration: 'quarter', lyric: 'the' },
  ],
  [
    { note: 'A4', duration: 'quarter', lyric: 'mouse' },
    { note: 'G4', duration: 'quarter', lyric: 'ran' },
    { note: 'F4', duration: 'quarter', lyric: 'down,' },
  ],
  [
    { note: 'E4', duration: 'quarter', lyric: 'dick-' },
    { note: 'D4', duration: 'quarter', lyric: 'o-' },
    { note: 'C4', duration: 'quarter', lyric: 'ry!' },
  ],
];

export const song: Song = {
    id: 'hickory-dickory-dock',
    title: 'Hickory Dickory Dock',
    subtitle: 'Waltz Time Nursery Rhyme · 3/4 (C Major)',
    composer: 'Traditional',
    difficulty: 'Beginner',
    keySignature: 'C Major',
    timeSignature: { beatsPerMeasure: 3, beatUnit: 4 },
    defaultBpm: 104,
    totalMeasures: 8,
    measuresPerSystem: 4,
    category: 'rhyme',
    popularityRank: 32,
    accentColor: '#9333EA',
    practiceTip:
      'Give beat 1 a gentle ticking accent in 3/4 time and reach smoothly up to C5 when the clock strikes one.',
    events: buildEvents(HICKORY_DICKORY_MEASURES),
};

export default song;
