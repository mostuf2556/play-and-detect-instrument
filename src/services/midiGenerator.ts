import { InstrumentMode, NOTE_NAMES, RecordedNote } from '../types/music';

export const MIDI_PPQ = 480; // Standard ticks per quarter note

export interface MidiEventEntry {
  index: number;
  midi: number;
  note: string;
  startTick: number;
  durationTicks: number;
  startBeats: number;
  durationBeats: number;
  velocity: number;
  intervalFromPrev: number | null;
  source: RecordedNote['source'];
}

export interface GeneratedMidiData {
  bytes: Uint8Array;
  byteLength: number;
  bpm: number;
  ppq: number;
  program: number;
  programName: string;
  detectedKey: string;
  events: MidiEventEntry[];
  midiNumbers: number[];
  intervals: number[];
  contour: string;
  totalDurationSec: number;
  totalTicks: number;
}

// Krumhansl-Schmuckler major/minor key profiles (deterministic, no AI)
const MAJOR_PROFILE = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88];
const MINOR_PROFILE = [6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];

export function estimateKeyFromNotes(notes: RecordedNote[]): string {
  if (notes.length < 3) return 'C Major';

  const histogram = new Array<number>(12).fill(0);
  for (const n of notes) {
    const pc = ((n.midi % 12) + 12) % 12;
    // Weight by note duration so melodic pillars count more than passing tones
    histogram[pc] += Math.max(0.2, n.durationMs / 1000);
  }

  let bestScore = -Infinity;
  let bestKey = 'C Major';

  for (let root = 0; root < 12; root++) {
    let majScore = 0;
    let minScore = 0;
    for (let i = 0; i < 12; i++) {
      const weight = histogram[(root + i) % 12];
      majScore += weight * MAJOR_PROFILE[i];
      minScore += weight * MINOR_PROFILE[i];
    }
    if (majScore > bestScore) {
      bestScore = majScore;
      bestKey = `${NOTE_NAMES[root]} Major`;
    }
    if (minScore > bestScore) {
      bestScore = minScore;
      bestKey = `${NOTE_NAMES[root]} Minor`;
    }
  }

  return bestKey;
}

function encodeVlq(value: number): number[] {
  let v = Math.max(0, Math.round(value));
  const bytes: number[] = [v & 0x7f];
  v >>= 7;
  while (v > 0) {
    bytes.unshift((v & 0x7f) | 0x80);
    v >>= 7;
  }
  return bytes;
}

function writeUint32BE(out: number[], value: number): void {
  out.push((value >>> 24) & 0xff);
  out.push((value >>> 16) & 0xff);
  out.push((value >>> 8) & 0xff);
  out.push(value & 0xff);
}

function writeUint16BE(out: number[], value: number): void {
  out.push((value >>> 8) & 0xff);
  out.push(value & 0xff);
}

function stringToAsciiBytes(str: string): number[] {
  const bytes: number[] = [];
  for (let i = 0; i < str.length; i++) {
    const code = str.charCodeAt(i);
    bytes.push(code >= 32 && code <= 126 ? code : 63);
  }
  return bytes;
}

/**
 * Pure client-side Standard MIDI File (SMF Format 0) generator.
 * Converts recorded notes directly into valid binary MIDI bytes with zero AI usage.
 */
