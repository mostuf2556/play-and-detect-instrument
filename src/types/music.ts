export type NoteDuration =
  | 'whole'
  | 'dotted-half'
  | 'half'
  | 'dotted-quarter'
  | 'quarter'
  | 'eighth';

export interface MusicEvent {
  /** Unique sequential index within the song */
  id: string;
  /** Measure number (1-indexed) */
  measure: number;
  /** Starting beat within the measure (0-indexed, e.g., 0, 1.5, 2) */
  beatStart: number;
  /** Duration in quarter-note beats */
  beats: number;
  /** Standard notation duration symbol */
  duration: NoteDuration;
  /** True for musical rests (cursor pauses briefly or steps through automatically) */
  isRest?: boolean;
  /** Written classical guitar treble-clef note name, e.g. 'C4', 'F#4', 'G#4' */
  writtenNote?: string;
  /** Written MIDI number (C4 = 60). On guitar this sounds one octave lower (8vb). */
  writtenMidi?: number;
  /** Actual sounding MIDI number on standard-tuned classical guitar (C3 = 48) */
  soundingMidi?: number;
  /** Solfège syllable label, e.g. 'Do', 'Re', 'Mi' */
  solfege?: string;
  /** Lyric syllable shown beneath the staff */
  lyric?: string;
  /** Guitar string number (6 = low E, 1 = high e) */
  string?: 1 | 2 | 3 | 4 | 5 | 6;
  /** Fret number (0 = open string) */
  fret?: number;
  /** Left-hand finger (0 = open, 1 = index, 2 = middle, 3 = ring, 4 = pinky) */
  finger?: 0 | 1 | 2 | 3 | 4;
  /** Accidental explicitly printed before notehead */
  accidental?: 'sharp' | 'flat' | 'natural';
  /** Tie/beam group identifier for consecutive eighth notes */
  beamGroup?: string;
}

export type SongRegion =
  | 'Israeli / Hebrew'
  | 'Italian'
  | 'English'
  | 'American'
  | 'French'
  | 'German / Austrian'
  | 'Spanish'
  | 'International';

export type ThemeMode = 'light' | 'dark' | 'dark-blue';

export interface Song {
  id: string;
  title: string;
  subtitle: string;
  composer: string;
  difficulty: string;
  keySignature: string;
  timeSignature: {
    beatsPerMeasure: number;
    beatUnit: number;
  };
  defaultBpm: number;
  totalMeasures: number;
  measuresPerSystem: number;
  practiceTip: string;
  category?: 'rhyme' | 'classical' | 'folk' | 'study';
  region?: SongRegion;
  popularityRank?: number;
  accentColor?: string;
  events: MusicEvent[];
}

export interface PitchReading {
  frequency: number;
  rms: number;
  clarity: number;
  midi: number;
  noteName: string;
  octave: number;
  label: string;
  cents: number;
  timestamp: number;
}

export type MatchMode = 'guitar-8vb' | 'any-octave';
export type PlayMode = 'wait' | 'free';
export type NotationViewMode = 'staff' | 'tabs' | 'both';
export type InstrumentMode = 'guitar' | 'piano' | 'flute';
export type FluteModel = 'yamaha-yrs24b' | 'boehm-flute';
export type PianoHandPractice = 'both' | 'right' | 'left';
export type LeftHandStyleId =
  | 'root-single'
  | 'root-fifth'
  | 'root-octave'
  | 'triad-block'
  | 'broken-arpeggio'
  | 'alberti';

export interface LoopRange {
  enabled: boolean;
  startMeasure: number;
  endMeasure: number;
}

export interface RecordedNote {
  id: string;
  midi: number;
  label: string;
  startMs: number;
  durationMs: number;
  source: 'mic' | 'piano' | 'guitar' | 'flute' | 'keyboard';
}

export interface SongIdentificationMatch {
  title: string;
  artist: string;
  confidence: 'High' | 'Medium' | 'Low';
  reasoning: string;
}

export interface SongIdentificationResult {
  model: string;
  timestamp: string;
  bestGuess: string;
  artist: string;
  keySignature: string;
  estimatedBpm: number;
  summary: string;
  candidates: SongIdentificationMatch[];
  rawPreview?: string;
}

