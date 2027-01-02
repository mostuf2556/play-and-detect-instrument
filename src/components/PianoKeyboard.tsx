import React, { useEffect, useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Maximize2, Minimize2 } from 'lucide-react';
import { formatShortNoteName, isBlackKey } from '../music/pianoHarmony';
import { PianoHandPractice, midiToNoteLabel } from '../types/music';

interface PianoKeyboardProps {
  /** Active right-hand melody MIDI (emerald highlight) */
  rightHandMidi: number | null;
  rightHandFinger?: number;
  /** Active left-hand voicing MIDIs (cobalt highlight) */
  leftHandMidis: number[];
  leftHandFingers?: number[];
  /** Currently pressed/previewed custom note MIDI */
  pressedMidi?: number | null;
  /** Currently matched/ringing chord MIDIs (live mic or key latch) */
  matchedMidis?: number[];
  /** Wrong detected pitch from microphone */
  detectedMidi: number | null;
  isWrongNote: boolean;
  handPractice: PianoHandPractice;
  onPressKey: (midi: number) => void;
  scale: number;
  onScaleChange: (scale: number) => void;
  isPopup?: boolean;
  onTogglePopup?: () => void;
}

const MIN_MIDI = 36; // C2
const MAX_MIDI = 84; // C6
const WHITE_KEY_W = 36;
const WHITE_KEY_H = 144;
const BLACK_KEY_W = 22;
const BLACK_KEY_H = 90;
const TOP_PAD = 26;

const SIZE_PRESETS: Array<{ label: string; value: number }> = [
  { label: 'S', value: 0.72 },
  { label: 'M', value: 0.88 },
  { label: 'L', value: 1.0 },
  { label: 'XL', value: 1.18 },
];

interface KeyGeom {
  midi: number;
  x: number;
  isBlack: boolean;
  label: string;
}

