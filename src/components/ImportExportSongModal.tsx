import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Download,
  FileJson,
  FileMusic,
  Pencil,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { InstrumentMode, Song } from '../types/music';
import { copyTextToClipboard } from '../services/diagnosticLog';
import {
  buildBlankSongTemplate,
  downloadCustomSongsBundle,
  downloadSongAbc,
  downloadSongJson,
  exportSongToJson,
  exportSongToMidi,
  looksLikeAbcNotation,
  looksLikeMusicXml,
  parseImportedAbcNotation,
  parseImportedJsonSongs,
  parseImportedMidiFile,
  parseImportedMusicXml,
  parseImportedMxlFile,
} from '../services/songPortability';

interface ImportExportSongModalProps {
  isOpen: boolean;
  initialTab?: 'import' | 'export';
  activeSong?: Song | null;
  existingSongs: Song[];
  customSongs: Song[];
  instrument: InstrumentMode;
  onClose: () => void;
  onImportSongs: (songs: Song[]) => void;
  onRenameCustomSong?: (songId: string, newTitle: string) => void;
}

function normalizeTitleKey(title: string): string {
  return title.trim().toLowerCase();
}

function suggestUniqueTitle(baseTitle: string, takenKeys: Set<string>): string {
  const clean = baseTitle.trim() || 'Imported Song';
  // Strip an existing trailing " (N)" so suggestions become "Name (2)", "Name (3)", etc.
  const root = clean.replace(/\s+\(\d+\)$/, '');
  let counter = 2;
  let candidate = `${root} (${counter})`;
  while (takenKeys.has(normalizeTitleKey(candidate))) {
    counter += 1;
    candidate = `${root} (${counter})`;
  }
  return candidate;
}

