import {
  InstrumentMode,
  MusicEvent,
  NOTE_NAMES,
  NoteDuration,
  RecordedNote,
  Song,
  midiToNoteLabel,
} from '../types/music';
import { estimateKeyFromNotes, generateMidiFromNotes, downloadMidiBytes } from './midiGenerator';
import { recordedTakeToSong } from './recordingService';

const SOLFEGE_BY_SEMITONE = [
  'Do',
  'Di',
  'Re',
  'Ri',
  'Mi',
  'Fa',
  'Fi',
  'Sol',
  'Si',
  'La',
  'Te',
  'Ti',
];

const GUITAR_OPEN_WRITTEN_MIDI: Array<{ string: 1 | 2 | 3 | 4 | 5 | 6; openWrittenMidi: number }> = [
  { string: 1, openWrittenMidi: 76 },
  { string: 2, openWrittenMidi: 71 },
  { string: 3, openWrittenMidi: 67 },
  { string: 4, openWrittenMidi: 62 },
  { string: 5, openWrittenMidi: 57 },
  { string: 6, openWrittenMidi: 52 },
];

const DURATION_BEATS: Record<NoteDuration, number> = {
  whole: 4,
  'dotted-half': 3,
  half: 2,
  'dotted-quarter': 1.5,
  quarter: 1,
  eighth: 0.5,
};

function sanitizeSlug(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'corda-note-song'
  );
}

function downloadTextFile(content: string, filename: string, mime = 'application/json'): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function normalizeDuration(val: unknown, fallbackBeats = 1): NoteDuration {
  if (
    val === 'whole' ||
    val === 'dotted-half' ||
    val === 'half' ||
    val === 'dotted-quarter' ||
    val === 'quarter' ||
    val === 'eighth'
  ) {
    return val;
  }
  if (fallbackBeats >= 3.5) return 'whole';
  if (fallbackBeats >= 2.5) return 'dotted-half';
  if (fallbackBeats >= 1.75) return 'half';
  if (fallbackBeats >= 1.25) return 'dotted-quarter';
  if (fallbackBeats >= 0.75) return 'quarter';
  return 'eighth';
}

