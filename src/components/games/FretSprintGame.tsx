import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Flame,
  Mic,
  MicOff,
  Play,
  RotateCcw,
  Timer,
  Trophy,
  Volume2,
} from 'lucide-react';
import { GUITAR_STRINGS, PitchReading, midiToNoteLabel } from '../../types/music';
import { guitarSynth } from '../../audio/guitarSynth';
import { MicPermissionBanner } from '../MicPermissionBanner';

type HintMode = 'full' | 'position' | 'note';
type DurationOption = 30 | 60 | 0; // 0 = Endless
type FretMaxOption = 3 | 5 | 7 | 12;
type GamePhase = 'menu' | 'playing' | 'summary';

interface TargetSpot {
  id: number;
  stringNumber: 1 | 2 | 3 | 4 | 5 | 6;
  fret: number;
  midi: number;
  label: string;
}

interface GridSpot {
  stringNumber: 1 | 2 | 3 | 4 | 5 | 6;
  fret: number;
}

interface MissFeedback {
  midi: number;
  label: string;
  spots: GridSpot[];
  primaryText: string;
}

function findGridSpotsForMidi(
  midi: number,
  maxFret: number,
  selectedStrings: Array<1 | 2 | 3 | 4 | 5 | 6>
): GridSpot[] {
  const onSelected: GridSpot[] = [];
  const onAny: GridSpot[] = [];
  for (const s of GUITAR_STRINGS) {
    const fret = midi - s.openMidi;
    if (fret >= 0 && fret <= maxFret) {
      const spot = { stringNumber: s.stringNumber, fret };
      onAny.push(spot);
      if (selectedStrings.includes(s.stringNumber)) {
        onSelected.push(spot);
      }
    }
  }
  const list = onSelected.length > 0 ? onSelected : onAny;
  // Prefer lower frets (easier open/first-position spots) first
  return list.sort((a, b) => a.fret - b.fret || b.stringNumber - a.stringNumber);
}

interface FretSprintSave {
  bestScore30: number;
  bestScore60: number;
  bestStreak: number;
}

const SAVE_KEY = 'corda-note-fret-sprint-v1';

const STRING_COLORS: Record<1 | 2 | 3 | 4 | 5 | 6, string> = {
  1: '#0F6B4E', // emerald
  2: '#0284C7', // sky
  3: '#4F46E5', // indigo
  4: '#D97706', // amber
  5: '#EA580C', // orange
  6: '#BE123C', // rose
};

const HIT_CHEERS = ['Awesome!', 'Nice note!', 'High five!', 'Spot on!', 'Great ear!'];

/**
 * Compact cute animal face (distinct ears per string: 1=Bunny, 2=Cat, 3=Bear,
 * 4=Frog, 5=Fox, 6=Panda) that pops directly ON the target spot without ever
 * sitting outside the game or changing board dimensions.
 */
const TargetAnimalGlyph: React.FC<{
  stringNumber: 1 | 2 | 3 | 4 | 5 | 6;
  accentColor: string;
  isOpen?: boolean;
}> = ({ stringNumber, accentColor, isOpen = false }) => {
  const headFill = isOpen ? '#FFFFFF' : accentColor;
  const earFill = accentColor;
  const featureStroke = isOpen ? accentColor : '#FFFFFF';
  const eyeFill = isOpen ? '#1C1917' : '#FFFFFF';

  return (
    <g>
      {/* Ears keyed by string */}
      {stringNumber === 1 && (
        // Bunny tall ears
        <>
          <ellipse cx="-4.2" cy="-10.5" rx="2.6" ry="5.5" fill={earFill} stroke="#1C1917" strokeWidth="1.2" />
          <ellipse cx="4.2" cy="-10.5" rx="2.6" ry="5.5" fill={earFill} stroke="#1C1917" strokeWidth="1.2" />
        </>
      )}
      {(stringNumber === 2 || stringNumber === 5) && (
        // Cat / Fox pointed ears
        <>
          <polygon points="-8.5,-4.5 -5.8,-12.5 -1.5,-7" fill={earFill} stroke="#1C1917" strokeWidth="1.2" strokeLinejoin="round" />
          <polygon points="8.5,-4.5 5.8,-12.5 1.5,-7" fill={earFill} stroke="#1C1917" strokeWidth="1.2" strokeLinejoin="round" />
        </>
      )}
      {(stringNumber === 3 || stringNumber === 6) && (
        // Bear / Panda round ears
        <>
          <circle cx="-6.8" cy="-7.2" r="3.6" fill={earFill} stroke="#1C1917" strokeWidth="1.2" />
          <circle cx="6.8" cy="-7.2" r="3.6" fill={earFill} stroke="#1C1917" strokeWidth="1.2" />
        </>
      )}
      {stringNumber === 4 && (
        // Frog raised eye bumps
        <>
          <circle cx="-5.5" cy="-6.5" r="3.8" fill={earFill} stroke="#1C1917" strokeWidth="1.2" />
          <circle cx="5.5" cy="-6.5" r="3.8" fill={earFill} stroke="#1C1917" strokeWidth="1.2" />
        </>
      )}

      {/* Main head circle */}
      <circle
        cx="0"
        cy="0"
        r="9.2"
        fill={headFill}
        stroke={isOpen ? accentColor : '#1C1917'}
        strokeWidth={isOpen ? 2.6 : 1.4}
      />

      {/* Eyes */}
      <circle cx="-3.3" cy="-1.2" r="1.5" fill={eyeFill} />
      <circle cx="3.3" cy="-1.2" r="1.5" fill={eyeFill} />

      {/* Rosy cheeks */}
      <circle cx="-5.4" cy="1.8" r="1.3" fill="#FB7185" fillOpacity={isOpen ? 0.55 : 0.7} />
      <circle cx="5.4" cy="1.8" r="1.3" fill="#FB7185" fillOpacity={isOpen ? 0.55 : 0.7} />

      {/* Tiny smile / open 'o' */}
      {isOpen ? (
        <circle cx="0" cy="2.9" r="1.9" fill="none" stroke={featureStroke} strokeWidth="1.5" />
      ) : (
        <path
          d="M-3 2.5 Q0 5.3 3 2.5"
          fill="none"
          stroke={featureStroke}
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      )}
    </g>
  );
};

