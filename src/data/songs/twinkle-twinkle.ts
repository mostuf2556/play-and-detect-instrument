import { Song } from '../../types/music';
import { RawEvent, buildEvents } from '../songTypes';

// 4/4 time · C Major · Twinkle, Twinkle, Little Star (Traditional — Public Domain)
const TWINKLE_MEASURES: RawEvent[][] = [
  [
    { note: 'C4', duration: 'quarter', lyric: 'Twin-' },
    { note: 'C4', duration: 'quarter', lyric: 'kle,' },
    { note: 'G4', duration: 'quarter', lyric: 'twin-' },
    { note: 'G4', duration: 'quarter', lyric: 'kle,' },
  ],
  [
    { note: 'A4', duration: 'quarter', lyric: 'lit-' },
    { note: 'A4', duration: 'quarter', lyric: 'tle' },
    { note: 'G4', duration: 'half', lyric: 'star,' },
  ],
  [
    { note: 'F4', duration: 'quarter', lyric: 'How' },
    { note: 'F4', duration: 'quarter', lyric: 'I' },
    { note: 'E4', duration: 'quarter', lyric: 'won-' },
    { note: 'E4', duration: 'quarter', lyric: 'der' },
  ],
  [
    { note: 'D4', duration: 'quarter', lyric: 'what' },
    { note: 'D4', duration: 'quarter', lyric: 'you' },
    { note: 'C4', duration: 'half', lyric: 'are!' },
  ],
  [
    { note: 'G4', duration: 'quarter', lyric: 'Up' },
    { note: 'G4', duration: 'quarter', lyric: 'a-' },
    { note: 'F4', duration: 'quarter', lyric: 'bove' },
    { note: 'F4', duration: 'quarter', lyric: 'the' },
  ],
  [
    { note: 'E4', duration: 'quarter', lyric: 'world' },
    { note: 'E4', duration: 'quarter', lyric: 'so' },
    { note: 'D4', duration: 'half', lyric: 'high,' },
  ],
  [
    { note: 'G4', duration: 'quarter', lyric: 'Like' },
    { note: 'G4', duration: 'quarter', lyric: 'a' },
    { note: 'F4', duration: 'quarter', lyric: 'dia-' },
    { note: 'F4', duration: 'quarter', lyric: 'mond' },
  ],
  [
    { note: 'E4', duration: 'quarter', lyric: 'in' },
    { note: 'E4', duration: 'quarter', lyric: 'the' },
    { note: 'D4', duration: 'half', lyric: 'sky.' },
  ],
  [
    { note: 'C4', duration: 'quarter', lyric: 'Twin-' },
    { note: 'C4', duration: 'quarter', lyric: 'kle,' },
    { note: 'G4', duration: 'quarter', lyric: 'twin-' },
    { note: 'G4', duration: 'quarter', lyric: 'kle,' },
  ],
  [
    { note: 'A4', duration: 'quarter', lyric: 'lit-' },
    { note: 'A4', duration: 'quarter', lyric: 'tle' },
    { note: 'G4', duration: 'half', lyric: 'star,' },
  ],
  [
    { note: 'F4', duration: 'quarter', lyric: 'How' },
    { note: 'F4', duration: 'quarter', lyric: 'I' },
    { note: 'E4', duration: 'quarter', lyric: 'won-' },
    { note: 'E4', duration: 'quarter', lyric: 'der' },
  ],
  [
    { note: 'D4', duration: 'quarter', lyric: 'what' },
    { note: 'D4', duration: 'quarter', lyric: 'you' },
    { note: 'C4', duration: 'half', lyric: 'are!' },
  ],
];

export const song: Song = {
    id: 'twinkle-twinkle',
    title: 'Twinkle, Twinkle, Little Star',
    subtitle: 'Classic Nursery Rhyme · C Major',
    composer: 'Traditional',
    difficulty: 'Starter',
    keySignature: 'C Major',
    timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
    defaultBpm: 84,
    totalMeasures: 12,
    measuresPerSystem: 4,
    category: 'rhyme',
    popularityRank: 1,
    accentColor: '#D97706',
    practiceTip:
      'Let the open G string ring warmly before lifting your index or middle finger onto the A note (2nd fret, 3rd string).',
    events: buildEvents(TWINKLE_MEASURES),
};

export default song;