export const PianoKeyboard: React.FC<PianoKeyboardProps> = ({
  rightHandMidi,
  rightHandFinger = 1,
  leftHandMidis,
  leftHandFingers = [],
  pressedMidi = null,
  matchedMidis = [],
  detectedMidi,
  isWrongNote,
  handPractice: _handPractice,
  onPressKey,
  scale,
  onScaleChange,
  isPopup = false,
  onTogglePopup,
}) => {
  const [folded, setFolded] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return window.localStorage.getItem('corda-note-piano-folded-v1') === '1';
    } catch {
      return false;
    }
  });
  useEffect(() => {
    try {
      window.localStorage.setItem('corda-note-piano-folded-v1', folded ? '1' : '0');
    } catch {
      // ignore storage errors
    }
  }, [folded]);

  const { whiteKeys, blackKeys, totalWidth, middleCX } = useMemo(() => {
    const whites: KeyGeom[] = [];
    const blacks: KeyGeom[] = [];
    let whiteIdx = 0;
    let c4X = 0;

    for (let midi = MIN_MIDI; midi <= MAX_MIDI; midi++) {
      if (!isBlackKey(midi)) {
        const x = whiteIdx * WHITE_KEY_W;
        if (midi === 60) c4X = x;
        whites.push({ midi, x, isBlack: false, label: formatShortNoteName(midi) });
        whiteIdx += 1;
      } else {
        const x = whiteIdx * WHITE_KEY_W - BLACK_KEY_W / 2;
        blacks.push({ midi, x, isBlack: true, label: formatShortNoteName(midi) });
      }
    }

    return {
      whiteKeys: whites,
      blackKeys: blacks,
      totalWidth: whiteIdx * WHITE_KEY_W,
      middleCX: c4X,
    };
  }, []);

  const lhIndexMap = useMemo(() => {
    const map = new Map<number, number>();
    leftHandMidis.forEach((m, i) => map.set(m, leftHandFingers[i] ?? 5 - i * 2));
    return map;
  }, [leftHandMidis, leftHandFingers]);

  const clampedScale = Math.max(0.6, Math.min(1.3, scale));
  const svgHeight = TOP_PAD + WHITE_KEY_H + 12;
  const scaledWidthPx = Math.round(totalWidth * clampedScale);

  const matchedSet = useMemo(() => new Set(matchedMidis), [matchedMidis]);

  const showRH = true;
  const showLH = true;

  const getKeyVisual = (midi: number) => {
    const isRH = showRH && rightHandMidi === midi;
    const isLH = showLH && lhIndexMap.has(midi);
    const isMatched = matchedSet.has(midi);
    const isWrong = isWrongNote && detectedMidi === midi && !isRH && !isLH && !isMatched;
    const isPressed = pressedMidi === midi;
    const lhFinger = lhIndexMap.get(midi);
    return { isRH, isLH, isMatched, isWrong, isPressed, lhFinger };
  };

  return (
    <div className="w-full">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 min-w-0 flex-1">
          {!isPopup ? (
            <>
              <h2 className="font-serif text-lg font-semibold text-[var(--cn-ink)] tracking-tight shrink-0">
                Piano Keyboard
              </h2>
              <span className="text-xs text-[var(--cn-ink-muted)] hidden sm:inline shrink-0">
                C2–C6 · Two-hand guide
              </span>
              <span className="text-xs font-mono font-semibold text-[var(--cn-accent)] tabular-nums whitespace-nowrap min-w-[54px]">
                {rightHandMidi !== null ? `RH ${formatShortNoteName(rightHandMidi)}` : 'RH —'}
              </span>
              <span className="text-xs font-mono font-semibold text-[var(--cn-accent-2)] tabular-nums whitespace-nowrap min-w-[96px] truncate">
                {leftHandMidis.length > 0
                  ? `LH ${leftHandMidis.map((m) => formatShortNoteName(m)).join(' ')}`
                  : 'LH —'}
              </span>
            </>
          ) : (
            <div className="h-5 flex items-center gap-x-2 text-xs text-[var(--cn-ink)] whitespace-nowrap overflow-hidden tabular-nums min-w-0">
              <span className="font-semibold text-[var(--cn-accent)] shrink-0">
                {rightHandMidi !== null
                  ? `RH: ${formatShortNoteName(rightHandMidi)} (f${rightHandFinger})`
                  : 'RH: —'}
              </span>
              <span aria-hidden="true" className="text-[var(--cn-ink-subtle)] shrink-0">·</span>
              <span className="font-semibold text-[var(--cn-accent-2)] truncate">
                {leftHandMidis.length > 0
                  ? `LH: ${leftHandMidis.map((m) => formatShortNoteName(m)).join(' ')}`
                  : 'LH: —'}
              </span>
            </div>
          )}
        </div>

        {/* Size, Fold & Popup controls */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {!folded && (
            <div className="flex items-center gap-2">
              <div className="inline-flex items-center p-0.5 bg-[var(--cn-surface-well)] rounded-md">
                {SIZE_PRESETS.map((preset) => {
                  const active = Math.abs(clampedScale - preset.value) < 0.04;
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => onScaleChange(preset.value)}
                      className={`px-2 py-0.5 text-[11px] font-semibold rounded transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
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
              <label className="hidden md:flex items-center gap-1.5 text-[11px] text-[var(--cn-ink-muted)]">
                <input
                  type="range"
                  min={0.6}
                  max={1.3}
                  step={0.05}
                  value={clampedScale}
                  onChange={(e) => onScaleChange(Number(e.target.value))}
                  aria-label="Piano keyboard size"
                  className="studio-slider w-16"
                />
                <span className="font-mono tabular-nums w-8 text-right text-[var(--cn-ink)]">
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
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg border border-[var(--cn-border-strong)] bg-[var(--cn-surface-soft)] text-[var(--cn-ink)] hover:bg-[var(--cn-surface-well)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {folded ? 'Unfold' : 'Fold'}
              {folded ? (
                <ChevronDown className="w-3.5 h-3.5" />
              ) : (
                <ChevronUp className="w-3.5 h-3.5" />
              )}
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
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-lg border border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink)] hover:bg-[var(--cn-surface-muted)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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

      {/* Piano Keyboard SVG */}
      {!folded && (
      <>
      <div className="w-full overflow-x-auto pb-1 rounded-xl border border-[var(--cn-border)] bg-[var(--cn-surface-soft)] p-2">
        <svg
          viewBox={`0 0 ${totalWidth} ${svgHeight}`}
          style={{
            width: isPopup ? `${scaledWidthPx}px` : `${Math.round(clampedScale * 100)}%`,
            maxWidth: isPopup ? 'none' : undefined,
            minWidth: isPopup ? '480px' : '640px',
          }}
          className="h-auto block select-none transition-[width] duration-150"
          role="img"
          aria-label="Interactive two-hand piano keyboard from C2 to C6"
        >
          {/* Hand zone headers above the keys */}
          <rect
            x={0}
            y={3}
            width={middleCX - 2}
            height={17}
            rx={4}
            fill="rgba(56, 189, 248, 0.14)"
          />
          <text
            x={(middleCX - 2) / 2}
            y={15}
            textAnchor="middle"
            fontSize="10"
            fontWeight="700"
            fontFamily="IBM Plex Mono, monospace"
            fill="var(--cn-accent-2)"
            letterSpacing="0.06em"
          >
            ← LEFT HAND (BASS / CHORDS)
          </text>

          <rect
            x={middleCX + 2}
            y={3}
            width={totalWidth - middleCX - 2}
            height={17}
            rx={4}
            fill="rgba(16, 185, 129, 0.14)"
          />
          <text
            x={middleCX + 2 + (totalWidth - middleCX - 2) / 2}
            y={15}
            textAnchor="middle"
            fontSize="10"
            fontWeight="700"
            fontFamily="IBM Plex Mono, monospace"
            fill="var(--cn-accent)"
            letterSpacing="0.06em"
          >
            RIGHT HAND (MELODY) →
          </text>

          {/* Subtle Middle C divider line */}
          <line
            x1={middleCX}
            y1={0}
            x2={middleCX}
            y2={TOP_PAD + WHITE_KEY_H + 6}
            stroke="var(--cn-warn)"
            strokeWidth={1.6}
            strokeDasharray="3 2"
            opacity={0.6}
          />

          {/* White keys */}
          {whiteKeys.map((k) => {
            const { isRH, isLH, isMatched, isWrong, isPressed, lhFinger } = getKeyVisual(k.midi);
            const isC = k.midi % 12 === 0;
            const isMiddleC = k.midi === 60;

            let fill = '#FFFFFF';
            if (isMatched && (isRH || isLH)) fill = '#BBF7D0';
            else if (isRH) fill = '#DCF2E9';
            else if (isLH) fill = '#E0EBFF';
            else if (isWrong) fill = '#FEE2E2';
            else if (isPressed) fill = '#EFECE6';

            const badgeColor =
              isMatched && (isRH || isLH)
                ? '#059669'
                : isRH
                ? '#0F6B4E'
                : isLH
                ? '#1D4ED8'
                : isWrong
                ? '#B91C1C'
                : null;
            const fingerNum = isRH ? rightHandFinger : isLH ? lhFinger : undefined;

            return (
              <g
                key={k.midi}
                onClick={() => onPressKey(k.midi)}
                className="cursor-pointer group"
              >
                <rect
                  x={k.x + 0.5}
                  y={TOP_PAD}
                  width={WHITE_KEY_W - 1}
                  height={WHITE_KEY_H}
                  rx={4}
                  fill={fill}
                  stroke={badgeColor ?? '#C7C3BA'}
                  strokeWidth={isMatched && (isRH || isLH) ? 2.6 : badgeColor ? 1.8 : 1}
                  className={!badgeColor ? 'group-hover:fill-[#F3F1EC] transition-colors' : ''}
                />

                {/* Active finger circle */}
                {badgeColor && (
                  <g>
                    <circle
                      cx={k.x + WHITE_KEY_W / 2}
                      cy={TOP_PAD + WHITE_KEY_H - 38}
                      r={11}
                      fill={badgeColor}
                    />
                    <text
                      x={k.x + WHITE_KEY_W / 2}
                      y={TOP_PAD + WHITE_KEY_H - 34}
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight="700"
                      fontFamily="IBM Plex Mono, monospace"
                      fill="#FFFFFF"
                    >
                      {isWrong ? '×' : fingerNum}
                    </text>
                  </g>
                )}

                {/* Middle C brass marker dot */}
                {isMiddleC && !badgeColor && (
                  <circle
                    cx={k.x + WHITE_KEY_W / 2}
                    cy={TOP_PAD + WHITE_KEY_H - 32}
                    r={3.5}
                    fill="#B45309"
                  />
                )}

                {/* Note label on C keys and active keys */}
                {(isC || badgeColor) && (
                  <text
                    x={k.x + WHITE_KEY_W / 2}
                    y={TOP_PAD + WHITE_KEY_H - 11}
                    textAnchor="middle"
                    fontSize={badgeColor ? '10.5' : '9.5'}
                    fontWeight={badgeColor || isMiddleC ? '700' : '500'}
                    fontFamily="IBM Plex Mono, monospace"
                    fill={badgeColor ?? (isMiddleC ? '#B45309' : '#78716C')}
                  >
                    {k.label}
                  </text>
                )}
              </g>
            );
          })}

          {/* Black keys (rendered above white keys) */}
          {blackKeys.map((k) => {
            const { isRH, isLH, isMatched, isWrong, isPressed, lhFinger } = getKeyVisual(k.midi);
            let fill = '#1C1917';
            if (isMatched && (isRH || isLH)) fill = '#059669';
            else if (isRH) fill = '#0F6B4E';
            else if (isLH) fill = '#1D4ED8';
            else if (isWrong) fill = '#B91C1C';
            else if (isPressed) fill = '#44403C';

            const hasBadge = isRH || isLH || isWrong;
            const fingerNum = isRH ? rightHandFinger : isLH ? lhFinger : undefined;

            return (
              <g
                key={k.midi}
                onClick={() => onPressKey(k.midi)}
                className="cursor-pointer group"
              >
                <rect
                  x={k.x}
                  y={TOP_PAD}
                  width={BLACK_KEY_W}
                  height={BLACK_KEY_H}
                  rx={3}
                  fill={fill}
                  stroke={hasBadge ? '#FFFFFF' : '#0C0A09'}
                  strokeWidth={hasBadge ? 1.5 : 1}
                  className={!hasBadge ? 'group-hover:fill-[#292524] transition-colors' : ''}
                />
                {hasBadge && (
                  <text
                    x={k.x + BLACK_KEY_W / 2}
                    y={TOP_PAD + BLACK_KEY_H - 14}
                    textAnchor="middle"
                    fontSize="10.5"
                    fontWeight="700"
                    fontFamily="IBM Plex Mono, monospace"
                    fill="#FFFFFF"
                  >
                    {isWrong ? '×' : fingerNum}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Legend */}
      <div className="mt-2 min-h-[20px] flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--cn-ink-muted)]">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
          <span className="whitespace-nowrap">
            <span className="inline-block w-2.5 h-2.5 rounded-full bg-[var(--cn-accent)] mr-1.5 align-middle" />
            Right hand (1–5)
          </span>
          <span className="whitespace-nowrap">
            <span className="inline-block w-2.5 h-2.5 rounded-full bg-[var(--cn-accent-2)] mr-1.5 align-middle" />
            Left hand (5–1)
          </span>
          <span className="whitespace-nowrap">
            <span className="inline-block w-2 h-2 rounded-full bg-[var(--cn-warn)] mr-1.5 align-middle" />
            Middle C
          </span>
          <span
            className={`whitespace-nowrap font-mono tabular-nums transition-opacity ${
              isWrongNote && detectedMidi !== null
                ? 'opacity-100'
                : 'opacity-0 pointer-events-none select-none'
            }`}
            aria-hidden={!(isWrongNote && detectedMidi !== null)}
          >
            <span className="inline-block w-2.5 h-2.5 rounded-full bg-[var(--cn-danger)] mr-1.5 align-middle" />
            Heard: {detectedMidi !== null ? midiToNoteLabel(detectedMidi) : 'C4'}
          </span>
        </div>
        <span className="hidden md:inline font-mono text-[11px] text-[var(--cn-ink-subtle)] whitespace-nowrap">
          Keys: A–K melody (C4–C5) · Z–M bass
        </span>
      </div>
      </>
      )}
    </div>
  );
};
