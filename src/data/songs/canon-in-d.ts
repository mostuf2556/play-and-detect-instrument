import { Song } from '../../types/music';
import { RawEvent, buildEvents } from '../songTypes';

// 4/4 time · D Major · Canon in D (Johann Pachelbel, c. 1680 — Public Domain)
const CANON_IN_D_MEASURES: RawEvent[][] = [
  [
    { note: 'F#5', duration: 'half' },
    { note: 'E5', duration: 'half' },
  ],
  [
    { note: 'D5', duration: 'half' },
    { note: 'C#5', duration: 'half' },
  ],
  [
    { note: 'B4', duration: 'half' },
    { note: 'A4', duration: 'half' },
  ],
  [
    { note: 'B4', duration: 'half' },
    { note: 'C#5', duration: 'half' },
  ],
  [
    { note: 'D5', duration: 'quarter' },
    { note: 'F#5', duration: 'quarter' },
    { note: 'A5', duration: 'quarter' },
    { note: 'G5', duration: 'quarter' },
  ],
  [
    { note: 'F#5', duration: 'quarter' },
    { note: 'D5', duration: 'quarter' },
    { note: 'F#5', duration: 'quarter' },
    { note: 'E5', duration: 'quarter' },
  ],
  [
    { note: 'D5', duration: 'quarter' },
    { note: 'B4', duration: 'quarter' },
    { note: 'D5', duration: 'quarter' },
    { note: 'A4', duration: 'quarter' },
  ],
  [
    { note: 'B4', duration: 'quarter' },
    { note: 'D5', duration: 'quarter' },
    { note: 'E5', duration: 'quarter' },
    { note: 'C#5', duration: 'quarter' },
  ],
  [
    { note: 'F#5', duration: 'eighth', beamGroup: 'cd9a' },
    { note: 'E5', duration: 'eighth', beamGroup: 'cd9a' },
    { note: 'F#5', duration: 'eighth', beamGroup: 'cd9b' },
    { note: 'D5', duration: 'eighth', beamGroup: 'cd9b' },
    { note: 'E5', duration: 'quarter' },
    { note: 'C#5', duration: 'quarter' },
  ],
  [
    { note: 'D5', duration: 'eighth', beamGroup: 'cd10a' },
    { note: 'C#5', duration: 'eighth', beamGroup: 'cd10a' },
    { note: 'D5', duration: 'eighth', beamGroup: 'cd10b' },
    { note: 'B4', duration: 'eighth', beamGroup: 'cd10b' },
    { note: 'C#5', duration: 'quarter' },
    { note: 'A4', duration: 'quarter' },
  ],
  [
    { note: 'B4', duration: 'quarter' },
    { note: 'A4', duration: 'quarter' },
    { note: 'B4', duration: 'quarter' },
    { note: 'C#5', duration: 'quarter' },
  ],
  [{ note: 'D5', duration: 'whole' }],
];

export const song: Song = {
    id: 'canon-in-d',
    title: 'Canon in D (Melody)',
    subtitle: 'Baroque Theme & Running Variation · D Major',
    composer: 'Johann Pachelbel',
    difficulty: 'Intermediate',
    keySignature: 'D Major',
    timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
    defaultBpm: 72,
    totalMeasures: 12,
    measuresPerSystem: 4,
    category: 'classical',
    popularityRank: 15,
    accentColor: '#0F766E',
    practiceTip:
      'Start slowly in measures 1–4 to lock in the half-note pulse, then keep your fingers light as the rhythm moves into quarters and eighths.',
    events: buildEvents(CANON_IN_D_MEASURES),
};

export default song;
