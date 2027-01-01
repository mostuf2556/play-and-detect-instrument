import { Song } from '../../types/music';
import { RawEvent, buildEvents } from '../songTypes';

// 4/4 time · C Major · Yonatan HaKatan (יונתן הקטן — Beloved Israeli Children's Rhyme)
const YONATAN_HAKATAN_MEASURES: RawEvent[][] = [
  [
    { note: 'G4', duration: 'quarter', lyric: 'Yo-' },
    { note: 'E4', duration: 'quarter', lyric: 'na-' },
    { note: 'E4', duration: 'half', lyric: 'tan' },
  ],
  [
    { note: 'F4', duration: 'quarter', lyric: 'ha-' },
    { note: 'D4', duration: 'quarter', lyric: 'ka-' },
    { note: 'D4', duration: 'half', lyric: 'tan' },
  ],
  [
    { note: 'C4', duration: 'quarter', lyric: 'ratz' },
    { note: 'D4', duration: 'quarter', lyric: 'ba-' },
    { note: 'E4', duration: 'quarter', lyric: 'bo-' },
    { note: 'F4', duration: 'quarter', lyric: 'ker' },
  ],
  [
    { note: 'G4', duration: 'quarter', lyric: 'el' },
    { note: 'G4', duration: 'quarter', lyric: 'ha-' },
    { note: 'G4', duration: 'half', lyric: 'gan.' },
  ],
  [
    { note: 'G4', duration: 'quarter', lyric: 'Hu' },
    { note: 'E4', duration: 'quarter', lyric: 'ti-' },
    { note: 'E4', duration: 'half', lyric: 'pes' },
  ],
  [
    { note: 'F4', duration: 'quarter', lyric: 'al' },
    { note: 'D4', duration: 'quarter', lyric: 'ha-' },
    { note: 'D4', duration: 'half', lyric: 'etz,' },
  ],
  [
    { note: 'C4', duration: 'quarter', lyric: 'ef-' },
    { note: 'E4', duration: 'quarter', lyric: 'ro-' },
    { note: 'G4', duration: 'quarter', lyric: 'chim' },
    { note: 'G4', duration: 'quarter', lyric: 'chi-' },
  ],
  [
    { note: 'C4', duration: 'dotted-half', lyric: 'pes.' },
    { rest: true, duration: 'quarter' },
  ],
  [
    { note: 'D4', duration: 'quarter', lyric: 'Oy' },
    { note: 'D4', duration: 'quarter', lyric: 'va-' },
    { note: 'D4', duration: 'quarter', lyric: 'voy' },
    { note: 'D4', duration: 'quarter', lyric: 'lo' },
  ],
  [
    { note: 'D4', duration: 'quarter', lyric: 'la-' },
    { note: 'E4', duration: 'quarter', lyric: 'sho-' },
    { note: 'F4', duration: 'half', lyric: 'vav,' },
  ],
  [
    { note: 'E4', duration: 'quarter', lyric: 'chor' },
    { note: 'E4', duration: 'quarter', lyric: 'ga-' },
    { note: 'E4', duration: 'quarter', lyric: 'dol' },
    { note: 'E4', duration: 'quarter', lyric: 'ba-' },
  ],
  [
    { note: 'E4', duration: 'quarter', lyric: 'mich-' },
    { note: 'F4', duration: 'quarter', lyric: 'na-' },
    { note: 'G4', duration: 'half', lyric: 'sav!' },
  ],
  [
    { note: 'G4', duration: 'quarter', lyric: 'Min' },
    { note: 'E4', duration: 'quarter', lyric: 'ha-' },
    { note: 'E4', duration: 'half', lyric: 'etz' },
  ],
  [
    { note: 'F4', duration: 'quarter', lyric: 'hit-' },
    { note: 'D4', duration: 'quarter', lyric: 'gal-' },
    { note: 'D4', duration: 'half', lyric: 'gel,' },
  ],
  [
    { note: 'C4', duration: 'quarter', lyric: 've-' },
    { note: 'E4', duration: 'quarter', lyric: 'on-' },
    { note: 'G4', duration: 'quarter', lyric: 'sho' },
    { note: 'G4', duration: 'quarter', lyric: 'ki-' },
  ],
  [
    { note: 'C4', duration: 'dotted-half', lyric: 'bel!' },
    { rest: true, duration: 'quarter' },
  ],
];

export const song: Song = {
  id: 'yonatan-hakatan',
  title: 'Yonatan HaKatan (יונתן הקטן)',
  subtitle: "Classic Israeli Children's Rhyme · C Major (Hänschen klein)",
  composer: 'Israel Dushman / Traditional German Melody',
  difficulty: 'Starter',
  keySignature: 'C Major',
  timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
  defaultBpm: 100,
  totalMeasures: 16,
  measuresPerSystem: 4,
  category: 'rhyme',
  region: 'Israeli / Hebrew',
  popularityRank: 85,
  accentColor: '#2563EB',
  practiceTip:
    'One of the first melodies taught in Israel—stay relaxed in C Major open position (C4–G4) with even quarter-note plucks.',
  events: buildEvents(YONATAN_HAKATAN_MEASURES),
};

export default song;
