import { Song } from '../../types/music';
import { RawEvent, buildEvents } from '../songTypes';

// 4/4 time · A Minor · Turkish March / Rondo Alla Turca (Mozart, 1783 — Public Domain)
const TURKISH_MARCH_MEASURES: RawEvent[][] = [
  [
    { note: 'B4', duration: 'eighth', beamGroup: 'tm1a' },
    { note: 'A4', duration: 'eighth', beamGroup: 'tm1a' },
    { note: 'G#4', duration: 'eighth', beamGroup: 'tm1b' },
    { note: 'A4', duration: 'eighth', beamGroup: 'tm1b' },
    { note: 'C5', duration: 'half' },
  ],
  [
    { note: 'D5', duration: 'eighth', beamGroup: 'tm2a' },
    { note: 'C5', duration: 'eighth', beamGroup: 'tm2a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'tm2b' },
    { note: 'C5', duration: 'eighth', beamGroup: 'tm2b' },
    { note: 'E5', duration: 'half' },
  ],
  [
    { note: 'F5', duration: 'eighth', beamGroup: 'tm3a' },
    { note: 'E5', duration: 'eighth', beamGroup: 'tm3a' },
    { note: 'D#5', duration: 'eighth', beamGroup: 'tm3b' },
    { note: 'E5', duration: 'eighth', beamGroup: 'tm3b' },
    { note: 'B4', duration: 'eighth', beamGroup: 'tm3c' },
    { note: 'A4', duration: 'eighth', beamGroup: 'tm3c' },
    { note: 'G#4', duration: 'eighth', beamGroup: 'tm3d' },
    { note: 'A4', duration: 'eighth', beamGroup: 'tm3d' },
  ],
  [
    { note: 'B4', duration: 'eighth', beamGroup: 'tm4a' },
    { note: 'A4', duration: 'eighth', beamGroup: 'tm4a' },
    { note: 'G#4', duration: 'eighth', beamGroup: 'tm4b' },
    { note: 'A4', duration: 'eighth', beamGroup: 'tm4b' },
    { note: 'C5', duration: 'half' },
  ],
  [
    { note: 'A4', duration: 'eighth', beamGroup: 'tm5a' },
    { note: 'C5', duration: 'eighth', beamGroup: 'tm5a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'tm5b' },
    { note: 'A4', duration: 'eighth', beamGroup: 'tm5b' },
    { note: 'G4', duration: 'eighth', beamGroup: 'tm5c' },
    { note: 'A4', duration: 'eighth', beamGroup: 'tm5c' },
    { note: 'B4', duration: 'eighth', beamGroup: 'tm5d' },
    { note: 'A4', duration: 'eighth', beamGroup: 'tm5d' },
  ],
  [
    { note: 'G4', duration: 'eighth', beamGroup: 'tm6a' },
    { note: 'A4', duration: 'eighth', beamGroup: 'tm6a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'tm6b' },
    { note: 'A4', duration: 'eighth', beamGroup: 'tm6b' },
    { note: 'G4', duration: 'eighth', beamGroup: 'tm6c' },
    { note: 'F#4', duration: 'eighth', beamGroup: 'tm6c' },
    { note: 'E4', duration: 'quarter' },
  ],
  [
    { note: 'E5', duration: 'eighth', beamGroup: 'tm7a' },
    { note: 'F5', duration: 'eighth', beamGroup: 'tm7a' },
    { note: 'G5', duration: 'eighth', beamGroup: 'tm7b' },
    { note: 'G5', duration: 'eighth', beamGroup: 'tm7b' },
    { note: 'A5', duration: 'eighth', beamGroup: 'tm7c' },
    { note: 'G5', duration: 'eighth', beamGroup: 'tm7c' },
    { note: 'F5', duration: 'eighth', beamGroup: 'tm7d' },
    { note: 'E5', duration: 'eighth', beamGroup: 'tm7d' },
  ],
  [
    { note: 'D5', duration: 'half' },
    { note: 'E5', duration: 'eighth', beamGroup: 'tm8a' },
    { note: 'F5', duration: 'eighth', beamGroup: 'tm8a' },
    { note: 'G5', duration: 'quarter' },
  ],
  [
    { note: 'C5', duration: 'eighth', beamGroup: 'tm9a' },
    { note: 'D5', duration: 'eighth', beamGroup: 'tm9a' },
    { note: 'E5', duration: 'eighth', beamGroup: 'tm9b' },
    { note: 'E5', duration: 'eighth', beamGroup: 'tm9b' },
    { note: 'F5', duration: 'eighth', beamGroup: 'tm9c' },
    { note: 'E5', duration: 'eighth', beamGroup: 'tm9c' },
    { note: 'D5', duration: 'eighth', beamGroup: 'tm9d' },
    { note: 'C5', duration: 'eighth', beamGroup: 'tm9d' },
  ],
  [
    { note: 'B4', duration: 'half' },
    { note: 'B4', duration: 'eighth', beamGroup: 'tm10a' },
    { note: 'A4', duration: 'eighth', beamGroup: 'tm10a' },
    { note: 'G#4', duration: 'eighth', beamGroup: 'tm10b' },
    { note: 'A4', duration: 'eighth', beamGroup: 'tm10b' },
  ],
  [
    { note: 'C5', duration: 'quarter' },
    { note: 'D5', duration: 'eighth', beamGroup: 'tm11a' },
    { note: 'C5', duration: 'eighth', beamGroup: 'tm11a' },
    { note: 'B4', duration: 'quarter' },
    { note: 'A4', duration: 'eighth', beamGroup: 'tm11b' },
    { note: 'G#4', duration: 'eighth', beamGroup: 'tm11b' },
  ],
  [{ note: 'A4', duration: 'whole' }],
];

export const song: Song = {
    id: 'turkish-march',
    title: 'Turkish March (Rondo Alla Turca)',
    subtitle: 'Piano Sonata No. 11, K. 331 · A Minor',
    composer: 'Wolfgang Amadeus Mozart',
    difficulty: 'Intermediate',
    keySignature: 'A Minor',
    timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
    defaultBpm: 112,
    totalMeasures: 12,
    measuresPerSystem: 4,
    category: 'classical',
    popularityRank: 18,
    accentColor: '#9F1239',
    practiceTip:
      'Start around 80 BPM to keep every eighth-note run clean and crisp, especially the G#–A turns.',
    events: buildEvents(TURKISH_MARCH_MEASURES),
};

export default song;
