import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Mic,
  MicOff,
  Minus,
  Plus,
  Radio,
  Square,
  Volume2,
  VolumeX,
  XCircle,
} from 'lucide-react';
import {
  FeedbackState,
  InstrumentMode,
  MusicEvent,
  PitchReading,
  midiToFrequency,
  midiToNoteLabel,
} from '../types/music';
import { MicPermissionBanner } from './MicPermissionBanner';

interface DetectionFeedbackBarProps {
  instrument: InstrumentMode;
  targetNote: MusicEvent | null;
  micActive: boolean;
  micError: string | null;
  micPermission: 'prompt' | 'granted' | 'denied' | 'unsupported';
  playMode: 'wait' | 'free';
  bpm: number;
  defaultBpm: number;
  isPlayAlong: boolean;
  playAlongGuideAudio: boolean;
  playAlongMatched: number;
  playAlongAttempted: number;
  latestPitch: PitchReading | null;
  rmsLevel: number;
  effectiveRmsThreshold: number;
  centsTolerance: number;
  feedback: FeedbackState;
  pianoSummary?: string;
  fluteSummary?: string;
  onTogglePlayAlong: () => void;
  onSelectPlayMode: (mode: 'wait' | 'free') => void;
  onChangeBpm: (bpm: number) => void;
  onToggleGuideAudio: () => void;
  onToggleMic: () => void;
}

