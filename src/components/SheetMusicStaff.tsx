import React, { useEffect, useMemo, useRef } from 'react';
import { GuitarTabView } from './GuitarTabView';
import {
  FeedbackState,
  InstrumentMode,
  LoopRange,
  MusicEvent,
  NOTE_NAMES,
  NoteStatus,
  PracticeSettings,
  Song,
  getNoteColorByMidi,
} from '../types/music';
import {
  getFluteFingering,
  getFluteTargetMidi,
  getRecorderFingering,
  getRecorderTargetMidi,
} from '../music/fluteFingering';

interface SheetMusicStaffProps {
  song: Song;
  currentIndex: number;
  noteStatuses: Record<string, NoteStatus>;
  feedback: FeedbackState;
  settings: PracticeSettings;
  detectedMidi: number | null;
  onSelectNote: (index: number) => void;
  showStackedTabs?: boolean;
  loopRange?: LoopRange;
  loopSelectionPendingStart?: number | null;
  loopPreviewRange?: { startMeasure: number; endMeasure: number } | null;
  isBarSelectMode?: boolean;
  onMeasurePointerDown?: (measure: number, e: React.PointerEvent<SVGElement>) => void;
  instrument?: InstrumentMode;
}

const LINE_GAP = 12; // 48px total height across the 5 staff lines
const STEP = LINE_GAP / 2; // 6px per diatonic step
const STAFF_HEIGHT = LINE_GAP * 4;
const VIEWBOX_WIDTH = 1040;
const SYSTEM_PADDING_LEFT = 22;
const SYSTEM_PADDING_RIGHT = 24;
const CLEF_AREA_WIDTH = 64;
const TIME_SIG_WIDTH = 34;

const LETTER_TO_INDEX: Record<string, number> = {
  C: 0,
  D: 1,
  E: 2,
  F: 3,
  G: 4,
  A: 5,
  B: 6,
};

function writtenNoteToDiatonicIndex(writtenNote: string): number {
  const letter = writtenNote.charAt(0).toUpperCase();
  const octaveChar = writtenNote.slice(-1);
  const octave = parseInt(octaveChar, 10);
  if (!(letter in LETTER_TO_INDEX) || Number.isNaN(octave)) return 30;
  return octave * 7 + LETTER_TO_INDEX[letter];
}

function midiToWrittenDiatonicIndex(writtenMidi: number): number {
  const octave = Math.floor(writtenMidi / 12) - 1;
  const noteName = NOTE_NAMES[((writtenMidi % 12) + 12) % 12];
  const letter = noteName.charAt(0);
  return octave * 7 + (LETTER_TO_INDEX[letter] ?? 0);
}

function getNoteY(diatonicIndex: number, staffTopY: number): number {
  // Top line (Line 5) of treble clef is F5 = 5*7 + 3 = 38
  return staffTopY + (38 - diatonicIndex) * STEP;
}

function getLedgerLinesY(diatonicIndex: number, staffTopY: number): number[] {
  const lines: number[] = [];
  // Below bottom line (E4 = 30): ledger lines at C4 (28), A3 (26), F3 (24)...
  for (let idx = 28; idx >= diatonicIndex; idx -= 2) {
    lines.push(getNoteY(idx, staffTopY));
  }
  // Above top line (F5 = 38): ledger lines at A5 (40), C6 (42)...
  for (let idx = 40; idx <= diatonicIndex; idx += 2) {
    lines.push(getNoteY(idx, staffTopY));
  }
  return lines;
}

function formatWrittenNoteShort(writtenNote?: string): string {
  if (!writtenNote) return '';
  return writtenNote.replace(/\d+$/, '').replace('#', '♯').replace('b', '♭');
}

interface PositionedEvent {
  event: MusicEvent;
  index: number;
  x: number;
  y: number;
  diatonicIndex: number;
}

interface MeasureRect {
  measure: number;
  xStart: number;
  xEnd: number;
}

interface SystemLayout {
  systemIndex: number;
  startMeasure: number;
  endMeasure: number;
  events: PositionedEvent[];
  barlinesX: number[];
  measures: MeasureRect[];
  isLastSystem: boolean;
  isFirstSystem: boolean;
}

