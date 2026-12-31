import { Song } from '../../types/music';
import { RawEvent, buildEvents } from '../songTypes';

// 4/4 time · G Major · The Muffin Man
const MUFFIN_MAN_MEASURES: RawEvent[][] = [
  [
    { rest: true, duration: 'half' },
    { rest: true, duration: 'quarter' },
    { note: 'D4', duration: 'quarter', lyric: 'Do' },
  ],
  [
    { note: 'G4', duration: 'quarter', lyric: 'you' },
    { note: 'G4', duration: 'quarter', lyric: 'know' },
    { note: 'A4', duration: 'quarter', lyric: 'the' },
    { note: 'B4', duration: 'quarter', lyric: 'muf-' },
  ],
  [
    { note: 'G4', duration: 'quarter', lyric: 'fin' },
    { note: 'G4', duration: 'quarter', lyric: 'man,' },
    { note: 'A4', duration: 'quarter', lyric: 'the' },
    { note: 'F#4', duration: 'quarter', lyric: 'muf-' },
  ],
  [
    { note: 'D4', duration: 'quarter', lyric: 'fin' },
    { note: 'E4', duration: 'quarter', lyric: 'man,' },
    { note: 'F#4', duration: 'quarter', lyric: 'the' },
    { note: 'D4', duration: 'quarter', lyric: 'muf-' },
  ],
  [
    { note: 'G4', duration: 'half', lyric: 'fin' },
    { note: 'G4', duration: 'quarter', lyric: 'man?' },
    { note: 'D4', duration: 'quarter', lyric: 'Do' },
  ],
  [
    { note: 'G4', duration: 'quarter', lyric: 'you' },
    { note: 'G4', duration: 'quarter', lyric: 'know' },
    { note: 'A4', duration: 'quarter', lyric: 'the' },
    { note: 'B4', duration: 'quarter', lyric: 'muf-' },
  ],
  [
    { note: 'G4', duration: 'quarter', lyric: 'fin' },
    { note: 'A4', duration: 'quarter', lyric: 'man' },
    { note: 'B4', duration: 'quarter', lyric: 'who' },
    { note: 'C5', duration: 'quarter', lyric: 'lives' },
  ],
  [
    { note: 'A4', duration: 'quarter', lyric: 'on' },
    { note: 'D4', duration: 'quarter', lyric: 'Dru-' },
    { note: 'G4', duration: 'half', lyric: 'ry' },
  ],
];

export const song: Song = {
  id: 'muffin-man',
  title: 'The Muffin Man',
  subtitle: 'Traditional English Nursery Rhyme · G Major',
  composer: 'Traditional English',
  difficulty: 'Beginner',
  keySignature: 'G Major',
  timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
  defaultBpm: 108,
  totalMeasures: 8,
  measuresPerSystem: 4,
  category: 'rhyme',
  popularityRank: 43,
  accentColor: '#B45309',
  practiceTip:
    'Watch the F#4 on the 4th fret of the 4th string (ring or pinky finger) in bars 3–4 before resolving to open G4.',
  events: buildEvents(MUFFIN_MAN_MEASURES),
};

export default song;
