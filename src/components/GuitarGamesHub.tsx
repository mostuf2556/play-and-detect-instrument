import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Play, Trophy } from 'lucide-react';
import { PitchReading } from '../types/music';
import { SpectrumFrame } from '../audio/chordDetector';
import { GuitarKidsGame } from './GuitarKidsGame';
import { FretSprintGame } from './games/FretSprintGame';
import { FretMemoryGame } from './games/FretMemoryGame';
import { ChordTrainerGame } from './games/ChordTrainerGame';

export type ActiveGuitarGameId = 'hub' | 'fretboard-drop' | 'sprint' | 'memory' | 'chords';

interface HubStats {
  dropStars: number;
  dropBestStreak: number;
  sprintBest30: number;
  sprintBest60: number;
  sprintBestStreak: number;
  memoryBestRound: number;
  chordBestChanges: number;
}

function readHubStats(): HubStats {
  const stats: HubStats = {
    dropStars: 0,
    dropBestStreak: 0,
    sprintBest30: 0,
    sprintBest60: 0,
    sprintBestStreak: 0,
    memoryBestRound: 0,
    chordBestChanges: 0,
  };

  try {
    const rawDrop = localStorage.getItem('corda-note-kid-game-v1');
    if (rawDrop) {
      const p = JSON.parse(rawDrop) as { totalStars?: unknown; bestStreak?: unknown };
      if (typeof p.totalStars === 'number') stats.dropStars = p.totalStars;
      if (typeof p.bestStreak === 'number') stats.dropBestStreak = p.bestStreak;
    }
  } catch {
    // ignore storage errors
  }

  try {
    const rawSprint = localStorage.getItem('corda-note-fret-sprint-v1');
    if (rawSprint) {
      const p = JSON.parse(rawSprint) as {
        bestScore30?: unknown;
        bestScore60?: unknown;
        bestStreak?: unknown;
      };
      if (typeof p.bestScore30 === 'number') stats.sprintBest30 = p.bestScore30;
      if (typeof p.bestScore60 === 'number') stats.sprintBest60 = p.bestScore60;
      if (typeof p.bestStreak === 'number') stats.sprintBestStreak = p.bestStreak;
    }
  } catch {
    // ignore storage errors
  }

  try {
    const val = Number(localStorage.getItem('corda-note-fret-memory-v1') || 0);
    if (Number.isFinite(val) && val > 0) stats.memoryBestRound = val;
  } catch {
    // ignore storage errors
  }

  try {
    const val = Number(localStorage.getItem('corda-note-chord-trainer-v1') || 0);
    if (Number.isFinite(val) && val > 0) stats.chordBestChanges = val;
  } catch {
    // ignore storage errors
  }

  return stats;
}

interface GuitarGamesHubProps {
  micActive: boolean;
  micError: string | null;
  micPermission: 'prompt' | 'granted' | 'denied' | 'unsupported';
  latestPitch: PitchReading | null;
  onStartMic: () => Promise<boolean>;
  onStopMic: () => void;
  onRegisterMicHandler: (handler: ((reading: PitchReading) => void) | null) => void;
  onRegisterSpectrumHandler: (handler: ((frame: SpectrumFrame) => void) | null) => void;
  onBackToPractice: () => void;
}

const FretboardDropPreview: React.FC = () => (
  <svg viewBox="0 0 180 86" className="w-full h-24 rounded-lg bg-[#27201A]" aria-hidden="true">
    {/* Fret wires */}
    {[24, 52, 80, 108, 136, 160].map((x) => (
      <line key={x} x1={x} y1={10} x2={x} y2={76} stroke="#574B40" strokeWidth={x === 24 ? 3 : 1.2} />
    ))}
    {/* Strings */}
    {[18, 29, 40, 51, 62, 73].map((y, idx) => (
      <line
        key={y}
        x1={14}
        y1={y}
        x2={170}
        y2={y}
        stroke="#B8AA9B"
        strokeOpacity={0.55}
        strokeWidth={0.8 + idx * 0.25}
      />
    ))}
    {/* Falling blocks & chord bar */}
    <rect x={112} y={13} width={20} height={10} rx={5} fill="#10B981" />
    <rect x={84} y={24} width={20} height={10} rx={5} fill="#0EA5E9" />
    <rect x={58} y={34} width={14} height={34} rx={7} fill="#7C3AED" fillOpacity={0.28} stroke="#A78BFA" strokeWidth={1.2} />
    <circle cx={65} cy={40} r={5} fill="#6366F1" />
    <circle cx={65} cy={51} r={5} fill="#F59E0B" />
    <circle cx={65} cy={62} r={5} fill="#F97316" />
    {/* Target ring */}
    <circle cx={24} cy={18} r={7} fill="none" stroke="#10B981" strokeWidth={1.8} strokeDasharray="3 2" />
  </svg>
);

