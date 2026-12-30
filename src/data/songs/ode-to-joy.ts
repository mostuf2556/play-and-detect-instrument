import { Song } from '../../types/music';
import { RawEvent, buildEvents } from '../songTypes';

// 4/4 time · C Major · Ode to Joy (Beethoven, 1824 — Public Domain)
const ODE_TO_JOY_MEASURES: RawEvent[][] = [
  [
    { note: 'E4', duration: 'quarter' },
    { note: 'E4', duration: 'quarter' },
    { note: 'F4', duration: 'quarter' },
    { note: 'G4', duration: 'quarter' },
  ],
  [
    { note: 'G4', duration: 'quarter' },
    { note: 'F4', duration: 'quarter' },
    { note: 'E4', duration: 'quarter' },
    { note: 'D4', duration: 'quarter' },
  ],
  [
    { note: 'C4', duration: 'quarter' },
    { note: 'C4', duration: 'quarter' },
    { note: 'D4', duration: 'quarter' },
    { note: 'E4', duration: 'quarter' },
  ],
  [
    { note: 'E4', duration: 'dotted-quarter' },
    { note: 'D4', duration: 'eighth' },
    { note: 'D4', duration: 'half' },
  ],
  [
    { note: 'E4', duration: 'quarter' },
    { note: 'E4', duration: 'quarter' },
    { note: 'F4', duration: 'quarter' },
    { note: 'G4', duration: 'quarter' },
  ],
  [
    { note: 'G4', duration: 'quarter' },
    { note: 'F4', duration: 'quarter' },
    { note: 'E4', duration: 'quarter' },
    { note: 'D4', duration: 'quarter' },
  ],
  [
    { note: 'C4', duration: 'quarter' },
    { note: 'C4', duration: 'quarter' },
    { note: 'D4', duration: 'quarter' },
    { note: 'E4', duration: 'quarter' },
  ],
  [
    { note: 'D4', duration: 'dotted-quarter' },
    { note: 'C4', duration: 'eighth' },
    { note: 'C4', duration: 'half' },
  ],
];

export const song: Song = {
    id: 'ode-to-joy',
    title: 'Ode to Joy',
    subtitle: 'Symphony No. 9 Theme · C Major',
    composer: 'Ludwig van Beethoven',
    difficulty: 'Starter',
    keySignature: 'C Major',
    timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
    defaultBpm: 88,
    totalMeasures: 8,
    measuresPerSystem: 4,
    category: 'classical',
    popularityRank: 13,
    accentColor: '#1D4ED8',
    practiceTip:
      'Keep your left hand relaxed near frets 2 and 3; almost every note stays on the 3rd, 4th, and 5th strings.',
    events: buildEvents(ODE_TO_JOY_MEASURES),
};

export default song;
