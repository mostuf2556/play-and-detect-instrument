import { NOTE_NAMES, PitchReading } from '../types/music';
import type { SpectrumFrame } from './chordDetector';

/**
 * YIN fundamental frequency estimator tuned for classical nylon-string guitar
 * (low E2 = 82.4 Hz up to E5 = 659 Hz, plus head-room up to ~1050 Hz).
 */
export function detectPitchYIN(
  buffer: Float32Array,
  sampleRate: number,
  rmsThreshold: number,
  yinThreshold = 0.16,
  referencePitchHz = 440,
  minFreqHz = 70,
  maxFreqHz = 2600
): { rms: number; reading: PitchReading | null } {
  const size = buffer.length;

  // 1. Compute signal RMS for noise gating
  let sumSq = 0;
  for (let i = 0; i < size; i++) {
    const s = buffer[i];
    sumSq += s * s;
  }
  const rms = Math.sqrt(sumSq / size);

  if (rms < rmsThreshold) {
    return { rms, reading: null };
  }

  // 2. Define lag search range (defaults to 70–2600 Hz; Piano Tuner expands to 27–4200 Hz)
  const safeMinFreq = Math.max(20, minFreqHz);
  const safeMaxFreq = Math.min(sampleRate / 4, Math.max(safeMinFreq + 20, maxFreqHz));
  const minTau = Math.max(2, Math.floor(sampleRate / safeMaxFreq));
  const maxTau = Math.min(Math.floor(size / 2) - 1, Math.floor(sampleRate / safeMinFreq));
  const halfLen = Math.floor(size / 2);

  if (maxTau <= minTau) {
    return { rms, reading: null };
  }

  // 3. Difference function d(tau)
  const diff = new Float32Array(maxTau + 1);
  for (let tau = 1; tau <= maxTau; tau++) {
    let sum = 0;
    for (let i = 0; i < halfLen; i++) {
      const delta = buffer[i] - buffer[i + tau];
      sum += delta * delta;
    }
    diff[tau] = sum;
  }

  // 4. Cumulative mean normalized difference d'(tau)
  const cmndf = new Float32Array(maxTau + 1);
  cmndf[0] = 1;
  let runningSum = 0;
  for (let tau = 1; tau <= maxTau; tau++) {
    runningSum += diff[tau];
    cmndf[tau] = runningSum > 0 ? (diff[tau] * tau) / runningSum : 1;
  }

  // 5. Absolute threshold search (first dip below threshold -> local minimum)
  let bestTau = -1;
  for (let tau = minTau; tau < maxTau; tau++) {
    if (cmndf[tau] < yinThreshold) {
      while (tau + 1 <= maxTau && cmndf[tau + 1] < cmndf[tau]) {
        tau++;
      }
      bestTau = tau;
      break;
    }
  }

  // Fallback: take global minimum if clearly periodic enough
  if (bestTau === -1) {
    let minVal = 1;
    let minIdx = -1;
    for (let tau = minTau; tau <= maxTau; tau++) {
      if (cmndf[tau] < minVal) {
        minVal = cmndf[tau];
        minIdx = tau;
      }
    }
    if (minVal < 0.24 && minIdx > 0) {
      bestTau = minIdx;
    } else {
      return { rms, reading: null };
    }
  }

  // 6. Parabolic interpolation around bestTau for sub-sample precision
  let refinedTau = bestTau;
  if (bestTau > 1 && bestTau < maxTau) {
    const s0 = cmndf[bestTau - 1];
    const s1 = cmndf[bestTau];
    const s2 = cmndf[bestTau + 1];
    const denom = 2 * (s0 - 2 * s1 + s2);
    if (Math.abs(denom) > 1e-8) {
      const shift = (s0 - s2) / denom;
      if (shift > -1 && shift < 1) {
        refinedTau = bestTau + shift;
      }
    }
  }

  const frequency = sampleRate / refinedTau;
  if (!Number.isFinite(frequency) || frequency < safeMinFreq || frequency > safeMaxFreq) {
    return { rms, reading: null };
  }

  const refHz = Number.isFinite(referencePitchHz) && referencePitchHz > 300 ? referencePitchHz : 440;
  const clarity = Math.max(0, Math.min(1, 1 - cmndf[bestTau]));
  const exactMidi = 69 + 12 * Math.log2(frequency / refHz);
  const midi = Math.round(exactMidi);
  const cents = Math.round((exactMidi - midi) * 100);
  const noteName = NOTE_NAMES[((midi % 12) + 12) % 12];
  const octave = Math.floor(midi / 12) - 1;

  return {
    rms,
    reading: {
      frequency,
      rms,
      clarity,
      midi,
      noteName,
      octave,
      label: `${noteName}${octave}`,
      cents,
      timestamp: performance.now(),
    },
  };
}