function parseNoteNameToMidi(noteStr: string): number | null {
  const m = noteStr.trim().match(/^([A-Ga-g])([#♯b♭]?)(-?\d)$/);
  if (!m) return null;
  const letterMap: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  let pc = letterMap[m[1].toUpperCase()];
  if (pc === undefined) return null;
  if (m[2] === '#' || m[2] === '♯') pc += 1;
  else if (m[2] === 'b' || m[2] === '♭') pc -= 1;
  const octave = Number(m[3]);
  return (octave + 1) * 12 + pc;
}

function findBestGuitarPos(writtenMidi: number): {
  string: 1 | 2 | 3 | 4 | 5 | 6;
  fret: number;
  finger: 0 | 1 | 2 | 3 | 4;
} {
  const candidates: Array<{ string: 1 | 2 | 3 | 4 | 5 | 6; fret: number }> = [];
  for (const s of GUITAR_OPEN_WRITTEN_MIDI) {
    const fret = writtenMidi - s.openWrittenMidi;
    if (fret >= 0 && fret <= 12) {
      candidates.push({ string: s.string, fret });
    }
  }
  if (candidates.length === 0) {
    return { string: 3, fret: 0, finger: 0 };
  }
  candidates.sort((a, b) => {
    const aFirst = a.fret <= 4 ? 0 : 1;
    const bFirst = b.fret <= 4 ? 0 : 1;
    if (aFirst !== bFirst) return aFirst - bFirst;
    if (a.fret === 0 && b.fret !== 0) return -1;
    if (b.fret === 0 && a.fret !== 0) return 1;
    return a.fret - b.fret;
  });
  const best = candidates[0];
  return {
    string: best.string,
    fret: best.fret,
    finger: best.fret === 0 ? 0 : best.fret <= 4 ? (best.fret as 1 | 2 | 3 | 4) : 1,
  };
}

export function exportSongToJson(song: Song): string {
  return JSON.stringify(
    {
      format: 'corda-note-song',
      version: 1,
      exportedAt: new Date().toISOString(),
      song,
    },
    null,
    2
  );
}

export function downloadSongJson(song: Song): void {
  const content = exportSongToJson(song);
  downloadTextFile(content, `${sanitizeSlug(song.title)}.corda.json`);
}

export function downloadCustomSongsBundle(songs: Song[]): void {
  const payload = JSON.stringify(
    {
      format: 'corda-note-song-bundle',
      version: 1,
      exportedAt: new Date().toISOString(),
      songs,
    },
    null,
    2
  );
  downloadTextFile(payload, 'corda-note-custom-songs.json');
}

export function exportSongToMidi(song: Song, instrument: InstrumentMode = 'guitar'): void {
  const bpm = Math.max(40, Math.min(220, Math.round(song.defaultBpm || 92)));
  const msPerBeat = 60000 / bpm;
  const beatsPerMeasure = song.timeSignature?.beatsPerMeasure || 4;
  const beatUnit = song.timeSignature?.beatUnit || 4;
  const beatScale = 4 / beatUnit;

  const notes: RecordedNote[] = [];
  song.events.forEach((ev, idx) => {
    if (ev.isRest) return;
    const midi =
      instrument === 'guitar'
        ? ev.soundingMidi ?? (ev.writtenMidi !== undefined ? ev.writtenMidi - 12 : null)
        : ev.writtenMidi ?? ev.soundingMidi ?? null;
    if (midi === null || !Number.isFinite(midi)) return;

    const absBeat = ((ev.measure - 1) * beatsPerMeasure + ev.beatStart) * beatScale;
    const durBeats = (ev.beats || 1) * beatScale;
    notes.push({
      id: ev.id || `exp-${idx}`,
      midi: Math.max(21, Math.min(108, Math.round(midi))),
      label: midiToNoteLabel(Math.round(midi)).replace('#', '♯'),
      startMs: Math.round(absBeat * msPerBeat),
      durationMs: Math.max(120, Math.round(durBeats * msPerBeat * 0.92)),
      source: instrument,
    });
  });

  const midiData = generateMidiFromNotes(notes, bpm, instrument, song.title);
  downloadMidiBytes(midiData.bytes, song.title);
}

export function buildBlankSongTemplate(): string {
  const sample: Song = {
    id: 'custom-template',
    title: 'My Custom Song',
    subtitle: 'Custom arrangement',
    composer: 'Me',
    difficulty: 'Beginner',
    keySignature: 'C Major',
    timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
    defaultBpm: 92,
    totalMeasures: 2,
    measuresPerSystem: 2,
    practiceTip: 'Play slowly in Wait-for-note mode with mic detection enabled.',
    events: [
      {
        id: 't-1',
        measure: 1,
        beatStart: 0,
        beats: 1,
        duration: 'quarter',
        writtenNote: 'C4',
        solfege: 'Do',
        lyric: 'Note 1',
      },
      {
        id: 't-2',
        measure: 1,
        beatStart: 1,
        beats: 1,
        duration: 'quarter',
        writtenNote: 'D4',
        solfege: 'Re',
      },
      {
        id: 't-3',
        measure: 1,
        beatStart: 2,
        beats: 1,
        duration: 'quarter',
        writtenNote: 'E4',
        solfege: 'Mi',
      },
      {
        id: 't-4',
        measure: 1,
        beatStart: 3,
        beats: 1,
        duration: 'quarter',
        writtenNote: 'F4',
        solfege: 'Fa',
      },
      {
        id: 't-5',
        measure: 2,
        beatStart: 0,
        beats: 4,
        duration: 'whole',
        writtenNote: 'G4',
        solfege: 'Sol',
      },
    ],
  };
  return exportSongToJson(sample);
}

function normalizeImportedSongObject(raw: Record<string, unknown>, idxOffset: number): Song {
  const title =
    typeof raw.title === 'string' && raw.title.trim()
      ? raw.title.trim().slice(0, 100)
      : `Imported Song ${idxOffset + 1}`;

  const rawTs =
    raw.timeSignature && typeof raw.timeSignature === 'object'
      ? (raw.timeSignature as Record<string, unknown>)
      : {};
  const beatsPerMeasure =
    typeof rawTs.beatsPerMeasure === 'number' && rawTs.beatsPerMeasure >= 2 && rawTs.beatsPerMeasure <= 12
      ? Math.round(rawTs.beatsPerMeasure)
      : 4;
  const beatUnit =
    typeof rawTs.beatUnit === 'number' && [2, 4, 8].includes(rawTs.beatUnit)
      ? rawTs.beatUnit
      : 4;

  const rawEvents = Array.isArray(raw.events) ? raw.events : [];
  if (rawEvents.length === 0) {
    throw new Error(`"${title}" has no events array.`);
  }

  let autoMeasure = 1;
  let autoBeat = 0;
  const normalizedEvents: MusicEvent[] = [];

  rawEvents.forEach((item, i) => {
    if (!item || typeof item !== 'object') return;
    const ev = item as Record<string, unknown>;
    const rawBeats =
      typeof ev.beats === 'number' && ev.beats > 0
        ? ev.beats
        : typeof ev.duration === 'string' && ev.duration in DURATION_BEATS
        ? DURATION_BEATS[ev.duration as NoteDuration]
        : 1;
    const duration = normalizeDuration(ev.duration, rawBeats);
    const beats = typeof ev.beats === 'number' && ev.beats > 0 ? ev.beats : DURATION_BEATS[duration];

    const measure =
      typeof ev.measure === 'number' && ev.measure >= 1 ? Math.round(ev.measure) : autoMeasure;
    const beatStart =
      typeof ev.beatStart === 'number' && ev.beatStart >= 0 ? ev.beatStart : autoBeat;

    autoBeat = beatStart + beats;
    while (autoBeat >= beatsPerMeasure - 0.001) {
      autoBeat = Math.max(0, Number((autoBeat - beatsPerMeasure).toFixed(3)));
      autoMeasure += 1;
    }

    if (ev.isRest) {
      normalizedEvents.push({
        id: typeof ev.id === 'string' && ev.id ? ev.id : `imp-e-${i + 1}`,
        measure,
        beatStart,
        beats,
        duration,
        isRest: true,
      });
      return;
    }

    let writtenMidi =
      typeof ev.writtenMidi === 'number' && Number.isFinite(ev.writtenMidi)
        ? Math.round(ev.writtenMidi)
        : null;
    if (writtenMidi === null && typeof ev.writtenNote === 'string') {
      writtenMidi = parseNoteNameToMidi(ev.writtenNote);
    }
    const soundingFromRaw =
      typeof ev.soundingMidi === 'number' && Number.isFinite(ev.soundingMidi)
        ? Math.round(ev.soundingMidi)
        : typeof ev.midi === 'number' && Number.isFinite(ev.midi)
        ? Math.round(ev.midi)
        : null;

    if (writtenMidi === null && soundingFromRaw !== null) {
      writtenMidi = soundingFromRaw + 12;
      while (writtenMidi < 52) writtenMidi += 12;
      while (writtenMidi > 88) writtenMidi -= 12;
    }

    if (writtenMidi === null) return;

    const soundingMidi = soundingFromRaw ?? writtenMidi - 12;
    const writtenNote =
      typeof ev.writtenNote === 'string' && ev.writtenNote.trim()
        ? ev.writtenNote.trim()
        : midiToNoteLabel(writtenMidi);

    const pc = ((writtenMidi % 12) + 12) % 12;
    const pos = findBestGuitarPos(writtenMidi);

    const validStr =
      typeof ev.string === 'number' && [1, 2, 3, 4, 5, 6].includes(ev.string)
        ? (ev.string as 1 | 2 | 3 | 4 | 5 | 6)
        : pos.string;
    const validFret =
      typeof ev.fret === 'number' && ev.fret >= 0 && ev.fret <= 20 ? Math.round(ev.fret) : pos.fret;
    const validFinger =
      typeof ev.finger === 'number' && [0, 1, 2, 3, 4].includes(ev.finger)
        ? (ev.finger as 0 | 1 | 2 | 3 | 4)
        : pos.finger;

    normalizedEvents.push({
      id: typeof ev.id === 'string' && ev.id ? ev.id : `imp-e-${i + 1}`,
      measure,
      beatStart,
      beats,
      duration,
      writtenNote,
      writtenMidi,
      soundingMidi,
      solfege:
        typeof ev.solfege === 'string' && ev.solfege.trim()
          ? ev.solfege.trim()
          : SOLFEGE_BY_SEMITONE[pc],
      lyric: typeof ev.lyric === 'string' ? ev.lyric : undefined,
      string: validStr,
      fret: validFret,
      finger: validFinger,
      accidental:
        ev.accidental === 'sharp' || ev.accidental === 'flat' || ev.accidental === 'natural'
          ? ev.accidental
          : writtenNote.includes('#')
          ? 'sharp'
          : writtenNote.includes('b')
          ? 'flat'
          : undefined,
      beamGroup: typeof ev.beamGroup === 'string' ? ev.beamGroup : undefined,
    });
  });

  if (!normalizedEvents.some((e) => !e.isRest)) {
    throw new Error(`"${title}" did not contain any valid musical notes.`);
  }

  const totalMeasures =
    typeof raw.totalMeasures === 'number' && raw.totalMeasures >= 1
      ? Math.max(Math.round(raw.totalMeasures), ...normalizedEvents.map((e) => e.measure))
      : Math.max(1, ...normalizedEvents.map((e) => e.measure));

  const uniqueId = `custom-imp-${Date.now()}-${idxOffset}`;

  return {
    id: uniqueId,
    title,
    subtitle:
      typeof raw.subtitle === 'string' && raw.subtitle.trim()
        ? raw.subtitle.trim()
        : 'Imported custom song',
    composer:
      typeof raw.composer === 'string' && raw.composer.trim()
        ? raw.composer.trim()
        : 'Imported',
    difficulty:
      typeof raw.difficulty === 'string' && raw.difficulty.trim()
        ? raw.difficulty.trim()
        : 'Custom',
    keySignature:
      typeof raw.keySignature === 'string' && raw.keySignature.trim()
        ? raw.keySignature.trim()
        : 'C Major',
    timeSignature: { beatsPerMeasure, beatUnit },
    defaultBpm:
      typeof raw.defaultBpm === 'number' && raw.defaultBpm >= 40 && raw.defaultBpm <= 220
        ? Math.round(raw.defaultBpm)
        : 92,
    totalMeasures,
    measuresPerSystem:
      typeof raw.measuresPerSystem === 'number' && raw.measuresPerSystem >= 1
        ? Math.min(8, Math.round(raw.measuresPerSystem))
        : totalMeasures <= 4
        ? totalMeasures
        : 4,
    practiceTip:
      typeof raw.practiceTip === 'string' && raw.practiceTip.trim()
        ? raw.practiceTip.trim()
        : 'Imported song ready for Wait-for-note mic practice or playback.',
    events: normalizedEvents,
  };
}

export function parseImportedJsonSongs(rawText: string): Song[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('Could not parse JSON. Check formatting or export a song first to see the structure.');
  }

  const rawList: Array<Record<string, unknown>> = [];
  if (Array.isArray(parsed)) {
    for (const item of parsed) {
      if (item && typeof item === 'object') rawList.push(item as Record<string, unknown>);
    }
  } else if (parsed && typeof parsed === 'object') {
    const obj = parsed as Record<string, unknown>;
    if (obj.song && typeof obj.song === 'object') {
      rawList.push(obj.song as Record<string, unknown>);
    } else if (Array.isArray(obj.songs)) {
      for (const s of obj.songs) {
        if (s && typeof s === 'object') rawList.push(s as Record<string, unknown>);
      }
    } else if (Array.isArray(obj.events)) {
      rawList.push(obj);
    }
  }

  if (rawList.length === 0) {
    throw new Error(
      'JSON did not match a Corda Note song format (expected { song: ... }, { songs: [...] }, or { title, events: [...] }).'
    );
  }

  return rawList.map((raw, idx) => normalizeImportedSongObject(raw, idx));
}

/**
 * Pure TypeScript Standard MIDI File (Format 0 / Format 1) parser.
 * Converts MIDI tracks into a playable Corda Note Song without external dependencies.
 */
export function parseImportedMidiFile(
  bytes: Uint8Array,
  fallbackTitle: string,
  instrument: InstrumentMode = 'guitar'
): Song {
  if (bytes.length < 14) {
    throw new Error('File is too small to be a valid MIDI file.');
  }

  const readUint32 = (pos: number) =>
    ((bytes[pos] << 24) | (bytes[pos + 1] << 16) | (bytes[pos + 2] << 8) | bytes[pos + 3]) >>> 0;
  const readUint16 = (pos: number) => (bytes[pos] << 8) | bytes[pos + 1];

  const headerId = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]);
  if (headerId !== 'MThd') {
    throw new Error('Not a valid Standard MIDI file (missing MThd header).');
  }

  const headerLen = readUint32(4);
  const trackCount = readUint16(10);
  const division = readUint16(12);
  if (division & 0x8000) {
    throw new Error('SMPTE timecode MIDI files are not supported.');
  }
  const ppq = Math.max(24, division);

  let offset = 8 + headerLen;
  let bpm = 96;
  let trackTitle = '';

  interface RawMidiNote {
    tickStart: number;
    tickEnd: number;
    midi: number;
  }
  const rawNotes: RawMidiNote[] = [];

  for (let t = 0; t < trackCount && offset + 8 <= bytes.length; t++) {
    const chunkId = String.fromCharCode(
      bytes[offset],
      bytes[offset + 1],
      bytes[offset + 2],
      bytes[offset + 3]
    );
    const chunkLen = readUint32(offset + 4);
    offset += 8;
    const trackEnd = Math.min(bytes.length, offset + chunkLen);

    if (chunkId !== 'MTrk') {
      offset = trackEnd;
      continue;
    }

    let p = offset;
    let absTick = 0;
    let runningStatus = 0;
    const activeNotes = new Map<string, number>();

    const readVlq = (): number => {
      let val = 0;
      while (p < trackEnd) {
        const b = bytes[p++];
        val = (val << 7) | (b & 0x7f);
        if ((b & 0x80) === 0) break;
      }
      return val;
    };

    while (p < trackEnd) {
      absTick += readVlq();
      if (p >= trackEnd) break;

      let status = bytes[p];
      if (status < 0x80) {
        status = runningStatus;
      } else {
        p++;
        if (status < 0xf0) runningStatus = status;
      }

      if (status === 0xff) {
        if (p >= trackEnd) break;
        const metaType = bytes[p++];
        const len = readVlq();
        const dataStart = p;
        const dataEnd = Math.min(trackEnd, p + len);
        if (metaType === 0x51 && dataEnd - dataStart >= 3) {
          const mpq =
            (bytes[dataStart] << 16) | (bytes[dataStart + 1] << 8) | bytes[dataStart + 2];
          if (mpq > 0) {
            bpm = Math.max(40, Math.min(220, Math.round(60_000_000 / mpq)));
          }
        } else if (metaType === 0x03 && !trackTitle && dataEnd > dataStart) {
          let name = '';
          for (let k = dataStart; k < dataEnd; k++) {
            if (bytes[k] >= 32 && bytes[k] <= 126) name += String.fromCharCode(bytes[k]);
          }
          if (name.trim()) trackTitle = name.trim();
        }
        p = dataEnd;
      } else if (status === 0xf0 || status === 0xf7) {
        const len = readVlq();
        p = Math.min(trackEnd, p + len);
      } else {
        const msgType = status & 0xf0;
        const channel = status & 0x0f;
        if (msgType === 0xc0 || msgType === 0xd0) {
          p = Math.min(trackEnd, p + 1);
        } else {
          if (p + 1 >= trackEnd) break;
          const d1 = bytes[p++];
          const d2 = bytes[p++];
          if (msgType === 0x90 && d2 > 0) {
            activeNotes.set(`${channel}-${d1}`, absTick);
          } else if (msgType === 0x80 || (msgType === 0x90 && d2 === 0)) {
            const key = `${channel}-${d1}`;
            const startTick = activeNotes.get(key);
            if (startTick !== undefined) {
              activeNotes.delete(key);
              rawNotes.push({
                tickStart: startTick,
                tickEnd: Math.max(startTick + Math.round(ppq / 4), absTick),
                midi: d1,
              });
            }
          }
        }
      }
    }
    offset = trackEnd;
  }

  if (rawNotes.length === 0) {
    throw new Error('No playable MIDI notes were found in this file.');
  }

  // Sort chronologically and collapse chords to highest melody pitch for single-line notation
  rawNotes.sort((a, b) => (a.tickStart !== b.tickStart ? a.tickStart - b.tickStart : b.midi - a.midi));
  const melodyNotes: RawMidiNote[] = [];
  for (const rn of rawNotes) {
    const prev = melodyNotes[melodyNotes.length - 1];
    if (prev && Math.abs(rn.tickStart - prev.tickStart) <= Math.round(ppq * 0.15)) {
      if (rn.midi > prev.midi) {
        melodyNotes[melodyNotes.length - 1] = rn;
      }
    } else {
      melodyNotes.push(rn);
    }
  }

  const msPerBeat = 60000 / bpm;
  const firstTick = melodyNotes[0].tickStart;
  const recorded: RecordedNote[] = melodyNotes.map((rn, i) => {
    const startMs = Math.round(((rn.tickStart - firstTick) / ppq) * msPerBeat);
    const durationMs = Math.max(120, Math.round(((rn.tickEnd - rn.tickStart) / ppq) * msPerBeat));
    return {
      id: `mid-${i + 1}`,
      midi: Math.max(24, Math.min(108, rn.midi)),
      label: midiToNoteLabel(rn.midi).replace('#', '♯'),
      startMs,
      durationMs,
      source: instrument,
    };
  });

  const cleanTitle =
    trackTitle && trackTitle.toLowerCase() !== 'corda note recording'
      ? trackTitle
      : fallbackTitle.replace(/\.(mid|midi)$/i, '') || 'Imported MIDI Song';

  const song = recordedTakeToSong({
    id: `imp-mid-${Date.now()}`,
    name: cleanTitle,
    createdAt: new Date().toISOString(),
    instrument,
    estimatedBpm: bpm,
    notes: recorded,
  });

  const uniqueSuffix = Math.random().toString(36).slice(2, 6);
  return {
    ...song,
    id: `custom-imp-mid-${Date.now()}-${uniqueSuffix}`,
    subtitle: `${recorded.length} imported MIDI notes · ${estimateKeyFromNotes(recorded)}`,
    composer: 'Imported MIDI',
    difficulty: 'Custom MIDI',
  };
}

