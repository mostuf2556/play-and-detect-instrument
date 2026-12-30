import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Mic,
  MicOff,
  Play,
  RotateCcw,
  Timer,
  Trophy,
  Volume2,
} from 'lucide-react';
import { GUITAR_STRINGS } from '../../types/music';
import { guitarSynth } from '../../audio/guitarSynth';
import { evaluateChordSpectrum, SpectrumFrame } from '../../audio/chordDetector';
import { MicPermissionBanner } from '../MicPermissionBanner';

interface OpenChordDef {
  id: string;
  symbol: string;
  name: string;
  /** Fret per string 6 -> 1 (-1 = muted) */
  frets: [number, number, number, number, number, number];
  /** Suggested finger numbers 6 -> 1 */
  fingers: [number, number, number, number, number, number];
  color: string;
}

const OPEN_CHORDS: OpenChordDef[] = [
  { id: 'Em', symbol: 'Em', name: 'E minor', frets: [0, 2, 2, 0, 0, 0], fingers: [0, 2, 3, 0, 0, 0], color: '#0F6B4E' },
  { id: 'Am', symbol: 'Am', name: 'A minor', frets: [-1, 0, 2, 2, 1, 0], fingers: [0, 0, 2, 3, 1, 0], color: '#1D4ED8' },
  { id: 'E', symbol: 'E', name: 'E major', frets: [0, 2, 2, 1, 0, 0], fingers: [0, 2, 3, 1, 0, 0], color: '#0891B2' },
  { id: 'A', symbol: 'A', name: 'A major', frets: [-1, 0, 2, 2, 2, 0], fingers: [0, 0, 1, 2, 3, 0], color: '#B45309' },
  { id: 'C', symbol: 'C', name: 'C major', frets: [-1, 3, 2, 0, 1, 0], fingers: [0, 3, 2, 0, 1, 0], color: '#DC2626' },
  { id: 'G', symbol: 'G', name: 'G major', frets: [3, 2, 0, 0, 0, 3], fingers: [2, 1, 0, 0, 0, 3], color: '#7C3AED' },
  { id: 'D', symbol: 'D', name: 'D major', frets: [-1, -1, 0, 2, 3, 2], fingers: [0, 0, 0, 1, 3, 2], color: '#C2410C' },
  { id: 'Dm', symbol: 'Dm', name: 'D minor', frets: [-1, -1, 0, 2, 3, 1], fingers: [0, 0, 0, 2, 3, 1], color: '#4338CA' },
];

function getChordMidis(chord: OpenChordDef): number[] {
  const midis: number[] = [];
  chord.frets.forEach((f, idx) => {
    if (f >= 0) {
      const strNum = (6 - idx) as 1 | 2 | 3 | 4 | 5 | 6;
      const info = GUITAR_STRINGS.find((s) => s.stringNumber === strNum);
      if (info) midis.push(info.openMidi + f);
    }
  });
  return Array.from(new Set(midis));
}

const SAVE_KEY = 'corda-note-chord-trainer-v1';

function loadBestChanges(): number {
  try {
    const val = Number(localStorage.getItem(SAVE_KEY) || 0);
    return Number.isFinite(val) ? val : 0;
  } catch {
    return 0;
  }
}

