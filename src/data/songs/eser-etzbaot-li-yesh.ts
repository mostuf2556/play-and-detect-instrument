import { Song } from '../../types/music';
import { RawEvent, buildEvents } from '../songTypes';

// 4/4 time (doubled values for easy reading; brisk 2/4 feel) · C Major ·
// Eser Etzbaot Li Yesh (עשר אצבעות לי יש — lyrics: Rivka Davidit, music: David Zehavi, 1941)
// Original Zemereshet opening line: "אצבעות לי עשר יש".
// Melody verified against published C Major notation (tavimilim.com) and chord sheets (tab4u.com / negina.co.il).
const ESER_ETZBAOT_MEASURES: RawEvent[][] = [
  // Verse 1: "עשר אצבעות לי יש, כל דבר בונות הן:"
  [
    { note: 'C4', duration: 'quarter', lyric: 'E-' },
    { note: 'C4', duration: 'quarter', lyric: 'ser' },
    { note: 'C4', duration: 'quarter', lyric: 'etz-' },
    { note: 'D4', duration: 'quarter', lyric: 'ba-' },
  ],
  [
    { note: 'E4', duration: 'quarter', lyric: 'ot' },
    { note: 'E4', duration: 'quarter', lyric: 'li' },
    { note: 'E4', duration: 'half', lyric: 'yesh,' },
  ],
  [
    { note: 'F4', duration: 'quarter', lyric: 'kol' },
    { note: 'E4', duration: 'quarter', lyric: 'da-' },
    { note: 'D4', duration: 'quarter', lyric: 'var' },
    { note: 'C4', duration: 'quarter', lyric: 'bo-' },
  ],
  [
    { note: 'D4', duration: 'half', lyric: 'not' },
    { note: 'G3', duration: 'half', lyric: 'hen:' },
  ],
  // "שובך ויונים בו שש – גור גור גור הומות הן."
  [
    { note: 'D4', duration: 'quarter', lyric: 'sho-' },
    { note: 'D4', duration: 'quarter', lyric: 'vach' },
    { note: 'D4', duration: 'quarter', lyric: 've-' },
    { note: 'E4', duration: 'quarter', lyric: 'yo-' },
  ],
  [
    { note: 'F4', duration: 'quarter', lyric: 'nim' },
    { note: 'F4', duration: 'quarter', lyric: 'bo' },
    { note: 'F4', duration: 'half', lyric: 'shesh,' },
  ],
  [
    { note: 'E4', duration: 'quarter', lyric: 'gur' },
    { note: 'C4', duration: 'quarter', lyric: 'gur' },
    { note: 'E4', duration: 'half', lyric: 'gur' },
  ],
  [
    { note: 'D4', duration: 'quarter', lyric: 'ho-' },
    { note: 'C4', duration: 'quarter', lyric: 'mot' },
    { note: 'C4', duration: 'half', lyric: 'hen.' },
  ],
  // Verse 2: "הנה בית מה קטן, בו כיסא וגם שולחן;"
  [
    { note: 'G4', duration: 'quarter', lyric: 'Hi-' },
    { note: 'G4', duration: 'quarter', lyric: 'ne' },
    { note: 'G4', duration: 'quarter', lyric: 'ba-' },
    { note: 'E4', duration: 'quarter', lyric: 'yit' },
  ],
  [
    { note: 'C4', duration: 'quarter', lyric: 'ma' },
    { note: 'D4', duration: 'quarter', lyric: 'ka-' },
    { note: 'E4', duration: 'half', lyric: 'tan,' },
  ],
  [
    { note: 'D4', duration: 'quarter', lyric: 'bo' },
    { note: 'D4', duration: 'quarter', lyric: 'ki-' },
    { note: 'G4', duration: 'quarter', lyric: 'se' },
    { note: 'D4', duration: 'quarter', lyric: 've-' },
  ],
  [
    { note: 'G4', duration: 'quarter', lyric: 'gam' },
    { note: 'G4', duration: 'quarter', lyric: 'shul-' },
    { note: 'G4', duration: 'half', lyric: 'chan;' },
  ],
  // "משקפיים עגולים לי בקצה החוטם."
  [
    { note: 'C4', duration: 'quarter', lyric: 'mish-' },
    { note: 'G3', duration: 'quarter', lyric: 'ka-' },
    { note: 'C4', duration: 'quarter', lyric: 'fa-' },
    { note: 'G3', duration: 'quarter', lyric: 'yim' },
  ],
  [
    { note: 'C4', duration: 'quarter', lyric: 'a-' },
    { note: 'D4', duration: 'quarter', lyric: 'gu-' },
    { note: 'E4', duration: 'half', lyric: 'lim' },
  ],
  [
    { note: 'F4', duration: 'quarter', lyric: 'li' },
    { note: 'E4', duration: 'quarter', lyric: 'bik-' },
    { note: 'D4', duration: 'quarter', lyric: 'tze' },
    { note: 'G3', duration: 'quarter', lyric: 'ha-' },
  ],
  [
    { note: 'C4', duration: 'half', lyric: 'cho-' },
    { note: 'C4', duration: 'half', lyric: 'tem.' },
  ],
];

export const song: Song = {
  id: 'eser-etzbaot-li-yesh',
  title: 'Eser Etzbaot Li Yesh (עשר אצבעות לי יש)',
  subtitle: "Classic Israeli Children's Song · C Major (Rivka Davidit / David Zehavi)",
  composer: 'Rivka Davidit / David Zehavi',
  difficulty: 'Beginner',
  keySignature: 'C Major',
  timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
  defaultBpm: 132,
  totalMeasures: ESER_ETZBAOT_MEASURES.length,
  measuresPerSystem: 4,
  category: 'rhyme',
  region: 'Israeli / Hebrew',
  popularityRank: 87,
  accentColor: '#0D9488',
  practiceTip:
    'Written in doubled 4/4 values for easy reading (gives a lively 2/4 pulse at 132 BPM). Stay in C Major open position (G3–G4) and watch the low G3 on "hen", "mish-ka-fa-yim", and "ha-".',
  events: buildEvents(ESER_ETZBAOT_MEASURES),
};

export default song;
