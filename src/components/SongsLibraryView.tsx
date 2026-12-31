import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpDown,
  LayoutGrid,
  List,
  Pencil,
  Play,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { BUILT_IN_SONG_IDS } from '../data/library';
import { Song } from '../types/music';

type SongCategoryTab = 'all' | 'rhyme' | 'classical' | 'folk' | 'study' | 'custom';
type SongViewMode = 'grid' | 'list';
type SongSortMode = 'popularity' | 'title' | 'length' | 'bpm';

const VIEW_MODE_KEY = 'corda-note-songs-view-v1';

const CUSTOM_ACCENTS = [
  '#0F6B4E',
  '#1D4ED8',
  '#7C3AED',
  '#C2410C',
  '#0891B2',
  '#B45309',
  '#E11D48',
] as const;

function getAccent(song: Song, index: number): string {
  return song.accentColor ?? CUSTOM_ACCENTS[index % CUSTOM_ACCENTS.length];
}

function getCategoryLabel(song: Song): string {
  if (!BUILT_IN_SONG_IDS.has(song.id)) return 'Custom';
  if (song.category === 'rhyme') return 'Rhyme';
  if (song.category === 'classical') return 'Classical';
  if (song.category === 'folk') return 'Folk';
  if (song.category === 'study') return 'Study';
  return 'Song';
}

function loadViewMode(): SongViewMode {
  try {
    const raw = localStorage.getItem(VIEW_MODE_KEY);
    return raw === 'list' ? 'list' : 'grid';
  } catch {
    return 'grid';
  }
}

interface SongsLibraryViewProps {
  songs: Song[];
  activeSongId: string;
  completedCounts: Record<string, number>;
  hasCustomSongs: boolean;
  initialViewMode?: SongViewMode;
  initialCategory?: SongCategoryTab;
  initialQuery?: string;
  onFilterStateChange?: (state: {
    viewMode: SongViewMode;
    category: SongCategoryTab;
    query: string;
  }) => void;
  onSelectSong: (songId: string) => void;
  onOpenAddReplace: () => void;
  onOpenImportExport: (tab?: 'import' | 'export') => void;
  onRenameCustomSong: (songId: string, newTitle: string) => void;
  onDeleteCustomSong: (songId: string) => void;
  onClearCustomSongs: () => void;
}

