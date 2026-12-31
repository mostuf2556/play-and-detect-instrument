import { midiToFrequency } from '../types/music';

export interface SpectrumFrame {
  magnitudesDb: Float32Array;
  sampleRate: number;
  fftSize: number;
  rms: number;
  timestamp: number;
}

export interface ChordMatchResult {
  /** Which target MIDI notes are clearly ringing in this frame */
  matchedMidis: number[];
  /** Per-note normalized strength [0..1] for visual glow feedback */
  strengthByMidi: Record<number, number>;
  /** True when every required target MIDI note is detected above threshold */
  allMatched: boolean;
  /** True when the frame has enough overall acoustic energy to judge */
  isLoudEnough: boolean;
  /** Noise floor estimate in dBFS */
  noiseFloorDb: number;
}

/**
 * Computes maximum energy (dBFS) within ±toleranceSemitones of a target frequency
 * using the FFT magnitude array.
 */
function sampleBandPeakDb(
  magnitudesDb: Float32Array,
  sampleRate: number,
  fftSize: number,
  targetHz: number,
  toleranceSemitones = 0.42
): number {
  const binHz = sampleRate / fftSize;
  const maxBin = magnitudesDb.length - 1;
  const lowHz = targetHz * Math.pow(2, -toleranceSemitones / 12);
  const highHz = targetHz * Math.pow(2, toleranceSemitones / 12);
  const startBin = Math.max(1, Math.floor(lowHz / binHz));
  const endBin = Math.min(maxBin, Math.ceil(highHz / binHz));

  let peak = -160;
  for (let b = startBin; b <= endBin; b++) {
    const val = magnitudesDb[b];
    if (val > peak) peak = val;
  }
  return peak;
}

/**
 * Estimates a robust spectral noise floor (median-like percentile) across the
 * guitar frequency range (75 Hz – 2200 Hz).
 */
function estimateNoiseFloorDb(
  magnitudesDb: Float32Array,
  sampleRate: number,
  fftSize: number
): number {
  const binHz = sampleRate / fftSize;
  const startBin = Math.max(1, Math.floor(75 / binHz));
  const endBin = Math.min(magnitudesDb.length - 1, Math.ceil(2200 / binHz));
  const step = Math.max(1, Math.floor((endBin - startBin) / 80));

  const samples: number[] = [];
  for (let b = startBin; b <= endBin; b += step) {
    const v = magnitudesDb[b];
    if (Number.isFinite(v) && v > -150) samples.push(v);
  }
  if (samples.length === 0) return -100;
  samples.sort((a, b) => a - b);
  // 35th percentile stays well below musical peaks while tracking room hum
  const idx = Math.min(samples.length - 1, Math.floor(samples.length * 0.35));
  return samples[idx];
}

/**
 * Detects whether all target MIDI notes of a guitar chord are simultaneously
 * ringing in an FFT spectrum frame.
 *
 * Uses fundamental peak salience relative to both the local noise floor and the
 * strongest target note in the frame, with gentle 2nd-harmonic support for low
 * guitar strings (E2–G2) whose fundamentals roll off on laptop/phone mics.
 */
