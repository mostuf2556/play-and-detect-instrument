import { Song } from '../../types/music';
import { RawEvent, buildEvents } from '../songTypes';

// 4/4 time · A Minor · Bella Ciao (Traditional Italian Folk Song — Public Domain)
const BELLA_CIAO_MEASURES: RawEvent[][] = [
  [
    { rest: true, duration: 'half' },
    { note: 'E4', duration: 'eighth', beamGroup: 'bc1a' },
    { note: 'A4', duration: 'eighth', beamGroup: 'bc1a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'bc1b' },
    { note: 'C5', duration: 'eighth', beamGroup: 'bc1b' },
  ],
  [
    { note: 'A4', duration: 'half' },
    { note: 'E4', duration: 'eighth', beamGroup: 'bc2a' },
    { note: 'A4', duration: 'eighth', beamGroup: 'bc2a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'bc2b' },
    { note: 'C5', duration: 'eighth', beamGroup: 'bc2b' },
  ],
  [
    { note: 'A4', duration: 'half' },
    { note: 'E4', duration: 'eighth', beamGroup: 'bc3a' },
    { note: 'A4', duration: 'eighth', beamGroup: 'bc3a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'bc3b' },
    { note: 'C5', duration: 'eighth', beamGroup: 'bc3b' },
  ],
  [
    { note: 'C5', duration: 'eighth', beamGroup: 'bc4a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'bc4a' },
    { note: 'A4', duration: 'eighth', beamGroup: 'bc4b' },
    { note: 'C5', duration: 'eighth', beamGroup: 'bc4b' },
    { note: 'B4', duration: 'eighth', beamGroup: 'bc4c' },
    { note: 'A4', duration: 'eighth', beamGroup: 'bc4c' },
    { note: 'E5', duration: 'quarter' },
  ],
  [
    { note: 'E5', duration: 'quarter' },
    { note: 'E5', duration: 'quarter' },
    { note: 'D5', duration: 'eighth', beamGroup: 'bc5a' },
    { note: 'E5', duration: 'eighth', beamGroup: 'bc5a' },
    { note: 'F5', duration: 'quarter' },
  ],
  [
    { note: 'F5', duration: 'half' },
    { note: 'F5', duration: 'eighth', beamGroup: 'bc6a' },
    { note: 'E5', duration: 'eighth', beamGroup: 'bc6a' },
    { note: 'D5', duration: 'eighth', beamGroup: 'bc6b' },
    { note: 'F5', duration: 'eighth', beamGroup: 'bc6b' },
  ],
  [
    { note: 'E5', duration: 'half' },
    { note: 'E5', duration: 'eighth', beamGroup: 'bc7a' },
    { note: 'D5', duration: 'eighth', beamGroup: 'bc7a' },
    { note: 'C5', duration: 'eighth', beamGroup: 'bc7b' },
    { note: 'B4', duration: 'eighth', beamGroup: 'bc7b' },
  ],
  [
    { note: 'E5', duration: 'quarter' },
    { note: 'B4', duration: 'quarter' },
    { note: 'C5', duration: 'quarter' },
    { note: 'B4', duration: 'quarter' },
  ],
  [
    { note: 'A4', duration: 'half' },
    { note: 'E4', duration: 'eighth', beamGroup: 'bc9a' },
    { note: 'A4', duration: 'eighth', beamGroup: 'bc9a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'bc9b' },
    { note: 'C5', duration: 'eighth', beamGroup: 'bc9b' },
  ],
  [
    { note: 'C5', duration: 'eighth', beamGroup: 'bc10a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'bc10a' },
    { note: 'A4', duration: 'eighth', beamGroup: 'bc10b' },
    { note: 'C5', duration: 'eighth', beamGroup: 'bc10b' },
    { note: 'B4', duration: 'eighth', beamGroup: 'bc10c' },
    { note: 'A4', duration: 'eighth', beamGroup: 'bc10c' },
    { note: 'E5', duration: 'quarter' },
  ],
  [
    { note: 'E5', duration: 'quarter' },
    { note: 'B4', duration: 'quarter' },
    { note: 'C5', duration: 'quarter' },
    { note: 'B4', duration: 'quarter' },
  ],
  [{ note: 'A4', duration: 'whole' }],
];

export const song: Song = {
    id: 'bella-ciao',
    title: 'Bella Ciao',
    subtitle: 'Traditional Italian Folk Song · A Minor',
    composer: 'Traditional Italian',
    difficulty: 'Beginner',
    keySignature: 'A Minor',
    timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
    defaultBpm: 112,
    totalMeasures: 12,
    measuresPerSystem: 4,
    category: 'folk',
    popularityRank: 21,
    accentColor: '#B91C1C',
    practiceTip:
      'Count "1-2" before the opening pickup notes on beat 3, and keep the driving off-beat energy steady.',
    events: buildEvents(BELLA_CIAO_MEASURES),
};

export default song;
