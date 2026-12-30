import { Song } from '../types/music';
import { SongSummary } from './songTypes';

/**
 * Lightweight built-in song library index.
 * Contains ONLY metadata so browsing, filtering, and sorting never load note events.
 * Individual song data lives in `src/data/songs/<id>.ts` and is fetched on demand.
 */
export const SONG_LIBRARY: SongSummary[] = [
  {
    id: 'twinkle-twinkle',
    title: 'Twinkle, Twinkle, Little Star',
    subtitle: 'Classic Nursery Rhyme · C Major',
    composer: 'Traditional',
    difficulty: 'Starter',
    keySignature: 'C Major',
    timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
    defaultBpm: 84,
    totalMeasures: 12,
    measuresPerSystem: 4,
    category: 'rhyme',
    popularityRank: 1,
    accentColor: '#D97706',
    practiceTip:
      'Let the open G string ring warmly before lifting your index or middle finger onto the A note (2nd fret, 3rd string).',
  },
  {
    id: 'happy-birthday',
    title: 'Happy Birthday to You',
    subtitle: 'Classic Celebration Rhyme · 3/4 Waltz (C Major)',
    composer: 'Patty & Mildred Hill',
    difficulty: 'Beginner',
    keySignature: 'C Major',
    timeSignature: { beatsPerMeasure: 3, beatUnit: 4 },
    defaultBpm: 96,
    totalMeasures: 9,
    measuresPerSystem: 3,
    category: 'rhyme',
    popularityRank: 2,
    accentColor: '#E11D48',
    practiceTip:
      'Count "1-2" before the two pickup eighth notes on beat 3, and prepare your ring finger for G5 (3rd fret, 1st string) in bar 6.',
  },
  {
    id: 'jingle-bells',
    title: 'Jingle Bells',
    subtitle: 'Holiday Rhyme Chorus · C Major',
    composer: 'James Lord Pierpont',
    difficulty: 'Starter',
    keySignature: 'C Major',
    timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
    defaultBpm: 112,
    totalMeasures: 16,
    measuresPerSystem: 4,
    category: 'rhyme',
    popularityRank: 3,
    accentColor: '#0F6B4E',
    practiceTip:
      'Keep the repeated E4 and F4 notes crisp and buoyant; use alternating i-m right-hand fingers on the eighth-note pickup.',
  },
  {
    id: 'old-macdonald',
    title: 'Old MacDonald Had a Farm',
    subtitle: 'Barnyard Nursery Rhyme · G Major',
    composer: 'Traditional',
    difficulty: 'Starter',
    keySignature: 'G Major',
    timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
    defaultBpm: 100,
    totalMeasures: 16,
    measuresPerSystem: 4,
    category: 'rhyme',
    popularityRank: 4,
    accentColor: '#C2410C',
    practiceTip:
      'Almost the entire song uses open G, D, and B strings plus 2nd-fret E and A—keep your left hand hovering lightly over fret 2.',
  },
  {
    id: 'mary-had-a-little-lamb',
    title: 'Mary Had a Little Lamb',
    subtitle: 'First-Position Nursery Rhyme · C Major',
    composer: 'Traditional',
    difficulty: 'Starter',
    keySignature: 'C Major',
    timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
    defaultBpm: 96,
    totalMeasures: 8,
    measuresPerSystem: 4,
    category: 'rhyme',
    popularityRank: 5,
    accentColor: '#2563EB',
    practiceTip:
      'Use only C, D, E, and open G—great for smooth transitions between 3rd fret (C), open D, 2nd fret (E), and open G.',
  },
  {
    id: 'row-row-row-your-boat',
    title: 'Row, Row, Row Your Boat',
    subtitle: '6/8 Rolling Nursery Round · C Major',
    composer: 'Traditional',
    difficulty: 'Starter',
    keySignature: 'C Major',
    timeSignature: { beatsPerMeasure: 6, beatUnit: 8 },
    defaultBpm: 88,
    totalMeasures: 8,
    measuresPerSystem: 4,
    category: 'rhyme',
    popularityRank: 6,
    accentColor: '#0891B2',
    practiceTip:
      'Feel two gentle rocking pulses per bar in 6/8, then step cleanly down the C-major triad from C5 in bars 5–6.',
  },
  {
    id: 'frere-jacques',
    title: 'Frère Jacques',
    subtitle: 'Traditional French Nursery Round · C Major',
    composer: 'Traditional French',
    difficulty: 'Beginner',
    keySignature: 'C Major',
    timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
    defaultBpm: 86,
    totalMeasures: 8,
    measuresPerSystem: 4,
    category: 'rhyme',
    popularityRank: 7,
    accentColor: '#7C3AED',
    practiceTip:
      'Use your ring finger on the 3rd fret of the 6th string for the closing low G notes and pluck with your right-hand thumb (p).',
  },
  {
    id: 'london-bridge',
    title: 'London Bridge Is Falling Down',
    subtitle: 'Classic Singing Game Rhyme · C Major',
    composer: 'Traditional English',
    difficulty: 'Starter',
    keySignature: 'C Major',
    timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
    defaultBpm: 100,
    totalMeasures: 8,
    measuresPerSystem: 4,
    category: 'rhyme',
    popularityRank: 8,
    accentColor: '#B45309',
    practiceTip:
      'Watch the dotted-quarter to eighth rhythm on "Lon-don" in bars 1 and 5, keeping a steady foot tap on all four beats.',
  },
  {
    id: 'itsy-bitsy-spider',
    title: 'Itsy Bitsy Spider',
    subtitle: '6/8 Storytelling Rhyme · G Major',
    composer: 'Traditional',
    difficulty: 'Beginner',
    keySignature: 'G Major',
    timeSignature: { beatsPerMeasure: 6, beatUnit: 8 },
    defaultBpm: 84,
    totalMeasures: 16,
    measuresPerSystem: 4,
    category: 'rhyme',
    popularityRank: 9,
    accentColor: '#9333EA',
    practiceTip:
      'Shape the climbing G–A–B melody smoothly and count carefully through the short pickup rests between verses.',
  },
  {
    id: 'hot-cross-buns',
    title: 'Hot Cross Buns',
    subtitle: '3-Note Starter Rhyme · C Major',
    composer: 'Traditional English',
    difficulty: 'Starter',
    keySignature: 'C Major',
    timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
    defaultBpm: 88,
    totalMeasures: 4,
    measuresPerSystem: 4,
    category: 'rhyme',
    popularityRank: 10,
    accentColor: '#DC2626',
    practiceTip:
      'Built from just three notes (E, D, C)—focus on even eighth-note timing in bar 3 and clean tone on every pluck.',
  },
  {
    id: 'do-re-mi',
    title: 'Do-Re-Mi (Do-a-Deer)',
    subtitle: 'From The Sound of Music · First-Position Classical Guitar',
    composer: 'Richard Rodgers',
    difficulty: 'Beginner',
    keySignature: 'C Major',
    timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
    defaultBpm: 92,
    totalMeasures: 16,
    measuresPerSystem: 4,
    category: 'folk',
    popularityRank: 11,
    accentColor: '#0284C7',
    practiceTip:
      'Keep your thumb behind the 2nd fret on the back of the neck and curl your left fingers so open strings (D, G, B) ring clearly.',
  },
  {
    id: 'fur-elise',
    title: 'Für Elise (Main Theme)',
    subtitle: 'Bagatelle No. 25 · Classic Rondo Motif (A Minor)',
    composer: 'Ludwig van Beethoven',
    difficulty: 'Intermediate',
    keySignature: 'A Minor',
    timeSignature: { beatsPerMeasure: 3, beatUnit: 4 },
    defaultBpm: 96,
    totalMeasures: 12,
    measuresPerSystem: 4,
    category: 'classical',
    popularityRank: 12,
    accentColor: '#4338CA',
    practiceTip:
      'Keep the opening E5–D#5 alternation crisp and even; use light fingers on the descending arpeggio sequence in measures 10–11.',
  },
  {
    id: 'ode-to-joy',
    title: 'Ode to Joy',
    subtitle: 'Symphony No. 9 Theme · C Major',
    composer: 'Ludwig van Beethoven',
    difficulty: 'Starter',
    keySignature: 'C Major',
    timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
    defaultBpm: 88,
    totalMeasures: 8,
    measuresPerSystem: 4,
    category: 'classical',
    popularityRank: 13,
    accentColor: '#1D4ED8',
    practiceTip:
      'Keep your left hand relaxed near frets 2 and 3; almost every note stays on the 3rd, 4th, and 5th strings.',
  },
  {
    id: 'moonlight-sonata',
    title: 'Moonlight Sonata (Op. 27, No. 2)',
    subtitle: '6/8 Opening Adagio · A Minor Arrangement',
    composer: 'Ludwig van Beethoven',
    difficulty: 'Intermediate',
    keySignature: 'A Minor',
    timeSignature: { beatsPerMeasure: 6, beatUnit: 8 },
    defaultBpm: 60,
    totalMeasures: 12,
    measuresPerSystem: 4,
    category: 'classical',
    popularityRank: 14,
    accentColor: '#3730A3',
    practiceTip:
      'Play the lower arpeggio softly and evenly so the high sustained melody notes float clearly above it.',
  },
  {
    id: 'canon-in-d',
    title: 'Canon in D (Melody)',
    subtitle: 'Baroque Theme & Running Variation · D Major',
    composer: 'Johann Pachelbel',
    difficulty: 'Intermediate',
    keySignature: 'D Major',
    timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
    defaultBpm: 72,
    totalMeasures: 12,
    measuresPerSystem: 4,
    category: 'classical',
    popularityRank: 15,
    accentColor: '#0F766E',
    practiceTip:
      'Start slowly in measures 1–4 to lock in the half-note pulse, then keep your fingers light as the rhythm moves into quarters and eighths.',
  },
  {
    id: 'amazing-grace',
    title: 'Amazing Grace',
    subtitle: 'Classic Hymn · 3/4 Lyrical Melody (G Major)',
    composer: 'Traditional Hymn',
    difficulty: 'Starter',
    keySignature: 'G Major',
    timeSignature: { beatsPerMeasure: 3, beatUnit: 4 },
    defaultBpm: 78,
    totalMeasures: 16,
    measuresPerSystem: 4,
    category: 'folk',
    popularityRank: 16,
    accentColor: '#15803D',
    practiceTip:
      'Count quietly "1-2" before the pickup note on beat 3, and let the open D, G, and B strings sing warmly.',
  },
  {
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
  },
  {
    id: 'turkish-march',
    title: 'Turkish March (Rondo Alla Turca)',
    subtitle: 'Piano Sonata No. 11, K. 331 · A Minor',
    composer: 'Wolfgang Amadeus Mozart',
    difficulty: 'Intermediate',
    keySignature: 'A Minor',
    timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
    defaultBpm: 112,
    totalMeasures: 12,
    measuresPerSystem: 4,
    category: 'classical',
    popularityRank: 18,
    accentColor: '#9F1239',
    practiceTip:
      'Start around 80 BPM to keep every eighth-note run clean and crisp, especially the G#–A turns.',
  },
  {
    id: 'greensleeves',
    title: 'Greensleeves',
    subtitle: 'Traditional English Ballad · 3/4 Waltz (A Minor)',
    composer: 'Traditional English',
    difficulty: 'Beginner',
    keySignature: 'A Minor',
    timeSignature: { beatsPerMeasure: 3, beatUnit: 4 },
    defaultBpm: 92,
    totalMeasures: 16,
    measuresPerSystem: 4,
    category: 'folk',
    popularityRank: 19,
    accentColor: '#166534',
    practiceTip:
      'Feel a gentle 1-2-3 waltz pulse and bring out the bright raised G# in measures 7, 8, and 15.',
  },
  {
    id: 'house-of-the-rising-sun',
    title: 'The House of the Rising Sun',
    subtitle: '6/8 Traditional Folk Arpeggio · A Minor',
    composer: 'Traditional Folk',
    difficulty: 'Beginner',
    keySignature: 'A Minor',
    timeSignature: { beatsPerMeasure: 6, beatUnit: 8 },
    defaultBpm: 76,
    totalMeasures: 16,
    measuresPerSystem: 4,
    category: 'folk',
    popularityRank: 20,
    accentColor: '#9A3412',
    practiceTip:
      'Pluck the bass note with your thumb (p) and roll steadily across the treble strings (i-m-a-m-i) in a rocking 6/8 feel.',
  },
  {
    id: 'bella-ciao',
    title: 'Bella Ciao',
    subtitle: 'Traditional Italian Folk Song · A Minor',
    composer: 'Traditional Italian',
    difficulty: 'Beginner',
    keySignature: 'A Minor',
    timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
    defaultBpm: 112,
    totalMeasures: 12,
    measuresPerSystem: 4,
    category: 'folk',
    popularityRank: 21,
    accentColor: '#B91C1C',
    practiceTip:
      'Count "1-2" before the opening pickup notes on beat 3, and keep the driving off-beat energy steady.',
  },
  {
    id: 'minuet-in-g',
    title: 'Minuet in G (BWV Anh. 114)',
    subtitle: 'Anna Magdalena Notebook Classic · G Major',
    composer: 'Christian Petzold (attr. J.S. Bach)',
    difficulty: 'Intermediate',
    keySignature: 'G Major',
    timeSignature: { beatsPerMeasure: 3, beatUnit: 4 },
    defaultBpm: 108,
    totalMeasures: 16,
    measuresPerSystem: 4,
    category: 'classical',
    popularityRank: 22,
    accentColor: '#6D28D9',
    practiceTip:
      'Give the first beat of each bar a light dance lift and watch for F# on the 4th string (4th fret) and 1st string (2nd fret).',
  },
  {
    id: 'romance-anonimo',
    title: 'Romance Anónimo (Spanish Romance)',
    subtitle: '3/4 Classic Fingerstyle Melody · E Minor',
    composer: 'Traditional (Anonymous)',
    difficulty: 'Intermediate',
    keySignature: 'E Minor',
    timeSignature: { beatsPerMeasure: 3, beatUnit: 4 },
    defaultBpm: 84,
    totalMeasures: 12,
    measuresPerSystem: 4,
    category: 'classical',
    popularityRank: 23,
    accentColor: '#881337',
    practiceTip:
      'Let the open B and high e strings ring freely; shape each 3-note pulse with a gentle singing accent on beat 1.',
  },
  {
    id: 'scarborough-fair',
    title: 'Scarborough Fair',
    subtitle: 'Traditional English Ballad · 3/4 A Dorian',
    composer: 'Traditional English',
    difficulty: 'Beginner',
    keySignature: 'A Minor',
    timeSignature: { beatsPerMeasure: 3, beatUnit: 4 },
    defaultBpm: 92,
    totalMeasures: 16,
    measuresPerSystem: 4,
    category: 'folk',
    popularityRank: 24,
    accentColor: '#0D9488',
    practiceTip:
      'Lean gently into the Dorian F#5 notes in measures 7 and 11 — this ballad shines on flute and classical guitar.',
  },
  {
    id: 'aura-lee',
    title: 'Aura Lee',
    subtitle: 'Lyrical Treble-String Melody · Upper First Position',
    composer: 'George R. Poulton',
    difficulty: 'Beginner',
    keySignature: 'C Major',
    timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
    defaultBpm: 80,
    totalMeasures: 8,
    measuresPerSystem: 4,
    category: 'folk',
    popularityRank: 25,
    accentColor: '#A16207',
    practiceTip:
      'Connect each phrase smoothly across the 2nd and 3rd strings by holding your finger gently until the next pluck.',
  },
  {
    id: 'c-major-scale',
    title: 'C Major First-Position Scale',
    subtitle: 'Open-string warm-up across strings 5 to 1',
    composer: 'Traditional Study',
    difficulty: 'Starter',
    keySignature: 'C Major',
    timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
    defaultBpm: 72,
    totalMeasures: 5,
    measuresPerSystem: 5,
    category: 'study',
    popularityRank: 26,
    accentColor: '#57534E',
    practiceTip:
      'Alternate your right-hand index (i) and middle (m) fingers on every pluck while letting each note ring gently.',
  },
  {
    id: 'baa-baa-black-sheep',
    title: 'Baa, Baa, Black Sheep',
    subtitle: 'Classic Nursery Rhyme · C Major',
    composer: 'Traditional',
    difficulty: 'Starter',
    keySignature: 'C Major',
    timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
    defaultBpm: 92,
    totalMeasures: 12,
    measuresPerSystem: 4,
    category: 'rhyme',
    popularityRank: 27,
    accentColor: '#475569',
    practiceTip:
      'Keep the steady quarter-note bounce in the opening line, then play the eighth notes lightly with alternating fingers.',
  },
  {
    id: 'yankee-doodle',
    title: 'Yankee Doodle',
    subtitle: 'Lively Traditional Rhyme · C Major',
    composer: 'Traditional',
    difficulty: 'Starter',
    keySignature: 'C Major',
    timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
    defaultBpm: 112,
    totalMeasures: 8,
    measuresPerSystem: 4,
    category: 'rhyme',
    popularityRank: 28,
    accentColor: '#2563EB',
    practiceTip:
      'Feel a crisp march pulse and watch the quick dip down to open B and G in measure 7 before resolving to C4.',
  },
  {
    id: 'ring-around-the-rosie',
    title: 'Ring Around the Rosie',
    subtitle: 'Circle Game Rhyme · C Major',
    composer: 'Traditional',
    difficulty: 'Starter',
    keySignature: 'C Major',
    timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
    defaultBpm: 100,
    totalMeasures: 8,
    measuresPerSystem: 4,
    category: 'rhyme',
    popularityRank: 29,
    accentColor: '#EC4899',
    practiceTip:
      'Let the half-note rests breathe naturally between phrases, and brighten the tone on the higher A4 note.',
  },
  {
    id: 'three-blind-mice',
    title: 'Three Blind Mice',
    subtitle: 'Traditional Round Rhyme · C Major',
    composer: 'Traditional',
    difficulty: 'Beginner',
    keySignature: 'C Major',
    timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
    defaultBpm: 96,
    totalMeasures: 8,
    measuresPerSystem: 4,
    category: 'rhyme',
    popularityRank: 30,
    accentColor: '#059669',
    practiceTip:
      'Start slowly on measures 5–7 where the melody jumps up to C5 (1st fret, 2nd string) in running eighth notes.',
  },
  {
    id: 'wheels-on-the-bus',
    title: 'The Wheels on the Bus',
    subtitle: 'Kids Sing-Along Rhyme · C Major',
    composer: 'Verna Hills',
    difficulty: 'Starter',
    keySignature: 'C Major',
    timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
    defaultBpm: 108,
    totalMeasures: 8,
    measuresPerSystem: 4,
    category: 'rhyme',
    popularityRank: 31,
    accentColor: '#EA580C',
    practiceTip:
      'Anchor the pickup open G string cleanly before climbing the bright C major arpeggio (C4–E4–G4).',
  },
  {
    id: 'hickory-dickory-dock',
    title: 'Hickory Dickory Dock',
    subtitle: 'Waltz Time Nursery Rhyme · 3/4 (C Major)',
    composer: 'Traditional',
    difficulty: 'Beginner',
    keySignature: 'C Major',
    timeSignature: { beatsPerMeasure: 3, beatUnit: 4 },
    defaultBpm: 104,
    totalMeasures: 8,
    measuresPerSystem: 4,
    category: 'rhyme',
    popularityRank: 32,
    accentColor: '#9333EA',
    practiceTip:
      'Give beat 1 a gentle ticking accent in 3/4 time and reach smoothly up to C5 when the clock strikes one.',
  },
];

