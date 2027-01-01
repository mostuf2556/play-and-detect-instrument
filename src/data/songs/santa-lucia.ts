import { Song } from '../../types/music';
import { RawEvent, buildEvents } from '../songTypes';

// 3/4 time · C Major · Santa Lucia — Verse (Teodoro Cottrau, 1849 — Public Domain)
const SANTA_LUCIA_MEASURES: RawEvent[][] = [
  [
    { note: 'G4', duration: 'quarter', lyric: 'Sul' },
    { note: 'G4', duration: 'quarter', lyric: 'ma-' },
    { note: 'C5', duration: 'quarter', lyric: 're' },
  ],
  [
    { note: 'C5', duration: 'half', lyric: 'luc-' },
    { note: 'B4', duration: 'quarter', lyric: 'ci-' },
  ],
  [
    { note: 'B4', duration: 'dotted-half', lyric: 'ca' },
  ],
  [
    { note: 'F4', duration: 'quarter', lyric: "l'a-" },
    { note: 'F4', duration: 'quarter', lyric: 'stro' },
    { note: 'A4', duration: 'quarter', lyric: "d'ar-" },
  ],
  [
    { note: 'A4', duration: 'half', lyric: 'gen-' },
    { note: 'G4', duration: 'quarter', lyric: 'to,' },
  ],
  [
    { note: 'G4', duration: 'dotted-half' },
  ],
  [
    { note: 'E4', duration: 'quarter', lyric: 'Pla-' },
    { note: 'A4', duration: 'quarter', lyric: 'ci-' },
    { note: 'G4', duration: 'quarter', lyric: 'da è' },
  ],
  [
    { note: 'G4', duration: 'quarter', lyric: "l'on-" },
    { note: 'F4', duration: 'quarter', lyric: 'da,' },
    { note: 'E4', duration: 'quarter', lyric: 'pro-' },
  ],
  [
    { note: 'E4', duration: 'quarter', lyric: 'spe-' },
    { note: 'D4', duration: 'quarter', lyric: 'ro è il' },
    { note: 'D4', duration: 'quarter', lyric: 'ven-' },
  ],
  [
    { note: 'C4', duration: 'dotted-half', lyric: 'to.' },
  ],
];

export const song: Song = {
  id: 'santa-lucia',
  title: 'Santa Lucia (Verse)',
  subtitle: 'Traditional Neapolitan Barcarolle · 3/4 (C Major)',
  composer: 'Teodoro Cottrau (Traditional Neapolitan)',
  difficulty: 'Beginner',
  keySignature: 'C Major',
  timeSignature: { beatsPerMeasure: 3, beatUnit: 4 },
  defaultBpm: 92,
  totalMeasures: SANTA_LUCIA_MEASURES.length,
  measuresPerSystem: 4,
  category: 'folk',
  region: 'Italian',
  popularityRank: 78,
  accentColor: '#0369A1',
  practiceTip:
    'Think of a gently rocking boat in 3/4 waltz time; let the long notes in bars 3, 6, and 10 breathe naturally.',
  events: buildEvents(SANTA_LUCIA_MEASURES),
};

export default song;
