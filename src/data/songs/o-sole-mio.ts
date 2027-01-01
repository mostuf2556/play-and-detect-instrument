import { Song } from '../../types/music';
import { RawEvent, buildEvents } from '../songTypes';

// 4/4 time (doubled values for easy reading; original 2/4 at 72 BPM) · G Major ·
// 'O sole mio (Eduardo Di Capua / Giovanni Capurro, 1898 — Public Domain)
// Transcribed from the verified public-domain score MIDI on flutetunes.com (id=2180, Track 1 melody).
const O_SOLE_MIO_MEASURES: RawEvent[][] = [
  // Verse 1: "Che bella cosa 'na jurnata 'e sole"
  [
    { rest: true, duration: 'quarter' },
    { note: 'D5', duration: 'quarter', lyric: 'Che' },
    { note: 'C5', duration: 'quarter', lyric: 'bel-' },
    { note: 'B4', duration: 'quarter', lyric: 'la' },
  ],
  [
    { note: 'A4', duration: 'half', lyric: 'co-' },
    { note: 'G4', duration: 'half', lyric: 'sa' },
  ],
  [
    { note: 'G4', duration: 'quarter', lyric: "'na" },
    { note: 'A4', duration: 'quarter', lyric: 'jur-' },
    { note: 'B4', duration: 'quarter', lyric: 'na-' },
    { note: 'G4', duration: 'quarter', lyric: "ta 'e" },
  ],
  [
    { note: 'F#4', duration: 'half', lyric: 'so-' },
    { note: 'E4', duration: 'half', lyric: 'le,' },
  ],
  // "n'aria serena doppo na tempesta!"
  [
    { rest: true, duration: 'quarter' },
    { note: 'F#4', duration: 'quarter', lyric: "n'a-" },
    { note: 'G4', duration: 'quarter', lyric: 'ria' },
    { note: 'A4', duration: 'quarter', lyric: 'se-' },
  ],
  [
    { note: 'F#4', duration: 'quarter', lyric: 're-' },
    { note: 'E4', duration: 'quarter', lyric: 'na' },
    { note: 'E4', duration: 'half', lyric: 'dop-' },
  ],
  [
    { rest: true, duration: 'quarter' },
    { note: 'F#4', duration: 'quarter', lyric: 'po' },
    { note: 'G4', duration: 'quarter', lyric: 'na' },
    { note: 'A4', duration: 'quarter', lyric: 'tem-' },
  ],
  [
    { note: 'E4', duration: 'quarter', lyric: 'pe-' },
    { note: 'D4', duration: 'quarter', lyric: 'sta!' },
    { note: 'D4', duration: 'half' },
  ],
  // "Pe' ll'aria fresca pare già na festa..."
  [
    { rest: true, duration: 'quarter' },
    { note: 'D5', duration: 'quarter', lyric: "Pe'" },
    { note: 'C5', duration: 'quarter', lyric: "ll'a-" },
    { note: 'B4', duration: 'quarter', lyric: 'ria' },
  ],
  [
    { note: 'A4', duration: 'half', lyric: 'fre-' },
    { note: 'G4', duration: 'half', lyric: 'sca' },
  ],
  [
    { note: 'G4', duration: 'quarter', lyric: 'pa-' },
    { note: 'A4', duration: 'quarter', lyric: 're' },
    { note: 'B4', duration: 'quarter', lyric: 'già' },
    { note: 'G4', duration: 'quarter', lyric: 'na' },
  ],
  [
    { note: 'F#4', duration: 'half', lyric: 'fe-' },
    { note: 'E4', duration: 'half', lyric: 'sta.' },
  ],
  // "Che bella cosa 'na jurnata 'e sole."
  [
    { rest: true, duration: 'quarter' },
    { note: 'C5', duration: 'quarter', lyric: 'Che' },
    { note: 'B4', duration: 'quarter', lyric: 'bel-' },
    { note: 'A4', duration: 'quarter', lyric: 'la' },
  ],
  [
    { note: 'D5', duration: 'quarter', lyric: 'co-' },
    { note: 'B4', duration: 'quarter', lyric: 'sa' },
    { note: 'A4', duration: 'quarter', lyric: "'na jur-" },
    { note: 'G4', duration: 'quarter', lyric: "na-ta 'e" },
  ],
  [
    { note: 'A4', duration: 'dotted-half', lyric: 'so-' },
    { note: 'B4', duration: 'quarter' },
  ],
  [{ note: 'G4', duration: 'whole', lyric: 'le.' }],
  // Chorus: "Ma n'atu sole cchiù bello, oi ne'"
  [
    { rest: true, duration: 'quarter' },
    { note: 'G5', duration: 'quarter', lyric: 'Ma' },
    { note: 'G5', duration: 'quarter', lyric: "n'a-" },
    { note: 'F#5', duration: 'quarter', lyric: 'tu' },
  ],
  [
    { note: 'D5', duration: 'half', lyric: 'so-' },
    { note: 'D5', duration: 'half', lyric: 'le,' },
  ],
  [
    { rest: true, duration: 'quarter' },
    { note: 'F#5', duration: 'quarter', lyric: 'cchiù' },
    { note: 'F#5', duration: 'quarter', lyric: 'bel-' },
    { note: 'E5', duration: 'quarter', lyric: 'lo,' },
  ],
  [{ note: 'C5', duration: 'whole', lyric: "oi ne'," }],
  // "'O sole mio sta 'nfronte a te!"
  [
    { rest: true, duration: 'quarter' },
    { note: 'F#5', duration: 'quarter', lyric: "'O" },
    { note: 'F#5', duration: 'quarter', lyric: 'so-' },
    { note: 'E5', duration: 'quarter', lyric: 'le' },
  ],
  [
    { note: 'C5', duration: 'half', lyric: 'mi-' },
    { note: 'C5', duration: 'half', lyric: 'o' },
  ],
  [
    { rest: true, duration: 'quarter' },
    { note: 'A4', duration: 'quarter', lyric: 'sta' },
    { note: 'B4', duration: 'quarter', lyric: "'nfron-" },
    { note: 'C5', duration: 'quarter', lyric: 'te a' },
  ],
  [{ note: 'D5', duration: 'whole', lyric: 'te!' }],
  [
    { note: 'D5', duration: 'half' },
    { rest: true, duration: 'quarter' },
    { note: 'D5', duration: 'quarter', lyric: "'O" },
  ],
  // "'O sole, 'o sole mio sta 'nfronte a te, sta 'nfronte a te!"
  [{ note: 'D#5', duration: 'whole', lyric: 'so-' }],
  [
    { rest: true, duration: 'quarter' },
    { note: 'C5', duration: 'quarter', lyric: "le, 'o" },
    { note: 'G5', duration: 'quarter', lyric: 'so-' },
    { note: 'D#5', duration: 'quarter', lyric: 'le' },
  ],
  [
    { note: 'D5', duration: 'half', lyric: 'mi-' },
    { note: 'D5', duration: 'half', lyric: 'o' },
  ],
  [
    { rest: true, duration: 'quarter' },
    { note: 'B4', duration: 'quarter', lyric: 'sta' },
    { note: 'A4', duration: 'quarter', lyric: "'nfron-" },
    { note: 'G4', duration: 'quarter', lyric: 'te a' },
  ],
  [{ note: 'D5', duration: 'whole', lyric: 'te,' }],
  [
    { rest: true, duration: 'quarter' },
    { note: 'B4', duration: 'quarter', lyric: 'sta' },
    { note: 'A4', duration: 'dotted-quarter', lyric: "'nfron-" },
    { note: 'F#4', duration: 'eighth', lyric: 'te a' },
  ],
  [{ note: 'G4', duration: 'whole', lyric: 'te!' }],
];

export const song: Song = {
  id: 'o-sole-mio',
  title: "'O sole mio",
  subtitle: 'Classic Neapolitan Song · G Major (E. Di Capua, 1898)',
  composer: 'Eduardo Di Capua / Giovanni Capurro',
  difficulty: 'Intermediate',
  keySignature: 'G Major',
  timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
  defaultBpm: 140,
  totalMeasures: O_SOLE_MIO_MEASURES.length,
  measuresPerSystem: 4,
  category: 'folk',
  region: 'Italian',
  popularityRank: 75,
  accentColor: '#CA8A04',
  practiceTip:
    'Written in doubled 4/4 values (original 2/4 at 72 BPM) for smooth reading. Enjoy the expressive D♯5 dramatic peak in the chorus (bar 26, 2nd string fret 4 on guitar).',
  events: buildEvents(O_SOLE_MIO_MEASURES),
};

export default song;
