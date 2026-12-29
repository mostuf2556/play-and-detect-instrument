import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  Flame,
  Heart,
  HelpCircle,
  Lock,
  Mic,
  MicOff,
  Pause,
  Play,
  RotateCcw,
  Star,
  Volume2,
  XCircle,
} from 'lucide-react';
import {
  GUITAR_STRINGS,
  PitchReading,
  getNoteColorByMidi,
  midiToNoteLabel,
} from '../types/music';
import { guitarSynth } from '../audio/guitarSynth';
import { MicPermissionBanner } from './MicPermissionBanner';

export type GameLevelId = 1 | 2 | 3;

type GameScreenState = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'ROUND_SUMMARY' | 'GAME_OVER';
type RunnerPhase = 'WAITING_MIC' | 'APPROACHING' | 'JUMPING' | 'BUMPED';

interface StageDefinition {
  stage: number;
  title: string;
  description: string;
  strings: Array<1 | 2 | 3 | 4 | 5 | 6>;
  frets: number[];
  /** Number of rocks to jump over to clear this stage */
  roundLength: number;
  /** Rolling rock speed in SVG units/sec */
  rockSpeed: number;
}

interface GameChallenge {
  id: string;
  stringNumber: 1 | 2 | 3 | 4 | 5 | 6;
  fret: number;
  soundingMidi: number;
  noteShort: string;
  solfege: string;
  stringLabel: string;
  promptTitle: string;
  promptSubtitle: string;
}

interface LevelProgress {
  unlockedStage: number; // 1-based
  bestStarsByStage: Record<number, number>;
  totalClears: number;
}

interface KidGameSaveData {
  totalStars: number;
  bestStreak: number;
  levels: Record<GameLevelId, LevelProgress>;
}

interface RunnerRenderState {
  phase: RunnerPhase;
  heroY: number;
  heroTiltDeg: number;
  heroBackOffset: number;
  runCycle: number;
  rockX: number;
  rockYOffset: number;
  rockAngle: number;
  groundScroll: number;
  jumpProgress: number;
  bumpProgress: number;
}

interface GuitarKidsGameProps {
  micActive: boolean;
  micError: string | null;
  micPermission: 'prompt' | 'granted' | 'denied' | 'unsupported';
  latestPitch: PitchReading | null;
  onStartMic: () => Promise<boolean>;
  onStopMic: () => void;
  onRegisterMicHandler: (handler: ((reading: PitchReading) => void) | null) => void;
  onBackToPractice: () => void;
}

const SAVE_KEY = 'corda-note-kid-game-v1';

const DEFAULT_SAVE: KidGameSaveData = {
  totalStars: 0,
  bestStreak: 0,
  levels: {
    1: { unlockedStage: 1, bestStarsByStage: {}, totalClears: 0 },
    2: { unlockedStage: 1, bestStarsByStage: {}, totalClears: 0 },
    3: { unlockedStage: 1, bestStarsByStage: {}, totalClears: 0 },
  },
};

function loadSaveData(): KidGameSaveData {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return DEFAULT_SAVE;
    const parsed = JSON.parse(raw) as Partial<KidGameSaveData>;
    return {
      totalStars: typeof parsed.totalStars === 'number' ? parsed.totalStars : 0,
      bestStreak: typeof parsed.bestStreak === 'number' ? parsed.bestStreak : 0,
      levels: {
        1: { ...DEFAULT_SAVE.levels[1], ...(parsed.levels?.[1] ?? {}) },
        2: { ...DEFAULT_SAVE.levels[2], ...(parsed.levels?.[2] ?? {}) },
        3: { ...DEFAULT_SAVE.levels[3], ...(parsed.levels?.[3] ?? {}) },
      },
    };
  } catch {
    return DEFAULT_SAVE;
  }
}

const SOLFEGE_BY_PC: Record<number, string> = {
  0: 'Do',
  1: 'Di',
  2: 'Re',
  3: 'Ri',
  4: 'Mi',
  5: 'Fa',
  6: 'Fi',
  7: 'Sol',
  8: 'Si',
  9: 'La',
  10: 'Li',
  11: 'Ti',
};

const LEVEL_STAGES: Record<GameLevelId, StageDefinition[]> = {
  1: [
    {
      stage: 1,
      title: 'Outer Strings',
      description: 'Pluck String 6 (Low E) or String 1 (High e)',
      strings: [6, 1],
      frets: [0],
      roundLength: 5,
      rockSpeed: 74,
    },
    {
      stage: 2,
      title: 'Three Strings',
      description: 'Open Strings 6 (E), 5 (A), and 1 (e)',
      strings: [6, 5, 1],
      frets: [0],
      roundLength: 6,
      rockSpeed: 80,
    },
    {
      stage: 3,
      title: 'Four Strings',
      description: 'Open Strings 6 (E), 5 (A), 2 (B), and 1 (e)',
      strings: [6, 5, 2, 1],
      frets: [0],
      roundLength: 6,
      rockSpeed: 86,
    },
    {
      stage: 4,
      title: 'All 6 Strings',
      description: 'Every open string from 6 (Low E) to 1 (High e)',
      strings: [6, 5, 4, 3, 2, 1],
      frets: [0],
      roundLength: 8,
      rockSpeed: 92,
    },
  ],
  2: [
    {
      stage: 1,
      title: '2 Leftmost Options',
      description: 'String 1: Open (E) vs Fret 1 (F)',
      strings: [1],
      frets: [0, 1],
      roundLength: 5,
      rockSpeed: 72,
    },
    {
      stage: 2,
      title: '3 Leftmost Options',
      description: 'String 1: Open (E) through Fret 2 (F#)',
      strings: [1],
      frets: [0, 1, 2],
      roundLength: 6,
      rockSpeed: 78,
    },
    {
      stage: 3,
      title: '4 Leftmost Options',
      description: 'String 1: Open (E) through Fret 3 (G)',
      strings: [1],
      frets: [0, 1, 2, 3],
      roundLength: 7,
      rockSpeed: 84,
    },
    {
      stage: 4,
      title: '5 Leftmost Options',
      description: 'String 1: Open (E) through Fret 4 (G#)',
      strings: [1],
      frets: [0, 1, 2, 3, 4],
      roundLength: 8,
      rockSpeed: 90,
    },
    {
      stage: 5,
      title: 'All First-Position Frets',
      description: 'String 1: Open (E) through Fret 5 (A)',
      strings: [1],
      frets: [0, 1, 2, 3, 4, 5],
      roundLength: 8,
      rockSpeed: 96,
    },
  ],
  3: [
    {
      stage: 1,
      title: '2 Bottom Strings · First Frets',
      description: 'Strings 6 & 5 (E, A) · Open & Fret 1',
      strings: [6, 5],
      frets: [0, 1],
      roundLength: 5,
      rockSpeed: 70,
    },
    {
      stage: 2,
      title: 'Rising to String 4',
      description: 'Strings 6, 5 & 4 · Frets 0–2',
      strings: [6, 5, 4],
      frets: [0, 1, 2],
      roundLength: 6,
      rockSpeed: 76,
    },
    {
      stage: 3,
      title: 'Rising to String 3',
      description: 'Strings 6, 5, 4 & 3 · Frets 0–3',
      strings: [6, 5, 4, 3],
      frets: [0, 1, 2, 3],
      roundLength: 7,
      rockSpeed: 82,
    },
    {
      stage: 4,
      title: 'Rising to String 2',
      description: 'Strings 6, 5, 4, 3 & 2 · Frets 0–3',
      strings: [6, 5, 4, 3, 2],
      frets: [0, 1, 2, 3],
      roundLength: 8,
      rockSpeed: 88,
    },
    {
      stage: 5,
      title: 'All 6 Strings · First Frets',
      description: 'All 6 strings (6 → 1) · Frets 0–3',
      strings: [6, 5, 4, 3, 2, 1],
      frets: [0, 1, 2, 3],
      roundLength: 9,
      rockSpeed: 94,
    },
  ],
};

const LEVEL_META: Record<
  GameLevelId,
  { name: string; subtitle: string; goalSummary: string; badge: string }
> = {
  1: {
    name: 'Level 1 · String Finder',
    subtitle: 'Pluck the right guitar string',
    goalSummary: 'Starts with 2 open strings (6 & 1) and unlocks all 6 strings as you jump over rocks.',
    badge: 'Open Strings',
  },
  2: {
    name: 'Level 2 · First String Notes',
    subtitle: 'Play notes on String 1 (leftmost frets)',
    goalSummary: 'Begins with 2 leftmost frets (Open & Fret 1) and expands to Fret 5.',
    badge: 'String 1 · 2→6 Frets',
  },
  3: {
    name: 'Level 3 · Rising Neck Climb',
    subtitle: 'First frets starting from the bottom 2 strings',
    goalSummary: 'Starts on bottom Strings 6 & 5 and rises upward to all 6 strings (frets 0–3).',
    badge: 'Strings 6–5 → All 6',
  },
};

function getFriendlyStringName(stringNum: 1 | 2 | 3 | 4 | 5 | 6): string {
  switch (stringNum) {
    case 6:
      return 'String 6 (Low E)';
    case 5:
      return 'String 5 (A)';
    case 4:
      return 'String 4 (D)';
    case 3:
      return 'String 3 (G)';
    case 2:
      return 'String 2 (B)';
    case 1:
      return 'String 1 (High e)';
  }
}