export function evaluateChordSpectrum(
  frame: SpectrumFrame,
  targetMidis: number[],
  rmsThreshold = 0.015
): ChordMatchResult {
  const uniqueTargetMidis = Array.from(new Set(targetMidis));
  const strengthByMidi: Record<number, number> = {};

  if (uniqueTargetMidis.length === 0) {
    return {
      matchedMidis: [],
      strengthByMidi,
      allMatched: false,
      isLoudEnough: false,
      noiseFloorDb: -100,
    };
  }

  const { magnitudesDb, sampleRate, fftSize, rms } = frame;
  const noiseFloorDb = estimateNoiseFloorDb(magnitudesDb, sampleRate, fftSize);
  const isLoudEnough = rms >= Math.max(0.01, rmsThreshold * 0.8);

  if (!isLoudEnough) {
    for (const midi of uniqueTargetMidis) strengthByMidi[midi] = 0;
    return {
      matchedMidis: [],
      strengthByMidi,
      allMatched: false,
      isLoudEnough: false,
      noiseFloorDb,
    };
  }

  // Raw prominence above noise floor for each target note
  const rawProminence: Record<number, number> = {};
  let maxProminence = 0;

  for (const midi of uniqueTargetMidis) {
    const f0 = midiToFrequency(midi, 440);
    const f0Db = sampleBandPeakDb(magnitudesDb, sampleRate, fftSize, f0, 0.44);
    const f2Db = sampleBandPeakDb(magnitudesDb, sampleRate, fftSize, f0 * 2, 0.38);

    // Check immediate non-harmonic neighbor valleys so broad wash/noise doesn't false-trigger
    const leftDb = sampleBandPeakDb(
      magnitudesDb,
      sampleRate,
      fftSize,
      f0 * Math.pow(2, -1 / 12),
      0.3
    );
    const rightDb = sampleBandPeakDb(
      magnitudesDb,
      sampleRate,
      fftSize,
      f0 * Math.pow(2, 1 / 12),
      0.3
    );
    const localContrast = f0Db - Math.max(leftDb, rightDb) * 0.5 - Math.min(leftDb, rightDb) * 0.5;

    // Gentle 2nd-harmonic boost for low wound strings (below MIDI 50 / D3)
    const effectiveDb = midi < 50 ? Math.max(f0Db, f0Db * 0.55 + f2Db * 0.45) : f0Db;
    const prom = Math.max(0, effectiveDb - noiseFloorDb);

    // Slight bonus when the note stands out sharply above its semitone neighbors
    const contrastBonus = Math.max(-3, Math.min(6, localContrast * 0.35));
    const score = Math.max(0, prom + contrastBonus);
    rawProminence[midi] = score;
    if (score > maxProminence) maxProminence = score;
  }

  // Also sample a few non-chord pitch classes inside the guitar range to guard against loud broadband thumps
  const targetPitchClasses = new Set(uniqueTargetMidis.map((m) => ((m % 12) + 12) % 12));
  let decoyPeak = 0;
  let decoyCount = 0;
  for (let m = 48; m <= 67; m++) {
    if (targetPitchClasses.has(m % 12)) continue;
    const f = midiToFrequency(m, 440);
    const db = sampleBandPeakDb(magnitudesDb, sampleRate, fftSize, f, 0.36);
    const prom = Math.max(0, db - noiseFloorDb);
    decoyPeak += prom;
    decoyCount++;
  }
  const avgDecoyProm = decoyCount > 0 ? decoyPeak / decoyCount : 0;

  // Dynamic threshold: note must rise clearly above room noise AND not be drowned in broadband clatter
  const minAbsoluteDb = 11.5;
  const minRelativeRatio = uniqueTargetMidis.length >= 4 ? 0.34 : 0.4;
  const dynamicThreshold = Math.max(minAbsoluteDb, avgDecoyProm + 4.5, maxProminence * minRelativeRatio);

  const matchedMidis: number[] = [];
  for (const midi of uniqueTargetMidis) {
    const score = rawProminence[midi];
    const strength = Math.max(0, Math.min(1, score / Math.max(dynamicThreshold, 18)));
    strengthByMidi[midi] = strength;

    // For bass roots (<50), allow slightly lower relative floor since phone mics attenuate bass
    const noteThreshold = midi < 50 ? dynamicThreshold * 0.86 : dynamicThreshold;
    if (score >= noteThreshold) {
      matchedMidis.push(midi);
    }
  }

  return {
    matchedMidis,
    strengthByMidi,
    allMatched: matchedMidis.length === uniqueTargetMidis.length,
    isLoudEnough: true,
    noiseFloorDb,
  };
}

export type ChordDetectionMethod = 'chroma' | 'fundamental' | 'contrast' | 'raw';
export type ChordStrictness = 'relaxed' | 'balanced' | 'strict';
export type HarmonicSuppressionLevel = 'off' | 'low' | 'medium' | 'high';

export interface ChordDetectionConfig {
  method: ChordDetectionMethod;
  strictness: ChordStrictness;
  /** RMS volume gate (lower = more sensitive for quiet mics) */
  rmsThreshold: number;
  /** Peak search half-width in semitones (0.25–0.70) */
  toleranceSemitones: number;
  /** Boost low wound strings (E2–G2) via 2nd harmonic for laptop/phone mics */
  bassBoost: boolean;
  /** Subtract natural 2nd/3rd/5th overtone ghosts (prevents F#/G# on Em) */
  harmonicSuppression: HarmonicSuppressionLevel;
  /** Number of consecutive matching frames before advancing */
  confirmFrames: number;
}