// ---------------------------------------------------------------------------
// MusicXML (.musicxml / .xml) & Compressed MusicXML (.mxl) Import
// ---------------------------------------------------------------------------

const STEP_TO_SEMITONE: Record<string, number> = {
  C: 0,
  D: 2,
  E: 4,
  F: 5,
  G: 7,
  A: 9,
  B: 11,
};

const MAJOR_KEYS_BY_FIFTHS: Record<number, string> = {
  [-7]: 'Cb Major',
  [-6]: 'Gb Major',
  [-5]: 'Db Major',
  [-4]: 'Ab Major',
  [-3]: 'Eb Major',
  [-2]: 'Bb Major',
  [-1]: 'F Major',
  0: 'C Major',
  1: 'G Major',
  2: 'D Major',
  3: 'A Major',
  4: 'E Major',
  5: 'B Major',
  6: 'F# Major',
  7: 'C# Major',
};

const MINOR_KEYS_BY_FIFTHS: Record<number, string> = {
  [-7]: 'Ab Minor',
  [-6]: 'Eb Minor',
  [-5]: 'Bb Minor',
  [-4]: 'F Minor',
  [-3]: 'C Minor',
  [-2]: 'G Minor',
  [-1]: 'D Minor',
  0: 'A Minor',
  1: 'E Minor',
  2: 'B Minor',
  3: 'F# Minor',
  4: 'C# Minor',
  5: 'G# Minor',
  6: 'D# Minor',
  7: 'A# Minor',
};

