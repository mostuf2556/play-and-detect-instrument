import {
  InstrumentMode,
  MusicEvent,
  NOTE_NAMES,
  NoteDuration,
  RecordedNote,
  RecordedTake,
  Song,
  SongIdentificationMatch,
  SongIdentificationResult,
  midiToNoteLabel,
} from '../types/music';
import { executeLoggedFetch, fetchOpenRouterAllModels } from './aiProviders';
import { logClient } from './diagnosticLog';
import { estimateKeyFromNotes, generateMidiFromNotes } from './midiGenerator';

const RECORDINGS_STORAGE_KEY = 'corda-note-recordings-v1';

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

export function loadRecordedTakes(): RecordedTake[] {
  try {
    const raw = localStorage.getItem(RECORDINGS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is RecordedTake =>
        Boolean(
          item &&
            typeof item === 'object' &&
            typeof (item as RecordedTake).id === 'string' &&
            Array.isArray((item as RecordedTake).notes)
        )
    );
  } catch {
    return [];
  }
}

export function saveRecordedTakes(takes: RecordedTake[]): void {
  try {
    localStorage.setItem(RECORDINGS_STORAGE_KEY, JSON.stringify(takes.slice(0, 40)));
  } catch {
    // ignore storage quota errors
  }
}

export function estimateBpmFromNotes(notes: RecordedNote[]): number {
  if (notes.length < 3) return 92;
  const intervals: number[] = [];
  for (let i = 1; i < notes.length; i++) {
    const dt = notes[i].startMs - notes[i - 1].startMs;
    if (dt >= 160 && dt <= 1600) {
      intervals.push(dt);
    }
  }
  if (intervals.length === 0) return 92;
  intervals.sort((a, b) => a - b);
  const medianMs = intervals[Math.floor(intervals.length / 2)];
  const rawBpm = 60000 / medianMs;
  // Normalize into a comfortable musical range
  let bpm = rawBpm;
  while (bpm > 156) bpm /= 2;
  while (bpm < 56) bpm *= 2;
  return Math.max(52, Math.min(160, Math.round(bpm)));
}

