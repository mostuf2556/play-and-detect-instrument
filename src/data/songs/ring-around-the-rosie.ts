import { Song } from '../../types/music';
import { RawEvent, buildEvents } from '../songTypes';

// Ring Around the Rosie (C Major, 4/4, 8 measures)
const RING_AROUND_ROSIE_MEASURES: RawEvent[][] = [
  [
    { note: 'G4', duration: 'quarter', lyric: 'Ring' },
    { note: 'G4', duration: 'eighth', lyric: 'a-', beamGroup: 'rr1' },
    { note: 'E4', duration: 'eighth', lyric: 'round', beamGroup: 'rr1' },
    { note: 'A4', duration: 'quarter', lyric: 'the' },
    { note: 'G4', duration: 'quarter', lyric: 'ro-' },
  ],
  [
    { note: 'E4', duration: 'half', lyric: 'sie,' },
    { rest: true, duration: 'half' },
  ],
  [
    { note: 'G4', duration: 'eighth', lyric: 'a', beamGroup: 'rr2' },
    { note: 'G4', duration: 'eighth', lyric: 'pock-', beamGroup: 'rr2' },
    { note: 'E4', duration: 'eighth', lyric: 'et', beamGroup: 'rr3' },
    { note: 'G4', duration: 'eighth', lyric: 'full', beamGroup: 'rr3' },
    { note: 'A4', duration: 'quarter', lyric: 'of' },
    { note: 'G4', duration: 'quarter', lyric: 'po-' },
  ],
  [
    { note: 'E4', duration: 'half', lyric: 'sies.' },
    { rest: true, duration: 'half' },
  ],
  [
    { note: 'G4', duration: 'quarter', lyric: 'Ash-' },
    { note: 'E4', duration: 'quarter', lyric: 'es,' },
    { note: 'G4', duration: 'quarter', lyric: 'ash-' },
    { note: 'E4', duration: 'quarter', lyric: 'es,' },
  ],
  [
    { note: 'G4', duration: 'quarter', lyric: 'we' },
    { note: 'G4', duration: 'quarter', lyric: 'all' },
    { note: 'E4', duration: 'quarter', lyric: 'fall' },
    { note: 'C4', duration: 'quarter', lyric: 'down!' },
  ],
  [
    { note: 'G4', duration: 'quarter', lyric: 'We' },
    { note: 'E4', duration: 'quarter', lyric: 'all' },
    { note: 'A4', duration: 'quarter', lyric: 'jump' },
    { note: 'G4', duration: 'quarter', lyric: 'up' },
  ],
  [
    { note: 'E4', duration: 'half', lyric: 'now' },
    { note: 'C4', duration: 'half', lyric: 'too!' },
  ],
];

export const song: Song = {
    id: 'ring-around-the-rosie',
    title: 'Ring Around the Rosie',
    subtitle: 'Circle Game Rhyme · C Major',
    composer: 'Traditional',
    difficulty: 'Starter',
    keySignature: 'C Major',
    timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
    defaultBpm: 100,
    totalMeasures: 8,
    measuresPerSystem: 4,
    category: 'rhyme',
    popularityRank: 29,
    accentColor: '#EC4899',
    practiceTip:
      'Let the half-note rests breathe naturally between phrases, and brighten the tone on the higher A4 note.',
    events: buildEvents(RING_AROUND_ROSIE_MEASURES),
};

export default song;
