import { Song } from '../../types/music';
import { RawEvent, buildEvents } from '../songTypes';

// 4/4 time · C Major · Mary Had a Little Lamb
const MARY_LAMB_MEASURES: RawEvent[][] = [
  [
    { note: 'E4', duration: 'quarter', lyric: 'Ma-' },
    { note: 'D4', duration: 'quarter', lyric: 'ry' },
    { note: 'C4', duration: 'quarter', lyric: 'had' },
    { note: 'D4', duration: 'quarter', lyric: 'a' },
  ],
  [
    { note: 'E4', duration: 'quarter', lyric: 'lit-' },
    { note: 'E4', duration: 'quarter', lyric: 'tle' },
    { note: 'E4', duration: 'half', lyric: 'lamb,' },
  ],
  [
    { note: 'D4', duration: 'quarter', lyric: 'lit-' },
    { note: 'D4', duration: 'quarter', lyric: 'tle' },
    { note: 'D4', duration: 'half', lyric: 'lamb,' },
  ],
  [
    { note: 'E4', duration: 'quarter', lyric: 'lit-' },
    { note: 'G4', duration: 'quarter', lyric: 'tle' },
    { note: 'G4', duration: 'half', lyric: 'lamb.' },
  ],
  [
    { note: 'E4', duration: 'quarter', lyric: 'Ma-' },
    { note: 'D4', duration: 'quarter', lyric: 'ry' },
    { note: 'C4', duration: 'quarter', lyric: 'had' },
    { note: 'D4', duration: 'quarter', lyric: 'a' },
  ],
  [
    { note: 'E4', duration: 'quarter', lyric: 'lit-' },
    { note: 'E4', duration: 'quarter', lyric: 'tle' },
    { note: 'E4', duration: 'quarter', lyric: 'lamb,' },
    { note: 'E4', duration: 'quarter', lyric: 'Its' },
  ],
  [
    { note: 'D4', duration: 'quarter', lyric: 'fleece' },
    { note: 'D4', duration: 'quarter', lyric: 'was' },
    { note: 'E4', duration: 'quarter', lyric: 'white' },
    { note: 'D4', duration: 'quarter', lyric: 'as' },
  ],
  [{ note: 'C4', duration: 'whole', lyric: 'snow.' }],
];

export const song: Song = {
    id: 'mary-had-a-little-lamb',
    title: 'Mary Had a Little Lamb',
    subtitle: 'First-Position Nursery Rhyme · C Major',
    composer: 'Traditional',
    difficulty: 'Starter',
    keySignature: 'C Major',
    timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
    defaultBpm: 96,
    totalMeasures: 8,
    measuresPerSystem: 4,
    category: 'rhyme',
    popularityRank: 5,
    accentColor: '#2563EB',
    practiceTip:
      'Use only C, D, E, and open G—great for smooth transitions between 3rd fret (C), open D, 2nd fret (E), and open G.',
    events: buildEvents(MARY_LAMB_MEASURES),
};

export default song;
