import React, { useEffect, useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Maximize2, Minimize2 } from 'lucide-react';
import {
  FINGER_NAMES,
  GUITAR_STRINGS,
  MusicEvent,
  findGuitarPositionForMidi,
  midiToNoteLabel,
} from '../types/music';

interface GuitarFretboardProps {
  targetNote: MusicEvent | null;
  detectedMidi: number | null;
  isWrongNote: boolean;
  onPluckPosition: (soundingMidi: number, stringNumber: number, fret: number) => void;
  scale: number;
  onScaleChange: (scale: number) => void;
  isPopup?: boolean;
  onTogglePopup?: () => void;
  events?: MusicEvent[];
  currentIndex?: number;
  onSelectNote?: (index: number) => void;
}

interface LyricToken {
  eventIndex: number;
  measure: number;
  text: string;
}

const FRET_COUNT = 5;
const SVG_W = 860;
const SVG_H = 228;
const NUT_X = 112;
const BOARD_END_X = 815;
const BOARD_WIDTH = BOARD_END_X - NUT_X;
const FRET_WIDTH = BOARD_WIDTH / FRET_COUNT;
const TOP_STRING_Y = 38;
const STRING_GAP = 30;
const BOTTOM_STRING_Y = TOP_STRING_Y + STRING_GAP * 5;

const SIZE_PRESETS: Array<{ label: string; value: number }> = [
  { label: 'S', value: 0.65 },
  { label: 'M', value: 0.85 },
  { label: 'L', value: 1.0 },
  { label: 'XL', value: 1.25 },
];

