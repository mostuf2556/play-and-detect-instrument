import React from 'react';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Mic,
  MicOff,
  RotateCcw,
  Volume2,
  XCircle,
} from 'lucide-react';
import {
  FINGER_NAMES,
  FeedbackState,
  GUITAR_STRINGS,
  InstrumentMode,
  MusicEvent,
  PitchReading,
  midiToFrequency,
  midiToNoteLabel,
} from '../types/music';

import { MicPermissionBanner } from './MicPermissionBanner';

interface PitchCoachPanelProps {
  targetNote: MusicEvent | null;
  micActive: boolean;
  micError: string | null;
  micPermission: 'prompt' | 'granted' | 'denied' | 'unsupported';
  rmsLevel: number;
  latestPitch: PitchReading | null;
  feedback: FeedbackState;
  centsTolerance: number;
  effectiveRmsThreshold: number;
  onStartMic: () => void;
  onHearTarget: () => void;
  onReset: () => void;
  instrument?: InstrumentMode;
  pianoHint?: {
    rhMidi: number;
    rhFinger: number;
    chordSymbol: string;
    lhNotes: string;
    handPractice: 'both' | 'right' | 'left';
  };
  fluteHint?: {
    midi: number;
    label: string;
    register: string;
    summary: string;
    airTip: string;
    referenceHz?: number;
    writtenLabel?: string;
  };
}

