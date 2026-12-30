import { Song } from '../../types/music';
import { RawEvent, buildEvents } from '../songTypes';

// 3/4 time (3.0 beats/bar) · C Major · Happy Birthday to You
const HAPPY_BIRTHDAY_MEASURES: RawEvent[][] = [
  [
    { rest: true, duration: 'half' },
    { note: 'G4', duration: 'eighth', lyric: 'Hap-', beamGroup: 'hb1a' },
    { note: 'G4', duration: 'eighth', lyric: 'py', beamGroup: 'hb1a' },
  ],
  [
    { note: 'A4', duration: 'quarter', lyric: 'birth-' },
    { note: 'G4', duration: 'quarter', lyric: 'day' },
    { note: 'C5', duration: 'quarter', lyric: 'to' },
  ],
  [
    { note: 'B4', duration: 'half', lyric: 'you,' },
    { note: 'G4', duration: 'eighth', lyric: 'hap-', beamGroup: 'hb3a' },
    { note: 'G4', duration: 'eighth', lyric: 'py', beamGroup: 'hb3a' },
  ],
  [
    { note: 'A4', duration: 'quarter', lyric: 'birth-' },
    { note: 'G4', duration: 'quarter', lyric: 'day' },
    { note: 'D5', duration: 'quarter', lyric: 'to' },
  ],
  [
    { note: 'C5', duration: 'half', lyric: 'you,' },
    { note: 'G4', duration: 'eighth', lyric: 'hap-', beamGroup: 'hb5a' },
    { note: 'G4', duration: 'eighth', lyric: 'py', beamGroup: 'hb5a' },
  ],
  [
    { note: 'G5', duration: 'quarter', lyric: 'birth-' },
    { note: 'E5', duration: 'quarter', lyric: 'day' },
    { note: 'C5', duration: 'quarter', lyric: 'my' },
  ],
  [
    { note: 'B4', duration: 'quarter', lyric: 'dear' },
    { note: 'A4', duration: 'quarter', lyric: 'friend,' },
    { note: 'F5', duration: 'eighth', lyric: 'hap-', beamGroup: 'hb7a' },
    { note: 'F5', duration: 'eighth', lyric: 'py', beamGroup: 'hb7a' },
  ],
  [
    { note: 'E5', duration: 'quarter', lyric: 'birth-' },
    { note: 'C5', duration: 'quarter', lyric: 'day' },
    { note: 'D5', duration: 'quarter', lyric: 'to' },
  ],
  [{ note: 'C5', duration: 'dotted-half', lyric: 'you!' }],
];

export const song: Song = {
    id: 'happy-birthday',
    title: 'Happy Birthday to You',
    subtitle: 'Classic Celebration Rhyme · 3/4 Waltz (C Major)',
    composer: 'Patty & Mildred Hill',
    difficulty: 'Beginner',
    keySignature: 'C Major',
    timeSignature: { beatsPerMeasure: 3, beatUnit: 4 },
    defaultBpm: 96,
    totalMeasures: 9,
    measuresPerSystem: 3,
    category: 'rhyme',
    popularityRank: 2,
    accentColor: '#E11D48',
    practiceTip:
      'Count "1-2" before the two pickup eighth notes on beat 3, and prepare your ring finger for G5 (3rd fret, 1st string) in bar 6.',
    events: buildEvents(HAPPY_BIRTHDAY_MEASURES),
};

export default song;
