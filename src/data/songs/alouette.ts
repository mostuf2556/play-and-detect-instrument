import { Song } from '../../types/music';
import { RawEvent, buildEvents } from '../songTypes';

// 4/4 time · C Major · Alouette (Gentille Alouette)
const ALOUETTE_MEASURES: RawEvent[][] = [
  [
    { note: 'C4', duration: 'dotted-quarter', lyric: 'A-' },
    { note: 'D4', duration: 'eighth', lyric: 'lou-' },
    { note: 'E4', duration: 'quarter', lyric: 'et-' },
    { note: 'E4', duration: 'quarter', lyric: 'te,' },
  ],
  [
    { note: 'D4', duration: 'eighth', lyric: 'gen-', beamGroup: 'al2' },
    { note: 'C4', duration: 'eighth', lyric: 'tille', beamGroup: 'al2' },
    { note: 'D4', duration: 'eighth', lyric: 'a-', beamGroup: 'al2b' },
    { note: 'E4', duration: 'eighth', lyric: 'lou-', beamGroup: 'al2b' },
    { note: 'C4', duration: 'quarter', lyric: 'et-' },
    { note: 'G3', duration: 'quarter', lyric: 'te,' },
  ],
  [
    { note: 'C4', duration: 'dotted-quarter', lyric: 'A-' },
    { note: 'D4', duration: 'eighth', lyric: 'lou-' },
    { note: 'E4', duration: 'quarter', lyric: 'et-' },
    { note: 'E4', duration: 'quarter', lyric: 'te,' },
  ],
  [
    { note: 'D4', duration: 'eighth', lyric: 'je', beamGroup: 'al4' },
    { note: 'C4', duration: 'eighth', lyric: 'te', beamGroup: 'al4' },
    { note: 'D4', duration: 'eighth', lyric: 'plu-', beamGroup: 'al4b' },
    { note: 'E4', duration: 'eighth', lyric: 'me-', beamGroup: 'al4b' },
    { note: 'C4', duration: 'half', lyric: 'rai.' },
  ],
  [
    { note: 'G4', duration: 'quarter', lyric: 'Je' },
    { note: 'G4', duration: 'quarter', lyric: 'te' },
    { note: 'G4', duration: 'quarter', lyric: 'plu-' },
    { note: 'E4', duration: 'quarter', lyric: 'me-' },
  ],
  [
    { note: 'F4', duration: 'quarter', lyric: 'rai' },
    { note: 'F4', duration: 'quarter', lyric: 'la' },
    { note: 'F4', duration: 'quarter', lyric: 'tê-' },
    { note: 'D4', duration: 'quarter', lyric: 'te,' },
  ],
  [
    { note: 'E4', duration: 'quarter', lyric: 'Et' },
    { note: 'D4', duration: 'quarter', lyric: 'le' },
    { note: 'C4', duration: 'quarter', lyric: 'bec' },
    { note: 'E4', duration: 'quarter', lyric: 'et' },
  ],
  [
    { note: 'D4', duration: 'half', lyric: 'les' },
    { note: 'C4', duration: 'half', lyric: 'yeux!' },
  ],
];

export const song: Song = {
  id: 'alouette',
  title: 'Alouette (Gentille Alouette)',
  subtitle: 'Traditional French-Canadian Rhyme · C Major',
  composer: 'Traditional French-Canadian',
  difficulty: 'Beginner',
  keySignature: 'C Major',
  timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
  defaultBpm: 108,
  totalMeasures: 8,
  measuresPerSystem: 4,
  category: 'rhyme',
  popularityRank: 63,
  accentColor: '#0F6B4E',
  practiceTip:
    'Watch the dotted-quarter into eighth rhythm in bars 1 and 3, keeping the call-and-response melody crisp.',
  events: buildEvents(ALOUETTE_MEASURES),
};

export default song;
