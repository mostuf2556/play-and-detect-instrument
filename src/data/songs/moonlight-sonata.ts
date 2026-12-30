import { Song } from '../../types/music';
import { RawEvent, buildEvents } from '../songTypes';

// 6/8 time · A Minor · Moonlight Sonata (Op. 27, No. 2 — Beethoven, 1801, Public Domain)
const MOONLIGHT_SONATA_MEASURES: RawEvent[][] = [
  [
    { note: 'A3', duration: 'eighth', beamGroup: 'ms1a' },
    { note: 'C4', duration: 'eighth', beamGroup: 'ms1a' },
    { note: 'E4', duration: 'eighth', beamGroup: 'ms1a' },
    { note: 'A3', duration: 'eighth', beamGroup: 'ms1b' },
    { note: 'C4', duration: 'eighth', beamGroup: 'ms1b' },
    { note: 'E4', duration: 'eighth', beamGroup: 'ms1b' },
  ],
  [
    { note: 'G3', duration: 'eighth', beamGroup: 'ms2a' },
    { note: 'C4', duration: 'eighth', beamGroup: 'ms2a' },
    { note: 'E4', duration: 'eighth', beamGroup: 'ms2a' },
    { note: 'G3', duration: 'eighth', beamGroup: 'ms2b' },
    { note: 'C4', duration: 'eighth', beamGroup: 'ms2b' },
    { note: 'E4', duration: 'eighth', beamGroup: 'ms2b' },
  ],
  [
    { note: 'F3', duration: 'eighth', beamGroup: 'ms3a' },
    { note: 'A3', duration: 'eighth', beamGroup: 'ms3a' },
    { note: 'C4', duration: 'eighth', beamGroup: 'ms3a' },
    { note: 'F3', duration: 'eighth', beamGroup: 'ms3b' },
    { note: 'A3', duration: 'eighth', beamGroup: 'ms3b' },
    { note: 'C4', duration: 'eighth', beamGroup: 'ms3b' },
  ],
  [
    { note: 'E3', duration: 'eighth', beamGroup: 'ms4a' },
    { note: 'G#4', duration: 'eighth', beamGroup: 'ms4a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'ms4a' },
    { note: 'E3', duration: 'eighth', beamGroup: 'ms4b' },
    { note: 'G#4', duration: 'eighth', beamGroup: 'ms4b' },
    { note: 'B4', duration: 'eighth', beamGroup: 'ms4b' },
  ],
  [
    { note: 'A3', duration: 'eighth', beamGroup: 'ms5a' },
    { note: 'C4', duration: 'eighth', beamGroup: 'ms5a' },
    { note: 'E4', duration: 'eighth', beamGroup: 'ms5a' },
    { note: 'E5', duration: 'quarter' },
    { note: 'E5', duration: 'eighth' },
  ],
  [
    { note: 'A3', duration: 'eighth', beamGroup: 'ms6a' },
    { note: 'C4', duration: 'eighth', beamGroup: 'ms6a' },
    { note: 'E4', duration: 'eighth', beamGroup: 'ms6a' },
    { note: 'E5', duration: 'dotted-quarter' },
  ],
  [
    { note: 'F3', duration: 'eighth', beamGroup: 'ms7a' },
    { note: 'A3', duration: 'eighth', beamGroup: 'ms7a' },
    { note: 'C4', duration: 'eighth', beamGroup: 'ms7a' },
    { note: 'F5', duration: 'quarter' },
    { note: 'F5', duration: 'eighth' },
  ],
  [
    { note: 'E3', duration: 'eighth', beamGroup: 'ms8a' },
    { note: 'G#4', duration: 'eighth', beamGroup: 'ms8a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'ms8a' },
    { note: 'E5', duration: 'dotted-quarter' },
  ],
  [
    { note: 'A3', duration: 'eighth', beamGroup: 'ms9a' },
    { note: 'C4', duration: 'eighth', beamGroup: 'ms9a' },
    { note: 'E4', duration: 'eighth', beamGroup: 'ms9a' },
    { note: 'D5', duration: 'quarter' },
    { note: 'C5', duration: 'eighth' },
  ],
  [
    { note: 'G3', duration: 'eighth', beamGroup: 'ms10a' },
    { note: 'B3', duration: 'eighth', beamGroup: 'ms10a' },
    { note: 'D4', duration: 'eighth', beamGroup: 'ms10a' },
    { note: 'B4', duration: 'quarter' },
    { note: 'C5', duration: 'eighth' },
  ],
  [
    { note: 'E3', duration: 'eighth', beamGroup: 'ms11a' },
    { note: 'G#4', duration: 'eighth', beamGroup: 'ms11a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'ms11a' },
    { note: 'B4', duration: 'quarter' },
    { note: 'G#4', duration: 'eighth' },
  ],
  [
    { note: 'A3', duration: 'eighth', beamGroup: 'ms12a' },
    { note: 'C4', duration: 'eighth', beamGroup: 'ms12a' },
    { note: 'E4', duration: 'eighth', beamGroup: 'ms12a' },
    { note: 'A4', duration: 'dotted-quarter' },
  ],
];

export const song: Song = {
    id: 'moonlight-sonata',
    title: 'Moonlight Sonata (Op. 27, No. 2)',
    subtitle: '6/8 Opening Adagio · A Minor Arrangement',
    composer: 'Ludwig van Beethoven',
    difficulty: 'Intermediate',
    keySignature: 'A Minor',
    timeSignature: { beatsPerMeasure: 6, beatUnit: 8 },
    defaultBpm: 60,
    totalMeasures: 12,
    measuresPerSystem: 4,
    category: 'classical',
    popularityRank: 14,
    accentColor: '#3730A3',
    practiceTip:
      'Play the lower arpeggio softly and evenly so the high sustained melody notes float clearly above it.',
    events: buildEvents(MOONLIGHT_SONATA_MEASURES),
};

export default song;
