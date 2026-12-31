import React, { useMemo } from 'react';
import { Maximize2, Minimize2 } from 'lucide-react';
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
const WHITE_KEY_H = 152;
const BLACK_KEY_W = 22;
const BLACK_KEY_H = 96;
const TOP_PAD = 28;

const SIZE_PRESETS: Array<{ label: string; value: number }> = [
  { label: 'S', value: 0.72 },
  { label: 'M', value: 0.9 },
  { label: 'L', value: 1.0 },
  { label: 'XL', value: 1.2 },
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
  const svgHeight = TOP_PAD + WHITE_KEY_H + 14;
  const scaledWidthPx = Math.round(totalWidth * clampedScale);

  const matchedSet = useMemo(() => new Set(matchedMidis), [matchedMidis]);

  // Always present both hands on the keyboard regardless of which hand drives next-note advancement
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
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <div>
          {!isPopup ? (
            <>
              <h2 className="font-serif text-xl font-semibold text-[#1C1917] tracking-tight">
                Interactive Piano Keyboard
              </h2>
              <p className="text-sm text-[#57534E] mt-0.5">
                C2–C6 (left &amp; right hands) · Press any right-hand key to see matching left-hand options in the top menu
              </p>
            </>
          ) : (
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#1C1917]">
              {rightHandMidi !== null && (
                <span className="font-semibold text-[#0F6B4E]">
                  RH: {formatShortNoteName(rightHandMidi)} (f{rightHandFinger})
                </span>
              )}
              {leftHandMidis.length > 0 && (
                <>
                  <span aria-hidden="true" className="text-[#A8A29E]">·</span>
                  <span className="font-semibold text-[#1D4ED8]">
                    LH: {leftHandMidis.map((m) => formatShortNoteName(m)).join(' ')}
                  </span>
                </>
              )}
            </div>
          )}
        </div>

        {/* Size & Popup controls */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <div className="inline-flex items-center p-0.5 bg-[#ECEAE4] rounded-md">
              {SIZE_PRESETS.map((preset) => {
                const active = Math.abs(clampedScale - preset.value) < 0.04;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => onScaleChange(preset.value)}
                    className={`px-2 py-1 text-[11px] font-semibold rounded transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-white text-[#1C1917] shadow-sm'
                        : 'text-[#57534E] hover:text-[#1C1917]'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
            <label className="hidden sm:flex items-center gap-2 text-[11px] text-[#57534E]">
              <input
                type="range"
                min={0.6}
                max={1.3}
                step={0.05}
                value={clampedScale}
                onChange={(e) => onScaleChange(Number(e.target.value))}
                aria-label="Piano keyboard size"
                className="studio-slider w-20"
              />
              <span className="font-mono tabular-nums w-9 text-right text-[#1C1917]">
                {Math.round(clampedScale * 100)}%
              </span>
            </label>
          </div>

          {onTogglePopup && (
            <button
              type="button"
              onClick={onTogglePopup}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-[#D6D3CD] bg-white text-[#1C1917] hover:bg-[#F3F1EC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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
      <div className="w-full overflow-x-auto pb-1 rounded-xl border border-[#E5E2DC] bg-[#FBFAF7] p-2">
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
            y={4}
            width={middleCX - 2}
            height={18}
            rx={4}
            fill="rgba(29, 78, 216, 0.08)"
          />
          <text
            x={(middleCX - 2) / 2}
            y={16.5}
            textAnchor="middle"
            fontSize="10"
            fontWeight="700"
            fontFamily="IBM Plex Mono, monospace"
            fill="#1D4ED8"
            letterSpacing="0.06em"
          >
            ← LEFT HAND (BASS / CHORDS)
          </text>

          <rect
            x={middleCX + 2}
            y={4}
            width={totalWidth - middleCX - 2}
            height={18}
            rx={4}
            fill="rgba(15, 107, 78, 0.08)"
          />
          <text
            x={middleCX + 2 + (totalWidth - middleCX - 2) / 2}
            y={16.5}
            textAnchor="middle"
            fontSize="10"
            fontWeight="700"
            fontFamily="IBM Plex Mono, monospace"
            fill="#0F6B4E"
            letterSpacing="0.06em"
          >
            RIGHT HAND (MELODY) →
          </text>

          {/* Subtle Middle C divider line */}
          <line
            x1={middleCX}
            y1={0}
            x2={middleCX}
            y2={TOP_PAD + WHITE_KEY_H + 8}
            stroke="#B45309"
            strokeWidth={1.6}
            strokeDasharray="3 2"
            opacity={0.55}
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
      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#57534E]">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
          <span>
            <span className="inline-block w-2.5 h-2.5 rounded-full bg-[#0F6B4E] mr-1.5 align-middle" />
            Right hand (finger 1–5)
          </span>
          <span>
            <span className="inline-block w-2.5 h-2.5 rounded-full bg-[#1D4ED8] mr-1.5 align-middle" />
            Left hand voicing (finger 5–1)
          </span>
          <span>
            <span className="inline-block w-2 h-2 rounded-full bg-[#B45309] mr-1.5 align-middle" />
            Middle C (C4)
          </span>
          {isWrongNote && detectedMidi !== null && (
            <span>
              <span className="inline-block w-2.5 h-2.5 rounded-full bg-[#B91C1C] mr-1.5 align-middle" />
              Heard: {midiToNoteLabel(detectedMidi)}
            </span>
          )}
        </div>
        <span className="hidden md:inline font-mono text-[11px] text-[#78716C]">
          Keys: A–K melody (C4–C5) · Z–M bass
        </span>
      </div>
    </div>
  );
};
