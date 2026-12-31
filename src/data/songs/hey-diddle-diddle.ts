import { Song } from '../../types/music';
import { RawEvent, buildEvents } from '../songTypes';

// 6/8 time (3.0 quarter beats/bar) · C Major · Hey Diddle Diddle
const HEY_DIDDLE_DIDDLE_MEASURES: RawEvent[][] = [
  [
    { note: 'C4', duration: 'quarter', lyric: 'Hey,' },
    { note: 'E4', duration: 'eighth', lyric: 'did-' },
    { note: 'G4', duration: 'quarter', lyric: 'dle' },
    { note: 'E4', duration: 'eighth', lyric: 'did-' },
  ],
  [
    { note: 'C4', duration: 'quarter', lyric: 'dle,' },
    { note: 'E4', duration: 'eighth', lyric: 'the' },
    { note: 'G4', duration: 'dotted-quarter', lyric: 'cat' },
  ],
  [
    { note: 'A4', duration: 'quarter', lyric: 'and' },
    { note: 'F4', duration: 'eighth', lyric: 'the' },
    { note: 'D4', duration: 'quarter', lyric: 'fid-' },
    { note: 'F4', duration: 'eighth', lyric: 'dle,' },
  ],
  [
    { note: 'E4', duration: 'quarter', lyric: 'The' },
    { note: 'G4', duration: 'eighth', lyric: 'cow' },
    { note: 'C5', duration: 'dotted-quarter', lyric: 'jumped' },
  ],
  [
    { note: 'C5', duration: 'quarter', lyric: 'o-' },
    { note: 'B4', duration: 'eighth', lyric: 'ver' },
    { note: 'A4', duration: 'quarter', lyric: 'the' },
    { note: 'G4', duration: 'eighth', lyric: 'moon.' },
  ],
  [
    { note: 'F4', duration: 'quarter', lyric: 'The' },
    { note: 'E4', duration: 'eighth', lyric: 'lit-' },
    { note: 'D4', duration: 'quarter', lyric: 'tle' },
    { note: 'G4', duration: 'eighth', lyric: 'dog' },
  ],
  [
    { note: 'E4', duration: 'quarter', lyric: 'laughed' },
    { note: 'C4', duration: 'eighth', lyric: 'to' },
    { note: 'F4', duration: 'quarter', lyric: 'see' },
    { note: 'D4', duration: 'eighth', lyric: 'such' },
  ],
  [
    { note: 'E4', duration: 'quarter', lyric: 'sport,' },
    { note: 'D4', duration: 'eighth', lyric: 'and' },
    { note: 'C4', duration: 'dotted-quarter', lyric: 'ran!' },
  ],
];

export const song: Song = {
  id: 'hey-diddle-diddle',
  title: 'Hey Diddle Diddle',
  subtitle: '6/8 Mother Goose Rhyme · C Major',
  composer: 'Traditional',
  difficulty: 'Starter',
  keySignature: 'C Major',
  timeSignature: { beatsPerMeasure: 6, beatUnit: 8 },
  defaultBpm: 94,
  totalMeasures: 8,
  measuresPerSystem: 4,
  category: 'rhyme',
  popularityRank: 46,
  accentColor: '#7E22CE',
  practiceTip:
    'Feel the joyful 6/8 skip from C4–E4–G4 up to C5 on "cow jumped", then walk stepwise back down to G4.',
  events: buildEvents(HEY_DIDDLE_DIDDLE_MEASURES),
};

export default song;
