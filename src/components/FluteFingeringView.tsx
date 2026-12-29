import React, { useMemo } from 'react';
import { Maximize2, Minimize2 } from 'lucide-react';
import { getFluteFingering } from '../music/fluteFingering';
import { getNoteColorByMidi, midiToNoteLabel } from '../types/music';

interface FluteFingeringViewProps {
  /** Active target flute MIDI (concert pitch, typically C4=60 to C6=84) */
  targetMidi: number | null;
  /** Currently auditioned/pressed note MIDI */
  activeMidi?: number | null;
  /** Wrong detected pitch from microphone */
  detectedMidi: number | null;
  isWrongNote: boolean;
  colorNotes?: boolean;
  onPlayNote: (midi: number) => void;
  scale: number;
  onScaleChange: (scale: number) => void;
  isPopup?: boolean;
  onTogglePopup?: () => void;
}

const SIZE_PRESETS: Array<{ label: string; value: number }> = [
  { label: 'S', value: 0.75 },
  { label: 'M', value: 0.9 },
  { label: 'L', value: 1.0 },
  { label: 'XL', value: 1.18 },
];

const FLUTE_MIN_MIDI = 60; // C4
const FLUTE_MAX_MIDI = 84; // C6

const isSharp = (midi: number): boolean => [1, 3, 6, 8, 10].includes(((midi % 12) + 12) % 12);

interface KeyCircleProps {
  cx: number;
  cy: number;
  r: number;
  pressed: boolean;
  activeColor: string;
  label: string;
  labelYOffset?: number;
}

const KeyCircle: React.FC<KeyCircleProps> = ({
  cx,
  cy,
  r,
  pressed,
  activeColor,
  label,
  labelYOffset,
}) => (
  <g>
    <circle
      cx={cx}
      cy={cy}
      r={r}
      fill={pressed ? activeColor : '#FFFFFF'}
      stroke={pressed ? '#1C1917' : '#78716C'}
      strokeWidth={pressed ? 1.8 : 1.4}
    />
    {pressed && (
      <circle
        cx={cx}
        cy={cy}
        r={Math.max(2, r - 4.5)}
        fill="none"
        stroke="rgba(255,255,255,0.45)"
        strokeWidth={1.1}
      />
    )}
    <text
      x={cx}
      y={cy + (labelYOffset ?? r + 13)}
      textAnchor="middle"
      fontSize="9.5"
      fontWeight={pressed ? '700' : '500'}
      fontFamily="IBM Plex Mono, monospace"
      fill={pressed ? activeColor : '#78716C'}
    >
      {label}
    </text>
  </g>
);

