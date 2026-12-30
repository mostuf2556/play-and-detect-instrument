import { Song } from '../../types/music';
import { RawEvent, buildEvents } from '../songTypes';

// Baa, Baa, Black Sheep (C Major, 4/4, 12 measures)
const BAA_BAA_BLACK_SHEEP_MEASURES: RawEvent[][] = [
  [
    { note: 'C4', duration: 'quarter', lyric: 'Baa,' },
    { note: 'C4', duration: 'quarter', lyric: 'baa,' },
    { note: 'G4', duration: 'quarter', lyric: 'black' },
    { note: 'G4', duration: 'quarter', lyric: 'sheep,' },
  ],
  [
    { note: 'A4', duration: 'eighth', lyric: 'have', beamGroup: 'bb1' },
    { note: 'A4', duration: 'eighth', lyric: 'you', beamGroup: 'bb1' },
    { note: 'A4', duration: 'eighth', lyric: 'a-', beamGroup: 'bb2' },
    { note: 'A4', duration: 'eighth', lyric: 'ny', beamGroup: 'bb2' },
    { note: 'G4', duration: 'half', lyric: 'wool?' },
  ],
  [
    { note: 'F4', duration: 'quarter', lyric: 'Yes' },
    { note: 'F4', duration: 'quarter', lyric: 'sir,' },
    { note: 'E4', duration: 'quarter', lyric: 'yes' },
    { note: 'E4', duration: 'quarter', lyric: 'sir,' },
  ],
  [
    { note: 'D4', duration: 'quarter', lyric: 'three' },
    { note: 'D4', duration: 'quarter', lyric: 'bags' },
    { note: 'C4', duration: 'half', lyric: 'full.' },
  ],
  [
    { note: 'G4', duration: 'quarter', lyric: 'One' },
    { note: 'G4', duration: 'eighth', lyric: 'for', beamGroup: 'bb3' },
    { note: 'G4', duration: 'eighth', lyric: 'the', beamGroup: 'bb3' },
    { note: 'F4', duration: 'quarter', lyric: 'mas-' },
    { note: 'F4', duration: 'quarter', lyric: 'ter,' },
  ],
  [
    { note: 'E4', duration: 'quarter', lyric: 'one' },
    { note: 'E4', duration: 'eighth', lyric: 'for', beamGroup: 'bb4' },
    { note: 'E4', duration: 'eighth', lyric: 'the', beamGroup: 'bb4' },
    { note: 'D4', duration: 'half', lyric: 'dame,' },
  ],
  [
    { note: 'G4', duration: 'quarter', lyric: 'and' },
    { note: 'G4', duration: 'eighth', lyric: 'one', beamGroup: 'bb5' },
    { note: 'G4', duration: 'eighth', lyric: 'for', beamGroup: 'bb5' },
    { note: 'F4', duration: 'eighth', lyric: 'the', beamGroup: 'bb6' },
    { note: 'F4', duration: 'eighth', lyric: 'lit-', beamGroup: 'bb6' },
    { note: 'F4', duration: 'eighth', lyric: 'tle', beamGroup: 'bb7' },
    { note: 'F4', duration: 'eighth', lyric: 'boy', beamGroup: 'bb7' },
  ],
  [
    { note: 'E4', duration: 'eighth', lyric: 'who', beamGroup: 'bb8' },
    { note: 'E4', duration: 'eighth', lyric: 'lives', beamGroup: 'bb8' },
    { note: 'E4', duration: 'eighth', lyric: 'down', beamGroup: 'bb9' },
    { note: 'E4', duration: 'eighth', lyric: 'the', beamGroup: 'bb9' },
    { note: 'D4', duration: 'half', lyric: 'lane.' },
  ],
  [
    { note: 'C4', duration: 'quarter', lyric: 'Baa,' },
    { note: 'C4', duration: 'quarter', lyric: 'baa,' },
    { note: 'G4', duration: 'quarter', lyric: 'black' },
    { note: 'G4', duration: 'quarter', lyric: 'sheep,' },
  ],
  [
    { note: 'A4', duration: 'eighth', lyric: 'have', beamGroup: 'bb10' },
    { note: 'A4', duration: 'eighth', lyric: 'you', beamGroup: 'bb10' },
    { note: 'A4', duration: 'eighth', lyric: 'a-', beamGroup: 'bb11' },
    { note: 'A4', duration: 'eighth', lyric: 'ny', beamGroup: 'bb11' },
    { note: 'G4', duration: 'half', lyric: 'wool?' },
  ],
  [
    { note: 'F4', duration: 'quarter', lyric: 'Yes' },
    { note: 'F4', duration: 'quarter', lyric: 'sir,' },
    { note: 'E4', duration: 'quarter', lyric: 'yes' },
    { note: 'E4', duration: 'quarter', lyric: 'sir,' },
  ],
  [
    { note: 'D4', duration: 'quarter', lyric: 'three' },
    { note: 'D4', duration: 'quarter', lyric: 'bags' },
    { note: 'C4', duration: 'half', lyric: 'full.' },
  ],
];

export const song: Song = {
    id: 'baa-baa-black-sheep',
    title: 'Baa, Baa, Black Sheep',
    subtitle: 'Classic Nursery Rhyme · C Major',
    composer: 'Traditional',
    difficulty: 'Starter',
    keySignature: 'C Major',
    timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
    defaultBpm: 92,
    totalMeasures: 12,
    measuresPerSystem: 4,
    category: 'rhyme',
    popularityRank: 27,
    accentColor: '#475569',
    practiceTip:
      'Keep the steady quarter-note bounce in the opening line, then play the eighth notes lightly with alternating fingers.',
    events: buildEvents(BAA_BAA_BLACK_SHEEP_MEASURES),
};

export default song;
