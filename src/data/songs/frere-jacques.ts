import { Song } from '../../types/music';
import { RawEvent, buildEvents } from '../songTypes';

// 4/4 time · C Major · Frère Jacques (Traditional French — Public Domain)
const FRERE_JACQUES_MEASURES: RawEvent[][] = [
  [
    { note: 'C4', duration: 'quarter', lyric: 'Frè-' },
    { note: 'D4', duration: 'quarter', lyric: 're' },
    { note: 'E4', duration: 'quarter', lyric: 'Jac-' },
    { note: 'C4', duration: 'quarter', lyric: 'ques,' },
  ],
  [
    { note: 'C4', duration: 'quarter', lyric: 'frè-' },
    { note: 'D4', duration: 'quarter', lyric: 're' },
    { note: 'E4', duration: 'quarter', lyric: 'Jac-' },
    { note: 'C4', duration: 'quarter', lyric: 'ques,' },
  ],
  [
    { note: 'E4', duration: 'quarter', lyric: 'Dor-' },
    { note: 'F4', duration: 'quarter', lyric: 'mez-' },
    { note: 'G4', duration: 'half', lyric: 'vous?' },
  ],
  [
    { note: 'E4', duration: 'quarter', lyric: 'Dor-' },
    { note: 'F4', duration: 'quarter', lyric: 'mez-' },
    { note: 'G4', duration: 'half', lyric: 'vous?' },
  ],
  [
    { note: 'G4', duration: 'eighth', lyric: 'Son-', beamGroup: 'fj5a' },
    { note: 'A4', duration: 'eighth', lyric: 'nez', beamGroup: 'fj5a' },
    { note: 'G4', duration: 'eighth', lyric: 'les', beamGroup: 'fj5b' },
    { note: 'F4', duration: 'eighth', lyric: 'ma-', beamGroup: 'fj5b' },
    { note: 'E4', duration: 'quarter', lyric: 'ti-' },
    { note: 'C4', duration: 'quarter', lyric: 'nes,' },
  ],
  [
    { note: 'G4', duration: 'eighth', lyric: 'son-', beamGroup: 'fj6a' },
    { note: 'A4', duration: 'eighth', lyric: 'nez', beamGroup: 'fj6a' },
    { note: 'G4', duration: 'eighth', lyric: 'les', beamGroup: 'fj6b' },
    { note: 'F4', duration: 'eighth', lyric: 'ma-', beamGroup: 'fj6b' },
    { note: 'E4', duration: 'quarter', lyric: 'ti-' },
    { note: 'C4', duration: 'quarter', lyric: 'nes,' },
  ],
  [
    { note: 'C4', duration: 'quarter', lyric: 'Din,' },
    { note: 'G3', duration: 'quarter', lyric: 'dan,' },
    { note: 'C4', duration: 'half', lyric: 'don!' },
  ],
  [
    { note: 'C4', duration: 'quarter', lyric: 'Din,' },
    { note: 'G3', duration: 'quarter', lyric: 'dan,' },
    { note: 'C4', duration: 'half', lyric: 'don!' },
  ],
];

export const song: Song = {
    id: 'frere-jacques',
    title: 'Frère Jacques',
    subtitle: 'Traditional French Nursery Round · C Major',
    composer: 'Traditional French',
    difficulty: 'Beginner',
    keySignature: 'C Major',
    timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
    defaultBpm: 86,
    totalMeasures: 8,
    measuresPerSystem: 4,
    category: 'rhyme',
    popularityRank: 7,
    accentColor: '#7C3AED',
    practiceTip:
      'Use your ring finger on the 3rd fret of the 6th string for the closing low G notes and pluck with your right-hand thumb (p).',
    events: buildEvents(FRERE_JACQUES_MEASURES),
};

export default song;
