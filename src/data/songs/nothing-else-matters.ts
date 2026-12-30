import { Song } from '../../types/music';
import { RawEvent, buildEvents } from '../songTypes';

// 6/8 time (3.0 quarter-note beats per measure)
// First-position fingerstyle arpeggio study inspired by "Nothing Else Matters" (open Em intro)
const NOTHING_ELSE_MATTERS_MEASURES: RawEvent[][] = [
  // 1: Em open-string arpeggio (p-i-m-a-m-i)
  [
    { note: 'E3', duration: 'eighth', beamGroup: 'nem1a' },
    { note: 'G4', duration: 'eighth', beamGroup: 'nem1a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'nem1a' },
    { note: 'E5', duration: 'eighth', beamGroup: 'nem1b' },
    { note: 'B4', duration: 'eighth', beamGroup: 'nem1b' },
    { note: 'G4', duration: 'eighth', beamGroup: 'nem1b' },
  ],
  // 2: Em open-string arpeggio
  [
    { note: 'E3', duration: 'eighth', beamGroup: 'nem2a' },
    { note: 'G4', duration: 'eighth', beamGroup: 'nem2a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'nem2a' },
    { note: 'E5', duration: 'eighth', beamGroup: 'nem2b' },
    { note: 'B4', duration: 'eighth', beamGroup: 'nem2b' },
    { note: 'G4', duration: 'eighth', beamGroup: 'nem2b' },
  ],
  // 3: Em ascending treble voice (0-2-3 on high e)
  [
    { note: 'E3', duration: 'eighth', beamGroup: 'nem3a' },
    { note: 'G4', duration: 'eighth', beamGroup: 'nem3a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'nem3a' },
    { note: 'E5', duration: 'eighth', beamGroup: 'nem3b' },
    { note: 'F#5', duration: 'eighth', beamGroup: 'nem3b' },
    { note: 'G5', duration: 'eighth', beamGroup: 'nem3b' },
  ],
  // 4: Em descending treble voice (3-2-0 on high e)
  [
    { note: 'E3', duration: 'eighth', beamGroup: 'nem4a' },
    { note: 'G4', duration: 'eighth', beamGroup: 'nem4a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'nem4a' },
    { note: 'G5', duration: 'eighth', beamGroup: 'nem4b' },
    { note: 'F#5', duration: 'eighth', beamGroup: 'nem4b' },
    { note: 'E5', duration: 'eighth', beamGroup: 'nem4b' },
  ],
  // 5: Am arpeggio
  [
    { note: 'A3', duration: 'eighth', beamGroup: 'nem5a' },
    { note: 'E4', duration: 'eighth', beamGroup: 'nem5a' },
    { note: 'A4', duration: 'eighth', beamGroup: 'nem5a' },
    { note: 'C5', duration: 'eighth', beamGroup: 'nem5b' },
    { note: 'A4', duration: 'eighth', beamGroup: 'nem5b' },
    { note: 'E4', duration: 'eighth', beamGroup: 'nem5b' },
  ],
  // 6: C major arpeggio
  [
    { note: 'C4', duration: 'eighth', beamGroup: 'nem6a' },
    { note: 'G4', duration: 'eighth', beamGroup: 'nem6a' },
    { note: 'C5', duration: 'eighth', beamGroup: 'nem6a' },
    { note: 'E5', duration: 'eighth', beamGroup: 'nem6b' },
    { note: 'C5', duration: 'eighth', beamGroup: 'nem6b' },
    { note: 'G4', duration: 'eighth', beamGroup: 'nem6b' },
  ],
  // 7: D major arpeggio
  [
    { note: 'D4', duration: 'eighth', beamGroup: 'nem7a' },
    { note: 'A4', duration: 'eighth', beamGroup: 'nem7a' },
    { note: 'D5', duration: 'eighth', beamGroup: 'nem7a' },
    { note: 'F#5', duration: 'eighth', beamGroup: 'nem7b' },
    { note: 'D5', duration: 'eighth', beamGroup: 'nem7b' },
    { note: 'A4', duration: 'eighth', beamGroup: 'nem7b' },
  ],
  // 8: Em open return
  [
    { note: 'E3', duration: 'eighth', beamGroup: 'nem8a' },
    { note: 'G4', duration: 'eighth', beamGroup: 'nem8a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'nem8a' },
    { note: 'E5', duration: 'eighth', beamGroup: 'nem8b' },
    { note: 'B4', duration: 'eighth', beamGroup: 'nem8b' },
    { note: 'G4', duration: 'eighth', beamGroup: 'nem8b' },
  ],
  // 9: Em reach to 5th fret A5
  [
    { note: 'E3', duration: 'eighth', beamGroup: 'nem9a' },
    { note: 'G4', duration: 'eighth', beamGroup: 'nem9a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'nem9a' },
    { note: 'E5', duration: 'eighth', beamGroup: 'nem9b' },
    { note: 'G5', duration: 'eighth', beamGroup: 'nem9b' },
    { note: 'A5', duration: 'eighth', beamGroup: 'nem9b' },
  ],
  // 10: Em gentle fall back to B4
  [
    { note: 'E3', duration: 'eighth', beamGroup: 'nem10a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'nem10a' },
    { note: 'G5', duration: 'eighth', beamGroup: 'nem10a' },
    { note: 'F#5', duration: 'eighth', beamGroup: 'nem10b' },
    { note: 'E5', duration: 'eighth', beamGroup: 'nem10b' },
    { note: 'B4', duration: 'eighth', beamGroup: 'nem10b' },
  ],
  // 11: C to D cadence
  [
    { note: 'C4', duration: 'eighth', beamGroup: 'nem11a' },
    { note: 'G4', duration: 'eighth', beamGroup: 'nem11a' },
    { note: 'E5', duration: 'eighth', beamGroup: 'nem11a' },
    { note: 'D4', duration: 'eighth', beamGroup: 'nem11b' },
    { note: 'A4', duration: 'eighth', beamGroup: 'nem11b' },
    { note: 'F#5', duration: 'eighth', beamGroup: 'nem11b' },
  ],
  // 12: Em closing chord arpeggio
  [
    { note: 'E3', duration: 'eighth', beamGroup: 'nem12a' },
    { note: 'G4', duration: 'eighth', beamGroup: 'nem12a' },
    { note: 'B4', duration: 'eighth', beamGroup: 'nem12a' },
    { note: 'E5', duration: 'dotted-quarter' },
  ],
];

export const song: Song = {
    id: 'nothing-else-matters',
    title: 'Nothing Else Matters (Intro Study)',
    subtitle: '6/8 Open-String Arpeggio Study · First Position (Em)',
    composer: 'Metallica-inspired Arrangement',
    difficulty: 'Intermediate',
    keySignature: 'E Minor',
    timeSignature: { beatsPerMeasure: 6, beatUnit: 8 },
    defaultBpm: 72,
    totalMeasures: 12,
    measuresPerSystem: 4,
    category: 'study',
    popularityRank: 17,
    accentColor: '#334155',
    practiceTip:
      'Pluck the bass strings (6, 5, 4) with your thumb (p) and assign index (i), middle (m), and ring (a) to the G, B, and high e strings so every open string rings smoothly.',
    events: buildEvents(NOTHING_ELSE_MATTERS_MEASURES),
};

export default song;
