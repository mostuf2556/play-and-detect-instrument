import { Song } from '../../types/music';
import { RawEvent, buildEvents } from '../songTypes';

// 6/8 time · A Minor · Tarantella Napoletana (Instrumental Study — Public Domain)
const TARANTELLA_MEASURES: RawEvent[][] = [
  [
    { note: 'E4', duration: 'eighth' },
    { note: 'A4', duration: 'eighth' },
    { note: 'C5', duration: 'eighth' },
    { note: 'E5', duration: 'eighth' },
    { note: 'A4', duration: 'eighth' },
    { note: 'C5', duration: 'eighth' },
  ],
  [
    { note: 'B4', duration: 'eighth' },
    { note: 'G#4', duration: 'eighth' },
    { note: 'E4', duration: 'eighth' },
    { note: 'A4', duration: 'dotted-quarter' },
  ],
  [
    { note: 'E4', duration: 'eighth' },
    { note: 'A4', duration: 'eighth' },
    { note: 'C5', duration: 'eighth' },
    { note: 'E5', duration: 'eighth' },
    { note: 'C5', duration: 'eighth' },
    { note: 'A4', duration: 'eighth' },
  ],
  [
    { note: 'B4', duration: 'quarter' },
    { note: 'G#4', duration: 'eighth' },
    { note: 'A4', duration: 'dotted-quarter' },
  ],
  [
    { note: 'C5', duration: 'eighth' },
    { note: 'D5', duration: 'eighth' },
    { note: 'E5', duration: 'eighth' },
    { note: 'F5', duration: 'eighth' },
    { note: 'E5', duration: 'eighth' },
    { note: 'D5', duration: 'eighth' },
  ],
  [
    { note: 'C5', duration: 'eighth' },
    { note: 'B4', duration: 'eighth' },
    { note: 'A4', duration: 'eighth' },
    { note: 'E5', duration: 'dotted-quarter' },
  ],
  [
    { note: 'F5', duration: 'eighth' },
    { note: 'E5', duration: 'eighth' },
    { note: 'D5', duration: 'eighth' },
    { note: 'C5', duration: 'eighth' },
    { note: 'B4', duration: 'eighth' },
    { note: 'A4', duration: 'eighth' },
  ],
  [
    { note: 'B4', duration: 'quarter' },
    { note: 'G#4', duration: 'eighth' },
    { note: 'E4', duration: 'dotted-quarter' },
  ],
  [
    { note: 'E4', duration: 'eighth' },
    { note: 'A4', duration: 'eighth' },
    { note: 'C5', duration: 'eighth' },
    { note: 'E5', duration: 'eighth' },
    { note: 'A4', duration: 'eighth' },
    { note: 'C5', duration: 'eighth' },
  ],
  [
    { note: 'D5', duration: 'eighth' },
    { note: 'C5', duration: 'eighth' },
    { note: 'B4', duration: 'eighth' },
    { note: 'E5', duration: 'dotted-quarter' },
  ],
  [
    { note: 'C5', duration: 'eighth' },
    { note: 'B4', duration: 'eighth' },
    { note: 'A4', duration: 'eighth' },
    { note: 'G#4', duration: 'eighth' },
    { note: 'B4', duration: 'eighth' },
    { note: 'G#4', duration: 'eighth' },
  ],
  [
    { note: 'A4', duration: 'dotted-half' },
  ],
];

export const song: Song = {
  id: 'tarantella-napoletana',
  title: 'Tarantella Napoletana (Study)',
  subtitle: 'Southern Italian 6/8 Instrumental Study · A Minor',
  composer: 'Traditional Southern Italian',
  difficulty: 'Intermediate',
  keySignature: 'A Minor',
  timeSignature: { beatsPerMeasure: 6, beatUnit: 8 },
  defaultBpm: 112,
  totalMeasures: 12,
  measuresPerSystem: 4,
  category: 'folk',
  region: 'Italian',
  popularityRank: 80,
  accentColor: '#B91C1C',
  practiceTip:
    'Start at 80 BPM with brisk alternating i-m fingers on the treble strings, emphasizing the harmonic minor G#4.',
  events: buildEvents(TARANTELLA_MEASURES),
};

export default song;