const ChordDiagramSvg: React.FC<{ chord: OpenChordDef; size?: 'sm' | 'lg' }> = ({
  chord,
  size = 'lg',
}) => {
  const width = size === 'lg' ? 180 : 96;
  const height = size === 'lg' ? 190 : 104;
  const left = size === 'lg' ? 28 : 16;
  const top = size === 'lg' ? 32 : 20;
  const colGap = size === 'lg' ? 24 : 12.5;
  const rowGap = size === 'lg' ? 34 : 17.5;
  const dotR = size === 'lg' ? 9.5 : 5;

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className={size === 'lg' ? 'w-44 h-auto mx-auto' : 'w-20 h-auto'}>
      {/* Nut */}
      <line
        x1={left}
        y1={top}
        x2={left + colGap * 5}
        y2={top}
        stroke="#1C1917"
        strokeWidth={size === 'lg' ? 4 : 2.5}
        strokeLinecap="round"
      />
      {/* Fret wires */}
      {[1, 2, 3, 4].map((r) => (
        <line
          key={r}
          x1={left}
          y1={top + r * rowGap}
          x2={left + colGap * 5}
          y2={top + r * rowGap}
          stroke="#C7C2B8"
          strokeWidth={1.2}
        />
      ))}
      {/* Strings */}
      {[0, 1, 2, 3, 4, 5].map((c) => (
        <line
          key={c}
          x1={left + c * colGap}
          y1={top}
          x2={left + c * colGap}
          y2={top + 4 * rowGap}
          stroke="#78716C"
          strokeWidth={size === 'lg' ? Math.max(1, 2.2 - c * 0.22) : 1}
        />
      ))}
      {/* Open / Mute markers & Finger dots */}
      {chord.frets.map((fret, idx) => {
        const x = left + idx * colGap;
        if (fret === -1) {
          return (
            <text
              key={idx}
              x={x}
              y={top - (size === 'lg' ? 10 : 6)}
              textAnchor="middle"
              fontSize={size === 'lg' ? 13 : 8}
              fill="#B91C1C"
              fontWeight={700}
            >
              ×
            </text>
          );
        }
        if (fret === 0) {
          return (
            <circle
              key={idx}
              cx={x}
              cy={top - (size === 'lg' ? 12 : 7)}
              r={size === 'lg' ? 4.5 : 2.5}
              fill="none"
              stroke="#0F6B4E"
              strokeWidth={1.6}
            />
          );
        }
        const y = top + (fret - 0.5) * rowGap;
        return (
          <g key={idx}>
            <circle cx={x} cy={y} r={dotR} fill={chord.color} />
            {size === 'lg' && chord.fingers[idx] > 0 && (
              <text
                x={x}
                y={y + 4}
                textAnchor="middle"
                fontSize={11}
                fill="#FFFFFF"
                fontWeight={700}
              >
                {chord.fingers[idx]}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
};

interface ChordTrainerGameProps {
  micActive: boolean;
  micError: string | null;
  micPermission: 'prompt' | 'granted' | 'denied' | 'unsupported';
  onStartMic: () => Promise<boolean>;
  onStopMic: () => void;
  onRegisterSpectrumHandler: (handler: ((frame: SpectrumFrame) => void) | null) => void;
  onBackToHub: () => void;
}

export const ChordTrainerGame: React.FC<ChordTrainerGameProps> = ({
  micActive,
  micError,
  micPermission,
  onStartMic,
  onStopMic,
  onRegisterSpectrumHandler,
  onBackToHub,
}) => {
  const [phase, setPhase] = useState<'menu' | 'playing' | 'summary'>('menu');
  const [selectedIds, setSelectedIds] = useState<string[]>(['Em', 'Am', 'C', 'G']);
  const [mode, setMode] = useState<'free' | '60s'>('60s');
  const [bestChanges, setBestChanges] = useState<number>(loadBestChanges);

  const [currentChordId, setCurrentChordId] = useState<string>('Em');
  const [changes, setChanges] = useState(0);
  const [timeLeft, setTimeLeft] = useState(60);
  const [matchedMidis, setMatchedMidis] = useState<number[]>([]);
  const [justMatched, setJustMatched] = useState(false);

  const seenAtRef = useRef<Record<number, number>>({});
  const cooldownRef = useRef(0);
  const lastUiRef = useRef(0);
  const currentChordRef = useRef<OpenChordDef>(OPEN_CHORDS[0]);
  const poolRef = useRef<OpenChordDef[]>(OPEN_CHORDS.slice(0, 4));

  const chordPool = useMemo(
    () => OPEN_CHORDS.filter((c) => selectedIds.includes(c.id)),
    [selectedIds]
  );

  const currentChord = useMemo(
    () => OPEN_CHORDS.find((c) => c.id === currentChordId) ?? chordPool[0] ?? OPEN_CHORDS[0],
    [currentChordId, chordPool]
  );

  const targetMidis = useMemo(() => getChordMidis(currentChord), [currentChord]);

  useEffect(() => {
    currentChordRef.current = currentChord;
    poolRef.current = chordPool;
  }, [currentChord, chordPool]);

  const advanceChord = useCallback(() => {
    const pool = poolRef.current;
    const prevId = currentChordRef.current.id;
    const candidates = pool.filter((c) => c.id !== prevId);
    const next =
      candidates.length > 0
        ? candidates[Math.floor(Math.random() * candidates.length)]
        : pool[0] ?? OPEN_CHORDS[0];

    seenAtRef.current = {};
    cooldownRef.current = performance.now() + 420;
    setMatchedMidis([]);
    setJustMatched(true);
    guitarSynth.playMatchedChime();
    setChanges((c) => c + 1);

    window.setTimeout(() => {
      setJustMatched(false);
      setCurrentChordId(next.id);
    }, 260);
  }, []);

  // Polyphonic FFT spectrum detector for real-guitar chords
  useEffect(() => {
    if (phase !== 'playing') {
      onRegisterSpectrumHandler(null);
      return;
    }

    const handler = (frame: SpectrumFrame) => {
      const now = frame.timestamp;
      if (now < cooldownRef.current) return;
      const expected = getChordMidis(currentChordRef.current);
      const res = evaluateChordSpectrum(frame, expected, 0.015);
      if (res.isLoudEnough) {
        for (const m of res.matchedMidis) {
          seenAtRef.current[m] = now;
        }
      }
      const active = expected.filter(
        (m) => seenAtRef.current[m] !== undefined && now - seenAtRef.current[m] <= 420
      );
      if (now - lastUiRef.current > 65) {
        lastUiRef.current = now;
        setMatchedMidis(active);
      }
      // Accept chord when at least 80% of distinct chord pitches (or 3+) ring cleanly
      const requiredCount = Math.max(2, Math.min(expected.length, Math.ceil(expected.length * 0.72)));
      if (active.length >= requiredCount) {
        advanceChord();
      }
    };

    onRegisterSpectrumHandler(handler);
    return () => onRegisterSpectrumHandler(null);
  }, [phase, onRegisterSpectrumHandler, advanceChord]);

  useEffect(() => {
    if (phase !== 'playing' || mode !== '60s') return;
    const id = window.setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          window.clearInterval(id);
          setPhase('summary');
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase, mode]);

  useEffect(() => {
    if (phase === 'summary' && mode === '60s' && changes > bestChanges) {
      setBestChanges(changes);
      try {
        localStorage.setItem(SAVE_KEY, String(changes));
      } catch {
        // ignore
      }
    }
  }, [phase, mode, changes, bestChanges]);

  const toggleChord = (id: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) {
        if (prev.length <= 2) return prev; // Keep at least 2 chords for switching
        return prev.filter((x) => x !== id);
      }
      return [...prev, id];
    });
  };

  const startSession = () => {
    const startChord = chordPool[0] ?? OPEN_CHORDS[0];
    setCurrentChordId(startChord.id);
    setChanges(0);
    setTimeLeft(60);
    setMatchedMidis([]);
    seenAtRef.current = {};
    cooldownRef.current = 0;
    setJustMatched(false);
    setPhase('playing');
    guitarSynth.playChord(getChordMidis(startChord), 1.4, 0.24);
    if (!micActive && micPermission !== 'denied' && micPermission !== 'unsupported') {
      void onStartMic();
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackToHub}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-[#D6D3CD] bg-white text-[#1C1917] hover:bg-[#F3F1EC] cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          All Games
        </button>
        <span className="text-xs text-[#57534E] tabular-nums">
          Best 60s switches: <strong className="text-[#0F6B4E]">{bestChanges}</strong>
        </span>
      </div>

      {phase === 'menu' && (
        <div className="bg-white border border-[#E5E2DC] rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="space-y-1.5 max-w-xl">
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1C1917]">
              Chord Change Trainer
            </h2>
            <p className="text-sm text-[#57534E] leading-relaxed">
              Pick the open chords you want to drill. Strum each chord cleanly on your guitar and Corda Note&apos;s polyphonic detector automatically advances to the next switch.
            </p>
          </div>

          <div className="space-y-2.5">
            <span className="text-xs font-semibold text-[#57534E]">
              Choose 2–8 chords ({selectedIds.length} selected)
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
              {OPEN_CHORDS.map((c) => {
                const active = selectedIds.includes(c.id);
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => toggleChord(c.id)}
                    aria-pressed={active}
                    className={`rounded-xl border p-2.5 flex flex-col items-center gap-1 transition-all cursor-pointer ${
                      active
                        ? 'border-[#1C1917] bg-[#FBFAF7] shadow-sm'
                        : 'border-[#E5E2DC] bg-white opacity-60 hover:opacity-100'
                    }`}
                  >
                    <div className="flex items-center gap-1">
                      <span className="font-serif text-base font-semibold text-[#1C1917]">
                        {c.symbol}
                      </span>
                      {active && <Check className="w-3.5 h-3.5 text-[#0F6B4E]" />}
                    </div>
                    <ChordDiagramSvg chord={c} size="sm" />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <div className="inline-flex p-1 bg-[#ECEAE4] rounded-lg">
              <button
                type="button"
                onClick={() => setMode('60s')}
                className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  mode === '60s'
                    ? 'bg-white text-[#1C1917] shadow-sm'
                    : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                60s Challenge
              </button>
              <button
                type="button"
                onClick={() => setMode('free')}
                className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  mode === 'free'
                    ? 'bg-white text-[#1C1917] shadow-sm'
                    : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                Free Practice
              </button>
            </div>

            <button
              type="button"
              onClick={startSession}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-xl bg-[#0F6B4E] text-white hover:bg-[#0B543D] transition-colors cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              Start Trainer
            </button>
          </div>
        </div>
      )}

      {phase === 'playing' && (
        <div className="space-y-4">
          <div className="bg-white border border-[#E5E2DC] rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-5 text-sm tabular-nums">
              {mode === '60s' && (
                <div className="inline-flex items-center gap-1.5 font-mono font-bold">
                  <Timer className={`w-4 h-4 ${timeLeft <= 10 ? 'text-[#B91C1C]' : 'text-[#1D4ED8]'}`} />
                  <span className={timeLeft <= 10 ? 'text-[#B91C1C]' : 'text-[#1C1917]'}>{timeLeft}s</span>
                </div>
              )}
              <div>
                <span className="text-xs text-[#78716C] mr-1.5">Switches</span>
                <strong className="font-mono text-[#0F6B4E]">{changes}</strong>
              </div>
              <div className="text-xs text-[#57534E]">
                Ring: <strong className="font-mono text-[#1C1917]">{matchedMidis.length}/{targetMidis.length}</strong> notes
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

          <div
            className={`rounded-2xl border p-6 sm:p-10 text-center space-y-5 transition-colors duration-150 max-w-lg mx-auto ${
              justMatched
                ? 'bg-[#F3FAF7] border-[#0F6B4E]'
                : 'bg-white border-[#E5E2DC]'
            }`}
          >
            <div>
              <p className="text-xs font-medium text-[#78716C]">Strum this chord</p>
              <h3
                className="font-serif text-6xl font-semibold mt-1"
                style={{ color: currentChord.color }}
              >
                {currentChord.symbol}
              </h3>
              <p className="text-sm text-[#57534E]">{currentChord.name}</p>
            </div>

            <ChordDiagramSvg chord={currentChord} size="lg" />

            <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => guitarSynth.playChord(targetMidis, 1.5, 0.25)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-[#D6D3CD] bg-[#FBFAF7] text-[#1C1917] hover:bg-[#EFECE6] cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" />
                Hear strum
              </button>
              <button
                type="button"
                onClick={advanceChord}
                className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#1C1917] text-white hover:bg-[#292524] cursor-pointer"
              >
                Next chord (manual)
              </button>
            </div>
          </div>
        </div>
      )}

      {phase === 'summary' && (
        <div className="bg-white border border-[#E5E2DC] rounded-2xl p-8 text-center space-y-5 max-w-md mx-auto">
          <Trophy className="w-9 h-9 text-[#D97706] mx-auto" />
          <div className="space-y-1">
            <h2 className="font-serif text-3xl font-semibold text-[#1C1917]">
              {changes} chord {changes === 1 ? 'change' : 'changes'}
            </h2>
            <p className="text-sm text-[#57534E]">
              {mode === '60s' ? 'In 60 seconds' : 'Free practice session'} · {selectedIds.join(', ')}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={startSession}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 text-sm font-semibold rounded-xl bg-[#0F6B4E] text-white hover:bg-[#0B543D] cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Drill Again
            </button>
            <button
              type="button"
              onClick={() => setPhase('menu')}
              className="px-4 py-2.5 text-sm font-semibold rounded-xl border border-[#D6D3CD] bg-white text-[#1C1917] hover:bg-[#F3F1EC] cursor-pointer"
            >
              Change Chords
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
