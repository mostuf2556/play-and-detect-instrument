import { midiToFrequency } from '../types/music';

/**
 * Lightweight Web Audio synthesizer producing a warm concert flute timbre
 * (gentle breath attack + filtered air noise + pure sine fundamental + subtle vibrato).
 */
class StudioFluteSynth {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;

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

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (!this.noiseBuffer) {
      const length = Math.floor(ctx.sampleRate * 1.2);
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buffer;
    }
    return this.noiseBuffer;
  }

  playMidi(
    midi: number,
    durationSec = 1.0,
    volume = 0.24,
    options?: { referenceHz?: number; voice?: 'boehm' | 'recorder' }
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const voice = options?.voice ?? 'boehm';
    const refHz = options?.referenceHz ?? (voice === 'recorder' ? 442 : 440);
    const clampedMidi = Math.max(55, Math.min(100, midi));
    const freq = midiToFrequency(clampedMidi, refHz);
    const now = ctx.currentTime;
    const dur = Math.max(0.28, durationSec);
    const attack = voice === 'recorder' ? Math.min(0.042, dur * 0.16) : Math.min(0.085, dur * 0.25);
    const release = voice === 'recorder' ? Math.min(0.11, dur * 0.22) : Math.min(0.18, dur * 0.3);

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.0001, now);
    masterGain.gain.linearRampToValueAtTime(volume, now + attack);
    masterGain.gain.setValueAtTime(
      volume * (voice === 'recorder' ? 0.92 : 0.9),
      Math.max(now + attack, now + dur - release)
    );
    masterGain.gain.exponentialRampToValueAtTime(0.0001, now + dur + 0.04);

    // Subtle natural flute/recorder warmth filter
    const toneFilter = ctx.createBiquadFilter();
    toneFilter.type = 'lowpass';
    toneFilter.frequency.setValueAtTime(
      Math.min(7200, freq * (voice === 'recorder' ? 4.4 : 5.2)),
      now
    );
    toneFilter.Q.value = voice === 'recorder' ? 0.9 : 0.7;

    toneFilter.connect(masterGain);
    masterGain.connect(ctx.destination);

    // Gentle vibrato LFO (lighter on straight-windway ABS soprano recorder)
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.type = 'sine';
    lfo.frequency.value = voice === 'recorder' ? 4.8 : 5.2;
    lfoGain.gain.setValueAtTime(0.0, now);
    lfoGain.gain.linearRampToValueAtTime(
      freq * (voice === 'recorder' ? 0.0022 : 0.0065),
      now + Math.min(0.32, dur * 0.6)
    );
    lfo.connect(lfoGain);

    // Core partials: pure fundamental + soft woody/hollow overtones
    const partials: Array<{ ratio: number; gain: number; type: OscillatorType }> =
      voice === 'recorder'
        ? [
            { ratio: 1, gain: 0.82, type: 'sine' },
            { ratio: 2, gain: 0.14, type: 'sine' },
            { ratio: 3, gain: 0.075, type: 'triangle' },
            { ratio: 4, gain: 0.025, type: 'sine' },
          ]
        : [
            { ratio: 1, gain: 0.74, type: 'sine' },
            { ratio: 2, gain: 0.19, type: 'sine' },
            { ratio: 3, gain: 0.05, type: 'triangle' },
          ];

    partials.forEach(({ ratio, gain, type }) => {
      const osc = ctx.createOscillator();
      const oscGain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq * ratio, now);
      lfoGain.connect(osc.frequency);
      oscGain.gain.value = gain;
      osc.connect(oscGain);
      oscGain.connect(toneFilter);
      osc.start(now);
      osc.stop(now + dur + 0.08);
    });

    // Subtle windway chiff / embouchure breath layer (strongest during attack)
    const breathSrc = ctx.createBufferSource();
    breathSrc.buffer = this.getNoiseBuffer(ctx);
    breathSrc.loop = true;

    const breathFilter = ctx.createBiquadFilter();
    breathFilter.type = 'bandpass';
    breathFilter.frequency.setValueAtTime(
      Math.min(5400, freq * (voice === 'recorder' ? 2.6 : 2.1)),
      now
    );
    breathFilter.Q.value = voice === 'recorder' ? 3.2 : 2.6;

    const breathGain = ctx.createGain();
    breathGain.gain.setValueAtTime(0.0001, now);
    breathGain.gain.linearRampToValueAtTime(
      volume * (voice === 'recorder' ? 0.11 : 0.14),
      now + (voice === 'recorder' ? 0.018 : 0.03)
    );
    breathGain.gain.exponentialRampToValueAtTime(
      volume * (voice === 'recorder' ? 0.022 : 0.045),
      now + Math.min(voice === 'recorder' ? 0.08 : 0.16, dur * 0.5)
    );
    breathGain.gain.exponentialRampToValueAtTime(0.0001, now + dur + 0.03);

    breathSrc.connect(breathFilter);
    breathFilter.connect(breathGain);
    breathGain.connect(ctx.destination);
    breathSrc.start(now);
    breathSrc.stop(now + dur + 0.08);

    lfo.start(now);
    lfo.stop(now + dur + 0.08);
  }

  playMatchedChime(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1046.5, now); // C6 airy chime
    osc.frequency.exponentialRampToValueAtTime(1318.5, now + 0.09); // E6
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.05, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.24);
  }
}

export const fluteSynth = new StudioFluteSynth();