const FretSprintPreview: React.FC = () => (
  <svg viewBox="0 0 180 86" className="w-full h-24 rounded-lg bg-[#F3F1EC]" aria-hidden="true">
    {/* Minimal neck lines */}
    {[22, 48, 74, 100, 126, 152].map((x, idx) => (
      <line key={x} x1={x} y1={14} x2={x} y2={72} stroke="#CFC9BD" strokeWidth={idx === 0 ? 3 : 1} />
    ))}
    {[20, 30, 40, 50, 60, 70].map((y) => (
      <line key={y} x1={18} y1={y} x2={164} y2={y} stroke="#B5ADA0" strokeWidth={1} />
    ))}
    {/* Highlighted target note */}
    <circle cx={87} cy={40} r={12} fill="#1D4ED8" fillOpacity={0.14} />
    <circle cx={87} cy={40} r={7.5} fill="#1D4ED8" />
    <text x={87} y={43} textAnchor="middle" fill="#FFFFFF" fontSize="8" fontFamily="monospace" fontWeight="700">
      D
    </text>
    {/* Stopwatch cue */}
    <circle cx={150} cy={22} r={11} fill="#FFFFFF" stroke="#E5E0D5" strokeWidth={1.2} />
    <line x1={150} y1={22} x2={150} y2={16} stroke="#1C1917" strokeWidth={1.5} strokeLinecap="round" />
    <line x1={150} y1={22} x2={154} y2={24} stroke="#1D4ED8" strokeWidth={1.5} strokeLinecap="round" />
  </svg>
);

const FretMemoryPreview: React.FC = () => (
  <svg viewBox="0 0 180 86" className="w-full h-24 rounded-lg bg-[#F3F1EC]" aria-hidden="true">
    {/* Sequence connector */}
    <path
      d="M36 52 L72 28 L108 56 L144 32"
      fill="none"
      stroke="#0F6B4E"
      strokeOpacity={0.35}
      strokeWidth={2}
      strokeDasharray="4 3"
    />
    {/* Glowing sequence dots */}
    <circle cx={36} cy={52} r={10} fill="#BE123C" />
    <text x={36} y={55.5} textAnchor="middle" fill="#FFFFFF" fontSize="9" fontFamily="monospace" fontWeight="700">
      1
    </text>
    <circle cx={72} cy={28} r={10} fill="#D97706" />
    <text x={72} y={31.5} textAnchor="middle" fill="#FFFFFF" fontSize="9" fontFamily="monospace" fontWeight="700">
      2
    </text>
    <circle cx={108} cy={56} r={10} fill="#0284C7" />
    <text x={108} y={59.5} textAnchor="middle" fill="#FFFFFF" fontSize="9" fontFamily="monospace" fontWeight="700">
      3
    </text>
    <circle cx={144} cy={32} r={12} fill="#0F6B4E" fillOpacity={0.18} />
    <circle cx={144} cy={32} r={9} fill="#0F6B4E" />
    <text x={144} y={35.5} textAnchor="middle" fill="#FFFFFF" fontSize="9" fontFamily="monospace" fontWeight="700">
      4
    </text>
  </svg>
);

