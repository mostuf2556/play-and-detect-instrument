import React, { useEffect, useMemo, useRef } from 'react';
import {
  ChordOption,
  buildLeftHandOption,
  formatShortNoteName,
  getChordOptionsForRightHandNote,
  getPianoMelodyMidi,
  getPianoRightHandFinger,
} from '../music/pianoHarmony';
import {
  FeedbackState,
  LoopRange,
  MusicEvent,
  NOTE_NAMES,
  NoteStatus,
  PracticeSettings,
  Song,
  getNoteColorByMidi,
} from '../types/music';

interface PianoGrandStaffProps {
  song: Song;
  currentIndex: number;
  noteStatuses: Record<string, NoteStatus>;
  feedback: FeedbackState;
  settings: PracticeSettings;
  detectedMidi?: number | null;
  onSelectNote: (index: number) => void;
  loopRange?: LoopRange;
  loopSelectionPendingStart?: number | null;
  loopPreviewRange?: { startMeasure: number; endMeasure: number } | null;
  isBarSelectMode?: boolean;
  onMeasurePointerDown?: (measure: number, e: React.PointerEvent<SVGElement>) => void;
  /** Optional user-selected chord override per measure (1-indexed) */
  measureChordOverrides?: Record<number, ChordOption>;
  /** Optional handler to audition left-hand bass note(s) when clicked on the bass clef */
  onPlayLeftHand?: (midis: number[], measure: number) => void;
  /** True while demo Listen or steady-tempo Play & Detect playback is actively advancing */
  isPlaying?: boolean;
  /** Optional clock getter so switching to Piano mid-beat keeps exact playhead progress */
  getActiveEventTiming?: () => { index: number; startAtMs: number; durMs: number } | null;
}

const LINE_GAP = 11;
const STEP = LINE_GAP / 2;
const STAFF_HEIGHT = LINE_GAP * 4; // 44px per staff
const VIEWBOX_WIDTH = 1040;
const SYSTEM_PADDING_LEFT = 32;
const SYSTEM_PADDING_RIGHT = 24;
const CLEF_AREA_WIDTH = 62;
const TIME_SIG_WIDTH = 30;
const STAFF_GAP = 54; // comfortable space between treble & bass staves for lyrics/middle C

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
  const letter = noteName.charAt(0);
  return octave * 7 + (LETTER_TO_INDEX[letter] ?? 0);
}

function midiHasSharp(midi: number): boolean {
  const pc = ((midi % 12) + 12) % 12;
  return pc === 1 || pc === 3 || pc === 6 || pc === 8 || pc === 10;
}

function getTrebleY(diatonicIndex: number, trebleTopY: number): number {
  // F5 = 38 sits on top line of treble clef
  return trebleTopY + (38 - diatonicIndex) * STEP;
}

function getBassY(diatonicIndex: number, bassTopY: number): number {
  // A3 = 26 sits on top line of bass clef
  return bassTopY + (26 - diatonicIndex) * STEP;
}

function getTrebleLedgers(diatonicIndex: number, trebleTopY: number): number[] {
  const lines: number[] = [];
  for (let idx = 28; idx >= diatonicIndex; idx -= 2) {
    lines.push(getTrebleY(idx, trebleTopY));
  }
  for (let idx = 40; idx <= diatonicIndex; idx += 2) {
    lines.push(getTrebleY(idx, trebleTopY));
  }
  return lines;
}

function getBassLedgers(diatonicIndex: number, bassTopY: number): number[] {
  const lines: number[] = [];
  for (let idx = 16; idx >= diatonicIndex; idx -= 2) {
    lines.push(getBassY(idx, bassTopY));
  }
  for (let idx = 28; idx <= diatonicIndex; idx += 2) {
    lines.push(getBassY(idx, bassTopY));
  }
  return lines;
}

interface PositionedEvent {
  event: MusicEvent;
  index: number;
  x: number;
  y: number;
  diatonicIndex: number;
  melodyMidi: number | null;
}

interface MeasureInfo {
  measure: number;
  xStart: number;
  xEnd: number;
  usableStartX: number;
  usableWidth: number;
  chord: ChordOption;
  lhNotes: Array<{ x: number; midis: number[]; isChord: boolean }>;
  lhNoteNames: string;
}

interface GrandSystemLayout {
  systemIndex: number;
  startMeasure: number;
  endMeasure: number;
  events: PositionedEvent[];
  measures: MeasureInfo[];
  barlinesX: number[];
  isFirstSystem: boolean;
  isLastSystem: boolean;
}