export interface RecordedTake {
  id: string;
  name: string;
  createdAt: string;
  instrument: InstrumentMode;
  estimatedBpm: number;
  notes: RecordedNote[];
  identification?: SongIdentificationResult;
}

export type NoteStatus = 'pending' | 'active' | 'matched' | 'skipped';

export type FeedbackState =
  | { kind: 'idle' }
  | { kind: 'listening' }
  | { kind: 'holding'; detectedLabel: string; cents: number; progress: number }
  | { kind: 'matched'; detectedLabel: string; cents: number }
  | { kind: 'close-sharp'; detectedLabel: string; cents: number }
  | { kind: 'close-flat'; detectedLabel: string; cents: number }
  | { kind: 'wrong-note'; detectedLabel: string; detectedMidi: number; direction: 'higher' | 'lower' }
  | { kind: 'complete' };

export interface PracticeSettings {
  theme: ThemeMode;
  instrument: InstrumentMode;
  fluteModel: FluteModel;
  pianoHandPractice: PianoHandPractice;
  leftHandStyle: LeftHandStyleId;
  playMode: PlayMode;
  matchMode: MatchMode;
  notationView: NotationViewMode;
  showNoteNames: boolean;
  showSolfege: boolean;
  showLyrics: boolean;
  showStringHints: boolean;
  colorNotes: boolean;
  autoScroll: boolean;
  centsTolerance: number;
  micSensitivity: number; // Base noise gate threshold (0.005 to 0.06)
  sensitivityScale: number; // Multiplier scale: 0.4 (strict/loud room) to 3.0 (very sensitive)
  holdDurationMs: number; // Steady hold duration before cursor advances (50 to 260ms)
  fretboardScale: number; // Fretboard SVG size scale (0.55 to 1.4)
  bpm: number;
  playbackVolume: number; // Master playback gain multiplier: 0 (mute) to 3.0 (300% boost)
  playConfirmationTone: boolean;
}

export type PracticePanelId =
  | 'score'
  | 'detection'
  | 'instrument'
  | 'lhOptions'
  | 'coach'
  | 'tips'
  | 'logs';

export type WorkspaceLayoutMode = 'compact' | 'split' | 'stack';

export interface PanelConfig {
  id: PracticePanelId;
  visible: boolean;
  span: 'full' | 'half';
}

export interface WorkspaceLayoutState {
  mode: WorkspaceLayoutMode;
  panels: PanelConfig[];
}

export interface GuitarStringInfo {
  stringNumber: 1 | 2 | 3 | 4 | 5 | 6;
  name: string;
  openMidi: number;
  openWritten: string;
  thickness: number;
  isWound: boolean;
}

export const GUITAR_STRINGS: GuitarStringInfo[] = [
  { stringNumber: 1, name: 'e', openMidi: 64, openWritten: 'E5', thickness: 1.2, isWound: false },
  { stringNumber: 2, name: 'B', openMidi: 59, openWritten: 'B4', thickness: 1.6, isWound: false },
  { stringNumber: 3, name: 'G', openMidi: 55, openWritten: 'G4', thickness: 2.0, isWound: false },
  { stringNumber: 4, name: 'D', openMidi: 50, openWritten: 'D4', thickness: 2.4, isWound: true },
  { stringNumber: 5, name: 'A', openMidi: 45, openWritten: 'A3', thickness: 2.9, isWound: true },
  { stringNumber: 6, name: 'E', openMidi: 40, openWritten: 'E3', thickness: 3.5, isWound: true },
];

export const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const;

// Diverse, non-red pitch-class palette tuned for warm ivory paper.
// Avoids error-crimson hues so wrong-note indicators stay unmistakable.
export const NOTE_COLORS: readonly string[] = [
  '#D4660B', // C  (Do)  - warm orange
  '#C29305', // C#       - ochre gold
  '#5B9F13', // D  (Re)  - fresh lime green
  '#149042', // D#       - forest emerald
  '#0E9180', // E  (Mi)  - ocean teal
  '#0C7CC2', // F  (Fa)  - sky cerulean
  '#1B55DA', // F#       - cobalt blue
  '#553AD4', // G  (Sol) - electric indigo
  '#8222CF', // G#       - royal violet
  '#AB20AB', // A  (La)  - orchid purple
  '#425C76', // A#       - cool steel slate
  '#7E4F1B', // B  (Ti)  - warm bronze
];