export const DEFAULT_CHORD_CONFIG: ChordDetectionConfig = {
  method: 'chroma',
  strictness: 'balanced',
  rmsThreshold: 0.012,
  toleranceSemitones: 0.45,
  bassBoost: true,
  harmonicSuppression: 'medium',
  confirmFrames: 2,
};

export interface ChordCandidateDef {
  id: string;
  symbol: string;
  targetMidis: number[];
}

export interface ActiveGuitarPitchAnalysis {
  activeMidis: number[];
  activePitchClasses: number[];
  strengthByMidi: Record<number, number>;
  strengthByPitchClass: Record<number, number>;
  /** 12-bin normalized chroma energy [0..1] after optional harmonic suppression */
  chroma: number[];
  isLoudEnough: boolean;
  noiseFloorDb: number;
  rms: number;
}

export interface ChordCandidateScore {
  id: string;
  symbol: string;
  targetMidis: number[];
  matchedPitchClasses: number[];
  missingPitchClasses: number[];
  extraPitchClasses: number[];
  /** Raw algorithm score */
  score: number;
  /** Human-friendly confidence 0..100 */
  confidence: number;
  isExactPitchClassMatch: boolean;
  /** Passes the configured strictness rule */
  isAcceptedMatch: boolean;
}

export interface LiveChordDetection {
  method: ChordDetectionMethod;
  analysis: ActiveGuitarPitchAnalysis;
  detectedChord: ChordCandidateScore | null;
  targetEvaluation: ChordCandidateScore | null;
  ranked: ChordCandidateScore[];
}

export interface MethodComparisonRow {
  method: ChordDetectionMethod;
  label: string;
  detectedSymbol: string | null;
  detectedId: string | null;
  confidence: number;
  targetMatched: number;
  targetTotal: number;
  extraCount: number;
  accepted: boolean;
}

const SUPPRESSION_FACTOR: Record<HarmonicSuppressionLevel, { h3: number; h5: number }> = {
  off: { h3: 0, h5: 0 },
  low: { h3: 0.28, h5: 0.2 },
  medium: { h3: 0.52, h5: 0.42 },
  high: { h3: 0.72, h5: 0.65 },
};

/**
 * Computes linear prominence (above noise floor) per MIDI note and builds a
 * harmonically cleaned 12-bin chroma vector for real-guitar open chords.
 */
