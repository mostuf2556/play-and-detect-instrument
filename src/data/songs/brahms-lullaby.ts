import { Song } from '../../types/music';
import { RawEvent, buildEvents } from '../songTypes';

// 3/4 time · C Major · Brahms' Lullaby (Wiegenlied)
const BRAHMS_LULLABY_MEASURES: RawEvent[][] = [
  [
    { rest: true, duration: 'half' },
    { note: 'E4', duration: 'eighth', lyric: 'Lull-', beamGroup: 'bl1' },
    { note: 'E4', duration: 'eighth', lyric: 'a-', beamGroup: 'bl1' },
  ],
  [
    { note: 'G4', duration: 'half', lyric: 'by,' },
    { note: 'E4', duration: 'eighth', lyric: 'and', beamGroup: 'bl2' },
    { note: 'E4', duration: 'eighth', lyric: 'good-', beamGroup: 'bl2' },
  ],
  [
    { note: 'G4', duration: 'half', lyric: 'night,' },
    { note: 'E4', duration: 'eighth', lyric: 'with', beamGroup: 'bl3' },
    { note: 'G4', duration: 'eighth', lyric: 'ro-', beamGroup: 'bl3' },
  ],
  [
    { note: 'C5', duration: 'quarter', lyric: 'ses' },
    { note: 'B4', duration: 'half', lyric: 'be-' },
  ],
  [
    { note: 'A4', duration: 'quarter', lyric: 'dight,' },
    { note: 'A4', duration: 'quarter', lyric: 'with' },
    { note: 'G4', duration: 'quarter', lyric: 'li-' },
  ],
  [
    { note: 'D4', duration: 'eighth', lyric: 'lies', beamGroup: 'bl6' },
    { note: 'E4', duration: 'eighth', lyric: 'o-', beamGroup: 'bl6' },
    { note: 'F4', duration: 'quarter', lyric: 'ver-' },
    { note: 'D4', duration: 'quarter', lyric: 'spread' },
  ],
  [
    { note: 'D4', duration: 'eighth', lyric: 'is', beamGroup: 'bl7' },
    { note: 'E4', duration: 'eighth', lyric: 'ba-', beamGroup: 'bl7' },
    { note: 'F4', duration: 'half', lyric: 'by\'s' },
  ],
  [
    { note: 'D4', duration: 'eighth', lyric: 'wee', beamGroup: 'bl8' },
    { note: 'F4', duration: 'eighth', lyric: 'bed.', beamGroup: 'bl8' },
    { note: 'B4', duration: 'eighth', lyric: 'Lay', beamGroup: 'bl8b' },
    { note: 'A4', duration: 'eighth', lyric: 'thee', beamGroup: 'bl8b' },
    { note: 'G4', duration: 'quarter', lyric: 'down' },
  ],
  [
    { note: 'B4', duration: 'quarter', lyric: 'now' },
    { note: 'C5', duration: 'half', lyric: 'and' },
  ],
  [
    { note: 'C4', duration: 'eighth', lyric: 'rest,', beamGroup: 'bl10' },
    { note: 'C4', duration: 'eighth', lyric: 'may', beamGroup: 'bl10' },
    { note: 'C5', duration: 'half', lyric: 'thy' },
  ],
  [
    { note: 'A4', duration: 'eighth', lyric: 'slum-', beamGroup: 'bl11' },
    { note: 'F4', duration: 'eighth', lyric: 'ber', beamGroup: 'bl11' },
    { note: 'G4', duration: 'half', lyric: 'be' },
  ],
  [
    { note: 'E4', duration: 'eighth', lyric: 'blest.', beamGroup: 'bl12' },
    { note: 'C4', duration: 'eighth', lyric: 'Lay', beamGroup: 'bl12' },
    { note: 'F4', duration: 'quarter', lyric: 'thee' },
    { note: 'G4', duration: 'quarter', lyric: 'down' },
  ],
  [
    { note: 'A4', duration: 'quarter', lyric: 'now' },
    { note: 'G4', duration: 'half', lyric: 'and' },
  ],
  [
    { note: 'C4', duration: 'eighth', lyric: 'rest,', beamGroup: 'bl14' },
    { note: 'C4', duration: 'eighth', lyric: 'may', beamGroup: 'bl14' },
    { note: 'C5', duration: 'half', lyric: 'thy' },
  ],
  [
    { note: 'A4', duration: 'eighth', lyric: 'slum-', beamGroup: 'bl15' },
    { note: 'F4', duration: 'eighth', lyric: 'ber', beamGroup: 'bl15' },
    { note: 'G4', duration: 'quarter', lyric: 'be' },
    { note: 'E4', duration: 'quarter', lyric: 'e\'er' },
  ],
  [{ note: 'C4', duration: 'dotted-half', lyric: 'blest.' }],
];

export const song: Song = {
  id: 'brahms-lullaby',
  title: "Brahms' Lullaby (Cradle Song)",
  subtitle: 'Op. 49, No. 4 · 3/4 Gentle Lullaby (C Major)',
  composer: 'Johannes Brahms',
  difficulty: 'Beginner',
  keySignature: 'C Major',
  timeSignature: { beatsPerMeasure: 3, beatUnit: 4 },
  defaultBpm: 72,
  totalMeasures: 16,
  measuresPerSystem: 4,
  category: 'rhyme',
  popularityRank: 36,
  accentColor: '#6366F1',
  practiceTip:
    'Count 1-2 silently before the soft pickup on beat 3, and let each open G4 and C5 ring smoothly.',
  events: buildEvents(BRAHMS_LULLABY_MEASURES),
};

export default song;
