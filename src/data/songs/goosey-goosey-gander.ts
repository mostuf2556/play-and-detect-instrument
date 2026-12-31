import { Song } from '../../types/music';
import { RawEvent, buildEvents } from '../songTypes';

// 6/8 time (3.0 quarter beats/bar) · C Major · Goosey Goosey Gander
const GOOSEY_GANDER_MEASURES: RawEvent[][] = [
  [
    { note: 'G4', duration: 'quarter', lyric: 'Goo-' },
    { note: 'G4', duration: 'eighth', lyric: 'sey,' },
    { note: 'G4', duration: 'quarter', lyric: 'goo-' },
    { note: 'G4', duration: 'eighth', lyric: 'sey' },
  ],
  [
    { note: 'E4', duration: 'dotted-quarter', lyric: 'gan-' },
    { note: 'C4', duration: 'dotted-quarter', lyric: 'der,' },
  ],
  [
    { note: 'A4', duration: 'quarter', lyric: 'Whi-' },
    { note: 'A4', duration: 'eighth', lyric: 'ther' },
    { note: 'G4', duration: 'quarter', lyric: 'shall' },
    { note: 'E4', duration: 'eighth', lyric: 'I' },
  ],
  [
    { note: 'D4', duration: 'dotted-half', lyric: 'wan-' },
  ],
  [
    { note: 'G4', duration: 'quarter', lyric: 'der?' },
    { note: 'G4', duration: 'eighth', lyric: 'Up-' },
    { note: 'E4', duration: 'quarter', lyric: 'stairs' },
    { note: 'C4', duration: 'eighth', lyric: 'and' },
  ],
  [
    { note: 'A4', duration: 'quarter', lyric: 'down-' },
    { note: 'F4', duration: 'eighth', lyric: 'stairs' },
    { note: 'D4', duration: 'dotted-quarter', lyric: 'and' },
  ],
  [
    { note: 'G4', duration: 'quarter', lyric: 'in' },
    { note: 'F4', duration: 'eighth', lyric: 'my' },
    { note: 'E4', duration: 'quarter', lyric: "la-" },
    { note: 'D4', duration: 'eighth', lyric: "dy's" },
  ],
  [
    { note: 'C4', duration: 'dotted-half', lyric: 'cham-' },
  ],
];

export const song: Song = {
  id: 'goosey-goosey-gander',
  title: 'Goosey Goosey Gander',
  subtitle: '6/8 Mother Goose Rhyme · C Major',
  composer: 'Traditional English',
  difficulty: 'Starter',
  keySignature: 'C Major',
  timeSignature: { beatsPerMeasure: 6, beatUnit: 8 },
  defaultBpm: 94,
  totalMeasures: 8,
  measuresPerSystem: 4,
  category: 'rhyme',
  popularityRank: 57,
  accentColor: '#0F766E',
  practiceTip:
    'Gentle rocking 6/8 rhythm—alternate index and middle fingers on repeated open G notes to keep the tone bright.',
  events: buildEvents(GOOSEY_GANDER_MEASURES),
};

export default song;
