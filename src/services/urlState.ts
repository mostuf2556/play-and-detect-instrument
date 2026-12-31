import { FluteModel, InstrumentMode } from '../types/music';
import { ActiveGuitarGameId } from '../components/GuitarGamesHub';

export type UrlAppMode = 'practice' | 'songs' | 'record' | 'game';
export type UrlSongViewMode = 'grid' | 'list';
export type UrlSongCategory = 'all' | 'rhyme' | 'classical' | 'folk' | 'study' | 'custom';

export interface ParsedUrlState {
  mode?: UrlAppMode;
  songId?: string;
  instrument?: InstrumentMode;
  fluteModel?: FluteModel;
  bpm?: number;
  loopStart?: number;
  loopEnd?: number;
  autoScroll?: boolean;
  colorNotes?: boolean;
  gameId?: ActiveGuitarGameId;
  songsView?: UrlSongViewMode;
  songsCategory?: UrlSongCategory;
  songsQuery?: string;
}

const VALID_MODES = new Set<UrlAppMode>(['practice', 'songs', 'record', 'game']);
const VALID_INSTRUMENTS = new Set<InstrumentMode>(['guitar', 'piano', 'flute']);
const VALID_FLUTES = new Set<FluteModel>(['yamaha-yrs24b', 'boehm-flute']);
const VALID_GAMES = new Set<ActiveGuitarGameId>([
  'hub',
  'fretboard-drop',
  'sprint',
  'memory',
  'chords',
]);
const VALID_SONG_CATEGORIES = new Set<UrlSongCategory>([
  'all',
  'rhyme',
  'classical',
  'folk',
  'study',
  'custom',
]);

export function readUrlState(): ParsedUrlState {
  if (typeof window === 'undefined') return {};
  try {
    const params = new URLSearchParams(window.location.search);
    const out: ParsedUrlState = {};

    const mode = params.get('mode') as UrlAppMode | null;
    if (mode && VALID_MODES.has(mode)) out.mode = mode;

    const song = params.get('song')?.trim();
    if (song) out.songId = song;

    const inst = params.get('inst') as InstrumentMode | null;
    if (inst && VALID_INSTRUMENTS.has(inst)) out.instrument = inst;

    const flute = params.get('flute') as FluteModel | null;
    if (flute && VALID_FLUTES.has(flute)) out.fluteModel = flute;

    const bpmRaw = params.get('bpm');
    if (bpmRaw !== null) {
      const bpm = Number(bpmRaw);
      if (Number.isFinite(bpm) && bpm >= 36 && bpm <= 220) {
        out.bpm = Math.round(bpm);
      }
    }

    const loopRaw = params.get('loop');
    if (loopRaw) {
      const m = loopRaw.match(/^(\d+)-(\d+)$/);
      if (m) {
        const s = Number(m[1]);
        const e = Number(m[2]);
        if (Number.isFinite(s) && Number.isFinite(e) && s >= 1 && e >= s) {
          out.loopStart = s;
          out.loopEnd = e;
        }
      }
    }

    const scroll = params.get('scroll');
    if (scroll === '0' || scroll === 'false') out.autoScroll = false;
    else if (scroll === '1' || scroll === 'true') out.autoScroll = true;

    const color = params.get('color');
    if (color === '0' || color === 'false') out.colorNotes = false;
    else if (color === '1' || color === 'true') out.colorNotes = true;

    const game = params.get('game') as ActiveGuitarGameId | null;
    if (game && VALID_GAMES.has(game)) out.gameId = game;

    const view = params.get('view');
    if (view === 'list' || view === 'grid') out.songsView = view;

    const cat = params.get('cat') as UrlSongCategory | null;
    if (cat && VALID_SONG_CATEGORIES.has(cat)) out.songsCategory = cat;

    const q = params.get('q');
    if (q !== null && q.trim()) out.songsQuery = q.trim();

    return out;
  } catch {
    return {};
  }
}

export interface UrlStateSnapshot {
  mode: UrlAppMode;
  songId: string;
  defaultSongId: string;
  instrument: InstrumentMode;
  fluteModel: FluteModel;
  bpm: number;
  songDefaultBpm: number;
  loopEnabled: boolean;
  loopStart: number;
  loopEnd: number;
  autoScroll: boolean;
  colorNotes: boolean;
  gameId: ActiveGuitarGameId;
  songsView?: UrlSongViewMode;
  songsCategory?: UrlSongCategory;
  songsQuery?: string;
}

export function buildUrlSearch(state: UrlStateSnapshot): string {
  const params = new URLSearchParams();

  if (state.mode !== 'practice') {
    params.set('mode', state.mode);
  }

  if (state.mode === 'game') {
    if (state.gameId && state.gameId !== 'hub') {
      params.set('game', state.gameId);
    }
  } else if (state.mode === 'songs') {
    if (state.songsView === 'list') params.set('view', 'list');
    if (state.songsCategory && state.songsCategory !== 'all') {
      params.set('cat', state.songsCategory);
    }
    if (state.songsQuery && state.songsQuery.trim()) {
      params.set('q', state.songsQuery.trim());
    }
  } else if (state.mode === 'practice') {
    if (state.songId && state.songId !== state.defaultSongId) {
      params.set('song', state.songId);
    }
    if (state.bpm !== state.songDefaultBpm) {
      params.set('bpm', String(Math.round(state.bpm)));
    }
    if (state.loopEnabled && state.loopStart >= 1 && state.loopEnd >= state.loopStart) {
      params.set('loop', `${state.loopStart}-${state.loopEnd}`);
    }
  }

  if (state.instrument !== 'guitar') {
    params.set('inst', state.instrument);
  }
  if (state.instrument === 'flute' && state.fluteModel !== 'yamaha-yrs24b') {
    params.set('flute', state.fluteModel);
  }
  if (!state.autoScroll) {
    params.set('scroll', '0');
  }
  if (!state.colorNotes) {
    params.set('color', '0');
  }

  const str = params.toString();
  return str ? `?${str}` : '';
}

export function writeUrlState(state: UrlStateSnapshot, historyMode: 'replace' | 'push' = 'replace'): void {
  if (typeof window === 'undefined') return;
  try {
    const nextSearch = buildUrlSearch(state);
    if (window.location.search === nextSearch) return;
    const nextUrl = `${window.location.pathname}${nextSearch}${window.location.hash}`;
    if (historyMode === 'push') {
      window.history.pushState(null, '', nextUrl);
    } else {
      window.history.replaceState(null, '', nextUrl);
    }
  } catch {
    // Ignore history API restrictions in sandboxed environments
  }
}
