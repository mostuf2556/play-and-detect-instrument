import { midiToFrequency } from '../types/music';

/**
 * Lightweight Web Audio synthesizer producing a warm nylon-string classical guitar pluck
 * (fundamental + natural harmonics through a decaying low-pass filter).
 */
class NylonGuitarSynth {
  private ctx: AudioContext | null = null;
  private outputGain: GainNode | null = null;
  private masterVolume = 1.4;

  setMasterVolume(volume: number): void {
    const clamped = Math.max(0, Math.min(3.0, Number.isFinite(volume) ? volume : 1.0));
    this.masterVolume = clamped;
    if (this.outputGain && this.ctx) {
      this.outputGain.gain.setTargetAtTime(clamped, this.ctx.currentTime, 0.015);
    }
  }

  private getOutputNode(ctx: AudioContext): AudioNode {
    if (!this.outputGain) {
      const gain = ctx.createGain();
      gain.gain.value = this.masterVolume;
      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -8;
      limiter.knee.value = 12;
      limiter.ratio.value = 6;
      limiter.attack.value = 0.004;
      limiter.release.value = 0.14;
      gain.connect(limiter);
      limiter.connect(ctx.destination);
      this.outputGain = gain;
    }
    return this.outputGain;
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  playMidi(soundingMidi: number, durationSec = 1.4, volume = 0.28): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const freq = midiToFrequency(soundingMidi);
    const now = ctx.currentTime;

    const masterGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(4200, freq * 8.5), now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(420, freq * 1.8), now + durationSec * 0.7);
    filter.Q.value = 1.2;

    // Gentle body resonance bump around 180 Hz
    const bodyFilter = ctx.createBiquadFilter();
    bodyFilter.type = 'peaking';
    bodyFilter.frequency.value = 185;
    bodyFilter.gain.value = 3.5;
    bodyFilter.Q.value = 1.8;

    masterGain.gain.setValueAtTime(0.0001, now);
    masterGain.gain.linearRampToValueAtTime(volume, now + 0.012);
    masterGain.gain.exponentialRampToValueAtTime(volume * 0.42, now + 0.14);
    masterGain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    filter.connect(bodyFilter);
    bodyFilter.connect(masterGain);
    masterGain.connect(this.getOutputNode(ctx));

    // Combine soft triangle fundamental with gentle 2nd & 3rd nylon harmonics
    const partials: Array<{ ratio: number; gain: number; type: OscillatorType }> = [
      { ratio: 1, gain: 0.75, type: 'triangle' },
      { ratio: 2, gain: 0.26, type: 'sine' },
      { ratio: 3, gain: 0.1, type: 'sine' },
    ];

    partials.forEach(({ ratio, gain, type }) => {
      const osc = ctx.createOscillator();
      const oscGain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq * ratio, now);
      oscGain.gain.value = gain;
      osc.connect(oscGain);
      oscGain.connect(filter);
      osc.start(now);
      osc.stop(now + durationSec + 0.05);
    });
  }

  playChord(soundingMidis: number[], durationSec = 1.6, volume = 0.22, strumMs = 28): void {
    const sorted = [...soundingMidis].sort((a, b) => a - b);
    const perNoteVol = Math.max(0.11, volume / Math.sqrt(Math.max(1, sorted.length)));
    sorted.forEach((midi, idx) => {
      if (idx === 0 || strumMs <= 0) {
        this.playMidi(midi, durationSec, perNoteVol);
      } else {
        window.setTimeout(() => {
          this.playMidi(midi, durationSec, perNoteVol);
        }, idx * strumMs);
      }
    });
  }

  playMatchedChime(): void {
    // Non-song UI/feedback chimes are disabled.
  }

  playCelebrationChime(): void {
    // Non-song UI/feedback chimes are disabled.
  }

  playGentleMiss(): void {
    // Non-song UI/feedback chimes are disabled.
  }

  playJumpWhoosh(): void {
    // Non-song UI/feedback chimes are disabled.
  }

  playRockBump(): void {
    // Non-song UI/feedback chimes are disabled.
  }
}

export const guitarSynth = new NylonGuitarSynth();
