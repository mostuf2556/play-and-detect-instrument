import { Song } from '../../types/music';
import { RawEvent, buildEvents } from '../songTypes';

// 3/4 time · E Minor · Romance Anónimo / Spanish Romance (Traditional — Public Domain)
const ROMANCE_ANONIMO_MEASURES: RawEvent[][] = [
  [
    { note: 'B4', duration: 'eighth', beamGroup: 'ra1a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'ra1a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'ra1a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'ra1b' },
    { note: 'A4', duration: 'eighth', beamGroup: 'ra1b' },
    { note: 'G4', duration: 'eighth', beamGroup: 'ra1b' },
  ],
  [
    { note: 'G4', duration: 'eighth', beamGroup: 'ra2a' },
    { note: 'F#4', duration: 'eighth', beamGroup: 'ra2a' },
    { note: 'E4', duration: 'eighth', beamGroup: 'ra2a' },
    { note: 'E4', duration: 'eighth', beamGroup: 'ra2b' },
    { note: 'G4', duration: 'eighth', beamGroup: 'ra2b' },
    { note: 'B4', duration: 'eighth', beamGroup: 'ra2b' },
  ],
  [
    { note: 'E5', duration: 'eighth', beamGroup: 'ra3a' },
    { note: 'E5', duration: 'eighth', beamGroup: 'ra3a' },
    { note: 'E5', duration: 'eighth', beamGroup: 'ra3a' },
    { note: 'E5', duration: 'eighth', beamGroup: 'ra3b' },
    { note: 'D5', duration: 'eighth', beamGroup: 'ra3b' },
    { note: 'C5', duration: 'eighth', beamGroup: 'ra3b' },
  ],
  [
    { note: 'C5', duration: 'eighth', beamGroup: 'ra4a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'ra4a' },
    { note: 'A4', duration: 'eighth', beamGroup: 'ra4a' },
    { note: 'A4', duration: 'eighth', beamGroup: 'ra4b' },
    { note: 'B4', duration: 'eighth', beamGroup: 'ra4b' },
    { note: 'C5', duration: 'eighth', beamGroup: 'ra4b' },
  ],
  [
    { note: 'D5', duration: 'eighth', beamGroup: 'ra5a' },
    { note: 'C5', duration: 'eighth', beamGroup: 'ra5a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'ra5a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'ra5b' },
    { note: 'A4', duration: 'eighth', beamGroup: 'ra5b' },
    { note: 'G4', duration: 'eighth', beamGroup: 'ra5b' },
  ],
  [
    { note: 'F#4', duration: 'eighth', beamGroup: 'ra6a' },
    { note: 'G4', duration: 'eighth', beamGroup: 'ra6a' },
    { note: 'A4', duration: 'eighth', beamGroup: 'ra6a' },
    { note: 'A4', duration: 'eighth', beamGroup: 'ra6b' },
    { note: 'B4', duration: 'eighth', beamGroup: 'ra6b' },
    { note: 'A4', duration: 'eighth', beamGroup: 'ra6b' },
  ],
  [
    { note: 'G4', duration: 'eighth', beamGroup: 'ra7a' },
    { note: 'F#4', duration: 'eighth', beamGroup: 'ra7a' },
    { note: 'E4', duration: 'eighth', beamGroup: 'ra7a' },
    { note: 'E4', duration: 'eighth', beamGroup: 'ra7b' },
    { note: 'G4', duration: 'eighth', beamGroup: 'ra7b' },
    { note: 'B4', duration: 'eighth', beamGroup: 'ra7b' },
  ],
  [
    { note: 'E5', duration: 'eighth', beamGroup: 'ra8a' },
    { note: 'E5', duration: 'eighth', beamGroup: 'ra8a' },
    { note: 'E5', duration: 'eighth', beamGroup: 'ra8a' },
    { note: 'E5', duration: 'eighth', beamGroup: 'ra8b' },
    { note: 'D5', duration: 'eighth', beamGroup: 'ra8b' },
    { note: 'C5', duration: 'eighth', beamGroup: 'ra8b' },
  ],
  [
    { note: 'B4', duration: 'eighth', beamGroup: 'ra9a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'ra9a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'ra9a' },
    { note: 'C5', duration: 'eighth', beamGroup: 'ra9b' },
    { note: 'B4', duration: 'eighth', beamGroup: 'ra9b' },
    { note: 'A4', duration: 'eighth', beamGroup: 'ra9b' },
  ],
  [
    { note: 'G4', duration: 'eighth', beamGroup: 'ra10a' },
    { note: 'F#4', duration: 'eighth', beamGroup: 'ra10a' },
    { note: 'E4', duration: 'eighth', beamGroup: 'ra10a' },
    { note: 'F#4', duration: 'eighth', beamGroup: 'ra10b' },
    { note: 'G4', duration: 'eighth', beamGroup: 'ra10b' },
    { note: 'A4', duration: 'eighth', beamGroup: 'ra10b' },
  ],
  [
    { note: 'B4', duration: 'eighth', beamGroup: 'ra11a' },
    { note: 'A4', duration: 'eighth', beamGroup: 'ra11a' },
    { note: 'G4', duration: 'eighth', beamGroup: 'ra11a' },
    { note: 'F#4', duration: 'eighth', beamGroup: 'ra11b' },
    { note: 'E4', duration: 'eighth', beamGroup: 'ra11b' },
    { note: 'F#4', duration: 'eighth', beamGroup: 'ra11b' },
  ],
  [{ note: 'E4', duration: 'dotted-half' }],
];

export const song: Song = {
    id: 'romance-anonimo',
    title: 'Romance Anónimo (Spanish Romance)',
    subtitle: '3/4 Classic Fingerstyle Melody · E Minor',
    composer: 'Traditional (Anonymous)',
    difficulty: 'Intermediate',
    keySignature: 'E Minor',
    timeSignature: { beatsPerMeasure: 3, beatUnit: 4 },
    defaultBpm: 84,
    totalMeasures: 12,
    measuresPerSystem: 4,
    category: 'classical',
    popularityRank: 23,
    accentColor: '#881337',
    practiceTip:
      'Let the open B and high e strings ring freely; shape each 3-note pulse with a gentle singing accent on beat 1.',
    events: buildEvents(ROMANCE_ANONIMO_MEASURES),
};

export default song;
