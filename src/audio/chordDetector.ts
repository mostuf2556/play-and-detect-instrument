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
