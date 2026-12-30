import { Song } from '../../types/music';
import { RawEvent, buildEvents } from '../songTypes';

// 4/4 time · C Major · London Bridge Is Falling Down
const LONDON_BRIDGE_MEASURES: RawEvent[][] = [
  [
    { note: 'G4', duration: 'dotted-quarter', lyric: 'Lon-' },
    { note: 'A4', duration: 'eighth', lyric: 'don' },
    { note: 'G4', duration: 'quarter', lyric: 'Bridge' },
    { note: 'F4', duration: 'quarter', lyric: 'is' },
  ],
  [
    { note: 'E4', duration: 'quarter', lyric: 'fall-' },
    { note: 'F4', duration: 'quarter', lyric: 'ing' },
    { note: 'G4', duration: 'half', lyric: 'down,' },
  ],
  [
    { note: 'D4', duration: 'quarter', lyric: 'Fall-' },
    { note: 'E4', duration: 'quarter', lyric: 'ing' },
    { note: 'F4', duration: 'half', lyric: 'down,' },
  ],
  [
    { note: 'E4', duration: 'quarter', lyric: 'fall-' },
    { note: 'F4', duration: 'quarter', lyric: 'ing' },
    { note: 'G4', duration: 'half', lyric: 'down.' },
  ],
  [
    { note: 'G4', duration: 'dotted-quarter', lyric: 'Lon-' },
    { note: 'A4', duration: 'eighth', lyric: 'don' },
    { note: 'G4', duration: 'quarter', lyric: 'Bridge' },
    { note: 'F4', duration: 'quarter', lyric: 'is' },
  ],
  [
    { note: 'E4', duration: 'quarter', lyric: 'fall-' },
    { note: 'F4', duration: 'quarter', lyric: 'ing' },
    { note: 'G4', duration: 'half', lyric: 'down,' },
  ],
  [
    { note: 'D4', duration: 'half', lyric: 'My' },
    { note: 'G4', duration: 'quarter', lyric: 'fair' },
    { note: 'E4', duration: 'quarter', lyric: 'la-' },
  ],
  [{ note: 'C4', duration: 'whole', lyric: 'dy.' }],
];

export const song: Song = {
    id: 'london-bridge',
    title: 'London Bridge Is Falling Down',
    subtitle: 'Classic Singing Game Rhyme · C Major',
    composer: 'Traditional English',
    difficulty: 'Starter',
    keySignature: 'C Major',
    timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
    defaultBpm: 100,
    totalMeasures: 8,
    measuresPerSystem: 4,
    category: 'rhyme',
    popularityRank: 8,
    accentColor: '#B45309',
    practiceTip:
      'Watch the dotted-quarter to eighth rhythm on "Lon-don" in bars 1 and 5, keeping a steady foot tap on all four beats.',
    events: buildEvents(LONDON_BRIDGE_MEASURES),
};

export default song;
