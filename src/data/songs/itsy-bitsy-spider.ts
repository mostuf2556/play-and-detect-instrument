import { Song } from '../../types/music';
import { RawEvent, buildEvents } from '../songTypes';

// 6/8 time (3.0 quarter beats/bar) · G Major · Itsy Bitsy Spider
const ITSY_BITSY_MEASURES: RawEvent[][] = [
  [
    { rest: true, duration: 'quarter' },
    { rest: true, duration: 'dotted-quarter' },
    { note: 'D4', duration: 'eighth', lyric: 'The' },
  ],
  [
    { note: 'G4', duration: 'quarter', lyric: 'it-' },
    { note: 'G4', duration: 'eighth', lyric: 'sy' },
    { note: 'G4', duration: 'quarter', lyric: 'bit-' },
    { note: 'A4', duration: 'eighth', lyric: 'sy' },
  ],
  [
    { note: 'B4', duration: 'dotted-quarter', lyric: 'spi-' },
    { note: 'B4', duration: 'quarter', lyric: 'der' },
    { note: 'B4', duration: 'eighth', lyric: 'climbed' },
  ],
  [
    { note: 'A4', duration: 'quarter', lyric: 'up' },
    { note: 'G4', duration: 'eighth', lyric: 'the' },
    { note: 'A4', duration: 'quarter', lyric: 'wa-' },
    { note: 'B4', duration: 'eighth', lyric: 'ter' },
  ],
  [{ note: 'G4', duration: 'dotted-half', lyric: 'spout.' }],
  [
    { rest: true, duration: 'quarter' },
    { rest: true, duration: 'dotted-quarter' },
    { note: 'B4', duration: 'eighth', lyric: 'Down' },
  ],
  [
    { note: 'B4', duration: 'quarter', lyric: 'came' },
    { note: 'B4', duration: 'eighth', lyric: 'the' },
    { note: 'C5', duration: 'quarter', lyric: 'rain' },
    { note: 'D5', duration: 'eighth', lyric: 'and' },
  ],
  [
    { note: 'D5', duration: 'quarter', lyric: 'washed' },
    { note: 'C5', duration: 'eighth', lyric: 'the' },
    { note: 'B4', duration: 'quarter', lyric: 'spi-' },
    { note: 'C5', duration: 'eighth', lyric: 'der' },
  ],
  [
    { note: 'D5', duration: 'quarter', lyric: 'out.' },
    { rest: true, duration: 'quarter' },
    { rest: true, duration: 'eighth' },
    { note: 'G4', duration: 'eighth', lyric: 'Out' },
  ],
  [
    { note: 'G4', duration: 'quarter', lyric: 'came' },
    { note: 'A4', duration: 'eighth', lyric: 'the' },
    { note: 'B4', duration: 'quarter', lyric: 'sun' },
    { note: 'B4', duration: 'eighth', lyric: 'and' },
  ],
  [
    { note: 'A4', duration: 'quarter', lyric: 'dried' },
    { note: 'G4', duration: 'eighth', lyric: 'up' },
    { note: 'A4', duration: 'quarter', lyric: 'all' },
    { note: 'B4', duration: 'eighth', lyric: 'the' },
  ],
  [
    { note: 'G4', duration: 'quarter', lyric: 'rain,' },
    { rest: true, duration: 'quarter' },
    { note: 'D4', duration: 'eighth', lyric: 'and', beamGroup: 'ibs12a' },
    { note: 'D4', duration: 'eighth', lyric: 'the', beamGroup: 'ibs12a' },
  ],
  [
    { note: 'G4', duration: 'quarter', lyric: 'it-' },
    { note: 'G4', duration: 'eighth', lyric: 'sy' },
    { note: 'G4', duration: 'quarter', lyric: 'bit-' },
    { note: 'A4', duration: 'eighth', lyric: 'sy' },
  ],
  [
    { note: 'B4', duration: 'dotted-quarter', lyric: 'spi-' },
    { note: 'B4', duration: 'quarter', lyric: 'der' },
    { note: 'B4', duration: 'eighth', lyric: 'climbed' },
  ],
  [
    { note: 'A4', duration: 'quarter', lyric: 'up' },
    { note: 'G4', duration: 'eighth', lyric: 'the' },
    { note: 'A4', duration: 'quarter', lyric: 'spout' },
    { note: 'B4', duration: 'eighth', lyric: 'a-' },
  ],
  [{ note: 'G4', duration: 'dotted-half', lyric: 'gain.' }],
];

export const song: Song = {
    id: 'itsy-bitsy-spider',
    title: 'Itsy Bitsy Spider',
    subtitle: '6/8 Storytelling Rhyme · G Major',
    composer: 'Traditional',
    difficulty: 'Beginner',
    keySignature: 'G Major',
    timeSignature: { beatsPerMeasure: 6, beatUnit: 8 },
    defaultBpm: 84,
    totalMeasures: 16,
    measuresPerSystem: 4,
    category: 'rhyme',
    popularityRank: 9,
    accentColor: '#9333EA',
    practiceTip:
      'Shape the climbing G–A–B melody smoothly and count carefully through the short pickup rests between verses.',
    events: buildEvents(ITSY_BITSY_MEASURES),
};

export default song;
