import React, { useEffect, useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Maximize2, Minimize2 } from 'lucide-react';
import {
  RecorderHoleState,
  YAMAHA_YRS24B_SPECS,
  getFluteFingering,
  getRecorderFingering,
} from '../music/fluteFingering';
import { FluteModel, getNoteColorByMidi, midiToFrequency, midiToNoteLabel } from '../types/music';

interface FluteFingeringViewProps {
  /** Active target flute/recorder MIDI (concert pitch: C4-C6 Boehm, C5-D7 sounding YRS-24B) */
  targetMidi: number | null;
  /** Currently auditioned/pressed note MIDI */
  activeMidi?: number | null;
  /** Wrong detected pitch from microphone */
  detectedMidi: number | null;
  isWrongNote: boolean;
  colorNotes?: boolean;
  isDarkTheme?: boolean;
  fluteModel?: FluteModel;
  onFluteModelChange?: (model: FluteModel) => void;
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

interface RecorderHoleProps {
  cx: number;
  cy: number;
  r: number;
  state: RecorderHoleState;
  activeColor: string;
  label: string;
  sublabel?: string;
  labelYOffset?: number;
  doubleHole?: boolean;
}

const RecorderToneHole: React.FC<RecorderHoleProps> = ({
  cx,
  cy,
  r,
  state,
  activeColor,
  label,
  sublabel,
  labelYOffset = 34,
  doubleHole = false,
}) => {
  const isClosed = state === 'closed';
  const isHalf = state === 'half';

  if (doubleHole) {
    // Authentic Yamaha YRS-24B Baroque double tone hole (larger + smaller side-by-side bores)
    const bigClosed = isClosed || isHalf;
    const smallClosed = isClosed;
    return (
      <g>
        <circle
          cx={cx}
          cy={cy - 5.2}
          r={5.8}
          fill={bigClosed ? activeColor : '#FFFFFF'}
          stroke={bigClosed ? '#1C1917' : '#78716C'}
          strokeWidth={bigClosed ? 1.7 : 1.3}
        />
        <circle
          cx={cx}
          cy={cy + 6.4}
          r={4.2}
          fill={smallClosed ? activeColor : '#FFFFFF'}
          stroke={smallClosed ? '#1C1917' : '#78716C'}
          strokeWidth={smallClosed ? 1.6 : 1.3}
        />
        <text
          x={cx}
          y={cy + labelYOffset}
          textAnchor="middle"
          fontSize="9.5"
          fontWeight={isClosed || isHalf ? '700' : '500'}
          fontFamily="IBM Plex Mono, monospace"
          fill={isClosed || isHalf ? activeColor : '#78716C'}
        >
          {isHalf ? `${label}◐` : label}
        </text>
        {sublabel && (
          <text
            x={cx}
            y={cy + labelYOffset + 11}
            textAnchor="middle"
            fontSize="8"
            fontFamily="IBM Plex Mono, monospace"
            fill="#A8A29E"
          >
            {sublabel}
          </text>
        )}
      </g>
    );
  }

  return (
    <g>
      <circle
        cx={cx}
        cy={cy}
        r={r}
        fill={isClosed ? activeColor : '#FFFFFF'}
        stroke={isClosed || isHalf ? '#1C1917' : '#78716C'}
        strokeWidth={isClosed || isHalf ? 1.8 : 1.4}
      />
      {isHalf && (
        // Pinched thumb half-hole / left semicircle fill
        <path
          d={`M ${cx} ${cy - r} A ${r} ${r} 0 0 0 ${cx} ${cy + r} Z`}
          fill={activeColor}
          stroke="#1C1917"
          strokeWidth={1.1}
        />
      )}
      {isClosed && (
        <circle
          cx={cx}
          cy={cy}
          r={Math.max(2, r - 4.2)}
          fill="none"
          stroke="rgba(255,255,255,0.45)"
          strokeWidth={1.1}
        />
      )}
      <text
        x={cx}
        y={cy + labelYOffset}
        textAnchor="middle"
        fontSize="9.5"
        fontWeight={isClosed || isHalf ? '700' : '500'}
        fontFamily="IBM Plex Mono, monospace"
        fill={isClosed || isHalf ? activeColor : '#78716C'}
      >
        {isHalf ? `${label}◐` : label}
      </text>
      {sublabel && (
        <text
          x={cx}
          y={cy + labelYOffset + 11}
          textAnchor="middle"
          fontSize="8"
          fontFamily="IBM Plex Mono, monospace"
          fill="#A8A29E"
        >
          {sublabel}
        </text>
      )}
    </g>
  );
};

export const FluteFingeringView: React.FC<FluteFingeringViewProps> = ({
  targetMidi,
  activeMidi = null,
  detectedMidi,
  isWrongNote,
  colorNotes = false,
  isDarkTheme = false,
  fluteModel = 'yamaha-yrs24b',
  onFluteModelChange,
  onPlayNote,
  scale,
  onScaleChange,
  isPopup = false,
  onTogglePopup,
}) => {
  const [folded, setFolded] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return window.localStorage.getItem('corda-note-flute-folded-v1') === '1';
    } catch {
      return false;
    }
  });
  useEffect(() => {
    try {
      window.localStorage.setItem('corda-note-flute-folded-v1', folded ? '1' : '0');
    } catch {
      // ignore storage errors
    }
  }, [folded]);

  const isRecorder = fluteModel === 'yamaha-yrs24b';
  const refHz = isRecorder ? YAMAHA_YRS24B_SPECS.referencePitchHz : 440;

  const displayMidi = activeMidi ?? targetMidi ?? (isRecorder ? 79 : 72); // Default G5 (written G4) for recorder, C5 for flute
  const boehmFingering = useMemo(() => getFluteFingering(displayMidi), [displayMidi]);
  const recorderFingering = useMemo(() => getRecorderFingering(displayMidi), [displayMidi]);

  const currentMidi = isRecorder ? recorderFingering.soundingMidi : boehmFingering.midi;
  const activeColor = colorNotes ? getNoteColorByMidi(currentMidi, isDarkTheme) : '#0F6B4E';
  const clampedScale = Math.max(0.65, Math.min(1.25, scale));

  const rangeNotes = useMemo(() => {
    const min = isRecorder ? YAMAHA_YRS24B_SPECS.minSoundingMidi : FLUTE_MIN_MIDI;
    const max = isRecorder ? YAMAHA_YRS24B_SPECS.maxSoundingMidi : FLUTE_MAX_MIDI;
    const list: number[] = [];
    for (let m = min; m <= max; m++) list.push(m);
    return list;
  }, [isRecorder]);

  const naturalNotes = useMemo(() => rangeNotes.filter((m) => !isSharp(m)), [rangeNotes]);
  const sharpNotes = useMemo(() => rangeNotes.filter((m) => isSharp(m)), [rangeNotes]);

  return (
    <div className="w-full">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <div className="min-w-0 flex-1">
          {!isPopup ? (
            <>
              <h2 className="font-serif text-xl font-semibold text-[var(--cn-ink)] tracking-tight">
                {isRecorder
                  ? 'Yamaha YRS-24B Soprano Recorder'
                  : 'Boehm Concert Flute Fingering'}
              </h2>
              <p className="text-sm text-[var(--cn-ink-muted)] mt-0.5">
                {isRecorder
                  ? 'Key of C · Baroque fingering · Written C4–D6 (sounds C5–D7, 8va) · A4 = 442 Hz'
                  : 'C4–C6 concert pitch · Filled keys are pressed closed · Click any note below to hear & practice'}
              </p>
            </>
          ) : (
            <div className="h-5 flex items-center gap-x-2 text-xs text-[var(--cn-ink)] whitespace-nowrap overflow-hidden tabular-nums">
              <span className="font-semibold shrink-0" style={{ color: activeColor }}>
                {isRecorder
                  ? `${recorderFingering.writtenLabel} → ${recorderFingering.soundingLabel} (${recorderFingering.register})`
                  : `${boehmFingering.label} (${boehmFingering.register})`}
              </span>
              <span aria-hidden="true" className="text-[var(--cn-ink-subtle)] shrink-0">
                ·
              </span>
              <span className="font-mono text-[var(--cn-ink-muted)] truncate">
                {isRecorder ? recorderFingering.summary : boehmFingering.summary}
              </span>
            </div>
          )}
        </div>

        {/* Model Switcher + Size & Popup controls */}
        <div className="flex flex-wrap items-center gap-2.5">
          {(isPopup || !folded) && (
            <>
          {onFluteModelChange && (
            <div
              className="inline-flex items-center p-0.5 bg-[var(--cn-surface-well)] rounded-md"
              role="tablist"
              aria-label="Flute or recorder model"
            >
              <button
                type="button"
                role="tab"
                aria-selected={isRecorder}
                onClick={() => onFluteModelChange('yamaha-yrs24b')}
                className={`px-2.5 py-1 text-[11px] font-semibold rounded transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  isRecorder
                    ? 'bg-[var(--cn-surface)] text-[var(--cn-ink)] shadow-sm'
                    : 'text-[var(--cn-ink-muted)] hover:text-[var(--cn-ink)]'
                }`}
              >
                Yamaha YRS-24B
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={!isRecorder}
                onClick={() => onFluteModelChange('boehm-flute')}
                className={`px-2.5 py-1 text-[11px] font-semibold rounded transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  !isRecorder
                    ? 'bg-[var(--cn-surface)] text-[var(--cn-ink)] shadow-sm'
                    : 'text-[var(--cn-ink-muted)] hover:text-[var(--cn-ink)]'
                }`}
              >
                Boehm Flute
              </button>
            </div>
          )}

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
            <label className="hidden sm:flex items-center gap-2 text-[11px] text-[var(--cn-ink-muted)]">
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
              <span className="font-mono tabular-nums w-9 text-right text-[var(--cn-ink)]">
                {Math.round(clampedScale * 100)}%
              </span>
            </label>
          </div>
            </>
          )}

          {!isPopup && (
            <button
              type="button"
              onClick={() => setFolded((f) => !f)}
              aria-expanded={!folded}
              title={folded ? 'Expand fingering diagram' : 'Minimize fingering diagram'}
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

      {/* Main Diagram Card */}
      {(isPopup || !folded) && (
      <>
      <div className="rounded-xl border border-[var(--cn-border)] bg-[var(--cn-surface-soft)] p-3.5 space-y-3">
        {/* Live Fingering Summary Strip (fixed height so changing tips/summaries never bounce the diagram) */}
        <div className="flex flex-col gap-1 pb-2 border-b border-[var(--cn-border)]">
          <div className="h-8 flex items-baseline gap-2.5 whitespace-nowrap overflow-hidden tabular-nums">
            <span
              className="font-serif text-3xl font-semibold leading-none shrink-0 w-[3.4rem]"
              style={{ color: activeColor }}
            >
              {isRecorder ? recorderFingering.writtenLabel : boehmFingering.label}
            </span>
            {isRecorder && (
              <span className="font-mono text-xs text-[var(--cn-ink-muted)] shrink-0">
                sounds <strong className="text-[var(--cn-ink)]">{recorderFingering.soundingLabel}</strong>{' '}
                ({midiToFrequency(recorderFingering.soundingMidi, refHz).toFixed(1)} Hz)
              </span>
            )}
            <span className="px-2 py-0.5 rounded-md bg-[var(--cn-surface-well)] text-[11px] font-semibold text-[var(--cn-ink-2)] shrink-0">
              {isRecorder ? `${recorderFingering.register} register` : `${boehmFingering.register} register`}
            </span>
            <span className="font-mono text-xs font-semibold text-[var(--cn-ink)] truncate">
              {isRecorder ? recorderFingering.summary : boehmFingering.summary}
            </span>
          </div>
          <span
            className="text-xs italic text-[var(--cn-ink-muted)] h-4 leading-4 truncate"
            title={isRecorder ? recorderFingering.airTip : boehmFingering.airTip}
          >
            {isRecorder ? recorderFingering.airTip : boehmFingering.airTip}
          </span>
        </div>

        {/* Instrument Spec Strip (Yamaha YRS-24B) */}
        {isRecorder && !isPopup && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-mono text-[var(--cn-ink-muted)] bg-[var(--cn-surface-muted)] border border-[var(--cn-border)] rounded-lg px-3 py-1.5">
            <span className="font-semibold text-[var(--cn-ink)]">{YAMAHA_YRS24B_SPECS.model}</span>
            <span>Pitch: A4 = {YAMAHA_YRS24B_SPECS.referencePitchHz} Hz</span>
            <span>Length: {YAMAHA_YRS24B_SPECS.lengthLabel}</span>
            <span>Weight: {YAMAHA_YRS24B_SPECS.weightLabel}</span>
            <span>Key of C · {YAMAHA_YRS24B_SPECS.fingeringSystem}</span>
          </div>
        )}

        {/* Horizontal SVG Diagram */}
        <div className="w-full overflow-x-auto pb-1">
          {isRecorder ? (
            /* Authentic Yamaha YRS-24B Ivory ABS Resin Soprano Recorder */
            <svg
              viewBox="0 0 860 176"
              style={{
                width: `${Math.round(clampedScale * 100)}%`,
                minWidth: isPopup ? '460px' : '580px',
              }}
              className="h-auto block mx-auto select-none transition-[width] duration-150"
              role="img"
              aria-label={`Yamaha YRS-24B Baroque soprano recorder fingering for ${recorderFingering.writtenLabel} (sounds ${recorderFingering.soundingLabel}): ${recorderFingering.summary}`}
            >
              <defs>
                <linearGradient id="yrs24b-ivory" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#FBF8F1" />
                  <stop offset="32%" stopColor="#FFFDF8" />
                  <stop offset="70%" stopColor="#E6DCC8" />
                  <stop offset="100%" stopColor="#CDBE9F" />
                </linearGradient>
                <linearGradient id="yrs24b-ring" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#F4EDE0" />
                  <stop offset="50%" stopColor="#D9CCB2" />
                  <stop offset="100%" stopColor="#B8A689" />
                </linearGradient>
              </defs>

              {/* Section headers */}
              <text
                x="118"
                y="18"
                textAnchor="middle"
                fontSize="10"
                fontWeight="700"
                fontFamily="IBM Plex Mono, monospace"
                fill="#78716C"
                letterSpacing="0.06em"
              >
                HEADJOINT (MOUTHPIECE)
              </text>
              <text
                x="372"
                y="18"
                textAnchor="middle"
                fontSize="10"
                fontWeight="700"
                fontFamily="IBM Plex Mono, monospace"
                fill="#0F6B4E"
                letterSpacing="0.06em"
              >
                LEFT HAND (0–3)
              </text>
              <text
                x="622"
                y="18"
                textAnchor="middle"
                fontSize="10"
                fontWeight="700"
                fontFamily="IBM Plex Mono, monospace"
                fill="#1D4ED8"
                letterSpacing="0.06em"
              >
                RIGHT HAND (4–7)
              </text>
              <text
                x="795"
                y="18"
                textAnchor="middle"
                fontSize="10"
                fontWeight="700"
                fontFamily="IBM Plex Mono, monospace"
                fill="#78716C"
                letterSpacing="0.06em"
              >
                BELL
              </text>

              {/* Hand divider */}
              <line
                x1="478"
                y1="26"
                x2="478"
                y2="136"
                stroke="#D6D3CD"
                strokeWidth={1.2}
                strokeDasharray="3 3"
              />

              {/* Mouthpiece beak & windway */}
              <path
                d="M 28 63 Q 56 54 96 54 L 222 52 L 222 96 L 96 94 Q 56 94 28 85 Z"
                fill="url(#yrs24b-ivory)"
                stroke="#9C8D73"
                strokeWidth={1.4}
              />
              {/* Straight windway slot at tip */}
              <rect x="28" y="70" width="12" height="8" rx="2" fill="#574B3A" />
              {/* Labium window (sound edge) */}
              <rect
                x="118"
                y="63"
                width="34"
                height="22"
                rx="3"
                fill="#43382C"
                stroke="#9C8D73"
                strokeWidth={1.1}
              />
              <path d="M 118 63 L 138 69 L 138 79 L 118 85 Z" fill="#C2B49A" opacity={0.85} />
              <text
                x="135"
                y="112"
                textAnchor="middle"
                fontSize="9"
                fontFamily="IBM Plex Mono, monospace"
                fill="#78716C"
              >
                Labium · gentle air
              </text>

              {/* Main Middle Joint */}
              <rect
                x="222"
                y="54"
                width="430"
                height="40"
                rx="3"
                fill="url(#yrs24b-ivory)"
                stroke="#9C8D73"
                strokeWidth={1.4}
              />

              {/* Headjoint decorative tenon ring */}
              <rect
                x="212"
                y="49"
                width="18"
                height="50"
                rx="4"
                fill="url(#yrs24b-ring)"
                stroke="#8A7A61"
                strokeWidth={1.3}
              />

              {/* Footjoint & flared bell */}
              <path
                d="M 652 54 L 774 52 L 818 45 Q 828 45 828 56 L 828 92 Q 828 103 818 103 L 774 96 L 652 94 Z"
                fill="url(#yrs24b-ivory)"
                stroke="#9C8D73"
                strokeWidth={1.4}
              />
              {/* Footjoint decorative ring */}
              <rect
                x="644"
                y="49"
                width="18"
                height="50"
                rx="4"
                fill="url(#yrs24b-ring)"
                stroke="#8A7A61"
                strokeWidth={1.3}
              />
              {/* Flared bell ivory collar */}
              <rect
                x="814"
                y="43"
                width="14"
                height="62"
                rx="5"
                fill="url(#yrs24b-ring)"
                stroke="#8A7A61"
                strokeWidth={1.3}
              />
              {/* Bore opening hint */}
              <ellipse cx="828" cy="74" rx="4" ry="20" fill="#574B3A" opacity={0.55} />

              {/* Yamaha YRS-24B embossing label */}
              <text
                x="185"
                y="78"
                textAnchor="middle"
                fontSize="8"
                fontWeight="700"
                fontFamily="IBM Plex Mono, monospace"
                fill="#8A7A61"
                letterSpacing="0.08em"
              >
                YRS-24B
              </text>

              {/* Back Thumb Hole (0) — drawn beneath body with connecting stem */}
              <line x1="274" y1="94" x2="274" y2="114" stroke="#8A7A61" strokeWidth={1.4} />
              <RecorderToneHole
                cx={274}
                cy={126}
                r={12}
                state={recorderFingering.thumb}
                activeColor={activeColor}
                label="0 (T)"
                sublabel={recorderFingering.thumb === 'half' ? 'pinched' : 'back'}
                labelYOffset={25}
              />

              {/* Left Hand front holes (1, 2, 3) */}
              <RecorderToneHole
                cx={316}
                cy={74}
                r={11.5}
                state={recorderFingering.lh1 ? 'closed' : 'open'}
                activeColor={activeColor}
                label="1"
                sublabel="index"
                labelYOffset={38}
              />
              <RecorderToneHole
                cx={372}
                cy={74}
                r={11.5}
                state={recorderFingering.lh2 ? 'closed' : 'open'}
                activeColor={activeColor}
                label="2"
                sublabel="middle"
                labelYOffset={38}
              />
              <RecorderToneHole
                cx={428}
                cy={74}
                r={11.5}
                state={recorderFingering.lh3 ? 'closed' : 'open'}
                activeColor={activeColor}
                label="3"
                sublabel="ring"
                labelYOffset={38}
              />

              {/* Right Hand front holes (4, 5, double 6, double 7) */}
              <RecorderToneHole
                cx={522}
                cy={74}
                r={11.5}
                state={recorderFingering.rh1 ? 'closed' : 'open'}
                activeColor={activeColor}
                label="4"
                sublabel="index"
                labelYOffset={38}
              />
              <RecorderToneHole
                cx={578}
                cy={74}
                r={11.5}
                state={recorderFingering.rh2 ? 'closed' : 'open'}
                activeColor={activeColor}
                label="5"
                sublabel="middle"
                labelYOffset={38}
              />
              <RecorderToneHole
                cx={688}
                cy={74}
                r={11}
                state={recorderFingering.rh3}
                activeColor={activeColor}
                label="6"
                sublabel="double"
                labelYOffset={38}
                doubleHole
              />
              <RecorderToneHole
                cx={746}
                cy={74}
                r={11}
                state={recorderFingering.rh4}
                activeColor={activeColor}
                label="7"
                sublabel="double"
                labelYOffset={38}
                doubleHole
              />

              {/* Length ruler indicator along bottom */}
              <line x1="28" y1="166" x2="828" y2="166" stroke="#D6D3CD" strokeWidth={1} />
              <line x1="28" y1="162" x2="28" y2="170" stroke="#A8A29E" strokeWidth={1} />
              <line x1="828" y1="162" x2="828" y2="170" stroke="#A8A29E" strokeWidth={1} />
              <text
                x="560"
                y="163"
                textAnchor="middle"
                fontSize="8.5"
                fontFamily="IBM Plex Mono, monospace"
                fill="#78716C"
              >
                {YAMAHA_YRS24B_SPECS.lengthLabel} · {YAMAHA_YRS24B_SPECS.weightLabel} · Baroque (B)
              </text>
            </svg>
          ) : (
            /* Horizontal Boehm Concert Flute SVG */
            <svg
              viewBox="0 0 860 156"
              style={{
                width: `${Math.round(clampedScale * 100)}%`,
                minWidth: isPopup ? '460px' : '580px',
              }}
              className="h-auto block mx-auto select-none transition-[width] duration-150"
              role="img"
              aria-label={`Boehm flute fingering diagram for ${boehmFingering.label}: ${boehmFingering.summary}`}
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

              <text x="128" y="18" textAnchor="middle" fontSize="10" fontWeight="700" fontFamily="IBM Plex Mono, monospace" fill="#78716C" letterSpacing="0.06em">
                HEADJOINT
              </text>
              <text x="370" y="18" textAnchor="middle" fontSize="10" fontWeight="700" fontFamily="IBM Plex Mono, monospace" fill="#0F6B4E" letterSpacing="0.06em">
                LEFT HAND
              </text>
              <text x="576" y="18" textAnchor="middle" fontSize="10" fontWeight="700" fontFamily="IBM Plex Mono, monospace" fill="#1D4ED8" letterSpacing="0.06em">
                RIGHT HAND
              </text>
              <text x="764" y="18" textAnchor="middle" fontSize="10" fontWeight="700" fontFamily="IBM Plex Mono, monospace" fill="#78716C" letterSpacing="0.06em">
                FOOTJOINT
              </text>

              <line x1="476" y1="26" x2="476" y2="122" stroke="#D6D3CD" strokeWidth={1.2} strokeDasharray="3 3" />

              <rect x="24" y="55" width="20" height="34" rx="5" fill="url(#flute-cap)" stroke="#78716C" strokeWidth={1.2} />
              <rect x="44" y="56" width="790" height="32" rx="4" fill="url(#flute-silver)" stroke="#78716C" strokeWidth={1.3} />
              <rect x="218" y="54" width="10" height="36" rx="2" fill="#E7E5E0" stroke="#78716C" strokeWidth={1.1} />
              <rect x="692" y="54" width="10" height="36" rx="2" fill="#E7E5E0" stroke="#78716C" strokeWidth={1.1} />

              <ellipse cx="118" cy="72" rx="32" ry="13" fill="#EFECE6" stroke="#78716C" strokeWidth={1.2} />
              <ellipse cx="118" cy="72" rx="10" ry="6.2" fill="#292524" />
              <text x="118" y="108" textAnchor="middle" fontSize="9.5" fontFamily="IBM Plex Mono, monospace" fill="#78716C">
                Blow across
              </text>

              <line x1="242" y1="44" x2="806" y2="44" stroke="#A8A29E" strokeWidth={2.2} strokeLinecap="round" />

              <line x1="274" y1="88" x2="274" y2="106" stroke="#78716C" strokeWidth={1.4} />
              <KeyCircle cx={274} cy={116} r={11.5} pressed={boehmFingering.lhThumb} activeColor={activeColor} label="T (back)" labelYOffset={25} />
              <KeyCircle cx={302} cy={72} r={12.5} pressed={boehmFingering.lh1} activeColor={activeColor} label="1" labelYOffset={34} />
              <KeyCircle cx={352} cy={72} r={12.5} pressed={boehmFingering.lh2} activeColor={activeColor} label="2" labelYOffset={34} />
              <KeyCircle cx={402} cy={72} r={12.5} pressed={boehmFingering.lh3} activeColor={activeColor} label="3" labelYOffset={34} />

              <line x1="438" y1="88" x2="438" y2="102" stroke="#78716C" strokeWidth={1.4} />
              <g>
                <rect
                  x="424"
                  y="100"
                  width="28"
                  height="16"
                  rx="6"
                  fill={boehmFingering.lhPinky ? activeColor : '#FFFFFF'}
                  stroke={boehmFingering.lhPinky ? '#1C1917' : '#78716C'}
                  strokeWidth={boehmFingering.lhPinky ? 1.8 : 1.3}
                />
                <text x="438" y="130" textAnchor="middle" fontSize="9.5" fontWeight={boehmFingering.lhPinky ? '700' : '500'} fontFamily="IBM Plex Mono, monospace" fill={boehmFingering.lhPinky ? activeColor : '#78716C'}>
                  G♯
                </text>
              </g>

              <KeyCircle cx={516} cy={72} r={12.5} pressed={boehmFingering.rh1} activeColor={activeColor} label="1" labelYOffset={34} />
              <KeyCircle cx={566} cy={72} r={12.5} pressed={boehmFingering.rh2} activeColor={activeColor} label="2" labelYOffset={34} />
              <KeyCircle cx={616} cy={72} r={12.5} pressed={boehmFingering.rh3} activeColor={activeColor} label="3" labelYOffset={34} />

              <g>
                <path
                  d="M 716 60 L 746 60 Q 752 60 752 66 L 752 78 Q 752 84 746 84 L 716 84 Q 710 84 710 78 L 710 66 Q 710 60 716 60 Z"
                  fill={boehmFingering.rhEb ? activeColor : '#FFFFFF'}
                  stroke={boehmFingering.rhEb ? '#1C1917' : '#78716C'}
                  strokeWidth={boehmFingering.rhEb ? 1.8 : 1.3}
                />
                <text x="731" y="76" textAnchor="middle" fontSize="10" fontWeight="700" fontFamily="IBM Plex Mono, monospace" fill={boehmFingering.rhEb ? '#FFFFFF' : '#57534E'}>
                  E♭
                </text>
                <text x="731" y="106" textAnchor="middle" fontSize="9" fontFamily="IBM Plex Mono, monospace" fill={boehmFingering.rhEb ? activeColor : '#78716C'}>
                  pinky
                </text>
              </g>

              <g>
                <rect x="764" y="60" width="26" height="24" rx="5" fill={boehmFingering.rhC ? activeColor : '#FFFFFF'} stroke={boehmFingering.rhC ? '#1C1917' : '#78716C'} strokeWidth={boehmFingering.rhC ? 1.8 : 1.3} />
                <text x="777" y="76" textAnchor="middle" fontSize="10" fontWeight="700" fontFamily="IBM Plex Mono, monospace" fill={boehmFingering.rhC ? '#FFFFFF' : '#57534E'}>
                  C
                </text>
              </g>
              <g>
                <rect x="796" y="60" width="26" height="24" rx="5" fill={boehmFingering.rhCSharp ? activeColor : '#FFFFFF'} stroke={boehmFingering.rhCSharp ? '#1C1917' : '#78716C'} strokeWidth={boehmFingering.rhCSharp ? 1.8 : 1.3} />
                <text x="809" y="76" textAnchor="middle" fontSize="9.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace" fill={boehmFingering.rhCSharp ? '#FFFFFF' : '#57534E'}>
                  C♯
                </text>
              </g>
            </svg>
          )}
        </div>

        {/* Clickable Note Range Pad */}
        <div className="pt-2 border-t border-[var(--cn-border)] space-y-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {naturalNotes.map((midi) => {
              const displayLabel = isRecorder
                ? midiToNoteLabel(midi - 12) // show written pitch C4-D6
                : midiToNoteLabel(midi);
              const isTarget = currentMidi === midi;
              const isWrong = isWrongNote && detectedMidi === midi && !isTarget;
              const noteColor = colorNotes ? getNoteColorByMidi(midi, isDarkTheme) : '#0F6B4E';

              return (
                <button
                  key={midi}
                  type="button"
                  title={isRecorder ? `Written ${displayLabel} · sounds ${midiToNoteLabel(midi)}` : displayLabel}
                  onClick={() => onPlayNote(midi)}
                  style={
                    isTarget
                      ? { backgroundColor: noteColor, borderColor: noteColor, color: '#FFFFFF' }
                      : isWrong
                      ? { borderColor: 'var(--cn-danger)', color: 'var(--cn-danger)', backgroundColor: 'var(--cn-danger-soft)' }
                      : colorNotes
                      ? { borderColor: `${noteColor}66`, color: noteColor, backgroundColor: 'var(--cn-surface)' }
                      : undefined
                  }
                  className={`px-2.5 py-1.5 rounded-lg border text-xs font-mono font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    isTarget || isWrong
                      ? ''
                      : 'border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink)] hover:bg-[var(--cn-surface-muted)]'
                  }`}
                >
                  {displayLabel}
                </button>
              );
            })}
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-medium text-[var(--cn-ink-subtle)] mr-1">Accidentals:</span>
            {sharpNotes.map((midi) => {
              const displayLabel = (isRecorder ? midiToNoteLabel(midi - 12) : midiToNoteLabel(midi)).replace(
                '#',
                '♯'
              );
              const isTarget = currentMidi === midi;
              const isWrong = isWrongNote && detectedMidi === midi && !isTarget;
              const noteColor = colorNotes ? getNoteColorByMidi(midi, isDarkTheme) : '#1C1917';

              return (
                <button
                  key={midi}
                  type="button"
                  title={isRecorder ? `Written ${displayLabel} · sounds ${midiToNoteLabel(midi).replace('#', '♯')}` : displayLabel}
                  onClick={() => onPlayNote(midi)}
                  style={
                    isTarget
                      ? { backgroundColor: noteColor, borderColor: noteColor, color: '#FFFFFF' }
                      : isWrong
                      ? { borderColor: 'var(--cn-danger)', color: 'var(--cn-danger)', backgroundColor: 'var(--cn-danger-soft)' }
                      : undefined
                  }
                  className={`px-2 py-1 rounded-md border text-[11px] font-mono font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    isTarget || isWrong
                      ? ''
                      : 'border-[var(--cn-border-strong)] bg-[#292524] text-white hover:bg-[#44403C]'
                  }`}
                >
                  {displayLabel}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Compact legend */}
      <div className="mt-2.5 min-h-[20px] flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--cn-ink-muted)]">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
          <span className="whitespace-nowrap">
            <span
              className="inline-block w-2.5 h-2.5 rounded-full mr-1.5 align-middle"
              style={{ backgroundColor: activeColor }}
            />
            {isRecorder ? 'Covered hole' : 'Closed (pressed) key'}
          </span>
          {isRecorder && (
            <span className="whitespace-nowrap">
              <span
                className="inline-block w-2.5 h-2.5 rounded-full mr-1.5 align-middle border border-[var(--cn-ink)]"
                style={{ background: `linear-gradient(90deg, ${activeColor} 50%, #FFFFFF 50%)` }}
              />
              Half-hole / pinched thumb
            </span>
          )}
          <span className="whitespace-nowrap">
            <span className="inline-block w-2.5 h-2.5 rounded-full border border-[var(--cn-ink-subtle)] bg-white mr-1.5 align-middle" />
            {isRecorder ? 'Open hole' : 'Open key'}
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
            Heard: {detectedMidi !== null ? midiToNoteLabel(detectedMidi).replace('#', '♯') : 'C5'}
          </span>
        </div>
        <span className="font-mono text-[11px] text-[var(--cn-ink-subtle)] whitespace-nowrap">
          {isRecorder ? 'Yamaha YRS-24B · A4 = 442 Hz · 8va sounding' : 'Concert pitch (A4 = 440 Hz)'}
        </span>
      </div>
      </>
      )}
    </div>
  );
};
