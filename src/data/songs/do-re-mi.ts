import { Song } from '../../types/music';
import { RawEvent, buildEvents } from '../songTypes';

// 4/4 time · C Major · Do-Re-Mi (Do-a-Deer)
const DO_RE_MI_MEASURES: RawEvent[][] = [
  // 1: Doe, a deer, a
  [
    { note: 'C4', duration: 'dotted-quarter', lyric: 'Doe,' },
    { note: 'D4', duration: 'eighth', lyric: 'a' },
    { note: 'E4', duration: 'dotted-quarter', lyric: 'deer,' },
    { note: 'C4', duration: 'eighth', lyric: 'a' },
  ],
  // 2: fe-male deer,
  [
    { note: 'E4', duration: 'quarter', lyric: 'fe-' },
    { note: 'C4', duration: 'quarter', lyric: 'male' },
    { note: 'E4', duration: 'half', lyric: 'deer,' },
  ],
  // 3: Ray, a drop of gold-en
  [
    { note: 'D4', duration: 'dotted-quarter', lyric: 'Ray,' },
    { note: 'E4', duration: 'eighth', lyric: 'a' },
    { note: 'F4', duration: 'eighth', lyric: 'drop', beamGroup: 'm3a' },
    { note: 'F4', duration: 'eighth', lyric: 'of', beamGroup: 'm3a' },
    { note: 'E4', duration: 'eighth', lyric: 'gold-', beamGroup: 'm3b' },
    { note: 'D4', duration: 'eighth', lyric: 'en', beamGroup: 'm3b' },
  ],
  // 4: sun.
  [{ note: 'F4', duration: 'whole', lyric: 'sun.' }],
  // 5: Me, a name I
  [
    { note: 'E4', duration: 'dotted-quarter', lyric: 'Me,' },
    { note: 'F4', duration: 'eighth', lyric: 'a' },
    { note: 'G4', duration: 'dotted-quarter', lyric: 'name' },
    { note: 'E4', duration: 'eighth', lyric: 'I' },
  ],
  // 6: call my-self,
  [
    { note: 'G4', duration: 'quarter', lyric: 'call' },
    { note: 'E4', duration: 'quarter', lyric: 'my-' },
    { note: 'G4', duration: 'half', lyric: 'self,' },
  ],
  // 7: Far, a long, long way to
  [
    { note: 'F4', duration: 'dotted-quarter', lyric: 'Far,' },
    { note: 'G4', duration: 'eighth', lyric: 'a' },
    { note: 'A4', duration: 'eighth', lyric: 'long,', beamGroup: 'm7a' },
    { note: 'A4', duration: 'eighth', lyric: 'long', beamGroup: 'm7a' },
    { note: 'G4', duration: 'eighth', lyric: 'way', beamGroup: 'm7b' },
    { note: 'F4', duration: 'eighth', lyric: 'to', beamGroup: 'm7b' },
  ],
  // 8: run.
  [{ note: 'A4', duration: 'whole', lyric: 'run.' }],
  // 9: Sew, a nee-dle pull-ing
  [
    { note: 'G4', duration: 'dotted-quarter', lyric: 'Sew,' },
    { note: 'C4', duration: 'eighth', lyric: 'a' },
    { note: 'D4', duration: 'eighth', lyric: 'nee-', beamGroup: 'm9a' },
    { note: 'E4', duration: 'eighth', lyric: 'dle', beamGroup: 'm9a' },
    { note: 'F4', duration: 'eighth', lyric: 'pull-', beamGroup: 'm9b' },
    { note: 'G4', duration: 'eighth', lyric: 'ing', beamGroup: 'm9b' },
  ],
  // 10: thread,
  [{ note: 'A4', duration: 'whole', lyric: 'thread,' }],
  // 11: La, a note to fol-low
  [
    { note: 'A4', duration: 'dotted-quarter', lyric: 'La,' },
    { note: 'D4', duration: 'eighth', lyric: 'a' },
    { note: 'E4', duration: 'eighth', lyric: 'note', beamGroup: 'm11a' },
    { note: 'F#4', duration: 'eighth', lyric: 'to', beamGroup: 'm11a' },
    { note: 'G4', duration: 'eighth', lyric: 'fol-', beamGroup: 'm11b' },
    { note: 'A4', duration: 'eighth', lyric: 'low', beamGroup: 'm11b' },
  ],
  // 12: sew,
  [{ note: 'B4', duration: 'whole', lyric: 'sew,' }],
  // 13: Tea, a drink with jam and
  [
    { note: 'B4', duration: 'dotted-quarter', lyric: 'Tea,' },
    { note: 'E4', duration: 'eighth', lyric: 'a' },
    { note: 'F#4', duration: 'eighth', lyric: 'drink', beamGroup: 'm13a' },
    { note: 'G#4', duration: 'eighth', lyric: 'with', beamGroup: 'm13a' },
    { note: 'A4', duration: 'eighth', lyric: 'jam', beamGroup: 'm13b' },
    { note: 'B4', duration: 'eighth', lyric: 'and', beamGroup: 'm13b' },
  ],
  // 14: bread, (rest) That will
  [
    { note: 'C5', duration: 'half', lyric: 'bread,' },
    { rest: true, duration: 'quarter' },
    { note: 'C5', duration: 'eighth', lyric: 'That', beamGroup: 'm14a' },
    { note: 'B4', duration: 'eighth', lyric: 'will', beamGroup: 'm14a' },
  ],
  // 15: bring us back to
  [
    { note: 'A4', duration: 'quarter', lyric: 'bring' },
    { note: 'F4', duration: 'quarter', lyric: 'us' },
    { note: 'B4', duration: 'quarter', lyric: 'back' },
    { note: 'G4', duration: 'quarter', lyric: 'to' },
  ],
  // 16: Do!
  [{ note: 'C5', duration: 'whole', lyric: 'Do!' }],
];

export const song: Song = {
    id: 'do-re-mi',
    title: 'Do-Re-Mi (Do-a-Deer)',
    subtitle: 'From The Sound of Music · First-Position Classical Guitar',
    composer: 'Richard Rodgers',
    difficulty: 'Beginner',
    keySignature: 'C Major',
    timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
    defaultBpm: 92,
    totalMeasures: 16,
    measuresPerSystem: 4,
    category: 'folk',
    popularityRank: 11,
    accentColor: '#0284C7',
    practiceTip:
      'Keep your thumb behind the 2nd fret on the back of the neck and curl your left fingers so open strings (D, G, B) ring clearly.',
    events: buildEvents(DO_RE_MI_MEASURES),
};

export default song;