export const SheetMusicStaff: React.FC<SheetMusicStaffProps> = ({
  song,
  currentIndex,
  noteStatuses,
  feedback,
  settings,
  detectedMidi,
  onSelectNote,
  showStackedTabs = false,
  loopRange,
  loopSelectionPendingStart = null,
  loopPreviewRange = null,
  isBarSelectMode = false,
  onMeasurePointerDown,
  instrument = 'guitar',
}) => {
  const activeSystemRef = useRef<HTMLDivElement | null>(null);
  const prevSystemIndexRef = useRef<number | null>(null);

  const minDiatonicIndex = useMemo(() => {
    let min = 30;
    for (const ev of song.events) {
      if (!ev.isRest && ev.writtenNote) {
        const idx = writtenNoteToDiatonicIndex(ev.writtenNote);
        if (idx < min) min = idx;
      }
    }
    return min;
  }, [song]);

  const extraBottomPad = minDiatonicIndex < 28 ? (28 - minDiatonicIndex) * STEP + 8 : 0;
  const staffTopY = settings.showStringHints ? 54 : 38;
  const noteLabelStartY = staffTopY + STAFF_HEIGHT + 30 + extraBottomPad;
  let bottomCursorY = noteLabelStartY;
  if (settings.showNoteNames) bottomCursorY += 16;
  if (settings.showSolfege) bottomCursorY += 16;
  if (settings.showLyrics) bottomCursorY += 18;
  const systemSvgHeight = Math.max(staffTopY + STAFF_HEIGHT + 44 + extraBottomPad, bottomCursorY + 12);

  const systems = useMemo<SystemLayout[]>(() => {
    const perSystem = song.measuresPerSystem;
    const totalSystems = Math.ceil(song.totalMeasures / perSystem);
    const list: SystemLayout[] = [];
    const quarterBeatsPerMeasure =
      song.timeSignature.beatsPerMeasure * (4 / song.timeSignature.beatUnit);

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
      const barlinesX: number[] = [];
      const measures: MeasureRect[] = [];

      for (let m = startMeasure; m <= endMeasure; m++) {
        const mOffset = m - startMeasure;
        const mStartX = contentStartX + mOffset * measureWidth;
        const mEndX = m < endMeasure ? mStartX + measureWidth : contentEndX;
        const innerPadLeft = m === 1 ? 20 : 22;
        const innerPadRight = 18;
        const usableWidth = measureWidth - innerPadLeft - innerPadRight;

        measures.push({ measure: m, xStart: mStartX, xEnd: mEndX });
        barlinesX.push(mEndX);

        song.events.forEach((ev, idx) => {
          if (ev.measure !== m) return;
          const relBeat = ev.beatStart / quarterBeatsPerMeasure;
          const x =
            ev.duration === 'whole'
              ? mStartX + innerPadLeft + usableWidth * 0.24
              : mStartX + innerPadLeft + relBeat * usableWidth;

          const diatonicIndex = ev.writtenNote
            ? writtenNoteToDiatonicIndex(ev.writtenNote)
            : 34; // middle line B4 for rests
          const y = ev.isRest ? staffTopY + LINE_GAP * 2 : getNoteY(diatonicIndex, staffTopY);

          events.push({
            event: ev,
            index: idx,
            x,
            y,
            diatonicIndex,
          });
        });
      }

      list.push({
        systemIndex: s,
        startMeasure,
        endMeasure,
        events,
        barlinesX,
        measures,
        isFirstSystem,
        isLastSystem,
      });
    }

    return list;
  }, [song, staffTopY]);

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
      activeSystemRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
      });
    }
    prevSystemIndexRef.current = activeSystemIndex;
  }, [activeSystemIndex, settings.autoScroll]);

  const isDarkTheme = settings.theme !== 'light';

  const getEventColor = (ev: MusicEvent, idx: number, status: NoteStatus): string => {
    if (ev.isRest) return 'var(--cn-ink-2)';
    const noteMidi = ev.writtenMidi ?? ev.soundingMidi;
    const pitchColor = settings.colorNotes ? getNoteColorByMidi(noteMidi, isDarkTheme) : null;
    if (idx === currentIndex && feedback.kind !== 'complete') {
      if (feedback.kind === 'matched' || feedback.kind === 'holding') return 'var(--cn-accent)';
      if (feedback.kind === 'close-sharp' || feedback.kind === 'close-flat') return 'var(--cn-warn)';
      if (feedback.kind === 'wrong-note') return 'var(--cn-danger)';
      return pitchColor ?? 'var(--cn-accent-2)';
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
        const beamGroups = new Map<string, PositionedEvent[]>();
        sys.events.forEach((pe) => {
          if (pe.event.beamGroup) {
            const group = beamGroups.get(pe.event.beamGroup) ?? [];
            group.push(pe);
            beamGroups.set(pe.event.beamGroup, group);
          }
        });

        // Precompute stem direction per event
        const stemDirMap = new Map<string, 1 | -1>();
        sys.events.forEach((pe) => {
          if (pe.event.isRest || pe.event.duration === 'whole') return;
          if (!pe.event.beamGroup) {
            // Up (-1) below middle line B4 (34), down (+1) on or above
            stemDirMap.set(pe.event.id, pe.diatonicIndex >= 34 ? 1 : -1);
          }
        });

        beamGroups.forEach((group) => {
          const avg = group.reduce((sum, p) => sum + p.diatonicIndex, 0) / group.length;
          const dir: 1 | -1 = avg >= 34 ? 1 : -1;
          group.forEach((p) => stemDirMap.set(p.event.id, dir));
        });

        return (
          <div
            key={sys.systemIndex}
            ref={isActiveSystem ? activeSystemRef : null}
            className={`relative rounded-xl transition-colors duration-200 ${
              isActiveSystem ? 'bg-[var(--cn-surface-soft)]' : 'bg-[var(--cn-surface)]'
            }`}
          >
            <svg
              viewBox={`0 0 ${VIEWBOX_WIDTH} ${systemSvgHeight}`}
              className="w-full h-auto block select-none overflow-visible"
              role="img"
              aria-label={`Staff system measures ${sys.startMeasure} to ${sys.endMeasure}`}
            >
              {/* Loop range highlight behind notes */}
              {loopRange?.enabled &&
                sys.measures.map((mr) => {
                  const inLoop =
                    mr.measure >= loopRange.startMeasure &&
                    mr.measure <= loopRange.endMeasure;
                  if (!inLoop) return null;
                  const isLoopStart = mr.measure === loopRange.startMeasure;
                  const isLoopEnd = mr.measure === loopRange.endMeasure;
                  return (
                    <g key={`loop-m-${mr.measure}`}>
                      <rect
                        x={mr.xStart}
                        y={staffTopY - 22}
                        width={mr.xEnd - mr.xStart}
                        height={STAFF_HEIGHT + 38}
                        fill="var(--cn-accent-soft)"
                      />
                      <line
                        x1={mr.xStart}
                        y1={staffTopY - 22}
                        x2={mr.xEnd}
                        y2={staffTopY - 22}
                        stroke="var(--cn-accent)"
                        strokeWidth={2}
                      />
                      {isLoopStart && (
                        <line
                          x1={mr.xStart}
                          y1={staffTopY - 22}
                          x2={mr.xStart}
                          y2={staffTopY + STAFF_HEIGHT}
                          stroke="var(--cn-accent)"
                          strokeWidth={2.6}
                        />
                      )}
                      {isLoopEnd && (
                        <line
                          x1={mr.xEnd}
                          y1={staffTopY - 22}
                          x2={mr.xEnd}
                          y2={staffTopY + STAFF_HEIGHT}
                          stroke="var(--cn-accent)"
                          strokeWidth={2.6}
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
                  <g key={`loop-pick-${mr.measure}`} style={{ pointerEvents: 'none' }}>
                    <rect
                      x={mr.xStart}
                      y={staffTopY - 24}
                      width={mr.xEnd - mr.xStart}
                      height={STAFF_HEIGHT + 42}
                      fill="var(--cn-accent-2-soft)"
                      stroke="var(--cn-accent-2)"
                      strokeWidth={1.6}
                      strokeDasharray="4 3"
                      rx={4}
                    />
                  </g>
                );
              })}

              {sys.measures.map((mr, i) => {
                const inLoop =
                  loopRange?.enabled &&
                  mr.measure >= loopRange.startMeasure &&
                  mr.measure <= loopRange.endMeasure;
                const isPendingStart = loopSelectionPendingStart === mr.measure;
                const inPreview =
                  loopPreviewRange !== null &&
                  mr.measure >= loopPreviewRange.startMeasure &&
                  mr.measure <= loopPreviewRange.endMeasure;
                const labelX = i === 0 ? SYSTEM_PADDING_LEFT : mr.xStart + 4;
                const labelY = staffTopY - (settings.showStringHints ? 16 : 10);
                const isHighlighted = isPendingStart || inPreview;
                return (
                  <g
                    key={`mnum-${mr.measure}`}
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
                      x={labelX - 5}
                      y={labelY - 13}
                      width={42}
                      height={18}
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
                      fill={
                        isHighlighted
                          ? 'var(--cn-accent-2)'
                          : inLoop
                          ? 'var(--cn-accent)'
                          : 'var(--cn-ink-subtle)'
                      }
                      fontSize={i === 0 ? '11' : '9.5'}
                      fontWeight={inLoop || isHighlighted ? '700' : '500'}
                      fontFamily="IBM Plex Mono, monospace"
                      className={onMeasurePointerDown ? 'group-hover:fill-[var(--cn-accent-2)]' : undefined}
                    >
                      m.{mr.measure}
                    </text>
                  </g>
                );
              })}

              {/* 5 horizontal musical staff lines */}
              {[0, 1, 2, 3, 4].map((line) => {
                const y = staffTopY + line * LINE_GAP;
                return (
                  <line
                    key={line}
                    x1={SYSTEM_PADDING_LEFT}
                    y1={y}
                    x2={VIEWBOX_WIDTH - SYSTEM_PADDING_RIGHT}
                    y2={y}
                    stroke="var(--cn-staff-line)"
                    strokeWidth={1.15}
                  />
                );
              })}

              {/* Left starting barline */}
              <line
                x1={SYSTEM_PADDING_LEFT}
                y1={staffTopY}
                x2={SYSTEM_PADDING_LEFT}
                y2={staffTopY + STAFF_HEIGHT}
                stroke="var(--cn-ink-2)"
                strokeWidth={1.5}
              />

              {/* Treble clef (G-clef): guitar 8vb below, soprano recorder 8va above, concert flute plain */}
              <g transform={`translate(${SYSTEM_PADDING_LEFT + 6}, ${staffTopY - 14})`}>
                <text
                  x="0"
                  y="54"
                  fontSize="68"
                  fill="var(--cn-note-ink)"
                  fontFamily="Times New Roman, Georgia, serif"
                  style={{ userSelect: 'none' }}
                >
                  𝄞
                </text>
                {instrument === 'flute' && settings.fluteModel === 'yamaha-yrs24b' && (
                  <text
                    x="15"
                    y="10"
                    fontSize="11"
                    fontStyle="italic"
                    fontWeight="600"
                    fill="var(--cn-ink-muted)"
                    fontFamily="Fraunces, Georgia, serif"
                  >
                    8
                  </text>
                )}
                {instrument !== 'flute' && (
                  <text
                    x="15"
                    y="74"
                    fontSize="11"
                    fontStyle="italic"
                    fontWeight="600"
                    fill="var(--cn-ink-muted)"
                    fontFamily="Fraunces, Georgia, serif"
                  >
                    8
                  </text>
                )}
              </g>

              {/* 4/4 Time signature on first system */}
              {sys.isFirstSystem && (
                <g
                  fill="var(--cn-note-ink)"
                  fontFamily="Fraunces, Georgia, serif"
                  fontWeight="700"
                  textAnchor="middle"
                >
                  <text
                    x={SYSTEM_PADDING_LEFT + CLEF_AREA_WIDTH + 6}
                    y={staffTopY + LINE_GAP * 1.75}
                    fontSize="26"
                  >
                    {song.timeSignature.beatsPerMeasure}
                  </text>
                  <text
                    x={SYSTEM_PADDING_LEFT + CLEF_AREA_WIDTH + 6}
                    y={staffTopY + LINE_GAP * 3.85}
                    fontSize="26"
                  >
                    {song.timeSignature.beatUnit}
                  </text>
                </g>
              )}

              {/* Measure barlines */}
              {sys.barlinesX.map((bx, i) => {
                const isFinal = sys.isLastSystem && i === sys.barlinesX.length - 1;
                if (isFinal) {
                  return (
                    <g key={bx}>
                      <line
                        x1={bx - 5}
                        y1={staffTopY}
                        x2={bx - 5}
                        y2={staffTopY + STAFF_HEIGHT}
                        stroke="var(--cn-ink-2)"
                        strokeWidth={1.15}
                      />
                      <line
                        x1={bx}
                        y1={staffTopY}
                        x2={bx}
                        y2={staffTopY + STAFF_HEIGHT}
                        stroke="var(--cn-note-ink)"
                        strokeWidth={3.5}
                      />
                    </g>
                  );
                }
                return (
                  <line
                    key={bx}
                    x1={bx}
                    y1={staffTopY}
                    x2={bx}
                    y2={staffTopY + STAFF_HEIGHT}
                    stroke="var(--cn-staff-line)"
                    strokeWidth={1.2}
                  />
                );
              })}

              {/* Play-cursor vertical guide column & marker behind active note */}
              {sys.events.map((pe) => {
                if (pe.index !== currentIndex || feedback.kind === 'complete') return null;

                let cursorFill = 'var(--cn-accent-2-soft)';
                let cursorStroke = 'var(--cn-accent-2)';
                if (feedback.kind === 'holding' || feedback.kind === 'matched') {
                  cursorFill = 'var(--cn-accent-soft)';
                  cursorStroke = 'var(--cn-accent)';
                } else if (feedback.kind === 'close-sharp' || feedback.kind === 'close-flat') {
                  cursorFill = 'var(--cn-warn-soft)';
                  cursorStroke = 'var(--cn-warn)';
                } else if (feedback.kind === 'wrong-note') {
                  cursorFill = 'var(--cn-danger-soft)';
                  cursorStroke = 'var(--cn-danger)';
                }

                const holdProgress = feedback.kind === 'holding' ? feedback.progress : 0;

                return (
                  <g key={`cursor-${pe.event.id}`}>
                    <rect
                      x={pe.x - 19}
                      y={staffTopY - 26}
                      width={38}
                      height={systemSvgHeight - (staffTopY - 26) - 4}
                      rx={8}
                      fill={cursorFill}
                    />
                    <line
                      x1={pe.x}
                      y1={staffTopY - 18}
                      x2={pe.x}
                      y2={staffTopY + STAFF_HEIGHT + 16}
                      stroke={cursorStroke}
                      strokeWidth={2}
                      strokeDasharray={feedback.kind === 'wrong-note' ? '3 2' : undefined}
                      opacity={0.85}
                    />
                    {/* Top playhead diamond */}
                    <polygon
                      points={`${pe.x},${staffTopY - 12} ${pe.x - 6},${staffTopY - 22} ${pe.x + 6},${staffTopY - 22}`}
                      fill={cursorStroke}
                    />
                    {/* Hold progress bar right above diamond while waiting note stabilizes */}
                    {holdProgress > 0 && (
                      <g>
                        <rect
                          x={pe.x - 16}
                          y={staffTopY - 30}
                          width={32}
                          height={4}
                          rx={2}
                          fill="var(--cn-border-strong)"
                        />
                        <rect
                          x={pe.x - 16}
                          y={staffTopY - 30}
                          width={Math.max(4, 32 * holdProgress)}
                          height={4}
                          rx={2}
                          fill="var(--cn-accent)"
                        />
                      </g>
                    )}
                  </g>
                );
              })}

              {/* Beamed eighth-note connecting bars */}
              {Array.from(beamGroups.entries()).map(([groupId, group]) => {
                if (group.length < 2) return null;
                const dir = stemDirMap.get(group[0].event.id) ?? -1;
                const stemLen = 33;
                const first = group[0];
                const last = group[group.length - 1];
                const stemXOffset = dir === -1 ? 6.2 : -6.2;

                // Keep beam gently sloped (clamped) for clean engraving
                const y1Raw = first.y + dir * stemLen;
                const y2Raw = last.y + dir * stemLen;
                const beamAvg = (y1Raw + y2Raw) / 2;
                const slope = Math.max(-6, Math.min(6, (y2Raw - y1Raw) * 0.45));
                const by1 = beamAvg - slope / 2;
                const by2 = beamAvg + slope / 2;

                // Ensure beam doesn't collide with middle noteheads
                const groupColor = group.every((p) => noteStatuses[p.event.id] === 'matched')
                  ? 'var(--cn-accent)'
                  : 'var(--cn-note-ink)';

                return (
                  <g key={groupId}>
                    {group.map((p) => {
                      const t =
                        last.x === first.x ? 0 : (p.x - first.x) / (last.x - first.x);
                      const tipY = by1 + (by2 - by1) * t;
                      const noteColor = getEventColor(
                        p.event,
                        p.index,
                        noteStatuses[p.event.id] ?? 'pending'
                      );
                      return (
                        <line
                          key={`stem-${p.event.id}`}
                          x1={p.x + stemXOffset}
                          y1={p.y}
                          x2={p.x + stemXOffset}
                          y2={tipY}
                          stroke={noteColor}
                          strokeWidth={1.55}
                        />
                      );
                    })}
                    <line
                      x1={first.x + stemXOffset}
                      y1={by1}
                      x2={last.x + stemXOffset}
                      y2={by2}
                      stroke={groupColor}
                      strokeWidth={4.2}
                      strokeLinecap="butt"
                    />
                  </g>
                );
              })}

              {/* Ghost detected note marker when user plays wrong/missed pitch */}
              {feedback.kind === 'wrong-note' &&
                sys.events.map((pe) => {
                  if (pe.index !== currentIndex) return null;
                  const wrongMidi = detectedMidi ?? feedback.detectedMidi;
                  if (wrongMidi === null || wrongMidi === undefined) return null;
                  // Map sounding detected pitch back to written pitch (+12 guitar 8vb; -12 soprano recorder 8va; concert pitch for Boehm flute)
                  const detectedWrittenMidi =
                    instrument === 'flute'
                      ? settings.fluteModel === 'yamaha-yrs24b'
                        ? wrongMidi - 12
                        : wrongMidi
                      : wrongMidi + 12;
                  const clampedMidi =
                    instrument === 'flute'
                      ? Math.max(55, Math.min(91, detectedWrittenMidi))
                      : Math.max(50, Math.min(86, detectedWrittenMidi));
                  const ghostIdx = midiToWrittenDiatonicIndex(clampedMidi);
                  const ghostY = getNoteY(ghostIdx, staffTopY);
                  const mr = sys.measures.find((m) => m.measure === pe.event.measure);
                  const ghostX =
                    mr && pe.x + 22 > mr.xEnd - 12
                      ? Math.max(mr.xStart + 12, pe.x - 22)
                      : pe.x + 22;
                  const ghostLedgers = getLedgerLinesY(ghostIdx, staffTopY);
                  const rawPcName = NOTE_NAMES[((clampedMidi % 12) + 12) % 12] ?? '';
                  const ghostHasSharp = rawPcName.includes('#');
                  const ghostLabel = rawPcName.replace('#', '♯');

                  return (
                    <g key={`ghost-${pe.event.id}`} opacity={0.94} style={{ pointerEvents: 'none' }}>
                      {ghostLedgers.map((ly) => (
                        <line
                          key={`g-ledger-${ly}`}
                          x1={ghostX - 9}
                          y1={ly}
                          x2={ghostX + 9}
                          y2={ly}
                          stroke="var(--cn-danger)"
                          strokeWidth={1.25}
                        />
                      ))}
                      {ghostHasSharp && (
                        <text
                          x={ghostX - 13}
                          y={ghostY + 5}
                          fontSize="15"
                          fill="var(--cn-danger)"
                          fontFamily="Times New Roman, serif"
                        >
                          ♯
                        </text>
                      )}
                      <ellipse
                        cx={ghostX}
                        cy={ghostY}
                        rx={5.8}
                        ry={4.1}
                        transform={`rotate(-18 ${ghostX} ${ghostY})`}
                        fill="var(--cn-danger-soft)"
                        stroke="var(--cn-danger)"
                        strokeWidth={1.6}
                      />
                      <text
                        x={ghostX}
                        y={ghostY + (ghostY < pe.y ? -9 : 14)}
                        textAnchor="middle"
                        fontSize="10"
                        fontWeight="700"
                        fontFamily="IBM Plex Mono, monospace"
                        fill="var(--cn-danger)"
                      >
                        {`${ghostLabel} ${feedback.direction === 'higher' ? '↓' : '↑'}`}
                      </text>
                    </g>
                  );
                })}

              {/* Musical notes, rests, accidentals, ledger lines, labels */}
              {sys.events.map((pe) => {
                const { event: ev, index, x, y, diatonicIndex } = pe;
                const status = noteStatuses[ev.id] ?? 'pending';
                const color = getEventColor(ev, index, status);
                const isActive = index === currentIndex && feedback.kind !== 'complete';
                const isHollow =
                  ev.duration === 'whole' ||
                  ev.duration === 'half' ||
                  ev.duration === 'dotted-half';
                const isDotted =
                  ev.duration === 'dotted-quarter' || ev.duration === 'dotted-half';
                const hasStem = !ev.isRest && ev.duration !== 'whole' && !ev.beamGroup;
                const dir = stemDirMap.get(ev.id) ?? -1;
                const stemX = x + (dir === -1 ? 6.2 : -6.2);
                const stemEndY = y + dir * 34;
                const ledgerYs = ev.isRest ? [] : getLedgerLinesY(diatonicIndex, staffTopY);
                const dotY = diatonicIndex % 2 === 0 ? y - 3 : y; // bump dot off staff line

                return (
                  <g
                    key={ev.id}
                    onClick={() => !ev.isRest && onSelectNote(index)}
                    className={ev.isRest ? '' : 'cursor-pointer group'}
                  >
                    {/* Generous invisible hit area for touch/click */}
                    {!ev.isRest && (
                      <rect
                        x={x - 16}
                        y={staffTopY - 22}
                        width={32}
                        height={STAFF_HEIGHT + 58}
                        fill="transparent"
                      />
                    )}

                    {/* Optional string·fret or flute key hint above staff */}
                    {settings.showStringHints && !ev.isRest && (
                      <text
                        x={x}
                        y={staffTopY - 34}
                        textAnchor="middle"
                        fontSize="10"
                        fontFamily="IBM Plex Mono, monospace"
                        fill={isActive ? 'var(--cn-accent-2)' : status === 'matched' ? 'var(--cn-accent)' : 'var(--cn-ink-subtle)'}
                        fontWeight={isActive ? '600' : '400'}
                      >
                        {instrument === 'flute'
                          ? (() => {
                              if (settings.fluteModel === 'yamaha-yrs24b') {
                                const rm = getRecorderTargetMidi(ev);
                                if (rm === null) return '';
                                const r = getRecorderFingering(rm);
                                return `${r.thumb === 'half' ? 'T◐' : r.thumb === 'closed' ? 'T' : 'O'}·${r.writtenLabel}`;
                              }
                              const fm = getFluteTargetMidi(ev);
                              if (fm === null) return '';
                              const f = getFluteFingering(fm);
                              return `${f.register[0]}·${f.label}`;
                            })()
                          : `${ev.string}·${ev.fret}`}
                      </text>
                    )}

                    {/* Matched subtle checkmark above note */}
                    {status === 'matched' && !ev.isRest && !isActive && (
                      <text
                        x={x}
                        y={staffTopY - (settings.showStringHints ? 20 : 12)}
                        textAnchor="middle"
                        fontSize="11"
                        fontWeight="700"
                        fill="var(--cn-accent)"
                      >
                        ✓
                      </text>
                    )}

                    {/* Missed/skipped marker above note */}
                    {status === 'skipped' && !ev.isRest && !isActive && (
                      <text
                        x={x}
                        y={staffTopY - (settings.showStringHints ? 20 : 12)}
                        textAnchor="middle"
                        fontSize="11.5"
                        fontWeight="700"
                        fill="var(--cn-danger)"
                      >
                        ×
                      </text>
                    )}

                    {/* Rest symbol */}
                    {ev.isRest && ev.duration === 'quarter' && (
                      <g transform={`translate(${x - 6}, ${staffTopY + 8})`}>
                        <path
                          d="M4,2 L10,10 L5,16 L11,24 C8,22 4,22 4,26 C4,28 6,30 8,31 C4,31 1,28 1,24 C1,20 5,19 7,20 L2,14 L7,8 L2,2 Z"
                          fill="var(--cn-ink-2)"
                        />
                      </g>
                    )}

                    {!ev.isRest && (
                      <>
                        {/* Ledger lines */}
                        {ledgerYs.map((ly) => (
                          <line
                            key={ly}
                            x1={x - 11}
                            y1={ly}
                            x2={x + 11}
                            y2={ly}
                            stroke={color}
                            strokeWidth={1.35}
                          />
                        ))}

                        {/* Accidental */}
                        {ev.accidental === 'sharp' && (
                          <text
                            x={x - 15}
                            y={y + 6}
                            fontSize="18"
                            fill={color}
                            fontFamily="Times New Roman, serif"
                          >
                            ♯
                          </text>
                        )}
                        {ev.accidental === 'flat' && (
                          <text
                            x={x - 15}
                            y={y + 5}
                            fontSize="18"
                            fill={color}
                            fontFamily="Times New Roman, serif"
                          >
                            ♭
                          </text>
                        )}

                        {/* Unbeamed note stem */}
                        {hasStem && (
                          <line
                            x1={stemX}
                            y1={y}
                            x2={stemX}
                            y2={stemEndY}
                            stroke={color}
                            strokeWidth={1.6}
                          />
                        )}

                        {/* Flag for single unbeamed eighth note */}
                        {ev.duration === 'eighth' && !ev.beamGroup && (
                          <path
                            d={
                              dir === -1
                                ? `M ${stemX} ${stemEndY} C ${stemX + 8} ${stemEndY + 5}, ${stemX + 11} ${stemEndY + 13}, ${stemX + 6} ${stemEndY + 21}`
                                : `M ${stemX} ${stemEndY} C ${stemX + 8} ${stemEndY - 5}, ${stemX + 11} ${stemEndY - 13}, ${stemX + 6} ${stemEndY - 21}`
                            }
                            fill="none"
                            stroke={color}
                            strokeWidth={2.2}
                            strokeLinecap="round"
                          />
                        )}

                        {/* Notehead */}
                        {ev.duration === 'whole' ? (
                          <g>
                            <ellipse
                              cx={x}
                              cy={y}
                              rx={8.4}
                              ry={5.3}
                              fill="var(--cn-staff-paper)"
                              stroke={color}
                              strokeWidth={2.1}
                            />
                            <ellipse
                              cx={x}
                              cy={y}
                              rx={4.1}
                              ry={3.8}
                              transform={`rotate(24 ${x} ${y})`}
                              fill={color}
                              opacity={0.18}
                            />
                          </g>
                        ) : (
                          <ellipse
                            cx={x}
                            cy={y}
                            rx={6.8}
                            ry={4.7}
                            transform={`rotate(-18 ${x} ${y})`}
                            fill={isHollow ? 'var(--cn-staff-paper)' : color}
                            stroke={color}
                            strokeWidth={isHollow ? 2.1 : 1}
                          />
                        )}

                        {/* Augmentation dot */}
                        {isDotted && (
                          <circle cx={x + 11.5} cy={dotY} r={2.2} fill={color} />
                        )}

                        {/* Subtle hover ring for non-active notes */}
                        {!isActive && (
                          <circle
                            cx={x}
                            cy={y}
                            r={12}
                            fill="transparent"
                            className="group-hover:fill-[#1D4ED8]/10 transition-colors"
                          />
                        )}
                      </>
                    )}

                    {/* Below-staff stacked typographic guides */}
                    {!ev.isRest && (() => {
                      let ly = noteLabelStartY;
                      const rows: React.ReactNode[] = [];
                      if (settings.showNoteNames) {
                        rows.push(
                          <text
                            key="name"
                            x={x}
                            y={ly}
                            textAnchor="middle"
                            fontSize="11"
                            fontWeight={isActive || settings.colorNotes ? '700' : '500'}
                            fontFamily="IBM Plex Mono, monospace"
                            fill={
                              settings.colorNotes
                                ? color
                                : isActive
                                ? 'var(--cn-accent-2)'
                                : status === 'matched'
                                ? 'var(--cn-accent)'
                                : 'var(--cn-ink-muted)'
                            }
                          >
                            {formatWrittenNoteShort(ev.writtenNote)}
                          </text>
                        );
                        ly += 16;
                      }
                      if (settings.showSolfege) {
                        rows.push(
                          <text
                            key="solf"
                            x={x}
                            y={ly}
                            textAnchor="middle"
                            fontSize="11"
                            fontWeight={isActive || settings.colorNotes ? '600' : '500'}
                            fontFamily="Plus Jakarta Sans, sans-serif"
                            fill={
                              settings.colorNotes
                                ? color
                                : isActive
                                ? 'var(--cn-accent-2)'
                                : status === 'matched'
                                ? 'var(--cn-accent)'
                                : 'var(--cn-ink-subtle)'
                            }
                          >
                            {ev.solfege}
                          </text>
                        );
                        ly += 16;
                      }
                      if (settings.showLyrics && ev.lyric) {
                        rows.push(
                          <text
                            key="lyric"
                            x={x}
                            y={ly}
                            textAnchor="middle"
                            fontSize="12"
                            fontWeight={isActive ? '700' : '400'}
                            fontFamily="Fraunces, Georgia, serif"
                            fill={isActive ? 'var(--cn-note-ink)' : 'var(--cn-ink-2)'}
                          >
                            {ev.lyric}
                          </text>
                        );
                      }
                      return rows;
                    })()}
                  </g>
                );
              })}

              {/* Soft veil over measures outside the active loop (keeps notes clickable) */}
              {loopRange?.enabled &&
                sys.measures.map((mr) => {
                  const inLoop =
                    mr.measure >= loopRange.startMeasure &&
                    mr.measure <= loopRange.endMeasure;
                  if (inLoop) return null;
                  return (
                    <rect
                      key={`loop-dim-${mr.measure}`}
                      x={mr.xStart}
                      y={staffTopY - 24}
                      width={mr.xEnd - mr.xStart}
                      height={systemSvgHeight - (staffTopY - 24)}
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
                    key={`bar-select-${mr.measure}`}
                    data-loop-measure={mr.measure}
                    x={mr.xStart}
                    y={staffTopY - 24}
                    width={mr.xEnd - mr.xStart}
                    height={systemSvgHeight - (staffTopY - 24)}
                    fill="transparent"
                    onPointerDown={(e) => onMeasurePointerDown(mr.measure, e)}
                    className="cursor-crosshair hover:fill-[var(--cn-accent-2-soft)] transition-colors"
                  />
                ))}
            </svg>
            {showStackedTabs && (
              <div className="-mt-2 pb-2">
                <GuitarTabView
                  song={song}
                  currentIndex={currentIndex}
                  noteStatuses={noteStatuses}
                  feedback={feedback}
                  settings={settings}
                  detectedMidi={detectedMidi}
                  onSelectNote={onSelectNote}
                  onlySystemIndex={sys.systemIndex}
                  loopRange={loopRange}
                  loopSelectionPendingStart={loopSelectionPendingStart}
                  loopPreviewRange={loopPreviewRange}
                  isBarSelectMode={isBarSelectMode}
                  onMeasurePointerDown={onMeasurePointerDown}
                />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
