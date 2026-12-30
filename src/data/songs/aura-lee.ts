import { Song } from '../../types/music';
import { RawEvent, buildEvents } from '../songTypes';

// 4/4 time · C Major · Aura Lee (George R. Poulton, 1861 — Public Domain)
const AURA_LEE_MEASURES: RawEvent[][] = [
  [
    { note: 'G4', duration: 'quarter', lyric: 'As' },
    { note: 'C5', duration: 'quarter', lyric: 'the' },
    { note: 'B4', duration: 'quarter', lyric: 'black-' },
    { note: 'C5', duration: 'quarter', lyric: 'bird' },
  ],
  [
    { note: 'D5', duration: 'quarter', lyric: 'in' },
    { note: 'A4', duration: 'quarter', lyric: 'the' },
    { note: 'D5', duration: 'half', lyric: 'spring,' },
  ],
  [
    { note: 'C5', duration: 'quarter', lyric: "'Neath" },
    { note: 'B4', duration: 'quarter', lyric: 'the' },
    { note: 'A4', duration: 'quarter', lyric: 'wil-' },
    { note: 'B4', duration: 'quarter', lyric: 'low' },
  ],
  [{ note: 'C5', duration: 'whole', lyric: 'tree,' }],
  [
    { note: 'G4', duration: 'quarter', lyric: 'Sat' },
    { note: 'C5', duration: 'quarter', lyric: 'and' },
    { note: 'B4', duration: 'quarter', lyric: 'piped' },
    { note: 'C5', duration: 'quarter', lyric: 'I' },
  ],
  [
    { note: 'D5', duration: 'quarter', lyric: 'heard' },
    { note: 'A4', duration: 'quarter', lyric: 'him' },
    { note: 'D5', duration: 'half', lyric: 'sing,' },
  ],
  [
    { note: 'C5', duration: 'quarter', lyric: 'Sing-' },
    { note: 'B4', duration: 'quarter', lyric: 'ing' },
    { note: 'A4', duration: 'quarter', lyric: 'Au-' },
    { note: 'B4', duration: 'quarter', lyric: 'ra' },
  ],
  [{ note: 'C5', duration: 'whole', lyric: 'Lee.' }],
];

export const song: Song = {
    id: 'aura-lee',
    title: 'Aura Lee',
    subtitle: 'Lyrical Treble-String Melody · Upper First Position',
    composer: 'George R. Poulton',
    difficulty: 'Beginner',
    keySignature: 'C Major',
    timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
    defaultBpm: 80,
    totalMeasures: 8,
    measuresPerSystem: 4,
    category: 'folk',
    popularityRank: 25,
    accentColor: '#A16207',
    practiceTip:
      'Connect each phrase smoothly across the 2nd and 3rd strings by holding your finger gently until the next pluck.',
    events: buildEvents(AURA_LEE_MEASURES),
};

export default song;
