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
  private scheduledCancels: Array<() => void> = [];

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

  playMidi(midi: number, durationSec = 1.6, volume = 0.24, startOffsetSec = 0): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const freq = midiToFrequency(midi);
    const startAt = ctx.currentTime + Math.max(0, startOffsetSec);
    // Lower bass strings ring longer and need brighter upper partials so they stay audible on small speakers
    const isBass = midi < 55;
    const decay = isBass ? Math.max(durationSec, 1.9) : Math.max(0.45, durationSec);

    const masterGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(
      Math.min(isBass ? 3600 : 5200, freq * (isBass ? 9.5 : 8.0)),
      startAt
    );
    filter.frequency.exponentialRampToValueAtTime(
      Math.max(isBass ? 540 : 320, freq * (isBass ? 3.0 : 1.9)),
      startAt + decay * 0.72
    );
    filter.Q.value = 0.9;

    masterGain.gain.setValueAtTime(0.0001, startAt);
    masterGain.gain.linearRampToValueAtTime(volume, startAt + 0.01);
    masterGain.gain.exponentialRampToValueAtTime(
      volume * (isBass ? 0.62 : 0.52),
      startAt + 0.18
    );
    masterGain.gain.exponentialRampToValueAtTime(0.0001, startAt + decay);

    filter.connect(masterGain);
    masterGain.connect(this.getOutputNode(ctx));

    // Slight detune unison gives authentic acoustic piano warmth; richer bass partials carry pitch on laptop/phone speakers
    const partials: Array<{
      ratio: number;
      detune: number;
      gain: number;
      type: OscillatorType;
    }> = isBass
      ? [
          { ratio: 1, detune: -2.0, gain: 0.44, type: 'triangle' },
          { ratio: 1, detune: 2.0, gain: 0.38, type: 'sine' },
          { ratio: 2, detune: 0, gain: 0.38, type: 'sine' },
          { ratio: 3, detune: 0, gain: 0.22, type: 'sine' },
          { ratio: 4, detune: 0, gain: 0.1, type: 'sine' },
        ]
      : [
          { ratio: 1, detune: -2.2, gain: 0.45, type: 'triangle' },
          { ratio: 1, detune: 2.2, gain: 0.45, type: 'sine' },
          { ratio: 2, detune: 0, gain: 0.22, type: 'sine' },
          { ratio: 3, detune: 0, gain: 0.08, type: 'sine' },
        ];

    const oscs: OscillatorNode[] = [];
    partials.forEach(({ ratio, detune, gain, type }) => {
      const osc = ctx.createOscillator();
      const oscGain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq * ratio, startAt);
      if (detune) osc.detune.setValueAtTime(detune, startAt);
      oscGain.gain.value = gain;
      osc.connect(oscGain);
      oscGain.connect(filter);
      osc.start(startAt);
      osc.stop(startAt + decay + 0.08);
      oscs.push(osc);
    });

    if (startOffsetSec > 0) {
      const cancel = () => {
        const now = ctx.currentTime;
        try {
          masterGain.gain.cancelScheduledValues(now);
          masterGain.gain.setValueAtTime(0.0001, now);
        } catch {
          // ignore if already finished
        }
        for (const osc of oscs) {
          try {
            osc.stop(now);
          } catch {
            // ignore if already stopped
          }
        }
      };
      this.scheduledCancels.push(cancel);
      const cleanupTimer = window.setTimeout(() => {
        this.scheduledCancels = this.scheduledCancels.filter((fn) => fn !== cancel);
      }, (startOffsetSec + decay + 0.2) * 1000);
      this.activeTimers.push(cleanupTimer);
    }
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
      this.playMidi(rhMidi, Math.max(1.0, durationSec * 1.05), 0.24);
    }

    if (lhMidis.length === 0) return;

    // Balance left-hand chord/bass clearly against the brighter right-hand melody
    const noteGain = lhMidis.length >= 3 ? 0.2 : lhMidis.length === 2 ? 0.23 : 0.27;

    if (style === 'broken-arpeggio' || style === 'alberti') {
      const pattern =
        style === 'alberti' && lhMidis.length >= 3
          ? [lhMidis[0], lhMidis[2], lhMidis[1], lhMidis[2]]
          : lhMidis;
      const stepSec = Math.max(0.08, durationSec / Math.max(pattern.length, 1));
      pattern.forEach((m, i) => {
        const offsetSec = i * stepSec;
        const noteDur = Math.max(0.65, Math.max(stepSec * 1.65, durationSec - offsetSec));
        this.playMidi(m, noteDur, noteGain, offsetSec);
      });
      return;
    }

    // Block chord, open fifth, octave, or single bass
    lhMidis.forEach((m) => {
      this.playMidi(m, Math.max(1.2, durationSec), noteGain);
    });
  }

  stopScheduled(): void {
    for (const id of this.activeTimers) {
      window.clearTimeout(id);
    }
    this.activeTimers = [];
    for (const cancel of this.scheduledCancels) {
      cancel();
    }
    this.scheduledCancels = [];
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