export const PianoGrandStaff: React.FC<PianoGrandStaffProps> = ({
  song,
  currentIndex,
  noteStatuses,
  feedback,
  settings,
  detectedMidi = null,
  onSelectNote,
  loopRange,
  loopSelectionPendingStart = null,
  loopPreviewRange = null,
  isBarSelectMode = false,
  onMeasurePointerDown,
  measureChordOverrides,
  onPlayLeftHand,
  isPlaying = false,
  getActiveEventTiming,
}) => {
  const activeSystemRef = useRef<HTMLDivElement | null>(null);
  const prevSystemIndexRef = useRef<number | null>(null);
  const localNoteTimingRef = useRef<{ songId: string; index: number; startAtMs: number }>({
    songId: '',
    index: -1,
    startAtMs: 0,
  });
  const monotonicCursorRef = useRef<{
    songId: string;
    measure: number;
    lastIndex: number;
    wasPlaying: boolean;
    maxX: number;
  }>({
    songId: '',
    measure: -1,
    lastIndex: -1,
    wasPlaying: false,
    maxX: 0,
  });
  const [playheadState, setPlayheadState] = React.useState<{
    index: number;
    startAtMs: number;
    progress: number;
  }>({ index: -1, startAtMs: 0, progress: 0 });

  const trebleTopY = settings.showStringHints ? 56 : 44;
  const bassTopY = trebleTopY + STAFF_HEIGHT + STAFF_GAP;
  const bottomLabelY = bassTopY + STAFF_HEIGHT + 28;
  const svgHeight = bottomLabelY + (settings.showLyrics ? 26 : 16);

  const systems = useMemo<GrandSystemLayout[]>(() => {
    const perSystem = song.measuresPerSystem;
    const totalSystems = Math.ceil(song.totalMeasures / perSystem);
    const quarterBeatsPerMeasure =
      song.timeSignature.beatsPerMeasure * (4 / song.timeSignature.beatUnit);
    const list: GrandSystemLayout[] = [];

    for (let s = 0; s < totalSystems; s++) {
      const startMeasure = s * perSystem + 1;
      const endMeasure = Math.min(song.totalMeasures, (s + 1) * perSystem);
      const measureCount = endMeasure - startMeasure + 1;
      const isFirstSystem = s === 0;
      const isLastSystem = endMeasure === song.totalMeasures;

      const contentStartX =
        SYSTEM_PADDING_LEFT + CLEF_AREA_WIDTH + (isFirstSystem ? TIME_SIG_WIDTH : 8);
      const contentEndX = VIEWBOX_WIDTH - SYSTEM_PADDING_RIGHT;
      const measureWidth = (contentEndX - contentStartX) / measureCount;

      const events: PositionedEvent[] = [];
      const measures: MeasureInfo[] = [];
      const barlinesX: number[] = [];

      for (let m = startMeasure; m <= endMeasure; m++) {
        const mOffset = m - startMeasure;
        const mStartX = contentStartX + mOffset * measureWidth;
        const mEndX = m < endMeasure ? mStartX + measureWidth : contentEndX;
        const innerPadLeft = 22;
        const innerPadRight = 18;
        const usableStartX = mStartX + innerPadLeft;
        const usableWidth = measureWidth - innerPadLeft - innerPadRight;

        barlinesX.push(mEndX);

        const measureEvents: MusicEvent[] = [];
        song.events.forEach((ev, idx) => {
          if (ev.measure !== m) return;
          measureEvents.push(ev);
          const relBeat = ev.beatStart / quarterBeatsPerMeasure;
          const x =
            ev.duration === 'whole'
              ? usableStartX + usableWidth * 0.24
              : usableStartX + relBeat * usableWidth;
          const melodyMidi = getPianoMelodyMidi(ev);
          const diatonicIndex = melodyMidi !== null ? midiToDiatonicIndex(melodyMidi) : 34;
          const y = ev.isRest ? trebleTopY + LINE_GAP * 2 : getTrebleY(diatonicIndex, trebleTopY);
          events.push({ event: ev, index: idx, x, y, diatonicIndex, melodyMidi });
        });

        // Derive the measure's default chord from the first playable RH note (or user override)
        const anchorEvent = measureEvents.find((e) => !e.isRest);
        const anchorMidi = getPianoMelodyMidi(anchorEvent) ?? 60;
        const chord =
          measureChordOverrides?.[m] ??
          getChordOptionsForRightHandNote(anchorMidi, song.keySignature)[0];

        const lhOpt = buildLeftHandOption(settings.leftHandStyle, chord);
        const lhNotes: MeasureInfo['lhNotes'] = [];

        if (settings.leftHandStyle === 'broken-arpeggio' || settings.leftHandStyle === 'alberti') {
          const seq = lhOpt.patternMidis;
          seq.forEach((midi, i) => {
            const frac = seq.length === 1 ? 0 : i / seq.length;
            lhNotes.push({
              x: usableStartX + frac * usableWidth,
              midis: [midi],
              isChord: false,
            });
          });
        } else {
          lhNotes.push({
            x: usableStartX + (anchorEvent?.duration === 'whole' ? usableWidth * 0.24 : 0),
            midis: lhOpt.midis,
            isChord: lhOpt.midis.length > 1,
          });
        }

        measures.push({
          measure: m,
          xStart: mStartX,
          xEnd: mEndX,
          usableStartX,
          usableWidth,
          chord,
          lhNotes,
          lhNoteNames: lhOpt.noteLabels.join('·'),
        });
      }

      list.push({
        systemIndex: s,
        startMeasure,
        endMeasure,
        events,
        measures,
        barlinesX,
        isFirstSystem,
        isLastSystem,
      });
    }

    return list;
  }, [song, trebleTopY, settings.leftHandStyle, measureChordOverrides]);

  const activeSystemIndex = useMemo(() => {
    const activeEvent = song.events[currentIndex];
    if (!activeEvent) return 0;
    return Math.floor((activeEvent.measure - 1) / song.measuresPerSystem);
  }, [song, currentIndex]);

  useEffect(() => {
    if (
      prevSystemIndexRef.current !== null &&
      prevSystemIndexRef.current !== activeSystemIndex &&
      settings.autoScroll &&
      activeSystemRef.current
    ) {
      activeSystemRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
    prevSystemIndexRef.current = activeSystemIndex;
  }, [activeSystemIndex, settings.autoScroll]);

  const isComplete = feedback.kind === 'complete';

  // Smoothly sweep the Grand Staff progress line across the active event's duration
  // so left-hand-only notes (e.g., broken chord / Alberti bass / held melody notes) are never skipped.
  useEffect(() => {
    if (!isPlaying || isComplete) {
      localNoteTimingRef.current = { songId: '', index: -1, startAtMs: 0 };
      setPlayheadState((prev) =>
        prev.index === -1 && prev.progress === 0
          ? prev
          : { index: -1, startAtMs: 0, progress: 0 }
      );
      return;
    }
    const ev = song.events[currentIndex];
    if (!ev) {
      localNoteTimingRef.current = { songId: '', index: -1, startAtMs: 0 };
      setPlayheadState((prev) =>
        prev.index === -1 && prev.progress === 0
          ? prev
          : { index: -1, startAtMs: 0, progress: 0 }
      );
      return;
    }
    const timing = getActiveEventTiming?.();
    const useSharedTiming = timing && timing.index === currentIndex && timing.durMs > 0;
    const msPerBeat = 60000 / Math.max(36, settings.bpm);
    const durMs = Math.max(80, useSharedTiming ? timing.durMs : ev.beats * msPerBeat);
    let startAt: number;
    if (useSharedTiming) {
      startAt = timing.startAtMs;
    } else if (
      localNoteTimingRef.current.songId === song.id &&
      localNoteTimingRef.current.index === currentIndex
    ) {
      startAt = localNoteTimingRef.current.startAtMs;
    } else {
      startAt = performance.now();
    }
    localNoteTimingRef.current = { songId: song.id, index: currentIndex, startAtMs: startAt };

    let cancelled = false;
    let rafId = 0;
    const tick = () => {
      if (cancelled) return;
      const elapsed = performance.now() - startAt;
      const frac = Math.min(1, Math.max(0, elapsed / durMs));
      setPlayheadState((prev) =>
        prev.index === currentIndex &&
        prev.startAtMs === startAt &&
        Math.abs(prev.progress - frac) < 0.0001
          ? prev
          : { index: currentIndex, startAtMs: startAt, progress: frac }
      );
      if (frac < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };
    tick();
    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
    };
  }, [isPlaying, isComplete, currentIndex, settings.bpm, song, getActiveEventTiming]);

  const activeTiming = isPlaying && !isComplete ? getActiveEventTiming?.() ?? null : null;
  let playheadProgress = 0;
  if (isPlaying && !isComplete && song.events[currentIndex]) {
    if (activeTiming && activeTiming.index === currentIndex && activeTiming.durMs > 0) {
      if (
        playheadState.index === currentIndex &&
        playheadState.startAtMs === activeTiming.startAtMs
      ) {
        playheadProgress = playheadState.progress;
      } else {
        playheadProgress = Math.min(
          1,
          Math.max(0, (performance.now() - activeTiming.startAtMs) / activeTiming.durMs)
        );
      }
    } else if (playheadState.index === currentIndex) {
      playheadProgress = playheadState.progress;
    }
  }

  const quarterBeatsPerMeasure =
    song.timeSignature.beatsPerMeasure * (4 / song.timeSignature.beatUnit);
  const isBrokenLhStyle =
    settings.leftHandStyle === 'broken-arpeggio' ||
    settings.leftHandStyle === 'alberti';

  const activeBeatFraction = useMemo(() => {
    const ev = song.events[currentIndex];
    if (!ev || quarterBeatsPerMeasure <= 0) return 0;
    const rawBeat = isPlaying
      ? ev.beatStart + ev.beats * playheadProgress
      : ev.beatStart;
    return Math.min(1, Math.max(0, rawBeat / quarterBeatsPerMeasure));
  }, [song.events, currentIndex, isPlaying, playheadProgress, quarterBeatsPerMeasure]);

  // Always present both hands clearly regardless of which hand drives cursor advancement
  const rhOpacity = 1;
  const lhOpacity = 1;

  const isDarkTheme = settings.theme !== 'light';

  const getRHEventColor = (ev: MusicEvent, idx: number, status: NoteStatus): string => {
    if (ev.isRest) return 'var(--cn-ink-muted)';
    const pitchColor = settings.colorNotes ? getNoteColorByMidi(getPianoMelodyMidi(ev), isDarkTheme) : null;
    if (idx === currentIndex && feedback.kind !== 'complete') {
      if (feedback.kind === 'matched' || feedback.kind === 'holding') return 'var(--cn-accent)';
      if (feedback.kind === 'close-sharp' || feedback.kind === 'close-flat') return 'var(--cn-warn)';
      if (feedback.kind === 'wrong-note') return 'var(--cn-danger)';
      return pitchColor ?? 'var(--cn-accent)';
    }
    if (status === 'skipped') return 'var(--cn-ink-subtle)';
    if (pitchColor) return pitchColor;
    if (status === 'matched') return 'var(--cn-accent)';
    return 'var(--cn-note-ink)';
  };

  return (
    <div className="w-full space-y-5">
      {systems.map((sys) => {
        const isActiveSystem = sys.systemIndex === activeSystemIndex;
        const activeMeasure = song.events[currentIndex]?.measure;

        return (
          <div
            key={sys.systemIndex}
            ref={isActiveSystem ? activeSystemRef : null}
            className={`relative rounded-xl transition-colors duration-200 ${
              isActiveSystem ? 'bg-[var(--cn-surface-soft)]' : 'bg-[var(--cn-surface)]'
            }`}
          >
            <svg
              viewBox={`0 0 ${VIEWBOX_WIDTH} ${svgHeight}`}
              className="w-full h-auto block select-none overflow-visible"
              role="img"
              aria-label={`Piano Grand Staff measures ${sys.startMeasure} to ${sys.endMeasure}`}
            >
              {/* Loop highlight behind active measures */}
              {loopRange?.enabled &&
                sys.measures.map((mr) => {
                  const inLoop =
                    mr.measure >= loopRange.startMeasure &&
                    mr.measure <= loopRange.endMeasure;
                  if (!inLoop) return null;
                  const isStart = mr.measure === loopRange.startMeasure;
                  const isEnd = mr.measure === loopRange.endMeasure;
                  return (
                    <g key={`gp-loop-${mr.measure}`}>
                      <rect
                        x={mr.xStart}
                        y={trebleTopY - 26}
                        width={mr.xEnd - mr.xStart}
                        height={bassTopY + STAFF_HEIGHT - (trebleTopY - 26) + 12}
                        fill="var(--cn-accent-soft)"
                      />
                      <line
                        x1={mr.xStart}
                        y1={trebleTopY - 26}
                        x2={mr.xEnd}
                        y2={trebleTopY - 26}
                        stroke="var(--cn-accent)"
                        strokeWidth={2}
                      />
                      {isStart && (
                        <line
                          x1={mr.xStart}
                          y1={trebleTopY - 26}
                          x2={mr.xStart}
                          y2={bassTopY + STAFF_HEIGHT}
                          stroke="var(--cn-accent)"
                          strokeWidth={2.5}
                        />
                      )}
                      {isEnd && (
                        <line
                          x1={mr.xEnd}
                          y1={trebleTopY - 26}
                          x2={mr.xEnd}
                          y2={bassTopY + STAFF_HEIGHT}
                          stroke="var(--cn-accent)"
                          strokeWidth={2.5}
                        />
                      )}
                    </g>
                  );
                })}

              {/* Pending / Drag-preview bar selection highlight */}
              {sys.measures.map((mr) => {
                const inPreview =
                  loopPreviewRange !== null &&
                  mr.measure >= loopPreviewRange.startMeasure &&
                  mr.measure <= loopPreviewRange.endMeasure;
                const isPendingStart = loopSelectionPendingStart === mr.measure;
                if (!inPreview && !isPendingStart) return null;
                return (
                  <rect
                    key={`gp-loop-pick-${mr.measure}`}
                    x={mr.xStart}
                    y={trebleTopY - 28}
                    width={mr.xEnd - mr.xStart}
                    height={bassTopY + STAFF_HEIGHT - (trebleTopY - 28) + 14}
                    fill="var(--cn-accent-2-soft)"
                    stroke="var(--cn-accent-2)"
                    strokeWidth={1.6}
                    strokeDasharray="4 3"
                    rx={4}
                    style={{ pointerEvents: 'none' }}
                  />
                );
              })}

              {/* Measure numbers + harmonic chord symbols above each measure */}
              {sys.measures.map((mr, i) => {
                const isCurrentM = mr.measure === activeMeasure;
                const inLoop =
                  loopRange?.enabled &&
                  mr.measure >= loopRange.startMeasure &&
                  mr.measure <= loopRange.endMeasure;
                const isPendingStart = loopSelectionPendingStart === mr.measure;
                const inPreview =
                  loopPreviewRange !== null &&
                  mr.measure >= loopPreviewRange.startMeasure &&
                  mr.measure <= loopPreviewRange.endMeasure;
                const isHighlighted = isPendingStart || inPreview;
                const labelX = i === 0 ? SYSTEM_PADDING_LEFT : mr.xStart + 5;
                const labelY = trebleTopY - (settings.showStringHints ? 20 : 12);
                return (
                  <g key={`gp-hdr-${mr.measure}`}>
                    <g
                      data-loop-measure={mr.measure}
                      onPointerDown={(e) => onMeasurePointerDown?.(mr.measure, e)}
                      className={onMeasurePointerDown ? 'cursor-pointer group' : undefined}
                    >
                      <title>
                        {isBarSelectMode
                          ? 'Click or drag across bars to loop from bar X to bar Y'
                          : `Click to jump to bar ${mr.measure} (use Loop → Select bars to loop)`}
                      </title>
                      <rect
                        x={labelX - 4}
                        y={labelY - 12}
                        width={34}
                        height={17}
                        rx={5}
                        fill={
                          isHighlighted
                            ? 'var(--cn-accent-2-soft)'
                            : inLoop
                            ? 'var(--cn-accent-soft)'
                            : 'transparent'
                        }
                        stroke={
                          isHighlighted
                            ? 'var(--cn-accent-2)'
                            : inLoop
                            ? 'var(--cn-accent)'
                            : 'transparent'
                        }
                        strokeWidth={1}
                        className={
                          onMeasurePointerDown && !isHighlighted && !inLoop
                            ? 'group-hover:fill-[var(--cn-accent-2-soft)] group-hover:stroke-[var(--cn-border-strong)] transition-colors'
                            : undefined
                        }
                      />
                      <text
                        x={labelX}
                        y={labelY}
                        fontSize="10"
                        fontFamily="IBM Plex Mono, monospace"
                        fill={
                          isHighlighted
                            ? 'var(--cn-accent-2)'
                            : inLoop
                            ? 'var(--cn-accent)'
                            : 'var(--cn-ink-subtle)'
                        }
                        fontWeight={inLoop || isHighlighted ? '700' : '500'}
                        className={onMeasurePointerDown ? 'group-hover:fill-[var(--cn-accent-2)]' : undefined}
                      >
                        m.{mr.measure}
                      </text>
                    </g>
                    <text
                      x={mr.usableStartX + 10}
                      y={labelY}
                      fontSize="11.5"
                      fontWeight="700"
                      fontFamily="Fraunces, Georgia, serif"
                      fill={isCurrentM ? 'var(--cn-accent-2)' : 'var(--cn-ink-muted)'}
                    >
                      {mr.chord.symbol}
                    </text>
                  </g>
                );
              })}

              {/* Grand staff brace & connecting left barline */}
              <path
                d={`M ${SYSTEM_PADDING_LEFT - 6} ${trebleTopY} C ${SYSTEM_PADDING_LEFT - 18} ${trebleTopY + 10}, ${SYSTEM_PADDING_LEFT - 10} ${(trebleTopY + bassTopY + STAFF_HEIGHT) / 2 - 8}, ${SYSTEM_PADDING_LEFT - 20} ${(trebleTopY + bassTopY + STAFF_HEIGHT) / 2} C ${SYSTEM_PADDING_LEFT - 10} ${(trebleTopY + bassTopY + STAFF_HEIGHT) / 2 + 8}, ${SYSTEM_PADDING_LEFT - 18} ${bassTopY + STAFF_HEIGHT - 10}, ${SYSTEM_PADDING_LEFT - 6} ${bassTopY + STAFF_HEIGHT}`}
                fill="none"
                stroke="var(--cn-note-ink)"
                strokeWidth={2}
                strokeLinecap="round"
              />
              <line
                x1={SYSTEM_PADDING_LEFT}
                y1={trebleTopY}
                x2={SYSTEM_PADDING_LEFT}
                y2={bassTopY + STAFF_HEIGHT}
                stroke="var(--cn-ink-2)"
                strokeWidth={1.6}
              />

              {/* Subtle RH / LH hand tags */}
              <text
                x={SYSTEM_PADDING_LEFT + 6}
                y={trebleTopY - 4}
                fontSize="8.5"
                fontFamily="IBM Plex Mono, monospace"
                fontWeight="700"
                fill="var(--cn-accent)"
                opacity={rhOpacity}
              >
                RH
              </text>
              <text
                x={SYSTEM_PADDING_LEFT + 6}
                y={bassTopY - 5}
                fontSize="8.5"
                fontFamily="IBM Plex Mono, monospace"
                fontWeight="700"
                fill="var(--cn-accent-2)"
                opacity={lhOpacity}
              >
                LH
              </text>

              {/* Treble Staff (Right Hand) 5 lines */}
              <g opacity={rhOpacity}>
                {[0, 1, 2, 3, 4].map((line) => (
                  <line
                    key={`t-${line}`}
                    x1={SYSTEM_PADDING_LEFT}
                    y1={trebleTopY + line * LINE_GAP}
                    x2={VIEWBOX_WIDTH - SYSTEM_PADDING_RIGHT}
                    y2={trebleTopY + line * LINE_GAP}
                    stroke="var(--cn-staff-line)"
                    strokeWidth={1.1}
                  />
                ))}
                {/* G-Clef (Concert Pitch, no 8vb) */}
                <text
                  x={SYSTEM_PADDING_LEFT + 8}
                  y={trebleTopY + 38}
                  fontSize="60"
                  fill="var(--cn-note-ink)"
                  fontFamily="Times New Roman, Georgia, serif"
                >
                  𝄞
                </text>
              </g>

              {/* Bass Staff (Left Hand) 5 lines */}
              <g opacity={lhOpacity}>
                {[0, 1, 2, 3, 4].map((line) => (
                  <line
                    key={`b-${line}`}
                    x1={SYSTEM_PADDING_LEFT}
                    y1={bassTopY + line * LINE_GAP}
                    x2={VIEWBOX_WIDTH - SYSTEM_PADDING_RIGHT}
                    y2={bassTopY + line * LINE_GAP}
                    stroke="var(--cn-staff-line)"
                    strokeWidth={1.1}
                  />
                ))}
                {/* F-Clef (Bass Clef) */}
                <text
                  x={SYSTEM_PADDING_LEFT + 10}
                  y={bassTopY + 34}
                  fontSize="44"
                  fill="var(--cn-note-ink)"
                  fontFamily="Times New Roman, Georgia, serif"
                >
                  𝄢
                </text>
              </g>

              {/* Time signatures on first system */}
              {sys.isFirstSystem && (
                <g
                  fill="var(--cn-note-ink)"
                  fontFamily="Fraunces, Georgia, serif"
                  fontWeight="700"
                  textAnchor="middle"
                >
                  <text
                    x={SYSTEM_PADDING_LEFT + CLEF_AREA_WIDTH + 4}
                    y={trebleTopY + LINE_GAP * 1.8}
                    fontSize="22"
                    opacity={rhOpacity}
                  >
                    {song.timeSignature.beatsPerMeasure}
                  </text>
                  <text
                    x={SYSTEM_PADDING_LEFT + CLEF_AREA_WIDTH + 4}
                    y={trebleTopY + LINE_GAP * 3.8}
                    fontSize="22"
                    opacity={rhOpacity}
                  >
                    {song.timeSignature.beatUnit}
                  </text>
                  <text
                    x={SYSTEM_PADDING_LEFT + CLEF_AREA_WIDTH + 4}
                    y={bassTopY + LINE_GAP * 1.8}
                    fontSize="22"
                    opacity={lhOpacity}
                  >
                    {song.timeSignature.beatsPerMeasure}
                  </text>
                  <text
                    x={SYSTEM_PADDING_LEFT + CLEF_AREA_WIDTH + 4}
                    y={bassTopY + LINE_GAP * 3.8}
                    fontSize="22"
                    opacity={lhOpacity}
                  >
                    {song.timeSignature.beatUnit}
                  </text>
                </g>
              )}

              {/* Measure barlines spanning BOTH staves */}
              {sys.barlinesX.map((bx, i) => {
                const isFinal = sys.isLastSystem && i === sys.barlinesX.length - 1;
                if (isFinal) {
                  return (
                    <g key={`bar-${bx}`}>
                      <line
                        x1={bx - 5}
                        y1={trebleTopY}
                        x2={bx - 5}
                        y2={bassTopY + STAFF_HEIGHT}
                        stroke="var(--cn-ink-2)"
                        strokeWidth={1.1}
                      />
                      <line
                        x1={bx}
                        y1={trebleTopY}
                        x2={bx}
                        y2={bassTopY + STAFF_HEIGHT}
                        stroke="var(--cn-note-ink)"
                        strokeWidth={3.4}
                      />
                    </g>
                  );
                }
                return (
                  <line
                    key={`bar-${bx}`}
                    x1={bx}
                    y1={trebleTopY}
                    x2={bx}
                    y2={bassTopY + STAFF_HEIGHT}
                    stroke="var(--cn-staff-line)"
                    strokeWidth={1.15}
                  />
                );
              })}

              {/* Play cursor guide column spanning both staves */}
              {sys.events.map((pe) => {
                if (pe.index !== currentIndex || feedback.kind === 'complete') return null;
                const cursorColor =
                  feedback.kind === 'wrong-note'
                    ? 'var(--cn-danger)'
                    : feedback.kind === 'close-sharp' || feedback.kind === 'close-flat'
                    ? 'var(--cn-warn)'
                    : 'var(--cn-accent)';
                const mr = sys.measures.find((m) => m.measure === pe.event.measure);
                let cursorX = pe.x;
                if (isPlaying && mr) {
                  if (pe.event.duration === 'whole') {
                    cursorX =
                      mr.usableStartX +
                      (0.24 + 0.76 * playheadProgress) * mr.usableWidth;
                  } else {
                    cursorX = mr.usableStartX + activeBeatFraction * mr.usableWidth;
                  }

                  const mono = monotonicCursorRef.current;
                  const sameContinuousRun =
                    mono.wasPlaying &&
                    mono.songId === song.id &&
                    mono.measure === pe.event.measure &&
                    currentIndex >= mono.lastIndex;
                  if (sameContinuousRun) {
                    cursorX = Math.max(mono.maxX, cursorX);
                  }
                  monotonicCursorRef.current = {
                    songId: song.id,
                    measure: pe.event.measure,
                    lastIndex: currentIndex,
                    wasPlaying: true,
                    maxX: cursorX,
                  };
                } else {
                  monotonicCursorRef.current = {
                    songId: song.id,
                    measure: pe.event.measure,
                    lastIndex: currentIndex,
                    wasPlaying: false,
                    maxX: pe.x,
                  };
                }
                return (
                  <g key={`gp-cur-${pe.event.id}`}>
                    <rect
                      x={cursorX - 16}
                      y={trebleTopY - 14}
                      width={32}
                      height={bassTopY + STAFF_HEIGHT - (trebleTopY - 14) + 8}
                      rx={7}
                      fill={
                        feedback.kind === 'wrong-note'
                          ? 'var(--cn-danger-soft)'
                          : feedback.kind === 'close-sharp' || feedback.kind === 'close-flat'
                          ? 'var(--cn-warn-soft)'
                          : 'var(--cn-accent-soft)'
                      }
                    />
                    <line
                      x1={cursorX}
                      y1={trebleTopY - 10}
                      x2={cursorX}
                      y2={bassTopY + STAFF_HEIGHT + 6}
                      stroke={cursorColor}
                      strokeWidth={1.8}
                      strokeDasharray={feedback.kind === 'wrong-note' ? '3 2' : undefined}
                      opacity={0.75}
                    />
                    <polygon
                      points={`${cursorX},${trebleTopY - 6} ${cursorX - 5.5},${trebleTopY - 14} ${cursorX + 5.5},${trebleTopY - 14}`}
                      fill={cursorColor}
                    />
                  </g>
                );
              })}

              {/* Left-Hand Bass Clef Notes (drawn per measure based on selected LH style!) */}
              <g opacity={lhOpacity}>
                {sys.measures.map((mr) => {
                  const isActiveM = mr.measure === activeMeasure;
                  let activeLhGroupIdx = -1;
                  if (isActiveM && feedback.kind !== 'complete' && mr.lhNotes.length > 0) {
                    if (isBrokenLhStyle) {
                      activeLhGroupIdx = Math.min(
                        mr.lhNotes.length - 1,
                        Math.max(0, Math.floor((activeBeatFraction + 0.015) * mr.lhNotes.length))
                      );
                    } else {
                      activeLhGroupIdx = 0;
                    }
                  }
                  return (
                    <g key={`lh-m-${mr.measure}`}>
                      {mr.lhNotes.map((group, gi) => {
                        const isActiveLhGroup = gi === activeLhGroupIdx;
                        return (
                        <g
                          key={`lh-g-${mr.measure}-${gi}`}
                          onClick={
                            onPlayLeftHand
                              ? () => onPlayLeftHand(group.midis, mr.measure)
                              : undefined
                          }
                          className={onPlayLeftHand ? 'cursor-pointer' : undefined}
                        >
                          {onPlayLeftHand && (
                            <rect
                              x={group.x - 13}
                              y={bassTopY - 8}
                              width={26}
                              height={STAFF_HEIGHT + 18}
                              fill="transparent"
                            />
                          )}
                          {group.midis.map((midi) => {
                            const dIdx = midiToDiatonicIndex(midi);
                            const y = getBassY(dIdx, bassTopY);
                            const ledgers = getBassLedgers(dIdx, bassTopY);
                            const fill = settings.colorNotes
                              ? getNoteColorByMidi(midi, isDarkTheme)
                              : isActiveLhGroup
                              ? 'var(--cn-accent)'
                              : isActiveM
                              ? 'var(--cn-accent-2)'
                              : isDarkTheme
                              ? '#60A5FA'
                              : '#3B82F6';
                            return (
                              <g key={`lh-n-${midi}-${gi}`}>
                                {isActiveLhGroup && (
                                  <ellipse
                                    cx={group.x}
                                    cy={y}
                                    rx={9.2}
                                    ry={6.8}
                                    transform={`rotate(-18 ${group.x} ${y})`}
                                    fill={
                                      settings.colorNotes
                                        ? `${fill}22`
                                        : 'var(--cn-accent-soft)'
                                    }
                                    stroke={fill}
                                    strokeWidth={1.1}
                                    opacity={0.85}
                                  />
                                )}
                                {ledgers.map((ly) => (
                                  <line
                                    key={ly}
                                    x1={group.x - 9}
                                    y1={ly}
                                    x2={group.x + 9}
                                    y2={ly}
                                    stroke={fill}
                                    strokeWidth={1.2}
                                  />
                                ))}
                                {midiHasSharp(midi) && (
                                  <text
                                    x={group.x - 13}
                                    y={y + 4.5}
                                    fontSize="14"
                                    fill={fill}
                                    fontFamily="Times New Roman, serif"
                                  >
                                    ♯
                                  </text>
                                )}
                                <ellipse
                                  cx={group.x}
                                  cy={y}
                                  rx={5.6}
                                  ry={3.9}
                                  transform={`rotate(-18 ${group.x} ${y})`}
                                  fill={
                                    settings.leftHandStyle === 'broken-arpeggio' ||
                                    settings.leftHandStyle === 'alberti'
                                      ? fill
                                      : 'var(--cn-staff-paper)'
                                  }
                                  stroke={fill}
                                  strokeWidth={isActiveLhGroup ? 2.1 : 1.7}
                                />
                              </g>
                            );
                          })}
                          {/* Simple stem for Alberti / broken chord notes */}
                          {(settings.leftHandStyle === 'broken-arpeggio' ||
                            settings.leftHandStyle === 'alberti') && (
                            <line
                              x1={group.x + 5.2}
                              y1={getBassY(midiToDiatonicIndex(group.midis[0]), bassTopY)}
                              x2={group.x + 5.2}
                              y2={getBassY(midiToDiatonicIndex(group.midis[0]), bassTopY) - 24}
                              stroke={
                                settings.colorNotes
                                  ? getNoteColorByMidi(group.midis[0], isDarkTheme)
                                  : isActiveLhGroup
                                  ? 'var(--cn-accent)'
                                  : isActiveM
                                  ? 'var(--cn-accent-2)'
                                  : isDarkTheme
                                  ? '#60A5FA'
                                  : '#3B82F6'
                              }
                              strokeWidth={1.25}
                            />
                          )}
                        </g>
                        );
                      })}

                      {/* Small LH chord note-names hint below bass clef */}
                      <text
                        x={mr.usableStartX}
                        y={bassTopY + STAFF_HEIGHT + 18}
                        fontSize="9.5"
                        fontFamily="IBM Plex Mono, monospace"
                        fill={isActiveM ? 'var(--cn-accent-2)' : 'var(--cn-ink-subtle)'}
                      >
                        {mr.lhNoteNames}
                      </text>
                    </g>
                  );
                })}
              </g>

              {/* Right-Hand Treble Clef Melody Notes */}
              <g opacity={rhOpacity}>
                {sys.events.map((pe) => {
                  const { event: ev, index, x, y, diatonicIndex, melodyMidi } = pe;
                  const status = noteStatuses[ev.id] ?? 'pending';
                  const color = getRHEventColor(ev, index, status);
                  const isActive = index === currentIndex && feedback.kind !== 'complete';
                  const isHollow =
                    ev.duration === 'whole' ||
                    ev.duration === 'half' ||
                    ev.duration === 'dotted-half';
                  const isDotted =
                    ev.duration === 'dotted-quarter' || ev.duration === 'dotted-half';
                  const ledgerYs = ev.isRest ? [] : getTrebleLedgers(diatonicIndex, trebleTopY);
                  const stemDir = diatonicIndex >= 34 ? 1 : -1;
                  const stemX = x + (stemDir === -1 ? 5.6 : -5.6);

                  return (
                    <g
                      key={ev.id}
                      onClick={() => !ev.isRest && onSelectNote(index)}
                      className={ev.isRest ? '' : 'cursor-pointer group'}
                    >
                      {!ev.isRest && (
                        <rect
                          x={x - 14}
                          y={trebleTopY - 14}
                          width={28}
                          height={STAFF_HEIGHT + 30}
                          fill="transparent"
                        />
                      )}

                      {ev.isRest && (
                        <text
                          x={x}
                          y={trebleTopY + LINE_GAP * 2.5}
                          textAnchor="middle"
                          fontSize="13"
                          fill="var(--cn-ink-muted)"
                        >
                          𝄽
                        </text>
                      )}

                      {status === 'matched' && !ev.isRest && !isActive && (
                        <text
                          x={x}
                          y={trebleTopY - (settings.showStringHints ? 18 : 8)}
                          textAnchor="middle"
                          fontSize="10"
                          fontWeight="700"
                          fill="var(--cn-accent)"
                        >
                          ✓
                        </text>
                      )}

                      {status === 'skipped' && !ev.isRest && !isActive && (
                        <text
                          x={x}
                          y={trebleTopY - (settings.showStringHints ? 18 : 8)}
                          textAnchor="middle"
                          fontSize="10.5"
                          fontWeight="700"
                          fill="var(--cn-danger)"
                        >
                          ×
                        </text>
                      )}

                      {!ev.isRest && (
                        <>
                          {settings.showStringHints && melodyMidi !== null && (
                            <text
                              x={x}
                              y={trebleTopY - 6}
                              textAnchor="middle"
                              fontSize="9.5"
                              fontWeight={isActive ? '700' : '500'}
                              fontFamily="IBM Plex Mono, monospace"
                              fill={isActive ? 'var(--cn-accent)' : 'var(--cn-ink-subtle)'}
                            >
                              {getPianoRightHandFinger(melodyMidi)}
                            </text>
                          )}

                          {ledgerYs.map((ly) => (
                            <line
                              key={ly}
                              x1={x - 10}
                              y1={ly}
                              x2={x + 10}
                              y2={ly}
                              stroke={color}
                              strokeWidth={1.2}
                            />
                          ))}

                          {melodyMidi !== null && midiHasSharp(melodyMidi) && (
                            <text
                              x={x - 13}
                              y={y + 5}
                              fontSize="15"
                              fill={color}
                              fontFamily="Times New Roman, serif"
                            >
                              ♯
                            </text>
                          )}

                          {ev.duration !== 'whole' && (
                            <line
                              x1={stemX}
                              y1={y}
                              x2={stemX}
                              y2={y + stemDir * 28}
                              stroke={color}
                              strokeWidth={1.4}
                            />
                          )}

                          <ellipse
                            cx={x}
                            cy={y}
                            rx={ev.duration === 'whole' ? 7.2 : 6}
                            ry={ev.duration === 'whole' ? 4.6 : 4.2}
                            transform={
                              ev.duration === 'whole'
                                ? undefined
                                : `rotate(-18 ${x} ${y})`
                            }
                            fill={isHollow ? 'var(--cn-staff-paper)' : color}
                            stroke={color}
                            strokeWidth={isHollow ? 1.9 : 1}
                          />

                          {isDotted && (
                            <circle cx={x + 9.5} cy={y - 1.5} r={1.8} fill={color} />
                          )}

                          {/* Compact note label between treble & bass staves */}
                          {(settings.showNoteNames || settings.showSolfege) && (
                            <text
                              x={x}
                              y={trebleTopY + STAFF_HEIGHT + 25}
                              textAnchor="middle"
                              fontSize="9.5"
                              fontWeight={isActive || settings.colorNotes ? '700' : '500'}
                              fontFamily="IBM Plex Mono, monospace"
                              fill={
                                settings.colorNotes
                                  ? color
                                  : isActive
                                  ? 'var(--cn-accent)'
                                  : 'var(--cn-ink-muted)'
                              }
                            >
                              {settings.showNoteNames && melodyMidi !== null
                                ? formatShortNoteName(melodyMidi).replace(/\d+$/, '')
                                : ev.solfege}
                            </text>
                          )}

                          {settings.showLyrics && ev.lyric && (
                            <text
                              x={x}
                              y={trebleTopY + STAFF_HEIGHT + 40}
                              textAnchor="middle"
                              fontSize="10.5"
                              fontWeight={isActive ? '700' : '400'}
                              fontFamily="Fraunces, Georgia, serif"
                              fill={isActive ? 'var(--cn-note-ink)' : 'var(--cn-ink-muted)'}
                            >
                              {ev.lyric}
                            </text>
                          )}
                        </>
                      )}
                    </g>
                  );
                })}
              </g>

              {/* Ghost detected note marker when user plays wrong/missed pitch over the 5-line staves */}
              {feedback.kind === 'wrong-note' &&
                sys.events.map((pe) => {
                  if (pe.index !== currentIndex) return null;
                  const wrongMidi = detectedMidi ?? feedback.detectedMidi;
                  if (wrongMidi === null || wrongMidi === undefined) return null;
                  const useBassStaff =
                    settings.pianoHandPractice === 'left'
                      ? wrongMidi <= 64
                      : wrongMidi < 60;
                  const clampedMidi = useBassStaff
                    ? Math.max(36, Math.min(64, wrongMidi))
                    : Math.max(57, Math.min(88, wrongMidi));
                  const ghostIdx = midiToDiatonicIndex(clampedMidi);
                  const ghostY = useBassStaff
                    ? getBassY(ghostIdx, bassTopY)
                    : getTrebleY(ghostIdx, trebleTopY);
                  const ghostLedgers = useBassStaff
                    ? getBassLedgers(ghostIdx, bassTopY)
                    : getTrebleLedgers(ghostIdx, trebleTopY);
                  const mr = sys.measures.find((m) => m.measure === pe.event.measure);
                  const ghostX =
                    mr && pe.x + 20 > mr.xEnd - 12
                      ? Math.max(mr.xStart + 12, pe.x - 20)
                      : pe.x + 20;
                  const arrow = feedback.direction === 'higher' ? '↓' : '↑';
                  const wrongLabel = formatShortNoteName(wrongMidi);

                  return (
                    <g key={`gp-ghost-${pe.event.id}`} opacity={0.94} style={{ pointerEvents: 'none' }}>
                      {ghostLedgers.map((ly) => (
                        <line
                          key={`gp-g-ledger-${ly}`}
                          x1={ghostX - 9}
                          y1={ly}
                          x2={ghostX + 9}
                          y2={ly}
                          stroke="var(--cn-danger)"
                          strokeWidth={1.25}
                        />
                      ))}
                      {midiHasSharp(clampedMidi) && (
                        <text
                          x={ghostX - 13}
                          y={ghostY + 4.5}
                          fontSize="14"
                          fill="var(--cn-danger)"
                          fontFamily="Times New Roman, serif"
                        >
                          ♯
                        </text>
                      )}
                      <ellipse
                        cx={ghostX}
                        cy={ghostY}
                        rx={5.9}
                        ry={4.1}
                        transform={`rotate(-18 ${ghostX} ${ghostY})`}
                        fill="var(--cn-danger-soft)"
                        stroke="var(--cn-danger)"
                        strokeWidth={1.6}
                      />
                      <text
                        x={ghostX}
                        y={ghostY + (ghostY < pe.y || useBassStaff ? -8 : 13)}
                        textAnchor="middle"
                        fontSize="9.5"
                        fontWeight="700"
                        fontFamily="IBM Plex Mono, monospace"
                        fill="var(--cn-danger)"
                      >
                        {`${wrongLabel} ${arrow}`}
                      </text>
                    </g>
                  );
                })}

              {/* Soft veil over non-looped measures */}
              {loopRange?.enabled &&
                sys.measures.map((mr) => {
                  const inLoop =
                    mr.measure >= loopRange.startMeasure &&
                    mr.measure <= loopRange.endMeasure;
                  if (inLoop) return null;
                  return (
                    <rect
                      key={`gp-dim-${mr.measure}`}
                      x={mr.xStart}
                      y={trebleTopY - 28}
                      width={mr.xEnd - mr.xStart}
                      height={svgHeight - (trebleTopY - 28)}
                      fill="var(--cn-staff-paper)"
                      opacity={0.62}
                      style={{ pointerEvents: 'none' }}
                    />
                  );
                })}

              {/* Full-measure selection overlay when Select Bars mode is active */}
              {isBarSelectMode &&
                onMeasurePointerDown &&
                sys.measures.map((mr) => (
                  <rect
                    key={`gp-bar-select-${mr.measure}`}
                    data-loop-measure={mr.measure}
                    x={mr.xStart}
                    y={trebleTopY - 28}
                    width={mr.xEnd - mr.xStart}
                    height={svgHeight - (trebleTopY - 28)}
                    fill="transparent"
                    onPointerDown={(e) => onMeasurePointerDown(mr.measure, e)}
                    className="cursor-crosshair hover:fill-[var(--cn-accent-2-soft)] transition-colors"
                  />
                ))}
            </svg>
          </div>
        );
      })}
    </div>
  );
};