export const ImportExportSongModal: React.FC<ImportExportSongModalProps> = ({
  isOpen,
  initialTab = 'import',
  activeSong = null,
  existingSongs,
  customSongs,
  instrument,
  onClose,
  onImportSongs,
  onRenameCustomSong,
}) => {
  const [activeTab, setActiveTab] = useState<'import' | 'export'>(initialTab);
  const [pastedJson, setPastedJson] = useState('');
  const [stagedSongs, setStagedSongs] = useState<Song[]>([]);
  const [stagedSourceLabel, setStagedSourceLabel] = useState<string>('');
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [copiedJson, setCopiedJson] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const firstTitleInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      setImportError(null);
      setIsDraggingFile(false);
      setRenamingId(null);
    } else {
      setStagedSongs([]);
      setStagedSourceLabel('');
      setImportError(null);
    }
  }, [isOpen, initialTab]);

  useEffect(() => {
    if (stagedSongs.length > 0) {
      window.setTimeout(() => {
        firstTitleInputRef.current?.focus();
        firstTitleInputRef.current?.select();
      }, 30);
    }
  }, [stagedSongs.length]);

  const existingTitleKeys = useMemo(() => {
    const set = new Set<string>();
    for (const s of existingSongs) {
      set.add(normalizeTitleKey(s.title));
    }
    return set;
  }, [existingSongs]);

  const stagedValidation = useMemo(() => {
    const countsInBatch = new Map<string, number>();
    for (const s of stagedSongs) {
      const key = normalizeTitleKey(s.title);
      if (key) countsInBatch.set(key, (countsInBatch.get(key) ?? 0) + 1);
    }

    return stagedSongs.map((s) => {
      const key = normalizeTitleKey(s.title);
      const isEmpty = key.length === 0;
      const matchesExisting = !isEmpty && existingTitleKeys.has(key);
      const matchesBatch = !isEmpty && (countsInBatch.get(key) ?? 0) > 1;
      const isDuplicate = matchesExisting || matchesBatch;

      const takenKeys = new Set(existingTitleKeys);
      for (const other of stagedSongs) {
        if (other.id !== s.id) {
          const ok = normalizeTitleKey(other.title);
          if (ok) takenKeys.add(ok);
        }
      }
      const uniqueSuggestion = suggestUniqueTitle(s.title, takenKeys);

      return {
        isEmpty,
        matchesExisting,
        matchesBatch,
        isDuplicate,
        uniqueSuggestion,
      };
    });
  }, [stagedSongs, existingTitleKeys]);

  const hasDuplicateStaged = stagedValidation.some((v) => v.isDuplicate);
  const hasEmptyStaged = stagedValidation.some((v) => v.isEmpty);

  if (!isOpen) return null;

  const playableCount = activeSong ? activeSong.events.filter((e) => !e.isRest).length : 0;

  const handleCopyCurrentJson = async () => {
    if (!activeSong) return;
    const ok = await copyTextToClipboard(exportSongToJson(activeSong));
    if (ok) {
      setCopiedJson(true);
      window.setTimeout(() => setCopiedJson(false), 1800);
    }
  };

  const stageParsedSongs = (parsed: Song[], sourceLabel: string) => {
    setImportError(null);
    setStagedSongs(parsed);
    setStagedSourceLabel(sourceLabel);
  };

  const handleStageText = () => {
    setImportError(null);
    const trimmed = pastedJson.trim();
    if (!trimmed) {
      setImportError('Paste JSON, MusicXML, or ABC notation—or choose a song file first.');
      return;
    }
    try {
      if (looksLikeMusicXml(trimmed)) {
        const song = parseImportedMusicXml(trimmed, 'Pasted MusicXML', instrument);
        stageParsedSongs([song], 'Pasted MusicXML');
      } else if (!trimmed.startsWith('{') && !trimmed.startsWith('[') && looksLikeAbcNotation(trimmed)) {
        const song = parseImportedAbcNotation(trimmed, 'Pasted ABC Tune', instrument);
        stageParsedSongs([song], 'Pasted ABC');
      } else {
        const imported = parseImportedJsonSongs(trimmed);
        stageParsedSongs(imported, 'Pasted JSON');
      }
    } catch (err) {
      setImportError(err instanceof Error ? err.message : String(err));
    }
  };

  const processFile = async (file: File) => {
    setImportError(null);
    try {
      const lower = file.name.toLowerCase();
      if (lower.endsWith('.mid') || lower.endsWith('.midi')) {
        const buf = await file.arrayBuffer();
        const song = parseImportedMidiFile(new Uint8Array(buf), file.name, instrument);
        stageParsedSongs([song], file.name);
      } else if (lower.endsWith('.mxl')) {
        const buf = await file.arrayBuffer();
        const song = await parseImportedMxlFile(new Uint8Array(buf), file.name, instrument);
        stageParsedSongs([song], file.name);
      } else if (lower.endsWith('.musicxml') || lower.endsWith('.xml')) {
        const text = await file.text();
        const song = parseImportedMusicXml(text, file.name, instrument);
        stageParsedSongs([song], file.name);
      } else if (lower.endsWith('.abc')) {
        const text = await file.text();
        const song = parseImportedAbcNotation(text, file.name, instrument);
        stageParsedSongs([song], file.name);
      } else {
        const text = await file.text();
        const trimmed = text.trim();
        if (looksLikeMusicXml(trimmed)) {
          const song = parseImportedMusicXml(trimmed, file.name, instrument);
          stageParsedSongs([song], file.name);
        } else if (!trimmed.startsWith('{') && !trimmed.startsWith('[') && looksLikeAbcNotation(trimmed)) {
          const song = parseImportedAbcNotation(trimmed, file.name, instrument);
          stageParsedSongs([song], file.name);
        } else {
          const imported = parseImportedJsonSongs(trimmed);
          stageParsedSongs(imported, file.name);
        }
      }
    } catch (err) {
      setImportError(err instanceof Error ? err.message : String(err));
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    await processFile(file);
  };

  const handleDropFile = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDraggingFile(false);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    await processFile(file);
  };

  const handleUpdateStagedSong = (index: number, patch: Partial<Song>) => {
    setStagedSongs((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, ...patch } : item))
    );
  };

  const handleAutoRenameDuplicates = () => {
    const taken = new Set(existingTitleKeys);
    setStagedSongs((prev) =>
      prev.map((item) => {
        const rawTitle = item.title.trim() || 'Imported Song';
        const key = normalizeTitleKey(rawTitle);
        if (taken.has(key)) {
          const unique = suggestUniqueTitle(rawTitle, taken);
          taken.add(normalizeTitleKey(unique));
          return { ...item, title: unique };
        }
        taken.add(key);
        return { ...item, title: rawTitle };
      })
    );
  };

  const handleConfirmImport = () => {
    if (stagedSongs.length === 0) return;
    if (hasEmptyStaged) {
      setImportError('Give each imported song a name before adding it to your library.');
      return;
    }
    const cleaned = stagedSongs.map((s) => ({
      ...s,
      title: s.title.trim().slice(0, 100),
    }));
    onImportSongs(cleaned);
    setPastedJson('');
    setStagedSongs([]);
    setStagedSourceLabel('');
    onClose();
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
              Import &amp; Export Songs
            </h2>
            <p className="text-xs text-[#78716C] mt-0.5">
              Import MIDI, MusicXML (.musicxml / .xml / .mxl), ABC, or JSON directly into your custom library.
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

        {/* Mode Tabs: Import is independent of any selected song */}
        <div className="px-5 pt-4">
          <div
            className="inline-flex items-center p-1 rounded-xl bg-[#ECEAE4] border border-[#E5E2DC]"
            role="tablist"
            aria-label="Import or Export view"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'import'}
              onClick={() => setActiveTab('import')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                activeTab === 'import'
                  ? 'bg-white text-[#1C1917] shadow-sm'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              <Upload className="w-3.5 h-3.5" />
              Import Song
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'export'}
              onClick={() => setActiveTab('export')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                activeTab === 'export'
                  ? 'bg-white text-[#1C1917] shadow-sm'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              <Download className="w-3.5 h-3.5" />
              Export &amp; Custom Library
            </button>
          </div>
        </div>

        <div className="p-5 space-y-5">
          {activeTab === 'import' ? (
            stagedSongs.length > 0 ? (
              /* Step 2: Review & Rename before adding */
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-[#1C1917]">
                      Name &amp; review imported {stagedSongs.length === 1 ? 'song' : `songs (${stagedSongs.length})`}
                    </h3>
                    <p className="text-xs text-[#78716C]">
                      Source: <span className="font-mono text-[#44403C]">{stagedSourceLabel}</span> · Rename below to avoid duplicate song names.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {hasDuplicateStaged && (
                      <button
                        type="button"
                        onClick={handleAutoRenameDuplicates}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-[#F59E0B]/50 bg-[#FFFBEB] text-[#92400E] hover:bg-[#FEF3C7] transition-colors cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        Auto-rename duplicates
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setStagedSongs([]);
                        setStagedSourceLabel('');
                        setImportError(null);
                      }}
                      className="px-3 py-1.5 text-xs font-medium rounded-lg border border-[#D6D3CD] bg-white text-[#44403C] hover:bg-[#F3F1EC] transition-colors cursor-pointer"
                    >
                      Choose another file
                    </button>
                  </div>
                </div>

                <div className="space-y-3 max-h-[48vh] overflow-y-auto pr-1">
                  {stagedSongs.map((item, idx) => {
                    const validation = stagedValidation[idx];
                    const noteCount = item.events.filter((e) => !e.isRest).length;
                    return (
                      <div
                        key={item.id}
                        className={`rounded-xl border p-4 space-y-3 transition-colors ${
                          validation?.isDuplicate
                            ? 'border-[#F59E0B] bg-[#FFFDF7]'
                            : 'border-[#E5E2DC] bg-[#FBFAF7]'
                        }`}
                      >
                        <div className="flex flex-col sm:flex-row sm:items-end gap-3">
                          <div className="flex-1 space-y-1">
                            <label
                              htmlFor={`staged-title-${idx}`}
                              className="block text-xs font-semibold text-[#44403C]"
                            >
                              Song name
                            </label>
                            <input
                              ref={idx === 0 ? firstTitleInputRef : undefined}
                              id={`staged-title-${idx}`}
                              type="text"
                              value={item.title}
                              maxLength={100}
                              onChange={(e) => {
                                handleUpdateStagedSong(idx, { title: e.target.value });
                                setImportError(null);
                              }}
                              placeholder="Enter a unique song name…"
                              className={`w-full px-3 py-2 text-sm font-medium rounded-lg border bg-white text-[#1C1917] focus:outline-none focus:ring-2 ${
                                validation?.isEmpty
                                  ? 'border-[#DC2626] focus:ring-[#DC2626]/25'
                                  : validation?.isDuplicate
                                  ? 'border-[#D97706] focus:ring-[#D97706]/25'
                                  : 'border-[#D6D3CD] focus:ring-[#0F6B4E]/25 focus:border-[#0F6B4E]'
                              }`}
                            />
                          </div>

                          <div className="w-full sm:w-28 space-y-1">
                            <label
                              htmlFor={`staged-bpm-${idx}`}
                              className="block text-xs font-semibold text-[#44403C]"
                            >
                              Default BPM
                            </label>
                            <input
                              id={`staged-bpm-${idx}`}
                              type="number"
                              min={36}
                              max={220}
                              value={item.defaultBpm}
                              onChange={(e) => {
                                const v = Number(e.target.value);
                                if (Number.isFinite(v)) {
                                  handleUpdateStagedSong(idx, {
                                    defaultBpm: Math.max(36, Math.min(220, Math.round(v))),
                                  });
                                }
                              }}
                              className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-[#D6D3CD] bg-white text-[#1C1917] focus:outline-none focus:ring-2 focus:ring-[#0F6B4E]/25 focus:border-[#0F6B4E]"
                            />
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#57534E]">
                          <span className="font-mono tabular-nums">
                            {item.totalMeasures} bars · {noteCount} notes · {item.keySignature}
                          </span>
                          <span>{item.composer}</span>
                        </div>

                        {validation?.isDuplicate && (
                          <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#FEF3C7]/70 border border-[#F59E0B]/40 text-xs text-[#92400E]">
                            <span className="inline-flex items-center gap-1.5 font-medium">
                              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                              {validation.matchesExisting
                                ? `"${item.title.trim()}" already exists in your song list.`
                                : `"${item.title.trim()}" is duplicated in this import batch.`}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                handleUpdateStagedSong(idx, {
                                  title: validation.uniqueSuggestion,
                                })
                              }
                              className="px-2.5 py-1 rounded-md bg-white border border-[#D97706]/40 font-semibold text-[#92400E] hover:bg-[#FFFBEB] transition-colors cursor-pointer"
                            >
                              Use “{validation.uniqueSuggestion}”
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {importError && (
                  <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs font-medium text-[#991B1B]">
                    {importError}
                  </div>
                )}

                <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#EFECE6]">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2 text-xs font-semibold rounded-lg border border-[#D6D3CD] bg-white text-[#44403C] hover:bg-[#F3F1EC] transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmImport}
                    disabled={hasEmptyStaged}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[#0F6B4E] text-white hover:bg-[#0B543D] disabled:opacity-45 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Check className="w-3.5 h-3.5" />
                    {stagedSongs.length === 1
                      ? hasDuplicateStaged
                        ? 'Import Anyway & Open'
                        : 'Import & Open Song'
                      : `Import ${stagedSongs.length} Songs & Open`}
                  </button>
                </div>
              </div>
            ) : (
              /* Step 1: Choose or Drop MIDI / JSON without selecting a song first */
              <div className="space-y-4">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,.corda.json,.mid,.midi,.musicxml,.xml,.mxl,.abc,.txt,application/json,audio/midi,application/xml,text/xml,application/vnd.recordare.musicxml+xml,application/vnd.recordare.musicxml"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDraggingFile(true);
                  }}
                  onDragLeave={() => setIsDraggingFile(false)}
                  onDrop={handleDropFile}
                  className={`rounded-xl border-2 border-dashed p-5 text-center transition-colors ${
                    isDraggingFile
                      ? 'border-[#0F6B4E] bg-[#F3FAF7]'
                      : 'border-[#D6D3CD] bg-[#FBFAF7]'
                  }`}
                >
                  <FileMusic className="w-7 h-7 mx-auto text-[#0F6B4E] mb-2" />
                  <p className="text-sm font-semibold text-[#1C1917]">
                    Drop a MIDI, MusicXML, MXL, ABC, or JSON file here
                  </p>
                  <p className="text-xs text-[#78716C] mt-1 mb-3">
                    Supports .mid, .midi, .musicxml, .xml, .mxl, .abc, and .corda.json — review &amp; rename before saving.
                  </p>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[#1C1917] text-white hover:bg-[#292524] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    Choose song file
                  </button>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor="import-song-json" className="text-xs font-medium text-[#57534E]">
                      Or paste MusicXML, ABC notation, or Corda JSON
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setPastedJson(buildBlankSongTemplate());
                        setImportError(null);
                      }}
                      className="text-xs text-[#0F6B4E] hover:underline cursor-pointer"
                    >
                      Load JSON template
                    </button>
                  </div>
                  <textarea
                    id="import-song-json"
                    value={pastedJson}
                    onChange={(e) => {
                      setPastedJson(e.target.value);
                      setImportError(null);
                    }}
                    rows={6}
                    spellCheck={false}
                    placeholder={'Paste ABC (X:1 / T:Title / M:4/4 / K:C ...), MusicXML (<score-partwise>...), or Corda JSON'}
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
                    onClick={handleStageText}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[#0F6B4E] text-white hover:bg-[#0B543D] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    Parse &amp; Review
                  </button>
                </div>
              </div>
            )
          ) : (
            /* Export & Custom Song Management Tab */
            <div className="space-y-5">
              {activeSong ? (
                <div className="rounded-xl border border-[#E5E2DC] bg-[#FBFAF7] p-4 space-y-3">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div>
                      <div className="text-xs font-medium text-[#78716C]">Export current song</div>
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
                      onClick={() => downloadSongAbc(activeSong)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-[#D6D3CD] bg-white text-[#1C1917] hover:bg-[#F3F1EC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <FileMusic className="w-3.5 h-3.5" />
                      Export .abc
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
              ) : (
                <p className="text-xs text-[#78716C]">
                  Select a song in Practice to export it, or manage your custom imported songs below.
                </p>
              )}

              {customSongs.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-[#57534E]">
                    Custom &amp; imported songs ({customSongs.length})
                  </div>
                  <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                    {customSongs.map((cs) => {
                      const isEditing = renamingId === cs.id;
                      return (
                        <div
                          key={cs.id}
                          className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg border border-[#E5E2DC] bg-white"
                        >
                          {isEditing ? (
                            <form
                              onSubmit={(e) => {
                                e.preventDefault();
                                if (renameDraft.trim() && onRenameCustomSong) {
                                  onRenameCustomSong(cs.id, renameDraft.trim());
                                  setRenamingId(null);
                                }
                              }}
                              className="flex flex-1 items-center gap-2"
                            >
                              <input
                                type="text"
                                value={renameDraft}
                                onChange={(e) => setRenameDraft(e.target.value)}
                                maxLength={100}
                                autoFocus
                                className="flex-1 px-2.5 py-1 text-xs rounded-md border border-[#0F6B4E] bg-white text-[#1C1917] focus:outline-none"
                              />
                              <button
                                type="submit"
                                className="px-2.5 py-1 text-xs font-semibold rounded-md bg-[#0F6B4E] text-white cursor-pointer"
                              >
                                Save
                              </button>
                              <button
                                type="button"
                                onClick={() => setRenamingId(null)}
                                className="px-2 py-1 text-xs text-[#57534E] hover:text-[#1C1917] cursor-pointer"
                              >
                                Cancel
                              </button>
                            </form>
                          ) : (
                            <>
                              <div className="min-w-0">
                                <div className="text-xs font-semibold text-[#1C1917] truncate">
                                  {cs.title}
                                </div>
                                <div className="text-[11px] font-mono text-[#78716C]">
                                  {cs.totalMeasures} bars · {cs.defaultBpm} BPM
                                </div>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                {onRenameCustomSong && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setRenamingId(cs.id);
                                      setRenameDraft(cs.title);
                                    }}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded-md border border-[#D6D3CD] text-[#44403C] hover:bg-[#F3F1EC] cursor-pointer"
                                  >
                                    <Pencil className="w-3 h-3" />
                                    Rename
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => exportSongToMidi(cs, instrument)}
                                  className="px-2 py-1 text-[11px] font-medium rounded-md border border-[#D6D3CD] text-[#44403C] hover:bg-[#F3F1EC] cursor-pointer"
                                >
                                  .mid
                                </button>
                              </div>
                            </>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="flex justify-end pt-2 border-t border-[#EFECE6]">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-xs font-semibold rounded-lg border border-[#D6D3CD] bg-white text-[#44403C] hover:bg-[#F3F1EC] transition-colors cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
