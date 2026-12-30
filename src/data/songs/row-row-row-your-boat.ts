import { Song } from '../../types/music';
import { RawEvent, buildEvents } from '../songTypes';

// 6/8 time (3.0 quarter beats/bar) · C Major · Row, Row, Row Your Boat
const ROW_BOAT_MEASURES: RawEvent[][] = [
  [
    { note: 'C4', duration: 'dotted-quarter', lyric: 'Row,' },
    { note: 'C4', duration: 'dotted-quarter', lyric: 'row,' },
  ],
  [
    { note: 'C4', duration: 'quarter', lyric: 'row' },
    { note: 'D4', duration: 'eighth', lyric: 'your' },
    { note: 'E4', duration: 'dotted-quarter', lyric: 'boat,' },
  ],
  [
    { note: 'E4', duration: 'quarter', lyric: 'Gent-' },
    { note: 'D4', duration: 'eighth', lyric: 'ly' },
    { note: 'E4', duration: 'quarter', lyric: 'down' },
    { note: 'F4', duration: 'eighth', lyric: 'the' },
  ],
  [{ note: 'G4', duration: 'dotted-half', lyric: 'stream.' }],
  [
    { note: 'C5', duration: 'eighth', lyric: 'Mer-', beamGroup: 'rb5a' },
    { note: 'C5', duration: 'eighth', lyric: 'ri-', beamGroup: 'rb5a' },
    { note: 'C5', duration: 'eighth', lyric: 'ly,', beamGroup: 'rb5a' },
    { note: 'G4', duration: 'eighth', lyric: 'mer-', beamGroup: 'rb5b' },
    { note: 'G4', duration: 'eighth', lyric: 'ri-', beamGroup: 'rb5b' },
    { note: 'G4', duration: 'eighth', lyric: 'ly,', beamGroup: 'rb5b' },
  ],
  [
    { note: 'E4', duration: 'eighth', lyric: 'mer-', beamGroup: 'rb6a' },
    { note: 'E4', duration: 'eighth', lyric: 'ri-', beamGroup: 'rb6a' },
    { note: 'E4', duration: 'eighth', lyric: 'ly,', beamGroup: 'rb6a' },
    { note: 'C4', duration: 'eighth', lyric: 'mer-', beamGroup: 'rb6b' },
    { note: 'C4', duration: 'eighth', lyric: 'ri-', beamGroup: 'rb6b' },
    { note: 'C4', duration: 'eighth', lyric: 'ly,', beamGroup: 'rb6b' },
  ],
  [
    { note: 'G4', duration: 'quarter', lyric: 'Life' },
    { note: 'F4', duration: 'eighth', lyric: 'is' },
    { note: 'E4', duration: 'quarter', lyric: 'but' },
    { note: 'D4', duration: 'eighth', lyric: 'a' },
  ],
  [{ note: 'C4', duration: 'dotted-half', lyric: 'dream.' }],
];

export const song: Song = {
    id: 'row-row-row-your-boat',
    title: 'Row, Row, Row Your Boat',
    subtitle: '6/8 Rolling Nursery Round · C Major',
    composer: 'Traditional',
    difficulty: 'Starter',
    keySignature: 'C Major',
    timeSignature: { beatsPerMeasure: 6, beatUnit: 8 },
    defaultBpm: 88,
    totalMeasures: 8,
    measuresPerSystem: 4,
    category: 'rhyme',
    popularityRank: 6,
    accentColor: '#0891B2',
    practiceTip:
      'Feel two gentle rocking pulses per bar in 6/8, then step cleanly down the C-major triad from C5 in bars 5–6.',
    events: buildEvents(ROW_BOAT_MEASURES),
};

export default song;
