import { Song } from '../../types/music';
import { RawEvent, buildEvents } from '../songTypes';

// 4/4 time · C Major · Scale warm-up (Traditional Study — Public Domain)
const C_MAJOR_SCALE_MEASURES: RawEvent[][] = [
  [
    { note: 'C4', duration: 'quarter' },
    { note: 'D4', duration: 'quarter' },
    { note: 'E4', duration: 'quarter' },
    { note: 'F4', duration: 'quarter' },
  ],
  [
    { note: 'G4', duration: 'quarter' },
    { note: 'A4', duration: 'quarter' },
    { note: 'B4', duration: 'quarter' },
    { note: 'C5', duration: 'quarter' },
  ],
  [
    { note: 'D5', duration: 'quarter' },
    { note: 'E5', duration: 'quarter' },
    { note: 'D5', duration: 'quarter' },
    { note: 'C5', duration: 'quarter' },
  ],
  [
    { note: 'B4', duration: 'quarter' },
    { note: 'A4', duration: 'quarter' },
    { note: 'G4', duration: 'quarter' },
    { note: 'F4', duration: 'quarter' },
  ],
  [
    { note: 'E4', duration: 'quarter' },
    { note: 'D4', duration: 'quarter' },
    { note: 'C4', duration: 'half' },
  ],
];

export const song: Song = {
    id: 'c-major-scale',
    title: 'C Major First-Position Scale',
    subtitle: 'Open-string warm-up across strings 5 to 1',
    composer: 'Traditional Study',
    difficulty: 'Starter',
    keySignature: 'C Major',
    timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
    defaultBpm: 72,
    totalMeasures: 5,
    measuresPerSystem: 5,
    category: 'study',
    popularityRank: 26,
    accentColor: '#57534E',
    practiceTip:
      'Alternate your right-hand index (i) and middle (m) fingers on every pluck while letting each note ring gently.',
    events: buildEvents(C_MAJOR_SCALE_MEASURES),
};

export default song;