// High-luminance diverse non-red pitch-class palette for dark & midnight-blue themes
export const NOTE_COLORS_DARK: readonly string[] = [
  '#FB923C', // C  (Do)  - bright tangerine
  '#FACC15', // C#       - sunlit yellow
  '#A3E635', // D  (Re)  - vivid lime
  '#34D399', // D#       - mint emerald
  '#2DD4BF', // E  (Mi)  - bright aqua teal
  '#38BDF8', // F  (Fa)  - sky blue
  '#60A5FA', // F#       - bright cobalt
  '#818CF8', // G  (Sol) - periwinkle indigo
  '#A78BFA', // G#       - bright violet
  '#E879F9', // A  (La)  - bright orchid
  '#94A3B8', // A#       - cool silver slate
  '#D6A26D', // B  (Ti)  - warm sand bronze
];

export const NATURAL_NOTE_COLOR_LEGEND: Array<{ note: string; solfege: string; color: string }> = [
  { note: 'C', solfege: 'Do', color: NOTE_COLORS[0] },
  { note: 'D', solfege: 'Re', color: NOTE_COLORS[2] },
  { note: 'E', solfege: 'Mi', color: NOTE_COLORS[4] },
  { note: 'F', solfege: 'Fa', color: NOTE_COLORS[5] },
  { note: 'G', solfege: 'Sol', color: NOTE_COLORS[7] },
  { note: 'A', solfege: 'La', color: NOTE_COLORS[9] },
  { note: 'B', solfege: 'Ti', color: NOTE_COLORS[11] },
];

export function getNoteColorLegend(isDark = false): Array<{ note: string; solfege: string; color: string }> {
  const palette = isDark ? NOTE_COLORS_DARK : NOTE_COLORS;
  return [
    { note: 'C', solfege: 'Do', color: palette[0] },
    { note: 'D', solfege: 'Re', color: palette[2] },
    { note: 'E', solfege: 'Mi', color: palette[4] },
    { note: 'F', solfege: 'Fa', color: palette[5] },
    { note: 'G', solfege: 'Sol', color: palette[7] },
    { note: 'A', solfege: 'La', color: palette[9] },
    { note: 'B', solfege: 'Ti', color: palette[11] },
  ];
}

export function getNoteColorByMidi(midi: number | undefined | null, isDark = false): string {
  if (midi === undefined || midi === null || !Number.isFinite(midi)) {
    return isDark ? '#F5F5F4' : '#1C1917';
  }
  const pc = ((Math.round(midi) % 12) + 12) % 12;
  return isDark ? NOTE_COLORS_DARK[pc] : NOTE_COLORS[pc];
}

export const FINGER_NAMES: Record<number, string> = {
  0: 'Open string',
  1: 'Index finger (1)',
  2: 'Middle finger (2)',
  3: 'Ring finger (3)',
  4: 'Pinky finger (4)',
};

export function midiToFrequency(midi: number, referenceHz = 440): number {
  return referenceHz * Math.pow(2, (midi - 69) / 12);
}

export function midiToNoteLabel(midi: number): string {
  const name = NOTE_NAMES[((midi % 12) + 12) % 12];
  const octave = Math.floor(midi / 12) - 1;
  return `${name}${octave}`;
}

export function findGuitarPositionForMidi(
  soundingMidi: number
): { string: 1 | 2 | 3 | 4 | 5 | 6; fret: number } | null {
  // Prefer first position (frets 0-4) and open strings for classical guitar readability
  const candidates: { string: 1 | 2 | 3 | 4 | 5 | 6; fret: number }[] = [];
  for (const s of GUITAR_STRINGS) {
    const fret = soundingMidi - s.openMidi;
    if (fret >= 0 && fret <= 5) {
      candidates.push({ string: s.stringNumber, fret });
    }
  }
  if (candidates.length === 0) return null;
  candidates.sort((a, b) => {
    if (a.fret === 0 && b.fret !== 0) return -1;
    if (b.fret === 0 && a.fret !== 0) return 1;
    return a.fret - b.fret;
  });
  return candidates[0];
}
