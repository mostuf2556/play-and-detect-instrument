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
      limiter.threshold.value = -6;
      limiter.knee.value = 10;
      limiter.ratio.value = 6;
      limiter.attack.value = 0.003;
      limiter.release.value = 0.12;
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

  playMidi(soundingMidi: number, durationSec = 1.4, volume = 0.36, referenceHz = 440): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const freq = midiToFrequency(soundingMidi, referenceHz);
    const now = ctx.currentTime;
    const isLow = soundingMidi < 55;
    const isMidLow = soundingMidi < 62;
    const effectiveDur = isLow ? Math.max(durationSec, 1.75) : Math.max(0.55, durationSec);

    // Compensate for phone/laptop speakers rolling off guitar's 8vb low register and match piano/flute loudness
    const lowBoost = isLow ? 1.32 : isMidLow ? 1.16 : 1.04;
    const peakGain = Math.min(0.95, volume * 1.95 * lowBoost);

    const masterGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(
      Math.min(isLow ? 6000 : 6400, freq * (isLow ? 12.0 : 10.0)),
      now
    );
    filter.frequency.exponentialRampToValueAtTime(
      Math.max(isLow ? 780 : 680, freq * (isLow ? 3.2 : 2.4)),
      now + effectiveDur * 0.72
    );
    filter.Q.value = 1.0;

    // Gentle acoustic body warmth around 190 Hz
    const bodyFilter = ctx.createBiquadFilter();
    bodyFilter.type = 'peaking';
    bodyFilter.frequency.value = 190;
    bodyFilter.gain.value = 3.5;
    bodyFilter.Q.value = 1.5;

    // Subtle upper-mid string presence so plucks stay clear on small speakers
    const presenceFilter = ctx.createBiquadFilter();
    presenceFilter.type = 'peaking';
    presenceFilter.frequency.value = 1550;
    presenceFilter.gain.value = 3.0;
    presenceFilter.Q.value = 1.2;

    masterGain.gain.setValueAtTime(0.0001, now);
    masterGain.gain.linearRampToValueAtTime(peakGain, now + 0.006);
    masterGain.gain.exponentialRampToValueAtTime(
      peakGain * (isLow ? 0.74 : 0.68),
      now + 0.16
    );
    masterGain.gain.exponentialRampToValueAtTime(0.0001, now + effectiveDur);

    filter.connect(bodyFilter);
    bodyFilter.connect(presenceFilter);
    presenceFilter.connect(masterGain);
    masterGain.connect(this.getOutputNode(ctx));

    // Combine triangle fundamental with audible harmonics (stronger upper partials on wound bass strings)
    const partials: Array<{ ratio: number; gain: number; type: OscillatorType }> = isLow
      ? [
          { ratio: 1, gain: 0.52, type: 'triangle' },
          { ratio: 2, gain: 0.36, type: 'sine' },
          { ratio: 3, gain: 0.22, type: 'sine' },
          { ratio: 4, gain: 0.12, type: 'sine' },
        ]
      : [
          { ratio: 1, gain: 0.6, type: 'triangle' },
          { ratio: 2, gain: 0.3, type: 'sine' },
          { ratio: 3, gain: 0.14, type: 'sine' },
          { ratio: 4, gain: 0.06, type: 'sine' },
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
      osc.stop(now + effectiveDur + 0.06);
    });
  }

  playChord(soundingMidis: number[], durationSec = 1.6, volume = 0.3, strumMs = 28): void {
    const sorted = [...soundingMidis].sort((a, b) => a - b);
    const perNoteVol = Math.max(0.16, volume / Math.sqrt(Math.max(1, sorted.length)));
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
