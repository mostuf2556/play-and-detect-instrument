import { GUITAR_STRINGS, MusicEvent, Song } from '../types/music';

export const MIN_OCTAVE_SHIFT = -2;
export const MAX_OCTAVE_SHIFT = 2;
export const SONG_OCTAVE_STORAGE_KEY = 'corda-note-song-octave-v1';

export function clampOctaveShift(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(MIN_OCTAVE_SHIFT, Math.min(MAX_OCTAVE_SHIFT, Math.round(value)));
}

export function loadSongOctaveShifts(): Record<string, number> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(SONG_OCTAVE_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const result: Record<string, number> = {};
    for (const [songId, val] of Object.entries(parsed as Record<string, unknown>)) {
      if (typeof val === 'number' && Number.isFinite(val)) {
        const clamped = clampOctaveShift(val);
        if (clamped !== 0) result[songId] = clamped;
      }
    }
    return result;
  } catch {
    return {};
  }
}

export function saveSongOctaveShifts(map: Record<string, number>): void {
  if (typeof window === 'undefined') return;
  try {
    const compact: Record<string, number> = {};
    for (const [songId, val] of Object.entries(map)) {
      const clamped = clampOctaveShift(val);
      if (clamped !== 0) compact[songId] = clamped;
    }
    if (Object.keys(compact).length > 0) {
      window.localStorage.setItem(SONG_OCTAVE_STORAGE_KEY, JSON.stringify(compact));
    } else {
      window.localStorage.removeItem(SONG_OCTAVE_STORAGE_KEY);
    }
  } catch {
    // ignore storage quota errors
  }
}

export function formatOctaveShift(octaves: number): string {
  const c = clampOctaveShift(octaves);
  if (c > 0) return `+${c}`;
  return `${c}`;
}

/** Shift a written pitch label (e.g. 'F#4' or 'Bb3') by whole octaves while preserving enharmonic spelling. */
export function shiftWrittenNoteLabel(
  writtenNote: string | undefined,
  octaves: number
): string | undefined {
  if (!writtenNote || octaves === 0) return writtenNote;
  const match = /^([A-Ga-g][#b]?)(-?\d+)$/.exec(writtenNote.trim());
  if (!match) return writtenNote;
  const pitchClass = match[1];
  const octave = Number(match[2]);
  if (!Number.isFinite(octave)) return writtenNote;
  return `${pitchClass}${octave + octaves}`;
}

/**
 * Find the most readable standard-tuning classical guitar string/fret position
 * for a sounding MIDI pitch across frets 0–19 (preferring open strings and lower frets).
 */
export function findGuitarPositionForRange(
  soundingMidi: number
): { string: 1 | 2 | 3 | 4 | 5 | 6; fret: number; finger: 0 | 1 | 2 | 3 | 4 } | null {
  const candidates: Array<{ string: 1 | 2 | 3 | 4 | 5 | 6; fret: number }> = [];
  for (const s of GUITAR_STRINGS) {
    const fret = soundingMidi - s.openMidi;
    if (fret >= 0 && fret <= 19) {
      candidates.push({ string: s.stringNumber, fret });
    }
  }
  if (candidates.length === 0) return null;
  candidates.sort((a, b) => {
    const aFirstPos = a.fret <= 4 ? 0 : 1;
    const bFirstPos = b.fret <= 4 ? 0 : 1;
    if (aFirstPos !== bFirstPos) return aFirstPos - bFirstPos;
    if (a.fret === 0 && b.fret !== 0) return -1;
    if (b.fret === 0 && a.fret !== 0) return 1;
    if (a.fret !== b.fret) return a.fret - b.fret;
    return a.string - b.string;
  });
  const best = candidates[0];
  const finger: 0 | 1 | 2 | 3 | 4 =
    best.fret === 0
      ? 0
      : best.fret <= 4
      ? (best.fret as 1 | 2 | 3 | 4)
      : ((((best.fret - 1) % 4) + 1) as 1 | 2 | 3 | 4);
  return { ...best, finger };
}

/**
 * Apply a whole-octave shift to every playable event in a song.
 * Returns the original song reference when octaves === 0.
 */
export function applyOctaveShiftToSong(song: Song, octaves: number): Song {
  const clamped = clampOctaveShift(octaves);
  if (clamped === 0 || song.events.length === 0) return song;

  const events: MusicEvent[] = song.events.map((ev) => {
    if (ev.isRest) return ev;

    // Keep shifted MIDI cleanly inside standard piano range (A0=21..C8=108) while moving in whole octaves.
    let appliedOct = clamped;
    const baseWritten = ev.writtenMidi;
    if (typeof baseWritten === 'number') {
      while (appliedOct > 0 && baseWritten + appliedOct * 12 > 108) appliedOct -= 1;
      while (appliedOct < 0 && baseWritten + appliedOct * 12 < 21) appliedOct += 1;
    }

    const delta = appliedOct * 12;
    const nextWrittenMidi = typeof ev.writtenMidi === 'number' ? ev.writtenMidi + delta : undefined;
    const nextSoundingMidi =
      typeof ev.soundingMidi === 'number' ? ev.soundingMidi + delta : undefined;
    const nextWrittenNote = shiftWrittenNoteLabel(ev.writtenNote, appliedOct);

    const pos =
      typeof nextSoundingMidi === 'number'
        ? findGuitarPositionForRange(nextSoundingMidi)
        : null;

    return {
      ...ev,
      writtenMidi: nextWrittenMidi,
      soundingMidi: nextSoundingMidi,
      writtenNote: nextWrittenNote,
      string: pos?.string,
      fret: pos?.fret,
      finger: pos?.finger,
    };
  });

  return { ...song, events };
}
