import { Song } from '../../types/music';
import { RawEvent, buildEvents } from '../songTypes';

// 4/4 time · C Major · This Old Man
const THIS_OLD_MAN_MEASURES: RawEvent[][] = [
  [
    { note: 'G4', duration: 'quarter', lyric: 'This' },
    { note: 'E4', duration: 'quarter', lyric: 'old' },
    { note: 'G4', duration: 'half', lyric: 'man,' },
  ],
  [
    { note: 'G4', duration: 'quarter', lyric: 'he' },
    { note: 'E4', duration: 'quarter', lyric: 'played' },
    { note: 'G4', duration: 'half', lyric: 'one,' },
  ],
  [
    { note: 'A4', duration: 'quarter', lyric: 'He' },
    { note: 'G4', duration: 'quarter', lyric: 'played' },
    { note: 'F4', duration: 'quarter', lyric: 'knick-' },
    { note: 'E4', duration: 'quarter', lyric: 'knack' },
  ],
  [
    { note: 'D4', duration: 'quarter', lyric: 'on' },
    { note: 'E4', duration: 'quarter', lyric: 'my' },
    { note: 'F4', duration: 'half', lyric: 'thumb!' },
  ],
  [
    { note: 'E4', duration: 'eighth', lyric: 'With', beamGroup: 'tom5a' },
    { note: 'F4', duration: 'eighth', lyric: 'a', beamGroup: 'tom5a' },
    { note: 'G4', duration: 'quarter', lyric: 'knick-' },
    { note: 'C4', duration: 'eighth', lyric: 'knack', beamGroup: 'tom5b' },
    { note: 'C4', duration: 'eighth', lyric: 'pad-', beamGroup: 'tom5b' },
    { note: 'C4', duration: 'quarter', lyric: 'dy-' },
  ],
  [
    { note: 'C4', duration: 'eighth', lyric: 'whack,', beamGroup: 'tom6' },
    { note: 'D4', duration: 'eighth', lyric: 'give', beamGroup: 'tom6' },
    { note: 'E4', duration: 'quarter', lyric: 'a' },
    { note: 'F4', duration: 'quarter', lyric: 'dog' },
    { note: 'G4', duration: 'quarter', lyric: 'a' },
  ],
  [
    { note: 'D4', duration: 'half', lyric: 'bone!' },
    { note: 'G4', duration: 'quarter', lyric: 'This' },
    { note: 'D4', duration: 'quarter', lyric: 'old' },
  ],
  [
    { note: 'D4', duration: 'quarter', lyric: 'man' },
    { note: 'F4', duration: 'quarter', lyric: 'came' },
    { note: 'E4', duration: 'quarter', lyric: 'roll-' },
    { note: 'C4', duration: 'quarter', lyric: 'ing' },
  ],
];

export const song: Song = {
  id: 'this-old-man',
  title: 'This Old Man',
  subtitle: 'Counting Nursery Rhyme · C Major',
  composer: 'Traditional',
  difficulty: 'Starter',
  keySignature: 'C Major',
  timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
  defaultBpm: 108,
  totalMeasures: 8,
  measuresPerSystem: 4,
  category: 'rhyme',
  popularityRank: 40,
  accentColor: '#15803D',
  practiceTip:
    'The cheerful rising scale in bar 6 ("give a dog a bone") flows right across strings 4 and 3.',
  events: buildEvents(THIS_OLD_MAN_MEASURES),
};

export default song;