export class MicrophonePitchEngine {
  private audioContext: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private chordAnalyser: AnalyserNode | null = null;
  private source: MediaStreamAudioSourceNode | null = null;
  private stream: MediaStream | null = null;
  private buffer: Float32Array<ArrayBuffer> = new Float32Array(new ArrayBuffer(4096 * 4));
  private freqBuffer: Float32Array<ArrayBuffer> = new Float32Array(new ArrayBuffer(4096 * 4));
  private rafId: number | null = null;
  private running = false;

  async start(
    onFrame: (rms: number, reading: PitchReading | null) => void,
    getParams: () => {
      rmsThreshold: number;
      yinThreshold: number;
      referencePitchHz?: number;
      minFreqHz?: number;
      maxFreqHz?: number;
    },
    onSpectrumFrame?: (frame: SpectrumFrame) => void
  ): Promise<void> {
    if (this.running) return;

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      throw new Error('Microphone access is not supported in this browser.');
    }

    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false,
      },
    });

    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const audioContext = new AudioCtx();
    if (audioContext.state === 'suspended') {
      await audioContext.resume();
    }

    const analyser = audioContext.createAnalyser();
    analyser.fftSize = 4096;
    analyser.smoothingTimeConstant = 0;

    // Dedicated high-resolution FFT analyser for polyphonic chord detection (zero impact on YIN)
    const chordAnalyser = audioContext.createAnalyser();
    chordAnalyser.fftSize = 8192;
    chordAnalyser.smoothingTimeConstant = 0.25;

    const source = audioContext.createMediaStreamSource(stream);
    source.connect(analyser);
    source.connect(chordAnalyser);

    this.stream = stream;
    this.audioContext = audioContext;
    this.analyser = analyser;
    this.chordAnalyser = chordAnalyser;
    this.source = source;
    this.buffer = new Float32Array(new ArrayBuffer(analyser.fftSize * 4));
    this.freqBuffer = new Float32Array(new ArrayBuffer(chordAnalyser.frequencyBinCount * 4));
    this.running = true;

    const loop = () => {
      if (!this.running || !this.analyser || !this.audioContext) return;
      this.analyser.getFloatTimeDomainData(this.buffer);
      const { rmsThreshold, yinThreshold, referencePitchHz, minFreqHz, maxFreqHz } = getParams();
      const { rms, reading } = detectPitchYIN(
        this.buffer,
        this.audioContext.sampleRate,
        rmsThreshold,
        yinThreshold,
        referencePitchHz ?? 440,
        minFreqHz ?? 70,
        maxFreqHz ?? 2600
      );
      onFrame(rms, reading);

      if (onSpectrumFrame && this.chordAnalyser) {
        this.chordAnalyser.getFloatFrequencyData(this.freqBuffer);
        onSpectrumFrame({
          magnitudesDb: this.freqBuffer,
          sampleRate: this.audioContext.sampleRate,
          fftSize: this.chordAnalyser.fftSize,
          rms,
          timestamp: performance.now(),
        });
      }

      this.rafId = requestAnimationFrame(loop);
    };

    this.rafId = requestAnimationFrame(loop);
  }

  stop(): void {
    this.running = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.source) {
      try {
        this.source.disconnect();
      } catch {
        // ignore disconnect errors
      }
      this.source = null;
    }
    if (this.stream) {
      this.stream.getTracks().forEach((t) => t.stop());
      this.stream = null;
    }
    if (this.audioContext) {
      this.audioContext.close().catch(() => {});
      this.audioContext = null;
    }
    this.analyser = null;
    this.chordAnalyser = null;
  }

  isRunning(): boolean {
    return this.running;
  }
}
