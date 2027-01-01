import { Song } from '../../types/music';
import { RawEvent, buildEvents } from '../songTypes';

// 3/4 time · A Minor · Für Elise — Full Rondo Arrangement (WoO 59, Beethoven, 1810 — Public Domain)
// Written at doubled note values (original 3/8 -> 3/4 so 16th notes appear as eighth notes).
// Structure: A1 (repeated w/ 1st & 2nd endings) · B (C/G descending sequence) · A2 · B2 · A3 · C (Pedal-A storm & arpeggio climb) · Final A4 & Coda
// Every measure sums to exactly 3.0 beats.

const FUR_ELISE_MEASURES: RawEvent[][] = [
  // === Section A1 (Pickup + Main Theme, 1st pass) ===
  // m1 (pickup)
  [
    { rest: true, duration: 'half' },
    { note: 'E5', duration: 'eighth', beamGroup: 'fe1a' },
    { note: 'D#5', duration: 'eighth', beamGroup: 'fe1a' },
  ],
  // m2
  [
    { note: 'E5', duration: 'eighth', beamGroup: 'fe2a' },
    { note: 'D#5', duration: 'eighth', beamGroup: 'fe2a' },
    { note: 'E5', duration: 'eighth', beamGroup: 'fe2b' },
    { note: 'B4', duration: 'eighth', beamGroup: 'fe2b' },
    { note: 'D5', duration: 'eighth', beamGroup: 'fe2c' },
    { note: 'C5', duration: 'eighth', beamGroup: 'fe2c' },
  ],
  // m3
  [
    { note: 'A4', duration: 'quarter' },
    { rest: true, duration: 'eighth' },
    { note: 'C4', duration: 'eighth', beamGroup: 'fe3a' },
    { note: 'E4', duration: 'eighth', beamGroup: 'fe3a' },
    { note: 'A4', duration: 'eighth', beamGroup: 'fe3a' },
  ],
  // m4
  [
    { note: 'B4', duration: 'quarter' },
    { rest: true, duration: 'eighth' },
    { note: 'E4', duration: 'eighth', beamGroup: 'fe4a' },
    { note: 'G#4', duration: 'eighth', beamGroup: 'fe4a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'fe4a' },
  ],
  // m5
  [
    { note: 'C5', duration: 'quarter' },
    { rest: true, duration: 'eighth' },
    { note: 'E4', duration: 'eighth', beamGroup: 'fe5a' },
    { note: 'E5', duration: 'eighth', beamGroup: 'fe5a' },
    { note: 'D#5', duration: 'eighth', beamGroup: 'fe5a' },
  ],
  // m6
  [
    { note: 'E5', duration: 'eighth', beamGroup: 'fe6a' },
    { note: 'D#5', duration: 'eighth', beamGroup: 'fe6a' },
    { note: 'E5', duration: 'eighth', beamGroup: 'fe6b' },
    { note: 'B4', duration: 'eighth', beamGroup: 'fe6b' },
    { note: 'D5', duration: 'eighth', beamGroup: 'fe6c' },
    { note: 'C5', duration: 'eighth', beamGroup: 'fe6c' },
  ],
  // m7
  [
    { note: 'A4', duration: 'quarter' },
    { rest: true, duration: 'eighth' },
    { note: 'C4', duration: 'eighth', beamGroup: 'fe7a' },
    { note: 'E4', duration: 'eighth', beamGroup: 'fe7a' },
    { note: 'A4', duration: 'eighth', beamGroup: 'fe7a' },
  ],
  // m8
  [
    { note: 'B4', duration: 'quarter' },
    { rest: true, duration: 'eighth' },
    { note: 'E4', duration: 'eighth', beamGroup: 'fe8a' },
    { note: 'C5', duration: 'eighth', beamGroup: 'fe8a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'fe8a' },
  ],
  // m9 (1st ending -> repeat pickup)
  [
    { note: 'A4', duration: 'quarter' },
    { rest: true, duration: 'quarter' },
    { note: 'E5', duration: 'eighth', beamGroup: 'fe9a' },
    { note: 'D#5', duration: 'eighth', beamGroup: 'fe9a' },
  ],

  // === Section A1 (2nd pass, leading into B) ===
  // m10
  [
    { note: 'E5', duration: 'eighth', beamGroup: 'fe10a' },
    { note: 'D#5', duration: 'eighth', beamGroup: 'fe10a' },
    { note: 'E5', duration: 'eighth', beamGroup: 'fe10b' },
    { note: 'B4', duration: 'eighth', beamGroup: 'fe10b' },
    { note: 'D5', duration: 'eighth', beamGroup: 'fe10c' },
    { note: 'C5', duration: 'eighth', beamGroup: 'fe10c' },
  ],
  // m11
  [
    { note: 'A4', duration: 'quarter' },
    { rest: true, duration: 'eighth' },
    { note: 'C4', duration: 'eighth', beamGroup: 'fe11a' },
    { note: 'E4', duration: 'eighth', beamGroup: 'fe11a' },
    { note: 'A4', duration: 'eighth', beamGroup: 'fe11a' },
  ],
  // m12
  [
    { note: 'B4', duration: 'quarter' },
    { rest: true, duration: 'eighth' },
    { note: 'E4', duration: 'eighth', beamGroup: 'fe12a' },
    { note: 'G#4', duration: 'eighth', beamGroup: 'fe12a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'fe12a' },
  ],
  // m13
  [
    { note: 'C5', duration: 'quarter' },
    { rest: true, duration: 'eighth' },
    { note: 'E4', duration: 'eighth', beamGroup: 'fe13a' },
    { note: 'E5', duration: 'eighth', beamGroup: 'fe13a' },
    { note: 'D#5', duration: 'eighth', beamGroup: 'fe13a' },
  ],
  // m14
  [
    { note: 'E5', duration: 'eighth', beamGroup: 'fe14a' },
    { note: 'D#5', duration: 'eighth', beamGroup: 'fe14a' },
    { note: 'E5', duration: 'eighth', beamGroup: 'fe14b' },
    { note: 'B4', duration: 'eighth', beamGroup: 'fe14b' },
    { note: 'D5', duration: 'eighth', beamGroup: 'fe14c' },
    { note: 'C5', duration: 'eighth', beamGroup: 'fe14c' },
  ],
  // m15
  [
    { note: 'A4', duration: 'quarter' },
    { rest: true, duration: 'eighth' },
    { note: 'C4', duration: 'eighth', beamGroup: 'fe15a' },
    { note: 'E4', duration: 'eighth', beamGroup: 'fe15a' },
    { note: 'A4', duration: 'eighth', beamGroup: 'fe15a' },
  ],
  // m16
  [
    { note: 'B4', duration: 'quarter' },
    { rest: true, duration: 'eighth' },
    { note: 'E4', duration: 'eighth', beamGroup: 'fe16a' },
    { note: 'C5', duration: 'eighth', beamGroup: 'fe16a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'fe16a' },
  ],
  // m17 (2nd ending -> pickup to B)
  [
    { note: 'A4', duration: 'quarter' },
    { rest: true, duration: 'eighth' },
    { note: 'B4', duration: 'eighth', beamGroup: 'fe17a' },
    { note: 'C5', duration: 'eighth', beamGroup: 'fe17a' },
    { note: 'D5', duration: 'eighth', beamGroup: 'fe17a' },
  ],

  // === Section B1 (C Major / G Major descending sequence) ===
  // m18
  [
    { note: 'E5', duration: 'dotted-quarter' },
    { note: 'G4', duration: 'eighth', beamGroup: 'fe18a' },
    { note: 'F5', duration: 'eighth', beamGroup: 'fe18a' },
    { note: 'E5', duration: 'eighth', beamGroup: 'fe18a' },
  ],
  // m19
  [
    { note: 'D5', duration: 'dotted-quarter' },
    { note: 'F4', duration: 'eighth', beamGroup: 'fe19a' },
    { note: 'E5', duration: 'eighth', beamGroup: 'fe19a' },
    { note: 'D5', duration: 'eighth', beamGroup: 'fe19a' },
  ],
  // m20
  [
    { note: 'C5', duration: 'dotted-quarter' },
    { note: 'E4', duration: 'eighth', beamGroup: 'fe20a' },
    { note: 'D5', duration: 'eighth', beamGroup: 'fe20a' },
    { note: 'C5', duration: 'eighth', beamGroup: 'fe20a' },
  ],
  // m21 (dominant E octave echoes)
  [
    { note: 'B4', duration: 'quarter' },
    { rest: true, duration: 'eighth' },
    { note: 'E4', duration: 'eighth', beamGroup: 'fe21a' },
    { note: 'E5', duration: 'eighth', beamGroup: 'fe21a' },
    { rest: true, duration: 'eighth' },
  ],
  // m22
  [
    { rest: true, duration: 'eighth' },
    { note: 'E4', duration: 'eighth', beamGroup: 'fe22a' },
    { note: 'E5', duration: 'eighth', beamGroup: 'fe22a' },
    { rest: true, duration: 'eighth' },
    { note: 'E4', duration: 'eighth', beamGroup: 'fe22b' },
    { note: 'E5', duration: 'eighth', beamGroup: 'fe22b' },
  ],
  // m23 (hesitant D#5–E5 lead-in)
  [
    { note: 'D#5', duration: 'eighth', beamGroup: 'fe23a' },
    { note: 'E5', duration: 'eighth', beamGroup: 'fe23a' },
    { note: 'D#5', duration: 'eighth', beamGroup: 'fe23b' },
    { note: 'E5', duration: 'eighth', beamGroup: 'fe23b' },
    { note: 'D#5', duration: 'eighth', beamGroup: 'fe23c' },
    { note: 'E5', duration: 'eighth', beamGroup: 'fe23c' },
  ],
  // m24
  [
    { note: 'D#5', duration: 'eighth', beamGroup: 'fe24a' },
    { note: 'E5', duration: 'eighth', beamGroup: 'fe24a' },
    { note: 'D#5', duration: 'eighth', beamGroup: 'fe24b' },
    { note: 'E5', duration: 'eighth', beamGroup: 'fe24b' },
    { note: 'E5', duration: 'eighth', beamGroup: 'fe24c' },
    { note: 'D#5', duration: 'eighth', beamGroup: 'fe24c' },
  ],

  // === Section A2 (Reprise) ===
  // m25
  [
    { note: 'E5', duration: 'eighth', beamGroup: 'fe25a' },
    { note: 'D#5', duration: 'eighth', beamGroup: 'fe25a' },
    { note: 'E5', duration: 'eighth', beamGroup: 'fe25b' },
    { note: 'B4', duration: 'eighth', beamGroup: 'fe25b' },
    { note: 'D5', duration: 'eighth', beamGroup: 'fe25c' },
    { note: 'C5', duration: 'eighth', beamGroup: 'fe25c' },
  ],
  // m26
  [
    { note: 'A4', duration: 'quarter' },
    { rest: true, duration: 'eighth' },
    { note: 'C4', duration: 'eighth', beamGroup: 'fe26a' },
    { note: 'E4', duration: 'eighth', beamGroup: 'fe26a' },
    { note: 'A4', duration: 'eighth', beamGroup: 'fe26a' },
  ],
  // m27
  [
    { note: 'B4', duration: 'quarter' },
    { rest: true, duration: 'eighth' },
    { note: 'E4', duration: 'eighth', beamGroup: 'fe27a' },
    { note: 'G#4', duration: 'eighth', beamGroup: 'fe27a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'fe27a' },
  ],
  // m28
  [
    { note: 'C5', duration: 'quarter' },
    { rest: true, duration: 'eighth' },
    { note: 'E4', duration: 'eighth', beamGroup: 'fe28a' },
    { note: 'E5', duration: 'eighth', beamGroup: 'fe28a' },
    { note: 'D#5', duration: 'eighth', beamGroup: 'fe28a' },
  ],
  // m29
  [
    { note: 'E5', duration: 'eighth', beamGroup: 'fe29a' },
    { note: 'D#5', duration: 'eighth', beamGroup: 'fe29a' },
    { note: 'E5', duration: 'eighth', beamGroup: 'fe29b' },
    { note: 'B4', duration: 'eighth', beamGroup: 'fe29b' },
    { note: 'D5', duration: 'eighth', beamGroup: 'fe29c' },
    { note: 'C5', duration: 'eighth', beamGroup: 'fe29c' },
  ],
  // m30
  [
    { note: 'A4', duration: 'quarter' },
    { rest: true, duration: 'eighth' },
    { note: 'C4', duration: 'eighth', beamGroup: 'fe30a' },
    { note: 'E4', duration: 'eighth', beamGroup: 'fe30a' },
    { note: 'A4', duration: 'eighth', beamGroup: 'fe30a' },
  ],
  // m31
  [
    { note: 'B4', duration: 'quarter' },
    { rest: true, duration: 'eighth' },
    { note: 'E4', duration: 'eighth', beamGroup: 'fe31a' },
    { note: 'C5', duration: 'eighth', beamGroup: 'fe31a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'fe31a' },
  ],
  // m32 (repeat B pickup)
  [
    { note: 'A4', duration: 'quarter' },
    { rest: true, duration: 'eighth' },
    { note: 'B4', duration: 'eighth', beamGroup: 'fe32a' },
    { note: 'C5', duration: 'eighth', beamGroup: 'fe32a' },
    { note: 'D5', duration: 'eighth', beamGroup: 'fe32a' },
  ],

  // === Section B2 (Written-out repeat of B) ===
  // m33
  [
    { note: 'E5', duration: 'dotted-quarter' },
    { note: 'G4', duration: 'eighth', beamGroup: 'fe33a' },
    { note: 'F5', duration: 'eighth', beamGroup: 'fe33a' },
    { note: 'E5', duration: 'eighth', beamGroup: 'fe33a' },
  ],
  // m34
  [
    { note: 'D5', duration: 'dotted-quarter' },
    { note: 'F4', duration: 'eighth', beamGroup: 'fe34a' },
    { note: 'E5', duration: 'eighth', beamGroup: 'fe34a' },
    { note: 'D5', duration: 'eighth', beamGroup: 'fe34a' },
  ],
  // m35
  [
    { note: 'C5', duration: 'dotted-quarter' },
    { note: 'E4', duration: 'eighth', beamGroup: 'fe35a' },
    { note: 'D5', duration: 'eighth', beamGroup: 'fe35a' },
    { note: 'C5', duration: 'eighth', beamGroup: 'fe35a' },
  ],
  // m36
  [
    { note: 'B4', duration: 'quarter' },
    { rest: true, duration: 'eighth' },
    { note: 'E4', duration: 'eighth', beamGroup: 'fe36a' },
    { note: 'E5', duration: 'eighth', beamGroup: 'fe36a' },
    { rest: true, duration: 'eighth' },
  ],
  // m37
  [
    { rest: true, duration: 'eighth' },
    { note: 'E4', duration: 'eighth', beamGroup: 'fe37a' },
    { note: 'E5', duration: 'eighth', beamGroup: 'fe37a' },
    { rest: true, duration: 'eighth' },
    { note: 'E4', duration: 'eighth', beamGroup: 'fe37b' },
    { note: 'E5', duration: 'eighth', beamGroup: 'fe37b' },
  ],
  // m38
  [
    { note: 'D#5', duration: 'eighth', beamGroup: 'fe38a' },
    { note: 'E5', duration: 'eighth', beamGroup: 'fe38a' },
    { note: 'D#5', duration: 'eighth', beamGroup: 'fe38b' },
    { note: 'E5', duration: 'eighth', beamGroup: 'fe38b' },
    { note: 'D#5', duration: 'eighth', beamGroup: 'fe38c' },
    { note: 'E5', duration: 'eighth', beamGroup: 'fe38c' },
  ],
  // m39
  [
    { note: 'D#5', duration: 'eighth', beamGroup: 'fe39a' },
    { note: 'E5', duration: 'eighth', beamGroup: 'fe39a' },
    { note: 'D#5', duration: 'eighth', beamGroup: 'fe39b' },
    { note: 'E5', duration: 'eighth', beamGroup: 'fe39b' },
    { note: 'E5', duration: 'eighth', beamGroup: 'fe39c' },
    { note: 'D#5', duration: 'eighth', beamGroup: 'fe39c' },
  ],

  // === Section A3 (Reprise before C) ===
  // m40
  [
    { note: 'E5', duration: 'eighth', beamGroup: 'fe40a' },
    { note: 'D#5', duration: 'eighth', beamGroup: 'fe40a' },
    { note: 'E5', duration: 'eighth', beamGroup: 'fe40b' },
    { note: 'B4', duration: 'eighth', beamGroup: 'fe40b' },
    { note: 'D5', duration: 'eighth', beamGroup: 'fe40c' },
    { note: 'C5', duration: 'eighth', beamGroup: 'fe40c' },
  ],
  // m41
  [
    { note: 'A4', duration: 'quarter' },
    { rest: true, duration: 'eighth' },
    { note: 'C4', duration: 'eighth', beamGroup: 'fe41a' },
    { note: 'E4', duration: 'eighth', beamGroup: 'fe41a' },
    { note: 'A4', duration: 'eighth', beamGroup: 'fe41a' },
  ],
  // m42
  [
    { note: 'B4', duration: 'quarter' },
    { rest: true, duration: 'eighth' },
    { note: 'E4', duration: 'eighth', beamGroup: 'fe42a' },
    { note: 'G#4', duration: 'eighth', beamGroup: 'fe42a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'fe42a' },
  ],
  // m43
  [
    { note: 'C5', duration: 'quarter' },
    { rest: true, duration: 'eighth' },
    { note: 'E4', duration: 'eighth', beamGroup: 'fe43a' },
    { note: 'E5', duration: 'eighth', beamGroup: 'fe43a' },
    { note: 'D#5', duration: 'eighth', beamGroup: 'fe43a' },
  ],
  // m44
  [
    { note: 'E5', duration: 'eighth', beamGroup: 'fe44a' },
    { note: 'D#5', duration: 'eighth', beamGroup: 'fe44a' },
    { note: 'E5', duration: 'eighth', beamGroup: 'fe44b' },
    { note: 'B4', duration: 'eighth', beamGroup: 'fe44b' },
    { note: 'D5', duration: 'eighth', beamGroup: 'fe44c' },
    { note: 'C5', duration: 'eighth', beamGroup: 'fe44c' },
  ],
  // m45
  [
    { note: 'A4', duration: 'quarter' },
    { rest: true, duration: 'eighth' },
    { note: 'C4', duration: 'eighth', beamGroup: 'fe45a' },
    { note: 'E4', duration: 'eighth', beamGroup: 'fe45a' },
    { note: 'A4', duration: 'eighth', beamGroup: 'fe45a' },
  ],
  // m46
  [
    { note: 'B4', duration: 'quarter' },
    { rest: true, duration: 'eighth' },
    { note: 'E4', duration: 'eighth', beamGroup: 'fe46a' },
    { note: 'C5', duration: 'eighth', beamGroup: 'fe46a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'fe46a' },
  ],
  // m47 (cadence into C pedal-A storm)
  [{ note: 'A4', duration: 'dotted-half' }],

  // === Section C (Pedal-A Minor Storm, Diminished Harmony & Iconic Arpeggio Run) ===
  // m48 (A minor pedal)
  [
    { note: 'A3', duration: 'eighth', beamGroup: 'fe48a' },
    { note: 'A4', duration: 'eighth', beamGroup: 'fe48a' },
    { note: 'C5', duration: 'eighth', beamGroup: 'fe48b' },
    { note: 'E5', duration: 'eighth', beamGroup: 'fe48b' },
    { note: 'C5', duration: 'eighth', beamGroup: 'fe48c' },
    { note: 'A4', duration: 'eighth', beamGroup: 'fe48c' },
  ],
  // m49 (E7 over pedal A)
  [
    { note: 'A3', duration: 'eighth', beamGroup: 'fe49a' },
    { note: 'G#4', duration: 'eighth', beamGroup: 'fe49a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'fe49b' },
    { note: 'E5', duration: 'eighth', beamGroup: 'fe49b' },
    { note: 'B4', duration: 'eighth', beamGroup: 'fe49c' },
    { note: 'G#4', duration: 'eighth', beamGroup: 'fe49c' },
  ],
  // m50 (A minor pedal)
  [
    { note: 'A3', duration: 'eighth', beamGroup: 'fe50a' },
    { note: 'A4', duration: 'eighth', beamGroup: 'fe50a' },
    { note: 'C5', duration: 'eighth', beamGroup: 'fe50b' },
    { note: 'E5', duration: 'eighth', beamGroup: 'fe50b' },
    { note: 'C5', duration: 'eighth', beamGroup: 'fe50c' },
    { note: 'A4', duration: 'eighth', beamGroup: 'fe50c' },
  ],
  // m51 (D minor over pedal A)
  [
    { note: 'A3', duration: 'eighth', beamGroup: 'fe51a' },
    { note: 'F4', duration: 'eighth', beamGroup: 'fe51a' },
    { note: 'A4', duration: 'eighth', beamGroup: 'fe51b' },
    { note: 'D5', duration: 'eighth', beamGroup: 'fe51b' },
    { note: 'A4', duration: 'eighth', beamGroup: 'fe51c' },
    { note: 'F4', duration: 'eighth', beamGroup: 'fe51c' },
  ],
  // m52 (E7 / diminished tension)
  [
    { note: 'A3', duration: 'eighth', beamGroup: 'fe52a' },
    { note: 'E4', duration: 'eighth', beamGroup: 'fe52a' },
    { note: 'G#4', duration: 'eighth', beamGroup: 'fe52b' },
    { note: 'D5', duration: 'eighth', beamGroup: 'fe52b' },
    { note: 'B4', duration: 'eighth', beamGroup: 'fe52c' },
    { note: 'G#4', duration: 'eighth', beamGroup: 'fe52c' },
  ],
  // m53 (A minor tension)
  [
    { note: 'A3', duration: 'eighth', beamGroup: 'fe53a' },
    { note: 'E4', duration: 'eighth', beamGroup: 'fe53a' },
    { note: 'A4', duration: 'eighth', beamGroup: 'fe53b' },
    { note: 'C5', duration: 'eighth', beamGroup: 'fe53b' },
    { note: 'A4', duration: 'eighth', beamGroup: 'fe53c' },
    { note: 'E4', duration: 'eighth', beamGroup: 'fe53c' },
  ],
  // m54 (Neapolitan Bb color)
  [
    { note: 'A3', duration: 'eighth', beamGroup: 'fe54a' },
    { note: 'F4', duration: 'eighth', beamGroup: 'fe54a' },
    { note: 'Bb4', duration: 'eighth', beamGroup: 'fe54b' },
    { note: 'D5', duration: 'eighth', beamGroup: 'fe54b' },
    { note: 'Bb4', duration: 'eighth', beamGroup: 'fe54c' },
    { note: 'F4', duration: 'eighth', beamGroup: 'fe54c' },
  ],
  // m55 (E7 dominant drive)
  [
    { note: 'E3', duration: 'eighth', beamGroup: 'fe55a' },
    { note: 'G#4', duration: 'eighth', beamGroup: 'fe55a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'fe55b' },
    { note: 'D5', duration: 'eighth', beamGroup: 'fe55b' },
    { note: 'E5', duration: 'eighth', beamGroup: 'fe55c' },
    { note: 'G#4', duration: 'eighth', beamGroup: 'fe55c' },
  ],
  // m56 (Iconic ascending A-minor arpeggio)
  [
    { note: 'A3', duration: 'eighth', beamGroup: 'fe56a' },
    { note: 'C4', duration: 'eighth', beamGroup: 'fe56a' },
    { note: 'E4', duration: 'eighth', beamGroup: 'fe56b' },
    { note: 'A4', duration: 'eighth', beamGroup: 'fe56b' },
    { note: 'C5', duration: 'eighth', beamGroup: 'fe56c' },
    { note: 'E5', duration: 'eighth', beamGroup: 'fe56c' },
  ],
  // m57 (Peak A5 + descending chromatic/diatonic cascade)
  [
    { note: 'A5', duration: 'eighth', beamGroup: 'fe57a' },
    { note: 'G5', duration: 'eighth', beamGroup: 'fe57a' },
    { note: 'F5', duration: 'eighth', beamGroup: 'fe57b' },
    { note: 'E5', duration: 'eighth', beamGroup: 'fe57b' },
    { note: 'D5', duration: 'eighth', beamGroup: 'fe57c' },
    { note: 'C5', duration: 'eighth', beamGroup: 'fe57c' },
  ],
  // m58 (Continuation down into dominant E)
  [
    { note: 'B4', duration: 'eighth', beamGroup: 'fe58a' },
    { note: 'A4', duration: 'eighth', beamGroup: 'fe58a' },
    { note: 'G#4', duration: 'eighth', beamGroup: 'fe58b' },
    { note: 'G4', duration: 'eighth', beamGroup: 'fe58b' },
    { note: 'F4', duration: 'eighth', beamGroup: 'fe58c' },
    { note: 'E4', duration: 'eighth', beamGroup: 'fe58c' },
  ],
  // m59 (Chromatic turn back to E5–D#5 motif)
  [
    { note: 'E4', duration: 'eighth', beamGroup: 'fe59a' },
    { note: 'G#4', duration: 'eighth', beamGroup: 'fe59a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'fe59b' },
    { note: 'E5', duration: 'eighth', beamGroup: 'fe59b' },
    { note: 'E5', duration: 'eighth', beamGroup: 'fe59c' },
    { note: 'D#5', duration: 'eighth', beamGroup: 'fe59c' },
  ],
  // m60 (Hesitant pause before final return)
  [
    { note: 'E5', duration: 'eighth', beamGroup: 'fe60a' },
    { note: 'D#5', duration: 'eighth', beamGroup: 'fe60a' },
    { note: 'E5', duration: 'eighth', beamGroup: 'fe60b' },
    { note: 'D#5', duration: 'eighth', beamGroup: 'fe60b' },
    { note: 'E5', duration: 'eighth', beamGroup: 'fe60c' },
    { note: 'D#5', duration: 'eighth', beamGroup: 'fe60c' },
  ],

  // === Final Section A4 & Coda ===
  // m61
  [
    { note: 'E5', duration: 'eighth', beamGroup: 'fe61a' },
    { note: 'D#5', duration: 'eighth', beamGroup: 'fe61a' },
    { note: 'E5', duration: 'eighth', beamGroup: 'fe61b' },
    { note: 'B4', duration: 'eighth', beamGroup: 'fe61b' },
    { note: 'D5', duration: 'eighth', beamGroup: 'fe61c' },
    { note: 'C5', duration: 'eighth', beamGroup: 'fe61c' },
  ],
  // m62
  [
    { note: 'A4', duration: 'quarter' },
    { rest: true, duration: 'eighth' },
    { note: 'C4', duration: 'eighth', beamGroup: 'fe62a' },
    { note: 'E4', duration: 'eighth', beamGroup: 'fe62a' },
    { note: 'A4', duration: 'eighth', beamGroup: 'fe62a' },
  ],
  // m63
  [
    { note: 'B4', duration: 'quarter' },
    { rest: true, duration: 'eighth' },
    { note: 'E4', duration: 'eighth', beamGroup: 'fe63a' },
    { note: 'G#4', duration: 'eighth', beamGroup: 'fe63a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'fe63a' },
  ],
  // m64
  [
    { note: 'C5', duration: 'quarter' },
    { rest: true, duration: 'eighth' },
    { note: 'E4', duration: 'eighth', beamGroup: 'fe64a' },
    { note: 'E5', duration: 'eighth', beamGroup: 'fe64a' },
    { note: 'D#5', duration: 'eighth', beamGroup: 'fe64a' },
  ],
  // m65
  [
    { note: 'E5', duration: 'eighth', beamGroup: 'fe65a' },
    { note: 'D#5', duration: 'eighth', beamGroup: 'fe65a' },
    { note: 'E5', duration: 'eighth', beamGroup: 'fe65b' },
    { note: 'B4', duration: 'eighth', beamGroup: 'fe65b' },
    { note: 'D5', duration: 'eighth', beamGroup: 'fe65c' },
    { note: 'C5', duration: 'eighth', beamGroup: 'fe65c' },
  ],
  // m66
  [
    { note: 'A4', duration: 'quarter' },
    { rest: true, duration: 'eighth' },
    { note: 'C4', duration: 'eighth', beamGroup: 'fe66a' },
    { note: 'E4', duration: 'eighth', beamGroup: 'fe66a' },
    { note: 'A4', duration: 'eighth', beamGroup: 'fe66a' },
  ],
  // m67
  [
    { note: 'B4', duration: 'quarter' },
    { rest: true, duration: 'eighth' },
    { note: 'E4', duration: 'eighth', beamGroup: 'fe67a' },
    { note: 'C5', duration: 'eighth', beamGroup: 'fe67a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'fe67a' },
  ],
  // m68 (Final A minor resolution)
  [{ note: 'A4', duration: 'dotted-half' }],
];

export const song: Song = {
  id: 'fur-elise',
  title: 'Für Elise (Full Rondo)',
  subtitle: 'Bagatelle No. 25, WoO 59 · Complete A–B–A–C–A Arrangement (A Minor)',
  composer: 'Ludwig van Beethoven',
  difficulty: 'Intermediate',
  keySignature: 'A Minor',
  timeSignature: { beatsPerMeasure: 3, beatUnit: 4 },
  defaultBpm: 96,
  totalMeasures: FUR_ELISE_MEASURES.length,
  measuresPerSystem: 4,
  category: 'classical',
  region: 'German / Austrian',
  popularityRank: 12,
  accentColor: '#4338CA',
  practiceTip:
    'Written in 3/4 (double original 3/8 values) so every 16th note is an eighth note. Keep the E5–D#5 motif crisp, relax into the B-section sequences (m.18–24), and loop the pedal-A storm and arpeggio climb (m.48–60).',
  events: buildEvents(FUR_ELISE_MEASURES),
};

export default song;
