/**
 * Zero-dependency mechanical switch synthesis using the native Web Audio API.
 * No samples, no network requests — every press is rendered on the audio
 * thread with tiny oscillator/noise envelopes, so there is no playback lag.
 */

export type SwitchProfile = "yellow" | "blue" | "brown" | "red";
export type KeyPhase = "down" | "up";

export interface SwitchProfileInfo {
  id: SwitchProfile;
  name: string;
  family: string;
  description: string;
  dotClass: string;
}

export const SWITCH_PROFILES: readonly SwitchProfileInfo[] = [
  {
    id: "yellow",
    name: "Yellow",
    family: "Linear",
    description: "Gentle, buttery linear thock with a soft, creamy bottom-out",
    dotClass: "bg-yellow-400",
  },
  {
    id: "blue",
    name: "Blue",
    family: "Clicky",
    description: "Sharp actuation click with a bright spring ping",
    dotClass: "bg-sky-400",
  },
  {
    id: "brown",
    name: "Brown",
    family: "Tactile",
    description: "Soft tactile bump and a rounded mid thock",
    dotClass: "bg-amber-600",
  },
  {
    id: "red",
    name: "Red",
    family: "Linear",
    description: "Smooth, quiet travel with a deep low-end thock",
    dotClass: "bg-rose-500",
  },
];

export function getSwitchProfile(id: SwitchProfile): SwitchProfileInfo {
  return SWITCH_PROFILES.find((profile) => profile.id === id) ?? SWITCH_PROFILES[0];
}

type ToneShape = OscillatorType;

interface NoiseOptions {
  filter?: BiquadFilterType;
  freq: number;
  q?: number;
  gain: number;
  decay: number;
  attack?: number;
  delay?: number;
}

interface ToneOptions {
  type: ToneShape;
  from: number;
  to: number;
  gain: number;
  decay: number;
  attack?: number;
  delay?: number;
}

type AudioContextConstructor = typeof AudioContext;

export class SwitchSoundEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private ensure(): { ctx: AudioContext; master: GainNode } | null {
    if (typeof window === "undefined") return null;

    if (this.ctx && this.master) {
      if (this.ctx.state === "suspended") {
        void this.ctx.resume().catch(() => undefined);
      }
      return { ctx: this.ctx, master: this.master };
    }

    const legacyWindow = window as Window & {
      webkitAudioContext?: AudioContextConstructor;
    };
    const AudioCtor = window.AudioContext ?? legacyWindow.webkitAudioContext;
    if (!AudioCtor) return null;

    const ctx = new AudioCtor({ latencyHint: "interactive" });
    const master = ctx.createGain();
    master.gain.value = 0.9;

    // A gentle limiter keeps rapid NKRO chords punchy instead of clipping.
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -16;
    compressor.knee.value = 16;
    compressor.ratio.value = 7;
    compressor.attack.value = 0.002;
    compressor.release.value = 0.1;
    master.connect(compressor);
    compressor.connect(ctx.destination);

