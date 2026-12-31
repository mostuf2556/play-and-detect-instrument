import { Song } from '../../types/music';
import { RawEvent, buildEvents } from '../songTypes';

// 6/8 time (3.0 quarter beats/bar) · G Major · Oranges and Lemons
const ORANGES_LEMONS_MEASURES: RawEvent[][] = [
  [
    { note: 'D5', duration: 'quarter', lyric: 'O-' },
    { note: 'B4', duration: 'eighth', lyric: 'ran-' },
    { note: 'D5', duration: 'quarter', lyric: 'ges' },
    { note: 'B4', duration: 'eighth', lyric: 'and' },
  ],
  [
    { note: 'G4', duration: 'quarter', lyric: 'le-' },
    { note: 'A4', duration: 'eighth', lyric: 'mons,' },
    { note: 'B4', duration: 'dotted-quarter', lyric: 'say' },
  ],
  [
    { note: 'C5', duration: 'quarter', lyric: 'the' },
    { note: 'A4', duration: 'eighth', lyric: 'bells' },
    { note: 'D5', duration: 'quarter', lyric: 'of' },
    { note: 'B4', duration: 'eighth', lyric: 'St.' },
  ],
  [
    { note: 'G4', duration: 'dotted-half', lyric: "Cle-" },
  ],
  [
    { note: 'D5', duration: 'quarter', lyric: "ment's." },
    { note: 'B4', duration: 'eighth', lyric: 'You' },
    { note: 'D5', duration: 'quarter', lyric: 'owe' },
    { note: 'B4', duration: 'eighth', lyric: 'me' },
  ],
  [
    { note: 'G4', duration: 'quarter', lyric: 'five' },
    { note: 'A4', duration: 'eighth', lyric: 'far-' },
    { note: 'B4', duration: 'dotted-quarter', lyric: 'things,' },
  ],
  [
    { note: 'C5', duration: 'quarter', lyric: 'say' },
    { note: 'A4', duration: 'eighth', lyric: 'the' },
    { note: 'F#4', duration: 'quarter', lyric: 'bells' },
    { note: 'D4', duration: 'eighth', lyric: 'of' },
  ],
  [
    { note: 'G4', duration: 'dotted-half', lyric: 'St.' },
  ],
];

export const song: Song = {
  id: 'oranges-and-lemons',
  title: 'Oranges and Lemons',
  subtitle: '6/8 London Bells Rhyme · G Major',
  composer: 'Traditional English',
  difficulty: 'Beginner',
  keySignature: 'G Major',
  timeSignature: { beatsPerMeasure: 6, beatUnit: 8 },
  defaultBpm: 96,
  totalMeasures: 8,
  measuresPerSystem: 4,
  category: 'rhyme',
  popularityRank: 59,
  accentColor: '#EA580C',
  practiceTip:
    'Ring out the chime-like D5–B4 alternation clearly like church bells, keeping a buoyant 6/8 sway.',
  events: buildEvents(ORANGES_LEMONS_MEASURES),
};

export default song;
