import { LeftHandStyleId, midiToFrequency } from '../types/music';

/**
 * Lightweight Web Audio synthesizer producing a warm upright/grand piano timbre
 * (soft hammer attack transient + slightly detuned unison strings + warm decay).
 */
class StudioPianoSynth {
  private ctx: AudioContext | null = null;
  private outputGain: GainNode | null = null;
  private masterVolume = 1.4;
  private activeTimers: number[] = [];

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

  playMidi(midi: number, durationSec = 1.6, volume = 0.24): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const freq = midiToFrequency(midi);
    const now = ctx.currentTime;
    // Lower bass strings ring longer and need slightly gentler brightness
    const isBass = midi < 55;
    const decay = isBass ? Math.max(durationSec, 1.8) : Math.max(0.4, durationSec);

    const masterGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(
      Math.min(isBass ? 2400 : 5200, freq * (isBass ? 6.5 : 8.0)),
      now
    );
    filter.frequency.exponentialRampToValueAtTime(
      Math.max(260, freq * 1.9),
      now + decay * 0.65
    );
    filter.Q.value = 0.9;

    masterGain.gain.setValueAtTime(0.0001, now);
    masterGain.gain.linearRampToValueAtTime(volume, now + 0.009);
    masterGain.gain.exponentialRampToValueAtTime(volume * 0.52, now + 0.16);
    masterGain.gain.exponentialRampToValueAtTime(0.0001, now + decay);

    filter.connect(masterGain);
    masterGain.connect(this.getOutputNode(ctx));

    // Slight detune unison gives authentic acoustic piano warmth
    const partials: Array<{
      ratio: number;
      detune: number;
      gain: number;
      type: OscillatorType;
    }> = [
      { ratio: 1, detune: -2.2, gain: 0.45, type: 'triangle' },
      { ratio: 1, detune: 2.2, gain: 0.45, type: 'sine' },
      { ratio: 2, detune: 0, gain: isBass ? 0.34 : 0.22, type: 'sine' },
      { ratio: 3, detune: 0, gain: isBass ? 0.14 : 0.08, type: 'sine' },
    ];

    partials.forEach(({ ratio, detune, gain, type }) => {
      const osc = ctx.createOscillator();
      const oscGain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq * ratio, now);
      if (detune) osc.detune.setValueAtTime(detune, now);
      oscGain.gain.value = gain;
      osc.connect(oscGain);
      oscGain.connect(filter);
      osc.start(now);
      osc.stop(now + decay + 0.08);
    });
  }

  /** Play a left-hand voicing with optional RH melody note using the selected style rhythm */
  playBothHands(
    rhMidi: number | null,
    lhMidis: number[],
    style: LeftHandStyleId,
    durationSec = 1.6
  ): void {
    this.stopScheduled();
    const ctx = this.ensureContext();
    if (!ctx) return;

    if (rhMidi !== null) {
      this.playMidi(rhMidi, Math.max(1.2, durationSec * 1.1), 0.26);
    }

    if (lhMidis.length === 0) return;

    const noteGain = lhMidis.length >= 3 ? 0.12 : lhMidis.length === 2 ? 0.15 : 0.2;

    if (style === 'broken-arpeggio' || style === 'alberti') {
      const pattern =
        style === 'alberti' && lhMidis.length >= 3
          ? [lhMidis[0], lhMidis[2], lhMidis[1], lhMidis[2]]
          : lhMidis;
      const stepMs = Math.max(120, Math.min(260, (durationSec * 1000) / Math.max(pattern.length, 3)));
      pattern.forEach((m, i) => {
        const delay = i * stepMs;
        if (delay === 0) {
          this.playMidi(m, Math.max(0.7, durationSec - 0.1), noteGain);
        } else {
          const t = window.setTimeout(() => {
            this.playMidi(m, Math.max(0.65, durationSec * 0.75), noteGain * 0.92);
          }, delay);
          this.activeTimers.push(t);
        }
      });
      return;
    }

    // Block chord, open fifth, octave, or single bass
    lhMidis.forEach((m) => {
      this.playMidi(m, Math.max(1.1, durationSec), noteGain);
    });
  }

  stopScheduled(): void {
    for (const id of this.activeTimers) {
      window.clearTimeout(id);
    }
    this.activeTimers = [];
  }

  playMatchedChime(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, now);
    osc.frequency.exponentialRampToValueAtTime(1174.66, now + 0.09);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.055, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
    osc.connect(gain);
    gain.connect(this.getOutputNode(ctx));
    osc.start(now);
    osc.stop(now + 0.2);
  }
}

export const pianoSynth = new StudioPianoSynth();
