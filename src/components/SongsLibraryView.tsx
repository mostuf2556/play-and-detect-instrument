import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Globe,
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
import { Song, SongRegion } from '../types/music';
import { UrlSongRegion } from '../services/urlState';

type SongCategoryTab = 'all' | 'rhyme' | 'classical' | 'folk' | 'study' | 'custom';
type SongViewMode = 'grid' | 'list';
type SongSortMode = 'popularity' | 'title' | 'length' | 'bpm';

const VIEW_MODE_KEY = 'corda-note-songs-view-v1';

const REGION_ORDER: SongRegion[] = [
  'Israeli / Hebrew',
  'Italian',
  'English',
  'American',
  'French',
  'German / Austrian',
  'Spanish',
  'International',
];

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

function getRegionLabel(song: Song): SongRegion | 'Custom' {
  if (!BUILT_IN_SONG_IDS.has(song.id)) return song.region ?? 'Custom';
  return song.region ?? 'International';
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
  initialRegion?: UrlSongRegion;
  initialQuery?: string;
  onFilterStateChange?: (state: {
    viewMode: SongViewMode;
    category: SongCategoryTab;
    region: UrlSongRegion;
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
  initialRegion,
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
  const [regionFilter, setRegionFilter] = useState<UrlSongRegion>(initialRegion ?? 'all');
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
    onFilterStateChange?.({ viewMode, category, region: regionFilter, query });
  }, [viewMode, category, regionFilter, query, onFilterStateChange]);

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

  const regionCounts = useMemo(() => {
    const map = new Map<UrlSongRegion, number>();
    for (const s of songs) {
      const r = getRegionLabel(s);
      map.set(r, (map.get(r) ?? 0) + 1);
    }
    const items: Array<[UrlSongRegion, string, number]> = [
      ['all', 'All origins', songs.length],
    ];
    for (const r of REGION_ORDER) {
      const cnt = map.get(r) ?? 0;
      if (cnt > 0) items.push([r, r, cnt]);
    }
    const customCnt = map.get('Custom') ?? 0;
    if (customCnt > 0) items.push(['Custom', 'Custom', customCnt]);
    return items;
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
      if (regionFilter !== 'all' && getRegionLabel(s) !== regionFilter) return false;
      if (difficulty !== 'all' && s.difficulty.trim() !== difficulty) return false;
      if (!q) return true;
      return (
        s.title.toLowerCase().includes(q) ||
        s.subtitle.toLowerCase().includes(q) ||
        s.composer.toLowerCase().includes(q) ||
        s.keySignature.toLowerCase().includes(q) ||
        s.difficulty.toLowerCase().includes(q) ||
        getRegionLabel(s).toLowerCase().includes(q) ||
        getCategoryLabel(s).toLowerCase().includes(q)
      );
    });

    const sorted = [...list];
    sorted.sort((a, b) => {
      if (sortBy === 'title') return a.title.localeCompare(b.title);
      if (sortBy === 'length') return b.totalMeasures - a.totalMeasures || a.title.localeCompare(b.title);
      if (sortBy === 'bpm') return b.defaultBpm - a.defaultBpm || a.title.localeCompare(b.title);
      const rankA = a.popularityRank ?? (BUILT_IN_SONG_IDS.has(a.id) ? 900 : 1000);
      const rankB = b.popularityRank ?? (BUILT_IN_SONG_IDS.has(b.id) ? 900 : 1000);
      if (rankA !== rankB) return rankA - rankB;
      return a.title.localeCompare(b.title);
    });
    return sorted;
  }, [songs, query, category, regionFilter, difficulty, sortBy]);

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

  const italianCount = useMemo(
    () => songs.filter((s) => s.region === 'Italian').length,
    [songs]
  );

  return (
    <section className="space-y-6" aria-label="Songs library">
      {/* Header row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight text-[var(--cn-ink)] [text-wrap:balance]">
            Song Library
          </h1>
          <p className="text-sm text-[var(--cn-ink-muted)] tabular-nums">
            {songs.length} songs total · {counts.rhyme} rhymes · {counts.classical} classical · {counts.folk} folk
            {italianCount > 0 ? ` · ${italianCount} Italian` : ''}
            {counts.custom > 0 ? ` · ${counts.custom} custom` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenAddReplace}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink)] hover:bg-[var(--cn-surface-muted)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Add / replace
          </button>
          <button
            type="button"
            onClick={() => onOpenImportExport('import')}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-[var(--cn-accent)] text-white hover:bg-[var(--cn-accent-hover)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowUpDown className="w-3.5 h-3.5" />
            Import / Export
          </button>
          {hasCustomSongs && (
            <button
              type="button"
              onClick={onClearCustomSongs}
              className="px-2.5 py-2 text-xs font-medium text-[var(--cn-ink-muted)] hover:text-[var(--cn-danger)] underline underline-offset-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Clear custom
            </button>
          )}
        </div>
      </div>

      {/* Unified Filter, Region, Sort & Grid/List Control Bar */}
      <div className="bg-[var(--cn-surface)] border border-[var(--cn-border)] rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Search filter */}
          <div className="relative flex items-center flex-1 min-w-[220px] max-w-md">
            <Search className="w-4 h-4 text-[var(--cn-ink-subtle)] absolute left-3 pointer-events-none" />
            <label htmlFor="library-song-filter" className="sr-only">
              Filter songs
            </label>
            <input
              id="library-song-filter"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter by title, origin (e.g. Italian), composer, or key…"
              className="w-full pl-9 pr-8 py-2 text-sm rounded-lg border border-[var(--cn-border-strong)] bg-[var(--cn-surface-soft)] text-[var(--cn-ink)] placeholder:text-[var(--cn-ink-subtle)] focus:outline-none focus:bg-[var(--cn-surface)] focus:ring-2 focus:ring-[var(--cn-accent)]/30 focus:border-[var(--cn-accent)]"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear filter"
                className="absolute right-2.5 p-0.5 text-[var(--cn-ink-subtle)] hover:text-[var(--cn-ink)] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Origin / Region dropdown */}
            <label htmlFor="library-region" className="sr-only">
              Filter by origin or region
            </label>
            <select
              id="library-region"
              value={regionFilter}
              onChange={(e) => setRegionFilter(e.target.value as UrlSongRegion)}
              className="px-2.5 py-2 text-xs font-medium rounded-lg border border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink)] focus:outline-none focus:ring-2 focus:ring-[var(--cn-accent)]/30 cursor-pointer"
            >
              {regionCounts.map(([val, label, count]) => (
                <option key={val} value={val}>
                  {val === 'all' ? `All origins (${count})` : `${label} (${count})`}
                </option>
              ))}
            </select>

            {/* Difficulty filter */}
            <label htmlFor="library-difficulty" className="sr-only">
              Filter by difficulty
            </label>
            <select
              id="library-difficulty"
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
              className="px-2.5 py-2 text-xs font-medium rounded-lg border border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink)] focus:outline-none focus:ring-2 focus:ring-[var(--cn-accent)]/30 cursor-pointer"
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
              className="px-2.5 py-2 text-xs font-medium rounded-lg border border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink)] focus:outline-none focus:ring-2 focus:ring-[var(--cn-accent)]/30 cursor-pointer"
            >
              <option value="popularity">Sort: Popularity</option>
              <option value="title">Sort: Title A–Z</option>
              <option value="length">Sort: Most bars</option>
              <option value="bpm">Sort: Tempo (BPM)</option>
            </select>

            {/* Grid / List segmented control */}
            <div
              className="inline-flex items-center p-0.5 bg-[var(--cn-surface-well)] rounded-lg shrink-0"
              role="group"
              aria-label="Song view layout"
            >
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                aria-pressed={viewMode === 'grid'}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  viewMode === 'grid'
                    ? 'bg-[var(--cn-surface)] text-[var(--cn-ink)] shadow-sm'
                    : 'text-[var(--cn-ink-muted)] hover:text-[var(--cn-ink)]'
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
                    ? 'bg-[var(--cn-surface)] text-[var(--cn-ink)] shadow-sm'
                    : 'text-[var(--cn-ink-muted)] hover:text-[var(--cn-ink)]'
                }`}
              >
                <List className="w-3.5 h-3.5" />
                List
              </button>
            </div>
          </div>
        </div>

        {/* Category tabs + Quick Origin strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--cn-border-subtle)]">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex flex-wrap items-center gap-1 p-1 bg-[var(--cn-surface-muted)] rounded-lg">
              {categoryTabs.map(([cat, label, count]) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                    category === cat
                      ? 'bg-[var(--cn-surface)] text-[var(--cn-ink)] shadow-sm'
                      : 'text-[var(--cn-ink-muted)] hover:text-[var(--cn-ink)]'
                  }`}
                >
                  {label} ({count})
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1 overflow-x-auto p-1 bg-[var(--cn-surface-muted)] rounded-lg max-w-full">
              <Globe className="w-3.5 h-3.5 text-[var(--cn-ink-subtle)] ml-1.5 mr-0.5 shrink-0" aria-hidden="true" />
              {regionCounts.map(([reg, label, count]) => (
                <button
                  key={reg}
                  type="button"
                  onClick={() => setRegionFilter(reg)}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                    regionFilter === reg
                      ? 'bg-[var(--cn-accent)] text-white shadow-sm'
                      : 'text-[var(--cn-ink-muted)] hover:text-[var(--cn-ink)]'
                  }`}
                >
                  {reg === 'all' ? 'All origins' : label} ({count})
                </button>
              ))}
            </div>
          </div>

          <span className="text-xs text-[var(--cn-ink-subtle)] tabular-nums">
            Showing {filteredSongs.length} of {songs.length}
          </span>
        </div>
      </div>

      {/* Empty state */}
      {filteredSongs.length === 0 ? (
        <div className="bg-[var(--cn-surface)] border border-[var(--cn-border)] rounded-2xl p-10 text-center space-y-3">
          <p className="font-serif text-lg font-semibold text-[var(--cn-ink)]">
            No songs match your filter
          </p>
          <p className="text-sm text-[var(--cn-ink-muted)]">
            Try clearing your search, switching categories or origins, or importing a MIDI, MusicXML, ABC, or JSON file.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setCategory('all');
                setRegionFilter('all');
                setDifficulty('all');
              }}
              className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink)] hover:bg-[var(--cn-surface-muted)] cursor-pointer"
            >
              Reset filters
            </button>
            <button
              type="button"
              onClick={() => onOpenImportExport('import')}
              className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-[var(--cn-accent)] text-white hover:bg-[var(--cn-accent-hover)] cursor-pointer"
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
            const regionLabel = getRegionLabel(s);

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
                className={`group flex flex-col justify-between bg-[var(--cn-surface)] border rounded-xl p-4 text-left transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cn-accent)] ${
                  isSelected
                    ? 'border-[var(--cn-ink)] shadow-sm'
                    : 'border-[var(--cn-border)] hover:border-[var(--cn-border-strong)]'
                }`}
              >
                <div className="space-y-2">
                  {/* Clean unboxed metadata kicker */}
                  <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--cn-ink-subtle)] tabular-nums">
                    <span className="truncate">
                      <strong className="font-mono font-semibold" style={{ color: accent }}>
                        {s.popularityRank ? `#${s.popularityRank}` : 'Custom'}
                      </strong>
                      {' · '}
                      {getCategoryLabel(s)}
                      {' · '}
                      {regionLabel}
                      {' · '}
                      {s.difficulty}
                    </span>
                    {isSelected && (
                      <span className="font-semibold text-[var(--cn-accent)] shrink-0">Current</span>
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
                        className="flex-1 min-w-0 px-2 py-1 text-sm font-semibold rounded border border-[var(--cn-accent)] bg-[var(--cn-surface)] text-[var(--cn-ink)] focus:outline-none"
                      />
                      <button
                        type="submit"
                        className="px-2 py-1 text-xs font-semibold rounded bg-[var(--cn-accent)] text-white cursor-pointer"
                      >
                        Save
                      </button>
                    </form>
                  ) : (
                    <div>
                      <h2 className="font-serif text-base font-semibold text-[var(--cn-ink)] leading-snug group-hover:text-[var(--cn-accent)] transition-colors">
                        {s.title}
                      </h2>
                      <p className="text-xs text-[var(--cn-ink-muted)] mt-0.5 truncate">
                        {s.composer}
                      </p>
                    </div>
                  )}
                </div>

                <div className="pt-3 mt-3 border-t border-[var(--cn-border-subtle)] flex items-center justify-between gap-2">
                  <div className="text-[11px] font-mono tabular-nums text-[var(--cn-ink-muted)]">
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
                          className="p-1.5 rounded-md text-[var(--cn-ink-subtle)] hover:text-[var(--cn-ink)] hover:bg-[var(--cn-surface-muted)] cursor-pointer"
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
                          className="p-1.5 rounded-md text-[var(--cn-ink-subtle)] hover:text-[var(--cn-danger)] hover:bg-[var(--cn-danger-soft)] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--cn-accent)]">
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
        <div className="bg-[var(--cn-surface)] border border-[var(--cn-border)] rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--cn-border)] bg-[var(--cn-surface-soft)] text-[11px] font-semibold text-[var(--cn-ink-subtle)]">
                  <th className="py-2.5 pl-4 pr-2 w-12">#</th>
                  <th className="py-2.5 px-3">Title &amp; Composer</th>
                  <th className="py-2.5 px-3 hidden sm:table-cell">Origin</th>
                  <th className="py-2.5 px-3 hidden md:table-cell">Category</th>
                  <th className="py-2.5 px-3 hidden md:table-cell">Key</th>
                  <th className="py-2.5 px-3 hidden lg:table-cell">Time</th>
                  <th className="py-2.5 px-3 text-right">Bars</th>
                  <th className="py-2.5 px-3 text-right hidden sm:table-cell">Notes</th>
                  <th className="py-2.5 px-3 text-right hidden lg:table-cell">BPM</th>
                  <th className="py-2.5 px-3 hidden xl:table-cell">Level</th>
                  <th className="py-2.5 pl-3 pr-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--cn-border-subtle)] text-sm">
                {filteredSongs.map((s, idx) => {
                  const isSelected = s.id === activeSongId;
                  const isCustom = !BUILT_IN_SONG_IDS.has(s.id);
                  const accent = getAccent(s, idx);
                  const playableCount = s.events.filter((e) => !e.isRest).length;
                  const completed = completedCounts[s.id] ?? 0;
                  const isEditing = renamingId === s.id;
                  const regionLabel = getRegionLabel(s);

                  return (
                    <tr
                      key={s.id}
                      onClick={() => {
                        if (!isEditing) onSelectSong(s.id);
                      }}
                      className={`transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[var(--cn-accent-soft)]'
                          : 'hover:bg-[var(--cn-surface-soft)]'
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
                              className="px-2 py-1 text-sm font-semibold rounded border border-[var(--cn-accent)] bg-[var(--cn-surface)] text-[var(--cn-ink)] focus:outline-none w-52"
                            />
                            <button
                              type="submit"
                              className="px-2 py-1 text-xs font-semibold rounded bg-[var(--cn-accent)] text-white cursor-pointer"
                            >
                              Save
                            </button>
                          </form>
                        ) : (
                          <div>
                            <div className="font-semibold text-[var(--cn-ink)] leading-snug">
                              {s.title}
                              {isSelected && (
                                <span className="ml-2 text-[11px] font-medium text-[var(--cn-accent)]">
                                  Current
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-[var(--cn-ink-subtle)] truncate max-w-xs">
                              {s.composer}
                              {completed > 0 ? ` · Done ${completed}×` : ''}
                            </div>
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3 text-xs text-[var(--cn-ink-muted)] whitespace-nowrap hidden sm:table-cell">
                        {regionLabel}
                      </td>
                      <td className="py-3 px-3 text-xs text-[var(--cn-ink-muted)] whitespace-nowrap hidden md:table-cell">
                        {getCategoryLabel(s)}
                      </td>
                      <td className="py-3 px-3 text-xs text-[var(--cn-ink-muted)] whitespace-nowrap hidden md:table-cell">
                        {s.keySignature}
                      </td>
                      <td className="py-3 px-3 font-mono text-xs tabular-nums text-[var(--cn-ink-muted)] whitespace-nowrap hidden lg:table-cell">
                        {s.timeSignature.beatsPerMeasure}/{s.timeSignature.beatUnit}
                      </td>
                      <td className="py-3 px-3 font-mono text-xs tabular-nums text-[var(--cn-ink)] text-right whitespace-nowrap">
                        {s.totalMeasures}
                      </td>
                      <td className="py-3 px-3 font-mono text-xs tabular-nums text-[var(--cn-ink-muted)] text-right whitespace-nowrap hidden sm:table-cell">
                        {playableCount > 0 ? playableCount : '—'}
                      </td>
                      <td className="py-3 px-3 font-mono text-xs tabular-nums text-[var(--cn-ink-muted)] text-right whitespace-nowrap hidden lg:table-cell">
                        {s.defaultBpm}
                      </td>
                      <td className="py-3 px-3 text-xs text-[var(--cn-ink-muted)] whitespace-nowrap hidden xl:table-cell">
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
                                className="p-1.5 rounded-md text-[var(--cn-ink-subtle)] hover:text-[var(--cn-ink)] hover:bg-[var(--cn-surface-muted)] cursor-pointer"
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
                                className="p-1.5 rounded-md text-[var(--cn-ink-subtle)] hover:text-[var(--cn-danger)] hover:bg-[var(--cn-danger-soft)] cursor-pointer"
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
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-md bg-[var(--cn-accent-soft)] text-[var(--cn-accent)] hover:bg-[var(--cn-accent)] hover:text-white transition-colors cursor-pointer"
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

