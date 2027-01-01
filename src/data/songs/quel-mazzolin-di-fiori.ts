import { Song } from '../../types/music';
import { RawEvent, buildEvents } from '../songTypes';

// 4/4 time (doubled values for easy reading; original 2/4 at 120 BPM) · C Major ·
// Quel mazzolin di fiori (Traditional Northern Italian Folk Song — Public Domain)
// Transcribed from the verified public-domain score MIDI on flutetunes.com (id=853, Track 1 melody down 1 oct to G3–C5).
const QUEL_MAZZOLIN_MEASURES: RawEvent[][] = [
  // m1 pickup: "Quel"
  [
    { rest: true, duration: 'dotted-half' },
    { note: 'G4', duration: 'quarter', lyric: 'Quel' },
  ],
  // "maz-zo-lin di fio-ri"
  [
    { note: 'G4', duration: 'dotted-half', lyric: 'maz-' },
    { note: 'G4', duration: 'quarter', lyric: 'zo-' },
  ],
  [
    { note: 'A4', duration: 'dotted-quarter', lyric: 'lin' },
    { note: 'G4', duration: 'eighth' },
    { note: 'F#4', duration: 'quarter', lyric: 'di' },
    { note: 'G4', duration: 'quarter', lyric: 'fio-' },
  ],
  [
    { note: 'A4', duration: 'quarter', lyric: 'ri,' },
    { note: 'G4', duration: 'dotted-half' },
  ],
  // "che vien dal-la mon-ta-gna"
  [
    { rest: true, duration: 'half' },
    { note: 'E4', duration: 'half', lyric: 'che' },
  ],
  [
    { note: 'D4', duration: 'half', lyric: 'vien' },
    { note: 'C4', duration: 'half', lyric: 'dal-' },
  ],
  [
    { note: 'B3', duration: 'half', lyric: 'la' },
    { note: 'C4', duration: 'half', lyric: 'mon-' },
  ],
  [
    { note: 'D4', duration: 'dotted-quarter', lyric: 'ta-' },
    { note: 'C4', duration: 'eighth' },
    { note: 'B3', duration: 'quarter' },
    { note: 'A3', duration: 'quarter' },
  ],
  [
    { note: 'G3', duration: 'half', lyric: 'gna,' },
    { rest: true, duration: 'quarter' },
    { note: 'G4', duration: 'quarter', lyric: 'quel' },
  ],
  // Repeat: "quel mazzolin di fiori che vien dalla montagna"
  [
    { note: 'G4', duration: 'dotted-half', lyric: 'maz-' },
    { note: 'G4', duration: 'quarter', lyric: 'zo-' },
  ],
  [
    { note: 'A4', duration: 'dotted-quarter', lyric: 'lin' },
    { note: 'G4', duration: 'eighth' },
    { note: 'F#4', duration: 'quarter', lyric: 'di' },
    { note: 'G4', duration: 'quarter', lyric: 'fio-' },
  ],
  [
    { note: 'A4', duration: 'quarter', lyric: 'ri,' },
    { note: 'G4', duration: 'dotted-half' },
  ],
  [
    { rest: true, duration: 'half' },
    { note: 'E4', duration: 'half', lyric: 'che' },
  ],
  [
    { note: 'D4', duration: 'half', lyric: 'vien' },
    { note: 'C4', duration: 'half', lyric: 'dal-' },
  ],
  [
    { note: 'B3', duration: 'half', lyric: 'la' },
    { note: 'C4', duration: 'half', lyric: 'mon-' },
  ],
  [
    { note: 'D4', duration: 'dotted-quarter', lyric: 'ta-' },
    { note: 'C4', duration: 'eighth' },
    { note: 'B3', duration: 'quarter' },
    { note: 'A3', duration: 'quarter' },
  ],
  // "e ba-da ben che non si ba-gna"
  [
    { note: 'G3', duration: 'quarter', lyric: 'gna,' },
    { note: 'G4', duration: 'quarter', lyric: 'e' },
    { note: 'A4', duration: 'quarter', lyric: 'ba-' },
    { note: 'G4', duration: 'quarter', lyric: 'da' },
  ],
  [
    { note: 'E4', duration: 'half', lyric: 'ben' },
    { note: 'E4', duration: 'half', lyric: 'che' },
  ],
  [
    { note: 'F4', duration: 'half', lyric: 'non' },
    { note: 'G4', duration: 'half', lyric: 'si' },
  ],
  [{ note: 'A4', duration: 'whole', lyric: 'ba-' }],
  [
    { note: 'A4', duration: 'half', lyric: 'gna,' },
    { note: 'G4', duration: 'quarter', lyric: 'che' },
    { note: 'A4', duration: 'quarter', lyric: 'lo' },
  ],
  [
    { note: 'B4', duration: 'dotted-half', lyric: 'vo-' },
    { note: 'C5', duration: 'quarter', lyric: 'glio' },
  ],
  [
    { note: 'B4', duration: 'dotted-quarter', lyric: 're-' },
    { note: 'A4', duration: 'eighth' },
    { note: 'G4', duration: 'quarter', lyric: 'ga-' },
    { note: 'F4', duration: 'quarter', lyric: 'lar,' },
  ],
  // Repeat phrase: "e bada ben che non si bagna che lo voglio regalar!"
  [
    { note: 'E4', duration: 'quarter' },
    { note: 'G4', duration: 'quarter', lyric: 'e' },
    { note: 'A4', duration: 'quarter', lyric: 'ba-' },
    { note: 'G4', duration: 'quarter', lyric: 'da' },
  ],
  [
    { note: 'E4', duration: 'half', lyric: 'ben' },
    { note: 'E4', duration: 'half', lyric: 'che' },
  ],
  [
    { note: 'F4', duration: 'half', lyric: 'non' },
    { note: 'G4', duration: 'half', lyric: 'si' },
  ],
  [{ note: 'A4', duration: 'whole', lyric: 'ba-' }],
  [
    { note: 'A4', duration: 'half', lyric: 'gna,' },
    { note: 'G4', duration: 'quarter', lyric: 'che' },
    { note: 'A4', duration: 'quarter', lyric: 'lo' },
  ],
  [
    { note: 'B4', duration: 'dotted-half', lyric: 'vo-' },
    { note: 'C5', duration: 'quarter', lyric: 'glio' },
  ],
  [
    { note: 'B4', duration: 'dotted-quarter', lyric: 're-' },
    { note: 'A4', duration: 'eighth' },
    { note: 'G4', duration: 'quarter', lyric: 'ga-' },
    { note: 'F4', duration: 'quarter' },
  ],
  [{ note: 'E4', duration: 'whole', lyric: 'lar!' }],
];

export const song: Song = {
  id: 'quel-mazzolin-di-fiori',
  title: 'Quel mazzolin di fiori',
  subtitle: 'Traditional Northern Italian Folk Song · C Major',
  composer: 'Traditional Italian',
  difficulty: 'Beginner',
  keySignature: 'C Major',
  timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
  defaultBpm: 120,
  totalMeasures: QUEL_MAZZOLIN_MEASURES.length,
  measuresPerSystem: 4,
  category: 'folk',
  region: 'Italian',
  popularityRank: 77,
  accentColor: '#DB2777',
  practiceTip:
    'A warm, singing Alpine folk song in C Major open position (G3–C5), written in doubled 4/4 values. Notice the sweet F♯4 passing tone in bars 3 and 11!',
  events: buildEvents(QUEL_MAZZOLIN_MEASURES),
};

export default song;