export const DetectionFeedbackBar: React.FC<DetectionFeedbackBarProps> = ({
  instrument,
  targetNote,
  micActive,
  micError,
  micPermission,
  playMode,
  bpm,
  defaultBpm,
  isPlayAlong,
  playAlongGuideAudio,
  playAlongMatched,
  playAlongAttempted,
  latestPitch,
  rmsLevel,
  effectiveRmsThreshold,
  centsTolerance,
  feedback,
  pianoSummary,
  fluteSummary,
  onTogglePlayAlong,
  onSelectPlayMode,
  onChangeBpm,
  onToggleGuideAudio,
  onToggleMic,
}) => {
  const [minimized, setMinimized] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return window.localStorage.getItem('corda-note-detection-min-v1') === '1';
    } catch {
      return false;
    }
  });
  useEffect(() => {
    try {
      window.localStorage.setItem('corda-note-detection-min-v1', minimized ? '1' : '0');
    } catch {
      // ignore storage errors
    }
  }, [minimized]);

  const clampedCents = latestPitch ? Math.max(-50, Math.min(50, latestPitch.cents)) : 0;
  const needlePct = 50 + clampedCents;
  const levelPct = Math.min(100, Math.round(rmsLevel * 650));
  const gatePct = Math.min(96, Math.max(2, Math.round(effectiveRmsThreshold * 650)));

  const targetHint =
    !targetNote || targetNote.isRest
      ? 'Rest'
      : instrument === 'piano'
      ? pianoSummary ?? targetNote.writtenNote?.replace('#', '♯') ?? 'Note'
      : instrument === 'flute'
      ? fluteSummary ?? targetNote.writtenNote?.replace('#', '♯') ?? 'Note'
      : targetNote.string !== undefined && targetNote.fret !== undefined
      ? `S${targetNote.string} · F${targetNote.fret}`
      : '';

  const targetMidi =
    !targetNote || targetNote.isRest
      ? null
      : instrument === 'guitar'
      ? targetNote.soundingMidi ?? null
      : targetNote.writtenMidi ?? targetNote.soundingMidi ?? null;

  const statusMeta = (() => {
    if (feedback.kind === 'complete') {
      return {
        label: 'Complete',
        className: 'bg-[var(--cn-accent-soft)] text-[var(--cn-accent)]',
        icon: <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />,
      };
    }
    if (feedback.kind === 'matched') {
      return {
        label: `Matched ${feedback.detectedLabel}`,
        className: 'bg-[var(--cn-accent-soft)] text-[var(--cn-accent)]',
        icon: <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />,
      };
    }
    if (feedback.kind === 'holding') {
      return {
        label: `Hold ${feedback.detectedLabel}`,
        className: 'bg-[var(--cn-accent-soft)] text-[var(--cn-accent)]',
        icon: <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />,
      };
    }
    if (feedback.kind === 'close-sharp') {
      return {
        label: `Sharp +${feedback.cents}¢`,
        className: 'bg-[var(--cn-warn-soft)] text-[var(--cn-warn)]',
        icon: <ArrowDown className="w-3.5 h-3.5 shrink-0" />,
      };
    }
    if (feedback.kind === 'close-flat') {
      return {
        label: `Flat ${feedback.cents}¢`,
        className: 'bg-[var(--cn-warn-soft)] text-[var(--cn-warn)]',
        icon: <ArrowUp className="w-3.5 h-3.5 shrink-0" />,
      };
    }
    if (feedback.kind === 'wrong-note') {
      return {
        label: `Heard ${feedback.detectedLabel} (${feedback.direction === 'higher' ? 'lower' : 'higher'})`,
        className: 'bg-[var(--cn-danger-soft)] text-[var(--cn-danger)]',
        icon: <XCircle className="w-3.5 h-3.5 shrink-0" />,
      };
    }
    if (isPlayAlong) {
      return {
        label:
          playMode === 'wait'
            ? micActive
              ? 'Play note to advance'
              : 'Tap instrument to practice'
            : micActive
            ? 'Tempo + Detecting'
            : 'Tempo (on-screen)',
        className: 'bg-[var(--cn-accent-2-soft)] text-[var(--cn-accent-2)]',
        icon: <Radio className="w-3.5 h-3.5 shrink-0 animate-pulse" />,
      };
    }
    if (micActive) {
      return {
        label: 'Listening',
        className: 'bg-[var(--cn-accent-2-soft)] text-[var(--cn-accent-2)]',
        icon: <Mic className="w-3.5 h-3.5 shrink-0" />,
      };
    }
    if (micPermission === 'denied' || micPermission === 'unsupported') {
      return {
        label: micPermission === 'unsupported' ? 'Mic unavailable' : 'Mic blocked',
        className: 'bg-[var(--cn-danger-soft)] text-[var(--cn-danger)]',
        icon: <MicOff className="w-3.5 h-3.5 shrink-0" />,
      };
    }
    return {
      label: 'Ready',
      className: 'bg-[var(--cn-surface-well)] text-[var(--cn-ink-muted)]',
      icon: <MicOff className="w-3.5 h-3.5 shrink-0" />,
    };
  })();

  const micBlocked =
    !micActive && (micPermission === 'denied' || micPermission === 'unsupported');

  const holdProgress = feedback.kind === 'holding' ? Math.round(feedback.progress * 100) : 0;
  const accuracyPct =
    playAlongAttempted > 0 ? Math.round((playAlongMatched / playAlongAttempted) * 100) : null;

  if (minimized) {
    return (
      <div
        className={`rounded-xl border px-3 py-1.5 transition-colors flex items-center justify-between gap-2 ${
          feedback.kind === 'matched' || feedback.kind === 'holding'
            ? 'bg-[var(--cn-accent-soft)] border-[var(--cn-accent)]/40'
            : feedback.kind === 'wrong-note'
            ? 'bg-[var(--cn-danger-soft)] border-[var(--cn-danger)]/40'
            : feedback.kind === 'close-sharp' || feedback.kind === 'close-flat'
            ? 'bg-[var(--cn-warn-soft)] border-[var(--cn-warn)]/40'
            : isPlayAlong
            ? 'bg-[var(--cn-accent-2-soft)] border-[var(--cn-accent-2)]/40'
            : 'bg-[var(--cn-surface)] border-[var(--cn-border)]'
        }`}
        aria-label="Minimized detection feedback bar"
      >
        <div className="flex items-center gap-2 min-w-0 overflow-x-auto">
          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold whitespace-nowrap shrink-0 ${statusMeta.className}`}
          >
            {statusMeta.icon}
            {statusMeta.label}
          </span>
          <span className="font-serif text-sm font-semibold text-[var(--cn-ink)] whitespace-nowrap shrink-0">
            {targetNote && !targetNote.isRest ? targetNote.writtenNote?.replace('#', '♯') : '—'}
          </span>
          <span aria-hidden="true" className="text-[var(--cn-ink-subtle)] text-xs shrink-0">→</span>
          <span className="font-mono text-xs font-semibold tabular-nums text-[var(--cn-ink-2)] whitespace-nowrap shrink-0">
            {latestPitch ? latestPitch.label.replace('#', '♯') : '—'}
          </span>
          {playAlongAttempted > 0 && (
            <span className="font-mono text-[10.5px] tabular-nums text-[var(--cn-accent)] bg-[var(--cn-accent-soft)] px-1.5 py-0.5 rounded whitespace-nowrap shrink-0">
              {playAlongMatched}/{playAlongAttempted}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onTogglePlayAlong}
            className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              isPlayAlong
                ? 'bg-[var(--cn-accent-2)] text-white'
                : 'bg-[var(--cn-accent)] text-white hover:bg-[var(--cn-accent-hover)]'
            }`}
          >
            {isPlayAlong ? <Square className="w-2.5 h-2.5 fill-current" /> : <Radio className="w-3 h-3" />}
            {isPlayAlong ? 'Stop' : 'Start'}
          </button>
          <button
            type="button"
            onClick={() => setMinimized(false)}
            aria-expanded={false}
            title="Expand detection bar"
            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold rounded-md border border-[var(--cn-border-strong)] bg-[var(--cn-surface-soft)] text-[var(--cn-ink)] hover:bg-[var(--cn-surface-well)] cursor-pointer whitespace-nowrap"
          >
            <ChevronDown className="w-3.5 h-3.5" />
            Show
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`rounded-xl border px-3.5 py-2.5 transition-colors shadow-[0_1px_2px_rgba(0,0,0,0.06)] ${
        feedback.kind === 'matched' || feedback.kind === 'holding'
          ? 'bg-[var(--cn-accent-soft)] border-[var(--cn-accent)]/40'
          : feedback.kind === 'wrong-note'
          ? 'bg-[var(--cn-danger-soft)] border-[var(--cn-danger)]/40'
          : feedback.kind === 'close-sharp' || feedback.kind === 'close-flat'
          ? 'bg-[var(--cn-warn-soft)] border-[var(--cn-warn)]/40'
          : isPlayAlong
          ? 'bg-[var(--cn-accent-2-soft)] border-[var(--cn-accent-2)]/40'
          : 'bg-[var(--cn-surface)] border-[var(--cn-border)]'
      }`}
      aria-label="Live note detection feedback"
    >
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5">
        {/* Left cluster: Target note + Heard note + status */}
        <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5 min-w-0">
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 min-w-[132px] tabular-nums ${statusMeta.className}`}
          >
            {statusMeta.icon}
            <span className="truncate max-w-[180px]">{statusMeta.label}</span>
          </span>

          {/* Target */}
          <div className="flex items-baseline gap-1.5 whitespace-nowrap min-w-[96px]">
            <span className="text-[11px] font-medium text-[var(--cn-ink-subtle)]">Target</span>
            <span className="font-serif text-lg font-semibold leading-none text-[var(--cn-ink)] tabular-nums">
              {targetNote && !targetNote.isRest
                ? targetNote.writtenNote?.replace('#', '♯')
                : '—'}
            </span>
            {targetNote && !targetNote.isRest && targetNote.solfege && (
              <span className="text-xs text-[var(--cn-ink-muted)]">{targetNote.solfege}</span>
            )}
            {targetHint && (
              <span className="font-mono text-[11px] text-[var(--cn-ink-subtle)] truncate max-w-[110px]">{targetHint}</span>
            )}
          </div>

          <span aria-hidden="true" className="text-[var(--cn-border-strong)] hidden sm:inline">
            |
          </span>

          {/* Heard */}
          <div className="flex items-baseline gap-1.5 whitespace-nowrap min-w-[130px] tabular-nums">
            <span className="text-[11px] font-medium text-[var(--cn-ink-subtle)]">Heard</span>
            <span className="font-mono text-sm font-semibold tabular-nums text-[var(--cn-ink)] w-[36px]">
              {latestPitch ? latestPitch.label.replace('#', '♯') : '—'}
            </span>
            {latestPitch ? (
              <span className="font-mono text-[11px] tabular-nums text-[var(--cn-ink-muted)]">
                {latestPitch.frequency.toFixed(0)}Hz ·{' '}
                {latestPitch.cents >= 0 ? `+${latestPitch.cents}` : latestPitch.cents}¢
              </span>
            ) : targetMidi !== null ? (
              <span className="font-mono text-[10.5px] tabular-nums text-[var(--cn-ink-subtle)]">
                ({midiToNoteLabel(targetMidi)} · {midiToFrequency(targetMidi).toFixed(0)}Hz)
              </span>
            ) : null}
          </div>

          {/* Play-along live score */}
          {playAlongAttempted > 0 && (
            <span className="font-mono text-[11px] tabular-nums text-[var(--cn-accent)] bg-[var(--cn-accent-soft)] px-2 py-0.5 rounded-md whitespace-nowrap">
              {playAlongMatched}/{playAlongAttempted} hit
              {accuracyPct !== null ? ` (${accuracyPct}%)` : ''}
            </span>
          )}
        </div>

        {/* Center cluster: Compact cents tuning bar + RMS gate meter */}
        <div className="flex flex-1 min-w-[210px] max-w-[340px] items-center gap-3">
          <div className="flex-1 space-y-1">
            <div className="relative h-4 flex items-center">
              <div className="w-full h-1.5 rounded-full bg-[var(--cn-border)] relative overflow-hidden">
                <div
                  className="absolute top-0 bottom-0 bg-[var(--cn-accent)]/25"
                  style={{
                    left: `${50 - Math.min(48, centsTolerance)}%`,
                    width: `${Math.min(96, centsTolerance * 2)}%`,
                  }}
                />
              </div>
              <div className="absolute left-1/2 -translate-x-1/2 w-0.5 h-3 bg-[var(--cn-ink-subtle)]" />
              <div
                className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full border border-[var(--cn-surface)] shadow-sm transition-[left,background-color] duration-75 ${
                  !latestPitch
                    ? 'bg-[var(--cn-ink-subtle)] opacity-50'
                    : feedback.kind === 'holding' || feedback.kind === 'matched'
                    ? 'bg-[var(--cn-accent)]'
                    : feedback.kind === 'wrong-note'
                    ? 'bg-[var(--cn-danger)]'
                    : 'bg-[var(--cn-warn)]'
                }`}
                style={{ left: `${needlePct}%` }}
              />
            </div>
            <div
              className={`h-1 w-full rounded-full bg-[var(--cn-accent-soft)] overflow-hidden transition-opacity ${
                holdProgress > 0 ? 'opacity-100' : 'opacity-0'
              }`}
              aria-hidden={holdProgress === 0}
            >
              <div
                className="h-full bg-[var(--cn-accent)] transition-[width] duration-75"
                style={{ width: `${holdProgress}%` }}
              />
            </div>
          </div>

          <div
            className="w-16 space-y-0.5 shrink-0"
            title={`Mic level vs gate (${(effectiveRmsThreshold * 1000).toFixed(0)})`}
          >
            <div className="relative h-1.5 w-full rounded-full bg-[var(--cn-border)] overflow-visible">
              <div className="w-full h-full rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-[width] duration-75 ${
                    rmsLevel >= effectiveRmsThreshold ? 'bg-[var(--cn-accent)]' : 'bg-[var(--cn-ink-subtle)]'
                  }`}
                  style={{ width: `${micActive ? levelPct : 0}%` }}
                />
              </div>
              <div
                className="absolute -top-0.5 -bottom-0.5 w-0.5 bg-[var(--cn-ink)] rounded-full"
                style={{ left: `${gatePct}%` }}
              />
            </div>
            <div className="flex justify-between text-[9.5px] font-mono text-[var(--cn-ink-subtle)] leading-none">
              <span>Mic</span>
              <span>G{(effectiveRmsThreshold * 1000).toFixed(0)}</span>
            </div>
          </div>
        </div>

        {/* Right cluster: Play & Detect + Wait/Tempo + Guide audio + active/retry Mic */}
        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onTogglePlayAlong}
            title={
              micBlocked
                ? 'Start practicing with the on-screen instrument (allow mic anytime to grade real sound)'
                : playMode === 'wait'
                ? 'Start Practice and wait for you to play each note'
                : 'Start Practice at steady tempo while grading input'
            }
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              isPlayAlong
                ? 'bg-[var(--cn-accent-2)] text-white hover:opacity-90'
                : 'bg-[var(--cn-accent)] text-white hover:bg-[var(--cn-accent-hover)]'
            }`}
          >
            {isPlayAlong ? (
              <>
                <Square className="w-3 h-3 fill-current" />
                Stop Practice
              </>
            ) : (
              <>
                <Radio className="w-3.5 h-3.5" />
                {feedback.kind === 'complete' ? 'Practice again' : 'Start Practice'}
              </>
            )}
          </button>

          <div
            className="inline-flex items-center p-0.5 rounded-lg bg-[var(--cn-surface-well)] border border-[var(--cn-border)] shrink-0"
            role="group"
            aria-label="Cursor progression mode"
          >
            <button
              type="button"
              onClick={() => onSelectPlayMode('wait')}
              title="Wait for note: holds cursor until you play the right note"
              className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                playMode === 'wait'
                  ? 'bg-[var(--cn-surface)] text-[var(--cn-ink)] shadow-sm'
                  : 'text-[var(--cn-ink-muted)] hover:text-[var(--cn-ink)]'
              }`}
            >
              Wait for note
            </button>
            <button
              type="button"
              onClick={() => onSelectPlayMode('free')}
              title="Steady tempo: advances at BPM while grading live input"
              className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                playMode === 'free'
                  ? 'bg-[var(--cn-surface)] text-[var(--cn-accent-2)] shadow-sm'
                  : 'text-[var(--cn-ink-muted)] hover:text-[var(--cn-ink)]'
              }`}
            >
              Tempo
            </button>
          </div>

          <div
            className="inline-flex items-center rounded-lg border border-[var(--cn-border)] bg-[var(--cn-surface-soft)] shrink-0"
            role="group"
            aria-label="Practice and play speed"
          >
            <button
              type="button"
              onClick={() => onChangeBpm(bpm - 4)}
              disabled={bpm <= 36}
              aria-label="Decrease speed by 4 BPM"
              title="Slower (-4 BPM)"
              className="p-1.5 text-[var(--cn-ink-muted)] hover:text-[var(--cn-ink)] hover:bg-[var(--cn-surface-well)] rounded-l-lg disabled:opacity-35 transition-colors cursor-pointer"
            >
              <Minus className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={() => onChangeBpm(defaultBpm)}
              title={`Practice/play speed (${(bpm / Math.max(1, defaultBpm)).toFixed(2).replace(/\.?0+$/, '')}×). Click to reset to song tempo (${defaultBpm} BPM).`}
              className="px-2 py-1 font-mono text-[11px] font-semibold tabular-nums text-[var(--cn-ink)] hover:bg-[var(--cn-surface-well)] transition-colors whitespace-nowrap cursor-pointer"
            >
              {bpm} BPM
            </button>
            <button
              type="button"
              onClick={() => onChangeBpm(bpm + 4)}
              disabled={bpm >= 220}
              aria-label="Increase speed by 4 BPM"
              title="Faster (+4 BPM)"
              className="p-1.5 text-[var(--cn-ink-muted)] hover:text-[var(--cn-ink)] hover:bg-[var(--cn-surface-well)] rounded-r-lg disabled:opacity-35 transition-colors cursor-pointer"
            >
              <Plus className="w-3 h-3" />
            </button>
          </div>

          {playMode === 'free' && (
            <button
              type="button"
              onClick={onToggleGuideAudio}
              title={
                playAlongGuideAudio
                  ? 'Guide audio is on (use headphones to avoid mic echo)'
                  : 'Guide audio muted (silent cursor + live mic grading)'
              }
              aria-label={playAlongGuideAudio ? 'Mute guide audio' : 'Enable guide audio'}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                playAlongGuideAudio
                  ? 'border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink)] hover:bg-[var(--cn-surface-muted)]'
                  : 'border-[var(--cn-border)] bg-[var(--cn-surface-muted)] text-[var(--cn-ink-subtle)] hover:text-[var(--cn-ink)]'
              }`}
            >
              {playAlongGuideAudio ? (
                <Volume2 className="w-3.5 h-3.5" />
              ) : (
                <VolumeX className="w-3.5 h-3.5" />
              )}
              <span className="hidden sm:inline">
                {playAlongGuideAudio ? 'Guide' : 'Muted'}
              </span>
            </button>
          )}

          {micActive && (
            <button
              type="button"
              onClick={onToggleMic}
              aria-label="Mute microphone"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-[var(--cn-danger)]/40 bg-[var(--cn-danger-soft)] text-[var(--cn-danger)] hover:opacity-90 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <MicOff className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Mute mic</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setMinimized(true)}
            aria-expanded={true}
            title="Minimize detection bar"
            className="inline-flex items-center justify-center p-1.5 rounded-lg border border-[var(--cn-border)] bg-[var(--cn-surface-soft)] text-[var(--cn-ink-muted)] hover:text-[var(--cn-ink)] hover:bg-[var(--cn-surface-well)] transition-colors shrink-0 cursor-pointer"
          >
            <ChevronUp className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
      {!micActive && (micError || micPermission === 'denied' || micPermission === 'unsupported') && (
        <div className="mt-2.5">
          <MicPermissionBanner
            micError={micError}
            micPermission={micPermission}
            onRetryMic={onToggleMic}
            compact
          />
        </div>
      )}
    </div>
  );
};
