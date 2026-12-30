import { Song } from '../../types/music';
import { RawEvent, buildEvents } from '../songTypes';

// 4/4 time · C Major · Jingle Bells (Chorus)
const JINGLE_BELLS_MEASURES: RawEvent[][] = [
  [
    { note: 'E4', duration: 'quarter', lyric: 'Jin-' },
    { note: 'E4', duration: 'quarter', lyric: 'gle' },
    { note: 'E4', duration: 'half', lyric: 'bells,' },
  ],
  [
    { note: 'E4', duration: 'quarter', lyric: 'jin-' },
    { note: 'E4', duration: 'quarter', lyric: 'gle' },
    { note: 'E4', duration: 'half', lyric: 'bells,' },
  ],
  [
    { note: 'E4', duration: 'quarter', lyric: 'jin-' },
    { note: 'G4', duration: 'quarter', lyric: 'gle' },
    { note: 'C4', duration: 'dotted-quarter', lyric: 'all' },
    { note: 'D4', duration: 'eighth', lyric: 'the' },
  ],
  [{ note: 'E4', duration: 'whole', lyric: 'way!' }],
  [
    { note: 'F4', duration: 'quarter', lyric: 'Oh' },
    { note: 'F4', duration: 'quarter', lyric: 'what' },
    { note: 'F4', duration: 'dotted-quarter', lyric: 'fun' },
    { note: 'F4', duration: 'eighth', lyric: 'it' },
  ],
  [
    { note: 'F4', duration: 'quarter', lyric: 'is' },
    { note: 'E4', duration: 'quarter', lyric: 'to' },
    { note: 'E4', duration: 'quarter', lyric: 'ride' },
    { note: 'E4', duration: 'eighth', lyric: 'in', beamGroup: 'jb6a' },
    { note: 'E4', duration: 'eighth', lyric: 'a', beamGroup: 'jb6a' },
  ],
  [
    { note: 'E4', duration: 'quarter', lyric: 'one-' },
    { note: 'D4', duration: 'quarter', lyric: 'horse' },
    { note: 'D4', duration: 'quarter', lyric: 'o-' },
    { note: 'E4', duration: 'quarter', lyric: 'pen' },
  ],
  [
    { note: 'D4', duration: 'half', lyric: 'sleigh!' },
    { note: 'G4', duration: 'half', lyric: 'Hey!' },
  ],
  [
    { note: 'E4', duration: 'quarter', lyric: 'Jin-' },
    { note: 'E4', duration: 'quarter', lyric: 'gle' },
    { note: 'E4', duration: 'half', lyric: 'bells,' },
  ],
  [
    { note: 'E4', duration: 'quarter', lyric: 'jin-' },
    { note: 'E4', duration: 'quarter', lyric: 'gle' },
    { note: 'E4', duration: 'half', lyric: 'bells,' },
  ],
  [
    { note: 'E4', duration: 'quarter', lyric: 'jin-' },
    { note: 'G4', duration: 'quarter', lyric: 'gle' },
    { note: 'C4', duration: 'dotted-quarter', lyric: 'all' },
    { note: 'D4', duration: 'eighth', lyric: 'the' },
  ],
  [{ note: 'E4', duration: 'whole', lyric: 'way!' }],
  [
    { note: 'F4', duration: 'quarter', lyric: 'Oh' },
    { note: 'F4', duration: 'quarter', lyric: 'what' },
    { note: 'F4', duration: 'dotted-quarter', lyric: 'fun' },
    { note: 'F4', duration: 'eighth', lyric: 'it' },
  ],
  [
    { note: 'F4', duration: 'quarter', lyric: 'is' },
    { note: 'E4', duration: 'quarter', lyric: 'to' },
    { note: 'E4', duration: 'quarter', lyric: 'ride' },
    { note: 'E4', duration: 'eighth', lyric: 'in', beamGroup: 'jb14a' },
    { note: 'E4', duration: 'eighth', lyric: 'a', beamGroup: 'jb14a' },
  ],
  [
    { note: 'G4', duration: 'quarter', lyric: 'one-' },
    { note: 'G4', duration: 'quarter', lyric: 'horse' },
    { note: 'F4', duration: 'quarter', lyric: 'o-' },
    { note: 'D4', duration: 'quarter', lyric: 'pen' },
  ],
  [{ note: 'C4', duration: 'whole', lyric: 'sleigh!' }],
];

export const song: Song = {
    id: 'jingle-bells',
    title: 'Jingle Bells',
    subtitle: 'Holiday Rhyme Chorus · C Major',
    composer: 'James Lord Pierpont',
    difficulty: 'Starter',
    keySignature: 'C Major',
    timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
    defaultBpm: 112,
    totalMeasures: 16,
    measuresPerSystem: 4,
    category: 'rhyme',
    popularityRank: 3,
    accentColor: '#0F6B4E',
    practiceTip:
      'Keep the repeated E4 and F4 notes crisp and buoyant; use alternating i-m right-hand fingers on the eighth-note pickup.',
    events: buildEvents(JINGLE_BELLS_MEASURES),
};

export default song;