const ChordTrainerPreview: React.FC = () => (
  <svg viewBox="0 0 180 86" className="w-full h-24 rounded-lg bg-[#F3F1EC]" aria-hidden="true">
    {/* Left chord box (Em) */}
    <g transform="translate(26 14)">
      <rect x={0} y={0} width={44} height={54} rx={4} fill="#FFFFFF" stroke="#E5E0D5" strokeWidth={1} />
      <line x1={7} y1={14} x2={37} y2={14} stroke="#1C1917" strokeWidth={2.2} />
      {[26, 38, 50].map((y) => (
        <line key={y} x1={7} y1={y} x2={37} y2={y} stroke="#D6D1C7" strokeWidth={1} />
      ))}
      {[7, 13, 19, 25, 31, 37].map((x) => (
        <line key={x} x1={x} y1={14} x2={x} y2={50} stroke="#C7C0B3" strokeWidth={0.9} />
      ))}
      <circle cx={13} cy={32} r={3.6} fill="#0F6B4E" />
      <circle cx={19} cy={32} r={3.6} fill="#0F6B4E" />
      <text x={22} y={10} textAnchor="middle" fill="#1C1917" fontSize="7.5" fontWeight="700">
        Em
      </text>
    </g>
    {/* Arrow */}
    <path d="M80 41 L98 41 M93 36 L98 41 L93 46" fill="none" stroke="#78716C" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />
    {/* Right chord box (C) */}
    <g transform="translate(110 14)">
      <rect x={0} y={0} width={44} height={54} rx={4} fill="#FFFFFF" stroke="#E5E0D5" strokeWidth={1} />
      <line x1={7} y1={14} x2={37} y2={14} stroke="#1C1917" strokeWidth={2.2} />
      {[26, 38, 50].map((y) => (
        <line key={y} x1={7} y1={y} x2={37} y2={y} stroke="#D6D1C7" strokeWidth={1} />
      ))}
      {[7, 13, 19, 25, 31, 37].map((x) => (
        <line key={x} x1={x} y1={14} x2={x} y2={50} stroke="#C7C0B3" strokeWidth={0.9} />
      ))}
      <circle cx={31} cy={20} r={3.6} fill="#1D4ED8" />
      <circle cx={19} cy={32} r={3.6} fill="#1D4ED8" />
      <circle cx={13} cy={44} r={3.6} fill="#1D4ED8" />
      <text x={22} y={10} textAnchor="middle" fill="#1C1917" fontSize="7.5" fontWeight="700">
        C
      </text>
    </g>
  </svg>
);

