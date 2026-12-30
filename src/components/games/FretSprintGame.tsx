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

interface FretSprintSave {
  bestScore30: number;
  bestScore60: number;
  bestStreak: number;
}

const SAVE_KEY = 'corda-note-fret-sprint-v1';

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

  const idCounterRef = useRef(0);
  const targetShownAtRef = useRef(0);
  const cooldownRef = useRef(0);
  const phaseRef = useRef(phase);
  const targetRef = useRef(target);
  const exactOctaveRef = useRef(exactOctave);
  const holdRef = useRef<{ midi: number; start: number } | null>(null);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);
  useEffect(() => {
    targetRef.current = target;
  }, [target]);
  useEffect(() => {
    exactOctaveRef.current = exactOctave;
  }, [exactOctave]);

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
      guitarSynth.playMatchedChime();

      setFlash('hit');
      window.setTimeout(() => setFlash((f) => (f === 'hit' ? 'none' : f)), 220);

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

  const handleWrongNote = useCallback(() => {
    setFlash('miss');
    window.setTimeout(() => setFlash((f) => (f === 'miss' ? 'none' : f)), 200);
    setStreak(0);
    setAttempts((a) => a + 1);
    guitarSynth.playGentleMiss();
  }, []);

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
        if (!holdRef.current || holdRef.current.midi !== reading.midi) {
          holdRef.current = { midi: reading.midi, start: now };
        } else if (now - holdRef.current.start >= 55) {
          handleCorrectHit(cur);
        }
      } else {
        holdRef.current = null;
      }
    };
    onRegisterMicHandler(handler);
    return () => onRegisterMicHandler(null);
  }, [phase, onRegisterMicHandler, handleCorrectHit]);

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
    cooldownRef.current = 0;
    holdRef.current = null;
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
    else handleWrongNote();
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
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-[#D6D3CD] bg-white text-[#1C1917] hover:bg-[#F3F1EC] cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          All Games
        </button>
        <div className="flex items-center gap-3 text-xs text-[#57534E] tabular-nums">
          <span>Best 30s: <strong className="text-[#1C1917]">{save.bestScore30}</strong></span>
          <span aria-hidden="true">·</span>
          <span>Best 60s: <strong className="text-[#1C1917]">{save.bestScore60}</strong></span>
          <span aria-hidden="true">·</span>
          <span>Best streak: <strong className="text-[#0F6B4E]">{save.bestStreak}</strong></span>
        </div>
      </div>

      {phase === 'menu' && (
        <div className="bg-white border border-[#E5E2DC] rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="space-y-1.5 max-w-xl">
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1C1917]">
              String &amp; Fret Sprint
            </h2>
            <p className="text-sm text-[#57534E] leading-relaxed">
              Build instant fretboard reflexes. Play each requested note on your real guitar (mic auto-detects) or tap the fretboard below before time runs out.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
            {/* Strings selector */}
            <div className="space-y-2">
              <span className="text-xs font-semibold text-[#57534E]">Strings to practice</span>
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
                          ? 'bg-[#1C1917] border-[#1C1917] text-white'
                          : 'bg-[#FBFAF7] border-[#D6D3CD] text-[#57534E] hover:text-[#1C1917]'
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
              <span className="text-xs font-semibold text-[#57534E]">Fret range</span>
              <div className="inline-flex p-1 bg-[#ECEAE4] rounded-lg">
                {([3, 5, 7, 12] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setMaxFret(f)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                      maxFret === f
                        ? 'bg-white text-[#1C1917] shadow-sm'
                        : 'text-[#57534E] hover:text-[#1C1917]'
                    }`}
                  >
                    0–{f}
                  </button>
                ))}
              </div>
            </div>

            {/* Hint mode */}
            <div className="space-y-2">
              <span className="text-xs font-semibold text-[#57534E]">Prompt hints</span>
              <div className="inline-flex flex-wrap p-1 bg-[#ECEAE4] rounded-lg">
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
                        ? 'bg-white text-[#1C1917] shadow-sm'
                        : 'text-[#57534E] hover:text-[#1C1917]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Round timer */}
            <div className="space-y-2">
              <span className="text-xs font-semibold text-[#57534E]">Round duration</span>
              <div className="flex flex-wrap items-center gap-3">
                <div className="inline-flex p-1 bg-[#ECEAE4] rounded-lg">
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
                          ? 'bg-white text-[#1C1917] shadow-sm'
                          : 'text-[#57534E] hover:text-[#1C1917]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <label className="inline-flex items-center gap-1.5 text-xs text-[#57534E] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={exactOctave}
                    onChange={(e) => setExactOctave(e.target.checked)}
                    className="accent-[#0F6B4E]"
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
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-xl bg-[#0F6B4E] text-white hover:bg-[#0B543D] transition-colors cursor-pointer"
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
          <div className="bg-white border border-[#E5E2DC] rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-5 text-sm tabular-nums">
              {durationSec > 0 && (
                <div className="inline-flex items-center gap-1.5 font-mono font-bold text-[#1C1917]">
                  <Timer className={`w-4 h-4 ${timeLeft <= 10 ? 'text-[#B91C1C]' : 'text-[#1D4ED8]'}`} />
                  <span className={timeLeft <= 10 ? 'text-[#B91C1C]' : ''}>{timeLeft}s</span>
                </div>
              )}
              <div>
                <span className="text-xs text-[#78716C] mr-1.5">Score</span>
                <strong className="font-mono text-[#1C1917]">{score}</strong>
              </div>
              <div className="inline-flex items-center gap-1">
                <Flame className={`w-4 h-4 ${streak >= 4 ? 'text-[#D97706]' : 'text-[#A8A29E]'}`} />
                <strong className="font-mono text-[#1C1917]">{streak}</strong>
              </div>
              <div>
                <span className="text-xs text-[#78716C] mr-1.5">Hits</span>
                <strong className="font-mono text-[#0F6B4E]">{hits}</strong>
              </div>
              <div>
                <span className="text-xs text-[#78716C] mr-1.5">Heard</span>
                <strong className="font-mono text-[#1C1917]">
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
                    ? 'border-[#B7DFCF] bg-[#F3FAF7] text-[#0F6B4E]'
                    : 'border-[#D6D3CD] bg-white text-[#57534E]'
                }`}
              >
                {micActive ? <Mic className="w-3.5 h-3.5" /> : <MicOff className="w-3.5 h-3.5" />}
                {micActive ? 'Mic on' : 'Mic off'}
              </button>
              <button
                type="button"
                onClick={() => setPhase('summary')}
                className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-[#D6D3CD] bg-white text-[#1C1917] hover:bg-[#F3F1EC] cursor-pointer"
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

          {/* Main Target Display */}
          <div
            className={`rounded-2xl border p-8 sm:p-10 text-center transition-colors duration-150 ${
              flash === 'hit'
                ? 'bg-[#F3FAF7] border-[#0F6B4E]'
                : flash === 'miss'
                ? 'bg-[#FEF6F6] border-[#B91C1C]'
                : 'bg-white border-[#E5E2DC]'
            }`}
          >
            <p className="text-xs font-medium text-[#78716C] mb-2">
              {hintMode === 'note'
                ? 'Play this note anywhere on your selected strings'
                : hintMode === 'position'
                ? 'Play this exact string and fret'
                : 'Play this note on your guitar'}
            </p>
            <div className="flex flex-wrap items-baseline justify-center gap-4">
              {hintMode !== 'position' && (
                <span className="font-serif text-6xl sm:text-7xl font-semibold text-[#1C1917] tracking-tight">
                  {target.label}
                </span>
              )}
              {hintMode !== 'note' && (
                <span className="font-mono text-2xl sm:text-3xl font-semibold text-[#1D4ED8] tabular-nums">
                  String {target.stringNumber} · {target.fret === 0 ? 'Open' : `Fret ${target.fret}`}
                </span>
              )}
            </div>
            <div className="mt-5 flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => guitarSynth.playMidi(target.midi, 1.0, 0.25)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-[#D6D3CD] bg-[#FBFAF7] text-[#1C1917] hover:bg-[#EFECE6] cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" />
                Hear pitch
              </button>
              <button
                type="button"
                onClick={() => setTarget(pickNextTarget(target.midi))}
                className="px-3 py-1.5 text-xs font-medium rounded-lg border border-[#E5E2DC] text-[#57534E] hover:text-[#1C1917] cursor-pointer"
              >
                Skip
              </button>
            </div>
          </div>

          {/* Interactive Tap Fretboard */}
          <div className="bg-white border border-[#E5E2DC] rounded-2xl p-4 space-y-2 overflow-x-auto">
            <p className="text-[11px] text-[#78716C]">
              Tap any position below to check or play without a mic:
            </p>
            <div className="min-w-[520px] space-y-1">
              {/* Fret header */}
              <div
                className="grid gap-1 text-[10px] font-mono text-[#78716C] text-center"
                style={{ gridTemplateColumns: `56px repeat(${displayFrets.length}, minmax(36px, 1fr))` }}
              >
                <span />
                {displayFrets.map((f) => (
                  <span key={f}>{f === 0 ? 'Open' : `F${f}`}</span>
                ))}
              </div>
              {([1, 2, 3, 4, 5, 6] as const).map((sn) => {
                const info = GUITAR_STRINGS.find((s) => s.stringNumber === sn)!;
                const enabled = selectedStrings.includes(sn);
                return (
                  <div
                    key={sn}
                    className={`grid gap-1 items-center ${enabled ? '' : 'opacity-30'}`}
                    style={{ gridTemplateColumns: `56px repeat(${displayFrets.length}, minmax(36px, 1fr))` }}
                  >
                    <span className="text-[11px] font-mono font-semibold text-[#57534E] text-right pr-2">
                      S{sn} ({info.name})
                    </span>
                    {displayFrets.map((f) => {
                      const isTargetSpot =
                        hintMode !== 'note' && target.stringNumber === sn && target.fret === f;
                      return (
                        <button
                          key={f}
                          type="button"
                          onClick={() => handleTapFret(sn, f)}
                          className={`h-8 rounded-md text-[11px] font-mono transition-colors cursor-pointer border ${
                            isTargetSpot
                              ? 'bg-[#1D4ED8]/15 border-[#1D4ED8] text-[#1D4ED8] font-bold'
                              : f === 0
                              ? 'bg-[#F3F1EC] border-[#D6D3CD] text-[#57534E] hover:bg-[#E8E5DE]'
                              : 'bg-[#FBFAF7] border-[#E5E2DC] text-[#57534E] hover:bg-[#EFECE6]'
                          }`}
                        >
                          {hintMode === 'note' ? '' : f}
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
        <div className="bg-white border border-[#E5E2DC] rounded-2xl p-8 text-center space-y-6 max-w-xl mx-auto">
          <Trophy className="w-10 h-10 text-[#D97706] mx-auto" />
          <div className="space-y-1">
            <h2 className="font-serif text-3xl font-semibold text-[#1C1917]">Sprint Complete</h2>
            <p className="text-sm text-[#57534E]">
              {durationSec === 0 ? 'Endless session' : `${durationSec}-second sprint`} · Frets 0–{maxFret}
            </p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 border-y border-[#EFECE6] tabular-nums">
            <div>
              <div className="font-mono text-2xl font-bold text-[#1C1917]">{score}</div>
              <div className="text-xs text-[#78716C]">Score</div>
            </div>
            <div>
              <div className="font-mono text-2xl font-bold text-[#0F6B4E]">{hits}</div>
              <div className="text-xs text-[#78716C]">Hits</div>
            </div>
            <div>
              <div className="font-mono text-2xl font-bold text-[#1C1917]">{accuracy}%</div>
              <div className="text-xs text-[#78716C]">Accuracy</div>
            </div>
            <div>
              <div className="font-mono text-2xl font-bold text-[#1D4ED8]">
                {avgReaction !== null ? `${avgReaction}ms` : '—'}
              </div>
              <div className="text-xs text-[#78716C]">Avg speed</div>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={startGame}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 text-sm font-semibold rounded-xl bg-[#0F6B4E] text-white hover:bg-[#0B543D] cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Play Again
            </button>
            <button
              type="button"
              onClick={() => setPhase('menu')}
              className="px-4 py-2.5 text-sm font-semibold rounded-xl border border-[#D6D3CD] bg-white text-[#1C1917] hover:bg-[#F3F1EC] cursor-pointer"
            >
              Settings
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
