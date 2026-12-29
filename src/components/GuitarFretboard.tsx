import React from 'react';
import { Maximize2, Minimize2 } from 'lucide-react';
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
}) => {
  const detectedPos =
    isWrongNote && detectedMidi !== null ? findGuitarPositionForMidi(detectedMidi) : null;

  const fretCenterX = (fret: number) => {
    if (fret === 0) return NUT_X - 28;
    return NUT_X + (fret - 0.5) * FRET_WIDTH;
  };

  const clampedScale = Math.max(0.55, Math.min(1.4, scale));
  const scaledWidthPx = Math.round(SVG_W * clampedScale);

  return (
    <div className="w-full">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <div>
          {!isPopup && (
            <>
              <h2 className="font-serif text-xl font-semibold text-[#1C1917] tracking-tight">
                Classical Guitar Fingerboard
              </h2>
              <p className="text-sm text-[#57534E] mt-0.5">
                First position (frets 0–5) · Click any string or fret to hear and test a note
              </p>
            </>
          )}
          {targetNote && !targetNote.isRest && isPopup && (
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#1C1917]">
              <span className="font-semibold">
                {targetNote.writtenNote?.replace('#', '♯')} ({targetNote.solfege})
              </span>
              <span aria-hidden="true" className="text-[#A8A29E]">·</span>
              <span>
                String {targetNote.string} ({GUITAR_STRINGS.find((s) => s.stringNumber === targetNote.string)?.name})
              </span>
              <span aria-hidden="true" className="text-[#A8A29E]">·</span>
              <span>{targetNote.fret === 0 ? 'Open' : `Fret ${targetNote.fret}`}</span>
              <span aria-hidden="true" className="text-[#A8A29E]">·</span>
              <span className="text-[#0F6B4E] font-medium">
                {FINGER_NAMES[targetNote.finger ?? 0]}
              </span>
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
                min={0.55}
                max={1.4}
                step={0.05}
                value={clampedScale}
                onChange={(e) => onScaleChange(Number(e.target.value))}
                aria-label="Fingerboard size"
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

      {!isPopup && targetNote && !targetNote.isRest && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[#1C1917] mb-3">
          <span className="font-mono text-xs uppercase tracking-wide text-[#57534E]">
            Target
          </span>
          <span className="font-semibold">
            String {targetNote.string} ({GUITAR_STRINGS.find((s) => s.stringNumber === targetNote.string)?.name})
          </span>
          <span aria-hidden="true" className="text-[#A8A29E]">·</span>
          <span className="font-semibold">
            {targetNote.fret === 0 ? 'Open (Fret 0)' : `Fret ${targetNote.fret}`}
          </span>
          <span aria-hidden="true" className="text-[#A8A29E]">·</span>
          <span className="text-[#0F6B4E] font-medium">
            {FINGER_NAMES[targetNote.finger ?? 0]}
          </span>
        </div>
      )}

      <div className="w-full overflow-x-auto pb-1">
        <svg
          viewBox={`0 0 ${SVG_W} ${SVG_H}`}
          style={{
            width: isPopup ? `${scaledWidthPx}px` : `${Math.round(clampedScale * 100)}%`,
            maxWidth: isPopup ? 'none' : undefined,
            minWidth: isPopup ? '320px' : '460px',
          }}
          className="h-auto block select-none transition-[width] duration-150"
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
                  fill="#57534E"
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
            fill="#57534E"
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
                  fill={isTargetString ? '#0F6B4E' : '#78716C'}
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
                  fill={isTargetString ? '#0F6B4E' : '#1C1917'}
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
      <div className="mt-2.5 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-[#57534E]">
        <span>
          <span className="inline-block w-2.5 h-2.5 rounded-full bg-[#0F6B4E] mr-1.5 align-middle" />
          Target fret (number shows left-hand finger, O = open string)
        </span>
        {isWrongNote && detectedPos && (
          <span>
            <span className="inline-block w-2.5 h-2.5 rounded-full border border-[#DC2626] bg-[#B91C1C]/25 mr-1.5 align-middle" />
            Detected pitch ({midiToNoteLabel(detectedMidi ?? 48)})
          </span>
        )}
      </div>
    </div>
  );
};