export const GuitarGamesHub: React.FC<GuitarGamesHubProps> = ({
  micActive,
  micError,
  micPermission,
  latestPitch,
  onStartMic,
  onStopMic,
  onRegisterMicHandler,
  onRegisterSpectrumHandler,
  onBackToPractice,
}) => {
  const [activeGame, setActiveGame] = useState<ActiveGuitarGameId>('hub');
  const [stats, setStats] = useState<HubStats>(() => readHubStats());

  const clearAudioHandlers = useCallback(() => {
    onRegisterMicHandler(null);
    onRegisterSpectrumHandler(null);
  }, [onRegisterMicHandler, onRegisterSpectrumHandler]);

  const handleReturnToHub = useCallback(() => {
    clearAudioHandlers();
    setStats(readHubStats());
    setActiveGame('hub');
  }, [clearAudioHandlers]);

  const handleLaunchGame = useCallback(
    (gameId: Exclude<ActiveGuitarGameId, 'hub'>) => {
      clearAudioHandlers();
      setActiveGame(gameId);
    },
    [clearAudioHandlers]
  );

  useEffect(() => {
    return () => {
      clearAudioHandlers();
    };
  }, [clearAudioHandlers]);

  const games = useMemo(
    () => [
      {
        id: 'fretboard-drop' as const,
        title: 'Fretboard Drop',
        focus: 'Pitch & Chords · Arcade',
        accent: '#0F6B4E',
        description:
          'Catch falling single-note blocks and open chord shapes directly on the neck with your real guitar.',
        bestLabel:
          stats.dropStars > 0 || stats.dropBestStreak > 0
            ? `${stats.dropStars} stars · Best streak ${stats.dropBestStreak}`
            : 'No score yet',
        preview: <FretboardDropPreview />,
      },
      {
        id: 'sprint' as const,
        title: 'String & Fret Sprint',
        focus: 'Speed & Reflexes',
        accent: '#1D4ED8',
        description:
          'Find prompted string, fret, and note targets across customizable frets before the timer runs out.',
        bestLabel:
          stats.sprintBest60 > 0 || stats.sprintBest30 > 0
            ? `60s: ${stats.sprintBest60} · 30s: ${stats.sprintBest30}`
            : 'No score yet',
        preview: <FretSprintPreview />,
      },
      {
        id: 'memory' as const,
        title: 'Note Memory Match',
        focus: 'Ear & Recall',
        accent: '#B45309',
        description:
          'Listen to a growing melody sequence and echo it back by ear on your guitar or the neck grid.',
        bestLabel:
          stats.memoryBestRound > 0
            ? `Best round ${stats.memoryBestRound}`
            : 'No score yet',
        preview: <FretMemoryPreview />,
      },
      {
        id: 'chords' as const,
        title: 'Chord Change Trainer',
        focus: 'Chord Switching',
        accent: '#7C3AED',
        description:
          'Drill fast, clean switches between open chords using live polyphonic strum detection.',
        bestLabel:
          stats.chordBestChanges > 0
            ? `Best 60s: ${stats.chordBestChanges} switches`
            : 'No score yet',
        preview: <ChordTrainerPreview />,
      },
    ],
    [stats]
  );

  if (activeGame === 'fretboard-drop') {
    return (
      <GuitarKidsGame
        micActive={micActive}
        micError={micError}
        micPermission={micPermission}
        latestPitch={latestPitch}
        onStartMic={onStartMic}
        onStopMic={onStopMic}
        onRegisterMicHandler={onRegisterMicHandler}
        onRegisterSpectrumHandler={onRegisterSpectrumHandler}
        onBackToPractice={handleReturnToHub}
      />
    );
  }

  if (activeGame === 'sprint') {
    return (
      <FretSprintGame
        micActive={micActive}
        micError={micError}
        micPermission={micPermission}
        latestPitch={latestPitch}
        onStartMic={onStartMic}
        onStopMic={onStopMic}
        onRegisterMicHandler={onRegisterMicHandler}
        onBackToHub={handleReturnToHub}
      />
    );
  }

  if (activeGame === 'memory') {
    return (
      <FretMemoryGame
        micActive={micActive}
        micError={micError}
        micPermission={micPermission}
        latestPitch={latestPitch}
        onStartMic={onStartMic}
        onStopMic={onStopMic}
        onRegisterMicHandler={onRegisterMicHandler}
        onBackToHub={handleReturnToHub}
      />
    );
  }

  if (activeGame === 'chords') {
    return (
      <ChordTrainerGame
        micActive={micActive}
        micError={micError}
        micPermission={micPermission}
        onStartMic={onStartMic}
        onStopMic={onStopMic}
        onRegisterSpectrumHandler={onRegisterSpectrumHandler}
        onBackToHub={handleReturnToHub}
      />
    );
  }

  return (
    <section className="max-w-5xl mx-auto py-2 sm:py-4 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h2 className="font-serif text-3xl font-semibold tracking-tight text-[#1C1917]">
            Guitar Practice Games
          </h2>
          <p className="mt-1 text-sm text-[#57534E]">
            Choose a drill for real-guitar mic detection or quick touch practice.
          </p>
        </div>
        <button
          type="button"
          onClick={onBackToPractice}
          className="inline-flex items-center gap-1.5 self-start sm:self-auto px-3 py-1.5 rounded-lg border border-[#E7E5E0] bg-white text-xs font-medium text-[#1C1917] hover:bg-[#F5F4F0] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Practice
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {games.map((game) => (
          <article
            key={game.id}
            onClick={() => handleLaunchGame(game.id)}
            className="group bg-white rounded-xl border border-[#E7E5E0] overflow-hidden shadow-[0_1px_2px_rgba(28,25,23,0.03)] hover:border-[#D6D3CD] hover:shadow-[0_4px_12px_rgba(28,25,23,0.06)] transition-all cursor-pointer flex flex-col"
            style={{ borderTopWidth: '3px', borderTopColor: game.accent }}
          >
            <div className="p-4 pb-0">{game.preview}</div>
            <div className="p-5 flex-1 flex flex-col gap-3">
              <div className="space-y-1">
                <p className="text-[11px] font-medium text-[#78716C]">{game.focus}</p>
                <h3 className="font-serif text-xl font-semibold text-[#1C1917] tracking-tight">
                  {game.title}
                </h3>
                <p className="text-sm text-[#57534E] leading-relaxed">{game.description}</p>
              </div>
              <div className="mt-auto pt-3 border-t border-[#F0EFEA] flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-1.5 text-xs font-mono text-[#78716C] tabular-nums">
                  <Trophy className="w-3.5 h-3.5 text-[#B45309] shrink-0" />
                  {game.bestLabel}
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleLaunchGame(game.id);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold text-white transition-opacity hover:opacity-90 whitespace-nowrap shrink-0 cursor-pointer"
                  style={{ backgroundColor: game.accent }}
                >
                  <Play className="w-3 h-3 fill-current" />
                  Play
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
};