function quantizeBeats(beats: number): { duration: NoteDuration; beats: number } {
  if (beats >= 3.25) return { duration: 'whole', beats: 4 };
  if (beats >= 2.4) return { duration: 'dotted-half', beats: 3 };
  if (beats >= 1.75) return { duration: 'half', beats: 2 };
  if (beats >= 1.25) return { duration: 'dotted-quarter', beats: 1.5 };
  if (beats >= 0.72) return { duration: 'quarter', beats: 1 };
  return { duration: 'eighth', beats: 0.5 };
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

/**
 * Convert a recorded take into a full playable Song object so it can be opened
 * directly on the Sheet Music Staff, Guitar Tabs, or Piano Grand Staff.
 */
export function recordedTakeToSong(take: RecordedTake): Song {
  const bpm = take.estimatedBpm || estimateBpmFromNotes(take.notes);
  const msPerBeat = 60000 / Math.max(40, bpm);
  const isGuitar = take.instrument === 'guitar';

  const events: MusicEvent[] = [];
  let measure = 1;
  let beatCursor = 0;
  let counter = 0;

  take.notes.forEach((n, idx) => {
    const rawBeats = Math.max(0.4, n.durationMs / msPerBeat);
    // Estimate gap after previous note for subtle rest quantization
    if (idx > 0) {
      const prevEnd = take.notes[idx - 1].startMs + take.notes[idx - 1].durationMs;
      const gapBeats = (n.startMs - prevEnd) / msPerBeat;
      if (gapBeats >= 0.8 && beatCursor < 4) {
        const restQ = quantizeBeats(Math.min(gapBeats, 4 - beatCursor));
        counter += 1;
        events.push({
          id: `rec-e-${counter}`,
          measure,
          beatStart: beatCursor,
          beats: restQ.beats,
          duration: restQ.duration === 'eighth' ? 'quarter' : restQ.duration,
          isRest: true,
        });
        beatCursor += restQ.beats;
        if (beatCursor >= 4) {
          measure += 1;
          beatCursor = 0;
        }
      }
    }

    const q = quantizeBeats(rawBeats);
    let beatsToFit = q.beats;
    let duration = q.duration;
    const remaining = Math.round((4 - beatCursor) * 2) / 2;
    if (beatsToFit > remaining) {
      // Advance to next bar cleanly if the note won't fit nicely
      if (remaining >= 1) {
        const fitted = quantizeBeats(remaining);
        beatsToFit = fitted.beats;
        duration = fitted.duration;
      } else {
        measure += 1;
        beatCursor = 0;
      }
    }

    let writtenMidi = n.midi;
    if (isGuitar) {
      writtenMidi = n.midi + 12; // Guitar sounds 8vb
      while (writtenMidi < 52) writtenMidi += 12;
      while (writtenMidi > 88) writtenMidi -= 12;
    } else if (take.instrument === 'flute') {
      while (writtenMidi < 60) writtenMidi += 12;
      while (writtenMidi > 96) writtenMidi -= 12;
    } else {
      while (writtenMidi < 48) writtenMidi += 12;
      while (writtenMidi > 84) writtenMidi -= 12;
    }

    const pc = ((writtenMidi % 12) + 12) % 12;
    const pos = findBestGuitarPos(writtenMidi);
    counter += 1;
    events.push({
      id: `rec-e-${counter}`,
      measure,
      beatStart: beatCursor,
      beats: beatsToFit,
      duration,
      writtenNote: midiToNoteLabel(writtenMidi),
      writtenMidi,
      soundingMidi: isGuitar ? writtenMidi - 12 : writtenMidi,
      solfege: SOLFEGE_BY_SEMITONE[pc],
      string: pos.string,
      fret: pos.fret,
      finger: pos.finger,
      accidental: NOTE_NAMES[pc].includes('#') ? 'sharp' : undefined,
    });

    beatCursor = Math.round((beatCursor + beatsToFit) * 2) / 2;
    if (beatCursor >= 4) {
      measure += 1;
      beatCursor = 0;
    }
  });

  // Pad final bar with a rest if incomplete
  if (beatCursor > 0 && beatCursor < 4) {
    const rem = Math.round((4 - beatCursor) * 2) / 2;
    const pad = quantizeBeats(rem);
    counter += 1;
    events.push({
      id: `rec-e-${counter}`,
      measure,
      beatStart: beatCursor,
      beats: pad.beats,
      duration: pad.duration === 'eighth' ? 'quarter' : pad.duration,
      isRest: true,
    });
  }

  const totalMeasures = Math.max(1, ...events.map((e) => e.measure));
  const title = take.identification?.bestGuess
    ? `${take.identification.bestGuess} (Recorded)`
    : take.name;

  const detectedKey = take.identification?.keySignature || estimateKeyFromNotes(take.notes);

  return {
    id: `rec-song-${take.id}`,
    title,
    subtitle: `${take.notes.length} recorded notes · Auto-generated MIDI`,
    composer: take.identification?.artist || 'Your Recording',
    difficulty: 'Custom Take',
    keySignature: detectedKey,
    timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
    defaultBpm: bpm,
    totalMeasures,
    measuresPerSystem: totalMeasures <= 5 ? totalMeasures : 4,
    practiceTip:
      'Use the Loop bar to polish tricky phrases from your recording or switch between Staff, Tabs, and Piano Grand Staff.',
    events,
  };
}

export interface MelodyProfile {
  noteSequence: string;
  intervals: number[];
  contour: string;
  relativeDurations: string[];
  estimatedBpm: number;
  lowestNote: string;
  highestNote: string;
  totalDurationSec: number;
}

export function computeMelodyProfile(notes: RecordedNote[]): MelodyProfile {
  const noteSequence = notes.map((n) => n.label).join(' ');
  const intervals: number[] = [];
  const contourChars: string[] = [];
  for (let i = 1; i < notes.length; i++) {
    const diff = notes[i].midi - notes[i - 1].midi;
    intervals.push(diff);
    contourChars.push(diff > 0 ? 'U' : diff < 0 ? 'D' : 'S');
  }
  const estimatedBpm = estimateBpmFromNotes(notes);
  const msPerBeat = 60000 / estimatedBpm;
  const relativeDurations = notes.map((n) => {
    const beats = Math.max(0.25, n.durationMs / msPerBeat);
    return `${beats.toFixed(2)}b`;
  });
  const midis = notes.map((n) => n.midi);
  const last = notes[notes.length - 1];
  const totalDurationSec = last ? (last.startMs + last.durationMs) / 1000 : 0;

  return {
    noteSequence,
    intervals,
    contour: contourChars.join(''),
    relativeDurations,
    estimatedBpm,
    lowestNote: midiToNoteLabel(Math.min(...midis)),
    highestNote: midiToNoteLabel(Math.max(...midis)),
    totalDurationSec,
  };
}

function stripJsonFences(text: string): string {
  const trimmed = text.trim();
  const fence = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence?.[1]) return fence[1].trim();
  const first = trimmed.indexOf('{');
  const last = trimmed.lastIndexOf('}');
  if (first !== -1 && last > first) return trimmed.slice(first, last + 1);
  return trimmed;
}

