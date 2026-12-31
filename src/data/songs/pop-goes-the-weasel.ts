import { Song } from '../../types/music';
import { RawEvent, buildEvents } from '../songTypes';

// 6/8 time (3.0 quarter beats/bar) · C Major · Pop Goes the Weasel
const POP_WEASEL_MEASURES: RawEvent[][] = [
  [
    { note: 'C4', duration: 'quarter', lyric: 'All' },
    { note: 'C4', duration: 'eighth', lyric: 'a-' },
    { note: 'D4', duration: 'quarter', lyric: 'round' },
    { note: 'D4', duration: 'eighth', lyric: 'the' },
  ],
  [
    { note: 'E4', duration: 'eighth', lyric: 'cob-', beamGroup: 'pw2' },
    { note: 'G4', duration: 'eighth', lyric: 'bler\'s', beamGroup: 'pw2' },
    { note: 'E4', duration: 'eighth', lyric: 'bench,', beamGroup: 'pw2' },
    { note: 'C4', duration: 'dotted-quarter', lyric: '' },
  ],
  [
    { note: 'C4', duration: 'quarter', lyric: 'The' },
    { note: 'C4', duration: 'eighth', lyric: 'mon-' },
    { note: 'D4', duration: 'quarter', lyric: 'key' },
    { note: 'D4', duration: 'eighth', lyric: 'chased' },
  ],
  [
    { note: 'E4', duration: 'dotted-quarter', lyric: 'the' },
    { note: 'C4', duration: 'dotted-quarter', lyric: 'wea-' },
  ],
  [
    { note: 'C4', duration: 'quarter', lyric: 'sel.' },
    { note: 'C4', duration: 'eighth', lyric: 'The' },
    { note: 'D4', duration: 'quarter', lyric: 'mon-' },
    { note: 'D4', duration: 'eighth', lyric: 'key' },
  ],
  [
    { note: 'E4', duration: 'eighth', lyric: 'thought', beamGroup: 'pw6' },
    { note: 'G4', duration: 'eighth', lyric: "'twas", beamGroup: 'pw6' },
    { note: 'E4', duration: 'eighth', lyric: 'all', beamGroup: 'pw6' },
    { note: 'C4', duration: 'quarter', lyric: 'in' },
    { note: 'A4', duration: 'eighth', lyric: 'fun—' },
  ],
  [
    { note: 'A4', duration: 'dotted-quarter', lyric: 'Pop!' },
    { note: 'F4', duration: 'quarter', lyric: 'goes' },
    { note: 'D4', duration: 'eighth', lyric: 'the' },
  ],
  [
    { note: 'E4', duration: 'dotted-quarter', lyric: 'wea-' },
    { note: 'C4', duration: 'dotted-quarter', lyric: 'sel!' },
  ],
];

export const song: Song = {
  id: 'pop-goes-the-weasel',
  title: 'Pop Goes the Weasel',
  subtitle: '6/8 Bouncy Nursery Rhyme · C Major',
  composer: 'Traditional',
  difficulty: 'Starter',
  keySignature: 'C Major',
  timeSignature: { beatsPerMeasure: 6, beatUnit: 8 },
  defaultBpm: 96,
  totalMeasures: 8,
  measuresPerSystem: 4,
  category: 'rhyme',
  popularityRank: 42,
  accentColor: '#DB2777',
  practiceTip:
    'Land brightly with your middle finger on A4 (2nd fret, 3rd string) for the big "Pop!" surprise in bar 7.',
  events: buildEvents(POP_WEASEL_MEASURES),
};

export default song;
