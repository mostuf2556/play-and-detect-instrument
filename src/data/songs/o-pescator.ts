import { Song } from '../../types/music';
import { RawEvent, buildEvents } from '../songTypes';

// 4/4 time (doubled values for easy reading; original 2/4 at 66 BPM) · D Major ·
// O pescator dell'onda (Traditional Venetian Folk Song — Public Domain)
// Transcribed from the verified public-domain score MIDI on flutetunes.com (id=4517, Track 1 melody down 1 oct to A3–B4).
// Rapid ornamental turns are smoothed to clean readable eighth/quarter notes.
const O_PESCATOR_MEASURES: RawEvent[][] = [
  // m1 pickup: "O"
  [
    { rest: true, duration: 'dotted-half' },
    { note: 'A3', duration: 'quarter', lyric: 'O' },
  ],
  // "pe-sca-tor del-l'on-da,"
  [
    { note: 'D4', duration: 'quarter', lyric: 'pe-' },
    { note: 'D4', duration: 'quarter', lyric: 'sca-' },
    { note: 'E4', duration: 'quarter', lyric: 'tor' },
    { note: 'E4', duration: 'quarter', lyric: "del-" },
  ],
  [
    { note: 'F#4', duration: 'quarter', lyric: "l'on-", beamGroup: 'op3a' },
    { note: 'G4', duration: 'eighth', beamGroup: 'op3a' },
    { note: 'F#4', duration: 'eighth', beamGroup: 'op3a' },
    { note: 'E4', duration: 'quarter', lyric: 'da,' },
    { note: 'E4', duration: 'eighth', lyric: 'fi-' },
    { note: 'F#4', duration: 'eighth', lyric: 'de-' },
  ],
  [
    { note: 'D4', duration: 'half', lyric: 'lin!' },
    { rest: true, duration: 'quarter' },
    { note: 'A3', duration: 'quarter', lyric: 'Vie-' },
  ],
  // "vie-ni a pe-scar in qua,"
  [
    { note: 'D4', duration: 'quarter', lyric: 'ni a' },
    { note: 'D4', duration: 'quarter', lyric: 'pe-' },
    { note: 'E4', duration: 'quarter', lyric: 'scar' },
    { note: 'E4', duration: 'quarter', lyric: 'in' },
  ],
  [
    { note: 'F#4', duration: 'quarter', lyric: 'qua,' },
    { note: 'G4', duration: 'eighth' },
    { note: 'F#4', duration: 'eighth' },
    { note: 'E4', duration: 'quarter', lyric: 'fi-' },
    { note: 'E4', duration: 'eighth', lyric: 'de-' },
    { note: 'F#4', duration: 'eighth', lyric: 'lin!' },
  ],
  [
    { note: 'D4', duration: 'half' },
    { rest: true, duration: 'quarter' },
    { note: 'A3', duration: 'quarter', lyric: 'Col-' },
  ],
  // "Col-la bel-la sua bar-ca,"
  [
    { note: 'G4', duration: 'quarter', lyric: 'la' },
    { note: 'G4', duration: 'quarter', lyric: 'bel-' },
    { note: 'G4', duration: 'quarter', lyric: 'la' },
    { note: 'B4', duration: 'eighth', lyric: 'sua' },
    { note: 'A4', duration: 'eighth', lyric: 'bar-' },
  ],
  [
    { note: 'A4', duration: 'quarter', lyric: 'ca,' },
    { note: 'F#4', duration: 'quarter', lyric: 'col-' },
    { note: 'G4', duration: 'eighth', lyric: 'la', beamGroup: 'op9a' },
    { note: 'F#4', duration: 'eighth', lyric: 'bel-', beamGroup: 'op9a' },
    { note: 'E4', duration: 'eighth', lyric: 'la', beamGroup: 'op9b' },
    { note: 'D4', duration: 'eighth', lyric: 'se', beamGroup: 'op9b' },
  ],
  // "ne va, fi-de-lin, lin, là!"
  [
    { note: 'E4', duration: 'quarter', lyric: 'ne' },
    { note: 'E4', duration: 'quarter', lyric: 'va,' },
    { note: 'F#4', duration: 'eighth', lyric: 'fi-', beamGroup: 'op10a' },
    { note: 'E4', duration: 'eighth', lyric: 'de-', beamGroup: 'op10a' },
    { note: 'D4', duration: 'eighth', lyric: 'lin,', beamGroup: 'op10b' },
    { note: 'C#4', duration: 'eighth', lyric: 'lin,', beamGroup: 'op10b' },
  ],
  [
    { note: 'D4', duration: 'quarter', lyric: 'là!' },
    { note: 'D4', duration: 'eighth', lyric: 'Fi-' },
    { note: 'E4', duration: 'eighth', lyric: 'de-' },
    { note: 'F#4', duration: 'eighth', lyric: 'lin,', beamGroup: 'op11a' },
    { note: 'A4', duration: 'eighth', lyric: 'lin,', beamGroup: 'op11a' },
    { note: 'G4', duration: 'eighth', lyric: 'lin,', beamGroup: 'op11b' },
    { note: 'E4', duration: 'eighth', lyric: 'lin,', beamGroup: 'op11b' },
  ],
  [{ note: 'D4', duration: 'whole', lyric: 'là!' }],
];

export const song: Song = {
  id: 'o-pescator',
  title: "O pescator dell'onda",
  subtitle: 'Traditional Venetian Folk Song · D Major',
  composer: 'Traditional Venetian',
  difficulty: 'Beginner',
  keySignature: 'D Major',
  timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
  defaultBpm: 120,
  totalMeasures: O_PESCATOR_MEASURES.length,
  measuresPerSystem: 4,
  category: 'folk',
  region: 'Italian',
  popularityRank: 79,
  accentColor: '#0D9488',
  practiceTip:
    'Charming Venetian folk melody in D Major open position (A3–B4). Written in doubled 4/4 values—keep the eighth-note "fidelin, lin, là" runs light and even.',
  events: buildEvents(O_PESCATOR_MEASURES),
};

export default song;
