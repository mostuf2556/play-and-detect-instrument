import { Song } from '../../types/music';
import { RawEvent, buildEvents } from '../songTypes';

// 4/4 time · G Major · Old MacDonald Had a Farm
const OLD_MACDONALD_MEASURES: RawEvent[][] = [
  [
    { note: 'G4', duration: 'quarter', lyric: 'Old' },
    { note: 'G4', duration: 'quarter', lyric: 'Mac-' },
    { note: 'G4', duration: 'quarter', lyric: 'Don-' },
    { note: 'D4', duration: 'quarter', lyric: 'ald' },
  ],
  [
    { note: 'E4', duration: 'quarter', lyric: 'had' },
    { note: 'E4', duration: 'quarter', lyric: 'a' },
    { note: 'D4', duration: 'half', lyric: 'farm,' },
  ],
  [
    { note: 'B4', duration: 'quarter', lyric: 'E-' },
    { note: 'B4', duration: 'quarter', lyric: 'I-' },
    { note: 'A4', duration: 'quarter', lyric: 'E-' },
    { note: 'A4', duration: 'quarter', lyric: 'I-' },
  ],
  [
    { note: 'G4', duration: 'dotted-half', lyric: 'O!' },
    { note: 'D4', duration: 'quarter', lyric: 'And' },
  ],
  [
    { note: 'G4', duration: 'quarter', lyric: 'on' },
    { note: 'G4', duration: 'quarter', lyric: 'that' },
    { note: 'G4', duration: 'quarter', lyric: 'farm' },
    { note: 'D4', duration: 'quarter', lyric: 'he' },
  ],
  [
    { note: 'E4', duration: 'quarter', lyric: 'had' },
    { note: 'E4', duration: 'quarter', lyric: 'a' },
    { note: 'D4', duration: 'half', lyric: 'cow,' },
  ],
  [
    { note: 'B4', duration: 'quarter', lyric: 'E-' },
    { note: 'B4', duration: 'quarter', lyric: 'I-' },
    { note: 'A4', duration: 'quarter', lyric: 'E-' },
    { note: 'A4', duration: 'quarter', lyric: 'I-' },
  ],
  [
    { note: 'G4', duration: 'dotted-half', lyric: 'O!' },
    { note: 'D4', duration: 'eighth', lyric: 'With', beamGroup: 'om8a' },
    { note: 'D4', duration: 'eighth', lyric: 'a', beamGroup: 'om8a' },
  ],
  [
    { note: 'G4', duration: 'quarter', lyric: 'moo' },
    { note: 'G4', duration: 'quarter', lyric: 'moo' },
    { note: 'G4', duration: 'quarter', lyric: 'here,' },
    { note: 'D4', duration: 'eighth', lyric: 'and', beamGroup: 'om9a' },
    { note: 'D4', duration: 'eighth', lyric: 'a', beamGroup: 'om9a' },
  ],
  [
    { note: 'G4', duration: 'quarter', lyric: 'moo' },
    { note: 'G4', duration: 'quarter', lyric: 'moo' },
    { note: 'G4', duration: 'half', lyric: 'there,' },
  ],
  [
    { note: 'G4', duration: 'eighth', lyric: 'Here', beamGroup: 'om11a' },
    { note: 'G4', duration: 'eighth', lyric: 'a', beamGroup: 'om11a' },
    { note: 'G4', duration: 'quarter', lyric: 'moo,' },
    { note: 'G4', duration: 'eighth', lyric: 'there', beamGroup: 'om11b' },
    { note: 'G4', duration: 'eighth', lyric: 'a', beamGroup: 'om11b' },
    { note: 'G4', duration: 'quarter', lyric: 'moo,' },
  ],
  [
    { note: 'G4', duration: 'eighth', lyric: 'ev-', beamGroup: 'om12a' },
    { note: 'G4', duration: 'eighth', lyric: 'ry-', beamGroup: 'om12a' },
    { note: 'G4', duration: 'eighth', lyric: 'where', beamGroup: 'om12b' },
    { note: 'G4', duration: 'eighth', lyric: 'a', beamGroup: 'om12b' },
    { note: 'G4', duration: 'quarter', lyric: 'moo-' },
    { note: 'G4', duration: 'quarter', lyric: 'moo.' },
  ],
  [
    { note: 'G4', duration: 'quarter', lyric: 'Old' },
    { note: 'G4', duration: 'quarter', lyric: 'Mac-' },
    { note: 'G4', duration: 'quarter', lyric: 'Don-' },
    { note: 'D4', duration: 'quarter', lyric: 'ald' },
  ],
  [
    { note: 'E4', duration: 'quarter', lyric: 'had' },
    { note: 'E4', duration: 'quarter', lyric: 'a' },
    { note: 'D4', duration: 'half', lyric: 'farm,' },
  ],
  [
    { note: 'B4', duration: 'quarter', lyric: 'E-' },
    { note: 'B4', duration: 'quarter', lyric: 'I-' },
    { note: 'A4', duration: 'quarter', lyric: 'E-' },
    { note: 'A4', duration: 'quarter', lyric: 'I-' },
  ],
  [{ note: 'G4', duration: 'whole', lyric: 'O!' }],
];

export const song: Song = {
    id: 'old-macdonald',
    title: 'Old MacDonald Had a Farm',
    subtitle: 'Barnyard Nursery Rhyme · G Major',
    composer: 'Traditional',
    difficulty: 'Starter',
    keySignature: 'G Major',
    timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
    defaultBpm: 100,
    totalMeasures: 16,
    measuresPerSystem: 4,
    category: 'rhyme',
    popularityRank: 4,
    accentColor: '#C2410C',
    practiceTip:
      'Almost the entire song uses open G, D, and B strings plus 2nd-fret E and A—keep your left hand hovering lightly over fret 2.',
    events: buildEvents(OLD_MACDONALD_MEASURES),
};

export default song;