export const FluteFingeringView: React.FC<FluteFingeringViewProps> = ({
  targetMidi,
  activeMidi = null,
  detectedMidi,
  isWrongNote,
  colorNotes = false,
  onPlayNote,
  scale,
  onScaleChange,
  isPopup = false,
  onTogglePopup,
}) => {
  const displayMidi = activeMidi ?? targetMidi ?? 72; // Default to C5
  const fingering = useMemo(() => getFluteFingering(displayMidi), [displayMidi]);

  const activeColor = colorNotes ? getNoteColorByMidi(fingering.midi) : '#0F6B4E';
  const clampedScale = Math.max(0.65, Math.min(1.25, scale));

  const rangeNotes = useMemo(() => {
    const list: number[] = [];
    for (let m = FLUTE_MIN_MIDI; m <= FLUTE_MAX_MIDI; m++) list.push(m);
    return list;
  }, []);

  const naturalNotes = useMemo(() => rangeNotes.filter((m) => !isSharp(m)), [rangeNotes]);
  const sharpNotes = useMemo(() => rangeNotes.filter((m) => isSharp(m)), [rangeNotes]);

  return (
    <div className="w-full">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <div>
          {!isPopup ? (
            <>
              <h2 className="font-serif text-xl font-semibold text-[#1C1917] tracking-tight">
                Boehm Flute Fingering
              </h2>
              <p className="text-sm text-[#57534E] mt-0.5">
                C4–C6 concert pitch · Filled keys are pressed closed · Click any note below to hear &amp; practice
              </p>
            </>
          ) : (
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#1C1917]">
              <span className="font-semibold" style={{ color: activeColor }}>
                {fingering.label} ({fingering.register})
              </span>
              <span aria-hidden="true" className="text-[#A8A29E]">
                ·
              </span>
              <span className="font-mono text-[#57534E]">{fingering.summary}</span>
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
                min={0.65}
                max={1.25}
                step={0.05}
                value={clampedScale}
                onChange={(e) => onScaleChange(Number(e.target.value))}
                aria-label="Flute diagram size"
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

      {/* Main Flute Diagram Card */}
      <div className="rounded-xl border border-[#E5E2DC] bg-[#FBFAF7] p-3.5 space-y-3">
        {/* Live Fingering Summary Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#E5E2DC]">
          <div className="flex flex-wrap items-baseline gap-2.5">
            <span
              className="font-serif text-3xl font-semibold leading-none"
              style={{ color: activeColor }}
            >
              {fingering.label}
            </span>
            <span className="px-2 py-0.5 rounded-md bg-[#ECEAE4] text-[11px] font-semibold text-[#44403C]">
              {fingering.register} register
            </span>
            <span className="font-mono text-xs font-semibold text-[#1C1917]">
              {fingering.summary}
            </span>
          </div>
          <span className="text-xs italic text-[#57534E]">{fingering.airTip}</span>
        </div>

        {/* Horizontal Boehm Concert Flute SVG */}
        <div className="w-full overflow-x-auto pb-1">
          <svg
            viewBox="0 0 860 156"
            style={{
              width: `${Math.round(clampedScale * 100)}%`,
              minWidth: isPopup ? '460px' : '580px',
            }}
            className="h-auto block mx-auto select-none transition-[width] duration-150"
            role="img"
            aria-label={`Boehm flute fingering diagram for ${fingering.label}: ${fingering.summary}`}
          >
            <defs>
              <linearGradient id="flute-silver" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#F5F3EE" />
                <stop offset="30%" stopColor="#FFFFFF" />
                <stop offset="65%" stopColor="#D6D3CB" />
                <stop offset="100%" stopColor="#B8B4AA" />
              </linearGradient>
              <linearGradient id="flute-cap" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#A8A29E" />
                <stop offset="100%" stopColor="#E7E5E0" />
              </linearGradient>
            </defs>

            {/* Section guide headers */}
            <text
              x="128"
              y="18"
              textAnchor="middle"
              fontSize="10"
              fontWeight="700"
              fontFamily="IBM Plex Mono, monospace"
              fill="#78716C"
              letterSpacing="0.06em"
            >
              HEADJOINT
            </text>
            <text
              x="370"
              y="18"
              textAnchor="middle"
              fontSize="10"
              fontWeight="700"
              fontFamily="IBM Plex Mono, monospace"
              fill="#0F6B4E"
              letterSpacing="0.06em"
            >
              LEFT HAND
            </text>
            <text
              x="576"
              y="18"
              textAnchor="middle"
              fontSize="10"
              fontWeight="700"
              fontFamily="IBM Plex Mono, monospace"
              fill="#1D4ED8"
              letterSpacing="0.06em"
            >
              RIGHT HAND
            </text>
            <text
              x="764"
              y="18"
              textAnchor="middle"
              fontSize="10"
              fontWeight="700"
              fontFamily="IBM Plex Mono, monospace"
              fill="#78716C"
              letterSpacing="0.06em"
            >
              FOOTJOINT
            </text>

            {/* Hand divider */}
            <line
              x1="476"
              y1="26"
              x2="476"
              y2="122"
              stroke="#D6D3CD"
              strokeWidth={1.2}
              strokeDasharray="3 3"
            />

            {/* Crown cap */}
            <rect
              x="24"
              y="55"
              width="20"
              height="34"
              rx="5"
              fill="url(#flute-cap)"
              stroke="#78716C"
              strokeWidth={1.2}
            />

            {/* Flute tube */}
            <rect
              x="44"
              y="56"
              width="790"
              height="32"
              rx="4"
              fill="url(#flute-silver)"
              stroke="#78716C"
              strokeWidth={1.3}
            />

            {/* Tenon joint rings */}
            <rect x="218" y="54" width="10" height="36" rx="2" fill="#E7E5E0" stroke="#78716C" strokeWidth={1.1} />
            <rect x="692" y="54" width="10" height="36" rx="2" fill="#E7E5E0" stroke="#78716C" strokeWidth={1.1} />

            {/* Embouchure lip plate & hole */}
            <ellipse
              cx="118"
              cy="72"
              rx="32"
              ry="13"
              fill="#EFECE6"
              stroke="#78716C"
              strokeWidth={1.2}
            />
            <ellipse cx="118" cy="72" rx="10" ry="6.2" fill="#292524" />
            <text
              x="118"
              y="108"
              textAnchor="middle"
              fontSize="9.5"
              fontFamily="IBM Plex Mono, monospace"
              fill="#78716C"
            >
              Blow across
            </text>

            {/* Decorative key rod bar */}
            <line
              x1="242"
              y1="44"
              x2="806"
              y2="44"
              stroke="#A8A29E"
              strokeWidth={2.2}
              strokeLinecap="round"
            />

            {/* Left Hand Keys */}
            {/* Back Thumb key (positioned below tube for clear reading) */}
            <line x1="274" y1="88" x2="274" y2="106" stroke="#78716C" strokeWidth={1.4} />
            <KeyCircle
              cx={274}
              cy={116}
              r={11.5}
              pressed={fingering.lhThumb}
              activeColor={activeColor}
              label="T (back)"
              labelYOffset={25}
            />

            <KeyCircle
              cx={302}
              cy={72}
              r={12.5}
              pressed={fingering.lh1}
              activeColor={activeColor}
              label="1"
              labelYOffset={34}
            />
            <KeyCircle
              cx={352}
              cy={72}
              r={12.5}
              pressed={fingering.lh2}
              activeColor={activeColor}
              label="2"
              labelYOffset={34}
            />
            <KeyCircle
              cx={402}
              cy={72}
              r={12.5}
              pressed={fingering.lh3}
              activeColor={activeColor}
              label="3"
              labelYOffset={34}
            />

            {/* LH pinky G# lever */}
            <line x1="438" y1="88" x2="438" y2="102" stroke="#78716C" strokeWidth={1.4} />
            <g>
              <rect
                x="424"
                y="100"
                width="28"
                height="16"
                rx="6"
                fill={fingering.lhPinky ? activeColor : '#FFFFFF'}
                stroke={fingering.lhPinky ? '#1C1917' : '#78716C'}
                strokeWidth={fingering.lhPinky ? 1.8 : 1.3}
              />
              <text
                x="438"
                y="130"
                textAnchor="middle"
                fontSize="9.5"
                fontWeight={fingering.lhPinky ? '700' : '500'}
                fontFamily="IBM Plex Mono, monospace"
                fill={fingering.lhPinky ? activeColor : '#78716C'}
              >
                G♯
              </text>
            </g>

            {/* Right Hand Main Keys */}
            <KeyCircle
              cx={516}
              cy={72}
              r={12.5}
              pressed={fingering.rh1}
              activeColor={activeColor}
              label="1"
              labelYOffset={34}
            />
            <KeyCircle
              cx={566}
              cy={72}
              r={12.5}
              pressed={fingering.rh2}
              activeColor={activeColor}
              label="2"
              labelYOffset={34}
            />
            <KeyCircle
              cx={616}
              cy={72}
              r={12.5}
              pressed={fingering.rh3}
              activeColor={activeColor}
              label="3"
              labelYOffset={34}
            />

            {/* Footjoint Pinky Keys (Eb, C, C#) */}
            <g>
              <path
                d="M 716 60 L 746 60 Q 752 60 752 66 L 752 78 Q 752 84 746 84 L 716 84 Q 710 84 710 78 L 710 66 Q 710 60 716 60 Z"
                fill={fingering.rhEb ? activeColor : '#FFFFFF'}
                stroke={fingering.rhEb ? '#1C1917' : '#78716C'}
                strokeWidth={fingering.rhEb ? 1.8 : 1.3}
              />
              <text
                x="731"
                y="76"
                textAnchor="middle"
                fontSize="10"
                fontWeight="700"
                fontFamily="IBM Plex Mono, monospace"
                fill={fingering.rhEb ? '#FFFFFF' : '#57534E'}
              >
                E♭
              </text>
              <text
                x="731"
                y="106"
                textAnchor="middle"
                fontSize="9"
                fontFamily="IBM Plex Mono, monospace"
                fill={fingering.rhEb ? activeColor : '#78716C'}
              >
                pinky
              </text>
            </g>

            {/* C & C# footjoint rollers */}
            <g>
              <rect
                x="764"
                y="60"
                width="26"
                height="24"
                rx="5"
                fill={fingering.rhC ? activeColor : '#FFFFFF'}
                stroke={fingering.rhC ? '#1C1917' : '#78716C'}
                strokeWidth={fingering.rhC ? 1.8 : 1.3}
              />
              <text
                x="777"
                y="76"
                textAnchor="middle"
                fontSize="10"
                fontWeight="700"
                fontFamily="IBM Plex Mono, monospace"
                fill={fingering.rhC ? '#FFFFFF' : '#57534E'}
              >
                C
              </text>
            </g>
            <g>
              <rect
                x="796"
                y="60"
                width="26"
                height="24"
                rx="5"
                fill={fingering.rhCSharp ? activeColor : '#FFFFFF'}
                stroke={fingering.rhCSharp ? '#1C1917' : '#78716C'}
                strokeWidth={fingering.rhCSharp ? 1.8 : 1.3}
              />
              <text
                x="809"
                y="76"
                textAnchor="middle"
                fontSize="9.5"
                fontWeight="700"
                fontFamily="IBM Plex Mono, monospace"
                fill={fingering.rhCSharp ? '#FFFFFF' : '#57534E'}
              >
                C♯
              </text>
            </g>
          </svg>
        </div>

        {/* Clickable C4–C6 Note Range Pad */}
        <div className="pt-2 border-t border-[#E5E2DC] space-y-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {naturalNotes.map((midi) => {
              const label = midiToNoteLabel(midi);
              const isTarget = fingering.midi === midi;
              const isWrong = isWrongNote && detectedMidi === midi && !isTarget;
              const noteColor = colorNotes ? getNoteColorByMidi(midi) : '#0F6B4E';

              return (
                <button
                  key={midi}
                  type="button"
                  onClick={() => onPlayNote(midi)}
                  style={
                    isTarget
                      ? { backgroundColor: noteColor, borderColor: noteColor, color: '#FFFFFF' }
                      : isWrong
                      ? { borderColor: '#B91C1C', color: '#B91C1C', backgroundColor: '#FEE2E2' }
                      : colorNotes
                      ? { borderColor: `${noteColor}66`, color: noteColor, backgroundColor: '#FFFFFF' }
                      : undefined
                  }
                  className={`px-2.5 py-1.5 rounded-lg border text-xs font-mono font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    isTarget || isWrong
                      ? ''
                      : 'border-[#D6D3CD] bg-white text-[#1C1917] hover:bg-[#F3F1EC]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-medium text-[#78716C] mr-1">Accidentals:</span>
            {sharpNotes.map((midi) => {
              const label = midiToNoteLabel(midi).replace('#', '♯');
              const isTarget = fingering.midi === midi;
              const isWrong = isWrongNote && detectedMidi === midi && !isTarget;
              const noteColor = colorNotes ? getNoteColorByMidi(midi) : '#1C1917';

              return (
                <button
                  key={midi}
                  type="button"
                  onClick={() => onPlayNote(midi)}
                  style={
                    isTarget
                      ? { backgroundColor: noteColor, borderColor: noteColor, color: '#FFFFFF' }
                      : isWrong
                      ? { borderColor: '#B91C1C', color: '#B91C1C', backgroundColor: '#FEE2E2' }
                      : undefined
                  }
                  className={`px-2 py-1 rounded-md border text-[11px] font-mono font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    isTarget || isWrong
                      ? ''
                      : 'border-[#D6D3CD] bg-[#292524] text-white hover:bg-[#44403C]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Compact legend */}
      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#57534E]">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
          <span>
            <span
              className="inline-block w-2.5 h-2.5 rounded-full mr-1.5 align-middle"
              style={{ backgroundColor: activeColor }}
            />
            Closed (pressed) key
          </span>
          <span>
            <span className="inline-block w-2.5 h-2.5 rounded-full border border-[#78716C] bg-white mr-1.5 align-middle" />
            Open key
          </span>
          {isWrongNote && detectedMidi !== null && (
            <span>
              <span className="inline-block w-2.5 h-2.5 rounded-full bg-[#B91C1C] mr-1.5 align-middle" />
              Heard: {midiToNoteLabel(detectedMidi).replace('#', '♯')}
            </span>
          )}
        </div>
        <span className="font-mono text-[11px] text-[#78716C]">
          Concert pitch (A4 = 440 Hz)
        </span>
      </div>
    </div>
  );
};
