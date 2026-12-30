import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Mic,
  MicOff,
  Play,
  RotateCcw,
  Trophy,
  Volume2,
} from 'lucide-react';
import { GUITAR_STRINGS, PitchReading, midiToNoteLabel } from '../../types/music';
import { guitarSynth } from '../../audio/guitarSynth';
import { MicPermissionBanner } from '../MicPermissionBanner';

type MemoryDifficulty = 'open' | 'first-three' | 'first-five';
type GamePhase = 'menu' | 'showing' | 'listening' | 'success' | 'gameover';

interface SequenceStep {
  stringNumber: 1 | 2 | 3 | 4 | 5 | 6;
  fret: number;
  midi: number;
  label: string;
}

const SAVE_KEY = 'corda-note-fret-memory-v1';

function loadBestRound(): number {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    const val = raw ? Number(raw) : 0;
    return Number.isFinite(val) ? val : 0;
  } catch {
    return 0;
  }
}

function saveBestRound(round: number): void {
  try {
    localStorage.setItem(SAVE_KEY, String(round));
  } catch {
    // ignore
  }
}

const STRING_COLORS: Record<1 | 2 | 3 | 4 | 5 | 6, string> = {
  1: '#0F6B4E',
  2: '#0284C7',
  3: '#4F46E5',
  4: '#D97706',
  5: '#EA580C',
  6: '#BE123C',
};

interface FretMemoryGameProps {
  micActive: boolean;
  micError: string | null;
  micPermission: 'prompt' | 'granted' | 'denied' | 'unsupported';
  latestPitch: PitchReading | null;
  onStartMic: () => Promise<boolean>;
  onStopMic: () => void;
  onRegisterMicHandler: (handler: ((reading: PitchReading) => void) | null) => void;
  onBackToHub: () => void;
}

