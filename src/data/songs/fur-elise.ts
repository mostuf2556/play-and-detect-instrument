import { Song } from '../../types/music';
import { RawEvent, buildEvents } from '../songTypes';

// 3/4 time · A Minor · Für Elise (Beethoven, 1810 — Public Domain)
const FUR_ELISE_MEASURES: RawEvent[][] = [
  [
    { rest: true, duration: 'quarter' },
    { note: 'E5', duration: 'eighth', beamGroup: 'fe1a' },
    { note: 'D#5', duration: 'eighth', beamGroup: 'fe1a' },
    { note: 'E5', duration: 'eighth', beamGroup: 'fe1b' },
    { note: 'D#5', duration: 'eighth', beamGroup: 'fe1b' },
  ],
  [
    { note: 'E5', duration: 'eighth', beamGroup: 'fe2a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'fe2a' },
    { note: 'D5', duration: 'eighth', beamGroup: 'fe2b' },
    { note: 'C5', duration: 'eighth', beamGroup: 'fe2b' },
    { note: 'A4', duration: 'quarter' },
  ],
  [
    { rest: true, duration: 'eighth' },
    { note: 'C4', duration: 'eighth' },
    { note: 'E4', duration: 'eighth', beamGroup: 'fe3a' },
    { note: 'A4', duration: 'eighth', beamGroup: 'fe3a' },
    { note: 'B4', duration: 'quarter' },
  ],
  [
    { rest: true, duration: 'eighth' },
    { note: 'E4', duration: 'eighth' },
    { note: 'G#4', duration: 'eighth', beamGroup: 'fe4a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'fe4a' },
    { note: 'C5', duration: 'quarter' },
  ],
  [
    { rest: true, duration: 'eighth' },
    { note: 'E4', duration: 'eighth' },
    { note: 'E5', duration: 'eighth', beamGroup: 'fe5a' },
    { note: 'D#5', duration: 'eighth', beamGroup: 'fe5a' },
    { note: 'E5', duration: 'eighth', beamGroup: 'fe5b' },
    { note: 'D#5', duration: 'eighth', beamGroup: 'fe5b' },
  ],
  [
    { note: 'E5', duration: 'eighth', beamGroup: 'fe6a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'fe6a' },
    { note: 'D5', duration: 'eighth', beamGroup: 'fe6b' },
    { note: 'C5', duration: 'eighth', beamGroup: 'fe6b' },
    { note: 'A4', duration: 'quarter' },
  ],
  [
    { rest: true, duration: 'eighth' },
    { note: 'C4', duration: 'eighth' },
    { note: 'E4', duration: 'eighth', beamGroup: 'fe7a' },
    { note: 'A4', duration: 'eighth', beamGroup: 'fe7a' },
    { note: 'B4', duration: 'quarter' },
  ],
  [
    { rest: true, duration: 'eighth' },
    { note: 'E4', duration: 'eighth' },
    { note: 'C5', duration: 'eighth', beamGroup: 'fe8a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'fe8a' },
    { note: 'A4', duration: 'quarter' },
  ],
  [
    { rest: true, duration: 'eighth' },
    { note: 'B4', duration: 'eighth' },
    { note: 'C5', duration: 'eighth', beamGroup: 'fe9a' },
    { note: 'D5', duration: 'eighth', beamGroup: 'fe9a' },
    { note: 'E5', duration: 'quarter' },
  ],
  [
    { note: 'G4', duration: 'eighth', beamGroup: 'fe10a' },
    { note: 'F5', duration: 'eighth', beamGroup: 'fe10a' },
    { note: 'E5', duration: 'eighth', beamGroup: 'fe10b' },
    { note: 'D5', duration: 'eighth', beamGroup: 'fe10b' },
    { note: 'F4', duration: 'eighth', beamGroup: 'fe10c' },
    { note: 'E5', duration: 'eighth', beamGroup: 'fe10c' },
  ],
  [
    { note: 'D5', duration: 'eighth', beamGroup: 'fe11a' },
    { note: 'C5', duration: 'eighth', beamGroup: 'fe11a' },
    { note: 'E4', duration: 'eighth', beamGroup: 'fe11b' },
    { note: 'D5', duration: 'eighth', beamGroup: 'fe11b' },
    { note: 'C5', duration: 'eighth', beamGroup: 'fe11c' },
    { note: 'B4', duration: 'eighth', beamGroup: 'fe11c' },
  ],
  [{ note: 'A4', duration: 'dotted-half' }],
];

export const song: Song = {
    id: 'fur-elise',
    title: 'Für Elise (Main Theme)',
    subtitle: 'Bagatelle No. 25 · Classic Rondo Motif (A Minor)',
    composer: 'Ludwig van Beethoven',
    difficulty: 'Intermediate',
    keySignature: 'A Minor',
    timeSignature: { beatsPerMeasure: 3, beatUnit: 4 },
    defaultBpm: 96,
    totalMeasures: 12,
    measuresPerSystem: 4,
    category: 'classical',
    popularityRank: 12,
    accentColor: '#4338CA',
    practiceTip:
      'Keep the opening E5–D#5 alternation crisp and even; use light fingers on the descending arpeggio sequence in measures 10–11.',
    events: buildEvents(FUR_ELISE_MEASURES),
};

export default song;
