import { Song } from '../../types/music';
import { RawEvent, buildEvents } from '../songTypes';

// 6/8 time (3.0 quarter-note beats/bar) · C Major (transposed from Eb major to C4–D5 open position) ·
// Funiculì, Funiculà (Luigi Denza / Peppino Turco, 1880 — Public Domain)
// Transcribed from the verified public-domain score MIDI on flutetunes.com (id=333, Track 1 melody).
const FUNICULI_MEASURES: RawEvent[][] = [
  // Verse opening: "Aissera, Nanninè, me ne sagliette, tu saie addò?"
  [
    { rest: true, duration: 'quarter' },
    { rest: true, duration: 'quarter' },
    { rest: true, duration: 'eighth' },
    { note: 'G4', duration: 'eighth', lyric: 'Ais-' },
  ],
  [{ note: 'C5', duration: 'dotted-half', lyric: 'se-' }],
  [
    { note: 'C5', duration: 'quarter', lyric: 'ra,' },
    { note: 'C5', duration: 'eighth', lyric: 'Nan-' },
    { note: 'B4', duration: 'quarter', lyric: 'ni-' },
    { note: 'B4', duration: 'eighth', lyric: 'nè,' },
  ],
  [
    { note: 'G4', duration: 'quarter', lyric: 'me' },
    { note: 'G4', duration: 'eighth', lyric: 'ne' },
    { note: 'A4', duration: 'quarter', lyric: 'sa-' },
    { note: 'A4', duration: 'eighth', lyric: 'gliet-' },
  ],
  [
    { note: 'E4', duration: 'dotted-quarter', lyric: 'te,' },
    { note: 'E4', duration: 'dotted-quarter' },
  ],
  [
    { note: 'E4', duration: 'quarter', lyric: 'tu' },
    { note: 'E4', duration: 'eighth', lyric: 'saie' },
    { note: 'D4', duration: 'quarter', lyric: 'ad-' },
    { note: 'C4', duration: 'eighth', lyric: 'dò?' },
  ],
  [{ note: 'C4', duration: 'dotted-half' }],
  [
    { note: 'E4', duration: 'quarter', lyric: 'Tu' },
    { note: 'E4', duration: 'eighth', lyric: 'saie' },
    { note: 'D4', duration: 'quarter', lyric: 'ad-' },
    { note: 'C4', duration: 'eighth', lyric: 'dò?' },
  ],
  [{ note: 'C4', duration: 'dotted-half' }],
  // Chorus: "Jammo, jammo 'ncoppa, jammo jà!"
  [
    { note: 'B4', duration: 'dotted-quarter', lyric: 'Jam-' },
    { note: 'A4', duration: 'eighth', lyric: 'mo,' },
    { rest: true, duration: 'quarter' },
  ],
  [
    { note: 'B4', duration: 'dotted-quarter', lyric: 'jam-' },
    { note: 'A4', duration: 'eighth', lyric: 'mo,' },
    { rest: true, duration: 'quarter' },
  ],
  [
    { note: 'C5', duration: 'quarter', lyric: "'ncop-" },
    { note: 'B4', duration: 'eighth', lyric: 'pa,' },
    { note: 'A4', duration: 'quarter', lyric: 'jam-' },
    { note: 'C5', duration: 'eighth', lyric: 'mo' },
  ],
  [{ note: 'B4', duration: 'dotted-half', lyric: 'jà!' }],
  [
    { note: 'B4', duration: 'dotted-quarter', lyric: 'Jam-' },
    { note: 'A4', duration: 'eighth', lyric: 'mo,' },
    { rest: true, duration: 'quarter' },
  ],
  [
    { note: 'B4', duration: 'dotted-quarter', lyric: 'jam-' },
    { note: 'A4', duration: 'eighth', lyric: 'mo,' },
    { rest: true, duration: 'quarter' },
  ],
  [
    { note: 'C5', duration: 'quarter', lyric: "'ncop-" },
    { note: 'B4', duration: 'eighth', lyric: 'pa,' },
    { note: 'A4', duration: 'quarter', lyric: 'jam-' },
    { note: 'C5', duration: 'eighth', lyric: 'mo' },
  ],
  // "Funiculì, funiculà, funiculì, funiculà!"
  [
    { note: 'G4', duration: 'quarter', lyric: 'jà!' },
    { note: 'E4', duration: 'eighth', lyric: 'Fu-' },
    { note: 'E4', duration: 'quarter', lyric: 'ni-' },
    { note: 'E4', duration: 'eighth', lyric: 'cu-' },
  ],
  [
    { note: 'E4', duration: 'quarter', lyric: 'lì,' },
    { note: 'E4', duration: 'eighth', lyric: 'fu-' },
    { note: 'E4', duration: 'quarter', lyric: 'ni-' },
    { note: 'E4', duration: 'eighth', lyric: 'cu-' },
  ],
  [
    { note: 'E4', duration: 'quarter', lyric: 'là,' },
    { note: 'E4', duration: 'eighth', lyric: 'fu-' },
    { note: 'E4', duration: 'quarter', lyric: 'ni-' },
    { note: 'E4', duration: 'eighth', lyric: 'cu-' },
  ],
  [
    { note: 'E4', duration: 'quarter', lyric: 'lì,' },
    { note: 'E4', duration: 'eighth', lyric: 'fu-' },
    { note: 'E4', duration: 'quarter', lyric: 'ni-' },
    { note: 'E4', duration: 'eighth', lyric: 'cu-' },
  ],
  [{ note: 'C5', duration: 'dotted-half', lyric: 'là!' }],
  // "'Ncoppa, jammo jà, funiculì, funiculà!"
  [
    { note: 'D5', duration: 'quarter', lyric: "'Ncop-" },
    { note: 'C5', duration: 'eighth', lyric: 'pa,' },
    { note: 'A4', duration: 'quarter', lyric: 'jam-' },
    { note: 'C5', duration: 'eighth', lyric: 'mo' },
  ],
  [
    { note: 'G4', duration: 'quarter', lyric: 'jà,' },
    { note: 'E4', duration: 'eighth', lyric: 'fu-' },
    { note: 'E4', duration: 'quarter', lyric: 'ni-' },
    { note: 'F4', duration: 'eighth', lyric: 'cu-' },
  ],
  [
    { note: 'G4', duration: 'quarter', lyric: 'lì,' },
    { note: 'F4', duration: 'eighth', lyric: 'fu-' },
    { note: 'E4', duration: 'quarter', lyric: 'ni-' },
    { note: 'D4', duration: 'eighth', lyric: 'cu-' },
  ],
  [{ note: 'C4', duration: 'dotted-half', lyric: 'là!' }],
];

export const song: Song = {
  id: 'funiculi-funicula',
  title: 'Funiculì, Funiculà',
  subtitle: 'Neapolitan 6/8 Classic · C Major (L. Denza, 1880)',
  composer: 'Luigi Denza / Peppino Turco',
  difficulty: 'Beginner',
  keySignature: 'C Major',
  timeSignature: { beatsPerMeasure: 6, beatUnit: 8 },
  defaultBpm: 168,
  totalMeasures: FUNICULI_MEASURES.length,
  measuresPerSystem: 4,
  category: 'folk',
  region: 'Italian',
  popularityRank: 76,
  accentColor: '#059669',
  practiceTip:
    'Feel the bouncy 6/8 gallop (quarter–eighth, quarter–eighth) in C Major open position (C4–D5). Start around 132 BPM before bringing the chorus up to speed!',
  events: buildEvents(FUNICULI_MEASURES),
};

export default song;
