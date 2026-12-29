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
  NATURAL_NOTE_COLOR_LEGEND,
  NOTE_NAMES,
  PitchReading,
  RecordedNote,
  RecordedTake,
  SongIdentificationResult,
  getNoteColorByMidi,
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
  High: 'bg-[#0F6B4E]/12 text-[#0F6B4E]',
  Medium: 'bg-[#B45309]/12 text-[#92400E]',
  Low: 'bg-[#57534E]/12 text-[#57534E]',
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
    <div className="bg-white border border-[#E5E2DC] rounded-2xl p-4 sm:p-6 shadow-[0_1px_2px_rgba(28,25,23,0.04)] space-y-6">
      {/* Header + Primary Record / Play / Download MIDI Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-[#EFECE6]">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="font-serif text-xl sm:text-2xl font-semibold text-[#1C1917] tracking-tight">
              Record to MIDI &amp; Identify
            </h2>
            {isRecording && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#B91C1C]/10 text-[#B91C1C] font-mono text-[11px] font-semibold">
                <span className="w-2 h-2 rounded-full bg-[#B91C1C] animate-pulse" />
                REC {formatTimer(elapsedMs)}
              </span>
            )}
          </div>
          <p className="text-xs text-[#57534E]">
            Press <strong className="text-[#1C1917]">Record</strong> to auto-start your microphone and generate live MIDI + sheet music locally (no AI). Click any note to edit or remove mistakes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onToggleRecord}
            disabled={isStartingMic}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-70 ${
              isRecording
                ? 'bg-[#B91C1C] text-white hover:bg-[#991B1B]'
                : 'bg-[#1C1917] text-white hover:bg-[#292524]'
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
                ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white hover:bg-[#1E40AF]'
                : 'border-[#D6D3CD] bg-white text-[#1C1917] hover:bg-[#F8F7F4]'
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
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-[#0F6B4E]/30 bg-[#0F6B4E]/8 text-[#0F6B4E] hover:bg-[#0F6B4E]/15 disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Download .mid
          </button>

          <button
            type="button"
            onClick={() => onOpenOnStaff()}
            disabled={recordedNotes.length === 0 || isRecording}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-[#D6D3CD] bg-white text-[#1C1917] hover:bg-[#F8F7F4] disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-[#E5E2DC] text-[#57534E] hover:text-[#1C1917] hover:bg-[#F8F7F4] disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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
          className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border ${
            isRecording
              ? 'bg-[#FEF2F2]/60 border-[#FECACA]/80 text-[#1C1917]'
              : 'bg-[#F0FDF4]/70 border-[#BBF7D0] text-[#1C1917]'
          }`}
        >
          <>
              <div className="flex items-center gap-2.5 min-w-0">
                <Mic
                  className={`w-4 h-4 shrink-0 ${
                    isRecording ? 'text-[#B91C1C]' : 'text-[#0F6B4E]'
                  }`}
                />
                <div className="w-36 sm:w-44 h-2.5 rounded-full bg-[#E5E2DC] relative overflow-hidden shrink-0">
                  <div
                    className={`h-full transition-[width] duration-75 ${
                      rmsLevel >= effectiveGate ? 'bg-[#0F6B4E]' : 'bg-[#A8A29E]'
                    }`}
                    style={{ width: `${meterPct}%` }}
                  />
                  <div
                    title="Noise gate threshold"
                    className="absolute top-0 bottom-0 w-0.5 bg-[#1C1917]/60"
                    style={{ left: `${gatePct}%` }}
                  />
                </div>
                <span className="text-[11px] font-mono tabular-nums text-[#57534E] whitespace-nowrap">
                  {(rmsLevel * 1000).toFixed(0)} mRMS
                </span>
              </div>

              <div className="flex items-center gap-2 text-xs">
                {latestPitch ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-white border border-[#D6D3CD] font-mono font-semibold text-[#0F6B4E]">
                    <span>{latestPitch.label.replace('#', '♯')}</span>
                    <span className="text-[#78716C] font-normal">MIDI {latestPitch.midi}</span>
                    <span className="text-[#A8A29E] font-normal">
                      {latestPitch.frequency.toFixed(0)} Hz
                    </span>
                  </span>
                ) : (
                  <span className="text-[#78716C]">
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
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#78716C]">
          <span className="font-medium text-[#44403C]">
            Live notation preview ({recordedNotes.length} note{recordedNotes.length === 1 ? '' : 's'})
            {displayOctaveShift === 12 && recordedNotes.length > 0 && (
              <span className="ml-2 text-[#78716C] font-normal">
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
                  ? 'border-[#1C1917] bg-[#1C1917] text-white'
                  : 'border-[#D6D3CD] bg-white text-[#44403C] hover:bg-[#F3F1EC]'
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
                  ? 'border-[#1C1917] bg-[#1C1917] text-white'
                  : 'border-[#D6D3CD] bg-white text-[#44403C] hover:bg-[#F3F1EC]'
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
          className="w-full overflow-x-auto rounded-xl border border-[#EFECE6] bg-[#FBFAF7] p-2"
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
                stroke="#292524"
                strokeWidth={1.05}
              />
            ))}
            <text
              x={22}
              y={trebleTopY + 38}
              fontSize="58"
              fill="#1C1917"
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
                fill="#57534E"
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
                fill="#78716C"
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
              const pitchColor = colorNotes ? getNoteColorByMidi(n.midi) : null;
              const color = isPlaying
                ? '#1D4ED8'
                : isSelected
                ? '#B91C1C'
                : pitchColor ?? '#0F6B4E';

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
                      fill={isPlaying ? 'rgba(29, 78, 216, 0.1)' : 'rgba(185, 28, 28, 0.08)'}
                      stroke={isSelected && !isPlaying ? 'rgba(185, 28, 28, 0.4)' : 'none'}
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
                    fill={isPlaying ? '#1D4ED8' : isSelected ? '#B91C1C' : '#1C1917'}
                  >
                    {n.label}
                  </text>
                  <text
                    x={x}
                    y={130}
                    textAnchor="middle"
                    fontSize="8.5"
                    fontFamily="IBM Plex Mono, monospace"
                    fill={isPlaying ? '#1D4ED8' : isSelected ? '#B91C1C' : '#78716C'}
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
            className="w-full overflow-x-auto rounded-xl border border-[#EFECE6] bg-white p-2"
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
                  stroke="#EFECE6"
                  strokeWidth={1}
                />
              ))}

              {Array.from({ length: Math.ceil(totalDurationMs / 1000) + 1 }, (_, sec) => {
                const x = ((sec * 1000) / totalDurationMs) * (rollWidth - 20) + 10;
                return (
                  <g key={sec}>
                    <line x1={x} y1={0} x2={x} y2={82} stroke="#F5F3EE" strokeWidth={1} />
                    <text
                      x={x + 2}
                      y={92}
                      fontSize="8.5"
                      fontFamily="IBM Plex Mono, monospace"
                      fill="#A8A29E"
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
                          ? '#1D4ED8'
                          : isSelected
                          ? '#B91C1C'
                          : colorNotes
                          ? getNoteColorByMidi(n.midi)
                          : '#0F6B4E'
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
                  stroke={isRecording ? '#B91C1C' : '#1D4ED8'}
                  strokeWidth={2}
                />
              )}
            </svg>
          </div>
        )}

        {/* 3) Auto-Generated MIDI Editor & Export Panel (Deterministic, Zero AI) */}
        {generatedMidi && (
          <div className="rounded-xl border border-[#E5E2DC] bg-[#FBFAF7] p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <Music className="w-4 h-4 text-[#0F6B4E] shrink-0" />
                <span className="font-semibold text-[#1C1917]">
                  Auto-generated MIDI editor
                </span>
                <span className="font-mono text-[11px] text-[#57534E]">
                  Key: {generatedMidi.detectedKey} · ~{generatedMidi.bpm} BPM ·{' '}
                  {generatedMidi.events.length} events · {generatedMidi.byteLength} bytes
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={onUndoEdit}
                  disabled={!canUndoEdit || isRecording}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded-md border border-[#D6D3CD] bg-white text-[#44403C] hover:bg-[#F3F1EC] disabled:opacity-40 cursor-pointer"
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
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded-md border border-[#FECACA] bg-[#FEF2F2] text-[#991B1B] hover:bg-[#FEE2E2] disabled:opacity-40 cursor-pointer"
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
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded-md border border-[#D6D3CD] bg-white text-[#44403C] hover:bg-[#F3F1EC] disabled:opacity-40 cursor-pointer"
                  title="Tighten empty silence gaps left after removing notes"
                >
                  Close gaps
                </button>
                <button
                  type="button"
                  onClick={handleCopyMidi}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded-md border border-[#D6D3CD] bg-white text-[#44403C] hover:bg-[#F3F1EC] cursor-pointer"
                >
                  {copiedMidi ? (
                    <>
                      <Check className="w-3 h-3 text-[#0F6B4E]" />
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
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-md bg-[#0F6B4E] text-white hover:bg-[#0B543D] cursor-pointer"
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
                const chipColor = colorNotes ? getNoteColorByMidi(ev.midi) : null;
                return (
                  <div
                    key={orig.id}
                    style={
                      !isPlaying && !isSelected && chipColor
                        ? {
                            backgroundColor: `${chipColor}14`,
                            borderColor: `${chipColor}66`,
                            color: chipColor,
                          }
                        : undefined
                    }
                    className={`inline-flex items-center rounded border font-mono text-[11px] transition-colors ${
                      isPlaying
                        ? 'bg-[#1D4ED8] border-[#1D4ED8] text-white font-semibold'
                        : isSelected
                        ? 'bg-[#FEF2F2] border-[#B91C1C] text-[#991B1B] font-semibold'
                        : chipColor
                        ? 'font-semibold'
                        : 'bg-white border-[#E5E2DC] text-[#1C1917] hover:border-[#0F6B4E]'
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
                            ? 'text-[#B91C1C]/75'
                            : 'text-[#78716C]'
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
                            ? 'text-[#B91C1C] hover:text-[#7F1D1D]'
                            : 'text-[#A8A29E] hover:text-[#B91C1C]'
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
              <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2.5 border-t border-[#E5E2DC] text-xs">
                <div className="flex flex-wrap items-center gap-2 font-mono tabular-nums">
                  <span className="px-2 py-0.5 rounded bg-[#B91C1C]/10 text-[#B91C1C] font-bold">
                    #{selectedNoteIndex + 1} {selectedNote.label}
                  </span>
                  <span className="text-[#57534E]">
                    MIDI {selectedNote.midi} · {(selectedNote.startMs / 1000).toFixed(2)}s ·{' '}
                    {selectedNote.durationMs}ms
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onAuditionNote(selectedNote.midi)}
                    className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded border border-[#D6D3CD] bg-white text-[#1C1917] hover:bg-[#F3F1EC] cursor-pointer"
                  >
                    <Play className="w-3 h-3 fill-current" />
                    Hear
                  </button>
                  <div className="inline-flex items-center rounded border border-[#D6D3CD] bg-white overflow-hidden">
                    <span className="px-1.5 text-[10px] text-[#78716C] border-r border-[#EFECE6]">
                      Pitch
                    </span>
                    <button
                      type="button"
                      onClick={() => onNudgeNotePitch(selectedNote.id, -12)}
                      title="Down one octave"
                      className="px-1.5 py-1 text-[11px] font-mono hover:bg-[#F3F1EC] cursor-pointer"
                    >
                      -Oct
                    </button>
                    <button
                      type="button"
                      onClick={() => onNudgeNotePitch(selectedNote.id, -1)}
                      title="Down one semitone (ArrowDown)"
                      className="px-1.5 py-1 text-[11px] font-mono hover:bg-[#F3F1EC] border-l border-[#EFECE6] cursor-pointer"
                    >
                      -1
                    </button>
                    <button
                      type="button"
                      onClick={() => onNudgeNotePitch(selectedNote.id, 1)}
                      title="Up one semitone (ArrowUp)"
                      className="px-1.5 py-1 text-[11px] font-mono hover:bg-[#F3F1EC] border-l border-[#EFECE6] cursor-pointer"
                    >
                      +1
                    </button>
                    <button
                      type="button"
                      onClick={() => onNudgeNotePitch(selectedNote.id, 12)}
                      title="Up one octave"
                      className="px-1.5 py-1 text-[11px] font-mono hover:bg-[#F3F1EC] border-l border-[#EFECE6] cursor-pointer"
                    >
                      +Oct
                    </button>
                  </div>
                  <div className="inline-flex items-center rounded border border-[#D6D3CD] bg-white overflow-hidden">
                    <span className="px-1.5 text-[10px] text-[#78716C] border-r border-[#EFECE6]">
                      Len
                    </span>
                    <button
                      type="button"
                      onClick={() => onNudgeNoteDuration(selectedNote.id, -100)}
                      className="px-1.5 py-1 text-[11px] font-mono hover:bg-[#F3F1EC] cursor-pointer"
                    >
                      -100ms
                    </button>
                    <button
                      type="button"
                      onClick={() => onNudgeNoteDuration(selectedNote.id, 100)}
                      className="px-1.5 py-1 text-[11px] font-mono hover:bg-[#F3F1EC] border-l border-[#EFECE6] cursor-pointer"
                    >
                      +100ms
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteWithAdvance(selectedNote.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded bg-[#B91C1C] text-white hover:bg-[#991B1B] cursor-pointer"
                    title="Delete selected note (Delete / Backspace)"
                  >
                    <Trash2 className="w-3 h-3" />
                    Delete
                  </button>
                </div>
              </div>
            ) : (
              !isRecording && (
                <p className="text-[11px] text-[#78716C]">
                  Click any note on the staff, timeline, or chip list to edit pitch/length, or press <strong className="text-[#44403C]">×</strong> to remove accidental notes. Keyboard: <span className="font-mono">←/→</span> select · <span className="font-mono">↑/↓</span> pitch · <span className="font-mono">Del</span> remove · <span className="font-mono">Ctrl+Z</span> undo.
                </p>
              )
            )}
            {colorNotes && (
              <div className="pt-2 border-t border-[#EFECE6] flex flex-wrap items-center gap-x-3 gap-y-1 text-[10.5px]">
                <span className="font-semibold text-[#57534E]">Note colors:</span>
                {NATURAL_NOTE_COLOR_LEGEND.map((item) => (
                  <span key={item.note} className="inline-flex items-center gap-1 font-mono font-semibold text-[#1C1917]">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: item.color }}
                    />
                    {item.note}
                    <span className="font-sans font-normal text-[#78716C]">{item.solfege}</span>
                  </span>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Save Take + Identify Song Name from MIDI with OpenRouter */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-4 border-t border-[#EFECE6]">
        {/* Save / Store Recording */}
        <div className="lg:col-span-5 space-y-2.5">
          <label htmlFor="take-name-input" className="text-xs font-semibold text-[#1C1917] block">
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
              className="flex-1 min-w-[160px] px-3 py-2 text-xs rounded-lg border border-[#D6D3CD] bg-[#FBFAF7] text-[#1C1917] placeholder:text-[#A8A29E] focus:outline-none focus:ring-2 focus:ring-[#0F6B4E]/25 focus:border-[#0F6B4E]"
            />
            {loadedTake && (
              <button
                type="button"
                onClick={handleUpdateSaved}
                disabled={recordedNotes.length === 0 || isRecording}
                className="inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold rounded-lg border border-[#0F6B4E] text-[#0F6B4E] bg-white hover:bg-[#ECFDF5] disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#0F6B4E] text-white hover:bg-[#0B543D] disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              {loadedTake ? 'Save copy' : 'Save take'}
            </button>
          </div>
          <p className="text-[11px] text-[#78716C]">
            Saves directly in your browser so you can replay, edit, export .mid, or open it on the main staff anytime.
          </p>
        </div>

        {/* Identify Song Name from MIDI with OpenRouter AI */}
        <div className="lg:col-span-7 lg:border-l lg:border-[#EFECE6] lg:pl-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-xs font-semibold text-[#1C1917] block">
                Identify song name from MIDI (OpenRouter)
              </span>
              <span className="text-[11px] text-[#78716C]">
                Sends your edited MIDI only to match a familiar song name &amp; artist.
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowKeyConfig((v) => !v)}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-[#57534E] hover:text-[#1C1917] cursor-pointer"
              >
                <Settings2 className="w-3.5 h-3.5" />
                {showKeyConfig ? 'Hide key' : 'Key & model'}
              </button>
              <button
                type="button"
                onClick={onIdentify}
                disabled={recordedNotes.length < 3 || isRecording || isIdentifying}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-[#1D4ED8] text-white hover:bg-[#1E40AF] disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-3 rounded-xl bg-[#FBFAF7] border border-[#EFECE6]">
              <div className="space-y-1">
                <label htmlFor="rec-or-key" className="text-[11px] font-medium text-[#57534E] block">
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
                  className="w-full px-2.5 py-1.5 text-xs font-mono rounded-md border border-[#D6D3CD] bg-white text-[#1C1917] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25 focus:border-[#1D4ED8]"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="rec-or-model" className="text-[11px] font-medium text-[#57534E] block">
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
                  className="w-full px-2.5 py-1.5 text-xs rounded-md border border-[#D6D3CD] bg-white text-[#1C1917] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25 focus:border-[#1D4ED8] cursor-pointer"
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
            <p className="text-xs text-[#1D4ED8] font-medium">{identifyStatus}</p>
          )}

          {identifyError && (
            <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#991B1B]">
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
            <div className="rounded-xl border border-[#DBEAFE] bg-[#EFF6FF]/70 p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <div className="font-serif text-base font-bold text-[#1C1917]">
                    {currentIdentification.bestGuess}
                  </div>
                  <div className="text-xs text-[#57534E]">
                    {currentIdentification.artist} · {currentIdentification.keySignature} · ~
                    {currentIdentification.estimatedBpm} BPM
                  </div>
                </div>
                <span className="font-mono text-[10px] text-[#1D4ED8] truncate max-w-[200px]">
                  {currentIdentification.model}
                </span>
              </div>
              <p className="text-xs text-[#44403C] leading-relaxed">
                {currentIdentification.summary}
              </p>
              {currentIdentification.candidates.length > 0 && (
                <div className="space-y-1.5 pt-1 border-t border-[#DBEAFE]">
                  {currentIdentification.candidates.map((c, idx) => (
                    <div
                      key={`${c.title}-${idx}`}
                      className="flex flex-wrap items-start justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0 flex-1">
                        <span className="font-semibold text-[#1C1917]">{c.title}</span>
                        <span className="text-[#57534E]"> — {c.artist}</span>
                        {c.reasoning && (
                          <p className="text-[11px] text-[#57534E]">{c.reasoning}</p>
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
        <div className="pt-4 border-t border-[#EFECE6] space-y-2.5">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-[#78716C]">
            Saved Recordings ({savedTakes.length})
          </h3>
          <div className="divide-y divide-[#EFECE6] rounded-xl border border-[#EFECE6] bg-[#FBFAF7] overflow-hidden">
            {savedTakes.map((take) => {
              const last = take.notes[take.notes.length - 1];
              const durMs = last ? last.startMs + last.durationMs : 0;
              const isLoaded = take.id === loadedTakeId;
              return (
                <div
                  key={take.id}
                  className={`flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5 ${
                    isLoaded ? 'bg-[#0F6B4E]/6' : ''
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-[#1C1917] truncate">
                        {take.name}
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-[#ECEAE4] text-[#44403C] text-[10px] font-medium capitalize">
                        {take.instrument}
                      </span>
                      {isLoaded && (
                        <span className="text-[10px] font-semibold text-[#0F6B4E]">
                          Loaded
                        </span>
                      )}
                      {take.identification?.bestGuess && (
                        <span className="text-[11px] font-medium text-[#1D4ED8] truncate">
                          AI: {take.identification.bestGuess}
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-[#78716C] font-mono tabular-nums mt-0.5">
                      {take.notes.length} notes · {formatTimer(durMs)} ·{' '}
                      {midiToNoteLabel(take.notes[0]?.midi ?? 60)}… ·{' '}
                      {new Date(take.createdAt).toLocaleDateString()}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onPlayTake(take)}
                      className="px-2.5 py-1 text-xs font-semibold rounded-md border border-[#D6D3CD] bg-white text-[#1C1917] hover:bg-[#F3F1EC] cursor-pointer"
                    >
                      Play
                    </button>
                    <button
                      type="button"
                      onClick={() => onLoadTake(take)}
                      className="px-2.5 py-1 text-xs font-medium rounded-md border border-[#D6D3CD] bg-white text-[#44403C] hover:bg-[#F3F1EC] cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownloadTakeMidi(take)}
                      className="px-2.5 py-1 text-xs font-medium rounded-md border border-[#D6D3CD] bg-white text-[#1C1917] hover:bg-[#F3F1EC] cursor-pointer"
                    >
                      .mid
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenOnStaff(take)}
                      className="px-2.5 py-1 text-xs font-medium rounded-md border border-[#D6D3CD] bg-white text-[#0F6B4E] hover:bg-[#ECFDF5] cursor-pointer"
                    >
                      Staff
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteTake(take.id)}
                      aria-label={`Delete ${take.name}`}
                      className="p-1.5 rounded-md text-[#78716C] hover:text-[#B91C1C] hover:bg-[#FEF2F2] cursor-pointer"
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