function fifthsToKeyName(fifths: number, mode: string): string {
  const clamped = Math.max(-7, Math.min(7, Math.round(fifths)));
  if (mode.toLowerCase().includes('minor')) {
    return MINOR_KEYS_BY_FIFTHS[clamped] ?? 'A Minor';
  }
  return MAJOR_KEYS_BY_FIFTHS[clamped] ?? 'C Major';
}

function getDirectChildText(el: Element, tagName: string): string {
  const child = Array.from(el.children).find((c) => c.localName === tagName);
  return child?.textContent?.trim() ?? '';
}

function buildNormalizedNoteEvent(
  id: string,
  measure: number,
  beatStart: number,
  beats: number,
  writtenMidi: number,
  options?: {
    lyric?: string;
    writtenNote?: string;
    soundingMidi?: number;
    accidental?: 'sharp' | 'flat' | 'natural';
  }
): MusicEvent {
  const roundedWritten = Math.max(24, Math.min(108, Math.round(writtenMidi)));
  const pc = ((roundedWritten % 12) + 12) % 12;
  const writtenNote = options?.writtenNote || midiToNoteLabel(roundedWritten);
  const pos = findBestGuitarPos(roundedWritten);
  const safeBeats = Math.max(0.25, Number(beats.toFixed(3)));
  const safeBeatStart = Math.max(0, Number(beatStart.toFixed(3)));
  return {
    id,
    measure,
    beatStart: safeBeatStart,
    beats: safeBeats,
    duration: normalizeDuration(undefined, safeBeats),
    writtenNote,
    writtenMidi: roundedWritten,
    soundingMidi: options?.soundingMidi ?? roundedWritten - 12,
    solfege: SOLFEGE_BY_SEMITONE[pc],
    lyric: options?.lyric || undefined,
    string: pos.string,
    fret: pos.fret,
    finger: pos.finger,
    accidental:
      options?.accidental ??
      (writtenNote.includes('#') ? 'sharp' : writtenNote.includes('b') ? 'flat' : undefined),
  };
}

function adjustMidiRangeForInstrument(midi: number, instrument: InstrumentMode): number {
  let m = Math.round(midi);
  if (instrument === 'guitar') {
    while (m < 52) m += 12;
    while (m > 88) m -= 12;
  } else if (instrument === 'flute') {
    while (m < 60) m += 12;
    while (m > 96) m -= 12;
  }
  return Math.max(24, Math.min(108, m));
}