export function analyzeActiveGuitarPitches(
  frame: SpectrumFrame,
  rmsThreshold = 0.012,
  options?: {
    maxMidi?: number;
    toleranceSemitones?: number;
    bassBoost?: boolean;
    harmonicSuppression?: HarmonicSuppressionLevel;
  }
): ActiveGuitarPitchAnalysis {
  const { magnitudesDb, sampleRate, fftSize, rms } = frame;
  const maxMidi = options?.maxMidi ?? 64; // E2..E4 avoids catching high 3rd/5th overtones (F#4, G#4)
  const tolerance = options?.toleranceSemitones ?? 0.45;
  const bassBoost = options?.bassBoost ?? true;
  const sup = SUPPRESSION_FACTOR[options?.harmonicSuppression ?? 'medium'];

  const noiseFloorDb = estimateNoiseFloorDb(magnitudesDb, sampleRate, fftSize);
  const isLoudEnough = rms >= Math.max(0.004, rmsThreshold * 0.85);
  const strengthByMidi: Record<number, number> = {};
  const strengthByPitchClass: Record<number, number> = {};
  const chroma = new Array<number>(12).fill(0);

  if (!isLoudEnough) {
    return {
      activeMidis: [],
      activePitchClasses: [],
      strengthByMidi,
      strengthByPitchClass,
      chroma,
      isLoudEnough: false,
      noiseFloorDb,
      rms,
    };
  }

  // Gather raw prominence across E2 (40) .. maxMidi (default 64 / E4)
  const rawProm: Record<number, number> = {};
  for (let midi = 40; midi <= maxMidi; midi++) {
    const f0 = midiToFrequency(midi, 440);
    const f0Db = sampleBandPeakDb(magnitudesDb, sampleRate, fftSize, f0, tolerance);
    const f2Db = sampleBandPeakDb(magnitudesDb, sampleRate, fftSize, f0 * 2, tolerance * 0.85);

    const leftDb = sampleBandPeakDb(
      magnitudesDb,
      sampleRate,
      fftSize,
      f0 * Math.pow(2, -1 / 12),
      0.26
    );
    const rightDb = sampleBandPeakDb(
      magnitudesDb,
      sampleRate,
      fftSize,
      f0 * Math.pow(2, 1 / 12),
      0.26
    );
    const localContrast = f0Db - (leftDb + rightDb) * 0.5;

    // Gentle 2nd-harmonic support for low wound strings whose fundamentals roll off on laptop/phone mics
    const effectiveDb =
      bassBoost && midi < 50 ? Math.max(f0Db, f0Db * 0.55 + f2Db * 0.45) : f0Db;
    const prom = Math.max(0, effectiveDb - noiseFloorDb);
    const contrastBonus = Math.max(-2.5, Math.min(5.5, localContrast * 0.32));
    rawProm[midi] = Math.max(0, prom + contrastBonus);
  }

  // Also sample E4..E5 (64..76) purely for optional chroma awareness when not suppressing
  const chromaEnergy = new Array<number>(12).fill(0);
  for (let midi = 40; midi <= maxMidi; midi++) {
    const pc = ((midi % 12) + 12) % 12;
    const linear = Math.pow(10, Math.min(48, rawProm[midi]) / 20) - 1;
    // Slight weighting favoring primary open-chord octave (40..64)
    if (linear > 0) chromaEnergy[pc] += linear;
  }

  // Harmonic suppression: subtract expected 3rd-harmonic (+7 semitones) and 5th-harmonic (+4 semitones)
  // bleed contributed by stronger bass roots (prevents F# ghost from B2, G# ghost from E2, C# ghost from A2).
  if (sup.h3 > 0 || sup.h5 > 0) {
    const bassWeights = new Array<number>(12).fill(0);
    for (let midi = 40; midi <= 55; midi++) {
      const pc = ((midi % 12) + 12) % 12;
      const linear = Math.pow(10, Math.min(48, rawProm[midi]) / 20) - 1;
      if (linear > bassWeights[pc]) bassWeights[pc] = linear;
    }
    for (let pc = 0; pc < 12; pc++) {
      const rootW = bassWeights[pc];
      if (rootW <= 0) continue;
      // Only suppress if target harmonic PC is noticeably weaker than what a real played string produces
      const thirdPc = (pc + 7) % 12; // 3rd harmonic = perfect 5th
      const fifthPc = (pc + 4) % 12; // 5th harmonic = major 3rd
      if (sup.h3 > 0 && chromaEnergy[thirdPc] < rootW * 1.15) {
        chromaEnergy[thirdPc] = Math.max(0, chromaEnergy[thirdPc] - rootW * sup.h3 * 0.25);
      }
      if (sup.h5 > 0 && chromaEnergy[fifthPc] < rootW * 1.0) {
        chromaEnergy[fifthPc] = Math.max(0, chromaEnergy[fifthPc] - rootW * sup.h5 * 0.28);
      }
    }
  }

  const maxChroma = Math.max(...chromaEnergy, 0.0001);
  for (let pc = 0; pc < 12; pc++) {
    chroma[pc] = Math.max(0, Math.min(1, chromaEnergy[pc] / maxChroma));
  }

  // Convert cleaned chroma back to per-MIDI normalized strength
  let maxProm = 0;
  for (let midi = 40; midi <= maxMidi; midi++) {
    if (rawProm[midi] > maxProm) maxProm = rawProm[midi];
  }
  const dynamicThreshold = Math.max(10.5, maxProm * 0.42);
  const activeMidis: number[] = [];
  const activePcSet = new Set<number>();

  for (let midi = 40; midi <= maxMidi; midi++) {
    const score = rawProm[midi];
    const pc = ((midi % 12) + 12) % 12;
    // Combine raw MIDI prominence and cleaned chroma energy
    const cleanedRatio = sup.h3 > 0 || sup.h5 > 0 ? Math.max(0.25, chroma[pc]) : 1;
    const norm = Math.max(
      0,
      Math.min(1, (score / Math.max(dynamicThreshold, 16)) * (0.4 + 0.6 * cleanedRatio))
    );
    strengthByMidi[midi] = norm;
    if (chroma[pc] > (strengthByPitchClass[pc] ?? 0)) {
      strengthByPitchClass[pc] = chroma[pc];
    }

    const noteThreshold = bassBoost && midi < 50 ? dynamicThreshold * 0.85 : dynamicThreshold;
    const chromaFloor = sup.h3 > 0 || sup.h5 > 0 ? 0.34 : 0.2;
    if (score >= noteThreshold && chroma[pc] >= chromaFloor) {
      activeMidis.push(midi);
      activePcSet.add(pc);
    }
  }

  return {
    activeMidis,
    activePitchClasses: Array.from(activePcSet).sort((a, b) => a - b),
    strengthByMidi,
    strengthByPitchClass,
    chroma,
    isLoudEnough: true,
    noiseFloorDb,
    rms,
  };
}