const TargetAnimalBadge: React.FC<{
  targetId: number;
  stringNumber: 1 | 2 | 3 | 4 | 5 | 6;
  accentColor: string;
  isOpen?: boolean;
}> = ({ targetId, stringNumber, accentColor, isOpen = false }) => (
  <svg
    key={`${targetId}-${stringNumber}-${isOpen ? 'o' : 'f'}`}
    viewBox="-13 -17 26 29"
    className="w-6 h-6 shrink-0 animate-sprint-animal-pop overflow-visible"
    aria-hidden="true"
  >
    <TargetAnimalGlyph
      stringNumber={stringNumber}
      accentColor={accentColor}
      isOpen={isOpen}
    />
  </svg>
);

/**
 * Clean visual mini-neck inside the target card so kids immediately see the
 * difference between an OPEN string (hollow ring left of the nut, no finger)
 * and a FRETTED note (solid numbered dot inside the fret space).
 */
const TargetNeckPreview: React.FC<{
  targetId: number;
  stringNumber: 1 | 2 | 3 | 4 | 5 | 6;
  fret: number;
  accentColor: string;
  missSpots?: GridSpot[];
}> = ({ targetId, stringNumber, fret, accentColor, missSpots = [] }) => {
  const isOpen = fret === 0;
  const visibleFrets = isOpen ? 3 : Math.max(3, Math.min(5, fret));
  const startFret = isOpen || fret <= 5 ? 1 : Math.max(1, fret - 3);
  const nutX = 52;
  const fretGap = 40;
  const width = nutX + visibleFrets * fretGap + 18;
  const topY = 20;
  const rowGap = 14;
  const height = topY + 5 * rowGap + 22;
  const targetY = topY + (stringNumber - 1) * rowGap;
  const fretColIndex = isOpen ? -1 : fret - startFret;
  const targetDotX = isOpen ? 24 : nutX + (fretColIndex + 0.5) * fretGap;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="w-full max-w-[260px] h-auto mx-auto overflow-visible"
      aria-hidden="true"
    >
      {/* Fretboard wood background */}
      <rect
        x={nutX}
        y={topY - 7}
        width={visibleFrets * fretGap}
        height={5 * rowGap + 14}
        rx={6}
        fill="var(--cn-surface-muted)"
        stroke="var(--cn-border)"
        strokeWidth={1.2}
      />
      {/* Fret wires & labels */}
      {Array.from({ length: visibleFrets }, (_, i) => {
        const fx = nutX + (i + 1) * fretGap;
        const fretNum = startFret + i;
        return (
          <g key={fretNum}>
            <line
              x1={fx}
              y1={topY - 7}
              x2={fx}
              y2={topY + 5 * rowGap + 7}
              stroke="var(--cn-border-strong)"
              strokeWidth={1.5}
            />
            <text
              x={nutX + (i + 0.5) * fretGap}
              y={height - 4}
              textAnchor="middle"
              fontSize={9.5}
              fontFamily="monospace"
              fontWeight={fret === fretNum ? 700 : 500}
              fill={fret === fretNum ? accentColor : 'var(--cn-ink-muted)'}
            >
              F{fretNum}
            </text>
          </g>
        );
      })}
      {/* Open column label */}
      <text
        x={24}
        y={height - 4}
        textAnchor="middle"
        fontSize={9.5}
        fontFamily="monospace"
        fontWeight={isOpen ? 700 : 500}
        fill={isOpen ? accentColor : 'var(--cn-ink-muted)'}
      >
        Open
      </text>
      {/* Guitar Nut */}
      <line
        x1={nutX}
        y1={topY - 9}
        x2={nutX}
        y2={topY + 5 * rowGap + 9}
        stroke="var(--cn-ink)"
        strokeWidth={startFret === 1 ? 5 : 2}
        strokeLinecap="round"
      />
      {/* 6 Strings (S1 top .. S6 bottom) */}
      {[1, 2, 3, 4, 5, 6].map((sn) => {
        const y = topY + (sn - 1) * rowGap;
        const isTarget = sn === stringNumber;
        return (
          <g key={sn}>
            <line
              x1={38}
              y1={y}
              x2={nutX + visibleFrets * fretGap}
              y2={y}
              stroke={isTarget ? accentColor : 'var(--cn-ink-subtle)'}
              strokeOpacity={isTarget ? 1 : 0.55}
              strokeWidth={isTarget ? 2.6 : 0.9 + (sn - 1) * 0.22}
            />
          </g>
        );
      })}
      {/* Popping cute animal figure directly ON the target spot */}
      {isOpen && (
        <circle
          cx={targetDotX}
          cy={targetY}
          r={13}
          fill="none"
          stroke={accentColor}
          strokeWidth={2}
          strokeOpacity={0.5}
          className="animate-sprint-open-ring"
        />
      )}
      <g
        key={`neck-animal-${targetId}`}
        transform={`translate(${targetDotX} ${targetY})`}
        className="animate-sprint-animal-pop"
      >
        <TargetAnimalGlyph
          stringNumber={stringNumber}
          accentColor={accentColor}
          isOpen={isOpen}
        />
      </g>
      {/* Crimson × marker(s) showing where a missed note actually lands on the neck */}
      {missSpots.map((spot) => {
        const isVisibleOpen = spot.fret === 0;
        const isVisibleFret =
          spot.fret >= startFret && spot.fret < startFret + visibleFrets;
        if (!isVisibleOpen && !isVisibleFret) return null;
        if (spot.stringNumber === stringNumber && spot.fret === fret) return null;
        const mx = isVisibleOpen
          ? 24
          : nutX + (spot.fret - startFret + 0.5) * fretGap;
        const my = topY + (spot.stringNumber - 1) * rowGap;
        return (
          <g key={`miss-${spot.stringNumber}-${spot.fret}`}>
            <circle
              cx={mx}
              cy={my}
              r={7.5}
              fill="#FEE2E2"
              stroke="#DC2626"
              strokeWidth={1.8}
            />
            <path
              d={`M${mx - 3.2} ${my - 3.2} L${mx + 3.2} ${my + 3.2} M${mx + 3.2} ${my - 3.2} L${mx - 3.2} ${my + 3.2}`}
              stroke="#B91C1C"
              strokeWidth={2}
              strokeLinecap="round"
            />
          </g>
        );
      })}
    </svg>
  );
};

