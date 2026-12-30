import { Song } from '../../types/music';
import { RawEvent, buildEvents } from '../songTypes';

// 3/4 time · G Major · Amazing Grace (Traditional Hymn, 1779 — Public Domain)
const AMAZING_GRACE_MEASURES: RawEvent[][] = [
  [
    { rest: true, duration: 'half' },
    { note: 'D4', duration: 'quarter', lyric: 'A-' },
  ],
  [
    { note: 'G4', duration: 'half', lyric: 'maz-' },
    { note: 'B4', duration: 'eighth', lyric: 'ing', beamGroup: 'ag2a' },
    { note: 'G4', duration: 'eighth', beamGroup: 'ag2a' },
  ],
  [
    { note: 'B4', duration: 'half', lyric: 'grace,' },
    { note: 'A4', duration: 'quarter', lyric: 'how' },
  ],
  [
    { note: 'G4', duration: 'half', lyric: 'sweet' },
    { note: 'E4', duration: 'quarter', lyric: 'the' },
  ],
  [
    { note: 'D4', duration: 'half', lyric: 'sound,' },
    { note: 'D4', duration: 'quarter', lyric: 'That' },
  ],
  [
    { note: 'G4', duration: 'half', lyric: 'saved' },
    { note: 'B4', duration: 'eighth', lyric: 'a', beamGroup: 'ag6a' },
    { note: 'G4', duration: 'eighth', beamGroup: 'ag6a' },
  ],
  [
    { note: 'B4', duration: 'half', lyric: 'wretch' },
    { note: 'A4', duration: 'quarter', lyric: 'like' },
  ],
  [{ note: 'D5', duration: 'dotted-half', lyric: 'me!' }],
  [
    { rest: true, duration: 'half' },
    { note: 'B4', duration: 'quarter', lyric: 'I' },
  ],
  [
    { note: 'D5', duration: 'half', lyric: 'once' },
    { note: 'B4', duration: 'eighth', lyric: 'was', beamGroup: 'ag10a' },
    { note: 'G4', duration: 'eighth', beamGroup: 'ag10a' },
  ],
  [
    { note: 'B4', duration: 'half', lyric: 'lost,' },
    { note: 'A4', duration: 'quarter', lyric: 'but' },
  ],
  [
    { note: 'G4', duration: 'half', lyric: 'now' },
    { note: 'E4', duration: 'quarter', lyric: 'am' },
  ],
  [
    { note: 'D4', duration: 'half', lyric: 'found,' },
    { note: 'D4', duration: 'quarter', lyric: 'Was' },
  ],
  [
    { note: 'G4', duration: 'half', lyric: 'blind,' },
    { note: 'B4', duration: 'eighth', lyric: 'but', beamGroup: 'ag14a' },
    { note: 'G4', duration: 'eighth', beamGroup: 'ag14a' },
  ],
  [
    { note: 'B4', duration: 'half', lyric: 'now' },
    { note: 'A4', duration: 'quarter', lyric: 'I' },
  ],
  [{ note: 'G4', duration: 'dotted-half', lyric: 'see.' }],
];

export const song: Song = {
    id: 'amazing-grace',
    title: 'Amazing Grace',
    subtitle: 'Classic Hymn · 3/4 Lyrical Melody (G Major)',
    composer: 'Traditional Hymn',
    difficulty: 'Starter',
    keySignature: 'G Major',
    timeSignature: { beatsPerMeasure: 3, beatUnit: 4 },
    defaultBpm: 78,
    totalMeasures: 16,
    measuresPerSystem: 4,
    category: 'folk',
    popularityRank: 16,
    accentColor: '#15803D',
    practiceTip:
      'Count quietly "1-2" before the pickup note on beat 3, and let the open D, G, and B strings sing warmly.',
    events: buildEvents(AMAZING_GRACE_MEASURES),
};

export default song;