function getDistinctPitchClasses(midis: number[]): number[] {
  return Array.from(new Set(midis.map((m) => ((m % 12) + 12) % 12))).sort((a, b) => a - b);
}

function isCandidateAccepted(
  matchedCount: number,
  targetCount: number,
  extraCount: number,
  isTopChord: boolean,
  confidence: number,
  strictness: ChordStrictness
): boolean {
  if (!isTopChord) return false;
  if (strictness === 'strict') {
    return matchedCount === targetCount && extraCount === 0 && confidence >= 65;
  }
  if (strictness === 'balanced') {
    // Allow at most 1 mild overtone/extra blip ONLY if all chord tones are clearly ringing and confidence is strong
    return matchedCount === targetCount && extraCount === 0 && confidence >= 55;
  }
  // Relaxed: accepts 2/3 (or all-1) tones as long as this chord clearly wins with low extras
  const minMatched = Math.max(2, targetCount - 1);
  return matchedCount >= minMatched && extraCount <= 1 && confidence >= 50;
}

function scoreWithChromaTemplate(
  analysis: ActiveGuitarPitchAnalysis,
  candidates: ChordCandidateDef[],
  targetChordId: string,
  strictness: ChordStrictness
): LiveChordDetection {
  const activePcSet = new Set(analysis.activePitchClasses);
  const cNorm = Math.sqrt(analysis.chroma.reduce((acc, v) => acc + v * v, 0)) || 1;

  const ranked: ChordCandidateScore[] = candidates.map((cand) => {
    const targetPcs = getDistinctPitchClasses(cand.targetMidis);
    const targetPcSet = new Set(targetPcs);
    const lowestMidi = Math.min(...cand.targetMidis);
    const rootPc = ((lowestMidi % 12) + 12) % 12;

    // Build weighted chroma template (root gets slight bump to distinguish C vs Am, Em vs G)
    const template = new Array<number>(12).fill(0);
    for (const pc of targetPcs) {
      template[pc] = pc === rootPc ? 1.25 : 1.0;
    }
    const tNorm = Math.sqrt(template.reduce((acc, v) => acc + v * v, 0)) || 1;
    let dot = 0;
    for (let pc = 0; pc < 12; pc++) dot += analysis.chroma[pc] * template[pc];
    const cosine = dot / (cNorm * tNorm);

    // Extra energy sitting outside the chord penalizes score
    let extraEnergy = 0;
    for (let pc = 0; pc < 12; pc++) {
      if (!targetPcSet.has(pc)) extraEnergy += analysis.chroma[pc];
    }

    const matchedPitchClasses = targetPcs.filter((pc) => activePcSet.has(pc));
    const missingPitchClasses = targetPcs.filter((pc) => !activePcSet.has(pc));
    const extraPitchClasses = analysis.activePitchClasses.filter((pc) => !targetPcSet.has(pc));

    const score = cosine * 1.45 - extraEnergy * 0.22;
    const confidence = Math.max(0, Math.min(100, Math.round((score / 1.25) * 100)));

    return {
      id: cand.id,
      symbol: cand.symbol,
      targetMidis: cand.targetMidis,
      matchedPitchClasses,
      missingPitchClasses,
      extraPitchClasses,
      score,
      confidence,
      isExactPitchClassMatch: missingPitchClasses.length === 0 && extraPitchClasses.length === 0,
      isAcceptedMatch: false,
    };
  });

  ranked.sort((a, b) => b.score - a.score);
  const top = ranked[0] ?? null;
  for (const r of ranked) {
    r.isAcceptedMatch = isCandidateAccepted(
      r.matchedPitchClasses.length,
      r.matchedPitchClasses.length + r.missingPitchClasses.length,
      r.extraPitchClasses.length,
      top?.id === r.id,
      r.confidence,
      strictness
    );
  }
  const detectedChord = top && top.confidence >= 42 ? top : null;
  const targetEvaluation = ranked.find((r) => r.id === targetChordId) ?? null;

  return { method: 'chroma', analysis, detectedChord, targetEvaluation, ranked };
}