export function parseImportedMusicXml(
  xmlText: string,
  fallbackTitle: string,
  instrument: InstrumentMode = 'guitar'
): Song {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlText, 'application/xml');
  const parserError = doc.querySelector('parsererror');
  if (parserError) {
    throw new Error('Could not parse MusicXML file. Ensure it is valid XML.');
  }

  const root = doc.documentElement;
  if (!root) {
    throw new Error('MusicXML file is empty.');
  }
  if (root.localName === 'score-timewise') {
    throw new Error('Timewise MusicXML scores are not supported yet. Export as score-partwise (.musicxml / .mxl).');
  }

  const workTitle = doc.querySelector('work > work-title')?.textContent?.trim();
  const movementTitle = doc.querySelector('movement-title')?.textContent?.trim();
  const title =
    workTitle ||
    movementTitle ||
    fallbackTitle.replace(/\.(musicxml|xml|mxl)$/i, '').trim() ||
    'Imported MusicXML Song';

  const composerEl =
    doc.querySelector('identification > creator[type="composer"]') ??
    doc.querySelector('identification > creator');
  const composer = composerEl?.textContent?.trim() || 'Imported MusicXML';

  const parts = Array.from(doc.getElementsByTagName('part'));
  if (parts.length === 0) {
    throw new Error('No <part> elements were found in this MusicXML file.');
  }

  // Pick the part with the most pitched notes (usually melody / lead)
  let bestPart = parts[0];
  let bestPitchCount = -1;
  for (const part of parts) {
    const pitchCount = part.getElementsByTagName('pitch').length;
    if (pitchCount > bestPitchCount) {
      bestPitchCount = pitchCount;
      bestPart = part;
    }
  }
  if (bestPitchCount <= 0) {
    throw new Error('No pitched notes were found in this MusicXML score.');
  }

  const measures = Array.from(bestPart.getElementsByTagName('measure'));
  let divisions = 1;
  let beatsPerMeasure = 4;
  let beatUnit = 4;
  let keySignature = 'C Major';
  let bpm = 96;
  let octaveChange = 0;

  interface TempXmlEvent {
    measure: number;
    beatStart: number;
    beats: number;
    isRest: boolean;
    midi: number;
    writtenNote?: string;
    accidental?: 'sharp' | 'flat' | 'natural';
    lyric?: string;
    tieStop?: boolean;
  }

  const collected: TempXmlEvent[] = [];

  measures.forEach((measureEl, mIdx) => {
    const measureNum = mIdx + 1;
    let cursorTicks = 0;
    let lastNoteStartTicks = 0;
    let lastNotePitch: TempXmlEvent | null = null;

    for (const child of Array.from(measureEl.children)) {
      const tag = child.localName;

      if (tag === 'attributes') {
        const divText = getDirectChildText(child, 'divisions');
        if (divText) {
          const d = Number(divText);
          if (Number.isFinite(d) && d > 0) divisions = d;
        }
        const timeEl = Array.from(child.children).find((c) => c.localName === 'time');
        if (timeEl) {
          const b = Number(getDirectChildText(timeEl, 'beats'));
          const bt = Number(getDirectChildText(timeEl, 'beat-type'));
          if (Number.isFinite(b) && b >= 2 && b <= 12) beatsPerMeasure = Math.round(b);
          if ([2, 4, 8].includes(bt)) beatUnit = bt;
        }
        const keyEl = Array.from(child.children).find((c) => c.localName === 'key');
        if (keyEl) {
          const fifths = Number(getDirectChildText(keyEl, 'fifths'));
          const mode = getDirectChildText(keyEl, 'mode') || 'major';
          if (Number.isFinite(fifths)) keySignature = fifthsToKeyName(fifths, mode);
        }
        const transposeEl = Array.from(child.children).find((c) => c.localName === 'transpose');
        if (transposeEl) {
          const oc = Number(getDirectChildText(transposeEl, 'octave-change'));
          if (Number.isFinite(oc)) octaveChange = oc;
        }
      } else if (tag === 'direction') {
        const soundEl = child.querySelector('sound[tempo]');
        if (soundEl) {
          const t = Number(soundEl.getAttribute('tempo'));
          if (Number.isFinite(t) && t >= 36 && t <= 240) bpm = Math.round(t);
        } else {
          const perMin = child.querySelector('metronome > per-minute')?.textContent?.trim();
          if (perMin) {
            const t = Number(perMin);
            if (Number.isFinite(t) && t >= 36 && t <= 240) bpm = Math.round(t);
          }
        }
      } else if (tag === 'sound') {
        const t = Number(child.getAttribute('tempo'));
        if (Number.isFinite(t) && t >= 36 && t <= 240) bpm = Math.round(t);
      } else if (tag === 'backup') {
        const dur = Number(getDirectChildText(child, 'duration'));
        if (Number.isFinite(dur) && dur > 0) {
          cursorTicks = Math.max(0, cursorTicks - dur);
        }
      } else if (tag === 'forward') {
        const dur = Number(getDirectChildText(child, 'duration'));
        if (Number.isFinite(dur) && dur > 0) {
          cursorTicks += dur;
        }
      } else if (tag === 'note') {
        const isGrace = Array.from(child.children).some((c) => c.localName === 'grace');
        if (isGrace) continue;

        const isChord = Array.from(child.children).some((c) => c.localName === 'chord');
        const isRest = Array.from(child.children).some((c) => c.localName === 'rest');
        const durTicks = Math.max(0, Number(getDirectChildText(child, 'duration')) || 0);
        if (durTicks <= 0) continue;

        const noteStartTicks = isChord ? lastNoteStartTicks : cursorTicks;
        const quarterScale = beatUnit / 4;
        const beatStart = (noteStartTicks / divisions) * quarterScale;
        const beats = (durTicks / divisions) * quarterScale;

        if (!isChord) {
          lastNoteStartTicks = cursorTicks;
          cursorTicks += durTicks;
        }

        const voiceText = getDirectChildText(child, 'voice');
        if (voiceText && voiceText !== '1' && collected.some((e) => e.measure === measureNum && !e.isRest)) {
          // Keep voice 1 as primary melody line for clean single-line notation
          continue;
        }

        if (isRest) {
          if (!isChord) {
            collected.push({
              measure: measureNum,
              beatStart,
              beats,
              isRest: true,
              midi: 0,
            });
            lastNotePitch = null;
          }
          continue;
        }

        const pitchEl = Array.from(child.children).find((c) => c.localName === 'pitch');
        if (!pitchEl) continue;
        const step = getDirectChildText(pitchEl, 'step').toUpperCase();
        const alter = Number(getDirectChildText(pitchEl, 'alter') || '0');
        const octave = Number(getDirectChildText(pitchEl, 'octave') || '4');
        const basePc = STEP_TO_SEMITONE[step];
        if (basePc === undefined || !Number.isFinite(octave)) continue;

        const rawMidi = (octave + 1) * 12 + basePc + Math.round(alter);
        const writtenMidi = adjustMidiRangeForInstrument(
          octaveChange < 0 && instrument === 'guitar' ? rawMidi : rawMidi,
          instrument
        );
        const accidental: 'sharp' | 'flat' | 'natural' | undefined =
          alter > 0 ? 'sharp' : alter < 0 ? 'flat' : undefined;

        const lyricEl = Array.from(child.children).find((c) => c.localName === 'lyric');
        const lyric = lyricEl ? getDirectChildText(lyricEl, 'text') : '';

        const ties = Array.from(child.children).filter((c) => c.localName === 'tie');
        const tieStop = ties.some((t) => t.getAttribute('type') === 'stop');

        if (tieStop && lastNotePitch && !lastNotePitch.isRest && lastNotePitch.midi === writtenMidi) {
          lastNotePitch.beats += beats;
          continue;
        }

        const writtenOctave = Math.floor(writtenMidi / 12) - 1;
        const alterStr = alter > 0 ? '#' : alter < 0 ? 'b' : '';
        const candidate: TempXmlEvent = {
          measure: measureNum,
          beatStart,
          beats,
          isRest: false,
          midi: writtenMidi,
          writtenNote: `${step}${alterStr}${writtenOctave}`,
          accidental,
          lyric: lyric || undefined,
          tieStop,
        };

        if (isChord) {
          // Collapse simultaneous chord tones to the highest melodic note
          const prevIdx = collected.length - 1;
          if (
            prevIdx >= 0 &&
            !collected[prevIdx].isRest &&
            collected[prevIdx].measure === measureNum &&
            Math.abs(collected[prevIdx].beatStart - beatStart) < 0.01
          ) {
            if (writtenMidi > collected[prevIdx].midi) {
              if (!candidate.lyric && collected[prevIdx].lyric) {
                candidate.lyric = collected[prevIdx].lyric;
              }
              collected[prevIdx] = candidate;
              lastNotePitch = candidate;
            }
          } else {
            collected.push(candidate);
            lastNotePitch = candidate;
          }
        } else {
          collected.push(candidate);
          lastNotePitch = candidate;
        }
      }
    }
  });

  if (!collected.some((e) => !e.isRest)) {
    throw new Error('MusicXML file did not contain any valid playable notes.');
  }

  // Sort within each measure cleanly and convert to MusicEvent
  collected.sort((a, b) => (a.measure !== b.measure ? a.measure - b.measure : a.beatStart - b.beatStart));
  const events: MusicEvent[] = collected.map((item, idx) => {
    if (item.isRest) {
      const safeBeats = Math.max(0.25, Number(item.beats.toFixed(3)));
      return {
        id: `xml-r-${idx + 1}`,
        measure: item.measure,
        beatStart: Math.max(0, Number(item.beatStart.toFixed(3))),
        beats: safeBeats,
        duration: normalizeDuration(undefined, safeBeats),
        isRest: true,
      };
    }
    return buildNormalizedNoteEvent(`xml-n-${idx + 1}`, item.measure, item.beatStart, item.beats, item.midi, {
      lyric: item.lyric,
      writtenNote: item.writtenNote,
      accidental: item.accidental,
    });
  });

  const playableCount = events.filter((e) => !e.isRest).length;
  const totalMeasures = Math.max(1, ...events.map((e) => e.measure));
  const safeBpm = Math.max(36, Math.min(220, bpm));
  const uniqueSuffix = Math.random().toString(36).slice(2, 6);

  return {
    id: `custom-imp-xml-${Date.now()}-${uniqueSuffix}`,
    title: title.slice(0, 100),
    subtitle: `${playableCount} notes imported from MusicXML · ${keySignature}`,
    composer,
    difficulty: 'Custom XML',
    keySignature,
    timeSignature: { beatsPerMeasure, beatUnit },
    defaultBpm: safeBpm,
    totalMeasures,
    measuresPerSystem: totalMeasures <= 4 ? totalMeasures : 4,
    practiceTip: 'Imported from MusicXML. Adjust tempo or loop any bars for focused practice.',
    events,
  };
}

interface ZipEntry {
  name: string;
  method: number;
  compressedSize: number;
  localHeaderOffset: number;
}

