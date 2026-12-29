import React from 'react';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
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
        className: 'bg-[#0F6B4E]/12 text-[#0F6B4E]',
        icon: <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />,
      };
    }
    if (feedback.kind === 'matched') {
      return {
        label: `Matched ${feedback.detectedLabel}`,
        className: 'bg-[#0F6B4E]/12 text-[#0F6B4E]',
        icon: <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />,
      };
    }
    if (feedback.kind === 'holding') {
      return {
        label: `Hold ${feedback.detectedLabel}`,
        className: 'bg-[#0F6B4E]/10 text-[#0F6B4E]',
        icon: <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />,
      };
    }
    if (feedback.kind === 'close-sharp') {
      return {
        label: `Sharp +${feedback.cents}¢`,
        className: 'bg-[#B45309]/12 text-[#92400E]',
        icon: <ArrowDown className="w-3.5 h-3.5 shrink-0" />,
      };
    }
    if (feedback.kind === 'close-flat') {
      return {
        label: `Flat ${feedback.cents}¢`,
        className: 'bg-[#B45309]/12 text-[#92400E]',
        icon: <ArrowUp className="w-3.5 h-3.5 shrink-0" />,
      };
    }
    if (feedback.kind === 'wrong-note') {
      return {
        label: `Heard ${feedback.detectedLabel} (${feedback.direction === 'higher' ? 'lower' : 'higher'})`,
        className: 'bg-[#B91C1C]/12 text-[#991B1B]',
        icon: <XCircle className="w-3.5 h-3.5 shrink-0" />,
      };
    }
    if (isPlayAlong) {
      return {
        label:
          playMode === 'wait'
            ? micActive
              ? 'Play note to advance'
              : 'Tap instrument (mic off)'
            : micActive
            ? 'Tempo + Detecting'
            : 'Tempo (mic off)',
        className: 'bg-[#1D4ED8]/10 text-[#1E40AF]',
        icon: <Radio className="w-3.5 h-3.5 shrink-0 animate-pulse" />,
      };
    }
    if (micActive) {
      return {
        label: 'Listening',
        className: 'bg-[#1D4ED8]/10 text-[#1E40AF]',
        icon: <Mic className="w-3.5 h-3.5 shrink-0" />,
      };
    }
    if (micPermission === 'denied' || micPermission === 'unsupported') {
      return {
        label: micPermission === 'unsupported' ? 'Mic unavailable' : 'Mic blocked',
        className: 'bg-[#FEF2F2] text-[#991B1B]',
        icon: <MicOff className="w-3.5 h-3.5 shrink-0" />,
      };
    }
    return {
      label: 'Ready',
      className: 'bg-[#EFECE6] text-[#57534E]',
      icon: <MicOff className="w-3.5 h-3.5 shrink-0" />,
    };
  })();

  const micBlocked =
    !micActive && (micPermission === 'denied' || micPermission === 'unsupported');

  const holdProgress = feedback.kind === 'holding' ? Math.round(feedback.progress * 100) : 0;
  const accuracyPct =
    playAlongAttempted > 0 ? Math.round((playAlongMatched / playAlongAttempted) * 100) : null;

  return (
    <div
      className={`rounded-xl border px-3.5 py-2.5 transition-colors shadow-[0_1px_2px_rgba(28,25,23,0.03)] ${
        feedback.kind === 'matched' || feedback.kind === 'holding'
          ? 'bg-[#F3FAF7] border-[#B7DFCF]'
          : feedback.kind === 'wrong-note'
          ? 'bg-[#FEF6F6] border-[#F2C6C6]'
          : feedback.kind === 'close-sharp' || feedback.kind === 'close-flat'
          ? 'bg-[#FFFBF2] border-[#EED7A1]'
          : isPlayAlong
          ? 'bg-[#F4F8FF] border-[#C6DAF9]'
          : 'bg-white border-[#E5E2DC]'
      }`}
      aria-label="Live note detection feedback"
    >
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5">
        {/* Left cluster: Target note + Heard note + status */}
        <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5 min-w-0">
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 ${statusMeta.className}`}
          >
            {statusMeta.icon}
            {statusMeta.label}
          </span>

          {/* Target */}
          <div className="flex items-baseline gap-1.5">
            <span className="text-[11px] font-medium text-[#78716C]">Target</span>
            <span className="font-serif text-lg font-semibold leading-none text-[#1C1917]">
              {targetNote && !targetNote.isRest
                ? targetNote.writtenNote?.replace('#', '♯')
                : '—'}
            </span>
            {targetNote && !targetNote.isRest && targetNote.solfege && (
              <span className="text-xs text-[#57534E]">{targetNote.solfege}</span>
            )}
            {targetHint && (
              <span className="font-mono text-[11px] text-[#78716C]">{targetHint}</span>
            )}
          </div>

          <span aria-hidden="true" className="text-[#D6D3CD] hidden sm:inline">
            |
          </span>

          {/* Heard */}
          <div className="flex items-baseline gap-1.5">
            <span className="text-[11px] font-medium text-[#78716C]">Heard</span>
            <span className="font-mono text-sm font-semibold tabular-nums text-[#1C1917]">
              {latestPitch ? latestPitch.label.replace('#', '♯') : '—'}
            </span>
            {latestPitch ? (
              <span className="font-mono text-[11px] tabular-nums text-[#57534E]">
                {latestPitch.frequency.toFixed(0)}Hz ·{' '}
                {latestPitch.cents >= 0 ? `+${latestPitch.cents}` : latestPitch.cents}¢
              </span>
            ) : targetMidi !== null ? (
              <span className="font-mono text-[10.5px] tabular-nums text-[#A8A29E]">
                ({midiToNoteLabel(targetMidi)} · {midiToFrequency(targetMidi).toFixed(0)}Hz)
              </span>
            ) : null}
          </div>

          {/* Play-along live score */}
          {playAlongAttempted > 0 && (
            <span className="font-mono text-[11px] tabular-nums text-[#0F6B4E] bg-[#0F6B4E]/10 px-2 py-0.5 rounded-md whitespace-nowrap">
              {playAlongMatched}/{playAlongAttempted} hit
              {accuracyPct !== null ? ` (${accuracyPct}%)` : ''}
            </span>
          )}
        </div>

        {/* Center cluster: Compact cents tuning bar + RMS gate meter */}
        <div className="flex flex-1 min-w-[210px] max-w-[340px] items-center gap-3">
          <div className="flex-1 space-y-1">
            <div className="relative h-4 flex items-center">
              <div className="w-full h-1.5 rounded-full bg-[#E5E2DC] relative overflow-hidden">
                <div
                  className="absolute top-0 bottom-0 bg-[#0F6B4E]/22"
                  style={{
                    left: `${50 - Math.min(48, centsTolerance)}%`,
                    width: `${Math.min(96, centsTolerance * 2)}%`,
                  }}
                />
              </div>
              <div className="absolute left-1/2 -translate-x-1/2 w-0.5 h-3 bg-[#78716C]/70" />
              <div
                className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full border border-white shadow-sm transition-[left,background-color] duration-75 ${
                  !latestPitch
                    ? 'bg-[#A8A29E] opacity-50'
                    : feedback.kind === 'holding' || feedback.kind === 'matched'
                    ? 'bg-[#0F6B4E]'
                    : feedback.kind === 'wrong-note'
                    ? 'bg-[#B91C1C]'
                    : 'bg-[#B45309]'
                }`}
                style={{ left: `${needlePct}%` }}
              />
            </div>
            {holdProgress > 0 && (
              <div className="h-1 w-full rounded-full bg-[#0F6B4E]/18 overflow-hidden">
                <div
                  className="h-full bg-[#0F6B4E] transition-[width] duration-75"
                  style={{ width: `${holdProgress}%` }}
                />
              </div>
            )}
          </div>

          <div
            className="w-16 space-y-0.5 shrink-0"
            title={`Mic level vs gate (${(effectiveRmsThreshold * 1000).toFixed(0)})`}
          >
            <div className="relative h-1.5 w-full rounded-full bg-[#E5E2DC] overflow-visible">
              <div className="w-full h-full rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-[width] duration-75 ${
                    rmsLevel >= effectiveRmsThreshold ? 'bg-[#0F6B4E]' : 'bg-[#A8A29E]'
                  }`}
                  style={{ width: `${micActive ? levelPct : 0}%` }}
                />
              </div>
              <div
                className="absolute -top-0.5 -bottom-0.5 w-0.5 bg-[#1C1917] rounded-full"
                style={{ left: `${gatePct}%` }}
              />
            </div>
            <div className="flex justify-between text-[9.5px] font-mono text-[#78716C] leading-none">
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
            disabled={!isPlayAlong && micBlocked}
            title={
              !isPlayAlong && micBlocked
                ? 'Live mic detection is disabled until microphone access is allowed. You can still use Listen and tap the on-screen instrument.'
                : playMode === 'wait'
                ? 'Start mic and wait for you to play each note'
                : 'Advance at tempo while grading live mic input'
            }
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
              isPlayAlong
                ? 'bg-[#1D4ED8] text-white hover:bg-[#1E40AF]'
                : micBlocked
                ? 'bg-[#78716C] text-white'
                : 'bg-[#0F6B4E] text-white hover:bg-[#0B543D]'
            }`}
          >
            {isPlayAlong ? (
              <>
                <Square className="w-3 h-3 fill-current" />
                Stop
              </>
            ) : micBlocked ? (
              <>
                <MicOff className="w-3.5 h-3.5" />
                {micPermission === 'unsupported' ? 'Mic unavailable' : 'Mic blocked'}
              </>
            ) : (
              <>
                <Radio className="w-3.5 h-3.5" />
                Play &amp; Detect
              </>
            )}
          </button>

          <div
            className="inline-flex items-center p-0.5 rounded-lg bg-[#ECEAE4] border border-[#E5E2DC] shrink-0"
            role="group"
            aria-label="Cursor progression mode"
          >
            <button
              type="button"
              onClick={() => onSelectPlayMode('wait')}
              title="Wait for note: holds cursor until you play the right note"
              className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                playMode === 'wait'
                  ? 'bg-white text-[#1C1917] shadow-sm'
                  : 'text-[#57534E] hover:text-[#1C1917]'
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
                  ? 'bg-white text-[#1E40AF] shadow-sm'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              Tempo
            </button>
          </div>

          <div
            className="inline-flex items-center rounded-lg border border-[#E5E2DC] bg-[#FBFAF7] shrink-0"
            role="group"
            aria-label="Practice and play speed"
          >
            <button
              type="button"
              onClick={() => onChangeBpm(bpm - 4)}
              disabled={bpm <= 36}
              aria-label="Decrease speed by 4 BPM"
              title="Slower (-4 BPM)"
              className="p-1.5 text-[#57534E] hover:text-[#1C1917] hover:bg-[#ECEAE4] rounded-l-lg disabled:opacity-35 transition-colors cursor-pointer"
            >
              <Minus className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={() => onChangeBpm(defaultBpm)}
              title={`Practice/play speed (${(bpm / Math.max(1, defaultBpm)).toFixed(2).replace(/\.?0+$/, '')}×). Click to reset to song tempo (${defaultBpm} BPM).`}
              className="px-2 py-1 font-mono text-[11px] font-semibold tabular-nums text-[#1C1917] hover:bg-[#ECEAE4] transition-colors whitespace-nowrap cursor-pointer"
            >
              {bpm} BPM
            </button>
            <button
              type="button"
              onClick={() => onChangeBpm(bpm + 4)}
              disabled={bpm >= 220}
              aria-label="Increase speed by 4 BPM"
              title="Faster (+4 BPM)"
              className="p-1.5 text-[#57534E] hover:text-[#1C1917] hover:bg-[#ECEAE4] rounded-r-lg disabled:opacity-35 transition-colors cursor-pointer"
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
                  ? 'border-[#D6D3CD] bg-white text-[#1C1917] hover:bg-[#F3F1EC]'
                  : 'border-[#E5E2DC] bg-[#F3F1EC] text-[#78716C] hover:text-[#1C1917]'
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
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-[#FECACA] bg-[#FEF2F2] text-[#991B1B] hover:bg-[#FEE2E2] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <MicOff className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Mute mic</span>
            </button>
          )}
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