export const GuitarFretboard: React.FC<GuitarFretboardProps> = ({
  targetNote,
  detectedMidi,
  isWrongNote,
  onPluckPosition,
  scale,
  onScaleChange,
  isPopup = false,
  onTogglePopup,
  events,
  currentIndex,
  onSelectNote,
}) => {
  const [folded, setFolded] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return window.localStorage.getItem('corda-note-guitar-folded-v1') === '1';
    } catch {
      return false;
    }
  });
  useEffect(() => {
    try {
      window.localStorage.setItem('corda-note-guitar-folded-v1', folded ? '1' : '0');
    } catch {
      // ignore storage errors
    }
  }, [folded]);

  const detectedPos =
    isWrongNote && detectedMidi !== null ? findGuitarPositionForMidi(detectedMidi) : null;

  const fretCenterX = (fret: number) => {
    if (fret === 0) return NUT_X - 28;
    return NUT_X + (fret - 0.5) * FRET_WIDTH;
  };

  const minScale = isPopup ? 0.4 : 0.55;
  const clampedScale = Math.max(minScale, Math.min(1.4, scale));

  const lyricWindow = useMemo(() => {
    if (!isPopup || !events || events.length === 0) return null;
    const tokens: LyricToken[] = [];
    events.forEach((ev, idx) => {
      const trimmed = ev.lyric?.trim();
      if (trimmed) {
        tokens.push({ eventIndex: idx, measure: ev.measure, text: trimmed });
      }
    });
    if (tokens.length === 0) return null;

    const activeIdx = typeof currentIndex === 'number' ? currentIndex : 0;
    const exactTokenPos = tokens.findIndex((t) => t.eventIndex === activeIdx);

    if (exactTokenPos >= 0) {
      const prevStart = Math.max(0, exactTokenPos - 4);
      const nextEnd = Math.min(tokens.length, exactTokenPos + 5);
      return {
        prev: tokens.slice(prevStart, exactTokenPos),
        current: tokens[exactTokenPos],
        next: tokens.slice(exactTokenPos + 1, nextEnd),
        hasEarlier: prevStart > 0,
        hasLater: nextEnd < tokens.length,
      };
    }

    let lastBeforePos = -1;
    for (let i = 0; i < tokens.length; i++) {
      if (tokens[i].eventIndex < activeIdx) lastBeforePos = i;
      else break;
    }
    const activeEv = events[activeIdx];
    const isMelismaInSameBar =
      lastBeforePos >= 0 &&
      activeEv &&
      !activeEv.isRest &&
      tokens[lastBeforePos].measure === activeEv.measure;

    if (isMelismaInSameBar) {
      const prevStart = Math.max(0, lastBeforePos - 4);
      const nextEnd = Math.min(tokens.length, lastBeforePos + 5);
      return {
        prev: tokens.slice(prevStart, lastBeforePos),
        current: tokens[lastBeforePos],
        next: tokens.slice(lastBeforePos + 1, nextEnd),
        hasEarlier: prevStart > 0,
        hasLater: nextEnd < tokens.length,
      };
    }

    const firstAfterPos = lastBeforePos + 1;
    const prevStart = Math.max(0, lastBeforePos - 2);
    const nextEnd = Math.min(tokens.length, firstAfterPos + 4);
    return {
      prev: lastBeforePos >= 0 ? tokens.slice(prevStart, lastBeforePos + 1) : [],
      current: null,
      next: tokens.slice(firstAfterPos, nextEnd),
      hasEarlier: prevStart > 0,
      hasLater: nextEnd < tokens.length,
    };
  }, [isPopup, events, currentIndex]);

  return (
    <div className="w-full">
      <div className="flex flex-wrap items-center justify-between gap-2.5 mb-2.5">
        <div className="min-w-0 flex-1">
          {!isPopup && (
            <>
              <h2 className="font-serif text-xl font-semibold text-[var(--cn-ink)] tracking-tight">
                Classical Guitar Fingerboard
              </h2>
              <p className="text-sm text-[var(--cn-ink-muted)] mt-0.5">
                First position (frets 0–5) · Click any string or fret to hear and test a note
              </p>
            </>
          )}
          {isPopup && (
            <div className="h-5 flex items-center gap-x-2 text-xs text-[var(--cn-ink)] whitespace-nowrap overflow-hidden tabular-nums">
              {targetNote && !targetNote.isRest ? (
                <>
                  <span className="font-semibold shrink-0">
                    {targetNote.writtenNote?.replace('#', '♯')} ({targetNote.solfege})
                  </span>
                  <span aria-hidden="true" className="text-[var(--cn-ink-subtle)] shrink-0">·</span>
                  {targetNote.string !== undefined && targetNote.fret !== undefined ? (
                    <>
                      <span className="shrink-0">
                        S{targetNote.string} ({GUITAR_STRINGS.find((s) => s.stringNumber === targetNote.string)?.name})
                      </span>
                      <span aria-hidden="true" className="text-[var(--cn-ink-subtle)] shrink-0">·</span>
                      <span className="shrink-0">
                        {targetNote.fret === 0 ? 'Open' : `Fret ${targetNote.fret}`}
                      </span>
                      <span aria-hidden="true" className="text-[var(--cn-ink-subtle)] shrink-0">·</span>
                      <span className="text-[var(--cn-accent)] font-medium truncate">
                        {FINGER_NAMES[targetNote.finger ?? 0]}
                      </span>
                    </>
                  ) : (
                    <span className="text-[var(--cn-ink-muted)] truncate">Outside guitar range</span>
                  )}
                </>
              ) : (
                <span className="text-[var(--cn-ink-subtle)]">Rest</span>
              )}
            </div>
          )}
        </div>

        {/* Size & Popup controls */}
        <div className="flex flex-wrap items-center gap-2.5">
          {(isPopup || !folded) && (
          <div className="flex items-center gap-2">
            <div className="inline-flex items-center p-0.5 bg-[var(--cn-surface-well)] rounded-md">
              {SIZE_PRESETS.map((preset) => {
                const active = Math.abs(clampedScale - preset.value) < 0.04;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => onScaleChange(preset.value)}
                    className={`px-2 py-1 text-[11px] font-semibold rounded transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-[var(--cn-surface)] text-[var(--cn-ink)] shadow-sm'
                        : 'text-[var(--cn-ink-muted)] hover:text-[var(--cn-ink)]'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
            <label
              className={`${
                isPopup ? 'flex' : 'hidden sm:flex'
              } items-center gap-1.5 text-[11px] text-[var(--cn-ink-muted)]`}
            >
              <input
                type="range"
                min={minScale}
                max={1.4}
                step={0.05}
                value={clampedScale}
                onChange={(e) => onScaleChange(Number(e.target.value))}
                aria-label="Fingerboard size"
                className={`studio-slider ${isPopup ? 'w-16' : 'w-20'}`}
              />
              <span className="font-mono tabular-nums w-9 text-right text-[var(--cn-ink)]">
                {Math.round(clampedScale * 100)}%
              </span>
            </label>
          </div>
          )}

          {!isPopup && (
            <button
              type="button"
              onClick={() => setFolded((f) => !f)}
              aria-expanded={!folded}
              title={folded ? 'Expand fingerboard' : 'Minimize fingerboard'}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-[var(--cn-border-strong)] bg-[var(--cn-surface-soft)] text-[var(--cn-ink)] hover:bg-[var(--cn-surface-well)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {folded ? 'Unfold' : 'Fold'}
              {folded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
            </button>
          )}

          {onTogglePopup && (
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                onTogglePopup();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink)] hover:bg-[var(--cn-surface-muted)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isPopup ? (
                <>
                  <Minimize2 className="w-3.5 h-3.5" />
                  Dock
                </>
              ) : (
                <>
                  <Maximize2 className="w-3.5 h-3.5" />
                  Pop out
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Popup lyrics strip: prev closest · highlighted current · next closest */}
      {isPopup && lyricWindow && (
        <div
          className="mb-2.5 px-3 h-10 rounded-xl border border-[var(--cn-border)] bg-[var(--cn-surface-soft)] flex items-center gap-x-1.5 text-sm leading-none whitespace-nowrap overflow-x-auto overflow-y-hidden"
          aria-label="Current and surrounding lyrics"
        >
          <span className="text-[11px] font-medium text-[var(--cn-ink-subtle)] mr-1 shrink-0">
            Lyrics
          </span>
          {lyricWindow.hasEarlier && (
            <span className="font-serif text-xs text-[var(--cn-ink-subtle)] select-none">…</span>
          )}
          {lyricWindow.prev.map((tok) => (
            <button
              key={`prev-lyr-${tok.eventIndex}`}
              type="button"
              onClick={() => onSelectNote?.(tok.eventIndex)}
              title={`Jump to m.${tok.measure}`}
              className={`font-serif text-[var(--cn-ink-subtle)] transition-colors ${
                onSelectNote ? 'hover:text-[var(--cn-ink)] cursor-pointer' : 'cursor-default'
              }`}
            >
              {tok.text}
            </button>
          ))}
          {lyricWindow.current ? (
            <button
              key={`cur-lyr-${lyricWindow.current.eventIndex}`}
              type="button"
              onClick={() => onSelectNote?.(lyricWindow.current!.eventIndex)}
              className="font-serif font-bold text-[var(--cn-accent)] bg-[var(--cn-accent-soft)] border border-[var(--cn-accent)]/40 px-2 py-0.5 rounded-md shadow-2xs transition-colors cursor-pointer"
              aria-current="true"
            >
              {lyricWindow.current.text}
            </button>
          ) : (
            <span
              className="font-mono text-xs text-[var(--cn-accent)] bg-[var(--cn-accent-soft)] border border-[var(--cn-accent)]/30 px-1.5 py-0.5 rounded"
              aria-label="Instrumental beat or rest"
            >
              ♪
            </span>
          )}
          {lyricWindow.next.map((tok) => (
            <button
              key={`next-lyr-${tok.eventIndex}`}
              type="button"
              onClick={() => onSelectNote?.(tok.eventIndex)}
              title={`Jump to m.${tok.measure}`}
              className={`font-serif text-[var(--cn-ink-2)] font-medium transition-colors ${
                onSelectNote ? 'hover:text-[var(--cn-accent)] cursor-pointer' : 'cursor-default'
              }`}
            >
              {tok.text}
            </button>
          ))}
          {lyricWindow.hasLater && (
            <span className="font-serif text-xs text-[var(--cn-ink-subtle)] select-none">…</span>
          )}
        </div>
      )}

      {!isPopup && (
        <div className="h-6 flex items-center gap-x-2 sm:gap-x-3 text-xs sm:text-sm text-[var(--cn-ink)] mb-1.5 sm:mb-3 whitespace-nowrap overflow-hidden tabular-nums">
          <span className="font-mono text-[10px] sm:text-xs uppercase tracking-wide text-[var(--cn-ink-muted)] shrink-0">
            Target
          </span>
          {targetNote && !targetNote.isRest ? (
            targetNote.string !== undefined && targetNote.fret !== undefined ? (
              <>
                <span className="font-semibold shrink-0">
                  S{targetNote.string} ({GUITAR_STRINGS.find((s) => s.stringNumber === targetNote.string)?.name})
                </span>
                <span aria-hidden="true" className="text-[var(--cn-ink-subtle)] shrink-0">·</span>
                <span className="font-semibold shrink-0">
                  {targetNote.fret === 0 ? 'Open' : `Fret ${targetNote.fret}`}
                </span>
                <span aria-hidden="true" className="text-[var(--cn-ink-subtle)] shrink-0">·</span>
                <span className="text-[var(--cn-accent)] font-medium truncate">
                  {FINGER_NAMES[targetNote.finger ?? 0]}
                </span>
              </>
            ) : (
              <span className="text-[var(--cn-ink-muted)] truncate">Outside guitar range (shift octave)</span>
            )
          ) : (
            <span className="text-[var(--cn-ink-subtle)]">Rest</span>
          )}
        </div>
      )}

      {(isPopup || !folded) && (
      <>
      <div className={`w-full ${isPopup ? 'overflow-hidden' : 'overflow-x-auto'} pb-0.5 sm:pb-1`}>
        <svg
          viewBox={`0 0 ${SVG_W} ${SVG_H}`}
          style={{
            width: isPopup ? '100%' : `${Math.round(clampedScale * 100)}%`,
            maxWidth: isPopup ? '100%' : undefined,
          }}
          className={`h-auto block select-none transition-[width] duration-100 ${
            isPopup ? '' : 'min-w-0 sm:min-w-[460px]'
          }`}
          role="img"
          aria-label="Interactive classical guitar fretboard"
        >
          {/* Rosewood fingerboard slab */}
          <rect
            x={NUT_X}
            y={TOP_STRING_Y - 16}
            width={BOARD_WIDTH}
            height={BOTTOM_STRING_Y - TOP_STRING_Y + 32}
            rx={6}
            fill="#32231B"
          />

          {/* Subtle inlaid position markers on frets 3 and 5 */}
          {[3, 5].map((fret) => (
            <circle
              key={`inlay-${fret}`}
              cx={NUT_X + (fret - 0.5) * FRET_WIDTH}
              cy={(TOP_STRING_Y + BOTTOM_STRING_Y) / 2}
              r={7}
              fill="#E5E0D5"
              opacity={0.22}
            />
          ))}

          {/* Ivory nut */}
          <rect
            x={NUT_X - 7}
            y={TOP_STRING_Y - 17}
            width={8}
            height={BOTTOM_STRING_Y - TOP_STRING_Y + 34}
            rx={2}
            fill="#F4EFE6"
            stroke="#C7BEB0"
            strokeWidth={1}
          />

          {/* Nickel fret wires */}
          {Array.from({ length: FRET_COUNT }, (_, i) => {
            const fretNum = i + 1;
            const x = NUT_X + fretNum * FRET_WIDTH;
            return (
              <g key={`fret-${fretNum}`}>
                <line
                  x1={x}
                  y1={TOP_STRING_Y - 16}
                  x2={x}
                  y2={BOTTOM_STRING_Y + 16}
                  stroke="#B8B2A7"
                  strokeWidth={2.5}
                />
                <text
                  x={NUT_X + (fretNum - 0.5) * FRET_WIDTH}
                  y={BOTTOM_STRING_Y + 36}
                  textAnchor="middle"
                  fontSize="12"
                  fontFamily="IBM Plex Mono, monospace"
                  fill="var(--cn-ink-muted)"
                >
                  Fret {fretNum}
                </text>
              </g>
            );
          })}

          <text
            x={fretCenterX(0)}
            y={BOTTOM_STRING_Y + 36}
            textAnchor="middle"
            fontSize="12"
            fontFamily="IBM Plex Mono, monospace"
            fill="var(--cn-ink-muted)"
          >
            Open
          </text>

          {/* 6 Classical Guitar Strings */}
          {GUITAR_STRINGS.map((str, rowIdx) => {
            const y = TOP_STRING_Y + rowIdx * STRING_GAP;
            const isTargetString = targetNote?.string === str.stringNumber;
            return (
              <g key={str.stringNumber}>
                {/* String number & open note name */}
                <text
                  x={28}
                  y={y + 4.5}
                  fontSize="12"
                  fontFamily="IBM Plex Mono, monospace"
                  fill={isTargetString ? 'var(--cn-accent)' : 'var(--cn-ink-subtle)'}
                  fontWeight={isTargetString ? '700' : '400'}
                >
                  {str.stringNumber}
                </text>
                <text
                  x={52}
                  y={y + 4.5}
                  fontSize="13"
                  fontFamily="Fraunces, Georgia, serif"
                  fontWeight={isTargetString ? '700' : '600'}
                  fill={isTargetString ? 'var(--cn-accent)' : 'var(--cn-ink)'}
                >
                  {str.name}
                </text>

                {/* String line */}
                <line
                  x1={NUT_X - 38}
                  y1={y}
                  x2={BOARD_END_X}
                  y2={y}
                  stroke={str.isWound ? '#D6C7B2' : '#ECE7DE'}
                  strokeWidth={str.thickness}
                  opacity={isTargetString ? 1 : 0.85}
                />

                {/* Clickable fret cells */}
                {Array.from({ length: FRET_COUNT + 1 }, (_, fret) => {
                  const cx = fretCenterX(fret);
                  const soundingMidi = str.openMidi + fret;
                  const isTarget =
                    targetNote &&
                    !targetNote.isRest &&
                    targetNote.string === str.stringNumber &&
                    targetNote.fret === fret;
                  const isDetectedWrong =
                    detectedPos !== null &&
                    detectedPos.string === str.stringNumber &&
                    detectedPos.fret === fret &&
                    !isTarget;

                  const cellW = fret === 0 ? 44 : FRET_WIDTH;
                  const cellX = fret === 0 ? NUT_X - 50 : NUT_X + (fret - 1) * FRET_WIDTH;

                  return (
                    <g
                      key={`cell-${str.stringNumber}-${fret}`}
                      onClick={() => onPluckPosition(soundingMidi, str.stringNumber, fret)}
                      className="cursor-pointer group"
                    >
                      <rect
                        x={cellX}
                        y={y - STRING_GAP / 2}
                        width={cellW}
                        height={STRING_GAP}
                        fill="transparent"
                      />

                      {/* Hover guide */}
                      {!isTarget && !isDetectedWrong && (
                        <circle
                          cx={cx}
                          cy={y}
                          r={10}
                          fill="#FFFFFF"
                          opacity={0}
                          className="group-hover:opacity-25 transition-opacity"
                        />
                      )}

                      {/* Detected wrong note indicator */}
                      {isDetectedWrong && (
                        <g>
                          <circle
                            cx={cx}
                            cy={y}
                            r={12.5}
                            fill="#B91C1C"
                            fillOpacity={0.28}
                            stroke="#DC2626"
                            strokeWidth={2}
                            strokeDasharray="3 2"
                          />
                          <text
                            x={cx}
                            y={y + 4}
                            textAnchor="middle"
                            fontSize="9.5"
                            fontWeight="700"
                            fontFamily="IBM Plex Mono, monospace"
                            fill={fret === 0 ? '#991B1B' : '#FEF2F2'}
                          >
                            {midiToNoteLabel(soundingMidi).replace(/\d+$/, '')}
                          </text>
                        </g>
                      )}

                      {/* Target note marker */}
                      {isTarget && (
                        <g>
                          {fret === 0 ? (
                            <>
                              <circle
                                cx={cx}
                                cy={y}
                                r={12.5}
                                fill="#0F6B4E"
                                stroke="#FFFFFF"
                                strokeWidth={2.2}
                              />
                              <text
                                x={cx}
                                y={y + 4}
                                textAnchor="middle"
                                fontSize="11.5"
                                fontWeight="700"
                                fontFamily="IBM Plex Mono, monospace"
                                fill="#FFFFFF"
                              >
                                O
                              </text>
                            </>
                          ) : (
                            <>
                              <circle
                                cx={cx}
                                cy={y}
                                r={13.5}
                                fill="#0F6B4E"
                                stroke="#FFFFFF"
                                strokeWidth={2.2}
                              />
                              <text
                                x={cx}
                                y={y + 4.5}
                                textAnchor="middle"
                                fontSize="12"
                                fontWeight="700"
                                fontFamily="IBM Plex Mono, monospace"
                                fill="#FFFFFF"
                              >
                                {targetNote.finger ?? fret}
                              </text>
                            </>
                          )}
                        </g>
                      )}
                    </g>
                  );
                })}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Concise legend with explicit text labels */}
      <div className="mt-2.5 min-h-[20px] flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-[var(--cn-ink-muted)]">
        <span className="whitespace-nowrap">
          <span className="inline-block w-2.5 h-2.5 rounded-full bg-[var(--cn-accent)] mr-1.5 align-middle" />
          Target fret (number = finger, O = open)
        </span>
        <span
          className={`whitespace-nowrap transition-opacity ${
            isWrongNote && detectedPos ? 'opacity-100' : 'opacity-0 pointer-events-none select-none'
          }`}
          aria-hidden={!(isWrongNote && detectedPos)}
        >
          <span className="inline-block w-2.5 h-2.5 rounded-full border border-[var(--cn-danger)] bg-[var(--cn-danger-soft)] mr-1.5 align-middle" />
          Detected: {midiToNoteLabel(detectedMidi ?? 48)}
        </span>
      </div>
      </>
      )}
    </div>
  );
};