export const PitchCoachPanel: React.FC<PitchCoachPanelProps> = ({
  targetNote,
  micActive,
  micError,
  micPermission,
  rmsLevel,
  latestPitch,
  feedback,
  centsTolerance,
  effectiveRmsThreshold,
  onStartMic,
  onHearTarget,
  onReset,
  instrument = 'guitar',
  pianoHint,
  fluteHint,
}) => {
  const stringInfo = targetNote?.string
    ? GUITAR_STRINGS.find((s) => s.stringNumber === targetNote.string)
    : null;

  // Map cents (-50..+50) to slider percentage (0..100)
  const clampedCents = latestPitch ? Math.max(-50, Math.min(50, latestPitch.cents)) : 0;
  const needlePct = 50 + clampedCents;
  const levelPct = Math.min(100, Math.round(rmsLevel * 650));
  const thresholdPct = Math.min(96, Math.max(2, Math.round(effectiveRmsThreshold * 650)));

  const renderFeedbackBanner = () => {
    if (feedback.kind === 'complete') {
      return (
        <div className="flex items-center justify-between gap-3 py-2.5 px-3.5 rounded-lg bg-[var(--cn-accent-soft)] text-[var(--cn-accent)] text-sm font-medium">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>Lesson complete — every note played accurately.</span>
          </span>
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 text-xs font-semibold underline underline-offset-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset to start
          </button>
        </div>
      );
    }

    if (feedback.kind === 'holding') {
      return (
        <div className="py-2.5 px-3.5 rounded-lg bg-[var(--cn-accent-soft)] text-[var(--cn-accent)] text-sm font-medium">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Matching {feedback.detectedLabel} — hold steady</span>
            </span>
            <span className="font-mono text-xs tabular-nums">
              {feedback.cents >= 0 ? `+${feedback.cents}` : feedback.cents}¢
            </span>
          </div>
          <div className="mt-2 h-1.5 w-full rounded-full bg-[var(--cn-accent)]/20 overflow-hidden">
            <div
              className="h-full bg-[var(--cn-accent)] transition-[width] duration-75"
              style={{ width: `${Math.round(feedback.progress * 100)}%` }}
            />
          </div>
        </div>
      );
    }

    if (feedback.kind === 'matched') {
      return (
        <div className="flex items-center gap-2 py-2.5 px-3.5 rounded-lg bg-[var(--cn-accent-soft)] text-[var(--cn-accent)] text-sm font-medium">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>Matched {feedback.detectedLabel} — advancing cursor</span>
        </div>
      );
    }

    if (feedback.kind === 'close-sharp') {
      return (
        <div className="flex items-center gap-2 py-2.5 px-3.5 rounded-lg bg-[var(--cn-warn-soft)] text-[var(--cn-warn)] text-sm font-medium">
          <ArrowDown className="w-4 h-4 shrink-0" />
          <span>
            Right note ({feedback.detectedLabel}), slightly sharp ({feedback.cents > 0 ? `+${feedback.cents}` : feedback.cents}¢) — ease finger pressure or tune slightly down.
          </span>
        </div>
      );
    }

    if (feedback.kind === 'close-flat') {
      return (
        <div className="flex items-center gap-2 py-2.5 px-3.5 rounded-lg bg-[var(--cn-warn-soft)] text-[var(--cn-warn)] text-sm font-medium">
          <ArrowUp className="w-4 h-4 shrink-0" />
          <span>
            Right note ({feedback.detectedLabel}), slightly flat ({feedback.cents}¢) — press closer to the fret wire or tune slightly up.
          </span>
        </div>
      );
    }

    if (feedback.kind === 'wrong-note') {
      return (
        <div className="flex items-center gap-2 py-2.5 px-3.5 rounded-lg bg-[var(--cn-danger-soft)] text-[var(--cn-danger)] text-sm font-medium">
          <XCircle className="w-4 h-4 shrink-0" />
          <span>
            Heard <span className="font-mono">{feedback.detectedLabel}</span> — play a{' '}
            {feedback.direction === 'higher' ? 'lower' : 'higher'} note.
          </span>
        </div>
      );
    }

    if (!micActive) {
      return (
        <div className="flex flex-wrap items-center justify-between gap-3 py-2.5 px-3.5 rounded-lg bg-[var(--cn-surface-muted)] text-[var(--cn-ink-2)] text-sm">
          <span className="flex items-center gap-2">
            <MicOff className="w-4 h-4 shrink-0 text-[var(--cn-ink-subtle)]" />
            <span>
              {instrument === 'flute'
                ? 'Click Start Practice to use your mic (permission prompts automatically), or click any note below.'
                : instrument === 'piano'
                ? 'Click Start Practice to use your mic (permission prompts automatically), or press any key below.'
                : 'Click Start Practice to use your mic (permission prompts automatically), or click any fret below.'}
            </span>
          </span>
          <button
            type="button"
            onClick={onStartMic}
            className="text-xs font-semibold text-[var(--cn-accent)] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            Allow mic
          </button>
        </div>
      );
    }

    return (
      <div className="flex items-center gap-2 py-2.5 px-3.5 rounded-lg bg-[var(--cn-accent-2-soft)] text-[var(--cn-accent-2)] text-sm font-medium">
        <Mic className="w-4 h-4 shrink-0" />
        <span>
          {instrument === 'piano' && pianoHint
            ? pianoHint.handPractice === 'left'
              ? `Both hands shown · Advance on LH ${pianoHint.chordSymbol} (${pianoHint.lhNotes}).`
              : pianoHint.handPractice === 'right'
              ? `Both hands shown · Advance on RH ${targetNote?.writtenNote?.replace('#', '♯') ?? 'note'} (f${pianoHint.rhFinger}).`
              : `Both hands shown · Advance on RH ${targetNote?.writtenNote?.replace('#', '♯') ?? 'note'} (f${pianoHint.rhFinger}) + LH ${pianoHint.chordSymbol} (${pianoHint.lhNotes}).`
            : instrument === 'flute' && fluteHint
            ? `Listening — play ${fluteHint.label} (${fluteHint.register} register): ${fluteHint.summary}.`
            : `Listening — pluck ${targetNote?.writtenNote?.replace(/\d+$/, '') ?? 'the highlighted note'}${
                targetNote?.string !== undefined && targetNote?.fret !== undefined
                  ? ` (String ${targetNote.string}, ${targetNote.fret === 0 ? 'open' : `fret ${targetNote.fret}`})`
                  : ''
              }.`}
        </span>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[var(--cn-ink-subtle)]">Pointed note</p>
          {targetNote && !targetNote.isRest ? (
            <div className="flex items-baseline gap-3 mt-1">
              <span className="font-serif text-4xl font-semibold text-[var(--cn-ink)] leading-none">
                {targetNote.writtenNote?.replace('#', '♯')}
              </span>
              <span className="font-serif text-2xl text-[var(--cn-ink-muted)]">
                {targetNote.solfege}
              </span>
              {targetNote.lyric && (
                <span className="text-base italic text-[var(--cn-ink-subtle)]">
                  “{targetNote.lyric}”
                </span>
              )}
            </div>
          ) : (
            <p className="font-serif text-2xl text-[var(--cn-ink-muted)] mt-1">
              {feedback.kind === 'complete' ? 'Finished' : 'Rest'}
            </p>
          )}

          {targetNote && !targetNote.isRest && instrument === 'piano' && pianoHint && (
            <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-[var(--cn-ink-muted)]">
              <span className="font-medium text-[var(--cn-accent)]">
                RH finger {pianoHint.rhFinger}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-medium text-[var(--cn-accent-2)]">
                LH {pianoHint.chordSymbol}: {pianoHint.lhNotes}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-xs tabular-nums">
                Concert {midiToNoteLabel(pianoHint.rhMidi)} (
                {midiToFrequency(pianoHint.rhMidi).toFixed(1)} Hz)
              </span>
            </div>
          )}

          {targetNote && !targetNote.isRest && instrument === 'flute' && fluteHint && (
            <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-[var(--cn-ink-muted)]">
              <span className="font-medium text-[var(--cn-accent)]">
                {fluteHint.register} register
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-xs text-[var(--cn-ink)]">{fluteHint.summary}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-xs tabular-nums">
                {fluteHint.writtenLabel
                  ? `Written ${fluteHint.writtenLabel} → Sounds ${fluteHint.label} (${midiToFrequency(fluteHint.midi, fluteHint.referenceHz ?? 442).toFixed(1)} Hz @ A4=${fluteHint.referenceHz ?? 442})`
                  : `Concert ${fluteHint.label} (${midiToFrequency(fluteHint.midi, fluteHint.referenceHz ?? 440).toFixed(1)} Hz)`}
              </span>
            </div>
          )}

          {targetNote && !targetNote.isRest && instrument === 'guitar' && stringInfo && (
            <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-[var(--cn-ink-muted)]">
              <span>
                String {targetNote.string} ({stringInfo.name})
              </span>
              <span aria-hidden="true">·</span>
              <span>{targetNote.fret === 0 ? 'Open' : `Fret ${targetNote.fret}`}</span>
              <span aria-hidden="true">·</span>
              <span>{FINGER_NAMES[targetNote.finger ?? 0]}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-xs tabular-nums">
                Sounds {midiToNoteLabel(targetNote.soundingMidi ?? 48)} (
                {midiToFrequency(targetNote.soundingMidi ?? 48).toFixed(1)} Hz)
              </span>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onHearTarget}
          disabled={!targetNote || targetNote.isRest}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg border border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink)] hover:bg-[var(--cn-surface-muted)] disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Volume2 className="w-3.5 h-3.5" />
          Hear note
        </button>
      </div>

      {(micError || (!micActive && (micPermission === 'denied' || micPermission === 'unsupported'))) && (
        <MicPermissionBanner
          micError={micError}
          micPermission={micPermission}
          onRetryMic={onStartMic}
          compact
        />
      )}

      {renderFeedbackBanner()}

      {/* Real-time tuning needle & live mic signal meter */}
      <div className="pt-2 space-y-3 border-t border-[var(--cn-border)]">
        <div className="flex items-center justify-between text-xs text-[var(--cn-ink-muted)]">
          <span>Live pitch monitor</span>
          <span className="font-mono tabular-nums text-[var(--cn-ink)]">
            {latestPitch
              ? `${latestPitch.label} · ${latestPitch.frequency.toFixed(1)} Hz · ${
                  latestPitch.cents >= 0 ? `+${latestPitch.cents}` : latestPitch.cents
                }¢`
              : micActive
              ? instrument === 'flute'
                ? 'Waiting for flute tone'
                : instrument === 'piano'
                ? 'Waiting for piano note'
                : 'Waiting for string vibration'
              : 'Idle'}
          </span>
        </div>

        {/* Cents tuning bar */}
        <div className="relative h-6 flex items-center">
          <div className="w-full h-1.5 rounded-full bg-[var(--cn-border)] relative overflow-hidden">
            {/* Accepted tolerance window */}
            <div
              className="absolute top-0 bottom-0 bg-[var(--cn-accent)]/25"
              style={{
                left: `${50 - Math.min(48, centsTolerance)}%`,
                width: `${Math.min(96, centsTolerance * 2)}%`,
              }}
            />
          </div>
          {/* Center tick */}
          <div className="absolute left-1/2 -translate-x-1/2 w-0.5 h-4 bg-[var(--cn-ink-subtle)]" />
          {/* Live needle */}
          <div
            className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3 h-3 rounded-full border-2 border-[var(--cn-surface)] shadow-sm transition-[left,background-color] duration-75 ${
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
        <div className="flex justify-between text-[11px] font-mono tabular-nums text-[var(--cn-ink-subtle)] -mt-2">
          <span>-50¢ flat</span>
          <span>0¢ in tune</span>
          <span>+50¢ sharp</span>
        </div>

        {/* Input loudness bar with active noise gate tick */}
        <div className="flex items-center gap-3 pt-1">
          <span className="text-[11px] text-[var(--cn-ink-subtle)] whitespace-nowrap shrink-0">
            Mic level
          </span>
          <div className="relative flex-1 h-2 rounded-full bg-[var(--cn-border)] overflow-visible">
            <div className="w-full h-full rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-[width] duration-75 ${
                  rmsLevel >= effectiveRmsThreshold ? 'bg-[var(--cn-accent)]' : 'bg-[var(--cn-ink-subtle)]'
                }`}
                style={{ width: `${micActive ? levelPct : 0}%` }}
              />
            </div>
            <div
              title={`Detection gate: ${(effectiveRmsThreshold * 1000).toFixed(1)} mRMS`}
              className="absolute -top-0.5 -bottom-0.5 w-0.5 bg-[var(--cn-ink)] rounded-full"
              style={{ left: `${thresholdPct}%` }}
            />
          </div>
          <span className="font-mono text-[10px] tabular-nums text-[var(--cn-ink-subtle)] whitespace-nowrap shrink-0">
            Gate {(effectiveRmsThreshold * 1000).toFixed(0)}
          </span>
        </div>
      </div>
    </div>
  );
};