    const length = Math.floor(ctx.sampleRate * 0.35);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) {
      samples[i] = Math.random() * 2 - 1;
    }

    this.ctx = ctx;
    this.master = master;
    this.noiseBuffer = buffer;

    if (ctx.state === "suspended") {
      void ctx.resume().catch(() => undefined);
    }
    return { ctx, master };
  }

  /** Synthesize one switch event (keydown or keyup). */
  play(profile: SwitchProfile, phase: KeyPhase, volume: number): void {
    const level = Math.max(0, Math.min(1, volume));
    if (level <= 0.001) return;
    const audio = this.ensure();
    if (!audio) return;

    const { ctx, master } = audio;
    const now = ctx.currentTime + 0.001;
    const variance = 0.96 + Math.random() * 0.08;

    try {
      // Yellow switches are intentionally voiced a touch quieter and rounder
      // than the other profiles so rapid typing stays gentle on the ears.
      const trim = profile === "yellow" ? 0.82 : 1;
      master.gain.setTargetAtTime(
        0.95 * Math.pow(level, 1.5) * trim,
        now,
        0.012,
      );
      if (profile === "yellow") {
        if (phase === "down") this.yellowDown(ctx, master, now, variance);
        else this.yellowUp(ctx, master, now, variance);
      } else if (profile === "blue") {
        if (phase === "down") this.blueDown(ctx, master, now, variance);
        else this.blueUp(ctx, master, now, variance);
      } else if (profile === "brown") {
        if (phase === "down") this.brownDown(ctx, master, now, variance);
        else this.brownUp(ctx, master, now, variance);
      } else if (phase === "down") {
        this.redDown(ctx, master, now, variance);
      } else {
        this.redUp(ctx, master, now, variance);
      }
    } catch {
      // An AudioContext can be interrupted by tab backgrounding; dropping a
      // single sound is preferable to disturbing keyboard input handling.
    }
  }

  /* ---------------------------- gentle yellow ---------------------------- */

  private yellowDown(ctx: AudioContext, dest: GainNode, t: number, v: number) {
    // Creamy, rounded linear "thock": soft attack, low-mid body, almost no
    // high-end click. A whisper of top-end gives the keycap its gentle "tok".
    this.tone(ctx, dest, {
      type: "sine",
      from: 238 * v,
      to: 128 * v,
      gain: 0.5,
      attack: 0.004,
      decay: 0.078,
    }, t);
    this.tone(ctx, dest, {
      type: "triangle",
      from: 118 * v,
      to: 76 * v,
      gain: 0.12,
      attack: 0.005,
      decay: 0.085,
    }, t);
    this.noise(ctx, dest, {
      filter: "lowpass",
      freq: 540 * v,
      q: 0.65,
      gain: 0.32,
      attack: 0.004,
      decay: 0.06,
    }, t);
    this.noise(ctx, dest, {
      filter: "bandpass",
      freq: 1480 * v,
      q: 1.15,
      gain: 0.09,
      attack: 0.002,
      decay: 0.018,
      delay: 0.001,
    }, t);
  }

  private yellowUp(ctx: AudioContext, dest: GainNode, t: number, v: number) {
    this.tone(ctx, dest, {
      type: "sine",
      from: 192 * v,
      to: 116 * v,
      gain: 0.15,
      attack: 0.003,
      decay: 0.036,
    }, t);
    this.noise(ctx, dest, {
      filter: "lowpass",
      freq: 360,
      q: 0.65,
      gain: 0.08,
      attack: 0.003,
      decay: 0.026,
    }, t);
  }

  /* ----------------------------- clicky blue ----------------------------- */

  private blueDown(ctx: AudioContext, dest: GainNode, t: number, v: number) {
    this.noise(ctx, dest, {
      filter: "bandpass",
      freq: 5200 * v,
      q: 1.1,
      gain: 0.95,
      attack: 0.0005,
      decay: 0.013,
    }, t);
    this.tone(ctx, dest, {
      type: "square",
      from: 3100 * v,
      to: 1700 * v,
      gain: 0.075,
      attack: 0.0005,
      decay: 0.011,
    }, t);
    this.tone(ctx, dest, {
      type: "sine",
      from: 2450 * v,
      to: 2000 * v,
      gain: 0.045,
      attack: 0.001,
      decay: 0.03,
      delay: 0.006,
    }, t);
    this.tone(ctx, dest, {
      type: "sine",
      from: 410 * v,
      to: 205 * v,
      gain: 0.46,
      attack: 0.0015,
      decay: 0.055,
    }, t);
    this.noise(ctx, dest, {
      filter: "lowpass",
      freq: 900 * v,
      q: 0.7,
      gain: 0.4,
      attack: 0.001,
      decay: 0.045,
      delay: 0.003,
    }, t);
  }

  private blueUp(ctx: AudioContext, dest: GainNode, t: number, v: number) {
    this.noise(ctx, dest, {
      filter: "highpass",
      freq: 4600 * v,
      q: 0.7,
      gain: 0.34,
      attack: 0.0005,
      decay: 0.01,
    }, t);
    this.tone(ctx, dest, {
      type: "sine",
      from: 350 * v,
      to: 210 * v,
      gain: 0.22,
      attack: 0.0015,
      decay: 0.032,
    }, t);
    this.noise(ctx, dest, {
      filter: "lowpass",
      freq: 700,
      q: 0.7,
      gain: 0.14,
      decay: 0.025,
    }, t);
  }

  /* ----------------------------- tactile brown --------------------------- */

  private brownDown(ctx: AudioContext, dest: GainNode, t: number, v: number) {
    this.noise(ctx, dest, {
      filter: "bandpass",
      freq: 2050 * v,
      q: 2.4,
      gain: 0.28,
      attack: 0.0008,
      decay: 0.016,
    }, t);
    this.noise(ctx, dest, {
      filter: "bandpass",
      freq: 3900 * v,
      q: 1.2,
      gain: 0.1,
      attack: 0.0005,
      decay: 0.005,
    }, t);
    this.tone(ctx, dest, {
      type: "sine",
      from: 295 * v,
      to: 135 * v,
      gain: 0.58,
      attack: 0.002,
      decay: 0.065,
    }, t);
    this.noise(ctx, dest, {
      filter: "lowpass",
      freq: 620 * v,
      q: 0.7,
      gain: 0.42,
      attack: 0.002,
      decay: 0.055,
    }, t);
  }

  private brownUp(ctx: AudioContext, dest: GainNode, t: number, v: number) {
    this.tone(ctx, dest, {
      type: "sine",
      from: 200 * v,
      to: 110 * v,
      gain: 0.28,
      attack: 0.0015,
      decay: 0.04,
    }, t);
    this.noise(ctx, dest, {
      filter: "lowpass",
      freq: 520,
      q: 0.7,
      gain: 0.17,
      decay: 0.028,
    }, t);
  }

  /* ------------------------------ linear red ----------------------------- */

  private redDown(ctx: AudioContext, dest: GainNode, t: number, v: number) {
    this.tone(ctx, dest, {
      type: "sine",
      from: 245 * v,
      to: 108 * v,
      gain: 0.66,
      attack: 0.003,
      decay: 0.085,
    }, t);
    this.tone(ctx, dest, {
      type: "triangle",
      from: 140 * v,
      to: 72 * v,
      gain: 0.2,
      attack: 0.004,
      decay: 0.09,
    }, t);
    this.noise(ctx, dest, {
      filter: "lowpass",
      freq: 420 * v,
      q: 0.7,
      gain: 0.4,
      attack: 0.003,
      decay: 0.072,
    }, t);
    this.noise(ctx, dest, {
      filter: "bandpass",
      freq: 1900 * v,
      q: 0.9,
      gain: 0.04,
      attack: 0.001,
      decay: 0.008,
    }, t);
  }

  private redUp(ctx: AudioContext, dest: GainNode, t: number, v: number) {
    this.tone(ctx, dest, {
      type: "sine",
      from: 175 * v,
      to: 98 * v,
      gain: 0.24,
      attack: 0.002,
      decay: 0.042,
    }, t);
    this.noise(ctx, dest, {
      filter: "lowpass",
      freq: 360,
      q: 0.7,
      gain: 0.14,
      attack: 0.002,
      decay: 0.03,
    }, t);
  }

  /* ------------------------------- primitives ---------------------------- */

  private noise(
    ctx: AudioContext,
    dest: AudioNode,
    options: NoiseOptions,
    baseTime: number,
  ): void {
    if (!this.noiseBuffer) return;
    const when = baseTime + (options.delay ?? 0);
    const attack = Math.max(0.0004, options.attack ?? 0.0008);
    const source = ctx.createBufferSource();
    source.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = options.filter ?? "bandpass";
    filter.frequency.setValueAtTime(options.freq, when);
    filter.Q.value = options.q ?? 0.8;

    const gain = ctx.createGain();
    const peak = Math.max(0.0002, options.gain);
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(peak, when + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + attack + options.decay);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    const offset = Math.random() * 0.12;
    source.start(when, offset, Math.min(0.32, attack + options.decay + 0.03));
  }

  private tone(
    ctx: AudioContext,
    dest: AudioNode,
    options: ToneOptions,
    baseTime: number,
  ): void {
    const when = baseTime + (options.delay ?? 0);
    const attack = Math.max(0.0005, options.attack ?? 0.002);
    const end = when + options.decay + 0.03;
    const osc = ctx.createOscillator();
    osc.type = options.type;
    osc.frequency.setValueAtTime(Math.max(20, options.from), when);
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(20, options.to),
      when + options.decay * 0.92,
    );

    const gain = ctx.createGain();
    const peak = Math.max(0.0002, options.gain);
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(peak, when + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + attack + options.decay);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(when);
    osc.stop(end);
  }
}