function loadSave(): FretSprintSave {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return { bestScore30: 0, bestScore60: 0, bestStreak: 0 };
    const p = JSON.parse(raw) as Partial<FretSprintSave>;
    return {
      bestScore30: typeof p.bestScore30 === 'number' ? p.bestScore30 : 0,
      bestScore60: typeof p.bestScore60 === 'number' ? p.bestScore60 : 0,
      bestStreak: typeof p.bestStreak === 'number' ? p.bestStreak : 0,
    };
  } catch {
    return { bestScore30: 0, bestScore60: 0, bestStreak: 0 };
  }
}

interface FretSprintGameProps {
  micActive: boolean;
  micError: string | null;
  micPermission: 'prompt' | 'granted' | 'denied' | 'unsupported';
  latestPitch: PitchReading | null;
  onStartMic: () => Promise<boolean>;
  onStopMic: () => void;
  onRegisterMicHandler: (handler: ((reading: PitchReading) => void) | null) => void;
  onBackToHub: () => void;
}

export const FretSprintGame: React.FC<FretSprintGameProps> = ({
  micActive,
  micError,
  micPermission,
  latestPitch,
  onStartMic,
  onStopMic,
  onRegisterMicHandler,
  onBackToHub,
}) => {
  const [phase, setPhase] = useState<GamePhase>('menu');
  const [selectedStrings, setSelectedStrings] = useState<Array<1 | 2 | 3 | 4 | 5 | 6>>([
    6, 5, 4, 3, 2, 1,
  ]);
  const [maxFret, setMaxFret] = useState<FretMaxOption>(5);
  const [hintMode, setHintMode] = useState<HintMode>('full');
  const [durationSec, setDurationSec] = useState<DurationOption>(60);
  const [exactOctave, setExactOctave] = useState(true);
  const [save, setSave] = useState<FretSprintSave>(loadSave);

  const [target, setTarget] = useState<TargetSpot | null>(null);
  const [score, setScore] = useState(0);
  const [hits, setHits] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [streak, setStreak] = useState(0);
  const [maxStreak, setMaxStreak] = useState(0);
  const [timeLeft, setTimeLeft] = useState<number>(60);
  const [totalReactionMs, setTotalReactionMs] = useState(0);
  const [flash, setFlash] = useState<'none' | 'hit' | 'miss'>('none');
  const [cheerText, setCheerText] = useState<string>('');
  const [missFeedback, setMissFeedback] = useState<MissFeedback | null>(null);

  const idCounterRef = useRef(0);
  const targetShownAtRef = useRef(0);
  const cooldownRef = useRef(0);
  const missCooldownRef = useRef(0);
  const missClearTimerRef = useRef<number | null>(null);
  const phaseRef = useRef(phase);
  const targetRef = useRef(target);
  const exactOctaveRef = useRef(exactOctave);
  const maxFretRef = useRef(maxFret);
  const selectedStringsRef = useRef(selectedStrings);
  const holdRef = useRef<{ midi: number; start: number } | null>(null);
  const missHoldRef = useRef<{ midi: number; start: number } | null>(null);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);
  useEffect(() => {
    targetRef.current = target;
  }, [target]);
  useEffect(() => {
    exactOctaveRef.current = exactOctave;
  }, [exactOctave]);
  useEffect(() => {
    maxFretRef.current = maxFret;
  }, [maxFret]);
  useEffect(() => {
    selectedStringsRef.current = selectedStrings;
  }, [selectedStrings]);
  useEffect(() => {
    return () => {
      if (missClearTimerRef.current !== null) {
        window.clearTimeout(missClearTimerRef.current);
      }
    };
  }, []);

  const pickNextTarget = useCallback(
    (prevMidi?: number): TargetSpot => {
      const poolStrings = selectedStrings.length > 0 ? selectedStrings : [1, 2, 3, 4, 5, 6];
      let chosenStr = poolStrings[Math.floor(Math.random() * poolStrings.length)] as
        | 1
        | 2
        | 3
        | 4
        | 5
        | 6;
      let chosenFret = Math.floor(Math.random() * (maxFret + 1));
      let info = GUITAR_STRINGS.find((s) => s.stringNumber === chosenStr)!;
      let midi = info.openMidi + chosenFret;

      // Avoid repeating identical note back-to-back
      for (let i = 0; i < 8 && midi === prevMidi; i++) {
        chosenStr = poolStrings[Math.floor(Math.random() * poolStrings.length)] as
          | 1
          | 2
          | 3
          | 4
          | 5
          | 6;
        chosenFret = Math.floor(Math.random() * (maxFret + 1));
        info = GUITAR_STRINGS.find((s) => s.stringNumber === chosenStr)!;
        midi = info.openMidi + chosenFret;
      }

      idCounterRef.current += 1;
      targetShownAtRef.current = performance.now();
      return {
        id: idCounterRef.current,
        stringNumber: chosenStr,
        fret: chosenFret,
        midi,
        label: midiToNoteLabel(midi).replace('#', '♯'),
      };
    },
    [selectedStrings, maxFret]
  );

  const persistBest = useCallback(
    (finalScore: number, finalStreak: number, dur: DurationOption) => {
      setSave((prev) => {
        const next: FretSprintSave = {
          bestScore30: dur === 30 ? Math.max(prev.bestScore30, finalScore) : prev.bestScore30,
          bestScore60: dur === 60 ? Math.max(prev.bestScore60, finalScore) : prev.bestScore60,
          bestStreak: Math.max(prev.bestStreak, finalStreak),
        };
        try {
          localStorage.setItem(SAVE_KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
    },
    []
  );

  const handleCorrectHit = useCallback(
    (cur: TargetSpot) => {
      const rt = Math.max(80, Math.round(performance.now() - targetShownAtRef.current));
      cooldownRef.current = performance.now() + 260;
      holdRef.current = null;
      missHoldRef.current = null;
      if (missClearTimerRef.current !== null) {
        window.clearTimeout(missClearTimerRef.current);
        missClearTimerRef.current = null;
      }
      setMissFeedback(null);

      setFlash('hit');
      setCheerText(HIT_CHEERS[Math.floor(Math.random() * HIT_CHEERS.length)]);
      window.setTimeout(() => {
        setFlash((f) => (f === 'hit' ? 'none' : f));
        setCheerText('');
      }, 420);

      setHits((h) => h + 1);
      setAttempts((a) => a + 1);
      setTotalReactionMs((t) => t + rt);
      setStreak((s) => {
        const nextStreak = s + 1;
        setMaxStreak((m) => Math.max(m, nextStreak));
        const bonus = Math.min(4, 1 + Math.floor(s / 4));
        setScore((sc) => sc + 10 * bonus);
        return nextStreak;
      });
      setTarget(pickNextTarget(cur.midi));
    },
    [pickNextTarget]
  );

  const handleWrongNote = useCallback(
    (playedMidi: number, tappedSpot?: GridSpot) => {
      const label = midiToNoteLabel(playedMidi).replace('#', '♯');
      const spots = tappedSpot
        ? [tappedSpot]
        : findGridSpotsForMidi(playedMidi, maxFretRef.current, selectedStringsRef.current);
      const firstSpot = spots[0];
      const primaryText = firstSpot
        ? `${label} lands on S${firstSpot.stringNumber} · ${firstSpot.fret === 0 ? 'Open' : `F${firstSpot.fret}`}`
        : `${label} is outside Frets 0–${maxFretRef.current}`;

      setMissFeedback({ midi: playedMidi, label, spots, primaryText });
      setFlash('miss');
      setCheerText(`You played ${primaryText}`);

      if (missClearTimerRef.current !== null) {
        window.clearTimeout(missClearTimerRef.current);
      }
      missClearTimerRef.current = window.setTimeout(() => {
        setFlash((f) => (f === 'miss' ? 'none' : f));
        setCheerText('');
        setMissFeedback(null);
        missClearTimerRef.current = null;
      }, 1700);

      setStreak(0);
      setAttempts((a) => a + 1);
    },
    []
  );

  // Register live microphone pitch handler
  useEffect(() => {
    if (phase !== 'playing') {
      onRegisterMicHandler(null);
      return;
    }
    const handler = (reading: PitchReading) => {
      if (phaseRef.current !== 'playing') return;
      const cur = targetRef.current;
      if (!cur) return;
      const now = performance.now();
      if (now < cooldownRef.current) return;

      const isMatch = exactOctaveRef.current
        ? reading.midi === cur.midi
        : ((reading.midi - cur.midi) % 12 + 12) % 12 === 0;

      if (isMatch && Math.abs(reading.cents) <= 40) {
        missHoldRef.current = null;
        if (!holdRef.current || holdRef.current.midi !== reading.midi) {
          holdRef.current = { midi: reading.midi, start: now };
        } else if (now - holdRef.current.start >= 55) {
          handleCorrectHit(cur);
        }
      } else {
        holdRef.current = null;
        // On a stably held wrong note, show where it actually lands on the grid
        if (Math.abs(reading.cents) <= 35 && now >= missCooldownRef.current) {
          if (!missHoldRef.current || missHoldRef.current.midi !== reading.midi) {
            missHoldRef.current = { midi: reading.midi, start: now };
          } else if (now - missHoldRef.current.start >= 160) {
            missCooldownRef.current = now + 1000;
            missHoldRef.current = null;
            handleWrongNote(reading.midi, undefined);
          }
        } else {
          missHoldRef.current = null;
        }
      }
    };
    onRegisterMicHandler(handler);
    return () => onRegisterMicHandler(null);
  }, [phase, onRegisterMicHandler, handleCorrectHit, handleWrongNote]);

  // Countdown timer for timed sprints
  useEffect(() => {
    if (phase !== 'playing' || durationSec === 0) return;
    const interval = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval);
          setPhase('summary');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [phase, durationSec]);

  useEffect(() => {
    if (phase === 'summary') {
      persistBest(score, maxStreak, durationSec);
    }
  }, [phase, score, maxStreak, durationSec, persistBest]);

  const startGame = () => {
    setScore(0);
    setHits(0);
    setAttempts(0);
    setStreak(0);
    setMaxStreak(0);
    setTotalReactionMs(0);
    setTimeLeft(durationSec);
    setFlash('none');
    setCheerText('');
    setMissFeedback(null);
    cooldownRef.current = 0;
    missCooldownRef.current = 0;
    holdRef.current = null;
    missHoldRef.current = null;
    if (missClearTimerRef.current !== null) {
      window.clearTimeout(missClearTimerRef.current);
      missClearTimerRef.current = null;
    }
    const first = pickNextTarget();
    setTarget(first);
    setPhase('playing');
    guitarSynth.playMidi(first.midi, 0.9, 0.22);
    if (!micActive && micPermission !== 'denied' && micPermission !== 'unsupported') {
      void onStartMic();
    }
  };

  const toggleString = (strNum: 1 | 2 | 3 | 4 | 5 | 6) => {
    setSelectedStrings((prev) => {
      if (prev.includes(strNum)) {
        if (prev.length === 1) return prev; // Keep at least one string
        return prev.filter((s) => s !== strNum);
      }
      return [...prev, strNum].sort((a, b) => b - a);
    });
  };

  const handleTapFret = (strNum: 1 | 2 | 3 | 4 | 5 | 6, fret: number) => {
    const info = GUITAR_STRINGS.find((s) => s.stringNumber === strNum);
    if (!info) return;
    const midi = info.openMidi + fret;
    guitarSynth.playMidi(midi, 0.85, 0.24);
    const cur = targetRef.current;
    if (!cur || phaseRef.current !== 'playing') return;
    const isMatch = exactOctave
      ? midi === cur.midi
      : ((midi - cur.midi) % 12 + 12) % 12 === 0;
    if (isMatch) handleCorrectHit(cur);
    else handleWrongNote(midi, { stringNumber: strNum, fret });
  };

  const avgReaction = hits > 0 ? Math.round(totalReactionMs / hits) : null;
  const accuracy = attempts > 0 ? Math.round((hits / attempts) * 100) : 100;

  const displayFrets = useMemo(
    () => Array.from({ length: Math.min(maxFret + 1, 13) }, (_, i) => i),
    [maxFret]
  );

  return (
    <div className="space-y-5">
      {/* Compact top nav row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackToHub}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink)] hover:bg-[var(--cn-surface-muted)] cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          All Games
        </button>
        <div className="flex items-center gap-3 text-xs text-[var(--cn-ink-2)] tabular-nums">
          <span>Best 30s: <strong className="text-[var(--cn-ink)]">{save.bestScore30}</strong></span>
          <span aria-hidden="true">·</span>
          <span>Best 60s: <strong className="text-[var(--cn-ink)]">{save.bestScore60}</strong></span>
          <span aria-hidden="true">·</span>
          <span>Best streak: <strong className="text-[var(--cn-accent)]">{save.bestStreak}</strong></span>
        </div>
      </div>

      {phase === 'menu' && (
        <div className="bg-[var(--cn-surface)] border border-[var(--cn-border)] rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="space-y-1.5 max-w-xl">
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[var(--cn-ink)]">
              String &amp; Fret Sprint
            </h2>
            <p className="text-sm text-[var(--cn-ink-2)] leading-relaxed">
              Build instant fretboard reflexes. Play each requested note on your real guitar (mic auto-detects) or tap the fretboard below before time runs out.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
            {/* Strings selector */}
            <div className="space-y-2">
              <span className="text-xs font-semibold text-[var(--cn-ink-2)]">Strings to practice</span>
              <div className="flex flex-wrap gap-1.5">
                {([6, 5, 4, 3, 2, 1] as const).map((sn) => {
                  const info = GUITAR_STRINGS.find((s) => s.stringNumber === sn)!;
                  const active = selectedStrings.includes(sn);
                  return (
                    <button
                      key={sn}
                      type="button"
                      onClick={() => toggleString(sn)}
                      className={`px-3 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[var(--cn-accent-2)] border-[var(--cn-accent-2)] text-white'
                          : 'bg-[var(--cn-surface-soft)] border-[var(--cn-border-strong)] text-[var(--cn-ink-2)] hover:text-[var(--cn-ink)]'
                      }`}
                    >
                      S{sn} · {info.name}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Fret range */}
            <div className="space-y-2">
              <span className="text-xs font-semibold text-[var(--cn-ink-2)]">Fret range</span>
              <div className="inline-flex p-1 bg-[var(--cn-surface-well)] rounded-lg">
                {([3, 5, 7, 12] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setMaxFret(f)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                      maxFret === f
                        ? 'bg-[var(--cn-surface)] text-[var(--cn-ink)] shadow-sm'
                        : 'text-[var(--cn-ink-2)] hover:text-[var(--cn-ink)]'
                    }`}
                  >
                    0–{f}
                  </button>
                ))}
              </div>
            </div>

            {/* Hint mode */}
            <div className="space-y-2">
              <span className="text-xs font-semibold text-[var(--cn-ink-2)]">Prompt hints</span>
              <div className="inline-flex flex-wrap p-1 bg-[var(--cn-surface-well)] rounded-lg">
                {(
                  [
                    ['full', 'Note + Spot'],
                    ['position', 'String · Fret'],
                    ['note', 'Note only (Sight-read)'],
                  ] as const
                ).map(([m, label]) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setHintMode(m)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                      hintMode === m
                        ? 'bg-[var(--cn-surface)] text-[var(--cn-ink)] shadow-sm'
                        : 'text-[var(--cn-ink-2)] hover:text-[var(--cn-ink)]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Round timer */}
            <div className="space-y-2">
              <span className="text-xs font-semibold text-[var(--cn-ink-2)]">Round duration</span>
              <div className="flex flex-wrap items-center gap-3">
                <div className="inline-flex p-1 bg-[var(--cn-surface-well)] rounded-lg">
                  {(
                    [
                      [30, '30 sec'],
                      [60, '60 sec'],
                      [0, 'Endless'],
                    ] as const
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setDurationSec(val)}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                        durationSec === val
                          ? 'bg-[var(--cn-surface)] text-[var(--cn-ink)] shadow-sm'
                          : 'text-[var(--cn-ink-2)] hover:text-[var(--cn-ink)]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <label className="inline-flex items-center gap-1.5 text-xs text-[var(--cn-ink-2)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={exactOctave}
                    onChange={(e) => setExactOctave(e.target.checked)}
                    className="accent-[var(--cn-accent)]"
                  />
                  Exact octave
                </label>
              </div>
            </div>
          </div>

          <div className="pt-2 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={startGame}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-xl bg-[var(--cn-accent)] text-white hover:bg-[var(--cn-accent-hover)] transition-colors cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              Start Sprint
            </button>
          </div>
        </div>
      )}

      {phase === 'playing' && target && (
        <div className="space-y-4">
          {/* HUD strip */}
          <div className="bg-[var(--cn-surface)] border border-[var(--cn-border)] rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-5 text-sm tabular-nums">
              {durationSec > 0 && (
                <div className="inline-flex items-center gap-1.5 font-mono font-bold text-[var(--cn-ink)]">
                  <Timer className={`w-4 h-4 ${timeLeft <= 10 ? 'text-[var(--cn-danger)]' : 'text-[var(--cn-accent-2)]'}`} />
                  <span className={timeLeft <= 10 ? 'text-[var(--cn-danger)]' : ''}>{timeLeft}s</span>
                </div>
              )}
              <div>
                <span className="text-xs text-[var(--cn-ink-muted)] mr-1.5">Score</span>
                <strong className="font-mono text-[var(--cn-ink)]">{score}</strong>
              </div>
              <div className="inline-flex items-center gap-1">
                <Flame className={`w-4 h-4 ${streak >= 4 ? 'text-[var(--cn-warn)]' : 'text-[var(--cn-ink-subtle)]'}`} />
                <strong className="font-mono text-[var(--cn-ink)]">{streak}</strong>
              </div>
              <div>
                <span className="text-xs text-[var(--cn-ink-muted)] mr-1.5">Hits</span>
                <strong className="font-mono text-[var(--cn-accent)]">{hits}</strong>
              </div>
              <div>
                <span className="text-xs text-[var(--cn-ink-muted)] mr-1.5">Heard</span>
                <strong className="font-mono text-[var(--cn-ink)]">
                  {latestPitch ? latestPitch.label.replace('#', '♯') : '—'}
                </strong>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => (micActive ? onStopMic() : onStartMic())}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer ${
                  micActive
                    ? 'border-[var(--cn-accent)]/45 bg-[var(--cn-accent-soft)] text-[var(--cn-accent)]'
                    : 'border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink-2)]'
                }`}
              >
                {micActive ? <Mic className="w-3.5 h-3.5" /> : <MicOff className="w-3.5 h-3.5" />}
                {micActive ? 'Mic on' : 'Mic off'}
              </button>
              <button
                type="button"
                onClick={() => setPhase('summary')}
                className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink)] hover:bg-[var(--cn-surface-muted)] cursor-pointer"
              >
                Finish
              </button>
            </div>
          </div>

          {!micActive && (micError || micPermission === 'denied' || micPermission === 'unsupported') && (
            <MicPermissionBanner
              micError={micError}
              micPermission={micPermission}
              onRetryMic={() => onStartMic()}
              compact
            />
          )}

          {/* Main Target Display — original compact footprint, no figure outside the card */}
          <div
            className={`rounded-2xl border p-8 sm:p-10 text-center transition-colors duration-150 ${
              flash === 'hit'
                ? 'bg-[var(--cn-accent-soft)] border-[var(--cn-accent)]'
                : flash === 'miss'
                ? 'bg-[var(--cn-danger-soft)] border-[var(--cn-danger)]'
                : target.fret === 0 && hintMode !== 'note'
                ? 'bg-[var(--cn-surface-soft)] border-[var(--cn-warn)]/50'
                : 'bg-[var(--cn-surface)] border-[var(--cn-border)]'
            }`}
          >
            <p className="text-xs font-medium text-[var(--cn-ink-muted)] mb-2">
              {cheerText
                ? cheerText
                : hintMode === 'note'
                ? 'Play this note anywhere on your selected strings'
                : target.fret === 0
                ? 'Open string — let it ring with no finger!'
                : `Press Fret ${target.fret} on String ${target.stringNumber}`}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4">
              {hintMode !== 'position' && (
                <span className="font-serif text-6xl sm:text-7xl font-semibold text-[var(--cn-ink)] tracking-tight">
                  {target.label}
                </span>
              )}
              {hintMode !== 'note' && target.fret === 0 && (
                <span
                  className="inline-flex items-center gap-2 font-mono text-2xl sm:text-3xl font-bold tabular-nums"
                  style={{ color: STRING_COLORS[target.stringNumber] }}
                >
                  <span
                    className="inline-flex items-center justify-center w-8 h-8 rounded-full border-4 bg-[var(--cn-surface)]"
                    style={{ borderColor: STRING_COLORS[target.stringNumber] }}
                    aria-hidden="true"
                  />
                  String {target.stringNumber} · Open
                </span>
              )}
              {hintMode !== 'note' && target.fret > 0 && (
                <span
                  className="font-mono text-2xl sm:text-3xl font-semibold tabular-nums"
                  style={{ color: STRING_COLORS[target.stringNumber] }}
                >
                  String {target.stringNumber} · Fret {target.fret}
                </span>
              )}
            </div>

            {hintMode !== 'note' && (
              <div className="mt-3">
                <TargetNeckPreview
                  targetId={target.id}
                  stringNumber={target.stringNumber}
                  fret={target.fret}
                  accentColor={STRING_COLORS[target.stringNumber]}
                  missSpots={missFeedback?.spots}
                />
              </div>
            )}

            <div className="mt-5 flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => guitarSynth.playMidi(target.midi, 1.0, 0.25)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-[var(--cn-border-strong)] bg-[var(--cn-surface-soft)] text-[var(--cn-ink)] hover:bg-[var(--cn-surface-muted)] cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" />
                Hear pitch
              </button>
              <button
                type="button"
                onClick={() => {
                  setMissFeedback(null);
                  setCheerText('');
                  setTarget(pickNextTarget(target.midi));
                }}
                className="px-3 py-1.5 text-xs font-medium rounded-lg border border-[var(--cn-border)] text-[var(--cn-ink-2)] hover:text-[var(--cn-ink)] cursor-pointer"
              >
                Skip
              </button>
            </div>
          </div>

          {/* Interactive Tap Fretboard — exact original compact size, nut divider + animal popping right on target */}
          <div className="bg-[var(--cn-surface)] border border-[var(--cn-border)] rounded-2xl p-4 space-y-2 overflow-x-auto">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--cn-ink-muted)]">
              <span>Tap any position below to check or play without a mic:</span>
              <span className="font-mono">
                ○ Open (no finger) · ● Fret
                {missFeedback && (
                  <span className="ml-2 font-bold text-[var(--cn-danger)]">
                    · × {missFeedback.label} played
                  </span>
                )}
              </span>
            </div>
            <div className="min-w-[520px] space-y-1">
              {/* Fret header */}
              <div
                className="grid gap-1 text-[10px] font-mono text-[var(--cn-ink-muted)] text-center items-center"
                style={{
                  gridTemplateColumns: `60px 44px repeat(${displayFrets.length - 1}, minmax(36px, 1fr))`,
                }}
              >
                <span />
                <span className="font-bold text-[var(--cn-ink)] border-r-[3px] border-[var(--cn-ink)] pr-1">
                  ○ Open
                </span>
                {displayFrets.slice(1).map((f) => (
                  <span key={f}>F{f}</span>
                ))}
              </div>
              {([1, 2, 3, 4, 5, 6] as const).map((sn) => {
                const info = GUITAR_STRINGS.find((s) => s.stringNumber === sn)!;
                const enabled = selectedStrings.includes(sn);
                const strColor = STRING_COLORS[sn];
                const isOpenTarget =
                  hintMode !== 'note' && target.stringNumber === sn && target.fret === 0;
                return (
                  <div
                    key={sn}
                    className={`grid gap-1 items-center ${enabled ? '' : 'opacity-30'}`}
                    style={{
                      gridTemplateColumns: `60px 44px repeat(${displayFrets.length - 1}, minmax(36px, 1fr))`,
                    }}
                  >
                    <span
                      className="text-[11px] font-mono font-semibold text-right pr-2"
                      style={{ color: enabled ? strColor : 'var(--cn-ink-muted)' }}
                    >
                      S{sn} ({info.name})
                    </span>

                    {/* Distinct Open-String Ring Button left of the thick Nut (compact h-8 size) */}
                    <div className="flex justify-center border-r-[3px] border-[var(--cn-ink)] pr-1">
                      {(() => {
                        const isOpenMiss = Boolean(
                          missFeedback?.spots.some(
                            (sp) => sp.stringNumber === sn && sp.fret === 0
                          )
                        );
                        return (
                          <button
                            type="button"
                            onClick={() => handleTapFret(sn, 0)}
                            title={`String ${sn} Open (${info.name})`}
                            aria-label={`String ${sn} Open`}
                            className={`relative w-8 h-8 rounded-full text-[11px] font-mono font-bold transition-colors cursor-pointer flex items-center justify-center ${
                              isOpenTarget
                                ? 'bg-[var(--cn-surface)] border-[3px] shadow-sm'
                                : isOpenMiss
                                ? 'bg-[var(--cn-danger-soft)] border-2 border-[var(--cn-danger)] text-[var(--cn-danger)]'
                                : 'bg-[var(--cn-surface-soft)] border-2 border-[var(--cn-border-strong)] text-[var(--cn-ink-2)] hover:border-[var(--cn-ink)]'
                            }`}
                            style={
                              isOpenTarget
                                ? { borderColor: strColor, color: strColor }
                                : undefined
                            }
                          >
                            {isOpenTarget ? (
                              <TargetAnimalBadge
                                targetId={target.id}
                                stringNumber={sn}
                                accentColor={strColor}
                                isOpen
                              />
                            ) : isOpenMiss ? (
                              '×'
                            ) : (
                              info.name
                            )}
                          </button>
                        );
                      })()}
                    </div>

                    {/* Fretted positions (exact h-8 height) */}
                    {displayFrets.slice(1).map((f) => {
                      const isTargetSpot =
                        hintMode !== 'note' && target.stringNumber === sn && target.fret === f;
                      const isMissSpot = Boolean(
                        !isTargetSpot &&
                          missFeedback?.spots.some(
                            (sp) => sp.stringNumber === sn && sp.fret === f
                          )
                      );
                      return (
                        <button
                          key={f}
                          type="button"
                          onClick={() => handleTapFret(sn, f)}
                          title={`String ${sn} Fret ${f}`}
                          aria-label={`String ${sn} Fret ${f}`}
                          className={`relative h-8 rounded-md text-[11px] font-mono transition-colors cursor-pointer border flex items-center justify-center gap-1 ${
                            isTargetSpot
                              ? 'text-white border-[var(--cn-ink)] font-bold shadow-sm'
                              : isMissSpot
                              ? 'bg-[var(--cn-danger-soft)] border-2 border-[var(--cn-danger)] text-[var(--cn-danger)] font-bold'
                              : 'bg-[var(--cn-surface-muted)] border-[var(--cn-border)] text-[var(--cn-ink-2)] hover:bg-[var(--cn-surface-well)]'
                          }`}
                          style={
                            isTargetSpot ? { backgroundColor: strColor } : undefined
                          }
                        >
                          {isMissSpot ? (
                            `× ${f}`
                          ) : hintMode === 'note' ? (
                            ''
                          ) : isTargetSpot ? (
                            <>
                              <TargetAnimalBadge
                                targetId={target.id}
                                stringNumber={sn}
                                accentColor={strColor}
                              />
                              <span>{f}</span>
                            </>
                          ) : (
                            f
                          )}
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {phase === 'summary' && (
        <div className="bg-[var(--cn-surface)] border border-[var(--cn-border)] rounded-2xl p-8 text-center space-y-6 max-w-xl mx-auto">
          <Trophy className="w-10 h-10 text-[var(--cn-warn)] mx-auto" />
          <div className="space-y-1">
            <h2 className="font-serif text-3xl font-semibold text-[var(--cn-ink)]">Sprint Complete</h2>
            <p className="text-sm text-[var(--cn-ink-2)]">
              {durationSec === 0 ? 'Endless session' : `${durationSec}-second sprint`} · Frets 0–{maxFret}
            </p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 border-y border-[var(--cn-border-subtle)] tabular-nums">
            <div>
              <div className="font-mono text-2xl font-bold text-[var(--cn-ink)]">{score}</div>
              <div className="text-xs text-[var(--cn-ink-muted)]">Score</div>
            </div>
            <div>
              <div className="font-mono text-2xl font-bold text-[var(--cn-accent)]">{hits}</div>
              <div className="text-xs text-[var(--cn-ink-muted)]">Hits</div>
            </div>
            <div>
              <div className="font-mono text-2xl font-bold text-[var(--cn-ink)]">{accuracy}%</div>
              <div className="text-xs text-[var(--cn-ink-muted)]">Accuracy</div>
            </div>
            <div>
              <div className="font-mono text-2xl font-bold text-[var(--cn-accent-2)]">
                {avgReaction !== null ? `${avgReaction}ms` : '—'}
              </div>
              <div className="text-xs text-[var(--cn-ink-muted)]">Avg speed</div>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={startGame}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 text-sm font-semibold rounded-xl bg-[var(--cn-accent)] text-white hover:bg-[var(--cn-accent-hover)] cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Play Again
            </button>
            <button
              type="button"
              onClick={() => setPhase('menu')}
              className="px-4 py-2.5 text-sm font-semibold rounded-xl border border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink)] hover:bg-[var(--cn-surface-muted)] cursor-pointer"
            >
              Settings
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
