import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Circle,
  Copy,
  Download,
  Loader2,
  Mic,
  MicOff,
  Music,
  Play,
  Save,
  Scissors,
  ScrollText,
  Settings2,
  Sparkles,
  Square,
  Trash2,
  Undo2,
  Upload,
  X,
} from 'lucide-react';
import { AiProviderPrefs, AI_PROVIDERS } from '../services/aiProviders';
import {
  downloadMidiBytes,
  formatMidiForClipboard,
  generateMidiFromNotes,
} from '../services/midiGenerator';
import { estimateBpmFromNotes } from '../services/recordingService';
import {
  InstrumentMode,
  NOTE_NAMES,
  PitchReading,
  RecordedNote,
  RecordedTake,
  SongIdentificationResult,
  getNoteColorByMidi,
  getNoteColorLegend,
  midiToNoteLabel,
} from '../types/music';

import { MicPermissionBanner } from './MicPermissionBanner';

interface RecordingStudioProps {
  instrument: InstrumentMode;
  isRecording: boolean;
  isStartingMic: boolean;
  micActive: boolean;
  micError: string | null;
  micPermission: 'prompt' | 'granted' | 'denied' | 'unsupported';
  rmsLevel: number;
  effectiveRmsThreshold: number;
  latestPitch: PitchReading | null;
  elapsedMs: number;
  recordedNotes: RecordedNote[];
  isPlayingBack: boolean;
  activePlaybackNoteId: string | null;
  playbackTimeMs: number;
  savedTakes: RecordedTake[];
  loadedTakeId: string | null;
  canUndoEdit: boolean;
  colorNotes: boolean;
  onToggleColorNotes: () => void;
  autoScroll: boolean;
  onToggleAutoScroll: () => void;
  currentIdentification: SongIdentificationResult | null;
  isIdentifying: boolean;
  identifyStatus: string | null;
  identifyError: string | null;
  aiPrefs: AiProviderPrefs;
  onAiPrefsChange: (next: AiProviderPrefs) => void;
  onToggleRecord: () => void;
  onRetryMic: () => void;
  onTogglePlayback: () => void;
  onAuditionNote: (midi: number) => void;
  onDeleteNote: (noteId: string) => void;
  onNudgeNotePitch: (noteId: string, semitones: number) => void;
  onNudgeNoteDuration: (noteId: string, deltaMs: number) => void;
  onTrimShortNotes: () => void;
  onCompactGaps: () => void;
  onUndoEdit: () => void;
  onClear: () => void;
  onSaveTake: (name: string) => void;
  onUpdateLoadedTake: () => void;
  onOpenOnStaff: (take?: RecordedTake) => void;
  onLoadTake: (take: RecordedTake) => void;
  onPlayTake: (take: RecordedTake) => void;
  onDeleteTake: (takeId: string) => void;
  onIdentify: () => void;
  onOpenLogs: () => void;
  isDarkTheme?: boolean;
}

const LETTER_TO_INDEX: Record<string, number> = {
  C: 0,
  D: 1,
  E: 2,
  F: 3,
  G: 4,
  A: 5,
  B: 6,
};

function midiToDiatonicIndex(midi: number): number {
  const octave = Math.floor(midi / 12) - 1;
  const noteName = NOTE_NAMES[((midi % 12) + 12) % 12];
  return octave * 7 + (LETTER_TO_INDEX[noteName.charAt(0)] ?? 0);
}

function isSharpMidi(midi: number): boolean {
  const pc = ((midi % 12) + 12) % 12;
  return pc === 1 || pc === 3 || pc === 6 || pc === 8 || pc === 10;
}