function scoreWithFundamentalRange(
  analysis: ActiveGuitarPitchAnalysis,
  candidates: ChordCandidateDef[],
  targetChordId: string,
  strictness: ChordStrictness
): LiveChordDetection {
  const activePcSet = new Set(analysis.activePitchClasses);
  const activeMidiSet = new Set(analysis.activeMidis);

  const ranked: ChordCandidateScore[] = candidates.map((cand) => {
    const targetPcs = getDistinctPitchClasses(cand.targetMidis);
    const targetPcSet = new Set(targetPcs);

    const matchedPitchClasses = targetPcs.filter((pc) => activePcSet.has(pc));
    const missingPitchClasses = targetPcs.filter((pc) => !activePcSet.has(pc));
    const extraPitchClasses = analysis.activePitchClasses.filter((pc) => !targetPcSet.has(pc));

    // Exact string-note hit ratio inside E2..E4
    const inRangeTargets = cand.targetMidis.filter((m) => m <= 64);
    const midiHits = inRangeTargets.filter((m) => activeMidiSet.has(m)).length;
    const midiRatio = inRangeTargets.length > 0 ? midiHits / inRangeTargets.length : 0;

    const pcCoverage = targetPcs.length > 0 ? matchedPitchClasses.length / targetPcs.length : 0;
    const extraPenalty = extraPitchClasses.length * 0.35;
    const score = midiRatio * 0.7 + pcCoverage * 0.8 - extraPenalty;
    const confidence = Math.max(0, Math.min(100, Math.round((score / 1.4) * 100)));

    return {
      id: cand.id,
      symbol: cand.symbol,
      targetMidis: cand.targetMidis,
      matchedPitchClasses,
      missingPitchClasses,
      extraPitchClasses,
      score,
      confidence,
      isExactPitchClassMatch: missingPitchClasses.length === 0 && extraPitchClasses.length === 0,
      isAcceptedMatch: false,
    };
  });

  ranked.sort((a, b) => b.score - a.score);
  const top = ranked[0] ?? null;
  for (const r of ranked) {
    r.isAcceptedMatch = isCandidateAccepted(
      r.matchedPitchClasses.length,
      r.matchedPitchClasses.length + r.missingPitchClasses.length,
      r.extraPitchClasses.length,
      top?.id === r.id,
      r.confidence,
      strictness
    );
  }
  const detectedChord = top && top.matchedPitchClasses.length >= 2 && top.confidence >= 40 ? top : null;
  const targetEvaluation = ranked.find((r) => r.id === targetChordId) ?? null;

  return { method: 'fundamental', analysis, detectedChord, targetEvaluation, ranked };
}

