import { Song } from '../../types/music';
import { RawEvent, buildEvents } from '../songTypes';

// 3/4 time (3.0 beats/bar) · C Major · Yom Huledet Sameach (יום הולדת שמח)
// Uses the exact verified Happy Birthday melody (Patty & Mildred Hill) with Hebrew lyrics.
const YOM_HULEDET_MEASURES: RawEvent[][] = [
  [
    { rest: true, duration: 'half' },
    { note: 'G4', duration: 'eighth', lyric: 'Yom', beamGroup: 'yh1a' },
    { note: 'G4', duration: 'eighth', lyric: 'hu-', beamGroup: 'yh1a' },
  ],
  [
    { note: 'A4', duration: 'quarter', lyric: 'le-' },
    { note: 'G4', duration: 'quarter', lyric: 'det' },
    { note: 'C5', duration: 'quarter', lyric: 'sa-' },
  ],
  [
    { note: 'B4', duration: 'quarter', lyric: 'me-' },
    { note: 'B4', duration: 'quarter', lyric: 'ach,' },
    { note: 'G4', duration: 'eighth', lyric: 'Yom', beamGroup: 'yh3a' },
    { note: 'G4', duration: 'eighth', lyric: 'hu-', beamGroup: 'yh3a' },
  ],
  [
    { note: 'A4', duration: 'quarter', lyric: 'le-' },
    { note: 'G4', duration: 'quarter', lyric: 'det' },
    { note: 'D5', duration: 'quarter', lyric: 'sa-' },
  ],
  [
    { note: 'C5', duration: 'quarter', lyric: 'me-' },
    { note: 'C5', duration: 'quarter', lyric: 'ach,' },
    { note: 'G4', duration: 'eighth', lyric: 'Yom', beamGroup: 'yh5a' },
    { note: 'G4', duration: 'eighth', lyric: 'hu-', beamGroup: 'yh5a' },
  ],
  [
    { note: 'G5', duration: 'quarter', lyric: 'le-' },
    { note: 'E5', duration: 'quarter', lyric: 'det' },
    { note: 'C5', duration: 'quarter', lyric: 'le-' },
  ],
  [
    { note: 'B4', duration: 'quarter', lyric: 'cha-' },
    { note: 'A4', duration: 'quarter', lyric: 'ver,' },
    { note: 'F5', duration: 'eighth', lyric: 'Yom', beamGroup: 'yh7a' },
    { note: 'F5', duration: 'eighth', lyric: 'hu-', beamGroup: 'yh7a' },
  ],
  [
    { note: 'E5', duration: 'quarter', lyric: 'le-' },
    { note: 'C5', duration: 'quarter', lyric: 'det' },
    { note: 'D5', duration: 'quarter', lyric: 'sa-' },
  ],
  [
    { note: 'C5', duration: 'quarter', lyric: 'me-' },
    { note: 'C5', duration: 'half', lyric: 'ach!' },
  ],
];

export const song: Song = {
  id: 'yom-huledet-sameach',
  title: 'Yom Huledet Sameach (יום הולדת שמח)',
  subtitle: 'Hebrew Birthday Song (Happy Birthday Tune) · 3/4 (C Major)',
  composer: 'Patty & Mildred Hill (Hebrew lyrics)',
  difficulty: 'Beginner',
  keySignature: 'C Major',
  timeSignature: { beatsPerMeasure: 3, beatUnit: 4 },
  defaultBpm: 96,
  totalMeasures: 9,
  measuresPerSystem: 3,
  category: 'rhyme',
  region: 'Israeli / Hebrew',
  popularityRank: 86,
  accentColor: '#F59E0B',
  practiceTip:
    'Count "1-2" before the two pickup eighth notes on beat 3, and prepare your ring finger for G5 (3rd fret, 1st string) in bar 6.',
  events: buildEvents(YOM_HULEDET_MEASURES),
};

export default song;