export const BUILT_IN_SONG_IDS = new Set<string>(SONG_LIBRARY.map((s) => s.id));

type SongModuleLoader = () => Promise<{ song: Song }>;

// Explicit per-song dynamic imports so Vite splits each built-in song into its own lazy chunk.
const SONG_LOADERS: Record<string, SongModuleLoader> = {
  'twinkle-twinkle': () => import('./songs/twinkle-twinkle'),
  'happy-birthday': () => import('./songs/happy-birthday'),
  'jingle-bells': () => import('./songs/jingle-bells'),
  'old-macdonald': () => import('./songs/old-macdonald'),
  'mary-had-a-little-lamb': () => import('./songs/mary-had-a-little-lamb'),
  'row-row-row-your-boat': () => import('./songs/row-row-row-your-boat'),
  'frere-jacques': () => import('./songs/frere-jacques'),
  'london-bridge': () => import('./songs/london-bridge'),
  'itsy-bitsy-spider': () => import('./songs/itsy-bitsy-spider'),
  'hot-cross-buns': () => import('./songs/hot-cross-buns'),
  'do-re-mi': () => import('./songs/do-re-mi'),
  'fur-elise': () => import('./songs/fur-elise'),
  'ode-to-joy': () => import('./songs/ode-to-joy'),
  'moonlight-sonata': () => import('./songs/moonlight-sonata'),
  'canon-in-d': () => import('./songs/canon-in-d'),
  'amazing-grace': () => import('./songs/amazing-grace'),
  'nothing-else-matters': () => import('./songs/nothing-else-matters'),
  'turkish-march': () => import('./songs/turkish-march'),
  'greensleeves': () => import('./songs/greensleeves'),
  'house-of-the-rising-sun': () => import('./songs/house-of-the-rising-sun'),
  'bella-ciao': () => import('./songs/bella-ciao'),
  'minuet-in-g': () => import('./songs/minuet-in-g'),
  'romance-anonimo': () => import('./songs/romance-anonimo'),
  'scarborough-fair': () => import('./songs/scarborough-fair'),
  'aura-lee': () => import('./songs/aura-lee'),
  'c-major-scale': () => import('./songs/c-major-scale'),
  'baa-baa-black-sheep': () => import('./songs/baa-baa-black-sheep'),
  'yankee-doodle': () => import('./songs/yankee-doodle'),
  'ring-around-the-rosie': () => import('./songs/ring-around-the-rosie'),
  'three-blind-mice': () => import('./songs/three-blind-mice'),
  'wheels-on-the-bus': () => import('./songs/wheels-on-the-bus'),
  'hickory-dickory-dock': () => import('./songs/hickory-dickory-dock'),
};