async function inflateDeflateRaw(compressed: Uint8Array): Promise<Uint8Array> {
  if (typeof DecompressionStream === 'undefined') {
    throw new Error('This browser cannot decompress .mxl files. Please upload an uncompressed .musicxml or .xml file.');
  }
  const copy = new Uint8Array(compressed.byteLength);
  copy.set(compressed);
  const stream = new Blob([copy]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  const buffer = await new Response(stream).arrayBuffer();
  return new Uint8Array(buffer);
}

async function extractZipEntryBytes(zipBytes: Uint8Array, entry: ZipEntry): Promise<Uint8Array> {
  const view = new DataView(zipBytes.buffer, zipBytes.byteOffset, zipBytes.byteLength);
  const off = entry.localHeaderOffset;
  if (off + 30 > zipBytes.length || view.getUint32(off, true) !== 0x04034b50) {
    throw new Error(`Corrupt ZIP header while reading "${entry.name}".`);
  }
  const nameLen = view.getUint16(off + 26, true);
  const extraLen = view.getUint16(off + 28, true);
  const dataStart = off + 30 + nameLen + extraLen;
  const dataEnd = dataStart + entry.compressedSize;
  if (dataEnd > zipBytes.length) {
    throw new Error(`Truncated ZIP entry "${entry.name}".`);
  }
  const slice = zipBytes.subarray(dataStart, dataEnd);
  if (entry.method === 0) {
    return slice;
  }
  if (entry.method === 8) {
    return inflateDeflateRaw(slice);
  }
  throw new Error(`Unsupported ZIP compression method (${entry.method}) inside .mxl file.`);
}

function readZipCentralDirectory(zipBytes: Uint8Array): ZipEntry[] {
  const view = new DataView(zipBytes.buffer, zipBytes.byteOffset, zipBytes.byteLength);
  const minOffset = Math.max(0, zipBytes.length - 65557);
  let eocdOffset = -1;
  for (let i = zipBytes.length - 22; i >= minOffset; i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) {
    throw new Error('Not a valid .mxl archive (ZIP directory not found).');
  }

  const totalEntries = view.getUint16(eocdOffset + 10, true);
  const cdOffset = view.getUint32(eocdOffset + 16, true);
  const decoder = new TextDecoder('utf-8');
  const entries: ZipEntry[] = [];
  let pos = cdOffset;

  for (let i = 0; i < totalEntries && pos + 46 <= zipBytes.length; i++) {
    if (view.getUint32(pos, true) !== 0x02014b50) break;
    const method = view.getUint16(pos + 10, true);
    const compressedSize = view.getUint32(pos + 20, true);
    const nameLen = view.getUint16(pos + 28, true);
    const extraLen = view.getUint16(pos + 30, true);
    const commentLen = view.getUint16(pos + 32, true);
    const localHeaderOffset = view.getUint32(pos + 42, true);
    const nameBytes = zipBytes.subarray(pos + 46, pos + 46 + nameLen);
    entries.push({
      name: decoder.decode(nameBytes),
      method,
      compressedSize,
      localHeaderOffset,
    });
    pos += 46 + nameLen + extraLen + commentLen;
  }

  return entries;
}

/**
 * Pure browser-native compressed MusicXML (.mxl) loader using DecompressionStream('deflate-raw').
 */
export async function parseImportedMxlFile(
  bytes: Uint8Array,
  fallbackTitle: string,
  instrument: InstrumentMode = 'guitar'
): Promise<Song> {
  const entries = readZipCentralDirectory(bytes);
  if (entries.length === 0) {
    throw new Error('The .mxl archive is empty.');
  }

  const decoder = new TextDecoder('utf-8');
  let targetPath = '';

  const containerEntry = entries.find((e) => e.name.toLowerCase() === 'meta-inf/container.xml');
  if (containerEntry) {
    try {
      const containerXml = decoder.decode(await extractZipEntryBytes(bytes, containerEntry));
      const containerDoc = new DOMParser().parseFromString(containerXml, 'application/xml');
      const rootFile = containerDoc.querySelector('rootfile[full-path]');
      if (rootFile) {
        targetPath = rootFile.getAttribute('full-path')?.trim() ?? '';
      }
    } catch {
      // fall back to first xml file below
    }
  }

  const targetEntry =
    (targetPath && entries.find((e) => e.name === targetPath)) ||
    entries.find((e) => {
      const lower = e.name.toLowerCase();
      return !lower.startsWith('meta-inf/') && (lower.endsWith('.musicxml') || lower.endsWith('.xml'));
    });

  if (!targetEntry) {
    throw new Error('No MusicXML score file was found inside this .mxl archive.');
  }

  const xmlBytes = await extractZipEntryBytes(bytes, targetEntry);
  const xmlText = decoder.decode(xmlBytes);
  return parseImportedMusicXml(xmlText, fallbackTitle, instrument);
}

// ---------------------------------------------------------------------------
// ABC Notation (.abc) Import & Export
// ---------------------------------------------------------------------------

const ABC_MAJOR_KEY_ACCIDENTALS: Record<string, Record<string, number>> = {
  C: {},
  G: { F: 1 },
  D: { F: 1, C: 1 },
  A: { F: 1, C: 1, G: 1 },
  E: { F: 1, C: 1, G: 1, D: 1 },
  B: { F: 1, C: 1, G: 1, D: 1, A: 1 },
  'F#': { F: 1, C: 1, G: 1, D: 1, A: 1, E: 1 },
  'C#': { F: 1, C: 1, G: 1, D: 1, A: 1, E: 1, B: 1 },
  F: { B: -1 },
  BB: { B: -1, E: -1 },
  EB: { B: -1, E: -1, A: -1 },
  AB: { B: -1, E: -1, A: -1, D: -1 },
  DB: { B: -1, E: -1, A: -1, D: -1, G: -1 },
  GB: { B: -1, E: -1, A: -1, D: -1, G: -1, C: -1 },
  CB: { B: -1, E: -1, A: -1, D: -1, G: -1, C: -1, F: -1 },
};

const RELATIVE_MAJOR_FOR_MINOR: Record<string, string> = {
  A: 'C',
  E: 'G',
  B: 'D',
  'F#': 'A',
  'C#': 'E',
  'G#': 'B',
  'D#': 'F#',
  D: 'F',
  G: 'BB',
  C: 'EB',
  F: 'AB',
  BB: 'DB',
  EB: 'GB',
};

function parseAbcKey(rawKey: string): { label: string; accidentals: Record<string, number> } {
  const cleaned = rawKey.trim().split(/\s+/)[0] || 'C';
  const m = cleaned.match(/^([A-Ga-g])([#b]?)(m|min|minor|maj|major)?$/i);
  if (!m) return { label: 'C Major', accidentals: {} };
  const letter = m[1].toUpperCase();
  const acc = m[2] === '#' ? '#' : m[2] === 'b' ? 'b' : '';
  const isMinor = Boolean(m[3] && m[3].toLowerCase().startsWith('m') && !m[3].toLowerCase().startsWith('maj'));
  const keyToken = `${letter}${acc.toUpperCase()}`;
  const label = `${letter}${acc} ${isMinor ? 'Minor' : 'Major'}`;
  const majorKey = isMinor ? RELATIVE_MAJOR_FOR_MINOR[keyToken] ?? 'C' : keyToken;
  return {
    label,
    accidentals: { ...(ABC_MAJOR_KEY_ACCIDENTALS[majorKey] ?? {}) },
  };
}

function parseAbcMeter(rawMeter: string): { beatsPerMeasure: number; beatUnit: number } {
  const m = rawMeter.trim();
  if (m === 'C') return { beatsPerMeasure: 4, beatUnit: 4 };
  if (m === 'C|') return { beatsPerMeasure: 2, beatUnit: 2 };
  const frac = m.match(/^(\d+)\s*\/\s*(\d+)$/);
  if (frac) {
    const num = Math.max(2, Math.min(12, Number(frac[1])));
    const den = [2, 4, 8].includes(Number(frac[2])) ? Number(frac[2]) : 4;
    return { beatsPerMeasure: num, beatUnit: den };
  }
  return { beatsPerMeasure: 4, beatUnit: 4 };
}

function parseAbcLengthFraction(rawLen: string): number {
  const m = rawLen.trim().match(/^(\d+)?\s*\/\s*(\d+)?$/);
  if (!m) {
    const whole = Number(rawLen.trim());
    return Number.isFinite(whole) && whole > 0 ? whole : 1 / 8;
  }
  const num = m[1] ? Number(m[1]) : 1;
  const den = m[2] ? Number(m[2]) : 2;
  if (!Number.isFinite(num) || !Number.isFinite(den) || den <= 0) return 1 / 8;
  return num / den;
}

function parseAbcTempo(rawTempo: string): number | null {
  const eq = rawTempo.match(/(?:(\d+)\s*\/\s*(\d+)\s*=\s*)?(\d+)/);
  if (!eq) return null;
  const val = Number(eq[3]);
  if (!Number.isFinite(val) || val < 36 || val > 240) return null;
  if (eq[1] && eq[2]) {
    const unit = Number(eq[1]) / Number(eq[2]);
    // Convert to quarter-note BPM
    const quarterBpm = val * (unit / 0.25);
    return Math.max(36, Math.min(220, Math.round(quarterBpm)));
  }
  return Math.max(36, Math.min(220, Math.round(val)));
}

function splitAbcLyrics(raw: string): string[] {
  return raw
    .replace(/[-_]/g, ' ')
    .replace(/[~*|\\]/g, ' ')
    .split(/\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function parseAbcDurationToken(str: string, start: number): { mult: number; next: number } {
  let i = start;
  let numStr = '';
  while (i < str.length && str[i] >= '0' && str[i] <= '9') numStr += str[i++];
  if (i < str.length && str[i] === '/') {
    let slashes = 0;
    while (i < str.length && str[i] === '/') {
      slashes++;
      i++;
    }
    let denStr = '';
    while (i < str.length && str[i] >= '0' && str[i] <= '9') denStr += str[i++];
    const num = numStr ? Number(numStr) : 1;
    const den = denStr ? Number(denStr) : Math.pow(2, slashes);
    return { mult: den > 0 ? num / den : 1, next: i };
  }
  const mult = numStr ? Number(numStr) : 1;
  return { mult: mult > 0 ? mult : 1, next: i };
}

export function looksLikeMusicXml(text: string): boolean {
  const head = text.trimStart().slice(0, 400);
  return head.startsWith('<?xml') || head.includes('<score-partwise') || head.includes('<score-timewise');
}

export function looksLikeAbcNotation(text: string): boolean {
  const lines = text.split(/\r?\n/).slice(0, 20);
  let headerHits = 0;
  for (const line of lines) {
    if (/^[XTMLQKC]:\s*.+/.test(line.trim())) headerHits += 1;
  }
  return headerHits >= 2;
}

export function parseImportedAbcNotation(
  abcText: string,
  fallbackTitle: string,
  instrument: InstrumentMode = 'guitar'
): Song {
  const lines = abcText.split(/\r?\n/);
  let title = '';
  let composer = 'Imported ABC';
  let meter = { beatsPerMeasure: 4, beatUnit: 4 };
  let explicitUnitLen: number | null = null;
  let bpm = 100;
  let keyInfo = { label: 'C Major', accidentals: {} as Record<string, number> };
  const bodyLines: string[] = [];
  const lyricQueue: string[] = [];
  let inSecondVoice = false;

  for (const rawLine of lines) {
    const noComment = rawLine.replace(/%.*$/, '').trim();
    if (!noComment) continue;

    const headerMatch = noComment.match(/^([A-Za-z]):\s*(.*)$/);
    if (headerMatch) {
      const code = headerMatch[1];
      const val = headerMatch[2].trim();
      if (code === 'T' && !title) title = val;
      else if (code === 'C') composer = val || composer;
      else if (code === 'M') meter = parseAbcMeter(val);
      else if (code === 'L') explicitUnitLen = parseAbcLengthFraction(val);
      else if (code === 'Q') {
        const parsedBpm = parseAbcTempo(val);
        if (parsedBpm) bpm = parsedBpm;
      } else if (code === 'K') keyInfo = parseAbcKey(val);
      else if (code === 'V') {
        const vId = val.split(/\s+/)[0];
        inSecondVoice = Boolean(vId && vId !== '1');
      } else if (code === 'w' && !inSecondVoice) {
        lyricQueue.push(...splitAbcLyrics(val));
      }
      continue;
    }

    if (!inSecondVoice) {
      bodyLines.push(noComment);
    }
  }

  const unitLen = explicitUnitLen ?? (meter.beatsPerMeasure / meter.beatUnit >= 0.75 ? 1 / 8 : 1 / 16);
  const events: MusicEvent[] = [];
  let measure = 1;
  let beatInMeasure = 0;
  let barAccidentals: Record<string, number> = {};
  let pendingBrokenFactor = 1;
  let lyricIdx = 0;
  let noteCounter = 0;
  let restCounter = 0;

  const advanceMeasureIfNeeded = (durBeats: number) => {
    beatInMeasure += durBeats;
    if (beatInMeasure >= meter.beatsPerMeasure - 0.001) {
      beatInMeasure = Math.max(0, Number((beatInMeasure - meter.beatsPerMeasure).toFixed(3)));
      measure += 1;
      barAccidentals = {};
    }
  };

  for (const line of bodyLines) {
    let i = 0;
    while (i < line.length) {
      const ch = line[i];

      // Whitespace or slur/tie/decoration tokens
      if (/\s/.test(ch) || ch === '(' || ch === ')' || ch === '~' || ch === '.' || ch === '-' || ch === '\\') {
        i++;
        continue;
      }
      // Skip grace notes { ... }
      if (ch === '{') {
        const close = line.indexOf('}', i + 1);
        i = close === -1 ? line.length : close + 1;
        continue;
      }
      // Skip quoted chord symbols "Am"
      if (ch === '"') {
        const close = line.indexOf('"', i + 1);
        i = close === -1 ? line.length : close + 1;
        continue;
      }
      // Skip decorations !fermata!
      if (ch === '!') {
        const close = line.indexOf('!', i + 1);
        i = close === -1 ? line.length : close + 1;
        continue;
      }
      // Inline field [K:G], [M:3/4], or inline chord [CEG]
      if (ch === '[') {
        const close = line.indexOf(']', i + 1);
        if (close === -1) {
          i++;
          continue;
        }
        const inner = line.slice(i + 1, close).trim();
        const inlineField = inner.match(/^([MLQK]):\s*(.*)$/);
        if (inlineField) {
          const code = inlineField[1];
          const val = inlineField[2];
          if (code === 'M') meter = parseAbcMeter(val);
          else if (code === 'L') explicitUnitLen = parseAbcLengthFraction(val);
          else if (code === 'Q') {
            const parsedBpm = parseAbcTempo(val);
            if (parsedBpm) bpm = parsedBpm;
          } else if (code === 'K') keyInfo = parseAbcKey(val);
          i = close + 1;
          continue;
        }

        // Inline chord [CEG]2 -> pick highest pitch
        let highestMidi = -1;
        let highestAcc: 'sharp' | 'flat' | 'natural' | undefined;
        let j = 0;
        while (j < inner.length) {
          let accMod: number | null = null;
          let accLabel: 'sharp' | 'flat' | 'natural' | undefined;
          if (inner[j] === '^') {
            accMod = inner[j + 1] === '^' ? 2 : 1;
            accLabel = 'sharp';
            j += accMod;
          } else if (inner[j] === '_') {
            accMod = inner[j + 1] === '_' ? -2 : -1;
            accLabel = 'flat';
            j += Math.abs(accMod);
          } else if (inner[j] === '=') {
            accMod = 0;
            accLabel = 'natural';
            j += 1;
          }
          const letter = inner[j];
          if (letter && /[A-Ga-g]/.test(letter)) {
            j++;
            const upper = letter.toUpperCase();
            let oct = letter === upper ? 4 : 5;
            while (j < inner.length && (inner[j] === "'" || inner[j] === ',')) {
              oct += inner[j] === "'" ? 1 : -1;
              j++;
            }
            const alter = accMod ?? barAccidentals[upper] ?? keyInfo.accidentals[upper] ?? 0;
            const midi = (oct + 1) * 12 + STEP_TO_SEMITONE[upper] + alter;
            if (midi > highestMidi) {
              highestMidi = midi;
              highestAcc = accLabel;
            }
          } else {
            j++;
          }
        }
        const { mult, next } = parseAbcDurationToken(line, close + 1);
        i = next;
        if (highestMidi > 0) {
          const activeUnit = explicitUnitLen ?? unitLen;
          let beats = activeUnit * mult * meter.beatUnit * pendingBrokenFactor;
          pendingBrokenFactor = 1;
          if (line[i] === '>') {
            beats *= 1.5;
            pendingBrokenFactor = 0.5;
            i++;
          } else if (line[i] === '<') {
            beats *= 0.5;
            pendingBrokenFactor = 1.5;
            i++;
          }
          noteCounter++;
          events.push(
            buildNormalizedNoteEvent(
              `abc-n-${noteCounter}`,
              measure,
              beatInMeasure,
              beats,
              adjustMidiRangeForInstrument(highestMidi, instrument),
              { lyric: lyricQueue[lyricIdx++], accidental: highestAcc }
            )
          );
          advanceMeasureIfNeeded(beats);
        }
        continue;
      }

      // Bar lines
      if (ch === '|' || ch === ':') {
        while (i < line.length && (line[i] === '|' || line[i] === ':' || line[i] === ']')) {
          i++;
        }
        if (beatInMeasure > 0.01) {
          measure += 1;
          beatInMeasure = 0;
        }
        barAccidentals = {};
        continue;
      }

      // Whole-bar rest (Z) or regular rest (z / x)
      if (ch === 'z' || ch === 'x' || ch === 'Z') {
        const isWholeBar = ch === 'Z';
        const { mult, next } = parseAbcDurationToken(line, i + 1);
        i = next;
        const activeUnit = explicitUnitLen ?? unitLen;
        const beats = isWholeBar
          ? meter.beatsPerMeasure * mult
          : activeUnit * mult * meter.beatUnit * pendingBrokenFactor;
        pendingBrokenFactor = 1;
        if (isWholeBar) {
          for (let b = 0; b < Math.max(1, Math.round(mult)); b++) {
            restCounter++;
            events.push({
              id: `abc-r-${restCounter}`,
              measure,
              beatStart: 0,
              beats: meter.beatsPerMeasure,
              duration: normalizeDuration(undefined, meter.beatsPerMeasure),
              isRest: true,
            });
            measure += 1;
            beatInMeasure = 0;
            barAccidentals = {};
          }
        } else {
          restCounter++;
          const safeBeats = Math.max(0.25, Number(beats.toFixed(3)));
          events.push({
            id: `abc-r-${restCounter}`,
            measure,
            beatStart: Number(beatInMeasure.toFixed(3)),
            beats: safeBeats,
            duration: normalizeDuration(undefined, safeBeats),
            isRest: true,
          });
          advanceMeasureIfNeeded(safeBeats);
        }
        continue;
      }

      // Accidental + note letter
      let accMod: number | null = null;
      let accLabel: 'sharp' | 'flat' | 'natural' | undefined;
      if (ch === '^' || ch === '_' || ch === '=') {
        let j = i;
        if (line[j] === '^') {
          accMod = line[j + 1] === '^' ? 2 : 1;
          accLabel = 'sharp';
          j += accMod;
        } else if (line[j] === '_') {
          accMod = line[j + 1] === '_' ? -2 : -1;
          accLabel = 'flat';
          j += Math.abs(accMod);
        } else {
          accMod = 0;
          accLabel = 'natural';
          j += 1;
        }
        if (j >= line.length || !/[A-Ga-g]/.test(line[j])) {
          i++;
          continue;
        }
        i = j;
      }

      const letter = line[i];
      if (/[A-Ga-g]/.test(letter)) {
        i++;
        const upper = letter.toUpperCase();
        let octave = letter === upper ? 4 : 5;
        while (i < line.length && (line[i] === "'" || line[i] === ',')) {
          octave += line[i] === "'" ? 1 : -1;
          i++;
        }
        if (accMod !== null) {
          barAccidentals[upper] = accMod;
        }
        const alter = accMod ?? barAccidentals[upper] ?? keyInfo.accidentals[upper] ?? 0;
        const rawMidi = (octave + 1) * 12 + STEP_TO_SEMITONE[upper] + alter;

        const { mult, next } = parseAbcDurationToken(line, i);
        i = next;
        const activeUnit = explicitUnitLen ?? unitLen;
        let beats = activeUnit * mult * meter.beatUnit * pendingBrokenFactor;
        pendingBrokenFactor = 1;
        if (i < line.length && line[i] === '>') {
          beats *= 1.5;
          pendingBrokenFactor = 0.5;
          i++;
        } else if (i < line.length && line[i] === '<') {
          beats *= 0.5;
          pendingBrokenFactor = 1.5;
          i++;
        }

        noteCounter++;
        events.push(
          buildNormalizedNoteEvent(
            `abc-n-${noteCounter}`,
            measure,
            beatInMeasure,
            beats,
            adjustMidiRangeForInstrument(rawMidi, instrument),
            { lyric: lyricQueue[lyricIdx++], accidental: accLabel }
          )
        );
        advanceMeasureIfNeeded(beats);
        continue;
      }

      i++;
    }
  }

  if (!events.some((e) => !e.isRest)) {
    throw new Error('ABC notation did not contain any playable notes.');
  }

  const totalMeasures = Math.max(1, ...events.map((e) => e.measure));
  const cleanTitle =
    title || fallbackTitle.replace(/\.(abc|txt)$/i, '').trim() || 'Imported ABC Song';
  const uniqueSuffix = Math.random().toString(36).slice(2, 6);

  return {
    id: `custom-imp-abc-${Date.now()}-${uniqueSuffix}`,
    title: cleanTitle.slice(0, 100),
    subtitle: `${noteCounter} notes imported from ABC · ${keyInfo.label}`,
    composer,
    difficulty: 'Custom ABC',
    keySignature: keyInfo.label,
    timeSignature: meter,
    defaultBpm: bpm,
    totalMeasures,
    measuresPerSystem: totalMeasures <= 4 ? totalMeasures : 4,
    practiceTip: 'Imported from ABC notation. Adjust tempo or loop bars as needed.',
    events,
  };
}

function midiToAbcToken(midi: number): string {
  const names = ['C', '^C', 'D', '^D', 'E', 'F', '^F', 'G', '^G', 'A', '^A', 'B'];
  const rounded = Math.round(midi);
  const pc = ((rounded % 12) + 12) % 12;
  const octave = Math.floor(rounded / 12) - 1;
  const base = names[pc];
  const acc = base.startsWith('^') ? '^' : '';
  const letter = base.replace('^', '');
  if (octave >= 5) {
    return `${acc}${letter.toLowerCase()}${"'".repeat(octave - 5)}`;
  }
  return `${acc}${letter}${','.repeat(Math.max(0, 4 - octave))}`;
}

export function exportSongToAbc(song: Song): string {
  const beatUnit = song.timeSignature?.beatUnit || 4;
  const beatsPerMeasure = song.timeSignature?.beatsPerMeasure || 4;
  const unitPerWhole = 1 / 8; // L:1/8
  const keyClean = song.keySignature
    .replace(/\s*Major/i, '')
    .replace(/\s*Minor/i, 'm')
    .replace(/♯/g, '#')
    .replace(/♭/g, 'b')
    .trim() || 'C';

  const header = [
    'X:1',
    `T:${song.title}`,
    `C:${song.composer || 'Corda Note'}`,
    `M:${beatsPerMeasure}/${beatUnit}`,
    'L:1/8',
    `Q:1/4=${Math.round(song.defaultBpm || 92)}`,
    `K:${keyClean}`,
  ];

  const byMeasure = new Map<number, MusicEvent[]>();
  for (const ev of song.events) {
    const arr = byMeasure.get(ev.measure) ?? [];
    arr.push(ev);
    byMeasure.set(ev.measure, arr);
  }

  const lines: string[] = [];
  let lineTokens: string[] = [];
  let lineLyrics: string[] = [];
  let hasLineLyrics = false;

  for (let m = 1; m <= song.totalMeasures; m++) {
    const evs = (byMeasure.get(m) ?? []).slice().sort((a, b) => a.beatStart - b.beatStart);
    const barTokens = evs.map((ev) => {
      const units = Math.max(1, Math.round((ev.beats / beatUnit) / unitPerWhole));
      const durStr = units === 1 ? '' : String(units);
      if (ev.isRest) return `z${durStr}`;
      const midi = ev.writtenMidi ?? parseNoteNameToMidi(ev.writtenNote || 'C4') ?? 60;
      if (ev.lyric?.trim()) {
        lineLyrics.push(ev.lyric.trim());
        hasLineLyrics = true;
      } else {
        lineLyrics.push('*');
      }
      return `${midiToAbcToken(midi)}${durStr}`;
    });
    lineTokens.push(barTokens.join(' ') || `z${Math.round((beatsPerMeasure / beatUnit) / unitPerWhole)}`);

    if (m % 4 === 0 || m === song.totalMeasures) {
      lines.push(`${lineTokens.join(' | ')} ${m === song.totalMeasures ? '|]' : '|'}`);
      if (hasLineLyrics) {
        lines.push(`w: ${lineLyrics.join(' ')}`);
      }
      lineTokens = [];
      lineLyrics = [];
      hasLineLyrics = false;
    }
  }

  return [...header, ...lines].join('\n');
}

export function downloadSongAbc(song: Song): void {
  const content = exportSongToAbc(song);
  downloadTextFile(content, `${sanitizeSlug(song.title)}.abc`, 'text/vnd.abc;charset=utf-8');
}

