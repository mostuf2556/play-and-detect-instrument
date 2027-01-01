import React, { useEffect, useMemo, useRef } from 'react';
import {
  FeedbackState,
  GUITAR_STRINGS,
  LoopRange,
  MusicEvent,
  NoteStatus,
  PracticeSettings,
  Song,
  findGuitarPositionForMidi,
  getNoteColorByMidi,
} from '../types/music';

interface GuitarTabViewProps {
  song: Song;
  currentIndex: number;
  noteStatuses: Record<string, NoteStatus>;
  feedback: FeedbackState;
  settings: PracticeSettings;
  detectedMidi: number | null;
  onSelectNote: (index: number) => void;
  /** Render only a specific system index when stacked beneath the 5-line staff */
  onlySystemIndex?: number;
  loopRange?: LoopRange;
  loopSelectionPendingStart?: number | null;
  loopPreviewRange?: { startMeasure: number; endMeasure: number } | null;
  isBarSelectMode?: boolean;
  onMeasurePointerDown?: (measure: number, e: React.PointerEvent<SVGElement>) => void;
}

const STRING_GAP = 18;
const TAB_HEIGHT = STRING_GAP * 5; // 6 lines = 5 gaps = 90px
const VIEWBOX_WIDTH = 1040;
const SYSTEM_PADDING_LEFT = 22;
const SYSTEM_PADDING_RIGHT = 24;
const CLEF_AREA_WIDTH = 64;
const TIME_SIG_WIDTH = 34;

function formatWrittenNoteShort(writtenNote?: string): string {
  if (!writtenNote) return '';
  return writtenNote.replace(/\d+$/, '').replace('#', '♯').replace('b', '♭');
}

interface PositionedTabEvent {
  event: MusicEvent;
  index: number;
  x: number;
  y: number;
  stringIndex: number; // 0 = string 1 (high e), 5 = string 6 (low E)
}

interface TabMeasureRect {
  measure: number;
  xStart: number;
  xEnd: number;
}

interface TabSystemLayout {
  systemIndex: number;
  startMeasure: number;
  endMeasure: number;
  events: PositionedTabEvent[];
  barlinesX: number[];
  measures: TabMeasureRect[];
  isFirstSystem: boolean;
  isLastSystem: boolean;
}

