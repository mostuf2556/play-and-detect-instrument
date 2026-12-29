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
  const recorded: RecordedNote[] = melodyNotes.slice(0, 240).map((rn, i) => {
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