function normalizeConfidence(val: unknown): 'High' | 'Medium' | 'Low' {
  const s = String(val ?? '').toLowerCase();
  if (s.includes('high')) return 'High';
  if (s.includes('med')) return 'Medium';
  return 'Low';
}

export async function identifyRecordingWithOpenRouter(params: {
  apiKey: string;
  model: string;
  notes: RecordedNote[];
  instrument: InstrumentMode;
  onStatus?: (msg: string) => void;
}): Promise<SongIdentificationResult> {
  const trimmedKey = params.apiKey.trim();
  if (!trimmedKey) {
    throw new Error(
      'OpenRouter API key is missing. Add your key in the Identify panel (or in Add / replace song → OpenRouter).'
    );
  }
  if (params.notes.length < 3) {
    throw new Error('Record at least 3 notes so AI has enough melody to identify.');
  }

  const runId = `identify-${Date.now()}`;
  const profile = computeMelodyProfile(params.notes);
  const midiData = generateMidiFromNotes(
    params.notes,
    profile.estimatedBpm,
    params.instrument
  );

  logClient('info', 'recorder', `Starting OpenRouter MIDI song identification (${params.notes.length} notes)`, {
    runId,
    model: params.model,
    estimatedBpm: midiData.bpm,
    detectedKey: midiData.detectedKey,
    midiNumbers: midiData.midiNumbers.slice(0, 32),
    intervals: midiData.intervals.slice(0, 24),
  });

  const compactMidiEvents = midiData.events
    .slice(0, 64)
    .map((e) => `${e.midi}(${e.note}@${e.startTick}t/${e.durationBeats}b)`)
    .join(' ');

  const systemPrompt =
    'You are an expert musicologist and melody recognition assistant. You are given an auto-generated MIDI sequence recorded from a live instrument. Your ONLY job is to identify the familiar song name and artist/composer from the MIDI pitches, semitone intervals (key-independent), contour (U=up, D=down, S=same), and tick timings. Account for occasional wrong notes, missed notes, or playing in a different key/octave. Always respond ONLY with valid JSON matching the exact schema requested.';

  const userPrompt = `Identify the familiar song name matching this auto-generated MIDI recording:
- Instrument (GM Program ${midiData.program}): ${midiData.programName}
- Detected key (local estimate): ${midiData.detectedKey}
- Tempo: ${midiData.bpm} BPM (PPQ ${midiData.ppq}, duration ${midiData.totalDurationSec.toFixed(1)}s)
- MIDI note numbers: [${midiData.midiNumbers.join(', ')}]
- Note names (concert pitch): ${profile.noteSequence}
- Semitone intervals (key-independent): [${midiData.intervals.join(', ')}]
- Melodic contour (U/D/S): ${midiData.contour}
- MIDI events (midi(note@startTick/beats)): ${compactMidiEvents}

Return JSON ONLY with this schema:
{
  "bestGuess": "Song Title",
  "artist": "Composer or Artist",
  "keySignature": "${midiData.detectedKey}",
  "estimatedBpm": ${midiData.bpm},
  "summary": "1-2 sentence explanation matching the MIDI intervals and rhythm.",
  "candidates": [
    {
      "title": "Song Title",
      "artist": "Composer or Artist",
      "confidence": "High" | "Medium" | "Low",
      "reasoning": "Brief interval/rhythm match explanation."
    }
  ]
}`;

  // Build candidate model list: preferred model first, then live free OpenRouter models if auto/free fails
  const requestedModel = params.model.trim() || 'openrouter/auto:free';
  const candidateModels: string[] = [requestedModel];

  const isFreeIntent =
    requestedModel.toLowerCase().includes(':free') ||
    requestedModel.toLowerCase().endsWith('/free');

  if (isFreeIntent) {
    try {
      const liveModels = await fetchOpenRouterAllModels(false);
      const freeFallbacks = liveModels
        .filter((m) => m.isFree && m.id !== requestedModel)
        .map((m) => m.id)
        .slice(0, 6);
      candidateModels.push(...freeFallbacks);
    } catch {
      candidateModels.push(
        'openrouter/free',
        'google/gemma-3-27b-it:free',
        'meta-llama/llama-3.3-70b-instruct:free',
        'qwen/qwen-2.5-72b-instruct:free'
      );
    }
  }

  const dedupedModels = Array.from(new Set(candidateModels));
  let lastError = 'No OpenRouter model returned a valid response.';

  for (let i = 0; i < dedupedModels.length; i++) {
    const model = dedupedModels[i];
    params.onStatus?.(
      i === 0
        ? `Analyzing melody with ${model}...`
        : `Retrying with fallback ${model} (${i + 1}/${dedupedModels.length})...`
    );

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 32000);

    try {
      const { resp, rawText } = await executeLoggedFetch({
        url: 'https://openrouter.ai/api/v1/chat/completions',
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${trimmedKey}`,
          'HTTP-Referer': typeof window !== 'undefined' ? window.location.origin : 'https://cordanote.app',
          'X-Title': 'Corda Note',
        },
        bodyObj: {
          model,
          temperature: 0.2,
          max_tokens: 900,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
        },
        provider: 'openrouter',
        model,
        runId,
        label: `identify:${model}`,
        secretToRedact: trimmedKey,
        signal: controller.signal,
      });
      window.clearTimeout(timeoutId);

      if (resp.status === 401) {
        throw new Error('OpenRouter rejected your API key (HTTP 401 Unauthorized).');
      }
      if (!resp.ok) {
        lastError = `${model}: HTTP ${resp.status} — ${rawText.slice(0, 220)}`;
        continue;
      }

      let data: {
        choices?: Array<{ message?: { content?: string | Array<{ text?: string }> } }>;
        error?: { message?: string };
      };
      try {
        data = JSON.parse(rawText) as typeof data;
      } catch {
        lastError = `${model}: Returned non-JSON response.`;
        continue;
      }

      if (data.error?.message) {
        lastError = `${model}: ${data.error.message}`;
        continue;
      }

      const rawContent = data.choices?.[0]?.message?.content;
      const text =
        typeof rawContent === 'string'
          ? rawContent.trim()
          : Array.isArray(rawContent)
          ? rawContent
              .map((p) => (typeof p?.text === 'string' ? p.text : ''))
              .join('\n')
              .trim()
          : '';

      if (!text) {
        lastError = `${model}: Returned an empty response.`;
        continue;
      }

      try {
        const parsed = JSON.parse(stripJsonFences(text)) as Record<string, unknown>;
        const rawCandidates = Array.isArray(parsed.candidates) ? parsed.candidates : [];
        const candidates: SongIdentificationMatch[] = rawCandidates
          .filter((c): c is Record<string, unknown> => Boolean(c && typeof c === 'object'))
          .slice(0, 5)
          .map((c) => ({
            title: String(c.title ?? 'Unknown').slice(0, 120),
            artist: String(c.artist ?? 'Unknown Artist').slice(0, 100),
            confidence: normalizeConfidence(c.confidence),
            reasoning: String(c.reasoning ?? '').slice(0, 240),
          }));

        const bestGuess = String(
          parsed.bestGuess ?? candidates[0]?.title ?? 'Unidentified melody'
        ).slice(0, 120);
        const artist = String(
          parsed.artist ?? candidates[0]?.artist ?? 'Unknown'
        ).slice(0, 100);

        return {
          model,
          timestamp: new Date().toISOString(),
          bestGuess,
          artist,
          keySignature: String(parsed.keySignature ?? 'Unknown'),
          estimatedBpm: Number.isFinite(Number(parsed.estimatedBpm))
            ? Math.round(Number(parsed.estimatedBpm))
            : profile.estimatedBpm,
          summary: String(
            parsed.summary ?? 'Matched against melodic contour and interval pattern.'
          ).slice(0, 360),
          candidates:
            candidates.length > 0
              ? candidates
              : [
                  {
                    title: bestGuess,
                    artist,
                    confidence: 'Medium',
                    reasoning: 'Primary match from melody intervals.',
                  },
                ],
          rawPreview: text.slice(0, 400),
        };
      } catch {
        // Prose fallback so user still gets a useful identification!
        return {
          model,
          timestamp: new Date().toISOString(),
          bestGuess: 'See AI analysis below',
          artist: 'OpenRouter',
          keySignature: 'Unknown',
          estimatedBpm: profile.estimatedBpm,
          summary: text.slice(0, 360),
          candidates: [],
          rawPreview: text.slice(0, 400),
        };
      }
    } catch (err) {
      window.clearTimeout(timeoutId);
      const msg = err instanceof Error ? err.message : String(err);
      lastError = `${model}: ${msg}`;
      if (msg.includes('401')) throw err;
    }
  }

  throw new Error(
    `Could not identify song across ${dedupedModels.length} OpenRouter model(s). Last error: ${lastError}`
  );
}
