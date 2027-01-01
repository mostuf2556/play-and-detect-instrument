import { Song } from '../../types/music';
import { RawEvent, buildEvents } from '../songTypes';

// 3/4 time (doubled values for easy reading; original 3/8) · G Major (transposed from B major to D4–E5) ·
// La donna è mobile (Giuseppe Verdi, Rigoletto, 1851 — Public Domain)
// Transcribed from the verified public-domain score MIDI on flutetunes.com (id=542, Track 1 melody).
const LA_DONNA_MEASURES: RawEvent[][] = [
  // "La donna è mobile, qual piuma al vento,"
  [
    { note: 'B4', duration: 'quarter', lyric: 'La' },
    { note: 'B4', duration: 'quarter', lyric: 'don-' },
    { note: 'B4', duration: 'quarter', lyric: 'na è' },
  ],
  [
    { note: 'D5', duration: 'eighth', lyric: 'mo-', beamGroup: 'ld2a' },
    { note: 'C5', duration: 'eighth', lyric: 'bi-', beamGroup: 'ld2a' },
    { note: 'A4', duration: 'half', lyric: 'le,' },
  ],
  [
    { note: 'A4', duration: 'quarter', lyric: 'qual' },
    { note: 'A4', duration: 'quarter', lyric: 'piu-' },
    { note: 'A4', duration: 'quarter', lyric: 'ma al' },
  ],
  [
    { note: 'C5', duration: 'eighth', lyric: 'ven-', beamGroup: 'ld4a' },
    { note: 'B4', duration: 'eighth', lyric: 'to,', beamGroup: 'ld4a' },
    { note: 'G4', duration: 'half' },
  ],
  // "muta d'accento e di pensiero."
  [
    { note: 'B4', duration: 'quarter', lyric: 'mu-' },
    { note: 'A4', duration: 'quarter', lyric: 'ta' },
    { note: 'G4', duration: 'quarter', lyric: "d'ac-" },
  ],
  [
    { note: 'G4', duration: 'eighth', lyric: 'cen-', beamGroup: 'ld6a' },
    { note: 'F#4', duration: 'eighth', lyric: 'to', beamGroup: 'ld6a' },
    { note: 'F#4', duration: 'half' },
  ],
  [
    { note: 'A4', duration: 'quarter', lyric: 'e' },
    { note: 'G4', duration: 'quarter', lyric: 'di' },
    { note: 'E4', duration: 'quarter', lyric: 'pen-' },
  ],
  [
    { note: 'E4', duration: 'eighth', lyric: 'sie-', beamGroup: 'ld8a' },
    { note: 'D4', duration: 'eighth', lyric: 'ro.', beamGroup: 'ld8a' },
    { note: 'D4', duration: 'half' },
  ],
  // "Sempre un amabile, leggiadro viso,"
  [
    { note: 'B4', duration: 'quarter', lyric: 'Sem-' },
    { note: 'B4', duration: 'quarter', lyric: 'pre un' },
    { note: 'B4', duration: 'quarter', lyric: 'a-' },
  ],
  [
    { note: 'D5', duration: 'eighth', lyric: 'ma-', beamGroup: 'ld10a' },
    { note: 'C5', duration: 'eighth', lyric: 'bi-', beamGroup: 'ld10a' },
    { note: 'A4', duration: 'half', lyric: 'le,' },
  ],
  [
    { note: 'A4', duration: 'quarter', lyric: 'leg-' },
    { note: 'A4', duration: 'quarter', lyric: 'gia-' },
    { note: 'A4', duration: 'quarter', lyric: 'dro' },
  ],
  [
    { note: 'C5', duration: 'eighth', lyric: 'vi-', beamGroup: 'ld12a' },
    { note: 'B4', duration: 'eighth', lyric: 'so,', beamGroup: 'ld12a' },
    { note: 'G4', duration: 'half' },
  ],
  // "in pianto o in riso, è menzognero."
  [
    { note: 'B4', duration: 'quarter', lyric: 'in' },
    { note: 'A4', duration: 'quarter', lyric: 'pian-' },
    { note: 'G4', duration: 'quarter', lyric: 'to o in' },
  ],
  [
    { note: 'G4', duration: 'eighth', lyric: 'ri-', beamGroup: 'ld14a' },
    { note: 'F#4', duration: 'eighth', lyric: 'so,', beamGroup: 'ld14a' },
    { note: 'F#4', duration: 'half' },
  ],
  [
    { note: 'A4', duration: 'quarter', lyric: 'è' },
    { note: 'G4', duration: 'quarter', lyric: 'men-' },
    { note: 'E4', duration: 'quarter', lyric: 'zo-' },
  ],
  [
    { note: 'E4', duration: 'eighth', lyric: 'gne-', beamGroup: 'ld16a' },
    { note: 'D4', duration: 'eighth', lyric: 'ro.', beamGroup: 'ld16a' },
    { note: 'D4', duration: 'half' },
  ],
  // Closing refrain: "La donna è mobile qual piuma al vento, muta d'accento..."
  [
    { note: 'A4', duration: 'eighth', lyric: 'La', beamGroup: 'ld17a' },
    { note: 'B4', duration: 'eighth', lyric: 'don-', beamGroup: 'ld17a' },
    { note: 'A4', duration: 'quarter', lyric: 'na è' },
    { note: 'A4', duration: 'quarter', lyric: 'mo-' },
  ],
  [
    { note: 'D5', duration: 'quarter', lyric: 'bi-' },
    { note: 'A4', duration: 'half', lyric: 'le' },
  ],
  [
    { note: 'B4', duration: 'eighth', lyric: 'qual', beamGroup: 'ld19a' },
    { note: 'C5', duration: 'eighth', lyric: 'piu-', beamGroup: 'ld19a' },
    { note: 'B4', duration: 'quarter', lyric: 'ma al' },
    { note: 'B4', duration: 'quarter', lyric: 'ven-' },
  ],
  [
    { note: 'E5', duration: 'quarter', lyric: 'to,' },
    { note: 'B4', duration: 'half' },
  ],
  [
    { note: 'D5', duration: 'eighth', lyric: 'mu-', beamGroup: 'ld21a' },
    { note: 'E5', duration: 'eighth', lyric: 'ta', beamGroup: 'ld21a' },
    { note: 'D5', duration: 'quarter', lyric: "d'ac-" },
    { note: 'D5', duration: 'quarter', lyric: 'cen-' },
  ],
  [
    { note: 'E5', duration: 'half', lyric: 'to' },
    { note: 'D5', duration: 'quarter', lyric: 'e' },
  ],
  [
    { note: 'C5', duration: 'quarter', lyric: 'di' },
    { note: 'B4', duration: 'quarter', lyric: 'pen-' },
    { note: 'A4', duration: 'quarter', lyric: 'sie-' },
  ],
  [{ note: 'G4', duration: 'dotted-half', lyric: 'ro!' }],
];

export const song: Song = {
  id: 'la-donna-e-mobile',
  title: 'La donna è mobile',
  subtitle: 'Verdi · Rigoletto Act III · G Major (3/4)',
  composer: 'Giuseppe Verdi / Francesco Maria Piave',
  difficulty: 'Beginner',
  keySignature: 'G Major',
  timeSignature: { beatsPerMeasure: 3, beatUnit: 4 },
  defaultBpm: 138,
  totalMeasures: LA_DONNA_MEASURES.length,
  measuresPerSystem: 4,
  category: 'classical',
  region: 'Italian',
  popularityRank: 74,
  accentColor: '#7C3AED',
  practiceTip:
    'Written in doubled 3/4 values (original 3/8) in open-position G Major (D4–E5). Keep the three-beat waltz bounce crisp and lighthearted, accenting beat 1 gently.',
  events: buildEvents(LA_DONNA_MEASURES),
};

export default song;