function scoreWithContrastPairs(
  analysis: ActiveGuitarPitchAnalysis,
  candidates: ChordCandidateDef[],
  targetChordId: string,
  strictness: ChordStrictness
): LiveChordDetection {
  const activePcSet = new Set(analysis.activePitchClasses);
  const ranked: ChordCandidateScore[] = candidates.map((cand) => {
    const targetPcs = getDistinctPitchClasses(cand.targetMidis);
    const targetPcSet = new Set(targetPcs);

    const matchedPitchClasses = targetPcs.filter((pc) => activePcSet.has(pc));
    const missingPitchClasses = targetPcs.filter((pc) => !activePcSet.has(pc));
    const extraPitchClasses = analysis.activePitchClasses.filter((pc) => !targetPcSet.has(pc));

    // Average chroma inside chord minus average strongest chroma outside chord
    const inAvg =
      targetPcs.reduce((sum, pc) => sum + analysis.chroma[pc], 0) / Math.max(1, targetPcs.length);
    const outVals: number[] = [];
    for (let pc = 0; pc < 12; pc++) {
      if (!targetPcSet.has(pc)) outVals.push(analysis.chroma[pc]);
    }
    outVals.sort((a, b) => b - a);
    const topOutAvg = (outVals[0] + outVals[1]) * 0.5;

    // Bonus for having lowest bass pitch class clearly stronger than competing bass note
    const lowestMidi = Math.min(...cand.targetMidis);
    const bassStrength = analysis.strengthByMidi[lowestMidi] ?? 0;

    const score = inAvg * 1.15 - topOutAvg * 0.78 + bassStrength * 0.28;
    const confidence = Math.max(0, Math.min(100, Math.round(((score + 0.15) / 1.25) * 100)));

    return {
      id: cand.id,
      symbol: cand.symbol,
      targetMidis: cand.targetMidis,
      matchedPitchClasses,
      missingPitchClasses,
      extraPitchClasses,
      score,
      confidence,
      isExactPitchClassMatch: missingPitchClasses.length === 0 && extraPitchClasses.length === 0,
      isAcceptedMatch: false,
    };
  });

  ranked.sort((a, b) => b.score - a.score);
  const top = ranked[0] ?? null;
  for (const r of ranked) {
    r.isAcceptedMatch = isCandidateAccepted(
      r.matchedPitchClasses.length,
      r.matchedPitchClasses.length + r.missingPitchClasses.length,
      r.extraPitchClasses.length,
      top?.id === r.id,
      r.confidence,
      strictness
    );
  }
  const detectedChord = top && top.confidence >= 45 ? top : null;
  const targetEvaluation = ranked.find((r) => r.id === targetChordId) ?? null;

  return { method: 'contrast', analysis, detectedChord, targetEvaluation, ranked };
}

function scoreWithRawPeaks(
  analysis: ActiveGuitarPitchAnalysis,
  candidates: ChordCandidateDef[],
  targetChordId: string,
  strictness: ChordStrictness
): LiveChordDetection {
  const activePcSet = new Set(analysis.activePitchClasses);
  const ranked: ChordCandidateScore[] = candidates.map((cand) => {
    const targetPcs = getDistinctPitchClasses(cand.targetMidis);
    const targetPcSet = new Set(targetPcs);

    const matchedPitchClasses = targetPcs.filter((pc) => activePcSet.has(pc));
    const missingPitchClasses = targetPcs.filter((pc) => !activePcSet.has(pc));
    const extraPitchClasses = analysis.activePitchClasses.filter((pc) => !targetPcSet.has(pc));

    const coverage = targetPcs.length > 0 ? matchedPitchClasses.length / targetPcs.length : 0;
    const precision =
      analysis.activePitchClasses.length > 0
        ? matchedPitchClasses.length / analysis.activePitchClasses.length
        : 0;
    const lowestTargetMidi = Math.min(...cand.targetMidis);
    const bassBoost = (analysis.strengthByMidi[lowestTargetMidi] ?? 0) >= 0.7 ? 0.3 : 0;

    const score =
      coverage * 2.1 +
      precision * 1.4 -
      extraPitchClasses.length * 0.85 -
      missingPitchClasses.length * 0.75 +
      bassBoost;
    const confidence = Math.max(0, Math.min(100, Math.round((score / 3.5) * 100)));

    return {
      id: cand.id,
      symbol: cand.symbol,
      targetMidis: cand.targetMidis,
      matchedPitchClasses,
      missingPitchClasses,
      extraPitchClasses,
      score,
      confidence,
      isExactPitchClassMatch: missingPitchClasses.length === 0 && extraPitchClasses.length === 0,
      isAcceptedMatch: false,
    };
  });

  ranked.sort((a, b) => b.score - a.score);
  const top = ranked[0] ?? null;
  for (const r of ranked) {
    r.isAcceptedMatch = isCandidateAccepted(
      r.matchedPitchClasses.length,
      r.matchedPitchClasses.length + r.missingPitchClasses.length,
      r.extraPitchClasses.length,
      top?.id === r.id,
      r.confidence,
      strictness
    );
  }
  const detectedChord = top && top.matchedPitchClasses.length >= 2 && top.confidence >= 38 ? top : null;
  const targetEvaluation = ranked.find((r) => r.id === targetChordId) ?? null;

  return { method: 'raw', analysis, detectedChord, targetEvaluation, ranked };
}