const songCache = new Map<string, Song>();
const inflightLoads = new Map<string, Promise<Song>>();

export function getSongSummary(songId: string): SongSummary | undefined {
  return SONG_LIBRARY.find((s) => s.id === songId);
}

export function getCachedBuiltInSong(songId: string): Song | undefined {
  return songCache.get(songId);
}

export function isBuiltInSongId(songId: string): boolean {
  return BUILT_IN_SONG_IDS.has(songId);
}

/**
 * Load a single built-in song on demand (and cache it in memory for instant replay/re-selection).
 */
export async function loadBuiltInSong(songId: string): Promise<Song> {
  const cached = songCache.get(songId);
  if (cached) return cached;

  const existing = inflightLoads.get(songId);
  if (existing) return existing;

  const loader = SONG_LOADERS[songId];
  if (!loader) {
    throw new Error(`Built-in song "${songId}" not found in library index.`);
  }

  const promise = loader()
    .then((mod) => {
      songCache.set(songId, mod.song);
      inflightLoads.delete(songId);
      return mod.song;
    })
    .catch((err) => {
      inflightLoads.delete(songId);
      throw err;
    });

  inflightLoads.set(songId, promise);
  return promise;
}

/**
 * Convert a lightweight SongSummary into a placeholder Song object with empty events
 * until the real song chunk finishes loading on demand.
 */
export function createStubSong(summary: SongSummary): Song {
  return { ...summary, events: [] };
}
