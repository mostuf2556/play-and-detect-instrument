import { Song } from '../../types/music';
import { RawEvent, buildEvents } from '../songTypes';

// 3/4 time · G Major · Minuet in G (BWV Anh. 114, Petzold / J.S. Bach, 1725 — Public Domain)
const MINUET_IN_G_MEASURES: RawEvent[][] = [
  [
    { note: 'D5', duration: 'quarter' },
    { note: 'G4', duration: 'eighth', beamGroup: 'mg1a' },
    { note: 'A4', duration: 'eighth', beamGroup: 'mg1a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'mg1b' },
    { note: 'C5', duration: 'eighth', beamGroup: 'mg1b' },
  ],
  [
    { note: 'D5', duration: 'quarter' },
    { note: 'G4', duration: 'quarter' },
    { note: 'G4', duration: 'quarter' },
  ],
  [
    { note: 'E5', duration: 'quarter' },
    { note: 'C5', duration: 'eighth', beamGroup: 'mg3a' },
    { note: 'D5', duration: 'eighth', beamGroup: 'mg3a' },
    { note: 'E5', duration: 'eighth', beamGroup: 'mg3b' },
    { note: 'F#5', duration: 'eighth', beamGroup: 'mg3b' },
  ],
  [
    { note: 'G5', duration: 'quarter' },
    { note: 'G4', duration: 'quarter' },
    { note: 'G4', duration: 'quarter' },
  ],
  [
    { note: 'C5', duration: 'quarter' },
    { note: 'D5', duration: 'eighth', beamGroup: 'mg5a' },
    { note: 'C5', duration: 'eighth', beamGroup: 'mg5a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'mg5b' },
    { note: 'A4', duration: 'eighth', beamGroup: 'mg5b' },
  ],
  [
    { note: 'B4', duration: 'quarter' },
    { note: 'C5', duration: 'eighth', beamGroup: 'mg6a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'mg6a' },
    { note: 'A4', duration: 'eighth', beamGroup: 'mg6b' },
    { note: 'G4', duration: 'eighth', beamGroup: 'mg6b' },
  ],
  [
    { note: 'F#4', duration: 'quarter' },
    { note: 'G4', duration: 'eighth', beamGroup: 'mg7a' },
    { note: 'A4', duration: 'eighth', beamGroup: 'mg7a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'mg7b' },
    { note: 'G4', duration: 'eighth', beamGroup: 'mg7b' },
  ],
  [{ note: 'A4', duration: 'dotted-half' }],
  [
    { note: 'D5', duration: 'quarter' },
    { note: 'G4', duration: 'eighth', beamGroup: 'mg9a' },
    { note: 'A4', duration: 'eighth', beamGroup: 'mg9a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'mg9b' },
    { note: 'C5', duration: 'eighth', beamGroup: 'mg9b' },
  ],
  [
    { note: 'D5', duration: 'quarter' },
    { note: 'G4', duration: 'quarter' },
    { note: 'G4', duration: 'quarter' },
  ],
  [
    { note: 'E5', duration: 'quarter' },
    { note: 'C5', duration: 'eighth', beamGroup: 'mg11a' },
    { note: 'D5', duration: 'eighth', beamGroup: 'mg11a' },
    { note: 'E5', duration: 'eighth', beamGroup: 'mg11b' },
    { note: 'F#5', duration: 'eighth', beamGroup: 'mg11b' },
  ],
  [
    { note: 'G5', duration: 'quarter' },
    { note: 'G4', duration: 'quarter' },
    { note: 'G4', duration: 'quarter' },
  ],
  [
    { note: 'C5', duration: 'quarter' },
    { note: 'D5', duration: 'eighth', beamGroup: 'mg13a' },
    { note: 'C5', duration: 'eighth', beamGroup: 'mg13a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'mg13b' },
    { note: 'A4', duration: 'eighth', beamGroup: 'mg13b' },
  ],
  [
    { note: 'B4', duration: 'quarter' },
    { note: 'C5', duration: 'eighth', beamGroup: 'mg14a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'mg14a' },
    { note: 'A4', duration: 'eighth', beamGroup: 'mg14b' },
    { note: 'G4', duration: 'eighth', beamGroup: 'mg14b' },
  ],
  [
    { note: 'A4', duration: 'quarter' },
    { note: 'B4', duration: 'eighth', beamGroup: 'mg15a' },
    { note: 'A4', duration: 'eighth', beamGroup: 'mg15a' },
    { note: 'G4', duration: 'eighth', beamGroup: 'mg15b' },
    { note: 'F#4', duration: 'eighth', beamGroup: 'mg15b' },
  ],
  [{ note: 'G4', duration: 'dotted-half' }],
];

export const song: Song = {
    id: 'minuet-in-g',
    title: 'Minuet in G (BWV Anh. 114)',
    subtitle: 'Anna Magdalena Notebook Classic · G Major',
    composer: 'Christian Petzold (attr. J.S. Bach)',
    difficulty: 'Intermediate',
    keySignature: 'G Major',
    timeSignature: { beatsPerMeasure: 3, beatUnit: 4 },
    defaultBpm: 108,
    totalMeasures: 16,
    measuresPerSystem: 4,
    category: 'classical',
    popularityRank: 22,
    accentColor: '#6D28D9',
    practiceTip:
      'Give the first beat of each bar a light dance lift and watch for F# on the 4th string (4th fret) and 1st string (2nd fret).',
    events: buildEvents(MINUET_IN_G_MEASURES),
};

export default song;
