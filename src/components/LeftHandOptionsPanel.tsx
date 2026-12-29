import React from 'react';
import { RotateCcw, Volume2 } from 'lucide-react';
import {
  ChordOption,
  LeftHandOption,
  formatShortNoteName,
  getAllLeftHandOptionsForChord,
  parseKeySignature,
} from '../music/pianoHarmony';
import { LeftHandStyleId } from '../types/music';

interface LeftHandOptionsPanelProps {
  /** The right-hand note currently driving the suggestions (from song cursor or pressed key) */
  rightHandMidi: number;
  /** True if the user clicked a custom key on the piano keyboard instead of the current song note */
  isCustomPress: boolean;
  keySignature: string;
  chordOptions: ChordOption[];
  selectedChordId: string;
  onSelectChord: (chord: ChordOption) => void;
  selectedStyle: LeftHandStyleId;
  onSelectStyle: (style: LeftHandStyleId, option: LeftHandOption) => void;
  onAuditionOption: (option: LeftHandOption) => void;
  onResetToSongNote: () => void;
}

const DIFFICULTY_STYLES: Record<LeftHandOption['difficulty'], string> = {
  Easy: 'bg-[#0F6B4E]/10 text-[#0F6B4E]',
  Smooth: 'bg-[#1D4ED8]/10 text-[#1D4ED8]',
  Classic: 'bg-[#B45309]/10 text-[#92400E]',
  Full: 'bg-[#1C1917]/10 text-[#1C1917]',
};

export const LeftHandOptionsPanel: React.FC<LeftHandOptionsPanelProps> = ({
  rightHandMidi,
  isCustomPress,
  keySignature,
  chordOptions,
  selectedChordId,
  onSelectChord,
  selectedStyle,
  onSelectStyle,
  onAuditionOption,
  onResetToSongNote,
}) => {
  const parsedKey = parseKeySignature(keySignature);
  const activeChord =
    chordOptions.find((c) => c.id === selectedChordId) ?? chordOptions[0];
  const allOptions = activeChord ? getAllLeftHandOptionsForChord(activeChord) : [];
  const rhLabel = formatShortNoteName(rightHandMidi);

  if (!activeChord) return null;

  return (
    <div className="mt-6 rounded-2xl border border-[#E5E2DC] bg-white p-4 sm:p-5 space-y-4">
      {/* Header describing what RH press is driving the left-hand options */}
      <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-[#EFECE6]">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-serif text-lg font-semibold text-[#1C1917]">
              Left-Hand Options
            </h3>
            <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-[#0F6B4E]/10 text-[#0F6B4E] font-mono text-xs font-semibold">
              RH press: {rhLabel}
            </span>
            <span className="text-xs text-[#78716C]">in {parsedKey.label}</span>
          </div>
          <p className="text-xs text-[#57534E]">
            {isCustomPress
              ? `Showing left-hand chords and accompaniment styles that fit your pressed ${rhLabel} key.`
              : `Choose which chord and playing style to use with your left hand when pressing ${rhLabel}. Your choice updates both the keyboard and the Grand Staff.`}
          </p>
        </div>

        {isCustomPress && (
          <button
            type="button"
            onClick={onResetToSongNote}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-[#D6D3CD] bg-[#FBFAF7] text-[#44403C] hover:bg-[#EFECE6] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Sync to song note
          </button>
        )}
      </div>

      {/* Step 1: Pick which chord harmonizes the pressed right-hand note */}
      <div className="space-y-2">
        <span className="text-xs font-medium text-[#57534E]">
          1. Pick a chord that fits <strong className="text-[#1C1917]">{rhLabel}</strong>
        </span>
        <div className="flex flex-wrap gap-2">
          {chordOptions.map((chord) => {
            const isSelected = chord.id === activeChord.id;
            return (
              <button
                key={chord.id}
                type="button"
                onClick={() => onSelectChord(chord)}
                className={`flex items-center gap-2.5 px-3 py-2 rounded-xl border text-left transition-all cursor-pointer ${
                  isSelected
                    ? 'border-[#1D4ED8] bg-[#EFF6FF] shadow-sm'
                    : 'border-[#E5E2DC] bg-[#FBFAF7] hover:bg-[#F3F1EC]'
                }`}
              >
                <span
                  className={`font-serif text-base font-bold ${
                    isSelected ? 'text-[#1D4ED8]' : 'text-[#1C1917]'
                  }`}
                >
                  {chord.symbol}
                </span>
                <div className="leading-tight">
                  <div className="font-mono text-[10px] font-semibold text-[#78716C]">
                    {chord.roman}
                  </div>
                  <div className="text-[11px] text-[#57534E]">{chord.feel}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Step 2: Pick how to play that chord with the left hand */}
      <div className="space-y-2">
        <span className="text-xs font-medium text-[#57534E]">
          2. Choose how to play <strong className="text-[#1D4ED8]">{activeChord.symbol}</strong> with your left hand
        </span>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {allOptions.map((opt) => {
            const isActive = opt.id === selectedStyle;
            return (
              <div
                key={opt.id}
                role="button"
                tabIndex={0}
                onClick={() => onSelectStyle(opt.id, opt)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectStyle(opt.id, opt);
                  }
                }}
                className={`group flex flex-col justify-between gap-2.5 p-3 rounded-xl border transition-all cursor-pointer ${
                  isActive
                    ? 'border-[#1D4ED8] bg-[#EFF6FF]/75 ring-1 ring-[#1D4ED8]/25'
                    : 'border-[#E5E2DC] bg-[#FBFAF7] hover:border-[#C7C3BA] hover:bg-[#F5F3EE]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`text-sm font-semibold ${
                          isActive ? 'text-[#1D4ED8]' : 'text-[#1C1917]'
                        }`}
                      >
                        {opt.label}
                      </span>
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${DIFFICULTY_STYLES[opt.difficulty]}`}
                      >
                        {opt.difficulty}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#57534E] mt-1 leading-snug">
                      {opt.description}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onAuditionOption(opt);
                    }}
                    title={`Hear ${opt.label} with right-hand ${rhLabel}`}
                    aria-label={`Hear ${opt.label} with right-hand ${rhLabel}`}
                    className={`p-1.5 rounded-lg border transition-colors shrink-0 cursor-pointer ${
                      isActive
                        ? 'border-[#1D4ED8]/40 bg-white text-[#1D4ED8] hover:bg-[#DBEAFE]'
                        : 'border-[#D6D3CD] bg-white text-[#44403C] hover:text-[#1D4ED8] hover:border-[#1D4ED8]/40'
                    }`}
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Exact keys & fingers for the left hand */}
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#E5E2DC]/80">
                  <span className="font-mono text-[11px] font-semibold text-[#1C1917] tracking-tight">
                    {opt.noteLabels.join(
                      opt.id === 'broken-arpeggio' || opt.id === 'alberti' ? ' → ' : ' + '
                    )}
                  </span>
                  <span className="font-mono text-[10px] text-[#1D4ED8] font-medium whitespace-nowrap">
                    LH {opt.fingers.join('·')}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
