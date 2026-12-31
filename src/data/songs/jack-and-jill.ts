import { Song } from '../../types/music';
import { RawEvent, buildEvents } from '../songTypes';

// 6/8 time (3.0 quarter beats/bar) · C Major · Jack and Jill
const JACK_AND_JILL_MEASURES: RawEvent[][] = [
  [
    { note: 'E4', duration: 'quarter', lyric: 'Jack' },
    { note: 'E4', duration: 'eighth', lyric: 'and' },
    { note: 'F4', duration: 'quarter', lyric: 'Jill' },
    { note: 'F4', duration: 'eighth', lyric: 'went' },
  ],
  [
    { note: 'G4', duration: 'quarter', lyric: 'up' },
    { note: 'G4', duration: 'eighth', lyric: 'the' },
    { note: 'A4', duration: 'dotted-quarter', lyric: 'hill' },
  ],
  [
    { note: 'G4', duration: 'quarter', lyric: 'To' },
    { note: 'G4', duration: 'eighth', lyric: 'fetch' },
    { note: 'F4', duration: 'quarter', lyric: 'a' },
    { note: 'F4', duration: 'eighth', lyric: 'pail' },
  ],
  [
    { note: 'E4', duration: 'quarter', lyric: 'of' },
    { note: 'D4', duration: 'eighth', lyric: 'wa-' },
    { note: 'C4', duration: 'dotted-quarter', lyric: 'ter.' },
  ],
  [
    { note: 'E4', duration: 'quarter', lyric: 'Jack' },
    { note: 'E4', duration: 'eighth', lyric: 'fell' },
    { note: 'F4', duration: 'quarter', lyric: 'down' },
    { note: 'F4', duration: 'eighth', lyric: 'and' },
  ],
  [
    { note: 'G4', duration: 'quarter', lyric: 'broke' },
    { note: 'G4', duration: 'eighth', lyric: 'his' },
    { note: 'A4', duration: 'dotted-quarter', lyric: 'crown,' },
  ],
  [
    { note: 'G4', duration: 'quarter', lyric: 'And' },
    { note: 'E4', duration: 'eighth', lyric: 'Jill' },
    { note: 'F4', duration: 'quarter', lyric: 'came' },
    { note: 'D4', duration: 'eighth', lyric: 'tum-' },
  ],
  [
    { note: 'E4', duration: 'quarter', lyric: 'bling' },
    { note: 'D4', duration: 'eighth', lyric: 'af-' },
    { note: 'C4', duration: 'dotted-quarter', lyric: 'ter.' },
  ],
];

export const song: Song = {
  id: 'jack-and-jill',
  title: 'Jack and Jill',
  subtitle: '6/8 Traditional Nursery Rhyme · C Major',
  composer: 'Traditional',
  difficulty: 'Starter',
  keySignature: 'C Major',
  timeSignature: { beatsPerMeasure: 6, beatUnit: 8 },
  defaultBpm: 94,
  totalMeasures: 8,
  measuresPerSystem: 4,
  category: 'rhyme',
  popularityRank: 34,
  accentColor: '#0284C7',
  practiceTip:
    'Walk smoothly up from E4 through F4 and open G4 to A4 (2nd fret, 3rd string) like climbing up the hill.',
  events: buildEvents(JACK_AND_JILL_MEASURES),
};

export default song;
