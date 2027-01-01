import { Song } from '../../types/music';
import { RawEvent, buildEvents } from '../songTypes';

// 6/8 time (3.0 quarter-note beats/bar) · D Major · Venetian Barcarolle
// La biondina in gondoleta (lyrics: Anton Maria Lamberti, 1786; melody: Traditional Italian / attr. Simon Mayr / Giovanni Battista Perucchini).
// Transcribed from the verified public-domain score MIDI on flutetunes.com (id=3623, transposed down 1 octave to A3–D5 for guitar open position).
// Ornaments/32nd-note turn in the B-section cadence are simplified to playable eighth notes; users can shift +1 oct for original flute register.
const LA_BIONDINA_MEASURES: RawEvent[][] = [
  // m1: Pickup — "La bion-"
  [
    { rest: true, duration: 'quarter' },
    { rest: true, duration: 'eighth' },
    { rest: true, duration: 'eighth' },
    { note: 'A4', duration: 'eighth', lyric: 'La', beamGroup: 'lb1a' },
    { note: 'G4', duration: 'eighth', lyric: 'bion-', beamGroup: 'lb1a' },
  ],
  // m2: "di-na in gon-do-"
  [
    { note: 'F#4', duration: 'quarter', lyric: 'di-' },
    { note: 'F#4', duration: 'eighth', lyric: 'na in' },
    { note: 'F#4', duration: 'quarter', lyric: 'gon-' },
    { note: 'G4', duration: 'eighth', lyric: 'do-' },
  ],
  // m3: "le-ta, l'al-tra"
  [
    { note: 'B4', duration: 'quarter', lyric: 'le-' },
    { note: 'A4', duration: 'eighth', lyric: 'ta,' },
    { rest: true, duration: 'eighth' },
    { note: 'A4', duration: 'eighth', lyric: "l'al-", beamGroup: 'lb3a' },
    { note: 'F#4', duration: 'eighth', lyric: 'tra', beamGroup: 'lb3a' },
  ],
  // m4: "se-ra gò me-"
  [
    { note: 'E4', duration: 'eighth', lyric: 'se-', beamGroup: 'lb4a' },
    { note: 'B4', duration: 'eighth', lyric: 'ra', beamGroup: 'lb4a' },
    { note: 'A4', duration: 'eighth', lyric: 'gò', beamGroup: 'lb4a' },
    { note: 'A4', duration: 'eighth', lyric: 'me-', beamGroup: 'lb4b' },
    { note: 'F#4', duration: 'eighth', beamGroup: 'lb4b' },
    { note: 'E4', duration: 'eighth', beamGroup: 'lb4b' },
  ],
  // m5: "nà, dal pia-" (F4->F#4 chromatic sighing appoggiatura from the score)
  [
    { note: 'F4', duration: 'quarter', lyric: 'nà,' },
    { note: 'F#4', duration: 'eighth' },
    { rest: true, duration: 'eighth' },
    { note: 'A4', duration: 'eighth', lyric: 'dal', beamGroup: 'lb5a' },
    { note: 'G4', duration: 'eighth', lyric: 'pia-', beamGroup: 'lb5a' },
  ],
  // m6: "cer la po-ve-"
  [
    { note: 'F#4', duration: 'quarter', lyric: 'cer' },
    { note: 'F#4', duration: 'eighth', lyric: 'la' },
    { note: 'F#4', duration: 'quarter', lyric: 'po-' },
    { note: 'G4', duration: 'eighth', lyric: 've-' },
  ],
  // m7: "re-ta, la s'à in"
  [
    { note: 'B4', duration: 'quarter', lyric: 're-' },
    { note: 'A4', duration: 'eighth', lyric: 'ta,' },
    { rest: true, duration: 'eighth' },
    { note: 'A4', duration: 'eighth', lyric: 'la', beamGroup: 'lb7a' },
    { note: 'F#4', duration: 'eighth', lyric: "s'à in", beamGroup: 'lb7a' },
  ],
  // m8: "bo-ta in-dor-men-"
  [
    { note: 'E4', duration: 'eighth', lyric: 'bo-', beamGroup: 'lb8a' },
    { note: 'B4', duration: 'eighth', lyric: 'ta in-', beamGroup: 'lb8a' },
    { note: 'A4', duration: 'eighth', lyric: 'dor-', beamGroup: 'lb8a' },
    { note: 'A4', duration: 'eighth', lyric: 'men-', beamGroup: 'lb8b' },
    { note: 'F#4', duration: 'eighth', beamGroup: 'lb8b' },
    { note: 'E4', duration: 'eighth', beamGroup: 'lb8b' },
  ],
  // m9: "zà! La dor-"
  [
    { note: 'D4', duration: 'dotted-quarter', lyric: 'zà!' },
    { rest: true, duration: 'eighth' },
    { note: 'A4', duration: 'eighth', lyric: 'La', beamGroup: 'lb9a' },
    { note: 'A4', duration: 'eighth', lyric: 'dor-', beamGroup: 'lb9a' },
  ],
  // m10 (B section): "mi-va su sto"
  [
    { note: 'A4', duration: 'quarter', lyric: 'mi-' },
    { note: 'A3', duration: 'eighth', lyric: 'va' },
    { note: 'A3', duration: 'quarter', lyric: 'su' },
    { note: 'A4', duration: 'eighth', lyric: 'sto' },
  ],
  // m11: "bra-zo, mi o-gni"
  [
    { note: 'A4', duration: 'quarter', lyric: 'bra-' },
    { note: 'G#4', duration: 'eighth', lyric: 'zo,' },
    { rest: true, duration: 'eighth' },
    { note: 'G4', duration: 'eighth', lyric: 'mi o-', beamGroup: 'lb11a' },
    { note: 'G4', duration: 'eighth', lyric: 'gni', beamGroup: 'lb11a' },
  ],
  // m12: "tan-to la sve-"
  [
    { note: 'G4', duration: 'quarter', lyric: 'tan-' },
    { note: 'A3', duration: 'eighth', lyric: 'to' },
    { note: 'A3', duration: 'quarter', lyric: 'la' },
    { note: 'G4', duration: 'eighth', lyric: 'sve-' },
  ],
  // m13: "gia-va, mi o-gni"
  [
    { note: 'G4', duration: 'quarter', lyric: 'gia-' },
    { note: 'F#4', duration: 'eighth', lyric: 'va,' },
    { rest: true, duration: 'eighth' },
    { note: 'F#4', duration: 'eighth', lyric: 'mi o-', beamGroup: 'lb13a' },
    { note: 'A4', duration: 'eighth', lyric: 'gni', beamGroup: 'lb13a' },
  ],
  // m14: "tan-to la sve-gia-"
  [
    { note: 'A4', duration: 'quarter', lyric: 'tan-' },
    { note: 'G#4', duration: 'eighth', lyric: 'to' },
    { note: 'D5', duration: 'quarter', lyric: 'la sve-' },
    { note: 'G#4', duration: 'eighth', lyric: 'gia-' },
  ],
  // m15: "va! Ma la"
  [
    { note: 'A4', duration: 'dotted-quarter', lyric: 'va!' },
    { rest: true, duration: 'eighth' },
    { note: 'A4', duration: 'eighth', lyric: 'Ma', beamGroup: 'lb15a' },
    { note: 'G4', duration: 'eighth', lyric: 'la', beamGroup: 'lb15a' },
  ],
  // m16 (A' reprise): "bar-ca che ni-"
  [
    { note: 'F#4', duration: 'quarter', lyric: 'bar-' },
    { note: 'F#4', duration: 'eighth', lyric: 'ca' },
    { note: 'F#4', duration: 'quarter', lyric: 'che' },
    { note: 'G4', duration: 'eighth', lyric: 'ni-' },
  ],
  // m17: "na-va, la tor-"
  [
    { note: 'B4', duration: 'quarter', lyric: 'na-' },
    { note: 'A4', duration: 'eighth', lyric: 'va,' },
    { rest: true, duration: 'eighth' },
    { note: 'A4', duration: 'eighth', lyric: 'la', beamGroup: 'lb17a' },
    { note: 'F#4', duration: 'eighth', lyric: 'tor-', beamGroup: 'lb17a' },
  ],
  // m18: "na-va a in-dor-men-"
  [
    { note: 'E4', duration: 'eighth', lyric: 'na-', beamGroup: 'lb18a' },
    { note: 'B4', duration: 'eighth', lyric: 'va a in-', beamGroup: 'lb18a' },
    { note: 'A4', duration: 'eighth', lyric: 'dor-', beamGroup: 'lb18a' },
    { note: 'A4', duration: 'eighth', lyric: 'men-', beamGroup: 'lb18b' },
    { note: 'F#4', duration: 'eighth', lyric: '', beamGroup: 'lb18b' },
    { note: 'E4', duration: 'eighth', lyric: '', beamGroup: 'lb18b' },
  ],
  // m19: "zar, ma la"
  [
    { note: 'F4', duration: 'quarter', lyric: 'zar,' },
    { note: 'F#4', duration: 'eighth' },
    { rest: true, duration: 'eighth' },
    { note: 'A4', duration: 'eighth', lyric: 'ma', beamGroup: 'lb19a' },
    { note: 'G4', duration: 'eighth', lyric: 'la', beamGroup: 'lb19a' },
  ],
  // m20: "bar-ca che ni-"
  [
    { note: 'F#4', duration: 'quarter', lyric: 'bar-' },
    { note: 'F#4', duration: 'eighth', lyric: 'ca' },
    { note: 'F#4', duration: 'quarter', lyric: 'che' },
    { note: 'G4', duration: 'eighth', lyric: 'ni-' },
  ],
  // m21: "na-va, la tor-"
  [
    { note: 'B4', duration: 'quarter', lyric: 'na-' },
    { note: 'A4', duration: 'eighth', lyric: 'va,' },
    { rest: true, duration: 'eighth' },
    { note: 'A4', duration: 'eighth', lyric: 'la', beamGroup: 'lb21a' },
    { note: 'F#4', duration: 'eighth', lyric: 'tor-', beamGroup: 'lb21a' },
  ],
  // m22: "na-va a in-dor-men-"
  [
    { note: 'E4', duration: 'eighth', lyric: 'na-', beamGroup: 'lb22a' },
    { note: 'B4', duration: 'eighth', lyric: 'va a in-', beamGroup: 'lb22a' },
    { note: 'A4', duration: 'eighth', lyric: 'dor-', beamGroup: 'lb22a' },
    { note: 'A4', duration: 'eighth', lyric: 'men-', beamGroup: 'lb22b' },
    { note: 'F#4', duration: 'eighth', lyric: '', beamGroup: 'lb22b' },
    { note: 'E4', duration: 'eighth', lyric: '', beamGroup: 'lb22b' },
  ],
  // m23: final tonic resolution — "zar!"
  [{ note: 'D4', duration: 'dotted-half', lyric: 'zar!' }],
];

export const song: Song = {
  id: 'la-biondina-in-gondoleta',
  title: 'La biondina in gondoleta',
  subtitle: 'Traditional Venetian Barcarolle · 6/8 (D Major)',
  composer: 'Anton Maria Lamberti / Traditional Italian (attr. S. Mayr)',
  difficulty: 'Intermediate',
  keySignature: 'D Major',
  timeSignature: { beatsPerMeasure: 6, beatUnit: 8 },
  defaultBpm: 99,
  totalMeasures: LA_BIONDINA_MEASURES.length,
  measuresPerSystem: 4,
  category: 'folk',
  region: 'Italian',
  popularityRank: 81,
  accentColor: '#0284C7',
  practiceTip:
    'Feel the gentle swaying 6/8 barcarolle pulse (2 beats per measure). Watch the F♮4→F♯4 sighing appoggiatura in bars 5 and 19, and the G♯4 accidental in bars 11 and 14. Use Oct +1 for the original flute register.',
  events: buildEvents(LA_BIONDINA_MEASURES),
};

export default song;