export const FretMemoryGame: React.FC<FretMemoryGameProps> = ({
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
  const [difficulty, setDifficulty] = useState<MemoryDifficulty>('open');
  const [bestRound, setBestRound] = useState<number>(loadBestRound);
  const [sequence, setSequence] = useState<SequenceStep[]>([]);
  const [inputIndex, setInputIndex] = useState(0);
  const [litStep, setLitStep] = useState<SequenceStep | null>(null);
  const [statusMessage, setStatusMessage] = useState('');

  const timersRef = useRef<number[]>([]);
  const phaseRef = useRef(phase);
  const seqRef = useRef(sequence);
  const inputIdxRef = useRef(inputIndex);
  const cooldownRef = useRef(0);
  const holdRef = useRef<{ midi: number; start: number } | null>(null);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);
  useEffect(() => {
    seqRef.current = sequence;
  }, [sequence]);
  useEffect(() => {
    inputIdxRef.current = inputIndex;
  }, [inputIndex]);

  const clearTimers = useCallback(() => {
    for (const id of timersRef.current) window.clearTimeout(id);
    timersRef.current = [];
  }, []);

  useEffect(() => () => clearTimers(), [clearTimers]);

  const maxFret = difficulty === 'open' ? 0 : difficulty === 'first-three' ? 3 : 5;

  const generateStep = useCallback((): SequenceStep => {
    const strNum = ([6, 5, 4, 3, 2, 1] as const)[Math.floor(Math.random() * 6)];
    const fret = maxFret === 0 ? 0 : Math.floor(Math.random() * (maxFret + 1));
    const info = GUITAR_STRINGS.find((s) => s.stringNumber === strNum)!;
    const midi = info.openMidi + fret;
    return {
      stringNumber: strNum,
      fret,
      midi,
      label: midiToNoteLabel(midi).replace('#', '♯'),
    };
  }, [maxFret]);

  const playSequence = useCallback(
    (seq: SequenceStep[]) => {
      clearTimers();
      setPhase('showing');
      setInputIndex(0);
      setLitStep(null);
      setStatusMessage('Watch and listen closely…');

      const stepMs = 780;
      seq.forEach((step, idx) => {
        const startId = window.setTimeout(() => {
          setLitStep(step);
          guitarSynth.playMidi(step.midi, 0.62, 0.28);
        }, 350 + idx * stepMs);
        const endId = window.setTimeout(() => {
          setLitStep(null);
        }, 350 + idx * stepMs + 500);
        timersRef.current.push(startId, endId);
      });

      const doneId = window.setTimeout(() => {
        setLitStep(null);
        setPhase('listening');
        setStatusMessage(`Your turn — play note 1 of ${seq.length}`);
        cooldownRef.current = performance.now() + 180;
        holdRef.current = null;
      }, 350 + seq.length * stepMs + 140);
      timersRef.current.push(doneId);
    },
    [clearTimers]
  );

  const startGame = () => {
    const first = [generateStep()];
    setSequence(first);
    if (!micActive && micPermission !== 'denied' && micPermission !== 'unsupported') {
      void onStartMic();
    }
    playSequence(first);
  };

  const advanceInput = useCallback(
    (playedMidi: number) => {
      const seq = seqRef.current;
      const idx = inputIdxRef.current;
      const expected = seq[idx];
      if (!expected) return;

      const isMatch = ((playedMidi - expected.midi) % 12 + 12) % 12 === 0 && Math.abs(playedMidi - expected.midi) <= 12
        ? playedMidi === expected.midi
        : false;

      if (isMatch) {
        cooldownRef.current = performance.now() + 260;
        holdRef.current = null;
        setLitStep(expected);
        window.setTimeout(() => setLitStep(null), 260);
        guitarSynth.playMatchedChime();

        if (idx + 1 >= seq.length) {
          const clearedRound = seq.length;
          if (clearedRound > bestRound) {
            setBestRound(clearedRound);
            saveBestRound(clearedRound);
          }
          setPhase('success');
          setStatusMessage(`Round ${clearedRound} cleared! Adding next note…`);
          const nextTimer = window.setTimeout(() => {
            const nextSeq = [...seq, generateStep()];
            setSequence(nextSeq);
            playSequence(nextSeq);
          }, 950);
          timersRef.current.push(nextTimer);
        } else {
          setInputIndex(idx + 1);
          setStatusMessage(`Nice! Now play note ${idx + 2} of ${seq.length}`);
        }
      } else {
        guitarSynth.playGentleMiss();
        setPhase('gameover');
        setStatusMessage(`Expected ${expected.label} (S${expected.stringNumber} · ${expected.fret === 0 ? 'Open' : `Fret ${expected.fret}`})`);
      }
    },
    [bestRound, generateStep, playSequence]
  );

  // Live microphone input
  useEffect(() => {
    if (phase !== 'listening') {
      onRegisterMicHandler(null);
      return;
    }
    const handler = (reading: PitchReading) => {
      if (phaseRef.current !== 'listening') return;
      const seq = seqRef.current;
      const expected = seq[inputIdxRef.current];
      if (!expected) return;
      const now = performance.now();
      if (now < cooldownRef.current) return;

      if (reading.midi === expected.midi && Math.abs(reading.cents) <= 42) {
        if (!holdRef.current || holdRef.current.midi !== reading.midi) {
          holdRef.current = { midi: reading.midi, start: now };
        } else if (now - holdRef.current.start >= 70) {
          advanceInput(reading.midi);
        }
      } else {
        holdRef.current = null;
      }
    };
    onRegisterMicHandler(handler);
    return () => onRegisterMicHandler(null);
  }, [phase, onRegisterMicHandler, advanceInput]);

  const handleTap = (strNum: 1 | 2 | 3 | 4 | 5 | 6, fret: number) => {
    const info = GUITAR_STRINGS.find((s) => s.stringNumber === strNum)!;
    const midi = info.openMidi + fret;
    guitarSynth.playMidi(midi, 0.7, 0.25);
    if (phaseRef.current !== 'listening') return;
    advanceInput(midi);
  };

  const fretColumns = Array.from({ length: maxFret + 1 }, (_, i) => i);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => {
            clearTimers();
            onBackToHub();
          }}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-[#D6D3CD] bg-white text-[#1C1917] hover:bg-[#F3F1EC] cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          All Games
        </button>
        <div className="text-xs text-[#57534E] tabular-nums">
          Best sequence: <strong className="text-[#0F6B4E]">{bestRound} notes</strong>
        </div>
      </div>

      {phase === 'menu' && (
        <div className="bg-white border border-[#E5E2DC] rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="space-y-1.5 max-w-xl">
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1C1917]">
              Note Memory Match
            </h2>
            <p className="text-sm text-[#57534E] leading-relaxed">
              Ear training meets fretboard recall. Watch and listen to a growing sequence of guitar notes, then play the pattern back on your guitar or by tapping the neck.
            </p>
          </div>

          <div className="space-y-2">
            <span className="text-xs font-semibold text-[#57534E]">Difficulty</span>
            <div className="inline-flex flex-wrap p-1 bg-[#ECEAE4] rounded-lg">
              {(
                [
                  ['open', 'Starter · Open strings'],
                  ['first-three', 'Easy · Frets 0–3'],
                  ['first-five', 'Challenge · Frets 0–5'],
                ] as const
              ).map(([d, label]) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDifficulty(d)}
                  className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                    difficulty === d
                      ? 'bg-white text-[#1C1917] shadow-sm'
                      : 'text-[#57534E] hover:text-[#1C1917]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={startGame}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-xl bg-[#0F6B4E] text-white hover:bg-[#0B543D] transition-colors cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            Start Memory Game
          </button>
        </div>
      )}

      {(phase === 'showing' || phase === 'listening' || phase === 'success') && (
        <div className="space-y-4">
          <div className="bg-white border border-[#E5E2DC] rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-4 text-sm tabular-nums">
              <span>
                Round <strong className="font-mono text-[#1C1917]">{sequence.length}</strong>
              </span>
              <span className="text-[#57534E]">{statusMessage}</span>
            </div>
            <div className="flex items-center gap-2">
              {phase === 'listening' && (
                <button
                  type="button"
                  onClick={() => playSequence(sequence)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-[#D6D3CD] bg-[#FBFAF7] text-[#1C1917] hover:bg-[#EFECE6] cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  Replay
                </button>
              )}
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

          {/* Sequence Progress Dots */}
          <div className="flex flex-wrap items-center justify-center gap-2 py-2">
            {sequence.map((step, i) => {
              const done = i < inputIndex || phase === 'success';
              const isLit = litStep === step && phase === 'showing';
              return (
                <div
                  key={i}
                  className={`w-10 h-10 rounded-full border-2 flex items-center justify-center font-mono text-xs font-bold transition-transform ${
                    isLit
                      ? 'scale-110 text-white border-[#1C1917]'
                      : done
                      ? 'bg-[#0F6B4E]/15 border-[#0F6B4E] text-[#0F6B4E]'
                      : i === inputIndex && phase === 'listening'
                      ? 'bg-[#1D4ED8]/10 border-[#1D4ED8] text-[#1D4ED8]'
                      : 'bg-white border-[#E5E2DC] text-[#A8A29E]'
                  }`}
                  style={isLit ? { backgroundColor: STRING_COLORS[step.stringNumber] } : undefined}
                >
                  {done || isLit ? step.label : i + 1}
                </div>
              );
            })}
          </div>

          {/* Interactive Neck Grid */}
          <div className="bg-white border border-[#E5E2DC] rounded-2xl p-5 overflow-x-auto">
            <div className="min-w-[360px] max-w-2xl mx-auto space-y-2">
              <div
                className="grid gap-2 text-[11px] font-mono text-[#78716C] text-center"
                style={{ gridTemplateColumns: `64px repeat(${fretColumns.length}, minmax(56px, 1fr))` }}
              >
                <span />
                {fretColumns.map((f) => (
                  <span key={f}>{f === 0 ? 'Open' : `Fret ${f}`}</span>
                ))}
              </div>
              {([1, 2, 3, 4, 5, 6] as const).map((sn) => {
                const info = GUITAR_STRINGS.find((s) => s.stringNumber === sn)!;
                return (
                  <div
                    key={sn}
                    className="grid gap-2 items-center"
                    style={{ gridTemplateColumns: `64px repeat(${fretColumns.length}, minmax(56px, 1fr))` }}
                  >
                    <span className="text-xs font-mono font-semibold text-[#57534E] text-right pr-2">
                      S{sn} · {info.name}
                    </span>
                    {fretColumns.map((f) => {
                      const isLit = litStep?.stringNumber === sn && litStep?.fret === f;
                      const label = midiToNoteLabel(info.openMidi + f).replace('#', '♯');
                      return (
                        <button
                          key={f}
                          type="button"
                          onClick={() => handleTap(sn, f)}
                          className={`h-11 rounded-xl border text-xs font-mono font-semibold transition-all cursor-pointer ${
                            isLit
                              ? 'text-white border-[#1C1917] scale-[1.04] shadow-md'
                              : 'bg-[#FBFAF7] border-[#D6D3CD] text-[#44403C] hover:bg-[#EFECE6]'
                          }`}
                          style={isLit ? { backgroundColor: STRING_COLORS[sn] } : undefined}
                        >
                          {isLit ? label : f === 0 ? info.name : `F${f}`}
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </div>
            {latestPitch && phase === 'listening' && (
              <p className="text-center text-xs text-[#78716C] mt-4 font-mono">
                Mic heard: <strong className="text-[#1C1917]">{latestPitch.label.replace('#', '♯')}</strong>
              </p>
            )}
          </div>
        </div>
      )}

      {phase === 'gameover' && (
        <div className="bg-white border border-[#E5E2DC] rounded-2xl p-8 text-center space-y-5 max-w-md mx-auto">
          <Trophy className="w-9 h-9 text-[#D97706] mx-auto" />
          <div className="space-y-1">
            <h2 className="font-serif text-2xl font-semibold text-[#1C1917]">
              Cleared {Math.max(0, sequence.length - 1)} {sequence.length - 1 === 1 ? 'note' : 'notes'}
            </h2>
            <p className="text-sm text-[#57534E]">{statusMessage}</p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={startGame}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 text-sm font-semibold rounded-xl bg-[#0F6B4E] text-white hover:bg-[#0B543D] cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Try Again
            </button>
            <button
              type="button"
              onClick={() => setPhase('menu')}
              className="px-4 py-2.5 text-sm font-semibold rounded-xl border border-[#D6D3CD] bg-white text-[#1C1917] hover:bg-[#F3F1EC] cursor-pointer"
            >
              Change Level
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
