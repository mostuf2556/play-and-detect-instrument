import { Song } from '../../types/music';
import { RawEvent, buildEvents } from '../songTypes';

// 4/4 time · C Major · Rain, Rain, Go Away
const RAIN_RAIN_MEASURES: RawEvent[][] = [
  [
    { note: 'G4', duration: 'quarter', lyric: 'Rain,' },
    { note: 'E4', duration: 'quarter', lyric: 'rain,' },
    { note: 'G4', duration: 'eighth', lyric: 'go', beamGroup: 'rr1' },
    { note: 'G4', duration: 'eighth', lyric: 'a-', beamGroup: 'rr1' },
    { note: 'E4', duration: 'quarter', lyric: 'way,' },
  ],
  [
    { note: 'G4', duration: 'eighth', lyric: 'Come', beamGroup: 'rr2a' },
    { note: 'G4', duration: 'eighth', lyric: 'a-', beamGroup: 'rr2a' },
    { note: 'E4', duration: 'quarter', lyric: 'gain' },
    { note: 'A4', duration: 'eighth', lyric: 'an-', beamGroup: 'rr2b' },
    { note: 'G4', duration: 'eighth', lyric: 'o-', beamGroup: 'rr2b' },
    { note: 'E4', duration: 'quarter', lyric: 'ther' },
  ],
  [
    { note: 'D4', duration: 'half', lyric: 'day.' },
    { note: 'G4', duration: 'quarter', lyric: 'Lit-' },
    { note: 'E4', duration: 'quarter', lyric: 'tle' },
  ],
  [
    { note: 'G4', duration: 'eighth', lyric: 'chil-', beamGroup: 'rr4' },
    { note: 'G4', duration: 'eighth', lyric: 'dren', beamGroup: 'rr4' },
    { note: 'E4', duration: 'quarter', lyric: 'want' },
    { note: 'D4', duration: 'quarter', lyric: 'to' },
    { note: 'C4', duration: 'quarter', lyric: 'play.' },
  ],
];

export const song: Song = {
  id: 'rain-rain-go-away',
  title: 'Rain, Rain, Go Away',
  subtitle: 'Pentatonic Starter Rhyme · C Major',
  composer: 'Traditional',
  difficulty: 'Starter',
  keySignature: 'C Major',
  timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
  defaultBpm: 94,
  totalMeasures: 4,
  measuresPerSystem: 4,
  category: 'rhyme',
  popularityRank: 49,
  accentColor: '#0284C7',
  practiceTip:
    'Built around just G, E, A, D, and C—super friendly for first-day finger coordination and steady rhythms.',
  events: buildEvents(RAIN_RAIN_MEASURES),
};

export default song;
