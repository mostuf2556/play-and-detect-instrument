import { Song } from '../../types/music';
import { RawEvent, buildEvents } from '../songTypes';

// 6/8 time (3.0 quarter beats/bar) · G Major · Here We Go Round the Mulberry Bush
const MULBERRY_BUSH_MEASURES: RawEvent[][] = [
  [
    { note: 'G4', duration: 'quarter', lyric: 'Here' },
    { note: 'G4', duration: 'eighth', lyric: 'we' },
    { note: 'G4', duration: 'quarter', lyric: 'go' },
    { note: 'G4', duration: 'eighth', lyric: 'round' },
  ],
  [
    { note: 'G4', duration: 'quarter', lyric: 'the' },
    { note: 'B4', duration: 'eighth', lyric: 'mul-' },
    { note: 'D5', duration: 'quarter', lyric: 'ber-' },
    { note: 'B4', duration: 'eighth', lyric: 'ry' },
  ],
  [
    { note: 'G4', duration: 'dotted-quarter', lyric: 'bush,' },
    { note: 'A4', duration: 'quarter', lyric: 'the' },
    { note: 'A4', duration: 'eighth', lyric: 'mul-' },
  ],
  [
    { note: 'F#4', duration: 'quarter', lyric: 'ber-' },
    { note: 'D4', duration: 'eighth', lyric: 'ry' },
    { note: 'G4', duration: 'dotted-quarter', lyric: 'bush!' },
  ],
  [
    { note: 'G4', duration: 'quarter', lyric: 'Here' },
    { note: 'G4', duration: 'eighth', lyric: 'we' },
    { note: 'G4', duration: 'quarter', lyric: 'go' },
    { note: 'G4', duration: 'eighth', lyric: 'round' },
  ],
  [
    { note: 'G4', duration: 'quarter', lyric: 'the' },
    { note: 'B4', duration: 'eighth', lyric: 'mul-' },
    { note: 'D5', duration: 'quarter', lyric: 'ber-' },
    { note: 'B4', duration: 'eighth', lyric: 'ry' },
  ],
  [
    { note: 'A4', duration: 'eighth', lyric: 'bush,', beamGroup: 'mb7' },
    { note: 'A4', duration: 'eighth', lyric: 'so', beamGroup: 'mb7' },
    { note: 'A4', duration: 'eighth', lyric: 'ear-', beamGroup: 'mb7' },
    { note: 'F#4', duration: 'quarter', lyric: 'ly' },
    { note: 'D4', duration: 'eighth', lyric: 'in' },
  ],
  [
    { note: 'G4', duration: 'quarter', lyric: 'the' },
    { note: 'G4', duration: 'eighth', lyric: 'morn-' },
    { note: 'G4', duration: 'dotted-quarter', lyric: 'ing.' },
  ],
];

export const song: Song = {
  id: 'mulberry-bush',
  title: 'Here We Go Round the Mulberry Bush',
  subtitle: '6/8 Singing Game Rhyme · G Major',
  composer: 'Traditional English',
  difficulty: 'Beginner',
  keySignature: 'G Major',
  timeSignature: { beatsPerMeasure: 6, beatUnit: 8 },
  defaultBpm: 98,
  totalMeasures: 8,
  measuresPerSystem: 4,
  category: 'rhyme',
  popularityRank: 52,
  accentColor: '#9333EA',
  practiceTip:
    'Sweep cleanly up the open G major arpeggio (G4–B4–D5) in bars 2 and 6, landing softly on F#4 before D4.',
  events: buildEvents(MULBERRY_BUSH_MEASURES),
};

export default song;
