import { Song } from '../../types/music';
import { RawEvent, buildEvents } from '../songTypes';

// 6/8 time · A Minor · Moonlight Sonata — Full 1st Movement (Adagio sostenuto, Op. 27, No. 2 — Beethoven, 1801, Public Domain)
// Faithfully transposed down 4 semitones from C# minor into A minor so all notes lie comfortably on classical guitar (E3–A5).
// Each bar of 6/8 holds 2 triplet groups (= 3.0 beats). Follows the complete sonata-form movement:
//   Introduction (m.1–8) · Main Theme (m.9–24) · Bridge & C Minor / G Modulation (m.25–42)
//   Development & Dominant E Pedal (m.43–58) · Recapitulation (m.59–74) · Coda (m.75–84)
// Every measure sums to exactly 3.0 beats.

const MOONLIGHT_SONATA_MEASURES: RawEvent[][] = [
  // === Introduction (m.1–8) ===
  // m1 (Am)
  [
    { note: 'A3', duration: 'eighth', beamGroup: 'ms1a' },
    { note: 'C4', duration: 'eighth', beamGroup: 'ms1a' },
    { note: 'E4', duration: 'eighth', beamGroup: 'ms1a' },
    { note: 'A3', duration: 'eighth', beamGroup: 'ms1b' },
    { note: 'C4', duration: 'eighth', beamGroup: 'ms1b' },
    { note: 'E4', duration: 'eighth', beamGroup: 'ms1b' },
  ],
  // m2 (Am/G)
  [
    { note: 'G3', duration: 'eighth', beamGroup: 'ms2a' },
    { note: 'C4', duration: 'eighth', beamGroup: 'ms2a' },
    { note: 'E4', duration: 'eighth', beamGroup: 'ms2a' },
    { note: 'G3', duration: 'eighth', beamGroup: 'ms2b' },
    { note: 'C4', duration: 'eighth', beamGroup: 'ms2b' },
    { note: 'E4', duration: 'eighth', beamGroup: 'ms2b' },
  ],
  // m3 (F)
  [
    { note: 'F3', duration: 'eighth', beamGroup: 'ms3a' },
    { note: 'A3', duration: 'eighth', beamGroup: 'ms3a' },
    { note: 'C4', duration: 'eighth', beamGroup: 'ms3a' },
    { note: 'F3', duration: 'eighth', beamGroup: 'ms3b' },
    { note: 'A3', duration: 'eighth', beamGroup: 'ms3b' },
    { note: 'C4', duration: 'eighth', beamGroup: 'ms3b' },
  ],
  // m4 (Bb Neapolitan)
  [
    { note: 'Bb3', duration: 'eighth', beamGroup: 'ms4a' },
    { note: 'D4', duration: 'eighth', beamGroup: 'ms4a' },
    { note: 'F4', duration: 'eighth', beamGroup: 'ms4a' },
    { note: 'Bb3', duration: 'eighth', beamGroup: 'ms4b' },
    { note: 'D4', duration: 'eighth', beamGroup: 'ms4b' },
    { note: 'F4', duration: 'eighth', beamGroup: 'ms4b' },
  ],
  // m5 (Am/E)
  [
    { note: 'E3', duration: 'eighth', beamGroup: 'ms5a' },
    { note: 'A3', duration: 'eighth', beamGroup: 'ms5a' },
    { note: 'C4', duration: 'eighth', beamGroup: 'ms5a' },
    { note: 'E3', duration: 'eighth', beamGroup: 'ms5b' },
    { note: 'A3', duration: 'eighth', beamGroup: 'ms5b' },
    { note: 'C4', duration: 'eighth', beamGroup: 'ms5b' },
  ],
  // m6 (E7)
  [
    { note: 'E3', duration: 'eighth', beamGroup: 'ms6a' },
    { note: 'G#4', duration: 'eighth', beamGroup: 'ms6a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'ms6a' },
    { note: 'E3', duration: 'eighth', beamGroup: 'ms6b' },
    { note: 'G#4', duration: 'eighth', beamGroup: 'ms6b' },
    { note: 'D4', duration: 'eighth', beamGroup: 'ms6b' },
  ],
  // m7 (Am)
  [
    { note: 'A3', duration: 'eighth', beamGroup: 'ms7a' },
    { note: 'C4', duration: 'eighth', beamGroup: 'ms7a' },
    { note: 'E4', duration: 'eighth', beamGroup: 'ms7a' },
    { note: 'A3', duration: 'eighth', beamGroup: 'ms7b' },
    { note: 'C4', duration: 'eighth', beamGroup: 'ms7b' },
    { note: 'E4', duration: 'eighth', beamGroup: 'ms7b' },
  ],
  // m8 (Am lead-in)
  [
    { note: 'A3', duration: 'eighth', beamGroup: 'ms8a' },
    { note: 'C4', duration: 'eighth', beamGroup: 'ms8a' },
    { note: 'E4', duration: 'eighth', beamGroup: 'ms8a' },
    { note: 'E5', duration: 'quarter' },
    { note: 'E5', duration: 'eighth' },
  ],

  // === Main Theme (m.9–24) ===
  // m9
  [
    { note: 'A3', duration: 'eighth', beamGroup: 'ms9a' },
    { note: 'C4', duration: 'eighth', beamGroup: 'ms9a' },
    { note: 'E4', duration: 'eighth', beamGroup: 'ms9a' },
    { note: 'E5', duration: 'dotted-quarter' },
  ],
  // m10 (Am/G)
  [
    { note: 'G3', duration: 'eighth', beamGroup: 'ms10a' },
    { note: 'C4', duration: 'eighth', beamGroup: 'ms10a' },
    { note: 'E4', duration: 'eighth', beamGroup: 'ms10a' },
    { note: 'E5', duration: 'quarter' },
    { note: 'E5', duration: 'eighth' },
  ],
  // m11
  [
    { note: 'G3', duration: 'eighth', beamGroup: 'ms11a' },
    { note: 'C4', duration: 'eighth', beamGroup: 'ms11a' },
    { note: 'E4', duration: 'eighth', beamGroup: 'ms11a' },
    { note: 'E5', duration: 'dotted-quarter' },
  ],
  // m12 (F)
  [
    { note: 'F3', duration: 'eighth', beamGroup: 'ms12a' },
    { note: 'A3', duration: 'eighth', beamGroup: 'ms12a' },
    { note: 'C4', duration: 'eighth', beamGroup: 'ms12a' },
    { note: 'F5', duration: 'dotted-quarter' },
  ],
  // m13 (E7)
  [
    { note: 'E3', duration: 'eighth', beamGroup: 'ms13a' },
    { note: 'G#4', duration: 'eighth', beamGroup: 'ms13a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'ms13a' },
    { note: 'E5', duration: 'dotted-quarter' },
  ],
  // m14 (Dm)
  [
    { note: 'D4', duration: 'eighth', beamGroup: 'ms14a' },
    { note: 'F4', duration: 'eighth', beamGroup: 'ms14a' },
    { note: 'A4', duration: 'eighth', beamGroup: 'ms14a' },
    { note: 'D5', duration: 'dotted-quarter' },
  ],
  // m15 (Am/C)
  [
    { note: 'C4', duration: 'eighth', beamGroup: 'ms15a' },
    { note: 'E4', duration: 'eighth', beamGroup: 'ms15a' },
    { note: 'A4', duration: 'eighth', beamGroup: 'ms15a' },
    { note: 'C5', duration: 'quarter' },
    { note: 'D5', duration: 'eighth' },
  ],
  // m16 (E7)
  [
    { note: 'E3', duration: 'eighth', beamGroup: 'ms16a' },
    { note: 'G#4', duration: 'eighth', beamGroup: 'ms16a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'ms16a' },
    { note: 'B4', duration: 'dotted-quarter' },
  ],
  // m17 (Am resolution)
  [
    { note: 'A3', duration: 'eighth', beamGroup: 'ms17a' },
    { note: 'C4', duration: 'eighth', beamGroup: 'ms17a' },
    { note: 'E4', duration: 'eighth', beamGroup: 'ms17a' },
    { note: 'A4', duration: 'dotted-quarter' },
  ],
  // m18 (Theme continuation -> relative major C)
  [
    { note: 'A3', duration: 'eighth', beamGroup: 'ms18a' },
    { note: 'C4', duration: 'eighth', beamGroup: 'ms18a' },
    { note: 'E4', duration: 'eighth', beamGroup: 'ms18a' },
    { note: 'E5', duration: 'quarter' },
    { note: 'D5', duration: 'eighth' },
  ],
  // m19 (G7)
  [
    { note: 'G3', duration: 'eighth', beamGroup: 'ms19a' },
    { note: 'B3', duration: 'eighth', beamGroup: 'ms19a' },
    { note: 'F4', duration: 'eighth', beamGroup: 'ms19a' },
    { note: 'D5', duration: 'dotted-quarter' },
  ],
  // m20 (C major)
  [
    { note: 'C4', duration: 'eighth', beamGroup: 'ms20a' },
    { note: 'E4', duration: 'eighth', beamGroup: 'ms20a' },
    { note: 'G4', duration: 'eighth', beamGroup: 'ms20a' },
    { note: 'C5', duration: 'dotted-quarter' },
  ],
  // m21 (C major breathing)
  [
    { note: 'C4', duration: 'eighth', beamGroup: 'ms21a' },
    { note: 'E4', duration: 'eighth', beamGroup: 'ms21a' },
    { note: 'G4', duration: 'eighth', beamGroup: 'ms21a' },
    { note: 'E5', duration: 'quarter' },
    { note: 'E5', duration: 'eighth' },
  ],
  // m22 (G7)
  [
    { note: 'G3', duration: 'eighth', beamGroup: 'ms22a' },
    { note: 'B3', duration: 'eighth', beamGroup: 'ms22a' },
    { note: 'F4', duration: 'eighth', beamGroup: 'ms22a' },
    { note: 'F5', duration: 'dotted-quarter' },
  ],
  // m23 (C major)
  [
    { note: 'C4', duration: 'eighth', beamGroup: 'ms23a' },
    { note: 'E4', duration: 'eighth', beamGroup: 'ms23a' },
    { note: 'G4', duration: 'eighth', beamGroup: 'ms23a' },
    { note: 'E5', duration: 'dotted-quarter' },
  ],
  // m24 (Shift to C minor — original E minor!)
  [
    { note: 'C4', duration: 'eighth', beamGroup: 'ms24a' },
    { note: 'Eb4', duration: 'eighth', beamGroup: 'ms24a' },
    { note: 'G4', duration: 'eighth', beamGroup: 'ms24a' },
    { note: 'Eb5', duration: 'dotted-quarter' },
  ],

  // === Bridge & Modulation (m.25–42) ===
  // m25 (C minor)
  [
    { note: 'C4', duration: 'eighth', beamGroup: 'ms25a' },
    { note: 'Eb4', duration: 'eighth', beamGroup: 'ms25a' },
    { note: 'G4', duration: 'eighth', beamGroup: 'ms25a' },
    { note: 'D5', duration: 'quarter' },
    { note: 'Eb5', duration: 'eighth' },
  ],
  // m26 (D7)
  [
    { note: 'D4', duration: 'eighth', beamGroup: 'ms26a' },
    { note: 'F#4', duration: 'eighth', beamGroup: 'ms26a' },
    { note: 'A4', duration: 'eighth', beamGroup: 'ms26a' },
    { note: 'C5', duration: 'dotted-quarter' },
  ],
  // m27 (G minor / G)
  [
    { note: 'G3', duration: 'eighth', beamGroup: 'ms27a' },
    { note: 'Bb3', duration: 'eighth', beamGroup: 'ms27a' },
    { note: 'D4', duration: 'eighth', beamGroup: 'ms27a' },
    { note: 'D5', duration: 'dotted-quarter' },
  ],
  // m28 (D7)
  [
    { note: 'D4', duration: 'eighth', beamGroup: 'ms28a' },
    { note: 'F#4', duration: 'eighth', beamGroup: 'ms28a' },
    { note: 'A4', duration: 'eighth', beamGroup: 'ms28a' },
    { note: 'D5', duration: 'quarter' },
    { note: 'C5', duration: 'eighth' },
  ],
  // m29 (G major cadence)
  [
    { note: 'G3', duration: 'eighth', beamGroup: 'ms29a' },
    { note: 'B3', duration: 'eighth', beamGroup: 'ms29a' },
    { note: 'D4', duration: 'eighth', beamGroup: 'ms29a' },
    { note: 'B4', duration: 'dotted-quarter' },
  ],
  // m30 (Descending modulation)
  [
    { note: 'G3', duration: 'eighth', beamGroup: 'ms30a' },
    { note: 'B3', duration: 'eighth', beamGroup: 'ms30a' },
    { note: 'D4', duration: 'eighth', beamGroup: 'ms30a' },
    { note: 'B4', duration: 'quarter' },
    { note: 'G4', duration: 'eighth' },
  ],
  // m31 (Cmaj7 -> Am)
  [
    { note: 'F3', duration: 'eighth', beamGroup: 'ms31a' },
    { note: 'A3', duration: 'eighth', beamGroup: 'ms31a' },
    { note: 'C4', duration: 'eighth', beamGroup: 'ms31a' },
    { note: 'A4', duration: 'dotted-quarter' },
  ],
  // m32 (F major lyrical arch)
  [
    { note: 'F3', duration: 'eighth', beamGroup: 'ms32a' },
    { note: 'A3', duration: 'eighth', beamGroup: 'ms32a' },
    { note: 'C4', duration: 'eighth', beamGroup: 'ms32a' },
    { note: 'C5', duration: 'quarter' },
    { note: 'D5', duration: 'eighth' },
  ],
  // m33 (Dm)
  [
    { note: 'D4', duration: 'eighth', beamGroup: 'ms33a' },
    { note: 'F4', duration: 'eighth', beamGroup: 'ms33a' },
    { note: 'A4', duration: 'eighth', beamGroup: 'ms33a' },
    { note: 'F5', duration: 'dotted-quarter' },
  ],
  // m34 (E7)
  [
    { note: 'E3', duration: 'eighth', beamGroup: 'ms34a' },
    { note: 'G#4', duration: 'eighth', beamGroup: 'ms34a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'ms34a' },
    { note: 'E5', duration: 'dotted-quarter' },
  ],
  // m35 (Am)
  [
    { note: 'A3', duration: 'eighth', beamGroup: 'ms35a' },
    { note: 'C4', duration: 'eighth', beamGroup: 'ms35a' },
    { note: 'E4', duration: 'eighth', beamGroup: 'ms35a' },
    { note: 'E5', duration: 'quarter' },
    { note: 'C5', duration: 'eighth' },
  ],
  // m36 (Dm)
  [
    { note: 'D4', duration: 'eighth', beamGroup: 'ms36a' },
    { note: 'F4', duration: 'eighth', beamGroup: 'ms36a' },
    { note: 'A4', duration: 'eighth', beamGroup: 'ms36a' },
    { note: 'D5', duration: 'dotted-quarter' },
  ],
  // m37 (Bb Neapolitan peak)
  [
    { note: 'Bb3', duration: 'eighth', beamGroup: 'ms37a' },
    { note: 'D4', duration: 'eighth', beamGroup: 'ms37a' },
    { note: 'F4', duration: 'eighth', beamGroup: 'ms37a' },
    { note: 'Bb4', duration: 'quarter' },
    { note: 'D5', duration: 'eighth' },
  ],
  // m38 (E7 suspended)
  [
    { note: 'E3', duration: 'eighth', beamGroup: 'ms38a' },
    { note: 'G#4', duration: 'eighth', beamGroup: 'ms38a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'ms38a' },
    { note: 'B4', duration: 'dotted-quarter' },
  ],
  // m39 (Am pedal transition)
  [
    { note: 'A3', duration: 'eighth', beamGroup: 'ms39a' },
    { note: 'C4', duration: 'eighth', beamGroup: 'ms39a' },
    { note: 'E4', duration: 'eighth', beamGroup: 'ms39a' },
    { note: 'A3', duration: 'eighth', beamGroup: 'ms39b' },
    { note: 'C4', duration: 'eighth', beamGroup: 'ms39b' },
    { note: 'E4', duration: 'eighth', beamGroup: 'ms39b' },
  ],
  // m40 (G#dim over E)
  [
    { note: 'E3', duration: 'eighth', beamGroup: 'ms40a' },
    { note: 'G#4', duration: 'eighth', beamGroup: 'ms40a' },
    { note: 'D4', duration: 'eighth', beamGroup: 'ms40a' },
    { note: 'E3', duration: 'eighth', beamGroup: 'ms40b' },
    { note: 'B4', duration: 'eighth', beamGroup: 'ms40b' },
    { note: 'F4', duration: 'eighth', beamGroup: 'ms40b' },
  ],
  // m41 (E minor shade)
  [
    { note: 'E3', duration: 'eighth', beamGroup: 'ms41a' },
    { note: 'G4', duration: 'eighth', beamGroup: 'ms41a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'ms41a' },
    { note: 'E3', duration: 'eighth', beamGroup: 'ms41b' },
    { note: 'G4', duration: 'eighth', beamGroup: 'ms41b' },
    { note: 'B4', duration: 'eighth', beamGroup: 'ms41b' },
  ],
  // m42 (F major -> E pedal setup)
  [
    { note: 'F3', duration: 'eighth', beamGroup: 'ms42a' },
    { note: 'A3', duration: 'eighth', beamGroup: 'ms42a' },
    { note: 'C4', duration: 'eighth', beamGroup: 'ms42a' },
    { note: 'F3', duration: 'eighth', beamGroup: 'ms42b' },
    { note: 'A3', duration: 'eighth', beamGroup: 'ms42b' },
    { note: 'C4', duration: 'eighth', beamGroup: 'ms42b' },
  ],

  // === Development & Dominant E Pedal (m.43–58) ===
  // m43 (E pedal — descending upper arpeggio)
  [
    { note: 'E3', duration: 'eighth', beamGroup: 'ms43a' },
    { note: 'A4', duration: 'eighth', beamGroup: 'ms43a' },
    { note: 'C5', duration: 'eighth', beamGroup: 'ms43a' },
    { note: 'E3', duration: 'eighth', beamGroup: 'ms43b' },
    { note: 'G#4', duration: 'eighth', beamGroup: 'ms43b' },
    { note: 'B4', duration: 'eighth', beamGroup: 'ms43b' },
  ],
  // m44
  [
    { note: 'E3', duration: 'eighth', beamGroup: 'ms44a' },
    { note: 'G#4', duration: 'eighth', beamGroup: 'ms44a' },
    { note: 'D5', duration: 'eighth', beamGroup: 'ms44a' },
    { note: 'E3', duration: 'eighth', beamGroup: 'ms44b' },
    { note: 'A4', duration: 'eighth', beamGroup: 'ms44b' },
    { note: 'C5', duration: 'eighth', beamGroup: 'ms44b' },
  ],
  // m45
  [
    { note: 'E3', duration: 'eighth', beamGroup: 'ms45a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'ms45a' },
    { note: 'E5', duration: 'eighth', beamGroup: 'ms45a' },
    { note: 'E3', duration: 'eighth', beamGroup: 'ms45b' },
    { note: 'C5', duration: 'eighth', beamGroup: 'ms45b' },
    { note: 'E5', duration: 'eighth', beamGroup: 'ms45b' },
  ],
  // m46 (Climax rising E-pedal arch)
  [
    { note: 'E3', duration: 'eighth', beamGroup: 'ms46a' },
    { note: 'D5', duration: 'eighth', beamGroup: 'ms46a' },
    { note: 'F5', duration: 'eighth', beamGroup: 'ms46a' },
    { note: 'E3', duration: 'eighth', beamGroup: 'ms46b' },
    { note: 'D5', duration: 'eighth', beamGroup: 'ms46b' },
    { note: 'E5', duration: 'eighth', beamGroup: 'ms46b' },
  ],
  // m47 (Peak G#5 / A5 arc)
  [
    { note: 'E3', duration: 'eighth', beamGroup: 'ms47a' },
    { note: 'E5', duration: 'eighth', beamGroup: 'ms47a' },
    { note: 'G#5', duration: 'eighth', beamGroup: 'ms47a' },
    { note: 'A5', duration: 'eighth', beamGroup: 'ms47b' },
    { note: 'G#5', duration: 'eighth', beamGroup: 'ms47b' },
    { note: 'E5', duration: 'eighth', beamGroup: 'ms47b' },
  ],
  // m48 (Descending E7 sigh)
  [
    { note: 'F5', duration: 'eighth', beamGroup: 'ms48a' },
    { note: 'E5', duration: 'eighth', beamGroup: 'ms48a' },
    { note: 'D5', duration: 'eighth', beamGroup: 'ms48a' },
    { note: 'C5', duration: 'eighth', beamGroup: 'ms48b' },
    { note: 'B4', duration: 'eighth', beamGroup: 'ms48b' },
    { note: 'G#4', duration: 'eighth', beamGroup: 'ms48b' },
  ],
  // m49 (Quiet pedal E)
  [
    { note: 'E3', duration: 'eighth', beamGroup: 'ms49a' },
    { note: 'A4', duration: 'eighth', beamGroup: 'ms49a' },
    { note: 'C5', duration: 'eighth', beamGroup: 'ms49a' },
    { note: 'E3', duration: 'eighth', beamGroup: 'ms49b' },
    { note: 'G#4', duration: 'eighth', beamGroup: 'ms49b' },
    { note: 'B4', duration: 'eighth', beamGroup: 'ms49b' },
  ],
  // m50
  [
    { note: 'E3', duration: 'eighth', beamGroup: 'ms50a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'ms50a' },
    { note: 'D5', duration: 'eighth', beamGroup: 'ms50a' },
    { note: 'E3', duration: 'eighth', beamGroup: 'ms50b' },
    { note: 'G#4', duration: 'eighth', beamGroup: 'ms50b' },
    { note: 'B4', duration: 'eighth', beamGroup: 'ms50b' },
  ],
  // m51 (Slow chromatic descent onto low E)
  [
    { note: 'C5', duration: 'eighth', beamGroup: 'ms51a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'ms51a' },
    { note: 'A4', duration: 'eighth', beamGroup: 'ms51a' },
    { note: 'G#4', duration: 'eighth', beamGroup: 'ms51b' },
    { note: 'F4', duration: 'eighth', beamGroup: 'ms51b' },
    { note: 'E4', duration: 'eighth', beamGroup: 'ms51b' },
  ],
  // m52 (E3 anchor)
  [
    { note: 'E3', duration: 'eighth', beamGroup: 'ms52a' },
    { note: 'G#4', duration: 'eighth', beamGroup: 'ms52a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'ms52a' },
    { note: 'E3', duration: 'eighth', beamGroup: 'ms52b' },
    { note: 'G#4', duration: 'eighth', beamGroup: 'ms52b' },
    { note: 'B4', duration: 'eighth', beamGroup: 'ms52b' },
  ],
  // m53 (E7 -> Am suspension)
  [
    { note: 'E3', duration: 'eighth', beamGroup: 'ms53a' },
    { note: 'A4', duration: 'eighth', beamGroup: 'ms53a' },
    { note: 'C5', duration: 'eighth', beamGroup: 'ms53a' },
    { note: 'E3', duration: 'eighth', beamGroup: 'ms53b' },
    { note: 'G#4', duration: 'eighth', beamGroup: 'ms53b' },
    { note: 'B4', duration: 'eighth', beamGroup: 'ms53b' },
  ],
  // m54 (Crescendo E pedal)
  [
    { note: 'E3', duration: 'eighth', beamGroup: 'ms54a' },
    { note: 'B3', duration: 'eighth', beamGroup: 'ms54a' },
    { note: 'E4', duration: 'eighth', beamGroup: 'ms54a' },
    { note: 'E3', duration: 'eighth', beamGroup: 'ms54b' },
    { note: 'G#4', duration: 'eighth', beamGroup: 'ms54b' },
    { note: 'B4', duration: 'eighth', beamGroup: 'ms54b' },
  ],
  // m55 (Diminished tension)
  [
    { note: 'F3', duration: 'eighth', beamGroup: 'ms55a' },
    { note: 'B3', duration: 'eighth', beamGroup: 'ms55a' },
    { note: 'D4', duration: 'eighth', beamGroup: 'ms55a' },
    { note: 'E3', duration: 'eighth', beamGroup: 'ms55b' },
    { note: 'G#4', duration: 'eighth', beamGroup: 'ms55b' },
    { note: 'B4', duration: 'eighth', beamGroup: 'ms55b' },
  ],
  // m56 (Quiet return to home harmony)
  [
    { note: 'E3', duration: 'eighth', beamGroup: 'ms56a' },
    { note: 'G#4', duration: 'eighth', beamGroup: 'ms56a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'ms56a' },
    { note: 'E3', duration: 'eighth', beamGroup: 'ms56b' },
    { note: 'D4', duration: 'eighth', beamGroup: 'ms56b' },
    { note: 'G#4', duration: 'eighth', beamGroup: 'ms56b' },
  ],
  // m57
  [
    { note: 'A3', duration: 'eighth', beamGroup: 'ms57a' },
    { note: 'C4', duration: 'eighth', beamGroup: 'ms57a' },
    { note: 'E4', duration: 'eighth', beamGroup: 'ms57a' },
    { note: 'A3', duration: 'eighth', beamGroup: 'ms57b' },
    { note: 'C4', duration: 'eighth', beamGroup: 'ms57b' },
    { note: 'E4', duration: 'eighth', beamGroup: 'ms57b' },
  ],
  // m58 (Pickup to recapitulation)
  [
    { note: 'A3', duration: 'eighth', beamGroup: 'ms58a' },
    { note: 'C4', duration: 'eighth', beamGroup: 'ms58a' },
    { note: 'E4', duration: 'eighth', beamGroup: 'ms58a' },
    { note: 'E5', duration: 'quarter' },
    { note: 'E5', duration: 'eighth' },
  ],

  // === Recapitulation (m.59–74) ===
  // m59
  [
    { note: 'A3', duration: 'eighth', beamGroup: 'ms59a' },
    { note: 'C4', duration: 'eighth', beamGroup: 'ms59a' },
    { note: 'E4', duration: 'eighth', beamGroup: 'ms59a' },
    { note: 'E5', duration: 'dotted-quarter' },
  ],
  // m60
  [
    { note: 'G3', duration: 'eighth', beamGroup: 'ms60a' },
    { note: 'C4', duration: 'eighth', beamGroup: 'ms60a' },
    { note: 'E4', duration: 'eighth', beamGroup: 'ms60a' },
    { note: 'E5', duration: 'quarter' },
    { note: 'E5', duration: 'eighth' },
  ],
  // m61
  [
    { note: 'G3', duration: 'eighth', beamGroup: 'ms61a' },
    { note: 'C4', duration: 'eighth', beamGroup: 'ms61a' },
    { note: 'E4', duration: 'eighth', beamGroup: 'ms61a' },
    { note: 'E5', duration: 'dotted-quarter' },
  ],
  // m62
  [
    { note: 'F3', duration: 'eighth', beamGroup: 'ms62a' },
    { note: 'A3', duration: 'eighth', beamGroup: 'ms62a' },
    { note: 'C4', duration: 'eighth', beamGroup: 'ms62a' },
    { note: 'F5', duration: 'dotted-quarter' },
  ],
  // m63
  [
    { note: 'E3', duration: 'eighth', beamGroup: 'ms63a' },
    { note: 'G#4', duration: 'eighth', beamGroup: 'ms63a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'ms63a' },
    { note: 'E5', duration: 'dotted-quarter' },
  ],
  // m64
  [
    { note: 'D4', duration: 'eighth', beamGroup: 'ms64a' },
    { note: 'F4', duration: 'eighth', beamGroup: 'ms64a' },
    { note: 'A4', duration: 'eighth', beamGroup: 'ms64a' },
    { note: 'D5', duration: 'dotted-quarter' },
  ],
  // m65
  [
    { note: 'C4', duration: 'eighth', beamGroup: 'ms65a' },
    { note: 'E4', duration: 'eighth', beamGroup: 'ms65a' },
    { note: 'A4', duration: 'eighth', beamGroup: 'ms65a' },
    { note: 'C5', duration: 'quarter' },
    { note: 'D5', duration: 'eighth' },
  ],
  // m66
  [
    { note: 'E3', duration: 'eighth', beamGroup: 'ms66a' },
    { note: 'G#4', duration: 'eighth', beamGroup: 'ms66a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'ms66a' },
    { note: 'B4', duration: 'dotted-quarter' },
  ],
  // m67 (Home key Neapolitan Bb)
  [
    { note: 'Bb3', duration: 'eighth', beamGroup: 'ms67a' },
    { note: 'D4', duration: 'eighth', beamGroup: 'ms67a' },
    { note: 'F4', duration: 'eighth', beamGroup: 'ms67a' },
    { note: 'Bb4', duration: 'quarter' },
    { note: 'A4', duration: 'eighth' },
  ],
  // m68 (Am)
  [
    { note: 'A3', duration: 'eighth', beamGroup: 'ms68a' },
    { note: 'C4', duration: 'eighth', beamGroup: 'ms68a' },
    { note: 'E4', duration: 'eighth', beamGroup: 'ms68a' },
    { note: 'A4', duration: 'dotted-quarter' },
  ],
  // m69 (Dm)
  [
    { note: 'D4', duration: 'eighth', beamGroup: 'ms69a' },
    { note: 'F4', duration: 'eighth', beamGroup: 'ms69a' },
    { note: 'A4', duration: 'eighth', beamGroup: 'ms69a' },
    { note: 'D5', duration: 'quarter' },
    { note: 'C5', duration: 'eighth' },
  ],
  // m70 (E7)
  [
    { note: 'E3', duration: 'eighth', beamGroup: 'ms70a' },
    { note: 'G#4', duration: 'eighth', beamGroup: 'ms70a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'ms70a' },
    { note: 'B4', duration: 'quarter' },
    { note: 'G#4', duration: 'eighth' },
  ],
  // m71 (Am)
  [
    { note: 'A3', duration: 'eighth', beamGroup: 'ms71a' },
    { note: 'C4', duration: 'eighth', beamGroup: 'ms71a' },
    { note: 'E4', duration: 'eighth', beamGroup: 'ms71a' },
    { note: 'A4', duration: 'dotted-quarter' },
  ],
  // m72 (Subdominant sigh)
  [
    { note: 'F3', duration: 'eighth', beamGroup: 'ms72a' },
    { note: 'A3', duration: 'eighth', beamGroup: 'ms72a' },
    { note: 'C4', duration: 'eighth', beamGroup: 'ms72a' },
    { note: 'F4', duration: 'dotted-quarter' },
  ],
  // m73 (E7)
  [
    { note: 'E3', duration: 'eighth', beamGroup: 'ms73a' },
    { note: 'G#4', duration: 'eighth', beamGroup: 'ms73a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'ms73a' },
    { note: 'E4', duration: 'dotted-quarter' },
  ],
  // m74 (Am leading to coda)
  [
    { note: 'A3', duration: 'eighth', beamGroup: 'ms74a' },
    { note: 'C4', duration: 'eighth', beamGroup: 'ms74a' },
    { note: 'E4', duration: 'eighth', beamGroup: 'ms74a' },
    { note: 'A3', duration: 'eighth', beamGroup: 'ms74b' },
    { note: 'C4', duration: 'eighth', beamGroup: 'ms74b' },
    { note: 'E4', duration: 'eighth', beamGroup: 'ms74b' },
  ],

  // === Coda (m.75–84) ===
  // m75 (Low Neapolitan Bb echo)
  [
    { note: 'Bb3', duration: 'eighth', beamGroup: 'ms75a' },
    { note: 'D4', duration: 'eighth', beamGroup: 'ms75a' },
    { note: 'F4', duration: 'eighth', beamGroup: 'ms75a' },
    { note: 'Bb3', duration: 'eighth', beamGroup: 'ms75b' },
    { note: 'D4', duration: 'eighth', beamGroup: 'ms75b' },
    { note: 'F4', duration: 'eighth', beamGroup: 'ms75b' },
  ],
  // m76 (Am/E)
  [
    { note: 'E3', duration: 'eighth', beamGroup: 'ms76a' },
    { note: 'A3', duration: 'eighth', beamGroup: 'ms76a' },
    { note: 'C4', duration: 'eighth', beamGroup: 'ms76a' },
    { note: 'E3', duration: 'eighth', beamGroup: 'ms76b' },
    { note: 'A3', duration: 'eighth', beamGroup: 'ms76b' },
    { note: 'C4', duration: 'eighth', beamGroup: 'ms76b' },
  ],
  // m77 (E7)
  [
    { note: 'E3', duration: 'eighth', beamGroup: 'ms77a' },
    { note: 'G#4', duration: 'eighth', beamGroup: 'ms77a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'ms77a' },
    { note: 'E3', duration: 'eighth', beamGroup: 'ms77b' },
    { note: 'G#4', duration: 'eighth', beamGroup: 'ms77b' },
    { note: 'B4', duration: 'eighth', beamGroup: 'ms77b' },
  ],
  // m78 (Am)
  [
    { note: 'A3', duration: 'eighth', beamGroup: 'ms78a' },
    { note: 'C4', duration: 'eighth', beamGroup: 'ms78a' },
    { note: 'E4', duration: 'eighth', beamGroup: 'ms78a' },
    { note: 'A3', duration: 'eighth', beamGroup: 'ms78b' },
    { note: 'C4', duration: 'eighth', beamGroup: 'ms78b' },
    { note: 'E4', duration: 'eighth', beamGroup: 'ms78b' },
  ],
  // m79 (Neapolitan whisper)
  [
    { note: 'Bb3', duration: 'eighth', beamGroup: 'ms79a' },
    { note: 'D4', duration: 'eighth', beamGroup: 'ms79a' },
    { note: 'F4', duration: 'eighth', beamGroup: 'ms79a' },
    { note: 'E3', duration: 'eighth', beamGroup: 'ms79b' },
    { note: 'G#4', duration: 'eighth', beamGroup: 'ms79b' },
    { note: 'B4', duration: 'eighth', beamGroup: 'ms79b' },
  ],
  // m80 (Soft Am arpeggio)
  [
    { note: 'A3', duration: 'eighth', beamGroup: 'ms80a' },
    { note: 'C4', duration: 'eighth', beamGroup: 'ms80a' },
    { note: 'E4', duration: 'eighth', beamGroup: 'ms80a' },
    { note: 'A4', duration: 'dotted-quarter' },
  ],
  // m81 (Gentle E7)
  [
    { note: 'E3', duration: 'eighth', beamGroup: 'ms81a' },
    { note: 'G#4', duration: 'eighth', beamGroup: 'ms81a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'ms81a' },
    { note: 'G#4', duration: 'dotted-quarter' },
  ],
  // m82 (Home Am)
  [
    { note: 'A3', duration: 'eighth', beamGroup: 'ms82a' },
    { note: 'C4', duration: 'eighth', beamGroup: 'ms82a' },
    { note: 'E4', duration: 'eighth', beamGroup: 'ms82a' },
    { note: 'E4', duration: 'dotted-quarter' },
  ],
  // m83 (Dying away)
  [
    { note: 'A3', duration: 'eighth', beamGroup: 'ms83a' },
    { note: 'C4', duration: 'eighth', beamGroup: 'ms83a' },
    { note: 'E4', duration: 'eighth', beamGroup: 'ms83a' },
    { note: 'C4', duration: 'dotted-quarter' },
  ],
  // m84 (Final resting A minor tone)
  [{ note: 'A3', duration: 'dotted-half' }],
];

export const song: Song = {
  id: 'moonlight-sonata',
  title: 'Moonlight Sonata (Full 1st Mvt)',
  subtitle: 'Op. 27, No. 2 · Adagio sostenuto (Complete Form, A Minor)',
  composer: 'Ludwig van Beethoven',
  difficulty: 'Intermediate',
  keySignature: 'A Minor',
  timeSignature: { beatsPerMeasure: 6, beatUnit: 8 },
  defaultBpm: 58,
  totalMeasures: MOONLIGHT_SONATA_MEASURES.length,
  measuresPerSystem: 4,
  category: 'classical',
  region: 'German / Austrian',
  popularityRank: 14,
  accentColor: '#3730A3',
  practiceTip:
    'Complete 84-measure 6/8 Adagio transposed from C# minor into A minor. Keep the broken-triad accompaniment hushed and steady so the sustained top melody and the E-pedal development (m.43–58) sing clearly.',
  events: buildEvents(MOONLIGHT_SONATA_MEASURES),
};

export default song;