export const SongsLibraryView: React.FC<SongsLibraryViewProps> = ({
  songs,
  activeSongId,
  completedCounts,
  hasCustomSongs,
  initialViewMode,
  initialCategory,
  initialQuery,
  onFilterStateChange,
  onSelectSong,
  onOpenAddReplace,
  onOpenImportExport,
  onRenameCustomSong,
  onDeleteCustomSong,
  onClearCustomSongs,
}) => {
  const [query, setQuery] = useState(initialQuery ?? '');
  const [category, setCategory] = useState<SongCategoryTab>(initialCategory ?? 'all');
  const [difficulty, setDifficulty] = useState<string>('all');
  const [sortBy, setSortBy] = useState<SongSortMode>('popularity');
  const [viewMode, setViewMode] = useState<SongViewMode>(() => initialViewMode ?? loadViewMode());
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(VIEW_MODE_KEY, viewMode);
    } catch {
      // ignore quota errors
    }
  }, [viewMode]);

  useEffect(() => {
    onFilterStateChange?.({ viewMode, category, query });
  }, [viewMode, category, query, onFilterStateChange]);

  const counts = useMemo(() => {
    const c = { all: songs.length, rhyme: 0, classical: 0, folk: 0, study: 0, custom: 0 };
    for (const s of songs) {
      if (!BUILT_IN_SONG_IDS.has(s.id)) c.custom += 1;
      else if (s.category === 'rhyme') c.rhyme += 1;
      else if (s.category === 'classical') c.classical += 1;
      else if (s.category === 'folk') c.folk += 1;
      else if (s.category === 'study') c.study += 1;
    }
    return c;
  }, [songs]);

  const difficultyOptions = useMemo(() => {
    const set = new Set<string>();
    for (const s of songs) {
      if (s.difficulty?.trim()) set.add(s.difficulty.trim());
    }
    return Array.from(set);
  }, [songs]);

  const filteredSongs = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = songs.filter((s) => {
      const isCustom = !BUILT_IN_SONG_IDS.has(s.id);
      if (category === 'custom' && !isCustom) return false;
      if (category !== 'all' && category !== 'custom') {
        if (isCustom || s.category !== category) return false;
      }
      if (difficulty !== 'all' && s.difficulty.trim() !== difficulty) return false;
      if (!q) return true;
      return (
        s.title.toLowerCase().includes(q) ||
        s.subtitle.toLowerCase().includes(q) ||
        s.composer.toLowerCase().includes(q) ||
        s.keySignature.toLowerCase().includes(q) ||
        s.difficulty.toLowerCase().includes(q) ||
        getCategoryLabel(s).toLowerCase().includes(q)
      );
    });

    const sorted = [...list];
    sorted.sort((a, b) => {
      if (sortBy === 'title') return a.title.localeCompare(b.title);
      if (sortBy === 'length') return b.totalMeasures - a.totalMeasures || a.title.localeCompare(b.title);
      if (sortBy === 'bpm') return b.defaultBpm - a.defaultBpm || a.title.localeCompare(b.title);
      // popularity: built-ins by popularityRank first, then custom songs
      const rankA = a.popularityRank ?? (BUILT_IN_SONG_IDS.has(a.id) ? 900 : 1000);
      const rankB = b.popularityRank ?? (BUILT_IN_SONG_IDS.has(b.id) ? 900 : 1000);
      if (rankA !== rankB) return rankA - rankB;
      return a.title.localeCompare(b.title);
    });
    return sorted;
  }, [songs, query, category, difficulty, sortBy]);

  const startRename = (song: Song, e: React.MouseEvent) => {
    e.stopPropagation();
    setRenamingId(song.id);
    setRenameDraft(song.title);
  };

  const commitRename = (songId: string) => {
    if (renameDraft.trim()) {
      onRenameCustomSong(songId, renameDraft.trim());
    }
    setRenamingId(null);
  };

  const categoryTabs: Array<[SongCategoryTab, string, number]> = [
    ['all', 'All', counts.all],
    ['rhyme', 'Rhymes', counts.rhyme],
    ['classical', 'Classical', counts.classical],
    ['folk', 'Folk', counts.folk],
    ['study', 'Studies', counts.study],
    ...(counts.custom > 0 ? [['custom', 'Custom', counts.custom] as [SongCategoryTab, string, number]] : []),
  ];

  return (
    <section className="space-y-6" aria-label="Songs library">
      {/* Header row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight text-[#1C1917] [text-wrap:balance]">
            Song Library
          </h1>
          <p className="text-sm text-[#57534E] tabular-nums">
            {songs.length} songs total · {counts.rhyme} rhymes · {counts.classical} classical · {counts.folk} folk
            {counts.custom > 0 ? ` · ${counts.custom} custom` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenAddReplace}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-[#D6D3CD] bg-white text-[#1C1917] hover:bg-[#F3F1EC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Add / replace
          </button>
          <button
            type="button"
            onClick={() => onOpenImportExport('import')}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-[#0F6B4E] text-white hover:bg-[#0B543D] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowUpDown className="w-3.5 h-3.5" />
            Import / Export
          </button>
          {hasCustomSongs && (
            <button
              type="button"
              onClick={onClearCustomSongs}
              className="px-2.5 py-2 text-xs font-medium text-[#57534E] hover:text-[#B91C1C] underline underline-offset-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Clear custom
            </button>
          )}
        </div>
      </div>

      {/* Unified Filter, Sort & Grid/List Control Bar */}
      <div className="bg-white border border-[#E5E2DC] rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Search filter */}
          <div className="relative flex items-center flex-1 min-w-[220px] max-w-md">
            <Search className="w-4 h-4 text-[#78716C] absolute left-3 pointer-events-none" />
            <label htmlFor="library-song-filter" className="sr-only">
              Filter songs
            </label>
            <input
              id="library-song-filter"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter by title, composer, key, or difficulty…"
              className="w-full pl-9 pr-8 py-2 text-sm rounded-lg border border-[#D6D3CD] bg-[#FBFAF7] text-[#1C1917] placeholder:text-[#A8A29E] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#0F6B4E]/30 focus:border-[#0F6B4E]"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear filter"
                className="absolute right-2.5 p-0.5 text-[#78716C] hover:text-[#1C1917] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Difficulty filter */}
            <label htmlFor="library-difficulty" className="sr-only">
              Filter by difficulty
            </label>
            <select
              id="library-difficulty"
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
              className="px-2.5 py-2 text-xs font-medium rounded-lg border border-[#D6D3CD] bg-white text-[#1C1917] focus:outline-none focus:ring-2 focus:ring-[#0F6B4E]/30 cursor-pointer"
            >
              <option value="all">All levels</option>
              {difficultyOptions.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>

            {/* Sort selector */}
            <label htmlFor="library-sort" className="sr-only">
              Sort songs
            </label>
            <select
              id="library-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SongSortMode)}
              className="px-2.5 py-2 text-xs font-medium rounded-lg border border-[#D6D3CD] bg-white text-[#1C1917] focus:outline-none focus:ring-2 focus:ring-[#0F6B4E]/30 cursor-pointer"
            >
              <option value="popularity">Sort: Popularity</option>
              <option value="title">Sort: Title A–Z</option>
              <option value="length">Sort: Most bars</option>
              <option value="bpm">Sort: Tempo (BPM)</option>
            </select>

            {/* Grid / List segmented control */}
            <div
              className="inline-flex items-center p-0.5 bg-[#ECEAE4] rounded-lg shrink-0"
              role="group"
              aria-label="Song view layout"
            >
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                aria-pressed={viewMode === 'grid'}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  viewMode === 'grid'
                    ? 'bg-white text-[#1C1917] shadow-sm'
                    : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                Grid
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                aria-pressed={viewMode === 'list'}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  viewMode === 'list'
                    ? 'bg-white text-[#1C1917] shadow-sm'
                    : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                <List className="w-3.5 h-3.5" />
                List
              </button>
            </div>
          </div>
        </div>

        {/* Category tabs */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#EFECE6]">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F3F1EC] rounded-lg">
            {categoryTabs.map(([cat, label, count]) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                  category === cat
                    ? 'bg-white text-[#1C1917] shadow-sm'
                    : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                {label} ({count})
              </button>
            ))}
          </div>
          <span className="text-xs text-[#78716C] tabular-nums">
            Showing {filteredSongs.length} of {songs.length}
          </span>
        </div>
      </div>

      {/* Empty state */}
      {filteredSongs.length === 0 ? (
        <div className="bg-white border border-[#E5E2DC] rounded-2xl p-10 text-center space-y-3">
          <p className="font-serif text-lg font-semibold text-[#1C1917]">
            No songs match your filter
          </p>
          <p className="text-sm text-[#57534E]">
            Try clearing your search, switching categories, or importing a MIDI, MusicXML, ABC, or JSON file.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setCategory('all');
                setDifficulty('all');
              }}
              className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-[#D6D3CD] bg-white text-[#1C1917] hover:bg-[#F3F1EC] cursor-pointer"
            >
              Reset filters
            </button>
            <button
              type="button"
              onClick={() => onOpenImportExport('import')}
              className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#0F6B4E] text-white hover:bg-[#0B543D] cursor-pointer"
            >
              Import song (.mid / .xml / .abc / .json)
            </button>
          </div>
        </div>
      ) : viewMode === 'grid' ? (
        /* GRID VIEW */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
          {filteredSongs.map((s, idx) => {
            const isSelected = s.id === activeSongId;
            const isCustom = !BUILT_IN_SONG_IDS.has(s.id);
            const accent = getAccent(s, idx);
            const playableCount = s.events.filter((e) => !e.isRest).length;
            const completed = completedCounts[s.id] ?? 0;
            const isEditing = renamingId === s.id;

            return (
              <div
                key={s.id}
                style={{ borderTopWidth: '3px', borderTopColor: accent }}
                onClick={() => {
                  if (!isEditing) onSelectSong(s.id);
                }}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (!isEditing && (e.key === 'Enter' || e.key === ' ')) {
                    e.preventDefault();
                    onSelectSong(s.id);
                  }
                }}
                className={`group flex flex-col justify-between bg-white border rounded-xl p-4 text-left transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B4E] ${
                  isSelected
                    ? 'border-[#1C1917] shadow-sm'
                    : 'border-[#E5E2DC] hover:border-[#C7C2B8]'
                }`}
              >
                <div className="space-y-2">
                  {/* Clean unboxed metadata kicker */}
                  <div className="flex items-center justify-between gap-2 text-[11px] text-[#78716C] tabular-nums">
                    <span>
                      <strong className="font-mono font-semibold" style={{ color: accent }}>
                        {s.popularityRank ? `#${s.popularityRank}` : 'Custom'}
                      </strong>
                      {' · '}
                      {getCategoryLabel(s)}
                      {' · '}
                      {s.difficulty}
                    </span>
                    {isSelected && (
                      <span className="font-semibold text-[#0F6B4E]">Current</span>
                    )}
                  </div>

                  {isEditing ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        commitRename(s.id);
                      }}
                      onClick={(e) => e.stopPropagation()}
                      className="flex items-center gap-1.5"
                    >
                      <input
                        type="text"
                        value={renameDraft}
                        onChange={(e) => setRenameDraft(e.target.value)}
                        autoFocus
                        maxLength={100}
                        className="flex-1 min-w-0 px-2 py-1 text-sm font-semibold rounded border border-[#0F6B4E] bg-white text-[#1C1917] focus:outline-none"
                      />
                      <button
                        type="submit"
                        className="px-2 py-1 text-xs font-semibold rounded bg-[#0F6B4E] text-white cursor-pointer"
                      >
                        Save
                      </button>
                    </form>
                  ) : (
                    <div>
                      <h2 className="font-serif text-base font-semibold text-[#1C1917] leading-snug group-hover:text-[#0F6B4E] transition-colors">
                        {s.title}
                      </h2>
                      <p className="text-xs text-[#57534E] mt-0.5 truncate">
                        {s.composer}
                      </p>
                    </div>
                  )}
                </div>

                <div className="pt-3 mt-3 border-t border-[#F0EDE7] flex items-center justify-between gap-2">
                  <div className="text-[11px] font-mono tabular-nums text-[#57534E]">
                    {s.keySignature} · {s.timeSignature.beatsPerMeasure}/{s.timeSignature.beatUnit} ·{' '}
                    {s.totalMeasures} bars{playableCount > 0 ? ` · ${playableCount} notes` : ''}
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {isCustom && !isEditing && (
                      <>
                        <button
                          type="button"
                          onClick={(e) => startRename(s, e)}
                          aria-label={`Rename ${s.title}`}
                          title="Rename song"
                          className="p-1.5 rounded-md text-[#78716C] hover:text-[#1C1917] hover:bg-[#F3F1EC] cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteCustomSong(s.id);
                          }}
                          aria-label={`Delete ${s.title}`}
                          title="Delete custom song"
                          className="p-1.5 rounded-md text-[#78716C] hover:text-[#B91C1C] hover:bg-[#FEF2F2] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F6B4E]">
                      {completed > 0 ? `${completed}×` : ''}
                      <Play className="w-3.5 h-3.5 fill-current" />
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* LIST VIEW */
        <div className="bg-white border border-[#E5E2DC] rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E5E2DC] bg-[#FBFAF7] text-[11px] font-semibold text-[#78716C]">
                  <th className="py-2.5 pl-4 pr-2 w-12">#</th>
                  <th className="py-2.5 px-3">Title &amp; Composer</th>
                  <th className="py-2.5 px-3 hidden sm:table-cell">Category</th>
                  <th className="py-2.5 px-3 hidden md:table-cell">Key</th>
                  <th className="py-2.5 px-3 hidden md:table-cell">Time</th>
                  <th className="py-2.5 px-3 text-right">Bars</th>
                  <th className="py-2.5 px-3 text-right hidden sm:table-cell">Notes</th>
                  <th className="py-2.5 px-3 text-right hidden lg:table-cell">BPM</th>
                  <th className="py-2.5 px-3 hidden lg:table-cell">Level</th>
                  <th className="py-2.5 pl-3 pr-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFECE6] text-sm">
                {filteredSongs.map((s, idx) => {
                  const isSelected = s.id === activeSongId;
                  const isCustom = !BUILT_IN_SONG_IDS.has(s.id);
                  const accent = getAccent(s, idx);
                  const playableCount = s.events.filter((e) => !e.isRest).length;
                  const completed = completedCounts[s.id] ?? 0;
                  const isEditing = renamingId === s.id;

                  return (
                    <tr
                      key={s.id}
                      onClick={() => {
                        if (!isEditing) onSelectSong(s.id);
                      }}
                      className={`transition-colors cursor-pointer ${
                        isSelected ? 'bg-[#0F6B4E]/[0.05]' : 'hover:bg-[#FBFAF7]'
                      }`}
                    >
                      <td className="py-3 pl-4 pr-2 font-mono text-xs font-semibold tabular-nums whitespace-nowrap" style={{ color: accent }}>
                        {s.popularityRank ? `#${s.popularityRank}` : '—'}
                      </td>
                      <td className="py-3 px-3 min-w-[200px]">
                        {isEditing ? (
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              commitRename(s.id);
                            }}
                            onClick={(e) => e.stopPropagation()}
                            className="flex items-center gap-1.5"
                          >
                            <input
                              type="text"
                              value={renameDraft}
                              onChange={(e) => setRenameDraft(e.target.value)}
                              autoFocus
                              maxLength={100}
                              className="px-2 py-1 text-sm font-semibold rounded border border-[#0F6B4E] bg-white text-[#1C1917] focus:outline-none w-52"
                            />
                            <button
                              type="submit"
                              className="px-2 py-1 text-xs font-semibold rounded bg-[#0F6B4E] text-white cursor-pointer"
                            >
                              Save
                            </button>
                          </form>
                        ) : (
                          <div>
                            <div className="font-semibold text-[#1C1917] leading-snug">
                              {s.title}
                              {isSelected && (
                                <span className="ml-2 text-[11px] font-medium text-[#0F6B4E]">
                                  Current
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-[#78716C] truncate max-w-xs">
                              {s.composer}
                              {completed > 0 ? ` · Done ${completed}×` : ''}
                            </div>
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3 text-xs text-[#57534E] whitespace-nowrap hidden sm:table-cell">
                        {getCategoryLabel(s)}
                      </td>
                      <td className="py-3 px-3 text-xs text-[#57534E] whitespace-nowrap hidden md:table-cell">
                        {s.keySignature}
                      </td>
                      <td className="py-3 px-3 font-mono text-xs tabular-nums text-[#57534E] whitespace-nowrap hidden md:table-cell">
                        {s.timeSignature.beatsPerMeasure}/{s.timeSignature.beatUnit}
                      </td>
                      <td className="py-3 px-3 font-mono text-xs tabular-nums text-[#1C1917] text-right whitespace-nowrap">
                        {s.totalMeasures}
                      </td>
                      <td className="py-3 px-3 font-mono text-xs tabular-nums text-[#57534E] text-right whitespace-nowrap hidden sm:table-cell">
                        {playableCount > 0 ? playableCount : '—'}
                      </td>
                      <td className="py-3 px-3 font-mono text-xs tabular-nums text-[#57534E] text-right whitespace-nowrap hidden lg:table-cell">
                        {s.defaultBpm}
                      </td>
                      <td className="py-3 px-3 text-xs text-[#57534E] whitespace-nowrap hidden lg:table-cell">
                        {s.difficulty}
                      </td>
                      <td className="py-3 pl-3 pr-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          {isCustom && !isEditing && (
                            <>
                              <button
                                type="button"
                                onClick={(e) => startRename(s, e)}
                                aria-label={`Rename ${s.title}`}
                                title="Rename song"
                                className="p-1.5 rounded-md text-[#78716C] hover:text-[#1C1917] hover:bg-[#F3F1EC] cursor-pointer"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onDeleteCustomSong(s.id);
                                }}
                                aria-label={`Delete ${s.title}`}
                                title="Delete custom song"
                                className="p-1.5 rounded-md text-[#78716C] hover:text-[#B91C1C] hover:bg-[#FEF2F2] cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectSong(s.id);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-md bg-[#0F6B4E]/10 text-[#0F6B4E] hover:bg-[#0F6B4E] hover:text-white transition-colors cursor-pointer"
                          >
                            Play
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
};
