import React, { useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileJson,
  FileMusic,
  Upload,
  X,
} from 'lucide-react';
import { InstrumentMode, Song } from '../types/music';
import { copyTextToClipboard } from '../services/diagnosticLog';
import {
  buildBlankSongTemplate,
  downloadCustomSongsBundle,
  downloadSongJson,
  exportSongToJson,
  exportSongToMidi,
  parseImportedJsonSongs,
  parseImportedMidiFile,
} from '../services/songPortability';

interface ImportExportSongModalProps {
  isOpen: boolean;
  activeSong: Song;
  customSongs: Song[];
  instrument: InstrumentMode;
  onClose: () => void;
  onImportSongs: (songs: Song[]) => void;
}

export const ImportExportSongModal: React.FC<ImportExportSongModalProps> = ({
  isOpen,
  activeSong,
  customSongs,
  instrument,
  onClose,
  onImportSongs,
}) => {
  const [pastedJson, setPastedJson] = useState('');
  const [copiedJson, setCopiedJson] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!isOpen) return null;

  const playableCount = activeSong.events.filter((e) => !e.isRest).length;

  const handleCopyCurrentJson = async () => {
    const ok = await copyTextToClipboard(exportSongToJson(activeSong));
    if (ok) {
      setCopiedJson(true);
      window.setTimeout(() => setCopiedJson(false), 1800);
    }
  };

  const handleImportText = () => {
    setImportError(null);
    const trimmed = pastedJson.trim();
    if (!trimmed) {
      setImportError('Paste song JSON or upload a .json / .mid file first.');
      return;
    }
    try {
      const imported = parseImportedJsonSongs(trimmed);
      onImportSongs(imported);
      setPastedJson('');
      onClose();
    } catch (err) {
      setImportError(err instanceof Error ? err.message : String(err));
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setImportError(null);
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const lower = file.name.toLowerCase();
      if (lower.endsWith('.mid') || lower.endsWith('.midi')) {
        const buf = await file.arrayBuffer();
        const song = parseImportedMidiFile(new Uint8Array(buf), file.name, instrument);
        onImportSongs([song]);
        onClose();
      } else {
        const text = await file.text();
        const imported = parseImportedJsonSongs(text);
        onImportSongs(imported);
        onClose();
      }
    } catch (err) {
      setImportError(err instanceof Error ? err.message : String(err));
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1C1917]/40 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Import or export song"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl max-h-[92vh] overflow-y-auto bg-white border border-[#E5E2DC] rounded-2xl shadow-2xl">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#EFECE6]">
          <div>
            <h2 className="font-serif text-xl font-semibold text-[#1C1917]">
              Import &amp; Export Song
            </h2>
            <p className="text-xs text-[#78716C] mt-0.5">
              Save any song as JSON or MIDI, or import your own `.json` / `.mid` files into Practice.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close import and export modal"
            className="p-1.5 rounded-lg text-[#57534E] hover:bg-[#F3F1EC] hover:text-[#1C1917] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-6">
          {/* Export Active Song */}
          <div className="rounded-xl border border-[#E5E2DC] bg-[#FBFAF7] p-4 space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <div className="text-xs font-medium text-[#78716C]">Export active song</div>
                <div className="font-serif text-lg font-semibold text-[#1C1917]">
                  {activeSong.title}
                </div>
              </div>
              <span className="font-mono text-xs tabular-nums text-[#57534E]">
                {activeSong.totalMeasures} bars · {playableCount} notes · {activeSong.defaultBpm} BPM
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => downloadSongJson(activeSong)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#0F6B4E] text-white hover:bg-[#0B543D] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <FileJson className="w-3.5 h-3.5" />
                Export .corda.json
              </button>
              <button
                type="button"
                onClick={() => exportSongToMidi(activeSong, instrument)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-[#D6D3CD] bg-white text-[#1C1917] hover:bg-[#F3F1EC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <FileMusic className="w-3.5 h-3.5" />
                Export .mid
              </button>
              <button
                type="button"
                onClick={handleCopyCurrentJson}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-[#D6D3CD] bg-white text-[#44403C] hover:bg-[#F3F1EC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {copiedJson ? <Check className="w-3.5 h-3.5 text-[#0F6B4E]" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedJson ? 'Copied JSON' : 'Copy JSON'}
              </button>
              {customSongs.length > 0 && (
                <button
                  type="button"
                  onClick={() => downloadCustomSongsBundle(customSongs)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-[#D6D3CD] bg-white text-[#44403C] hover:bg-[#F3F1EC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export all custom ({customSongs.length})
                </button>
              )}
            </div>
          </div>

          {/* Import File or JSON */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-[#1C1917]">Import a song</h3>
                <p className="text-xs text-[#78716C]">
                  Upload a `.json` / `.corda.json` song file or a Standard `.mid` / `.midi` file.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,.corda.json,.mid,.midi,application/json,audio/midi"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#1C1917] text-white hover:bg-[#292524] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Choose file (.json / .mid)
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="import-song-json" className="text-xs font-medium text-[#57534E]">
                  Or paste song JSON
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setPastedJson(buildBlankSongTemplate());
                    setImportError(null);
                  }}
                  className="text-xs text-[#0F6B4E] hover:underline cursor-pointer"
                >
                  Load sample template
                </button>
              </div>
              <textarea
                id="import-song-json"
                value={pastedJson}
                onChange={(e) => {
                  setPastedJson(e.target.value);
                  setImportError(null);
                }}
                rows={7}
                spellCheck={false}
                placeholder='Paste exported JSON or { "title": "My Song", "events": [{ "writtenNote": "C4", "beats": 1 }] }'
                className="w-full p-3 text-xs font-mono rounded-xl border border-[#D6D3CD] bg-[#FBFAF7] text-[#1C1917] placeholder:text-[#A8A29E] focus:outline-none focus:ring-2 focus:ring-[#0F6B4E]/30 focus:border-[#0F6B4E]"
              />
            </div>

            {importError && (
              <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs font-medium text-[#991B1B]">
                {importError}
              </div>
            )}

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#EFECE6]">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-semibold rounded-lg border border-[#D6D3CD] bg-white text-[#44403C] hover:bg-[#F3F1EC] transition-colors cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={handleImportText}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[#0F6B4E] text-white hover:bg-[#0B543D] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Upload className="w-3.5 h-3.5" />
                Import pasted JSON
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
