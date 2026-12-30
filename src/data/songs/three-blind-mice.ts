import { Song } from '../../types/music';
import { RawEvent, buildEvents } from '../songTypes';

// Three Blind Mice (C Major, 4/4, 8 measures)
const THREE_BLIND_MICE_MEASURES: RawEvent[][] = [
  [
    { note: 'E4', duration: 'quarter', lyric: 'Three' },
    { note: 'D4', duration: 'quarter', lyric: 'blind' },
    { note: 'C4', duration: 'half', lyric: 'mice,' },
  ],
  [
    { note: 'E4', duration: 'quarter', lyric: 'three' },
    { note: 'D4', duration: 'quarter', lyric: 'blind' },
    { note: 'C4', duration: 'half', lyric: 'mice.' },
  ],
  [
    { note: 'G4', duration: 'quarter', lyric: 'See' },
    { note: 'F4', duration: 'eighth', lyric: 'how', beamGroup: 'tm1' },
    { note: 'F4', duration: 'eighth', lyric: 'they', beamGroup: 'tm1' },
    { note: 'E4', duration: 'half', lyric: 'run,' },
  ],
  [
    { note: 'G4', duration: 'quarter', lyric: 'see' },
    { note: 'F4', duration: 'eighth', lyric: 'how', beamGroup: 'tm2' },
    { note: 'F4', duration: 'eighth', lyric: 'they', beamGroup: 'tm2' },
    { note: 'E4', duration: 'half', lyric: 'run.' },
  ],
  [
    { note: 'G4', duration: 'eighth', lyric: 'They', beamGroup: 'tm3' },
    { note: 'C5', duration: 'eighth', lyric: 'all', beamGroup: 'tm3' },
    { note: 'C5', duration: 'eighth', lyric: 'ran', beamGroup: 'tm4' },
    { note: 'B4', duration: 'eighth', lyric: 'af-', beamGroup: 'tm4' },
    { note: 'A4', duration: 'eighth', lyric: 'ter', beamGroup: 'tm5' },
    { note: 'B4', duration: 'eighth', lyric: 'the', beamGroup: 'tm5' },
    { note: 'C5', duration: 'eighth', lyric: 'far-', beamGroup: 'tm6' },
    { note: 'C5', duration: 'eighth', lyric: 'mer\'s', beamGroup: 'tm6' },
  ],
  [
    { note: 'G4', duration: 'half', lyric: 'wife,' },
    { note: 'G4', duration: 'eighth', lyric: 'who', beamGroup: 'tm7' },
    { note: 'C5', duration: 'eighth', lyric: 'cut', beamGroup: 'tm7' },
    { note: 'C5', duration: 'eighth', lyric: 'off', beamGroup: 'tm8' },
    { note: 'B4', duration: 'eighth', lyric: 'their', beamGroup: 'tm8' },
  ],
  [
    { note: 'A4', duration: 'eighth', lyric: 'tails', beamGroup: 'tm9' },
    { note: 'B4', duration: 'eighth', lyric: 'with', beamGroup: 'tm9' },
    { note: 'C5', duration: 'eighth', lyric: 'a', beamGroup: 'tm10' },
    { note: 'G4', duration: 'eighth', lyric: 'carv-', beamGroup: 'tm10' },
    { note: 'G4', duration: 'quarter', lyric: 'ing' },
    { note: 'G4', duration: 'quarter', lyric: 'knife.' },
  ],
  [
    { note: 'E4', duration: 'quarter', lyric: 'Three' },
    { note: 'D4', duration: 'quarter', lyric: 'blind' },
    { note: 'C4', duration: 'half', lyric: 'mice.' },
  ],
];

export const song: Song = {
    id: 'three-blind-mice',
    title: 'Three Blind Mice',
    subtitle: 'Traditional Round Rhyme · C Major',
    composer: 'Traditional',
    difficulty: 'Beginner',
    keySignature: 'C Major',
    timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
    defaultBpm: 96,
    totalMeasures: 8,
    measuresPerSystem: 4,
    category: 'rhyme',
    popularityRank: 30,
    accentColor: '#059669',
    practiceTip:
      'Start slowly on measures 5–7 where the melody jumps up to C5 (1st fret, 2nd string) in running eighth notes.',
    events: buildEvents(THREE_BLIND_MICE_MEASURES),
};

export default song;