export const GuitarTabView: React.FC<GuitarTabViewProps> = ({
  song,
  currentIndex,
  noteStatuses,
  feedback,
  settings,
  detectedMidi,
  onSelectNote,
  onlySystemIndex,
  loopRange,
  loopSelectionPendingStart = null,
  loopPreviewRange = null,
  isBarSelectMode = false,
  onMeasurePointerDown,
}) => {
  const activeSystemRef = useRef<HTMLDivElement | null>(null);
  const prevSystemIndexRef = useRef<number | null>(null);
  const isStacked = onlySystemIndex !== undefined;

  const tabTopY = isStacked ? 30 : 40;
  const labelStartY = tabTopY + TAB_HEIGHT + 24;
  let bottomCursorY = labelStartY;
  if (settings.showNoteNames && !isStacked) bottomCursorY += 16;
  if (settings.showSolfege && !isStacked) bottomCursorY += 16;
  if (settings.showLyrics && !isStacked) bottomCursorY += 18;
  const svgHeight = isStacked
    ? tabTopY + TAB_HEIGHT + 20
    : Math.max(tabTopY + TAB_HEIGHT + 34, bottomCursorY + 10);

  const systems = useMemo<TabSystemLayout[]>(() => {
    const perSystem = song.measuresPerSystem;
    const totalSystems = Math.ceil(song.totalMeasures / perSystem);
    const list: TabSystemLayout[] = [];
    const quarterBeatsPerMeasure =
      song.timeSignature.beatsPerMeasure * (4 / song.timeSignature.beatUnit);

    for (let s = 0; s < totalSystems; s++) {
      if (onlySystemIndex !== undefined && s !== onlySystemIndex) continue;

      const startMeasure = s * perSystem + 1;
      const endMeasure = Math.min(song.totalMeasures, (s + 1) * perSystem);
      const measureCount = endMeasure - startMeasure + 1;
      const isFirstSystem = s === 0;
      const isLastSystem = endMeasure === song.totalMeasures;

      const contentStartX =
        SYSTEM_PADDING_LEFT + CLEF_AREA_WIDTH + (isFirstSystem ? TIME_SIG_WIDTH : 8);
      const contentEndX = VIEWBOX_WIDTH - SYSTEM_PADDING_RIGHT;
      const measureWidth = (contentEndX - contentStartX) / measureCount;

      const events: PositionedTabEvent[] = [];
      const barlinesX: number[] = [];
      const measures: TabMeasureRect[] = [];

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

          const stringIndex = ev.string ? ev.string - 1 : 2;
          const y = tabTopY + stringIndex * STRING_GAP;

          events.push({ event: ev, index: idx, x, y, stringIndex });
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
  }, [song, tabTopY, onlySystemIndex]);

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
      !isStacked &&
      activeSystemRef.current
    ) {
      activeSystemRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
      });
    }
    prevSystemIndexRef.current = activeSystemIndex;
  }, [activeSystemIndex, isStacked, settings.autoScroll]);

  const isDarkTheme = settings.theme !== 'light';

  const getEventColor = (ev: MusicEvent, idx: number, status: NoteStatus): string => {
    if (ev.isRest) return 'var(--cn-ink-subtle)';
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

  const wrongDetectedPos =
    feedback.kind === 'wrong-note' && detectedMidi !== null
      ? findGuitarPositionForMidi(detectedMidi)
      : null;

  return (
    <div className={isStacked ? 'w-full' : 'w-full space-y-5'}>
      {systems.map((sys) => {
        const isActiveSystem = sys.systemIndex === activeSystemIndex;
        const badgeBg = isActiveSystem ? 'var(--cn-surface-soft)' : 'var(--cn-staff-paper)';

        return (
          <div
            key={sys.systemIndex}
            ref={!isStacked && isActiveSystem ? activeSystemRef : null}
            className={`relative rounded-xl transition-colors duration-200 ${
              isStacked ? '' : isActiveSystem ? 'bg-[var(--cn-surface-soft)]' : 'bg-[var(--cn-surface)]'
            }`}
          >
            <svg
              viewBox={`0 0 ${VIEWBOX_WIDTH} ${svgHeight}`}
              className="w-full h-auto block select-none overflow-visible"
              role="img"
              aria-label={`Guitar tablature measures ${sys.startMeasure} to ${sys.endMeasure}`}
            >
              {/* Loop range highlight behind tab frets */}
              {loopRange?.enabled &&
                sys.measures.map((mr) => {
                  const inLoop =
                    mr.measure >= loopRange.startMeasure &&
                    mr.measure <= loopRange.endMeasure;
                  if (!inLoop) return null;
                  const isLoopStart = mr.measure === loopRange.startMeasure;
                  const isLoopEnd = mr.measure === loopRange.endMeasure;
                  return (
                    <g key={`tab-loop-${mr.measure}`}>
                      <rect
                        x={mr.xStart}
                        y={tabTopY - 12}
                        width={mr.xEnd - mr.xStart}
                        height={TAB_HEIGHT + 24}
                        fill="var(--cn-accent-soft)"
                      />
                      {!isStacked && (
                        <line
                          x1={mr.xStart}
                          y1={tabTopY - 12}
                          x2={mr.xEnd}
                          y2={tabTopY - 12}
                          stroke="var(--cn-accent)"
                          strokeWidth={2}
                        />
                      )}
                      {isLoopStart && (
                        <line
                          x1={mr.xStart}
                          y1={tabTopY - 12}
                          x2={mr.xStart}
                          y2={tabTopY + TAB_HEIGHT}
                          stroke="var(--cn-accent)"
                          strokeWidth={2.6}
                        />
                      )}
                      {isLoopEnd && (
                        <line
                          x1={mr.xEnd}
                          y1={tabTopY - 12}
                          x2={mr.xEnd}
                          y2={tabTopY + TAB_HEIGHT}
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
                  <rect
                    key={`tab-loop-pick-${mr.measure}`}
                    x={mr.xStart}
                    y={tabTopY - 14}
                    width={mr.xEnd - mr.xStart}
                    height={TAB_HEIGHT + 28}
                    fill="var(--cn-accent-2-soft)"
                    stroke="var(--cn-accent-2)"
                    strokeWidth={1.6}
                    strokeDasharray="4 3"
                    rx={4}
                    style={{ pointerEvents: 'none' }}
                  />
                );
              })}

              {/* Measure labels (shown in standalone tab mode) */}
              {!isStacked &&
                sys.measures.map((mr, i) => {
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
                  const labelY = tabTopY - 15;
                  const isHighlighted = isPendingStart || inPreview;
                  return (
                    <g
                      key={`tab-mnum-${mr.measure}`}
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
                        y={labelY - 12}
                        width={42}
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

              {/* Stacked subtle label */}
              {isStacked && (
                <text
                  x={SYSTEM_PADDING_LEFT}
                  y={tabTopY - 10}
                  fill="var(--cn-ink-subtle)"
                  fontSize="10"
                  fontWeight="600"
                  fontFamily="IBM Plex Mono, monospace"
                  letterSpacing="0.06em"
                >
                  TAB
                </text>
              )}

              {/* 6 horizontal guitar tab string lines */}
              {GUITAR_STRINGS.map((str, i) => {
                const y = tabTopY + i * STRING_GAP;
                return (
                  <g key={str.stringNumber}>
                    <line
                      x1={SYSTEM_PADDING_LEFT}
                      y1={y}
                      x2={VIEWBOX_WIDTH - SYSTEM_PADDING_RIGHT}
                      y2={y}
                      stroke={i >= 3 ? 'var(--cn-ink-subtle)' : 'var(--cn-staff-line)'}
                      strokeWidth={0.9 + i * 0.14}
                    />
                    {/* String tuning name on the left edge */}
                    <text
                      x={SYSTEM_PADDING_LEFT + 11}
                      y={y + 3.5}
                      fontSize="10"
                      fontFamily="IBM Plex Mono, monospace"
                      fill="var(--cn-ink-subtle)"
                      fontWeight="500"
                    >
                      {str.name}
                    </text>
                  </g>
                );
              })}

              {/* Vertical TAB header label */}
              <g
                fill="var(--cn-note-ink)"
                fontFamily="IBM Plex Mono, monospace"
                fontWeight="700"
                fontSize="15"
                textAnchor="middle"
              >
                <text x={SYSTEM_PADDING_LEFT + 44} y={tabTopY + TAB_HEIGHT * 0.27}>
                  T
                </text>
                <text x={SYSTEM_PADDING_LEFT + 44} y={tabTopY + TAB_HEIGHT * 0.56}>
                  A
                </text>
                <text x={SYSTEM_PADDING_LEFT + 44} y={tabTopY + TAB_HEIGHT * 0.85}>
                  B
                </text>
              </g>

              {/* Left starting barline */}
              <line
                x1={SYSTEM_PADDING_LEFT}
                y1={tabTopY}
                x2={SYSTEM_PADDING_LEFT}
                y2={tabTopY + TAB_HEIGHT}
                stroke="var(--cn-ink-2)"
                strokeWidth={1.5}
              />

              {/* Time signature on first system (standalone only) */}
              {!isStacked && sys.isFirstSystem && (
                <g
                  fill="var(--cn-note-ink)"
                  fontFamily="Fraunces, Georgia, serif"
                  fontWeight="700"
                  textAnchor="middle"
                >
                  <text
                    x={SYSTEM_PADDING_LEFT + CLEF_AREA_WIDTH + 6}
                    y={tabTopY + TAB_HEIGHT * 0.42}
                    fontSize="24"
                  >
                    {song.timeSignature.beatsPerMeasure}
                  </text>
                  <text
                    x={SYSTEM_PADDING_LEFT + CLEF_AREA_WIDTH + 6}
                    y={tabTopY + TAB_HEIGHT * 0.82}
                    fontSize="24"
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
                        y1={tabTopY}
                        x2={bx - 5}
                        y2={tabTopY + TAB_HEIGHT}
                        stroke="var(--cn-ink-2)"
                        strokeWidth={1.15}
                      />
                      <line
                        x1={bx}
                        y1={tabTopY}
                        x2={bx}
                        y2={tabTopY + TAB_HEIGHT}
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
                    y1={tabTopY}
                    x2={bx}
                    y2={tabTopY + TAB_HEIGHT}
                    stroke="var(--cn-staff-line)"
                    strokeWidth={1.15}
                  />
                );
              })}

              {/* Play cursor highlight column behind active tab note */}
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
                  <g key={`tab-cursor-${pe.event.id}`}>
                    <rect
                      x={pe.x - 19}
                      y={tabTopY - 18}
                      width={38}
                      height={svgHeight - (tabTopY - 18) - 4}
                      rx={8}
                      fill={cursorFill}
                    />
                    <line
                      x1={pe.x}
                      y1={tabTopY - 12}
                      x2={pe.x}
                      y2={tabTopY + TAB_HEIGHT + 10}
                      stroke={cursorStroke}
                      strokeWidth={1.8}
                      strokeDasharray={feedback.kind === 'wrong-note' ? '3 2' : undefined}
                      opacity={0.75}
                    />
                    {!isStacked && (
                      <polygon
                        points={`${pe.x},${tabTopY - 8} ${pe.x - 6},${tabTopY - 18} ${pe.x + 6},${tabTopY - 18}`}
                        fill={cursorStroke}
                      />
                    )}
                    {holdProgress > 0 && !isStacked && (
                      <g>
                        <rect
                          x={pe.x - 16}
                          y={tabTopY - 26}
                          width={32}
                          height={4}
                          rx={2}
                          fill="var(--cn-border-strong)"
                        />
                        <rect
                          x={pe.x - 16}
                          y={tabTopY - 26}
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

              {/* Ghost wrong detected fret marker on the tab */}
              {wrongDetectedPos &&
                sys.events.map((pe) => {
                  if (pe.index !== currentIndex) return null;
                  const gx = pe.x + 22;
                  const gy = tabTopY + (wrongDetectedPos.string - 1) * STRING_GAP;
                  return (
                    <g key={`wrong-tab-${pe.event.id}`}>
                      <rect
                        x={gx - 9}
                        y={gy - 8.5}
                        width={18}
                        height={17}
                        rx={4}
                        fill="var(--cn-danger-soft)"
                        stroke="var(--cn-danger)"
                        strokeWidth={1.4}
                        strokeDasharray="2 1.5"
                      />
                      <text
                        x={gx}
                        y={gy + 4}
                        textAnchor="middle"
                        fontSize="11"
                        fontWeight="700"
                        fontFamily="IBM Plex Mono, monospace"
                        fill="var(--cn-danger)"
                      >
                        {wrongDetectedPos.fret}
                      </text>
                    </g>
                  );
                })}

              {/* Tab fret numbers, duration markers, finger hints & labels */}
              {sys.events.map((pe) => {
                const { event: ev, index, x, y } = pe;
                const status = noteStatuses[ev.id] ?? 'pending';
                const color = getEventColor(ev, index, status);
                const isActive = index === currentIndex && feedback.kind !== 'complete';

                return (
                  <g
                    key={ev.id}
                    onClick={() => !ev.isRest && onSelectNote(index)}
                    className={ev.isRest ? '' : 'cursor-pointer group'}
                  >
                    {!ev.isRest && (
                      <rect
                        x={x - 16}
                        y={tabTopY - 12}
                        width={32}
                        height={TAB_HEIGHT + 34}
                        fill="transparent"
                      />
                    )}

                    {/* Subtle rhythm duration underline for whole/half notes */}
                    {!ev.isRest && (ev.duration === 'whole' || ev.duration === 'half') && (
                      <line
                        x1={x}
                        y1={tabTopY + TAB_HEIGHT + 4}
                        x2={x}
                        y2={tabTopY + TAB_HEIGHT + (ev.duration === 'whole' ? 12 : 9)}
                        stroke={color}
                        strokeWidth={ev.duration === 'whole' ? 2.6 : 1.6}
                        strokeLinecap="round"
                      />
                    )}

                    {!ev.isRest && ev.duration === 'dotted-quarter' && (
                      <circle
                        cx={x + 12}
                        cy={y + 4}
                        r={1.8}
                        fill={color}
                      />
                    )}

                    {/* Matched checkmark above active tab note */}
                    {status === 'matched' && !ev.isRest && !isActive && !isStacked && (
                      <text
                        x={x}
                        y={tabTopY - 8}
                        textAnchor="middle"
                        fontSize="10.5"
                        fontWeight="700"
                        fill="var(--cn-accent)"
                      >
                        ✓
                      </text>
                    )}

                    {/* Rest marker */}
                    {ev.isRest && (
                      <text
                        x={x}
                        y={tabTopY + TAB_HEIGHT * 0.56}
                        textAnchor="middle"
                        fontSize="12"
                        fontFamily="IBM Plex Mono, monospace"
                        fill="var(--cn-ink-subtle)"
                      >
                        —
                      </text>
                    )}

                    {/* Fret number badge covering string line cleanly */}
                    {!ev.isRest && (
                      <g>
                        <rect
                          x={x - 10}
                          y={y - 9}
                          width={20}
                          height={18}
                          rx={4}
                          fill={
                            isActive
                              ? color
                              : settings.colorNotes && status !== 'skipped'
                              ? 'var(--cn-staff-paper)'
                              : status === 'matched'
                              ? 'var(--cn-accent-soft)'
                              : badgeBg
                          }
                          stroke={
                            isActive
                              ? color
                              : settings.colorNotes && status !== 'skipped'
                              ? color
                              : status === 'matched'
                              ? 'var(--cn-accent)'
                              : 'none'
                          }
                          strokeWidth={isActive ? 1.2 : settings.colorNotes ? 1.15 : 0.8}
                          className={!isActive ? 'group-hover:stroke-[var(--cn-accent-2)]' : ''}
                        />
                        <text
                          x={x}
                          y={y + 4.5}
                          textAnchor="middle"
                          fontSize="13.5"
                          fontWeight="700"
                          fontFamily="IBM Plex Mono, monospace"
                          fill={isActive ? '#FFFFFF' : color}
                        >
                          {ev.fret}
                        </text>

                        {/* Left-hand finger hint subtly right/above fret when enabled */}
                        {settings.showStringHints && ev.fret !== 0 && ev.finger !== undefined && (
                          <text
                            x={x + 12.5}
                            y={y - 5}
                            fontSize="8.5"
                            fontFamily="IBM Plex Mono, monospace"
                            fill="var(--cn-ink-subtle)"
                          >
                            f{ev.finger}
                          </text>
                        )}
                      </g>
                    )}

                    {/* Below-tab labels in standalone tab mode */}
                    {!isStacked && !ev.isRest && (() => {
                      let ly = labelStartY;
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

              {/* Soft veil over measures outside the active loop (keeps frets clickable) */}
              {loopRange?.enabled &&
                sys.measures.map((mr) => {
                  const inLoop =
                    mr.measure >= loopRange.startMeasure &&
                    mr.measure <= loopRange.endMeasure;
                  if (inLoop) return null;
                  return (
                    <rect
                      key={`tab-loop-dim-${mr.measure}`}
                      x={mr.xStart}
                      y={tabTopY - 14}
                      width={mr.xEnd - mr.xStart}
                      height={svgHeight - (tabTopY - 14)}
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
                    key={`tab-bar-select-${mr.measure}`}
                    data-loop-measure={mr.measure}
                    x={mr.xStart}
                    y={tabTopY - 14}
                    width={mr.xEnd - mr.xStart}
                    height={svgHeight - (tabTopY - 14)}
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