export const CHORD_METHOD_META: Array<{
  id: ChordDetectionMethod;
  label: string;
  shortLabel: string;
  hint: string;
}> = [
  {
    id: 'chroma',
    label: 'Chroma Template + Overtones',
    shortLabel: 'Chroma',
    hint: 'Best default for acoustic guitars & laptop/phone mics',
  },
  {
    id: 'contrast',
    label: 'Major / Minor Contrast',
    shortLabel: 'Contrast',
    hint: 'Sharpest separation between Em/E, Am/A, Dm/D & C/Am',
  },
  {
    id: 'fundamental',
    label: 'Fretboard Range (E2–E4)',
    shortLabel: 'Range',
    hint: 'Focuses on exact string fundamentals; good for close-mic / electric',
  },
  {
    id: 'raw',
    label: 'Raw Peak Scan',
    shortLabel: 'Raw',
    hint: 'Simple peak count baseline without template weighting',
  },
];

/**
 * Unified entry point running whichever chord detection method & tuning the user selected.
 */
export function detectOpenChordWithConfig(
  frame: SpectrumFrame,
  candidates: ChordCandidateDef[],
  targetChordId: string,
  config: ChordDetectionConfig
): LiveChordDetection {
  const analysis = analyzeActiveGuitarPitches(frame, config.rmsThreshold, {
    maxMidi: config.method === 'raw' ? 68 : 64,
    toleranceSemitones: config.toleranceSemitones,
    bassBoost: config.bassBoost,
    harmonicSuppression: config.method === 'raw' ? 'off' : config.harmonicSuppression,
  });

  if (!analysis.isLoudEnough || analysis.activePitchClasses.length === 0) {
    return {
      method: config.method,
      analysis,
      detectedChord: null,
      targetEvaluation: null,
      ranked: [],
    };
  }

  if (config.method === 'fundamental') {
    return scoreWithFundamentalRange(analysis, candidates, targetChordId, config.strictness);
  }
  if (config.method === 'contrast') {
    return scoreWithContrastPairs(analysis, candidates, targetChordId, config.strictness);
  }
  if (config.method === 'raw') {
    return scoreWithRawPeaks(analysis, candidates, targetChordId, config.strictness);
  }
  return scoreWithChromaTemplate(analysis, candidates, targetChordId, config.strictness);
}

/**
 * Evaluates ALL 4 chord detection methods simultaneously on a single spectrum frame
 * so users can strum once and immediately see which option detects their guitar best.
 */
export function compareChordMethods(
  frame: SpectrumFrame,
  candidates: ChordCandidateDef[],
  targetChordId: string,
  baseConfig: ChordDetectionConfig
): MethodComparisonRow[] {
  return CHORD_METHOD_META.map((meta) => {
    const res = detectOpenChordWithConfig(frame, candidates, targetChordId, {
      ...baseConfig,
      method: meta.id,
    });
    const target = res.targetEvaluation;
    const total = target ? target.matchedPitchClasses.length + target.missingPitchClasses.length : 0;
    return {
      method: meta.id,
      label: meta.shortLabel,
      detectedSymbol: res.detectedChord?.symbol ?? null,
      detectedId: res.detectedChord?.id ?? null,
      confidence: res.detectedChord?.confidence ?? 0,
      targetMatched: target?.matchedPitchClasses.length ?? 0,
      targetTotal: total,
      extraCount: target?.extraPitchClasses.length ?? 0,
      accepted: Boolean(res.detectedChord?.id === targetChordId && target?.isAcceptedMatch),
    };
  });
}

/**
 * Backwards-compatible helper using DEFAULT_CHORD_CONFIG.
 */
export function detectOpenChordFromSpectrum(
  frame: SpectrumFrame,
  candidates: ChordCandidateDef[],
  targetChordId: string,
  rmsThreshold = 0.012
): LiveChordDetection {
  return detectOpenChordWithConfig(frame, candidates, targetChordId, {
    ...DEFAULT_CHORD_CONFIG,
    rmsThreshold,
  });
}