function formatTimer(ms: number): string {
  const totalSec = Math.max(0, ms / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${secs < 10 ? '0' : ''}${secs.toFixed(1)}`;
}

const CONFIDENCE_STYLES: Record<'High' | 'Medium' | 'Low', string> = {
  High: 'bg-[var(--cn-accent-soft)] text-[var(--cn-accent)]',
  Medium: 'bg-[var(--cn-warn-soft)] text-[var(--cn-warn)]',
  Low: 'bg-[var(--cn-surface-muted)] text-[var(--cn-ink-2)]',
};

export const RecordingStudio: React.FC<RecordingStudioProps> = ({
  instrument,
  isRecording,
  isStartingMic,
  micActive,
  micError,
  micPermission,
  rmsLevel,
  effectiveRmsThreshold,
  latestPitch,
  elapsedMs,
  recordedNotes,
  isPlayingBack,
  activePlaybackNoteId,
  playbackTimeMs,
  savedTakes,
  loadedTakeId,
  canUndoEdit,
  colorNotes,
  onToggleColorNotes,
  autoScroll,
  onToggleAutoScroll,
  currentIdentification,
  isIdentifying,
  identifyStatus,
  identifyError,
  aiPrefs,
  onAiPrefsChange,
  onToggleRecord,
  onRetryMic,
  onTogglePlayback,
  onAuditionNote,
  onDeleteNote,
  onNudgeNotePitch,
  onNudgeNoteDuration,
  onTrimShortNotes,
  onCompactGaps,
  onUndoEdit,
  onClear,
  onSaveTake,
  onUpdateLoadedTake,
  onOpenOnStaff,
  onLoadTake,
  onPlayTake,
  onDeleteTake,
  onIdentify,
  onOpenLogs,
  isDarkTheme = false,
}) => {
  const openRouterKey = aiPrefs.keys.openrouter ?? '';
  const openRouterModel = aiPrefs.models.openrouter ?? 'openrouter/auto:free';
  const [takeName, setTakeName] = useState('');
  const [showKeyConfig, setShowKeyConfig] = useState(!openRouterKey);
  const [copiedMidi, setCopiedMidi] = useState(false);
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);
  const [updatedSavedNotice, setUpdatedSavedNotice] = useState(false);

  const staffScrollRef = useRef<HTMLDivElement | null>(null);
  const rollScrollRef = useRef<HTMLDivElement | null>(null);

  const openRouterPresets =
    AI_PROVIDERS.find((p) => p.id === 'openrouter')?.presetModels ?? [];

  // Keep selectedNoteId valid if notes are deleted or cleared
  useEffect(() => {
    if (selectedNoteId && !recordedNotes.some((n) => n.id === selectedNoteId)) {
      setSelectedNoteId(null);
    }
  }, [recordedNotes, selectedNoteId]);

  const selectedNoteIndex = useMemo(
    () => (selectedNoteId ? recordedNotes.findIndex((n) => n.id === selectedNoteId) : -1),
    [recordedNotes, selectedNoteId]
  );
  const selectedNote = selectedNoteIndex >= 0 ? recordedNotes[selectedNoteIndex] : null;

  const shortNoteCount = useMemo(
    () => recordedNotes.filter((n) => n.durationMs < 150).length,
    [recordedNotes]
  );

  const loadedTake = useMemo(
    () => (loadedTakeId ? savedTakes.find((t) => t.id === loadedTakeId) ?? null : null),
    [savedTakes, loadedTakeId]
  );

  // Scoped MIDI editing keyboard shortcuts (only when not recording or typing)
  useEffect(() => {
    if (isRecording) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z' && canUndoEdit) {
        e.preventDefault();
        onUndoEdit();
        return;
      }
      if (!selectedNote) return;

      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        const nextNeighbor =
          recordedNotes[selectedNoteIndex + 1] ?? recordedNotes[selectedNoteIndex - 1] ?? null;
        onDeleteNote(selectedNote.id);
        setSelectedNoteId(nextNeighbor?.id ?? null);
      } else if (e.key === 'ArrowLeft' && selectedNoteIndex > 0) {
        e.preventDefault();
        const prev = recordedNotes[selectedNoteIndex - 1];
        setSelectedNoteId(prev.id);
        onAuditionNote(prev.midi);
      } else if (e.key === 'ArrowRight' && selectedNoteIndex < recordedNotes.length - 1) {
        e.preventDefault();
        const next = recordedNotes[selectedNoteIndex + 1];
        setSelectedNoteId(next.id);
        onAuditionNote(next.midi);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        onNudgeNotePitch(selectedNote.id, 1);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        onNudgeNotePitch(selectedNote.id, -1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    isRecording,
    canUndoEdit,
    selectedNote,
    selectedNoteIndex,
    recordedNotes,
    onUndoEdit,
    onDeleteNote,
    onAuditionNote,
    onNudgeNotePitch,
  ]);

  // Auto-generate valid Standard MIDI File + key/tempo metadata purely locally (no AI)
  const estimatedBpm = useMemo(() => estimateBpmFromNotes(recordedNotes), [recordedNotes]);
  const generatedMidi = useMemo(() => {
    if (recordedNotes.length === 0) return null;
    return generateMidiFromNotes(
      recordedNotes,
      estimatedBpm,
      instrument,
      takeName.trim() ||
        loadedTake?.name ||
        `${instrument === 'piano' ? 'Piano' : instrument === 'flute' ? 'Flute' : 'Guitar'} Recording`
    );
  }, [recordedNotes, estimatedBpm, instrument, takeName, loadedTake?.name]);

  // Display 8vb treble clef if melody sits predominantly in the low guitar register
  const displayOctaveShift = useMemo(() => {
    if (recordedNotes.length === 0) return instrument === 'guitar' ? 12 : 0;
    const avg = recordedNotes.reduce((sum, n) => sum + n.midi, 0) / recordedNotes.length;
    return avg < 58 ? 12 : 0;
  }, [recordedNotes, instrument]);

  // Auto-scroll only inside the staff/roll containers when notes overflow their width
  useEffect(() => {
    if (!isRecording || !autoScroll) return;
    if (staffScrollRef.current && staffScrollRef.current.scrollWidth > staffScrollRef.current.clientWidth) {
      staffScrollRef.current.scrollLeft =
        staffScrollRef.current.scrollWidth - staffScrollRef.current.clientWidth;
    }
    if (rollScrollRef.current && rollScrollRef.current.scrollWidth > rollScrollRef.current.clientWidth) {
      rollScrollRef.current.scrollLeft =
        rollScrollRef.current.scrollWidth - rollScrollRef.current.clientWidth;
    }
  }, [recordedNotes.length, isRecording, autoScroll]);

  const totalDurationMs = useMemo(() => {
    if (recordedNotes.length === 0) return Math.max(elapsedMs, 4000);
    const last = recordedNotes[recordedNotes.length - 1];
    return Math.max(elapsedMs, last.startMs + last.durationMs + 400, 4000);
  }, [recordedNotes, elapsedMs]);

  const { minMidi, maxMidi } = useMemo(() => {
    if (recordedNotes.length === 0) return { minMidi: 55, maxMidi: 76 };
    const midis = recordedNotes.map((n) => n.midi);
    return {
      minMidi: Math.min(...midis) - 2,
      maxMidi: Math.max(...midis) + 2,
    };
  }, [recordedNotes]);

  const staffWidth = Math.max(760, 108 + recordedNotes.length * 52);
  const rollWidth = Math.max(760, Math.round((totalDurationMs / 1000) * 110));
  const trebleTopY = 34;
  const lineGap = 11;
  const step = lineGap / 2;
  const staffHeight = lineGap * 4;

  // Live microphone meter percentage (log-like curve for clear visual feedback)
  const effectiveGate = isRecording
    ? Math.max(0.004, effectiveRmsThreshold * 0.72)
    : effectiveRmsThreshold;
  const meterPct = Math.min(100, Math.round(Math.sqrt(Math.max(0, rmsLevel) / 0.14) * 100));
  const gatePct = Math.min(95, Math.round(Math.sqrt(effectiveGate / 0.14) * 100));

  const handleSelectNote = (note: RecordedNote) => {
    setSelectedNoteId(note.id);
    onAuditionNote(note.midi);
  };

  const handleDeleteWithAdvance = (noteId: string) => {
    const idx = recordedNotes.findIndex((n) => n.id === noteId);
    const neighbor =
      idx >= 0 ? recordedNotes[idx + 1] ?? recordedNotes[idx - 1] ?? null : null;
    onDeleteNote(noteId);
    if (selectedNoteId === noteId) {
      setSelectedNoteId(neighbor?.id ?? null);
    }
  };

  const handleSave = () => {
    if (recordedNotes.length === 0) return;
    const defaultName =
      currentIdentification?.bestGuess &&
      currentIdentification.bestGuess !== 'See AI analysis below'
        ? currentIdentification.bestGuess
        : `${instrument === 'piano' ? 'Piano' : instrument === 'flute' ? 'Flute' : 'Guitar'} Take ${savedTakes.length + 1}`;
    onSaveTake(takeName.trim() || defaultName);
    setTakeName('');
  };

  const handleUpdateSaved = () => {
    onUpdateLoadedTake();
    setUpdatedSavedNotice(true);
    window.setTimeout(() => setUpdatedSavedNotice(false), 1800);
  };

  const handleDownloadCurrentMidi = () => {
    if (!generatedMidi) return;
    const name =
      takeName.trim() ||
      loadedTake?.name ||
      (currentIdentification?.bestGuess &&
      currentIdentification.bestGuess !== 'See AI analysis below'
        ? currentIdentification.bestGuess
        : `${instrument}-recording`);
    downloadMidiBytes(generatedMidi.bytes, name);
  };

  const handleCopyMidi = async () => {
    if (!generatedMidi) return;
    try {
      await navigator.clipboard.writeText(formatMidiForClipboard(generatedMidi));
      setCopiedMidi(true);
      window.setTimeout(() => setCopiedMidi(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleDownloadTakeMidi = (take: RecordedTake) => {
    const midi = generateMidiFromNotes(
      take.notes,
      take.estimatedBpm || estimateBpmFromNotes(take.notes),
      take.instrument,
      take.name
    );
    downloadMidiBytes(midi.bytes, take.name);
  };

  return (
    <div className="bg-[var(--cn-surface)] border border-[var(--cn-border)] rounded-2xl p-4 sm:p-6 shadow-[0_1px_2px_rgba(28,25,23,0.04)] space-y-6">
      {/* Header + Primary Record / Play / Download MIDI Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-[var(--cn-border-subtle)]">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="font-serif text-xl sm:text-2xl font-semibold text-[var(--cn-ink)] tracking-tight">
              Record to MIDI &amp; Identify
            </h2>
            {isRecording && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[var(--cn-danger-soft)] text-[var(--cn-danger)] font-mono text-[11px] font-semibold">
                <span className="w-2 h-2 rounded-full bg-[var(--cn-danger)] animate-pulse" />
                REC {formatTimer(elapsedMs)}
              </span>
            )}
          </div>
          <p className="text-xs text-[var(--cn-ink-2)]">
            Press <strong className="text-[var(--cn-ink)]">Record</strong> to auto-start your microphone and generate live MIDI + sheet music locally (no AI). Click any note to edit or remove mistakes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onToggleRecord}
            disabled={isStartingMic}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-70 ${
              isRecording
                ? 'bg-[var(--cn-danger)] text-white hover:opacity-90'
                : 'bg-[var(--cn-ink)] text-[var(--cn-canvas)] hover:opacity-90'
            }`}
          >
            {isStartingMic ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Opening mic…
              </>
            ) : isRecording ? (
              <>
                <Square className="w-3.5 h-3.5 fill-current" />
                Stop recording
              </>
            ) : (
              <>
                <Circle className="w-3.5 h-3.5 fill-[#EF4444] text-[#EF4444]" />
                Record
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onTogglePlayback}
            disabled={recordedNotes.length === 0 || isRecording}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 ${
              isPlayingBack
                ? 'border-[var(--cn-accent-2)] bg-[var(--cn-accent-2)] text-white hover:opacity-90'
                : 'border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink)] hover:bg-[var(--cn-surface-well)]'
            }`}
          >
            {isPlayingBack ? (
              <>
                <Square className="w-3.5 h-3.5 fill-current" />
                Stop
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 fill-current" />
                Play MIDI
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleDownloadCurrentMidi}
            disabled={!generatedMidi || isRecording}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-[var(--cn-accent)]/35 bg-[var(--cn-accent-soft)] text-[var(--cn-accent)] hover:opacity-90 disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Download .mid
          </button>

          <button
            type="button"
            onClick={() => onOpenOnStaff()}
            disabled={recordedNotes.length === 0 || isRecording}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink)] hover:bg-[var(--cn-surface-well)] disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            Open on staff
          </button>

          <button
            type="button"
            onClick={() => {
              setSelectedNoteId(null);
              onClear();
            }}
            disabled={recordedNotes.length === 0 && !isRecording}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-[var(--cn-border)] text-[var(--cn-ink-2)] hover:text-[var(--cn-ink)] hover:bg-[var(--cn-surface-well)] disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear
          </button>
        </div>
      </div>

      {(micError || (!micActive && (micPermission === 'denied' || micPermission === 'unsupported'))) && (
        <MicPermissionBanner
          micError={micError}
          micPermission={micPermission}
          onRetryMic={onRetryMic}
          compact
        />
      )}

      {/* Live Microphone Status & Signal Level Meter */}
      {(isRecording || micActive) && (
        <div
          className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border text-[var(--cn-ink)] ${
            isRecording
              ? 'bg-[var(--cn-danger-soft)] border-[var(--cn-danger)]/35'
              : 'bg-[var(--cn-accent-soft)] border-[var(--cn-accent)]/35'
          }`}
        >
          <>
              <div className="flex items-center gap-2.5 min-w-0">
                <Mic
                  className={`w-4 h-4 shrink-0 ${
                    isRecording ? 'text-[var(--cn-danger)]' : 'text-[var(--cn-accent)]'
                  }`}
                />
                <div className="w-36 sm:w-44 h-2.5 rounded-full bg-[var(--cn-border)] relative overflow-hidden shrink-0">
                  <div
                    className={`h-full transition-[width] duration-75 ${
                      rmsLevel >= effectiveGate ? 'bg-[var(--cn-accent)]' : 'bg-[var(--cn-ink-subtle)]'
                    }`}
                    style={{ width: `${meterPct}%` }}
                  />
                  <div
                    title="Noise gate threshold"
                    className="absolute top-0 bottom-0 w-0.5 bg-[var(--cn-ink)]/60"
                    style={{ left: `${gatePct}%` }}
                  />
                </div>
                <span className="text-[11px] font-mono tabular-nums text-[var(--cn-ink-2)] whitespace-nowrap">
                  {(rmsLevel * 1000).toFixed(0)} mRMS
                </span>
              </div>

              <div className="flex items-center gap-2 text-xs">
                {latestPitch ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-[var(--cn-surface)] border border-[var(--cn-border-strong)] font-mono font-semibold text-[var(--cn-accent)]">
                    <span>{latestPitch.label.replace('#', '♯')}</span>
                    <span className="text-[var(--cn-ink-muted)] font-normal">MIDI {latestPitch.midi}</span>
                    <span className="text-[var(--cn-ink-subtle)] font-normal">
                      {latestPitch.frequency.toFixed(0)} Hz
                    </span>
                  </span>
                ) : (
                  <span className="text-[var(--cn-ink-muted)]">
                    {isRecording
                      ? micActive
                        ? 'Listening for notes… play or hum clearly'
                        : 'Recording on-screen notes (mic off)'
                      : 'Microphone ready'}
                  </span>
                )}
              </div>
          </>
        </div>
      )}

      {/* Live Musical Representation: Staff Strip + Pitch Contour Roll */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--cn-ink-muted)]">
          <span className="font-medium text-[var(--cn-ink-2)]">
            Live notation preview ({recordedNotes.length} note{recordedNotes.length === 1 ? '' : 's'})
            {displayOctaveShift === 12 && recordedNotes.length > 0 && (
              <span className="ml-2 text-[var(--cn-ink-muted)] font-normal">
                · Treble <em className="font-serif">8vb</em> (true concert MIDI shown below)
              </span>
            )}
          </span>
          <div className="flex items-center gap-3 font-mono tabular-nums">
            <button
              type="button"
              onClick={onToggleColorNotes}
              className={`px-2.5 py-1 rounded-md border font-sans text-xs font-medium transition-colors cursor-pointer ${
                colorNotes
                  ? 'border-[var(--cn-ink)] bg-[var(--cn-ink)] text-[var(--cn-canvas)]'
                  : 'border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink-2)] hover:bg-[var(--cn-surface-well)]'
              }`}
            >
              Colors
            </button>
            <button
              type="button"
              onClick={onToggleAutoScroll}
              aria-pressed={autoScroll}
              className={`px-2.5 py-1 rounded-md border font-sans text-xs font-medium transition-colors cursor-pointer ${
                autoScroll
                  ? 'border-[var(--cn-ink)] bg-[var(--cn-ink)] text-[var(--cn-canvas)]'
                  : 'border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink-2)] hover:bg-[var(--cn-surface-well)]'
              }`}
            >
              Auto-scroll
            </button>
            <span>
              Duration{' '}
              {formatTimer(
                totalDurationMs === 4000 && recordedNotes.length === 0 ? 0 : totalDurationMs - 400
              )}
            </span>
          </div>
        </div>

        {/* 1) Live Scrolling Treble Staff */}
        <div
          ref={staffScrollRef}
          className="w-full overflow-x-auto rounded-xl border border-[var(--cn-border-subtle)] bg-[var(--cn-staff-paper)] p-2"
        >
          <svg
            viewBox={`0 0 ${staffWidth} 142`}
            style={{ width: `${staffWidth}px`, minWidth: '100%' }}
            className="h-auto block select-none"
            role="img"
            aria-label="Live musical staff showing recorded notes"
          >
            {[0, 1, 2, 3, 4].map((line) => (
              <line
                key={line}
                x1={16}
                y1={trebleTopY + line * lineGap}
                x2={staffWidth - 16}
                y2={trebleTopY + line * lineGap}
                stroke="var(--cn-staff-line)"
                strokeWidth={1.05}
              />
            ))}
            <text
              x={22}
              y={trebleTopY + 38}
              fontSize="58"
              fill="var(--cn-note-ink)"
              fontFamily="Times New Roman, Georgia, serif"
            >
              𝄞
            </text>
            {displayOctaveShift === 12 && (
              <text
                x={41}
                y={trebleTopY + 55}
                fontSize="12"
                fontStyle="italic"
                fontWeight="700"
                fill="var(--cn-ink-2)"
                fontFamily="Times New Roman, Georgia, serif"
              >
                8
              </text>
            )}

            {recordedNotes.length === 0 && (
              <text
                x={92}
                y={trebleTopY + staffHeight / 2 + 4}
                fontSize="12"
                fill="var(--cn-ink-muted)"
                fontFamily="Plus Jakarta Sans, sans-serif"
              >
                {isRecording
                  ? 'Microphone is active — play notes on your instrument or press keys to see them appear here.'
                  : 'Click Record above to open your microphone and auto-generate notes & MIDI in real time.'}
              </text>
            )}

            {recordedNotes.map((n, i) => {
              const x = 92 + i * 52;
              const visualMidi = n.midi + displayOctaveShift;
              const dIdx = midiToDiatonicIndex(visualMidi);
              const clampedIdx = Math.max(24, Math.min(43, dIdx));
              const y = trebleTopY + (38 - clampedIdx) * step;
              const isPlaying = n.id === activePlaybackNoteId;
              const isSelected = n.id === selectedNoteId;
              const pitchColor = colorNotes ? getNoteColorByMidi(n.midi, isDarkTheme) : null;
              const color = isPlaying
                ? 'var(--cn-accent-2)'
                : isSelected
                ? 'var(--cn-danger)'
                : pitchColor ?? 'var(--cn-accent)';

              const ledgers: number[] = [];
              for (let idx = 28; idx >= clampedIdx; idx -= 2) {
                ledgers.push(trebleTopY + (38 - idx) * step);
              }
              for (let idx = 40; idx <= clampedIdx; idx += 2) {
                ledgers.push(trebleTopY + (38 - idx) * step);
              }

              return (
                <g
                  key={n.id}
                  onClick={() => handleSelectNote(n)}
                  className="cursor-pointer"
                >
                  {(isPlaying || isSelected) && (
                    <rect
                      x={x - 16}
                      y={10}
                      width={32}
                      height={124}
                      rx={6}
                      fill={isPlaying ? 'rgba(59, 130, 246, 0.14)' : 'rgba(239, 68, 68, 0.12)'}
                      stroke={isSelected && !isPlaying ? 'rgba(239, 68, 68, 0.45)' : 'none'}
                      strokeWidth={1}
                    />
                  )}
                  {ledgers.map((ly) => (
                    <line
                      key={ly}
                      x1={x - 9}
                      y1={ly}
                      x2={x + 9}
                      y2={ly}
                      stroke={color}
                      strokeWidth={1.15}
                    />
                  ))}
                  {isSharpMidi(n.midi) && (
                    <text
                      x={x - 13}
                      y={y + 4.5}
                      fontSize="14"
                      fill={color}
                      fontFamily="Times New Roman, serif"
                    >
                      ♯
                    </text>
                  )}
                  <line
                    x1={clampedIdx >= 34 ? x - 5.4 : x + 5.4}
                    y1={y}
                    x2={clampedIdx >= 34 ? x - 5.4 : x + 5.4}
                    y2={clampedIdx >= 34 ? y + 25 : y - 25}
                    stroke={color}
                    strokeWidth={1.4}
                  />
                  <ellipse
                    cx={x}
                    cy={y}
                    rx={5.8}
                    ry={4.1}
                    transform={`rotate(-18 ${x} ${y})`}
                    fill={color}
                  />
                  <text
                    x={x}
                    y={116}
                    textAnchor="middle"
                    fontSize="10"
                    fontWeight={isPlaying || isSelected ? '700' : '600'}
                    fontFamily="IBM Plex Mono, monospace"
                    fill={isPlaying ? 'var(--cn-accent-2)' : isSelected ? 'var(--cn-danger)' : 'var(--cn-note-ink)'}
                  >
                    {n.label}
                  </text>
                  <text
                    x={x}
                    y={130}
                    textAnchor="middle"
                    fontSize="8.5"
                    fontFamily="IBM Plex Mono, monospace"
                    fill={isPlaying ? 'var(--cn-accent-2)' : isSelected ? 'var(--cn-danger)' : 'var(--cn-ink-muted)'}
                  >
                    m{n.midi}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* 2) Synchronized Pitch Contour Timeline (Piano Roll) */}
        {recordedNotes.length > 0 && (
          <div
            ref={rollScrollRef}
            className="w-full overflow-x-auto rounded-xl border border-[var(--cn-border-subtle)] bg-[var(--cn-surface)] p-2"
          >
            <svg
              viewBox={`0 0 ${rollWidth} 96`}
              style={{ width: `${rollWidth}px`, minWidth: '100%' }}
              className="h-auto block select-none"
              role="img"
              aria-label="Timeline roll of recorded note pitches and durations"
            >
              {[0.25, 0.5, 0.75].map((f) => (
                <line
                  key={f}
                  x1={0}
                  y1={f * 84 + 6}
                  x2={rollWidth}
                  y2={f * 84 + 6}
                  stroke="var(--cn-border-subtle)"
                  strokeWidth={1}
                />
              ))}

              {Array.from({ length: Math.ceil(totalDurationMs / 1000) + 1 }, (_, sec) => {
                const x = ((sec * 1000) / totalDurationMs) * (rollWidth - 20) + 10;
                return (
                  <g key={sec}>
                    <line x1={x} y1={0} x2={x} y2={82} stroke="var(--cn-border-subtle)" strokeWidth={1} />
                    <text
                      x={x + 2}
                      y={92}
                      fontSize="8.5"
                      fontFamily="IBM Plex Mono, monospace"
                      fill="var(--cn-ink-subtle)"
                    >
                      {sec}s
                    </text>
                  </g>
                );
              })}

              {recordedNotes.map((n) => {
                const span = Math.max(1, maxMidi - minMidi);
                const x = (n.startMs / totalDurationMs) * (rollWidth - 20) + 10;
                const w = Math.max(16, (n.durationMs / totalDurationMs) * (rollWidth - 20));
                const y = 10 + (1 - (n.midi - minMidi) / span) * 62;
                const isPlaying = n.id === activePlaybackNoteId;
                const isSelected = n.id === selectedNoteId;

                return (
                  <g
                    key={`bar-${n.id}`}
                    onClick={() => handleSelectNote(n)}
                    className="cursor-pointer"
                  >
                    <rect
                      x={x}
                      y={y - 6}
                      width={w}
                      height={12}
                      rx={4}
                      fill={
                        isPlaying
                          ? 'var(--cn-accent-2)'
                          : isSelected
                          ? 'var(--cn-danger)'
                          : colorNotes
                          ? getNoteColorByMidi(n.midi, isDarkTheme)
                          : 'var(--cn-accent)'
                      }
                      opacity={isPlaying || isSelected ? 1 : 0.88}
                    />
                    {w >= 26 && (
                      <text
                        x={x + 5}
                        y={y + 3}
                        fontSize="8.5"
                        fontWeight="700"
                        fontFamily="IBM Plex Mono, monospace"
                        fill="#FFFFFF"
                      >
                        {n.label}
                      </text>
                    )}
                  </g>
                );
              })}

              {(isPlayingBack || isRecording) && (
                <line
                  x1={
                    ((isRecording ? elapsedMs : playbackTimeMs) / totalDurationMs) *
                      (rollWidth - 20) +
                    10
                  }
                  y1={0}
                  x2={
                    ((isRecording ? elapsedMs : playbackTimeMs) / totalDurationMs) *
                      (rollWidth - 20) +
                    10
                  }
                  y2={84}
                  stroke={isRecording ? 'var(--cn-danger)' : 'var(--cn-accent-2)'}
                  strokeWidth={2}
                />
              )}
            </svg>
          </div>
        )}

        {/* 3) Auto-Generated MIDI Editor & Export Panel (Deterministic, Zero AI) */}
        {generatedMidi && (
          <div className="rounded-xl border border-[var(--cn-border)] bg-[var(--cn-surface-soft)] p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <Music className="w-4 h-4 text-[var(--cn-accent)] shrink-0" />
                <span className="font-semibold text-[var(--cn-ink)]">
                  Auto-generated MIDI editor
                </span>
                <span className="font-mono text-[11px] text-[var(--cn-ink-2)]">
                  Key: {generatedMidi.detectedKey} · ~{generatedMidi.bpm} BPM ·{' '}
                  {generatedMidi.events.length} events · {generatedMidi.byteLength} bytes
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={onUndoEdit}
                  disabled={!canUndoEdit || isRecording}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded-md border border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink-2)] hover:bg-[var(--cn-surface-well)] disabled:opacity-40 cursor-pointer"
                  title="Undo last MIDI edit (Ctrl+Z)"
                >
                  <Undo2 className="w-3 h-3" />
                  Undo
                </button>
                {shortNoteCount > 0 && shortNoteCount < recordedNotes.length && (
                  <button
                    type="button"
                    onClick={onTrimShortNotes}
                    disabled={isRecording}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded-md border border-[var(--cn-danger)]/40 bg-[var(--cn-danger-soft)] text-[var(--cn-danger)] hover:opacity-90 disabled:opacity-40 cursor-pointer"
                    title="Remove accidental notes shorter than 150ms"
                  >
                    <Scissors className="w-3 h-3" />
                    Trim {shortNoteCount} short
                  </button>
                )}
                <button
                  type="button"
                  onClick={onCompactGaps}
                  disabled={recordedNotes.length < 2 || isRecording}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded-md border border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink-2)] hover:bg-[var(--cn-surface-well)] disabled:opacity-40 cursor-pointer"
                  title="Tighten empty silence gaps left after removing notes"
                >
                  Close gaps
                </button>
                <button
                  type="button"
                  onClick={handleCopyMidi}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded-md border border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink-2)] hover:bg-[var(--cn-surface-well)] cursor-pointer"
                >
                  {copiedMidi ? (
                    <>
                      <Check className="w-3 h-3 text-[var(--cn-accent)]" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      Copy JSON
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadCurrentMidi}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-md bg-[var(--cn-accent)] text-white hover:bg-[var(--cn-accent-hover)] cursor-pointer"
                >
                  <Download className="w-3 h-3" />
                  Export .mid
                </button>
              </div>
            </div>

            {/* Clickable MIDI Note Chips with instant × remove */}
            <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto pr-1">
              {generatedMidi.events.map((ev, idx) => {
                const orig = recordedNotes[idx];
                if (!orig) return null;
                const isPlaying = orig.id === activePlaybackNoteId;
                const isSelected = orig.id === selectedNoteId;
                const chipColor = colorNotes ? getNoteColorByMidi(ev.midi, isDarkTheme) : null;
                return (
                  <div
                    key={orig.id}
                    style={
                      !isPlaying && !isSelected && chipColor
                        ? {
                            backgroundColor: `${chipColor}18`,
                            borderColor: `${chipColor}66`,
                            color: chipColor,
                          }
                        : undefined
                    }
                    className={`inline-flex items-center rounded border font-mono text-[11px] transition-colors ${
                      isPlaying
                        ? 'bg-[var(--cn-accent-2)] border-[var(--cn-accent-2)] text-white font-semibold'
                        : isSelected
                        ? 'bg-[var(--cn-danger-soft)] border-[var(--cn-danger)] text-[var(--cn-danger)] font-semibold'
                        : chipColor
                        ? 'font-semibold'
                        : 'bg-[var(--cn-surface)] border-[var(--cn-border)] text-[var(--cn-ink)] hover:border-[var(--cn-accent)]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleSelectNote(orig)}
                      title={`#${ev.index} · ${(orig.startMs / 1000).toFixed(2)}s · ${orig.durationMs}ms (click to select & edit)`}
                      className="px-2 py-0.5 cursor-pointer"
                    >
                      {ev.note}
                      <span
                        className={
                          isPlaying
                            ? 'text-white/80'
                            : isSelected
                            ? 'text-[var(--cn-danger)]/80'
                            : 'text-[var(--cn-ink-muted)]'
                        }
                      >
                        ({ev.midi})
                      </span>
                    </button>
                    {!isRecording && (
                      <button
                        type="button"
                        onClick={() => handleDeleteWithAdvance(orig.id)}
                        aria-label={`Remove ${ev.note}`}
                        title={`Remove ${ev.note}`}
                        className={`pr-1.5 pl-0.5 py-0.5 rounded-r cursor-pointer ${
                          isPlaying
                            ? 'text-white/80 hover:text-white'
                            : isSelected
                            ? 'text-[var(--cn-danger)] hover:opacity-80'
                            : 'text-[var(--cn-ink-subtle)] hover:text-[var(--cn-danger)]'
                        }`}
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Selected Note Inline Inspector Bar */}
            {selectedNote && !isRecording ? (
              <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2.5 border-t border-[var(--cn-border)] text-xs">
                <div className="flex flex-wrap items-center gap-2 font-mono tabular-nums">
                  <span className="px-2 py-0.5 rounded bg-[var(--cn-danger-soft)] text-[var(--cn-danger)] font-bold">
                    #{selectedNoteIndex + 1} {selectedNote.label}
                  </span>
                  <span className="text-[var(--cn-ink-2)]">
                    MIDI {selectedNote.midi} · {(selectedNote.startMs / 1000).toFixed(2)}s ·{' '}
                    {selectedNote.durationMs}ms
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onAuditionNote(selectedNote.midi)}
                    className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded border border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink)] hover:bg-[var(--cn-surface-well)] cursor-pointer"
                  >
                    <Play className="w-3 h-3 fill-current" />
                    Hear
                  </button>
                  <div className="inline-flex items-center rounded border border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink)] overflow-hidden">
                    <span className="px-1.5 text-[10px] text-[var(--cn-ink-muted)] border-r border-[var(--cn-border-subtle)]">
                      Pitch
                    </span>
                    <button
                      type="button"
                      onClick={() => onNudgeNotePitch(selectedNote.id, -12)}
                      title="Down one octave"
                      className="px-1.5 py-1 text-[11px] font-mono hover:bg-[var(--cn-surface-well)] cursor-pointer"
                    >
                      -Oct
                    </button>
                    <button
                      type="button"
                      onClick={() => onNudgeNotePitch(selectedNote.id, -1)}
                      title="Down one semitone (ArrowDown)"
                      className="px-1.5 py-1 text-[11px] font-mono hover:bg-[var(--cn-surface-well)] border-l border-[var(--cn-border-subtle)] cursor-pointer"
                    >
                      -1
                    </button>
                    <button
                      type="button"
                      onClick={() => onNudgeNotePitch(selectedNote.id, 1)}
                      title="Up one semitone (ArrowUp)"
                      className="px-1.5 py-1 text-[11px] font-mono hover:bg-[var(--cn-surface-well)] border-l border-[var(--cn-border-subtle)] cursor-pointer"
                    >
                      +1
                    </button>
                    <button
                      type="button"
                      onClick={() => onNudgeNotePitch(selectedNote.id, 12)}
                      title="Up one octave"
                      className="px-1.5 py-1 text-[11px] font-mono hover:bg-[var(--cn-surface-well)] border-l border-[var(--cn-border-subtle)] cursor-pointer"
                    >
                      +Oct
                    </button>
                  </div>
                  <div className="inline-flex items-center rounded border border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink)] overflow-hidden">
                    <span className="px-1.5 text-[10px] text-[var(--cn-ink-muted)] border-r border-[var(--cn-border-subtle)]">
                      Len
                    </span>
                    <button
                      type="button"
                      onClick={() => onNudgeNoteDuration(selectedNote.id, -100)}
                      className="px-1.5 py-1 text-[11px] font-mono hover:bg-[var(--cn-surface-well)] cursor-pointer"
                    >
                      -100ms
                    </button>
                    <button
                      type="button"
                      onClick={() => onNudgeNoteDuration(selectedNote.id, 100)}
                      className="px-1.5 py-1 text-[11px] font-mono hover:bg-[var(--cn-surface-well)] border-l border-[var(--cn-border-subtle)] cursor-pointer"
                    >
                      +100ms
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteWithAdvance(selectedNote.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded bg-[var(--cn-danger)] text-white hover:opacity-90 cursor-pointer"
                    title="Delete selected note (Delete / Backspace)"
                  >
                    <Trash2 className="w-3 h-3" />
                    Delete
                  </button>
                </div>
              </div>
            ) : (
              !isRecording && (
                <p className="text-[11px] text-[var(--cn-ink-muted)]">
                  Click any note on the staff, timeline, or chip list to edit pitch/length, or press <strong className="text-[var(--cn-ink-2)]">×</strong> to remove accidental notes. Keyboard: <span className="font-mono">←/→</span> select · <span className="font-mono">↑/↓</span> pitch · <span className="font-mono">Del</span> remove · <span className="font-mono">Ctrl+Z</span> undo.
                </p>
              )
            )}
            {colorNotes && (
              <div className="pt-2 border-t border-[var(--cn-border-subtle)] flex flex-wrap items-center gap-x-3 gap-y-1 text-[10.5px]">
                <span className="font-semibold text-[var(--cn-ink-2)]">Note colors:</span>
                {getNoteColorLegend(isDarkTheme).map((item) => (
                  <span key={item.note} className="inline-flex items-center gap-1 font-mono font-semibold text-[var(--cn-ink)]">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: item.color }}
                    />
                    {item.note}
                    <span className="font-sans font-normal text-[var(--cn-ink-muted)]">{item.solfege}</span>
                  </span>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Save Take + Identify Song Name from MIDI with OpenRouter */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-4 border-t border-[var(--cn-border-subtle)]">
        {/* Save / Store Recording */}
        <div className="lg:col-span-5 space-y-2.5">
          <label htmlFor="take-name-input" className="text-xs font-semibold text-[var(--cn-ink)] block">
            Store recording locally
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <input
              id="take-name-input"
              type="text"
              value={takeName}
              onChange={(e) => setTakeName(e.target.value)}
              placeholder={
                loadedTake
                  ? `Rename "${loadedTake.name}" or save copy…`
                  : `e.g. ${
                      instrument === 'piano'
                        ? 'Morning piano idea'
                        : instrument === 'flute'
                        ? 'Flute melody sketch'
                        : 'Melody sketch'
                    }`
              }
              className="flex-1 min-w-[160px] px-3 py-2 text-xs rounded-lg border border-[var(--cn-border-strong)] bg-[var(--cn-surface-soft)] text-[var(--cn-ink)] placeholder:text-[var(--cn-ink-subtle)] focus:outline-none focus:ring-2 focus:ring-[var(--cn-accent)]/25 focus:border-[var(--cn-accent)]"
            />
            {loadedTake && (
              <button
                type="button"
                onClick={handleUpdateSaved}
                disabled={recordedNotes.length === 0 || isRecording}
                className="inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold rounded-lg border border-[var(--cn-accent)] text-[var(--cn-accent)] bg-[var(--cn-surface)] hover:bg-[var(--cn-accent-soft)] disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {updatedSavedNotice ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    Updated
                  </>
                ) : (
                  'Update saved'
                )}
              </button>
            )}
            <button
              type="button"
              onClick={handleSave}
              disabled={recordedNotes.length === 0 || isRecording}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-[var(--cn-accent)] text-white hover:bg-[var(--cn-accent-hover)] disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              {loadedTake ? 'Save copy' : 'Save take'}
            </button>
          </div>
          <p className="text-[11px] text-[var(--cn-ink-muted)]">
            Saves directly in your browser so you can replay, edit, export .mid, or open it on the main staff anytime.
          </p>
        </div>

        {/* Identify Song Name from MIDI with OpenRouter AI */}
        <div className="lg:col-span-7 lg:border-l lg:border-[var(--cn-border-subtle)] lg:pl-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-xs font-semibold text-[var(--cn-ink)] block">
                Identify song name from MIDI (OpenRouter)
              </span>
              <span className="text-[11px] text-[var(--cn-ink-muted)]">
                Sends your edited MIDI only to match a familiar song name &amp; artist.
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowKeyConfig((v) => !v)}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--cn-ink-2)] hover:text-[var(--cn-ink)] cursor-pointer"
              >
                <Settings2 className="w-3.5 h-3.5" />
                {showKeyConfig ? 'Hide key' : 'Key & model'}
              </button>
              <button
                type="button"
                onClick={onIdentify}
                disabled={recordedNotes.length < 3 || isRecording || isIdentifying}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-[var(--cn-accent-2)] text-white hover:opacity-90 disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isIdentifying ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Identifying…
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5" />
                    Identify song name
                  </>
                )}
              </button>
            </div>
          </div>

          {showKeyConfig && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-3 rounded-xl bg-[var(--cn-surface-soft)] border border-[var(--cn-border-subtle)]">
              <div className="space-y-1">
                <label htmlFor="rec-or-key" className="text-[11px] font-medium text-[var(--cn-ink-2)] block">
                  OpenRouter API key
                </label>
                <input
                  id="rec-or-key"
                  type="password"
                  value={openRouterKey}
                  onChange={(e) =>
                    onAiPrefsChange({
                      ...aiPrefs,
                      keys: { ...aiPrefs.keys, openrouter: e.target.value },
                    })
                  }
                  placeholder="sk-or-v1-..."
                  className="w-full px-2.5 py-1.5 text-xs font-mono rounded-md border border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink)] focus:outline-none focus:ring-2 focus:ring-[var(--cn-accent-2)]/25 focus:border-[var(--cn-accent-2)]"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="rec-or-model" className="text-[11px] font-medium text-[var(--cn-ink-2)] block">
                  OpenRouter model
                </label>
                <select
                  id="rec-or-model"
                  value={openRouterModel}
                  onChange={(e) =>
                    onAiPrefsChange({
                      ...aiPrefs,
                      models: { ...aiPrefs.models, openrouter: e.target.value },
                    })
                  }
                  className="w-full px-2.5 py-1.5 text-xs rounded-md border border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink)] focus:outline-none focus:ring-2 focus:ring-[var(--cn-accent-2)]/25 focus:border-[var(--cn-accent-2)] cursor-pointer"
                >
                  {openRouterPresets.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                  {!openRouterPresets.some((m) => m.id === openRouterModel) && (
                    <option value={openRouterModel}>{openRouterModel}</option>
                  )}
                </select>
              </div>
            </div>
          )}

          {identifyStatus && isIdentifying && (
            <p className="text-xs text-[var(--cn-accent-2)] font-medium">{identifyStatus}</p>
          )}

          {identifyError && (
            <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-[var(--cn-danger-soft)] border border-[var(--cn-danger)]/35 text-xs text-[var(--cn-danger)]">
              <span className="break-words min-w-0 flex-1">{identifyError}</span>
              <button
                type="button"
                onClick={onOpenLogs}
                className="inline-flex items-center gap-1 font-semibold underline underline-offset-2 shrink-0 cursor-pointer"
              >
                <ScrollText className="w-3.5 h-3.5" />
                View logs
              </button>
            </div>
          )}

          {currentIdentification && !isIdentifying && (
            <div className="rounded-xl border border-[var(--cn-accent-2)]/35 bg-[var(--cn-accent-2-soft)] p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <div className="font-serif text-base font-bold text-[var(--cn-ink)]">
                    {currentIdentification.bestGuess}
                  </div>
                  <div className="text-xs text-[var(--cn-ink-2)]">
                    {currentIdentification.artist} · {currentIdentification.keySignature} · ~
                    {currentIdentification.estimatedBpm} BPM
                  </div>
                </div>
                <span className="font-mono text-[10px] text-[var(--cn-accent-2)] truncate max-w-[200px]">
                  {currentIdentification.model}
                </span>
              </div>
              <p className="text-xs text-[var(--cn-ink-2)] leading-relaxed">
                {currentIdentification.summary}
              </p>
              {currentIdentification.candidates.length > 0 && (
                <div className="space-y-1.5 pt-1 border-t border-[var(--cn-accent-2)]/25">
                  {currentIdentification.candidates.map((c, idx) => (
                    <div
                      key={`${c.title}-${idx}`}
                      className="flex flex-wrap items-start justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0 flex-1">
                        <span className="font-semibold text-[var(--cn-ink)]">{c.title}</span>
                        <span className="text-[var(--cn-ink-2)]"> — {c.artist}</span>
                        {c.reasoning && (
                          <p className="text-[11px] text-[var(--cn-ink-2)]">{c.reasoning}</p>
                        )}
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded font-semibold text-[10px] shrink-0 ${CONFIDENCE_STYLES[c.confidence]}`}
                      >
                        {c.confidence}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Saved Recordings Library */}
      {savedTakes.length > 0 && (
        <div className="pt-4 border-t border-[var(--cn-border-subtle)] space-y-2.5">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-[var(--cn-ink-muted)]">
            Saved Recordings ({savedTakes.length})
          </h3>
          <div className="divide-y divide-[var(--cn-border-subtle)] rounded-xl border border-[var(--cn-border-subtle)] bg-[var(--cn-surface-soft)] overflow-hidden">
            {savedTakes.map((take) => {
              const last = take.notes[take.notes.length - 1];
              const durMs = last ? last.startMs + last.durationMs : 0;
              const isLoaded = take.id === loadedTakeId;
              return (
                <div
                  key={take.id}
                  className={`flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5 ${
                    isLoaded ? 'bg-[var(--cn-accent-soft)]' : ''
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-[var(--cn-ink)] truncate">
                        {take.name}
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-[var(--cn-surface-muted)] text-[var(--cn-ink-2)] text-[10px] font-medium capitalize">
                        {take.instrument}
                      </span>
                      {isLoaded && (
                        <span className="text-[10px] font-semibold text-[var(--cn-accent)]">
                          Loaded
                        </span>
                      )}
                      {take.identification?.bestGuess && (
                        <span className="text-[11px] font-medium text-[var(--cn-accent-2)] truncate">
                          AI: {take.identification.bestGuess}
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-[var(--cn-ink-muted)] font-mono tabular-nums mt-0.5">
                      {take.notes.length} notes · {formatTimer(durMs)} ·{' '}
                      {midiToNoteLabel(take.notes[0]?.midi ?? 60)}… ·{' '}
                      {new Date(take.createdAt).toLocaleDateString()}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onPlayTake(take)}
                      className="px-2.5 py-1 text-xs font-semibold rounded-md border border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink)] hover:bg-[var(--cn-surface-well)] cursor-pointer"
                    >
                      Play
                    </button>
                    <button
                      type="button"
                      onClick={() => onLoadTake(take)}
                      className="px-2.5 py-1 text-xs font-medium rounded-md border border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink-2)] hover:bg-[var(--cn-surface-well)] cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownloadTakeMidi(take)}
                      className="px-2.5 py-1 text-xs font-medium rounded-md border border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink)] hover:bg-[var(--cn-surface-well)] cursor-pointer"
                    >
                      .mid
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenOnStaff(take)}
                      className="px-2.5 py-1 text-xs font-medium rounded-md border border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-accent)] hover:bg-[var(--cn-accent-soft)] cursor-pointer"
                    >
                      Staff
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteTake(take.id)}
                      aria-label={`Delete ${take.name}`}
                      className="p-1.5 rounded-md text-[var(--cn-ink-muted)] hover:text-[var(--cn-danger)] hover:bg-[var(--cn-danger-soft)] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
