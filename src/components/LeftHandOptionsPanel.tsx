import React, { useState } from 'react';
import { ChevronDown, ChevronRight, ChevronUp, RotateCcw, Volume2 } from 'lucide-react';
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
  handPractice?: 'right' | 'both' | 'left';
  onSelectHandPractice?: (mode: 'right' | 'both' | 'left') => void;
  topMenu?: boolean;
  expanded?: boolean;
  onToggleExpand?: () => void;
}

const DIFFICULTY_STYLES: Record<LeftHandOption['difficulty'], string> = {
  Easy: 'bg-[var(--cn-accent-soft)] text-[var(--cn-accent)]',
  Smooth: 'bg-[var(--cn-accent-2-soft)] text-[var(--cn-accent-2)]',
  Classic: 'bg-[var(--cn-warn-soft)] text-[var(--cn-warn)]',
  Full: 'bg-[var(--cn-surface-well)] text-[var(--cn-ink)]',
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
  handPractice,
  onSelectHandPractice,
  topMenu = false,
  expanded = false,
  onToggleExpand,
}) => {
  const [chordAccordionOpen, setChordAccordionOpen] = useState(true);
  const [patternAccordionOpen, setPatternAccordionOpen] = useState(false);

  const parsedKey = parseKeySignature(keySignature);
  const activeChord =
    chordOptions.find((c) => c.id === selectedChordId) ?? chordOptions[0];
  const allOptions = activeChord ? getAllLeftHandOptionsForChord(activeChord) : [];
  const activeOption =
    allOptions.find((o) => o.id === selectedStyle) ?? allOptions[0] ?? null;
  const rhLabel = formatShortNoteName(rightHandMidi);

  if (!activeChord) return null;

  const bothAccordionsOpen = chordAccordionOpen && patternAccordionOpen;
  const toggleBothAccordions = () => {
    const next = !bothAccordionsOpen;
    setChordAccordionOpen(next);
    setPatternAccordionOpen(next);
  };

  const renderAccordionSections = (compactGrid: boolean) => (
    <div className="space-y-2">
      {/* Accordion 1: Chord for RH */}
      <div className="rounded-xl border border-[var(--cn-border)] bg-[var(--cn-surface-soft)] overflow-hidden">
        <button
          type="button"
          onClick={() => setChordAccordionOpen((prev) => !prev)}
          aria-expanded={chordAccordionOpen}
          className="w-full flex items-center justify-between gap-2 px-3 py-2 text-left hover:bg-[var(--cn-surface-muted)] transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2 min-w-0">
            {chordAccordionOpen ? (
              <ChevronDown className="w-3.5 h-3.5 text-[var(--cn-ink-muted)] shrink-0" />
            ) : (
              <ChevronRight className="w-3.5 h-3.5 text-[var(--cn-ink-muted)] shrink-0" />
            )}
            <span className="text-xs font-semibold text-[var(--cn-ink)] truncate">
              1. Harmony Chord for RH {rhLabel}
            </span>
          </div>
          <span className="font-mono text-[11px] font-semibold text-[var(--cn-accent-2)] whitespace-nowrap shrink-0">
            {activeChord.symbol} ({activeChord.roman})
          </span>
        </button>

        {chordAccordionOpen && (
          <div className="px-3 pb-2.5 pt-1.5 border-t border-[var(--cn-border-subtle)] flex flex-wrap gap-1.5">
            {chordOptions.map((chord) => {
              const isSelected = chord.id === activeChord.id;
              return (
                <button
                  key={chord.id}
                  type="button"
                  onClick={() => onSelectChord(chord)}
                  className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-left transition-all cursor-pointer ${
                    isSelected
                      ? 'border-[var(--cn-accent-2)] bg-[var(--cn-accent-2-soft)] shadow-xs'
                      : 'border-[var(--cn-border)] bg-[var(--cn-surface)] hover:bg-[var(--cn-surface-muted)]'
                  }`}
                >
                  <span
                    className={`font-serif text-sm font-bold ${
                      isSelected ? 'text-[var(--cn-accent-2)]' : 'text-[var(--cn-ink)]'
                    }`}
                  >
                    {chord.symbol}
                  </span>
                  <div className="leading-tight">
                    <div className="font-mono text-[10px] font-semibold text-[var(--cn-ink-subtle)]">
                      {chord.roman}
                    </div>
                    <div className="text-[10px] text-[var(--cn-ink-muted)]">{chord.feel}</div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Accordion 2: Left-Hand Accompaniment Pattern */}
      <div className="rounded-xl border border-[var(--cn-border)] bg-[var(--cn-surface-soft)] overflow-hidden">
        <div className="flex items-center justify-between gap-2 px-3 py-2 hover:bg-[var(--cn-surface-muted)] transition-colors">
          <button
            type="button"
            onClick={() => setPatternAccordionOpen((prev) => !prev)}
            aria-expanded={patternAccordionOpen}
            className="flex-1 flex items-center justify-between gap-2 text-left min-w-0 cursor-pointer"
          >
            <div className="flex items-center gap-2 min-w-0">
              {patternAccordionOpen ? (
                <ChevronDown className="w-3.5 h-3.5 text-[var(--cn-ink-muted)] shrink-0" />
              ) : (
                <ChevronRight className="w-3.5 h-3.5 text-[var(--cn-ink-muted)] shrink-0" />
              )}
              <span className="text-xs font-semibold text-[var(--cn-ink)] truncate">
                2. Left-Hand Pattern ({activeChord.symbol})
              </span>
            </div>
            {activeOption && (
              <span className="font-mono text-[11px] font-medium text-[var(--cn-ink-muted)] whitespace-nowrap shrink-0">
                {activeOption.label} · {activeOption.noteLabels.join(' ')}
              </span>
            )}
          </button>

          {activeOption && (
            <button
              type="button"
              onClick={() => onAuditionOption(activeOption)}
              title={`Hear ${activeOption.label} with ${rhLabel}`}
              aria-label={`Hear ${activeOption.label} with ${rhLabel}`}
              className="p-1 rounded-md border border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink-2)] hover:text-[var(--cn-accent-2)] cursor-pointer shrink-0"
            >
              <Volume2 className="w-3 h-3" />
            </button>
          )}
        </div>

        {patternAccordionOpen && (
          <div
            className={`px-3 pb-3 pt-2 border-t border-[var(--cn-border-subtle)] grid gap-2 ${
              compactGrid
                ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
                : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
            }`}
          >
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
                  className={`group flex flex-col justify-between gap-2 p-2.5 rounded-xl border transition-all cursor-pointer ${
                    isActive
                      ? 'border-[var(--cn-accent-2)] bg-[var(--cn-accent-2-soft)] ring-1 ring-[var(--cn-accent-2)]/25'
                      : 'border-[var(--cn-border)] bg-[var(--cn-surface)] hover:border-[var(--cn-border-strong)] hover:bg-[var(--cn-surface-muted)]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span
                          className={`text-xs font-semibold ${
                            isActive ? 'text-[var(--cn-accent-2)]' : 'text-[var(--cn-ink)]'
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
                      <p className="text-[11px] text-[var(--cn-ink-muted)] mt-0.5 leading-snug line-clamp-2">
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
                          ? 'border-[var(--cn-accent-2)]/40 bg-[var(--cn-surface)] text-[var(--cn-accent-2)]'
                          : 'border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink-2)] hover:text-[var(--cn-accent-2)]'
                      }`}
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[var(--cn-border-subtle)]">
                    <span className="font-mono text-[11px] font-semibold text-[var(--cn-ink)] tracking-tight">
                      {opt.noteLabels.join(
                        opt.id === 'broken-arpeggio' || opt.id === 'alberti' ? ' → ' : ' + '
                      )}
                    </span>
                    <span className="font-mono text-[10px] text-[var(--cn-accent-2)] font-medium whitespace-nowrap">
                      LH {opt.fingers.join('·')}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );

  if (topMenu) {
    return (
      <div
        className={`rounded-2xl border bg-[var(--cn-surface)] px-3 py-2 sm:px-4 sm:py-2.5 shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-colors ${
          handPractice === 'left'
            ? 'border-[var(--cn-accent-2)]/50 bg-[var(--cn-accent-2-soft)]'
            : 'border-[var(--cn-border)]'
        }`}
        aria-label="Piano left-hand options top menu"
      >
        {/* Single-line compact piano control bar */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <span className="font-serif text-sm font-semibold text-[var(--cn-ink)] whitespace-nowrap">
              Piano Controls
            </span>
            <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-[var(--cn-accent-soft)] text-[var(--cn-accent)] font-mono text-[11px] font-semibold whitespace-nowrap">
              RH {rhLabel}
            </span>
            <span className="text-[11px] text-[var(--cn-ink-subtle)] hidden lg:inline whitespace-nowrap">
              {parsedKey.label}
            </span>

            {onSelectHandPractice && (
              <div
                className="inline-flex items-center p-0.5 bg-[var(--cn-surface-well)] rounded-lg shrink-0"
                role="group"
                aria-label="Piano hand mode"
                title="Choose which hand(s) advance the cursor (both hands stay visible on staff & keyboard)"
              >
                {(
                  [
                    ['left', 'Left'],
                    ['both', 'Both'],
                    ['right', 'Right'],
                  ] as const
                ).map(([mode, label]) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => onSelectHandPractice(mode)}
                    className={`px-2 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                      handPractice === mode
                        ? mode === 'left'
                          ? 'bg-[var(--cn-accent-2)] text-white shadow-sm'
                          : 'bg-[var(--cn-surface)] text-[var(--cn-ink)] shadow-sm'
                        : 'text-[var(--cn-ink-muted)] hover:text-[var(--cn-ink)]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}

            {isCustomPress && (
              <button
                type="button"
                onClick={onResetToSongNote}
                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-lg border border-[var(--cn-border-strong)] bg-[var(--cn-surface-soft)] text-[var(--cn-ink-2)] hover:bg-[var(--cn-surface-well)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3 h-3" />
                Sync
              </button>
            )}
          </div>

          {/* Right cluster: Quick Chord + Quick Style + Audition + Accordion Drawer toggle */}
          <div className="flex flex-wrap items-center gap-1.5 ml-auto">
            <div className="hidden sm:flex items-center gap-1" role="group" aria-label="Quick chord choices">
              {chordOptions.slice(0, 4).map((chord) => {
                const isSelected = chord.id === activeChord.id;
                return (
                  <button
                    key={chord.id}
                    type="button"
                    onClick={() => onSelectChord(chord)}
                    title={`${chord.symbol} (${chord.roman} · ${chord.feel})`}
                    className={`px-2 py-1 rounded-lg border text-xs font-serif font-bold transition-colors cursor-pointer whitespace-nowrap ${
                      isSelected
                        ? 'border-[var(--cn-accent-2)] bg-[var(--cn-accent-2-soft)] text-[var(--cn-accent-2)]'
                        : 'border-[var(--cn-border)] bg-[var(--cn-surface-soft)] text-[var(--cn-ink)] hover:bg-[var(--cn-surface-muted)]'
                    }`}
                  >
                    {chord.symbol}
                  </button>
                );
              })}
            </div>

            {activeOption && (
              <div className="inline-flex items-center gap-1">
                <label htmlFor="top-lh-style-select" className="sr-only">
                  Left-hand playing style
                </label>
                <select
                  id="top-lh-style-select"
                  value={selectedStyle}
                  onChange={(e) => {
                    const nextStyle = e.target.value as LeftHandStyleId;
                    const match = allOptions.find((o) => o.id === nextStyle);
                    if (match) onSelectStyle(nextStyle, match);
                  }}
                  className="px-2 py-1 text-xs font-semibold rounded-lg border border-[var(--cn-border-strong)] bg-[var(--cn-surface-soft)] text-[var(--cn-ink)] focus:outline-none focus:ring-2 focus:ring-[var(--cn-accent-2)]/30 cursor-pointer max-w-[190px]"
                >
                  {allOptions.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label} ({opt.noteLabels.join('·')})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => onAuditionOption(activeOption)}
                  title={`Hear ${activeOption.label} with ${rhLabel}`}
                  aria-label={`Hear ${activeOption.label} with ${rhLabel}`}
                  className="p-1.5 rounded-lg border border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink-2)] hover:text-[var(--cn-accent-2)] transition-colors cursor-pointer shrink-0"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {onToggleExpand && (
              <button
                type="button"
                onClick={onToggleExpand}
                aria-expanded={expanded}
                className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  expanded
                    ? 'border-[var(--cn-ink)] bg-[var(--cn-ink)] text-[var(--cn-canvas)]'
                    : 'border-[var(--cn-border-strong)] bg-[var(--cn-surface-soft)] text-[var(--cn-ink)] hover:bg-[var(--cn-surface-well)]'
                }`}
              >
                {expanded ? 'Fold' : 'Accordions'}
                {expanded ? (
                  <ChevronUp className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </button>
            )}
          </div>
        </div>

        {/* Fold/Unfold Accordion Menu */}
        {expanded && (
          <div className="mt-2.5 pt-2.5 border-t border-[var(--cn-border-subtle)] space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--cn-ink-muted)]">
              <span>
                {isCustomPress
                  ? `Showing left-hand chords and styles fitted to pressed ${rhLabel}.`
                  : `Pick a chord & pattern for ${rhLabel}; updates staff and keyboard.`}
              </span>
              <button
                type="button"
                onClick={toggleBothAccordions}
                className="text-[11px] font-semibold text-[var(--cn-accent-2)] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                {bothAccordionsOpen ? 'Fold all sections' : 'Unfold all sections'}
              </button>
            </div>
            {renderAccordionSections(true)}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="mt-4 rounded-2xl border border-[var(--cn-border)] bg-[var(--cn-surface)] p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[var(--cn-border-subtle)]">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-serif text-base font-semibold text-[var(--cn-ink)]">
            Left-Hand Options
          </h3>
          <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-[var(--cn-accent-soft)] text-[var(--cn-accent)] font-mono text-xs font-semibold">
            RH: {rhLabel}
          </span>
          <span className="text-xs text-[var(--cn-ink-subtle)]">{parsedKey.label}</span>
        </div>

        <div className="flex items-center gap-2">
          {isCustomPress && (
            <button
              type="button"
              onClick={onResetToSongNote}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-lg border border-[var(--cn-border-strong)] bg-[var(--cn-surface-soft)] text-[var(--cn-ink-2)] hover:bg-[var(--cn-surface-well)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Sync to song
            </button>
          )}
          <button
            type="button"
            onClick={toggleBothAccordions}
            className="text-xs font-semibold text-[var(--cn-accent-2)] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            {bothAccordionsOpen ? 'Fold all' : 'Unfold all'}
          </button>
        </div>
      </div>

      {renderAccordionSections(false)}
    </div>
  );
};