function makeChallenge(
  level: GameLevelId,
  stageDef: StageDefinition,
  prevKey?: string
): GameChallenge {
  const pool: Array<{ stringNumber: 1 | 2 | 3 | 4 | 5 | 6; fret: number }> = [];
  for (const s of stageDef.strings) {
    for (const f of stageDef.frets) {
      pool.push({ stringNumber: s, fret: f });
    }
  }
  const candidates =
    pool.length > 1 && prevKey
      ? pool.filter((p) => `${p.stringNumber}-${p.fret}` !== prevKey)
      : pool;
  const pick = candidates[Math.floor(Math.random() * candidates.length)];

  const strInfo = GUITAR_STRINGS.find((gs) => gs.stringNumber === pick.stringNumber)!;
  const soundingMidi = strInfo.openMidi + pick.fret;
  const noteFull = midiToNoteLabel(soundingMidi);
  const noteShort = noteFull.replace(/\d+$/, '').replace('#', '♯');
  const pc = ((soundingMidi % 12) + 12) % 12;
  const solfege = SOLFEGE_BY_PC[pc] ?? '';
  const stringLabel = getFriendlyStringName(pick.stringNumber);

  let promptTitle = '';
  let promptSubtitle = '';
  if (level === 1) {
    promptTitle = `Pluck ${stringLabel} to Jump!`;
    promptSubtitle = `Open string · Note ${noteShort} (${solfege})`;
  } else if (level === 2) {
    promptTitle = `Play ${noteShort} (${solfege}) on String 1 to Jump!`;
    promptSubtitle = `Press from ${stageDef.frets.length} leftmost spots on High e`;
  } else {
    promptTitle = `Play ${noteShort} (${solfege}) on ${stringLabel} to Jump!`;
    promptSubtitle = `First frets (0–${Math.max(...stageDef.frets)}) · Watch the rolling rock`;
  }

  return {
    id: `ch-${level}-${stageDef.stage}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    stringNumber: pick.stringNumber,
    fret: pick.fret,
    soundingMidi,
    noteShort,
    solfege,
    stringLabel,
    promptTitle,
    promptSubtitle,
  };
}

// Runner Arena constants (SVG coordinate space)
const ARENA_W = 860;
const ARENA_H = 224;
const GROUND_Y = 176;
const HERO_X = 166;
const ROCK_R = 27;
const ROCK_START_X = 812;
const ROCK_COLLISION_X = HERO_X + ROCK_R + 18;
const JUMP_DURATION_SEC = 0.88;
const JUMP_PEAK_HEIGHT = 112;
const BUMP_RECOVERY_SEC = 1.05;
const MAX_HEARTS = 3;

// Fretboard Guide constants
const FRET_COUNT = 5;
const BOARD_W = 860;
const BOARD_H = 236;
const NUT_X = 132;
const BOARD_END_X = 824;
const BOARD_WIDTH = BOARD_END_X - NUT_X;
const FRET_WIDTH = BOARD_WIDTH / FRET_COUNT;
const TOP_STRING_Y = 38;
const STRING_GAP = 31;
const BOTTOM_STRING_Y = TOP_STRING_Y + STRING_GAP * 5;

const INITIAL_RUNNER: RunnerRenderState = {
  phase: 'WAITING_MIC',
  heroY: 0,
  heroTiltDeg: 0,
  heroBackOffset: 0,
  runCycle: 0,
  rockX: ROCK_START_X,
  rockYOffset: 0,
  rockAngle: 0,
  groundScroll: 0,
  jumpProgress: 0,
  bumpProgress: 0,
};

export const GuitarKidsGame: React.FC<GuitarKidsGameProps> = ({
  micActive,
  micError,
  micPermission,
  latestPitch,
  onStartMic,
  onStopMic,
  onRegisterMicHandler,
  onBackToPractice,
}) => {
  const [saveData, setSaveData] = useState<KidGameSaveData>(loadSaveData);
  const [screen, setScreen] = useState<GameScreenState>('TITLE_MENU');
  const [activeLevel, setActiveLevel] = useState<GameLevelId>(1);
  const [activeStageNum, setActiveStageNum] = useState<number>(1);
  const [currentChallenge, setCurrentChallenge] = useState<GameChallenge | null>(null);
  const [clearedCount, setClearedCount] = useState<number>(0);
  const [hearts, setHearts] = useState<number>(MAX_HEARTS);
  const [bumpsCount, setBumpsCount] = useState<number>(0);
  const [streak, setStreak] = useState<number>(0);
  const [showHint, setShowHint] = useState<boolean>(false);
  const [justUnlockedStage, setJustUnlockedStage] = useState<number | null>(null);
  const [roundStars, setRoundStars] = useState<number>(0);
  const [awaitingMic, setAwaitingMic] = useState<boolean>(false);
  const [allowTapPractice, setAllowTapPractice] = useState<boolean>(false);
  const [speedScale, setSpeedScale] = useState<'gentle' | 'normal'>('gentle');
  const [runner, setRunner] = useState<RunnerRenderState>(INITIAL_RUNNER);
  const [feedbackBanner, setFeedbackBanner] = useState<{
    kind: 'ready' | 'correct' | 'miss' | 'hearing';
    message: string;
    pressedPos?: { stringNumber: number; fret: number };
  }>({
    kind: 'ready',
    message: 'Play the note on your real guitar before the rolling rock reaches you!',
  });

  // Simulation refs for deterministic 60fps runner loop
  const simRef = useRef<{
    phase: RunnerPhase;
    rockX: number;
    rockAngle: number;
    rockSpeed: number;
    jumpTimer: number;
    jumpStartRockX: number;
    bumpTimer: number;
    runCycle: number;
    groundScroll: number;
  }>({
    phase: 'WAITING_MIC',
    rockX: ROCK_START_X,
    rockAngle: 0,
    rockSpeed: 74,
    jumpTimer: 0,
    jumpStartRockX: ROCK_START_X,
    bumpTimer: 0,
    runCycle: 0,
    groundScroll: 0,
  });

  const screenRef = useRef(screen);
  const activeLevelRef = useRef(activeLevel);
  const activeStageNumRef = useRef(activeStageNum);
  const clearedCountRef = useRef(clearedCount);
  const heartsRef = useRef(hearts);
  const bumpsCountRef = useRef(bumpsCount);
  const streakRef = useRef(streak);
  const currentChallengeRef = useRef(currentChallenge);
  const awaitingMicRef = useRef(awaitingMic);
  const micActiveRef = useRef(micActive);
  const allowTapPracticeRef = useRef(allowTapPractice);
  const speedScaleRef = useRef(speedScale);

  const micHoldRef = useRef<{ midi: number; startedAt: number } | null>(null);
  const wrongNoteReportAtRef = useRef<number>(0);
  const micCooldownUntilRef = useRef<number>(0);

  useEffect(() => {
    screenRef.current = screen;
  }, [screen]);
  useEffect(() => {
    activeLevelRef.current = activeLevel;
  }, [activeLevel]);
  useEffect(() => {
    activeStageNumRef.current = activeStageNum;
  }, [activeStageNum]);
  useEffect(() => {
    clearedCountRef.current = clearedCount;
  }, [clearedCount]);
  useEffect(() => {
    heartsRef.current = hearts;
  }, [hearts]);
  useEffect(() => {
    bumpsCountRef.current = bumpsCount;
  }, [bumpsCount]);
  useEffect(() => {
    streakRef.current = streak;
  }, [streak]);
  useEffect(() => {
    currentChallengeRef.current = currentChallenge;
  }, [currentChallenge]);
  useEffect(() => {
    awaitingMicRef.current = awaitingMic;
  }, [awaitingMic]);
  useEffect(() => {
    micActiveRef.current = micActive;
  }, [micActive]);
  useEffect(() => {
    allowTapPracticeRef.current = allowTapPractice;
  }, [allowTapPractice]);
  useEffect(() => {
    speedScaleRef.current = speedScale;
  }, [speedScale]);

  const stageList = LEVEL_STAGES[activeLevel];
  const activeStageDef = useMemo(
    () => stageList.find((s) => s.stage === activeStageNum) ?? stageList[0],
    [stageList, activeStageNum]
  );

  useEffect(() => {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(saveData));
    } catch {
      // ignore storage errors
    }
  }, [saveData]);

  useEffect(() => {
    return () => {
      onRegisterMicHandler(null);
    };
  }, [onRegisterMicHandler]);

  const spawnRockForChallenge = useCallback(
    (level: GameLevelId, stageNum: number, prevKey?: string, waitForMic = false) => {
      const defs = LEVEL_STAGES[level];
      const def = defs.find((d) => d.stage === stageNum) ?? defs[0];
      const nextChallenge = makeChallenge(level, def, prevKey);
      const speedMul = speedScaleRef.current === 'gentle' ? 0.84 : 1.08;
      const nextPhase: RunnerPhase = waitForMic ? 'WAITING_MIC' : 'APPROACHING';

      simRef.current.phase = nextPhase;
      simRef.current.rockX = ROCK_START_X;
      simRef.current.rockAngle = 0;
      simRef.current.rockSpeed = def.rockSpeed * speedMul;
      simRef.current.jumpTimer = 0;
      simRef.current.bumpTimer = 0;

      currentChallengeRef.current = nextChallenge;
      setCurrentChallenge(nextChallenge);
      setShowHint(false);
      setRunner((r) => ({
        ...r,
        phase: nextPhase,
        heroY: 0,
        heroTiltDeg: 0,
        heroBackOffset: 0,
        rockX: ROCK_START_X,
        rockYOffset: 0,
        rockAngle: 0,
        jumpProgress: 0,
        bumpProgress: 0,
      }));
      return nextChallenge;
    },
    []
  );

  const startStageRound = useCallback(
    async (level: GameLevelId, stageNum: number) => {
      const defs = LEVEL_STAGES[level];
      const def = defs.find((d) => d.stage === stageNum) ?? defs[0];

      setActiveLevel(level);
      activeLevelRef.current = level;
      setActiveStageNum(def.stage);
      activeStageNumRef.current = def.stage;
      setClearedCount(0);
      clearedCountRef.current = 0;
      setHearts(MAX_HEARTS);
      heartsRef.current = MAX_HEARTS;
      setBumpsCount(0);
      bumpsCountRef.current = 0;
      setStreak(0);
      streakRef.current = 0;
      setJustUnlockedStage(null);
      micHoldRef.current = null;
      micCooldownUntilRef.current = performance.now() + 250;

      const needsMicStart =
        !micActiveRef.current &&
        micPermission !== 'denied' &&
        micPermission !== 'unsupported';

      const firstChallenge = spawnRockForChallenge(level, def.stage, undefined, needsMicStart);
      setScreen('PLAYING');
      screenRef.current = 'PLAYING';

      if (needsMicStart) {
        setAwaitingMic(true);
        awaitingMicRef.current = true;
        setFeedbackBanner({
          kind: 'ready',
          message: 'Allow microphone access so your real guitar makes the runner jump!',
        });
        const ok = await onStartMic();
        setAwaitingMic(false);
        awaitingMicRef.current = false;

        if (screenRef.current === 'PLAYING') {
          if (ok) {
            simRef.current.phase = 'APPROACHING';
            setFeedbackBanner({
              kind: 'ready',
              message: 'Real guitar mic active! Play the note on the rock to jump over it!',
            });
            guitarSynth.playMidi(firstChallenge.soundingMidi, 0.9, 0.2);
          } else {
            // Mic failed/denied — hold rock until user enables mic or switches to tap fallback
            simRef.current.phase = 'WAITING_MIC';
            setAllowTapPractice(true);
            setFeedbackBanner({
              kind: 'miss',
              message:
                'Microphone blocked. Fix mic permission above to play with a real guitar, or tap the neck below to practice.',
            });
          }
        }
      } else {
        if (!micActiveRef.current && (micPermission === 'denied' || micPermission === 'unsupported')) {
          setAllowTapPractice(true);
          simRef.current.phase = 'APPROACHING';
          setFeedbackBanner({
            kind: 'ready',
            message: 'Mic unavailable — tap the matching spot on the neck to jump over the rock!',
          });
        } else {
          simRef.current.phase = 'APPROACHING';
          setFeedbackBanner({
            kind: 'ready',
            message: 'Real guitar mic active! Play the note on the rock to jump over it!',
          });
        }
        window.setTimeout(() => guitarSynth.playMidi(firstChallenge.soundingMidi, 0.9, 0.2), 120);
      }
    },
    [micPermission, onStartMic, spawnRockForChallenge]
  );

  const completeStageVictory = useCallback((finalBumps: number, finalStreak: number) => {
    const lvl = activeLevelRef.current;
    const stg = activeStageNumRef.current;
    const stars = finalBumps === 0 ? 3 : finalBumps === 1 ? 2 : 1;
    setRoundStars(stars);

    let unlockedNext: number | null = null;
    setSaveData((prev) => {
      const curLevel = prev.levels[lvl];
      const prevBest = curLevel.bestStarsByStage[stg] ?? 0;
      const starDelta = Math.max(0, stars - prevBest);
      const maxStage = LEVEL_STAGES[lvl].length;
      const nextUnlocked = Math.min(maxStage, Math.max(curLevel.unlockedStage, stg + 1));
      if (nextUnlocked > curLevel.unlockedStage) {
        unlockedNext = nextUnlocked;
      }
      return {
        totalStars: prev.totalStars + starDelta,
        bestStreak: Math.max(prev.bestStreak, finalStreak),
        levels: {
          ...prev.levels,
          [lvl]: {
            unlockedStage: nextUnlocked,
            bestStarsByStage: {
              ...curLevel.bestStarsByStage,
              [stg]: Math.max(prevBest, stars),
            },
            totalClears: curLevel.totalClears + 1,
          },
        },
      };
    });

    setJustUnlockedStage(unlockedNext);
    guitarSynth.playCelebrationChime();
    setScreen('ROUND_SUMMARY');
    screenRef.current = 'ROUND_SUMMARY';
  }, []);

  const triggerJump = useCallback((pressedPos?: { stringNumber: number; fret: number }) => {
    const ch = currentChallengeRef.current;
    if (!ch || screenRef.current !== 'PLAYING' || simRef.current.phase !== 'APPROACHING') return;

    micCooldownUntilRef.current = performance.now() + 650;
    micHoldRef.current = null;

    simRef.current.phase = 'JUMPING';
    simRef.current.jumpTimer = 0;
    simRef.current.jumpStartRockX = simRef.current.rockX;

    guitarSynth.playMatchedChime();
    guitarSynth.playJumpWhoosh();

    const nextStreak = streakRef.current + 1;
    streakRef.current = nextStreak;
    setStreak(nextStreak);
    setSaveData((prev) => ({
      ...prev,
      bestStreak: Math.max(prev.bestStreak, nextStreak),
    }));

    setFeedbackBanner({
      kind: 'correct',
      message: `Nice! Played ${ch.noteShort} (${ch.solfege}) — Jumping over the rock!`,
      pressedPos: pressedPos ?? { stringNumber: ch.stringNumber, fret: ch.fret },
    });
  }, []);

  const handleHearChallenge = useCallback(() => {
    if (!currentChallenge) return;
    guitarSynth.playMidi(currentChallenge.soundingMidi, 1.2, 0.28);
  }, [currentChallenge]);

  // 60fps Runner Animation & Collision Loop
  useEffect(() => {
    if (screen !== 'PLAYING') return;

    let rafId = 0;
    let lastTs = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;

      const sim = simRef.current;
      const lvl = activeLevelRef.current;
      const stg = activeStageNumRef.current;
      const stageDef = LEVEL_STAGES[lvl].find((d) => d.stage === stg) ?? LEVEL_STAGES[lvl][0];

      // Auto-unpause if mic starts while waiting
      if (sim.phase === 'WAITING_MIC' && (micActiveRef.current || allowTapPracticeRef.current) && !awaitingMicRef.current) {
        sim.phase = 'APPROACHING';
      }

      if (sim.phase === 'WAITING_MIC') {
        // Gentle idle bounce at start gate while mic connects
        sim.runCycle += dt * 4;
        setRunner({
          phase: 'WAITING_MIC',
          heroY: Math.abs(Math.sin(sim.runCycle)) * 3,
          heroTiltDeg: 0,
          heroBackOffset: 0,
          runCycle: sim.runCycle,
          rockX: sim.rockX,
          rockYOffset: 0,
          rockAngle: sim.rockAngle,
          groundScroll: sim.groundScroll,
          jumpProgress: 0,
          bumpProgress: 0,
        });
      } else if (sim.phase === 'APPROACHING') {
        const dx = sim.rockSpeed * dt;
        sim.rockX -= dx;
        sim.rockAngle -= (dx / ROCK_R) * (180 / Math.PI);
        sim.runCycle += dt * 11;
        sim.groundScroll = (sim.groundScroll + sim.rockSpeed * dt * 1.1) % 120;

        // Check collision with hero figure
        if (sim.rockX <= ROCK_COLLISION_X) {
          sim.phase = 'BUMPED';
          sim.bumpTimer = 0;
          guitarSynth.playRockBump();

          const nextHearts = Math.max(0, heartsRef.current - 1);
          heartsRef.current = nextHearts;
          setHearts(nextHearts);

          const nextBumps = bumpsCountRef.current + 1;
          bumpsCountRef.current = nextBumps;
          setBumpsCount(nextBumps);

          streakRef.current = 0;
          setStreak(0);

          const ch = currentChallengeRef.current;
          setFeedbackBanner({
            kind: 'miss',
            message: ch
              ? `Bumped the rock! Target was ${ch.noteShort} (${ch.stringLabel}${ch.fret === 0 ? ', Open' : `, Fret ${ch.fret}`}).`
              : 'Bumped the rock! Get ready for the next one!',
          });
        }

        setRunner({
          phase: sim.phase,
          heroY: Math.abs(Math.sin(sim.runCycle)) * 4,
          heroTiltDeg: Math.sin(sim.runCycle) * 3,
          heroBackOffset: 0,
          runCycle: sim.runCycle,
          rockX: sim.rockX,
          rockYOffset: 0,
          rockAngle: sim.rockAngle,
          groundScroll: sim.groundScroll,
          jumpProgress: 0,
          bumpProgress: 0,
        });
      } else if (sim.phase === 'JUMPING') {
        sim.jumpTimer += dt;
        const t = Math.min(1, sim.jumpTimer / JUMP_DURATION_SEC);
        // Parabolic jump arc cleanly above the rock
        const heroY = JUMP_PEAK_HEIGHT * 4 * t * (1 - t);
        const heroTiltDeg = -14 * Math.sin(t * Math.PI);

        // Smoothly sweep the rock directly underneath the hero at apex (t = 0.5)
        // so whether the player answered early or right before impact, the hero clears right over it!
        const targetExitX = Math.min(HERO_X - 135, sim.jumpStartRockX - 360);
        const prevRockX = sim.rockX;
        const easedT = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        sim.rockX = sim.jumpStartRockX + (targetExitX - sim.jumpStartRockX) * easedT;
        const dx = prevRockX - sim.rockX;
        sim.rockAngle -= (dx / ROCK_R) * (180 / Math.PI);
        sim.groundScroll = (sim.groundScroll + Math.max(90, dx / dt) * dt) % 120;

        setRunner({
          phase: 'JUMPING',
          heroY,
          heroTiltDeg,
          heroBackOffset: 0,
          runCycle: sim.runCycle,
          rockX: sim.rockX,
          rockYOffset: 0,
          rockAngle: sim.rockAngle,
          groundScroll: sim.groundScroll,
          jumpProgress: t,
          bumpProgress: 0,
        });

        if (t >= 1) {
          const nextCleared = clearedCountRef.current + 1;
          clearedCountRef.current = nextCleared;
          setClearedCount(nextCleared);

          if (nextCleared >= stageDef.roundLength) {
            completeStageVictory(bumpsCountRef.current, streakRef.current);
            return;
          }

          const prevCh = currentChallengeRef.current;
          const prevKey = prevCh ? `${prevCh.stringNumber}-${prevCh.fret}` : undefined;
          const nextCh = spawnRockForChallenge(lvl, stg, prevKey, false);
          setFeedbackBanner({
            kind: 'ready',
            message: `Cleared! Next rock: play ${nextCh.noteShort} (${nextCh.solfege}) on ${nextCh.stringLabel}!`,
          });
        }
      } else if (sim.phase === 'BUMPED') {
        sim.bumpTimer += dt;
        const t = Math.min(1, sim.bumpTimer / BUMP_RECOVERY_SEC);
        // Hero stumbles backward slightly and rock bounces past
        const heroBackOffset = -22 * Math.sin(t * Math.PI);
        const heroY = 18 * Math.sin(t * Math.PI);
        const heroTiltDeg = -22 * Math.sin(t * Math.PI);
        sim.rockX -= 130 * dt;
        sim.rockAngle -= ((130 * dt) / ROCK_R) * (180 / Math.PI);
        const rockYOffset = Math.abs(Math.sin(t * Math.PI * 2.2)) * 20 * (1 - t);

        setRunner({
          phase: 'BUMPED',
          heroY,
          heroTiltDeg,
          heroBackOffset,
          runCycle: sim.runCycle,
          rockX: sim.rockX,
          rockYOffset,
          rockAngle: sim.rockAngle,
          groundScroll: sim.groundScroll,
          jumpProgress: 0,
          bumpProgress: t,
        });

        if (t >= 1) {
          if (heartsRef.current <= 0) {
            setScreen('GAME_OVER');
            screenRef.current = 'GAME_OVER';
            return;
          }
          const prevCh = currentChallengeRef.current;
          const prevKey = prevCh ? `${prevCh.stringNumber}-${prevCh.fret}` : undefined;
          const nextCh = spawnRockForChallenge(lvl, stg, prevKey, false);
          setFeedbackBanner({
            kind: 'ready',
            message: `Watch out! Play ${nextCh.noteShort} (${nextCh.solfege}) before this rock reaches you!`,
          });
        }
      }

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [screen, completeStageVictory, spawnRockForChallenge]);

  // Handle note attempt (real guitar mic or optional tap fallback)
  const handlePlayerAttempt = useCallback(
    (
      soundingMidi: number,
      stringNumber: 1 | 2 | 3 | 4 | 5 | 6,
      fret: number,
      fromMic = false
    ) => {
      const ch = currentChallengeRef.current;
      if (screenRef.current !== 'PLAYING' || !ch) return;

      // Always allow auditioning how a string/fret sounds when tapped on the guide neck
      if (!fromMic) {
        guitarSynth.playMidi(soundingMidi, 1.05, 0.25);
        // When real guitar mic is running (and tap fallback isn't forced), tapping the diagram
        // acts as a helpful audio preview rather than cheating the real-guitar jump!
        if (micActiveRef.current && !allowTapPracticeRef.current) {
          setFeedbackBanner({
            kind: 'hearing',
            message: `Previewed ${midiToNoteLabel(soundingMidi).replace(/\d+$/, '').replace('#', '♯')} — now pluck it on your real guitar to jump!`,
            pressedPos: { stringNumber, fret },
          });
          return;
        }
      }

      if (simRef.current.phase !== 'APPROACHING') return;

      let isMatch = false;
      if (fromMic) {
        // Exact sounding MIDI match (plus optional 2nd-harmonic E3 grace for Low E2 on Level 1 open strings)
        const isLevel1LowEHarmonic =
          activeLevelRef.current === 1 && ch.stringNumber === 6 && soundingMidi === 52;
        isMatch = soundingMidi === ch.soundingMidi || isLevel1LowEHarmonic;
      } else if (activeLevelRef.current === 1) {
        isMatch = stringNumber === ch.stringNumber;
      } else {
        isMatch = stringNumber === ch.stringNumber && fret === ch.fret;
      }

      if (isMatch) {
        triggerJump({ stringNumber, fret });
      } else {
        const now = performance.now();
        if (!fromMic || now - wrongNoteReportAtRef.current > 700) {
          wrongNoteReportAtRef.current = now;
          if (!fromMic) {
            guitarSynth.playGentleMiss();
          }
          const playedNote = midiToNoteLabel(soundingMidi).replace(/\d+$/, '').replace('#', '♯');
          setFeedbackBanner({
            kind: 'hearing',
            message: fromMic
              ? `Heard ${playedNote} — keep trying! Play ${ch.noteShort} on ${ch.stringLabel} before the rock hits!`
              : `That spot is ${playedNote}. Find ${ch.noteShort} on ${ch.stringLabel}!`,
            pressedPos: fromMic ? undefined : { stringNumber, fret },
          });
        }
      }
    },
    [triggerJump]
  );

  // Subscribe to real guitar microphone readings during PLAYING
  useEffect(() => {
    if (screen !== 'PLAYING') {
      onRegisterMicHandler(null);
      return;
    }

    onRegisterMicHandler((reading: PitchReading) => {
      const ch = currentChallengeRef.current;
      if (!ch || simRef.current.phase !== 'APPROACHING') return;
      const now = performance.now();
      if (now < micCooldownUntilRef.current) return;

      // Require brief steady pitch (~75ms) to filter out string-pick transients
      if (!micHoldRef.current || micHoldRef.current.midi !== reading.midi) {
        micHoldRef.current = { midi: reading.midi, startedAt: now };
        return;
      }
      if (now - micHoldRef.current.startedAt < 75) return;

      handlePlayerAttempt(reading.midi, ch.stringNumber, ch.fret, true);
    });

    return () => onRegisterMicHandler(null);
  }, [screen, onRegisterMicHandler, handlePlayerAttempt]);

  const fretCenterX = (fret: number) => {
    if (fret === 0) return NUT_X - 38;
    return NUT_X + (fret - 0.5) * FRET_WIDTH;
  };

  const handleToggleMicInGame = useCallback(async () => {
    if (micActive) {
      onStopMic();
    } else {
      setAwaitingMic(true);
      const ok = await onStartMic();
      setAwaitingMic(false);
      if (ok && simRef.current.phase === 'WAITING_MIC') {
        simRef.current.phase = 'APPROACHING';
        setAllowTapPractice(false);
      }
    }
  }, [micActive, onStartMic, onStopMic]);

  // ---------------------------------------------------------------------------
  // SCREEN 1: TITLE_MENU (Level & Stage Picker)
  // ---------------------------------------------------------------------------
  if (screen === 'TITLE_MENU') {
    const maxPossibleStars =
      (LEVEL_STAGES[1].length + LEVEL_STAGES[2].length + LEVEL_STAGES[3].length) * 3;

    return (
      <section className="space-y-6" aria-label="Guitar Jump Adventure">
        {/* Hero / Intro */}
        <div className="bg-white border border-[#E5E2DC] rounded-2xl p-5 sm:p-7 shadow-[0_1px_2px_rgba(28,25,23,0.04)]">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#57534E]">
                <span className="font-semibold text-[#0F6B4E]">Real Guitar Runner</span>
                <span aria-hidden="true">·</span>
                <span>Microphone Pitch Adventure</span>
              </div>
              <h1 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight text-[#1C1917] [text-wrap:balance]">
                Guitar Rock Jumper
              </h1>
              <p className="text-sm sm:text-base text-[#57534E] leading-relaxed">
                Grab your real guitar! A rock rolls toward your guitarist—play the note shown on the rock before it reaches you so your character leaps right over it!
              </p>
            </div>

            {/* Clean tabular score summary */}
            <div className="flex flex-wrap items-center gap-6 pt-2 md:pt-0 text-sm">
              <div>
                <div className="text-xs text-[#78716C]">Stars earned</div>
                <div className="font-serif text-2xl font-semibold text-[#1C1917] tabular-nums flex items-center gap-1.5">
                  <Star className="w-5 h-5 fill-[#D97706] text-[#D97706]" />
                  {saveData.totalStars} / {maxPossibleStars}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#78716C]">Best streak</div>
                <div className="font-serif text-2xl font-semibold text-[#1C1917] tabular-nums flex items-center gap-1.5">
                  <Flame className="w-5 h-5 text-[#C2410C]" />
                  {saveData.bestStreak}
                </div>
              </div>
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-[#EFECE6] flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#57534E]">
              <Mic className="w-4 h-4 text-[#0F6B4E]" />
              <span>
                Your browser will turn on the microphone automatically when you press Play so you can use a real acoustic or classical guitar.
              </span>
            </div>
            <div className="inline-flex items-center p-0.5 bg-[#ECEAE4] rounded-lg shrink-0">
              <button
                type="button"
                onClick={() => setSpeedScale('gentle')}
                className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  speedScale === 'gentle'
                    ? 'bg-white text-[#1C1917] shadow-sm'
                    : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                Gentle Rock Speed
              </button>
              <button
                type="button"
                onClick={() => setSpeedScale('normal')}
                className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  speedScale === 'normal'
                    ? 'bg-white text-[#1C1917] shadow-sm'
                    : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                Fast Rock Speed
              </button>
            </div>
          </div>
        </div>

        {/* 3 Progressive Levels Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-stretch">
          {([1, 2, 3] as GameLevelId[]).map((lvlId) => {
            const meta = LEVEL_META[lvlId];
            const stages = LEVEL_STAGES[lvlId];
            const prog = saveData.levels[lvlId];
            const earnedInLevel = Object.values(prog.bestStarsByStage).reduce(
              (a, b) => a + b,
              0
            );

            return (
              <div
                key={lvlId}
                className="bg-white border border-[#E5E2DC] rounded-2xl p-5 flex flex-col justify-between gap-5 shadow-[0_1px_2px_rgba(28,25,23,0.04)]"
              >
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs text-[#57534E]">
                      <span className="font-medium text-[#0F6B4E]">{meta.badge}</span>
                      <span className="font-mono tabular-nums">
                        {earnedInLevel}/{stages.length * 3} ★
                      </span>
                    </div>
                    <h2 className="font-serif text-xl font-semibold text-[#1C1917]">
                      {meta.name}
                    </h2>
                    <p className="text-sm font-medium text-[#44403C]">{meta.subtitle}</p>
                    <p className="text-xs text-[#78716C] leading-relaxed">{meta.goalSummary}</p>
                  </div>

                  {/* Stage progression list */}
                  <div className="space-y-1.5 pt-2 border-t border-[#EFECE6]">
                    <div className="text-xs font-medium text-[#78716C] mb-2">
                      Choose a stage
                    </div>
                    {stages.map((st) => {
                      const unlocked = st.stage <= prog.unlockedStage;
                      const stars = prog.bestStarsByStage[st.stage] ?? 0;
                      return (
                        <button
                          key={st.stage}
                          type="button"
                          disabled={!unlocked}
                          onClick={() => startStageRound(lvlId, st.stage)}
                          className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-left transition-colors min-h-[44px] ${
                            unlocked
                              ? 'border-[#E5E2DC] bg-[#FBFAF7] hover:border-[#0F6B4E] hover:bg-[#F3FAF7] cursor-pointer'
                              : 'border-[#EFECE6] bg-[#F8F7F4] opacity-55 cursor-not-allowed'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-[#1C1917] flex items-center gap-1.5">
                              {!unlocked && <Lock className="w-3 h-3 text-[#78716C] shrink-0" />}
                              <span>
                                Stage {st.stage}: {st.title}
                              </span>
                            </div>
                            <div className="text-[11px] text-[#78716C] truncate">
                              {st.description}
                            </div>
                          </div>
                          <div className="flex items-center gap-0.5 shrink-0">
                            {[1, 2, 3].map((n) => (
                              <Star
                                key={n}
                                className={`w-3.5 h-3.5 ${
                                  n <= stars
                                    ? 'fill-[#D97706] text-[#D97706]'
                                    : 'text-[#D6D3CD]'
                                }`}
                              />
                            ))}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => startStageRound(lvlId, prog.unlockedStage)}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0F6B4E] text-white text-sm font-semibold hover:bg-[#0B543D] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Play className="w-4 h-4 fill-current" />
                  Play Stage {prog.unlockedStage}
                </button>
              </div>
            );
          })}
        </div>

        <div className="flex justify-start">
          <button
            type="button"
            onClick={onBackToPractice}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-[#D6D3CD] bg-white text-[#1C1917] hover:bg-[#F3F1EC] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Practice
          </button>
        </div>
      </section>
    );
  }

  // ---------------------------------------------------------------------------
  // SCREEN 2: ROUND_SUMMARY (Victory / Next Stage)
  // ---------------------------------------------------------------------------
  if (screen === 'ROUND_SUMMARY') {
    const hasNextStage = activeStageNum < stageList.length;

    return (
      <section className="max-w-xl mx-auto py-4" aria-label="Round Summary">
        <div className="bg-white border border-[#E5E2DC] rounded-2xl p-6 sm:p-8 text-center space-y-6 shadow-[0_1px_2px_rgba(28,25,23,0.04)]">
          <div className="space-y-2">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-[#0F6B4E]/10 text-[#0F6B4E] mx-auto">
              <Award className="w-8 h-8" />
            </div>
            <p className="text-xs font-semibold text-[#0F6B4E]">
              {LEVEL_META[activeLevel].name} · Stage {activeStageNum} Complete
            </p>
            <h2 className="font-serif text-3xl font-semibold text-[#1C1917]">
              Awesome Jumping!
            </h2>
          </div>

          <div className="flex items-center justify-center gap-3 py-2">
            {[1, 2, 3].map((n) => (
              <Star
                key={n}
                className={`w-10 h-10 transition-transform ${
                  n <= roundStars
                    ? 'fill-[#D97706] text-[#D97706] scale-105'
                    : 'text-[#E5E2DC]'
                }`}
              />
            ))}
          </div>

          {justUnlockedStage && (
            <div className="rounded-xl border border-[#B7DFCF] bg-[#F3FAF7] px-4 py-3 text-sm text-[#0F6B4E] font-medium">
              Stage {justUnlockedStage} unlocked: {stageList[justUnlockedStage - 1]?.title} (
              {stageList[justUnlockedStage - 1]?.description})!
            </div>
          )}

          <div className="grid grid-cols-3 gap-4 py-3 border-y border-[#EFECE6] text-center">
            <div>
              <div className="text-xs text-[#78716C]">Rocks jumped</div>
              <div className="font-mono text-xl font-semibold text-[#1C1917] tabular-nums">
                {clearedCount}/{activeStageDef.roundLength}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#78716C]">Rock bumps</div>
              <div className="font-mono text-xl font-semibold text-[#1C1917] tabular-nums">
                {bumpsCount}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#78716C]">Streak</div>
              <div className="font-mono text-xl font-semibold text-[#1C1917] tabular-nums">
                {streak}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            {hasNextStage && (
              <button
                type="button"
                onClick={() => startStageRound(activeLevel, activeStageNum + 1)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0F6B4E] text-white text-sm font-semibold hover:bg-[#0B543D] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Play className="w-4 h-4 fill-current" />
                Next Stage (Stage {activeStageNum + 1})
              </button>
            )}
            <button
              type="button"
              onClick={() => startStageRound(activeLevel, activeStageNum)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#D6D3CD] bg-white text-sm font-semibold text-[#1C1917] hover:bg-[#F3F1EC] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-4 h-4" />
              Play Again
            </button>
            <button
              type="button"
              onClick={() => setScreen('TITLE_MENU')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#D6D3CD] bg-white text-sm font-medium text-[#57534E] hover:text-[#1C1917] hover:bg-[#F3F1EC] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              All Levels
            </button>
          </div>
        </div>
      </section>
    );
  }

  // ---------------------------------------------------------------------------
  // SCREEN 3: GAME_OVER (Bumped 3 Rocks)
  // ---------------------------------------------------------------------------
  if (screen === 'GAME_OVER') {
    return (
      <section className="max-w-xl mx-auto py-4" aria-label="Game Over">
        <div className="bg-white border border-[#E5E2DC] rounded-2xl p-6 sm:p-8 text-center space-y-6 shadow-[0_1px_2px_rgba(28,25,23,0.04)]">
          <div className="space-y-2">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-[#FEF2F2] text-[#B91C1C] mx-auto">
              <XCircle className="w-8 h-8" />
            </div>
            <p className="text-xs font-semibold text-[#B91C1C]">
              {LEVEL_META[activeLevel].name} · Stage {activeStageNum}
            </p>
            <h2 className="font-serif text-3xl font-semibold text-[#1C1917]">
              Watch Out for Those Rocks!
            </h2>
            <p className="text-sm text-[#57534E]">
              You jumped over {clearedCount} of {activeStageDef.roundLength} rocks. Take a breath and try again!
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => startStageRound(activeLevel, activeStageNum)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0F6B4E] text-white text-sm font-semibold hover:bg-[#0B543D] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-4 h-4" />
              Try Stage Again
            </button>
            <button
              type="button"
              onClick={() => setScreen('TITLE_MENU')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#D6D3CD] bg-white text-sm font-medium text-[#57534E] hover:text-[#1C1917] hover:bg-[#F3F1EC] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              All Levels
            </button>
          </div>
        </div>
      </section>
    );
  }

  // ---------------------------------------------------------------------------
  // SCREEN 4: PLAYING / PAUSED (Rolling Rock Runner + Guitar Guide Neck)
  // ---------------------------------------------------------------------------
  const targetColor = currentChallenge ? getNoteColorByMidi(currentChallenge.soundingMidi) : '#0F6B4E';
  const heroDrawX = HERO_X + runner.heroBackOffset;
  const heroDrawY = GROUND_Y - runner.heroY;
  const rockDrawX = runner.rockX;
  const rockDrawY = GROUND_Y - ROCK_R - runner.rockYOffset;
  const legSwing = runner.phase === 'JUMPING' ? 14 : Math.sin(runner.runCycle) * 11;
  const dangerRatio = Math.max(
    0,
    Math.min(1, 1 - (rockDrawX - ROCK_COLLISION_X) / (ROCK_START_X - ROCK_COLLISION_X))
  );

  return (
    <section className="space-y-4" aria-label="Guitar Rock Jumper Active Play">
      {/* Compact Game HUD */}
      <div className="bg-white border border-[#E5E2DC] rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-[0_1px_2px_rgba(28,25,23,0.04)]">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setScreen('TITLE_MENU')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-[#D6D3CD] bg-white text-[#1C1917] hover:bg-[#F3F1EC] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            All Levels
          </button>
          <div className="text-xs sm:text-sm text-[#1C1917] flex flex-wrap items-center gap-2">
            <span className="font-semibold">{LEVEL_META[activeLevel].name}</span>
            <span aria-hidden="true" className="text-[#A8A29E]">·</span>
            <span className="text-[#57534E]">
              Stage {activeStageDef.stage}/{stageList.length}: {activeStageDef.title}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 sm:gap-4 text-xs sm:text-sm">
          {/* Hearts */}
          <div className="flex items-center gap-1" aria-label={`${hearts} of ${MAX_HEARTS} hearts`}>
            {Array.from({ length: MAX_HEARTS }, (_, idx) => (
              <Heart
                key={idx}
                className={`w-4 h-4 ${
                  idx < hearts
                    ? 'fill-[#B91C1C] text-[#B91C1C]'
                    : 'text-[#D6D3CD]'
                }`}
              />
            ))}
          </div>

          <span className="font-mono tabular-nums text-[#57534E]">
            Rocks {clearedCount}/{activeStageDef.roundLength}
          </span>

          <span className="font-mono tabular-nums font-semibold text-[#C2410C] flex items-center gap-1">
            <Flame className="w-4 h-4" />
            {streak}
          </span>

          <button
            type="button"
            onClick={() => setScreen((s) => (s === 'PAUSED' ? 'PLAYING' : 'PAUSED'))}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-[#D6D3CD] bg-white text-[#1C1917] hover:bg-[#F3F1EC] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {screen === 'PAUSED' ? (
              <>
                <Play className="w-3.5 h-3.5 fill-current" />
                Resume
              </>
            ) : (
              <>
                <Pause className="w-3.5 h-3.5" />
                Pause
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleToggleMicInGame}
            disabled={!micActive && (micPermission === 'denied' || micPermission === 'unsupported')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
              micActive
                ? 'border-[#B7DFCF] bg-[#F3FAF7] text-[#0F6B4E] hover:bg-[#E3F5ED]'
                : 'border-[#D6D3CD] bg-white text-[#1C1917] hover:bg-[#F3F1EC]'
            }`}
          >
            {micActive ? <Mic className="w-3.5 h-3.5" /> : <MicOff className="w-3.5 h-3.5" />}
            {micActive ? 'Real Guitar Mic On' : awaitingMic ? 'Connecting Mic…' : 'Turn On Mic'}
          </button>
        </div>
      </div>

      {/* Round Progress Bar */}
      <div className="h-2 w-full rounded-full bg-[#ECEAE4] overflow-hidden">
        <div
          className="h-full bg-[#0F6B4E] transition-[width] duration-200"
          style={{
            width: `${Math.round((clearedCount / activeStageDef.roundLength) * 100)}%`,
          }}
        />
      </div>

      {/* Mic Error Banner if denied or blocked */}
      {!micActive && (micError || micPermission === 'denied' || micPermission === 'unsupported') && (
        <MicPermissionBanner
          micError={micError}
          micPermission={micPermission}
          onRetryMic={handleToggleMicInGame}
          compact
        />
      )}

      {/* 2D Rolling Rock Runner Stage */}
      <div className="bg-white border border-[#E5E2DC] rounded-2xl p-4 sm:p-5 shadow-[0_1px_2px_rgba(28,25,23,0.04)] space-y-4">
        {/* Top prompt + controls strip */}
        {currentChallenge && (
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center gap-3.5">
              <div
                className="w-14 h-14 rounded-2xl flex flex-col items-center justify-center text-white shrink-0 shadow-sm"
                style={{ backgroundColor: targetColor }}
              >
                <span className="font-serif text-xl font-bold leading-none">
                  {activeLevel === 1
                    ? `S${currentChallenge.stringNumber}`
                    : currentChallenge.noteShort}
                </span>
                <span className="text-[11px] font-medium opacity-90 mt-1">
                  {activeLevel === 1 ? currentChallenge.noteShort : currentChallenge.solfege}
                </span>
              </div>

              <div className="space-y-0.5">
                <h2 className="font-serif text-xl sm:text-2xl font-semibold text-[#1C1917] [text-wrap:balance]">
                  {currentChallenge.promptTitle}
                </h2>
                <p className="text-xs sm:text-sm text-[#57534E]">
                  {currentChallenge.promptSubtitle}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleHearChallenge}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1C1917] text-white text-xs font-semibold hover:bg-[#292524] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Volume2 className="w-4 h-4" />
                Hear Note
              </button>
              <button
                type="button"
                onClick={() => setShowHint((h) => !h)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  showHint
                    ? 'border-[#1D4ED8] bg-[#F4F8FF] text-[#1E40AF]'
                    : 'border-[#D6D3CD] bg-white text-[#1C1917] hover:bg-[#F3F1EC]'
                }`}
              >
                <HelpCircle className="w-4 h-4" />
                {showHint ? 'Hide Hint' : 'Show Hint'}
              </button>
            </div>
          </div>
        )}

        {/* Animated Runner Canvas (SVG) */}
        <div className="relative rounded-xl overflow-hidden border border-[#E5E2DC] bg-[#F4EFE6]">
          <svg
            viewBox={`0 0 ${ARENA_W} ${ARENA_H}`}
            className="w-full h-auto block select-none"
            role="img"
            aria-label="Guitarist jumping over rolling rock arena"
          >
            <defs>
              <linearGradient id="kidSkyGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#EFF6F2" />
                <stop offset="100%" stopColor="#FAF6EE" />
              </linearGradient>
              <linearGradient id="kidTrailGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#C8D9C5" />
                <stop offset="32%" stopColor="#D7C8B2" />
                <stop offset="100%" stopColor="#BFA98B" />
              </linearGradient>
            </defs>

            {/* Sky */}
            <rect x={0} y={0} width={ARENA_W} height={GROUND_Y} fill="url(#kidSkyGrad)" />

            {/* Soft sun & clouds */}
            <circle cx={756} cy={46} r={22} fill="#FDE68A" opacity={0.85} />
            <g opacity={0.7} fill="#FFFFFF">
              <ellipse cx={220} cy={44} rx={36} ry={14} />
              <ellipse cx={246} cy={40} rx={22} ry={12} />
              <ellipse cx={540} cy={58} rx={42} ry={14} />
              <ellipse cx={568} cy={52} rx={24} ry={12} />
            </g>

            {/* Distant rolling meadow hills */}
            <path
              d={`M 0 ${GROUND_Y} Q 150 112 310 ${GROUND_Y} T 620 ${GROUND_Y} T ${ARENA_W} ${GROUND_Y} Z`}
              fill="#DCE9DD"
            />
            <path
              d={`M 120 ${GROUND_Y} Q 340 128 560 ${GROUND_Y} T ${ARENA_W + 60} ${GROUND_Y} Z`}
              fill="#CDE0CE"
            />

            {/* Ground & Dirt Trail */}
            <rect
              x={0}
              y={GROUND_Y}
              width={ARENA_W}
              height={ARENA_H - GROUND_Y}
              fill="url(#kidTrailGrad)"
            />
            <line
              x1={0}
              y1={GROUND_Y}
              x2={ARENA_W}
              y2={GROUND_Y}
              stroke="#84A98C"
              strokeWidth={3}
            />

            {/* Scrolling ground pebbles to sell running speed */}
            {Array.from({ length: 9 }, (_, i) => {
              const px = ((i * 120 - runner.groundScroll + ARENA_W + 120) % (ARENA_W + 120)) - 60;
              return (
                <g key={`pebble-${i}`} opacity={0.5}>
                  <ellipse cx={px} cy={GROUND_Y + 18} rx={8} ry={3} fill="#9C8971" />
                  <ellipse cx={px + 54} cy={GROUND_Y + 30} rx={5} ry={2.2} fill="#8B7760" />
                </g>
              );
            })}

            {/* Subtle warning zone highlight right in front of the hero when rock gets close */}
            {runner.phase === 'APPROACHING' && dangerRatio > 0.55 && (
              <ellipse
                cx={HERO_X + 26}
                cy={GROUND_Y + 4}
                rx={42}
                ry={6}
                fill="#DC2626"
                opacity={0.14 + (dangerRatio - 0.55) * 0.3}
              />
            )}

            {/* Hero shadow (shrinks gracefully as hero jumps higher!) */}
            <ellipse
              cx={heroDrawX}
              cy={GROUND_Y + 5}
              rx={Math.max(10, 24 - runner.heroY * 0.12)}
              ry={Math.max(2.5, 5.5 - runner.heroY * 0.025)}
              fill="#574C3F"
              opacity={Math.max(0.12, 0.35 - runner.heroY * 0.002)}
            />

            {/* Rock shadow */}
            <ellipse
              cx={rockDrawX}
              cy={GROUND_Y + 5}
              rx={Math.max(12, ROCK_R - runner.rockYOffset * 0.25)}
              ry={5}
              fill="#574C3F"
              opacity={0.32}
            />

            {/* HERO CHARACTER: Kid Guitarist */}
            <g transform={`translate(${heroDrawX}, ${heroDrawY}) rotate(${runner.heroTiltDeg})`}>
              {/* Back leg */}
              <line
                x1={-4}
                y1={-22}
                x2={-4 - legSwing * 0.85}
                y2={-2}
                stroke="#1E3A8A"
                strokeWidth={7}
                strokeLinecap="round"
              />
              {/* Front leg */}
              <line
                x1={4}
                y1={-22}
                x2={4 + legSwing * 0.85}
                y2={-2}
                stroke="#2563EB"
                strokeWidth={7}
                strokeLinecap="round"
              />
              {/* Shoes */}
              <ellipse
                cx={-4 - legSwing * 0.85 + 3}
                cy={-2}
                rx={6}
                ry={3.5}
                fill="#1C1917"
              />
              <ellipse
                cx={4 + legSwing * 0.85 + 4}
                cy={-2}
                rx={6}
                ry={3.5}
                fill="#1C1917"
              />

              {/* Torso sweater */}
              <rect
                x={-13}
                y={-52}
                width={26}
                height={32}
                rx={10}
                fill="#C2410C"
                stroke="#7C2D12"
                strokeWidth={1.5}
              />

              {/* Miniature acoustic guitar strapped across body */}
              <g transform="translate(4, -36) rotate(-22)">
                <line x1={0} y1={-4} x2={26} y2={-4} stroke="#78350F" strokeWidth={3.5} strokeLinecap="round" />
                <rect x={22} y={-7} width={7} height={6} rx={1.5} fill="#451A03" />
                <ellipse cx={-4} cy={-3} rx={11} ry={8.5} fill="#D97706" stroke="#78350F" strokeWidth={1.5} />
                <circle cx={-1} cy={-3} r={3.2} fill="#451A03" />
              </g>

              {/* Head */}
              <circle
                cx={1}
                cy={-66}
                r={15}
                fill="#FDE2C4"
                stroke="#B45309"
                strokeWidth={1.3}
              />
              {/* Cap */}
              <path
                d="M -14 -69 C -14 -83, 15 -83, 16 -69 Z"
                fill="#0F6B4E"
              />
              <path
                d="M 4 -69 L 22 -67 C 22 -64, 10 -65, 2 -66 Z"
                fill="#0B543D"
              />

              {/* Expressive face */}
              {runner.phase === 'BUMPED' ? (
                <>
                  <path d="M 3 -68 L 9 -63 M 9 -68 L 3 -63" stroke="#1C1917" strokeWidth={1.8} strokeLinecap="round" />
                  <circle cx={8} cy={-58} r={2.3} fill="#991B1B" />
                </>
              ) : runner.phase === 'JUMPING' ? (
                <>
                  <path d="M 4 -66 Q 7 -70 10 -66" fill="none" stroke="#1C1917" strokeWidth={2} strokeLinecap="round" />
                  <path d="M 4 -59 Q 8 -55 12 -59" fill="none" stroke="#1C1917" strokeWidth={1.8} strokeLinecap="round" />
                </>
              ) : (
                <>
                  <circle cx={8} cy={-65} r={2.1} fill="#1C1917" />
                  <path d="M 5 -58 Q 8.5 -56 12 -59" fill="none" stroke="#1C1917" strokeWidth={1.6} strokeLinecap="round" />
                </>
              )}
            </g>

            {/* Jump Celebration Callout */}
            {runner.phase === 'JUMPING' && runner.jumpProgress < 0.85 && (
              <g transform={`translate(${heroDrawX}, ${heroDrawY - 96})`}>
                <rect x={-38} y={-15} width={76} height={24} rx={12} fill="#0F6B4E" />
                <text
                  x={0}
                  y={1}
                  textAnchor="middle"
                  fontSize="12"
                  fontWeight="700"
                  fontFamily="Plus Jakarta Sans, sans-serif"
                  fill="#FFFFFF"
                >
                  JUMP!
                </text>
              </g>
            )}

            {/* Bumped Comic Impact Stars */}
            {runner.phase === 'BUMPED' && (
              <g transform={`translate(${heroDrawX + 18}, ${heroDrawY - 62})`}>
                <text
                  x={0}
                  y={0}
                  textAnchor="middle"
                  fontSize="14"
                  fontWeight="800"
                  fontFamily="Plus Jakarta Sans, sans-serif"
                  fill="#B91C1C"
                >
                  BONK!
                </text>
              </g>
            )}

            {/* ROLLING ROCK + TARGET NOTE SIGN */}
            {currentChallenge && rockDrawX > -60 && (
              <g>
                {/* Floating Target Note Trail Sign moving right above the rolling rock */}
                {runner.phase !== 'JUMPING' && runner.phase !== 'BUMPED' && (
                  <g transform={`translate(${rockDrawX}, ${rockDrawY - 46})`}>
                    <rect
                      x={-44}
                      y={-22}
                      width={88}
                      height={34}
                      rx={10}
                      fill="#FFFFFF"
                      stroke={targetColor}
                      strokeWidth={2.5}
                    />
                    <text
                      x={0}
                      y={-5}
                      textAnchor="middle"
                      fontSize="13.5"
                      fontWeight="800"
                      fontFamily="IBM Plex Mono, monospace"
                      fill="#1C1917"
                    >
                      {activeLevel === 1
                        ? `S${currentChallenge.stringNumber} · ${currentChallenge.noteShort}`
                        : `${currentChallenge.noteShort} (${currentChallenge.solfege})`}
                    </text>
                    <text
                      x={0}
                      y={8}
                      textAnchor="middle"
                      fontSize="9.5"
                      fontWeight="600"
                      fontFamily="Plus Jakarta Sans, sans-serif"
                      fill="#57534E"
                    >
                      {activeLevel === 1
                        ? 'Open'
                        : `S${currentChallenge.stringNumber} · ${
                            currentChallenge.fret === 0 ? 'Open' : `Fret ${currentChallenge.fret}`
                          }`}
                    </text>
                  </g>
                )}

                {/* Rotating Faceted Boulder */}
                <g transform={`translate(${rockDrawX}, ${rockDrawY}) rotate(${runner.rockAngle})`}>
                  <polygon
                    points="-26,-6 -18,-23 4,-27 23,-17 27,4 18,23 -6,26 -24,16"
                    fill="#78716C"
                    stroke="#44403C"
                    strokeWidth={2.2}
                    strokeLinejoin="round"
                  />
                  {/* Highlight stone facet */}
                  <polygon
                    points="-16,-19 3,-23 17,-14 6,-4 -12,-7"
                    fill="#A8A29E"
                    opacity={0.75}
                  />
                  {/* Dark underside facet */}
                  <polygon
                    points="-18,13 -4,22 15,19 22,4 5,9"
                    fill="#57534E"
                    opacity={0.85}
                  />
                  {/* Surface crack */}
                  <path
                    d="M -8 -4 L 2 4 L -3 14"
                    fill="none"
                    stroke="#44403C"
                    strokeWidth={1.8}
                    strokeLinecap="round"
                  />
                </g>
              </g>
            )}
          </svg>

          {/* Paused Overlay */}
          {screen === 'PAUSED' && (
            <div className="absolute inset-0 bg-[#1C1917]/45 backdrop-blur-[1px] flex items-center justify-center p-4">
              <div className="bg-white border border-[#E5E2DC] rounded-2xl px-6 py-5 text-center space-y-3 shadow-lg max-w-xs w-full">
                <h3 className="font-serif text-xl font-semibold text-[#1C1917]">Game Paused</h3>
                <p className="text-xs text-[#57534E]">
                  Get your fingers ready on your guitar, then press Resume!
                </p>
                <button
                  type="button"
                  onClick={() => setScreen('PLAYING')}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0F6B4E] text-white text-sm font-semibold hover:bg-[#0B543D] transition-colors cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" />
                  Resume Game
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Dual-coded Mic & Attempt Feedback Strip */}
        <div
          className={`flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-xl border text-xs sm:text-sm font-medium transition-colors ${
            feedbackBanner.kind === 'correct'
              ? 'bg-[#F3FAF7] border-[#B7DFCF] text-[#0F6B4E]'
              : feedbackBanner.kind === 'miss'
              ? 'bg-[#FEF6F6] border-[#F2C6C6] text-[#991B1B]'
              : feedbackBanner.kind === 'hearing'
              ? 'bg-[#F4F8FF] border-[#C7DAFA] text-[#1E40AF]'
              : 'bg-[#FBFAF7] border-[#EFECE6] text-[#44403C]'
          }`}
        >
          <span className="flex items-center gap-2">
            {feedbackBanner.kind === 'correct' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : feedbackBanner.kind === 'miss' ? (
              <XCircle className="w-4 h-4 shrink-0" />
            ) : (
              <Mic className="w-4 h-4 shrink-0" />
            )}
            <span>{feedbackBanner.message}</span>
          </span>
          {micActive && (
            <span className="font-mono text-xs tabular-nums text-[#57534E]">
              {latestPitch
                ? `Mic heard: ${latestPitch.label.replace('#', '♯')} (${latestPitch.frequency.toFixed(0)}Hz)`
                : 'Listening to your guitar…'}
            </span>
          )}
        </div>

        {/* Interactive Guitar Neck Guide (Visual guide + audio preview + optional no-mic tap fallback) */}
        {currentChallenge && (
          <div className="space-y-2 pt-1">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#57534E]">
              <span className="font-medium text-[#1C1917]">
                Where to play on your guitar
                {micActive && !allowTapPractice
                  ? ' (tap any dot to hear its sound)'
                  : ' (tap a dot to hear or test jump)'}
              </span>
              {!micActive && (
                <button
                  type="button"
                  onClick={() => setAllowTapPractice((v) => !v)}
                  className="text-xs font-medium text-[#1D4ED8] hover:underline cursor-pointer"
                >
                  {allowTapPractice ? 'Tap-to-jump enabled' : 'No guitar nearby? Enable tap-to-jump'}
                </button>
              )}
            </div>

            <div className="w-full overflow-x-auto pb-1">
              <svg
                viewBox={`0 0 ${BOARD_W} ${BOARD_H}`}
                className="w-full min-w-[540px] h-auto block select-none"
                role="img"
                aria-label="Guitar neck finger guide"
              >
                {/* Rosewood fingerboard slab */}
                <rect
                  x={NUT_X}
                  y={TOP_STRING_Y - 18}
                  width={BOARD_WIDTH}
                  height={BOTTOM_STRING_Y - TOP_STRING_Y + 36}
                  rx={8}
                  fill="#32231B"
                />

                {/* Position inlays on frets 3 & 5 */}
                {[3, 5].map((fret) => (
                  <circle
                    key={`inlay-${fret}`}
                    cx={NUT_X + (fret - 0.5) * FRET_WIDTH}
                    cy={(TOP_STRING_Y + BOTTOM_STRING_Y) / 2}
                    r={7}
                    fill="#E5E0D5"
                    opacity={0.22}
                  />
                ))}

                {/* Ivory nut */}
                <rect
                  x={NUT_X - 8}
                  y={TOP_STRING_Y - 19}
                  width={9}
                  height={BOTTOM_STRING_Y - TOP_STRING_Y + 38}
                  rx={2}
                  fill="#F4EFE6"
                  stroke="#C7BEB0"
                  strokeWidth={1}
                />

                {/* Open label */}
                <text
                  x={fretCenterX(0)}
                  y={BOTTOM_STRING_Y + 36}
                  textAnchor="middle"
                  fontSize="12"
                  fontWeight={activeStageDef.frets.includes(0) ? '700' : '400'}
                  fontFamily="IBM Plex Mono, monospace"
                  fill={activeStageDef.frets.includes(0) ? '#1C1917' : '#A8A29E'}
                >
                  Open (0)
                </text>

                {/* Fret wires & Fret Labels */}
                {Array.from({ length: FRET_COUNT }, (_, i) => {
                  const fretNum = i + 1;
                  const x = NUT_X + fretNum * FRET_WIDTH;
                  const fretUnlocked = activeStageDef.frets.includes(fretNum);
                  return (
                    <g key={`fret-${fretNum}`}>
                      {!fretUnlocked && (
                        <rect
                          x={NUT_X + (fretNum - 1) * FRET_WIDTH + 2}
                          y={TOP_STRING_Y - 17}
                          width={FRET_WIDTH - 4}
                          height={BOTTOM_STRING_Y - TOP_STRING_Y + 34}
                          fill="#1C1917"
                          fillOpacity={0.42}
                        />
                      )}
                      <line
                        x1={x}
                        y1={TOP_STRING_Y - 18}
                        x2={x}
                        y2={BOTTOM_STRING_Y + 18}
                        stroke="#B8B2A7"
                        strokeWidth={2.5}
                      />
                      <text
                        x={NUT_X + (fretNum - 0.5) * FRET_WIDTH}
                        y={BOTTOM_STRING_Y + 36}
                        textAnchor="middle"
                        fontSize="12"
                        fontWeight={fretUnlocked ? '700' : '400'}
                        fontFamily="IBM Plex Mono, monospace"
                        fill={fretUnlocked ? '#1C1917' : '#A8A29E'}
                      >
                        Fret {fretNum}
                      </text>
                    </g>
                  );
                })}

                {/* 6 Strings */}
                {GUITAR_STRINGS.map((str, rowIdx) => {
                  const y = TOP_STRING_Y + rowIdx * STRING_GAP;
                  const stringUnlocked = activeStageDef.strings.includes(str.stringNumber);
                  const isTargetString =
                    (showHint || (activeLevel === 1 && activeStageNum === 1)) &&
                    str.stringNumber === currentChallenge.stringNumber;

                  return (
                    <g key={str.stringNumber} opacity={stringUnlocked ? 1 : 0.28}>
                      <text
                        x={22}
                        y={y + 4.5}
                        fontSize="12.5"
                        fontFamily="IBM Plex Mono, monospace"
                        fontWeight="700"
                        fill={isTargetString ? '#0F6B4E' : stringUnlocked ? '#1C1917' : '#78716C'}
                      >
                        S{str.stringNumber}
                      </text>
                      <text
                        x={54}
                        y={y + 4.5}
                        fontSize="13.5"
                        fontFamily="Fraunces, Georgia, serif"
                        fontWeight="700"
                        fill={isTargetString ? '#0F6B4E' : '#1C1917'}
                      >
                        {str.name}
                      </text>

                      {/* String wire */}
                      <line
                        x1={NUT_X - 48}
                        y1={y}
                        x2={BOARD_END_X}
                        y2={y}
                        stroke={isTargetString ? '#34D399' : str.isWound ? '#D6C7B2' : '#ECE7DE'}
                        strokeWidth={isTargetString ? str.thickness + 1.5 : str.thickness}
                      />

                      {/* Level 1: Open String row */}
                      {activeLevel === 1 && stringUnlocked && (
                        <g
                          onClick={() => handlePlayerAttempt(str.openMidi, str.stringNumber, 0, false)}
                          className="cursor-pointer group"
                        >
                          <rect
                            x={NUT_X - 58}
                            y={y - STRING_GAP / 2}
                            width={BOARD_END_X - (NUT_X - 58)}
                            height={STRING_GAP}
                            fill="transparent"
                          />
                          <circle
                            cx={fretCenterX(0)}
                            cy={y}
                            r={12.5}
                            fill={
                              feedbackBanner.kind === 'correct' &&
                              feedbackBanner.pressedPos?.stringNumber === str.stringNumber
                                ? '#0F6B4E'
                                : showHint && str.stringNumber === currentChallenge.stringNumber
                                ? '#1D4ED8'
                                : '#FFFFFF'
                            }
                            stroke={
                              showHint && str.stringNumber === currentChallenge.stringNumber
                                ? '#FFFFFF'
                                : '#0F6B4E'
                            }
                            strokeWidth={2}
                          />
                          <text
                            x={fretCenterX(0)}
                            y={y + 4}
                            textAnchor="middle"
                            fontSize="11"
                            fontWeight="700"
                            fontFamily="IBM Plex Mono, monospace"
                            fill={
                              (feedbackBanner.kind === 'correct' &&
                                feedbackBanner.pressedPos?.stringNumber === str.stringNumber) ||
                              (showHint && str.stringNumber === currentChallenge.stringNumber)
                                ? '#FFFFFF'
                                : '#1C1917'
                            }
                          >
                            {str.name}
                          </text>
                        </g>
                      )}

                      {/* Level 2 & Level 3: Individual unlocked fret cells */}
                      {activeLevel !== 1 &&
                        stringUnlocked &&
                        activeStageDef.frets.map((fret) => {
                          const cx = fretCenterX(fret);
                          const soundingMidi = str.openMidi + fret;
                          const noteLabel = midiToNoteLabel(soundingMidi)
                            .replace(/\d+$/, '')
                            .replace('#', '♯');
                          const cellW = fret === 0 ? 52 : FRET_WIDTH;
                          const cellX =
                            fret === 0 ? NUT_X - 58 : NUT_X + (fret - 1) * FRET_WIDTH;

                          const isPressed =
                            feedbackBanner.pressedPos?.stringNumber === str.stringNumber &&
                            feedbackBanner.pressedPos?.fret === fret;
                          const isTargetHint =
                            showHint &&
                            currentChallenge.stringNumber === str.stringNumber &&
                            currentChallenge.fret === fret;
                          const isCorrectHere = feedbackBanner.kind === 'correct' && isPressed;

                          const showNoteText =
                            (activeLevel === 2 && activeStageNum <= 2) ||
                            (activeLevel === 3 && activeStageNum === 1) ||
                            isTargetHint ||
                            isCorrectHere;

                          return (
                            <g
                              key={`cell-${str.stringNumber}-${fret}`}
                              onClick={() =>
                                handlePlayerAttempt(soundingMidi, str.stringNumber, fret, false)
                              }
                              className="cursor-pointer group"
                            >
                              <rect
                                x={cellX}
                                y={y - STRING_GAP / 2}
                                width={cellW}
                                height={STRING_GAP}
                                fill="transparent"
                              />
                              <circle
                                cx={cx}
                                cy={y}
                                r={12.5}
                                fill={
                                  isCorrectHere
                                    ? '#0F6B4E'
                                    : isTargetHint
                                    ? '#1D4ED8'
                                    : fret === 0
                                    ? '#F8F7F4'
                                    : '#574033'
                                }
                                stroke={
                                  isCorrectHere || isTargetHint
                                    ? '#FFFFFF'
                                    : fret === 0
                                    ? '#0F6B4E'
                                    : '#D6C7B2'
                                }
                                strokeWidth={isTargetHint || isCorrectHere ? 2.4 : 1.5}
                              />
                              {showNoteText ? (
                                <text
                                  x={cx}
                                  y={y + 4}
                                  textAnchor="middle"
                                  fontSize="10.5"
                                  fontWeight="700"
                                  fontFamily="IBM Plex Mono, monospace"
                                  fill={
                                    isCorrectHere || isTargetHint
                                      ? '#FFFFFF'
                                      : fret === 0
                                      ? '#1C1917'
                                      : '#F8F7F4'
                                  }
                                >
                                  {noteLabel}
                                </text>
                              ) : (
                                <text
                                  x={cx}
                                  y={y + 3.5}
                                  textAnchor="middle"
                                  fontSize="10"
                                  fontWeight="600"
                                  fontFamily="IBM Plex Mono, monospace"
                                  fill={fret === 0 ? '#57534E' : '#E5E0D5'}
                                >
                                  {fret === 0 ? 'O' : fret}
                                </text>
                              )}
                            </g>
                          );
                        })}
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
