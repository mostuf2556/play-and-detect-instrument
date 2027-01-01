import { Song } from '../../types/music';
import { RawEvent, buildEvents } from '../songTypes';

// 4/4 time · A Minor · Bella Ciao (Traditional Italian Folk Song — Public Domain)
const BELLA_CIAO_MEASURES: RawEvent[][] = [
  [
    { rest: true, duration: 'half' },
    { note: 'E4', duration: 'eighth', lyric: 'U-', beamGroup: 'bc1a' },
    { note: 'A4', duration: 'eighth', lyric: 'na', beamGroup: 'bc1a' },
    { note: 'B4', duration: 'eighth', lyric: 'mat-', beamGroup: 'bc1b' },
    { note: 'C5', duration: 'eighth', lyric: 'ti-', beamGroup: 'bc1b' },
  ],
  [
    { note: 'A4', duration: 'half', lyric: 'na' },
    { note: 'E4', duration: 'eighth', lyric: 'mi', beamGroup: 'bc2a' },
    { note: 'A4', duration: 'eighth', lyric: 'son', beamGroup: 'bc2a' },
    { note: 'B4', duration: 'eighth', lyric: 'sve-', beamGroup: 'bc2b' },
    { note: 'C5', duration: 'eighth', lyric: 'glia-', beamGroup: 'bc2b' },
  ],
  [
    { note: 'A4', duration: 'half', lyric: 'to,' },
    { note: 'E4', duration: 'eighth', lyric: 'o', beamGroup: 'bc3a' },
    { note: 'A4', duration: 'eighth', lyric: 'bel-', beamGroup: 'bc3a' },
    { note: 'B4', duration: 'eighth', lyric: 'la', beamGroup: 'bc3b' },
    { note: 'C5', duration: 'eighth', lyric: 'ciao,', beamGroup: 'bc3b' },
  ],
  [
    { note: 'C5', duration: 'eighth', lyric: 'ciao,', beamGroup: 'bc4a' },
    { note: 'B4', duration: 'eighth', lyric: 'bel-', beamGroup: 'bc4a' },
    { note: 'A4', duration: 'eighth', lyric: 'la', beamGroup: 'bc4b' },
    { note: 'C5', duration: 'eighth', lyric: 'ciao,', beamGroup: 'bc4b' },
    { note: 'B4', duration: 'eighth', lyric: 'bel-', beamGroup: 'bc4c' },
    { note: 'A4', duration: 'eighth', lyric: 'la', beamGroup: 'bc4c' },
    { note: 'E5', duration: 'quarter', lyric: 'ciao,' },
  ],
  [
    { note: 'E5', duration: 'quarter', lyric: 'ciao,' },
    { note: 'E5', duration: 'quarter', lyric: 'ciao!' },
    { note: 'D5', duration: 'eighth', lyric: 'U-', beamGroup: 'bc5a' },
    { note: 'E5', duration: 'eighth', lyric: 'na', beamGroup: 'bc5a' },
    { note: 'F5', duration: 'quarter', lyric: 'mat-' },
  ],
  [
    { note: 'F5', duration: 'half', lyric: 'ti-na' },
    { note: 'F5', duration: 'eighth', lyric: 'mi', beamGroup: 'bc6a' },
    { note: 'E5', duration: 'eighth', lyric: 'son', beamGroup: 'bc6a' },
    { note: 'D5', duration: 'eighth', lyric: 'sve-', beamGroup: 'bc6b' },
    { note: 'F5', duration: 'eighth', lyric: 'glia-', beamGroup: 'bc6b' },
  ],
  [
    { note: 'E5', duration: 'half', lyric: 'to' },
    { note: 'E5', duration: 'eighth', lyric: 'e ho', beamGroup: 'bc7a' },
    { note: 'D5', duration: 'eighth', lyric: 'tro-', beamGroup: 'bc7a' },
    { note: 'C5', duration: 'eighth', lyric: 'va-', beamGroup: 'bc7b' },
    { note: 'B4', duration: 'eighth', lyric: 'to', beamGroup: 'bc7b' },
  ],
  [
    { note: 'E5', duration: 'quarter', lyric: "l'in-" },
    { note: 'B4', duration: 'quarter', lyric: 'va-' },
    { note: 'C5', duration: 'quarter', lyric: 'sor,' },
    { note: 'B4', duration: 'quarter', lyric: 'o' },
  ],
  [
    { note: 'A4', duration: 'half', lyric: 'bel-' },
    { note: 'E4', duration: 'eighth', lyric: 'la', beamGroup: 'bc9a' },
    { note: 'A4', duration: 'eighth', lyric: 'ciao,', beamGroup: 'bc9a' },
    { note: 'B4', duration: 'eighth', lyric: 'bel-', beamGroup: 'bc9b' },
    { note: 'C5', duration: 'eighth', lyric: 'la', beamGroup: 'bc9b' },
  ],
  [
    { note: 'C5', duration: 'eighth', lyric: 'ciao,', beamGroup: 'bc10a' },
    { note: 'B4', duration: 'eighth', lyric: 'bel-', beamGroup: 'bc10a' },
    { note: 'A4', duration: 'eighth', lyric: 'la', beamGroup: 'bc10b' },
    { note: 'C5', duration: 'eighth', lyric: 'ciao,', beamGroup: 'bc10b' },
    { note: 'B4', duration: 'eighth', lyric: 'ciao,', beamGroup: 'bc10c' },
    { note: 'A4', duration: 'eighth', lyric: 'ciao,', beamGroup: 'bc10c' },
    { note: 'E5', duration: 'quarter', lyric: 'ciao!' },
  ],
  [
    { note: 'E5', duration: 'quarter' },
    { note: 'B4', duration: 'quarter' },
    { note: 'C5', duration: 'quarter' },
    { note: 'B4', duration: 'quarter' },
  ],
  [{ note: 'A4', duration: 'whole' }],
];

export const song: Song = {
  id: 'bella-ciao',
  title: 'Bella Ciao',
  subtitle: 'Traditional Italian Folk Song · A Minor',
  composer: 'Traditional Italian',
  difficulty: 'Beginner',
  keySignature: 'A Minor',
  timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
  defaultBpm: 112,
  totalMeasures: 12,
  measuresPerSystem: 4,
  category: 'folk',
  region: 'Italian',
  popularityRank: 21,
  accentColor: '#B91C1C',
  practiceTip:
    'Count "1-2" before the opening pickup notes on beat 3, and keep the driving off-beat energy steady.',
  events: buildEvents(BELLA_CIAO_MEASURES),
};

export default song;
