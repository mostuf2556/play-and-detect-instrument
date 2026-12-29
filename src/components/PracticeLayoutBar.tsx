import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Columns2,
  Eye,
  EyeOff,
  LayoutGrid,
  RotateCcw,
  Rows3,
  SlidersHorizontal,
} from 'lucide-react';
import {
  InstrumentMode,
  PracticePanelId,
  WorkspaceLayoutMode,
  WorkspaceLayoutState,
} from '../types/music';

const PANEL_LABELS: Record<PracticePanelId, string> = {
  score: 'Score',
  detection: 'Detection',
  instrument: 'Instrument',
  lhOptions: 'LH Chords',
  coach: 'Coach',
  tips: 'Tips',
  logs: 'Logs',
};

interface PracticeLayoutBarProps {
  layout: WorkspaceLayoutState;
  instrument: InstrumentMode;
  onSelectMode: (mode: WorkspaceLayoutMode) => void;
  onTogglePanel: (id: PracticePanelId) => void;
  onMovePanel: (id: PracticePanelId, dir: -1 | 1) => void;
  onTogglePanelSpan: (id: PracticePanelId) => void;
  onResetLayout: () => void;
}

export const PracticeLayoutBar: React.FC<PracticeLayoutBarProps> = ({
  layout,
  instrument,
  onSelectMode,
  onTogglePanel,
  onMovePanel,
  onTogglePanelSpan,
  onResetLayout,
}) => {
  const [customizeOpen, setCustomizeOpen] = useState(false);

  const applicablePanels = layout.panels.filter(
    (p) => p.id !== 'lhOptions' || instrument === 'piano'
  );

  const getPanelLabel = (id: PracticePanelId): string => {
    if (id === 'instrument') {
      return instrument === 'piano'
        ? 'Keyboard'
        : instrument === 'flute'
        ? 'Flute keys'
        : 'Fretboard';
    }
    return PANEL_LABELS[id];
  };

  return (
    <div className="bg-white border border-[#E5E2DC] rounded-xl px-3 py-2 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        {/* Preset layout switcher */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-semibold text-[#78716C] mr-0.5">Layout</span>
          <div className="inline-flex items-center p-0.5 bg-[#ECEAE4] rounded-lg">
            {(
              [
                ['compact', 'Compact', LayoutGrid],
                ['split', 'Split', Columns2],
                ['stack', 'Stack', Rows3],
              ] as const
            ).map(([mode, label, Icon]) => (
              <button
                key={mode}
                type="button"
                onClick={() => onSelectMode(mode)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  layout.mode === mode
                    ? 'bg-white text-[#1C1917] shadow-sm'
                    : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Composable panel visibility toggles */}
        <div className="flex flex-wrap items-center gap-1">
          {applicablePanels.map((panel) => (
            <button
              key={panel.id}
              type="button"
              onClick={() => onTogglePanel(panel.id)}
              title={`${panel.visible ? 'Hide' : 'Show'} ${getPanelLabel(panel.id)}`}
              className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                panel.visible
                  ? 'border-[#D6D3CD] bg-[#FBFAF7] text-[#1C1917] hover:bg-[#EFECE6]'
                  : 'border-transparent bg-transparent text-[#A8A29E] hover:text-[#57534E] hover:bg-[#F3F1EC]'
              }`}
            >
              {panel.visible ? (
                <Eye className="w-3 h-3 text-[#0F6B4E]" />
              ) : (
                <EyeOff className="w-3 h-3" />
              )}
              {getPanelLabel(panel.id)}
            </button>
          ))}
        </div>

        {/* Arrange drawer toggle */}
        <button
          type="button"
          onClick={() => setCustomizeOpen((v) => !v)}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            customizeOpen
              ? 'border-[#1C1917] bg-[#1C1917] text-white'
              : 'border-[#E5E2DC] bg-white text-[#57534E] hover:text-[#1C1917] hover:bg-[#F8F7F4]'
          }`}
        >
          <SlidersHorizontal className="w-3 h-3" />
          Arrange
        </button>
      </div>

      {/* Expandable reorder & column-span controls */}
      {customizeOpen && (
        <div className="pt-2.5 border-t border-[#EFECE6] space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[11px] text-[#57534E]">
              Reorder panels or set <strong className="text-[#1C1917]">Half</strong> width to view two modules side-by-side (e.g. Score bar next to Instrument pressings).
            </p>
            <button
              type="button"
              onClick={onResetLayout}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-[#57534E] hover:text-[#1C1917] underline underline-offset-2 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              Reset layout
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-1.5">
            {applicablePanels.map((panel) => {
              const globalIdx = layout.panels.findIndex((p) => p.id === panel.id);
              const isFirst = globalIdx === 0;
              const isLast = globalIdx === layout.panels.length - 1;
              return (
                <div
                  key={panel.id}
                  className={`flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs ${
                    panel.visible
                      ? 'border-[#E5E2DC] bg-[#FBFAF7] text-[#1C1917]'
                      : 'border-dashed border-[#E5E2DC] bg-white text-[#A8A29E]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onTogglePanel(panel.id)}
                    className="font-semibold truncate cursor-pointer text-left flex-1"
                  >
                    {getPanelLabel(panel.id)}
                  </button>
                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onTogglePanelSpan(panel.id)}
                      title={`Switch ${getPanelLabel(panel.id)} width`}
                      className="px-1.5 py-0.5 text-[10px] font-mono font-semibold rounded border border-[#D6D3CD] bg-white text-[#57534E] hover:text-[#1C1917] cursor-pointer"
                    >
                      {panel.span === 'half' ? '1/2' : 'Full'}
                    </button>
                    <button
                      type="button"
                      disabled={isFirst}
                      onClick={() => onMovePanel(panel.id, -1)}
                      aria-label={`Move ${getPanelLabel(panel.id)} up`}
                      className="p-0.5 rounded text-[#57534E] hover:bg-[#ECEAE4] disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowUp className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      disabled={isLast}
                      onClick={() => onMovePanel(panel.id, 1)}
                      aria-label={`Move ${getPanelLabel(panel.id)} down`}
                      className="p-0.5 rounded text-[#57534E] hover:bg-[#ECEAE4] disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowDown className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