export function generateMidiFromNotes(
  notes: RecordedNote[],
  bpm: number,
  instrument: InstrumentMode,
  trackName = 'Corda Note Recording'
): GeneratedMidiData {
  const safeBpm = Math.max(40, Math.min(240, Math.round(bpm || 92)));
  const msPerBeat = 60000 / safeBpm;
  const ticksPerMs = MIDI_PPQ / msPerBeat;

  // General MIDI program numbers (24 = Nylon Guitar, 0 = Acoustic Grand Piano, 73 = Flute)
  const program = instrument === 'guitar' ? 24 : instrument === 'flute' ? 73 : 0;
  const programName =
    instrument === 'guitar'
      ? 'Nylon Guitar'
      : instrument === 'flute'
      ? 'Flute'
      : 'Acoustic Grand Piano';
  const detectedKey = estimateKeyFromNotes(notes);

  const firstStartMs = notes.length > 0 ? notes[0].startMs : 0;
  const midiEvents: MidiEventEntry[] = [];
  const rawTrackMsgs: Array<{ tick: number; priority: number; data: number[] }> = [];

  // Track Name meta event (0xFF 0x03)
  const nameBytes = stringToAsciiBytes(trackName.slice(0, 64));
  rawTrackMsgs.push({
    tick: 0,
    priority: 0,
    data: [0xff, 0x03, ...encodeVlq(nameBytes.length), ...nameBytes],
  });

  // Set Tempo meta event (0xFF 0x51 0x03 tt tt tt)
  const mpq = Math.round(60_000_000 / safeBpm);
  rawTrackMsgs.push({
    tick: 0,
    priority: 1,
    data: [0xff, 0x51, 0x03, (mpq >>> 16) & 0xff, (mpq >>> 8) & 0xff, mpq & 0xff],
  });

  // Time Signature meta event (4/4)
  rawTrackMsgs.push({
    tick: 0,
    priority: 2,
    data: [0xff, 0x58, 0x04, 0x04, 0x02, 0x18, 0x08],
  });

  // Program Change on channel 0
  rawTrackMsgs.push({
    tick: 0,
    priority: 3,
    data: [0xc0, program],
  });

  const midiNumbers: number[] = [];
  const intervals: number[] = [];
  const contourChars: string[] = [];
  let maxEndTick = 0;

  notes.forEach((n, idx) => {
    const midi = Math.max(0, Math.min(127, Math.round(n.midi)));
    const relStartMs = Math.max(0, n.startMs - firstStartMs);
    const durMs = Math.max(90, n.durationMs);
    const startTick = Math.round(relStartMs * ticksPerMs);
    const durationTicks = Math.max(60, Math.round(durMs * ticksPerMs));
    const endTick = startTick + durationTicks;
    if (endTick > maxEndTick) maxEndTick = endTick;

    const velocity = n.source === 'mic' ? 92 : 98;
    const prevMidi = idx > 0 ? Math.round(notes[idx - 1].midi) : null;
    const intervalFromPrev = prevMidi === null ? null : midi - prevMidi;
    if (intervalFromPrev !== null) {
      intervals.push(intervalFromPrev);
      contourChars.push(intervalFromPrev > 0 ? 'U' : intervalFromPrev < 0 ? 'D' : 'S');
    }
    midiNumbers.push(midi);

    midiEvents.push({
      index: idx + 1,
      midi,
      note: n.label,
      startTick,
      durationTicks,
      startBeats: Number((startTick / MIDI_PPQ).toFixed(2)),
      durationBeats: Number((durationTicks / MIDI_PPQ).toFixed(2)),
      velocity,
      intervalFromPrev,
      source: n.source,
    });

    // Note On (channel 0)
    rawTrackMsgs.push({
      tick: startTick,
      priority: 5,
      data: [0x90, midi, velocity],
    });
    // Note Off (channel 0) — priority 4 so previous Note Off precedes new Note On at identical tick
    rawTrackMsgs.push({
      tick: endTick,
      priority: 4,
      data: [0x80, midi, 0x00],
    });
  });

  rawTrackMsgs.sort((a, b) => (a.tick !== b.tick ? a.tick - b.tick : a.priority - b.priority));

  const trackData: number[] = [];
  let lastTick = 0;
  for (const msg of rawTrackMsgs) {
    const delta = Math.max(0, msg.tick - lastTick);
    trackData.push(...encodeVlq(delta), ...msg.data);
    lastTick = msg.tick;
  }

  // End of Track meta event (0xFF 0x2F 0x00)
  trackData.push(0x00, 0xff, 0x2f, 0x00);

  // Assemble SMF Format 0 binary
  const out: number[] = [];
  // MThd header chunk
  out.push(0x4d, 0x54, 0x68, 0x64);
  writeUint32BE(out, 6);
  writeUint16BE(out, 0); // Format 0 (single track)
  writeUint16BE(out, 1); // 1 track
  writeUint16BE(out, MIDI_PPQ);

  // MTrk track chunk
  out.push(0x4d, 0x54, 0x72, 0x6b);
  writeUint32BE(out, trackData.length);
  out.push(...trackData);

  const bytes = new Uint8Array(out);
  const last = notes[notes.length - 1];
  const totalDurationSec = last
    ? Math.max(0, (last.startMs - firstStartMs + last.durationMs) / 1000)
    : 0;

  return {
    bytes,
    byteLength: bytes.byteLength,
    bpm: safeBpm,
    ppq: MIDI_PPQ,
    program,
    programName,
    detectedKey,
    events: midiEvents,
    midiNumbers,
    intervals,
    contour: contourChars.join(''),
    totalDurationSec,
    totalTicks: maxEndTick,
  };
}

export function formatMidiForClipboard(midi: GeneratedMidiData): string {
  return JSON.stringify(
    {
      format: 'SMF-0',
      ppq: midi.ppq,
      bpm: midi.bpm,
      program: midi.program,
      instrument: midi.programName,
      detectedKey: midi.detectedKey,
      totalNotes: midi.events.length,
      totalDurationSec: Number(midi.totalDurationSec.toFixed(2)),
      midiNumbers: midi.midiNumbers,
      intervals: midi.intervals,
      contour: midi.contour,
      events: midi.events.map((e) => ({
        midi: e.midi,
        note: e.note,
        startTick: e.startTick,
        durationTicks: e.durationTicks,
        durationBeats: e.durationBeats,
        velocity: e.velocity,
      })),
    },
    null,
    2
  );
}

export function downloadMidiBytes(bytes: Uint8Array, filenameBase: string): void {
  const safeBase =
    filenameBase
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'corda-note-recording';

  const bufferCopy = new Uint8Array(bytes.byteLength);
  bufferCopy.set(bytes);
  const blob = new Blob([bufferCopy], { type: 'audio/midi' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${safeBase}.mid`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
