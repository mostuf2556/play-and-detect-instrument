import { Song } from '../../types/music';
import { RawEvent, buildEvents } from '../songTypes';

// 4/4 time · C Major · Giro Giro Tondo (Traditional Italian Circle Rhyme — Public Domain)
// Authentic verse: "Giro, giro, tondo, casca il mondo, casca la terra, tutti giù per terra!"
// Uses the traditional Sol–Mi–La children's circle-game chant melody (2 passes).
const GIRO_GIRO_TONDO_MEASURES: RawEvent[][] = [
  [
    { note: 'G4', duration: 'quarter', lyric: 'Gi-' },
    { note: 'G4', duration: 'quarter', lyric: 'ro,' },
    { note: 'E4', duration: 'quarter', lyric: 'gi-' },
    { note: 'A4', duration: 'quarter', lyric: 'ro,' },
  ],
  [
    { note: 'G4', duration: 'half', lyric: 'ton-' },
    { note: 'E4', duration: 'half', lyric: 'do,' },
  ],
  [
    { note: 'G4', duration: 'eighth', lyric: 'ca-', beamGroup: 'ggt3a' },
    { note: 'G4', duration: 'eighth', lyric: 'sca il', beamGroup: 'ggt3a' },
    { note: 'E4', duration: 'quarter', lyric: 'mon-' },
    { note: 'G4', duration: 'half', lyric: 'do,' },
  ],
  [
    { note: 'G4', duration: 'eighth', lyric: 'ca-', beamGroup: 'ggt4a' },
    { note: 'G4', duration: 'eighth', lyric: 'sca', beamGroup: 'ggt4a' },
    { note: 'E4', duration: 'quarter', lyric: 'la' },
    { note: 'G4', duration: 'quarter', lyric: 'ter-' },
    { note: 'E4', duration: 'quarter', lyric: 'ra,' },
  ],
  [
    { note: 'G4', duration: 'quarter', lyric: 'tut-' },
    { note: 'G4', duration: 'quarter', lyric: 'ti' },
    { note: 'A4', duration: 'quarter', lyric: 'giù' },
    { note: 'G4', duration: 'quarter', lyric: 'per' },
  ],
  [
    { note: 'E4', duration: 'half', lyric: 'ter-' },
    { note: 'C4', duration: 'half', lyric: 'ra!' },
  ],
  [
    { note: 'G4', duration: 'quarter', lyric: 'Gi-' },
    { note: 'G4', duration: 'quarter', lyric: 'ro,' },
    { note: 'E4', duration: 'quarter', lyric: 'gi-' },
    { note: 'A4', duration: 'quarter', lyric: 'ro,' },
  ],
  [
    { note: 'G4', duration: 'half', lyric: 'ton-' },
    { note: 'E4', duration: 'half', lyric: 'do,' },
  ],
  [
    { note: 'G4', duration: 'eighth', lyric: 'ca-', beamGroup: 'ggt9a' },
    { note: 'G4', duration: 'eighth', lyric: 'sca il', beamGroup: 'ggt9a' },
    { note: 'E4', duration: 'quarter', lyric: 'mon-' },
    { note: 'G4', duration: 'half', lyric: 'do,' },
  ],
  [
    { note: 'G4', duration: 'eighth', lyric: 'ca-', beamGroup: 'ggt10a' },
    { note: 'G4', duration: 'eighth', lyric: 'sca', beamGroup: 'ggt10a' },
    { note: 'E4', duration: 'quarter', lyric: 'la' },
    { note: 'G4', duration: 'quarter', lyric: 'ter-' },
    { note: 'E4', duration: 'quarter', lyric: 'ra,' },
  ],
  [
    { note: 'G4', duration: 'quarter', lyric: 'tut-' },
    { note: 'G4', duration: 'quarter', lyric: 'ti' },
    { note: 'A4', duration: 'quarter', lyric: 'giù' },
    { note: 'G4', duration: 'quarter', lyric: 'per' },
  ],
  [
    { note: 'E4', duration: 'half', lyric: 'ter-' },
    { note: 'C4', duration: 'half', lyric: 'ra!' },
  ],
];

export const song: Song = {
  id: 'giro-giro-tondo',
  title: 'Giro Giro Tondo',
  subtitle: 'Traditional Italian Circle Rhyme · C Major',
  composer: 'Traditional Italian',
  difficulty: 'Starter',
  keySignature: 'C Major',
  timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
  defaultBpm: 96,
  totalMeasures: GIRO_GIRO_TONDO_MEASURES.length,
  measuresPerSystem: 4,
  category: 'rhyme',
  region: 'Italian',
  popularityRank: 65,
  accentColor: '#16A34A',
  practiceTip:
    'Keep a playful steady bounce on the classic Sol–Mi–La circle-game melody, dropping gently onto C4 on "terra!".',
  events: buildEvents(GIRO_GIRO_TONDO_MEASURES),
};

export default song;
