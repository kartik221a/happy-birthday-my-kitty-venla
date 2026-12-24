/**
 * Generative placeholder score + sound effects, built on Web Audio.
 *
 * The real soundtrack (MP3s in /public/audio/) is played through Howler by
 * the AudioManager; this engine is the graceful stand-in so the experience
 * always has music, and it also synthesises all sound effects.
 */

const midiToFreq = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

type Layer = "pad" | "musicbox" | "bell" | "bass" | "pulse" | "kick" | "hat" | "shimmer" | "drone";

interface TrackDef {
  bpm: number;
  /** midi chord notes per progression step */
  chords: number[][];
  /** beats each chord lasts */
  chordBeats: number;
  layers: Layer[];
  /** probability of a pluck note on an eighth-note (0..1) */
  pluckDensity?: number;
  volume?: number;
}

const TRACKS: Record<string, TrackDef> = {
  // Dark, atmospheric introduction — low drone, sparse bells.
  intro: {
    bpm: 58,
    chords: [
      [50, 57, 62, 65], // D + A + D + F
      [50, 53, 60, 65], // D + F + C + F
      [48, 55, 60, 64], // C
      [50, 57, 62, 69], // D + A
    ],
    chordBeats: 8,
    layers: ["drone", "pad", "bell"],
    pluckDensity: 0.05,
    volume: 0.5,
  },
  // Soft, dreamy birthday room — music box over warm pads.
  room: {
    bpm: 64,
    chords: [
      [53, 60, 64, 69], // Fmaj7
      [48, 55, 59, 64], // Cmaj7
      [50, 57, 60, 65], // Dm7
      [52, 59, 64, 67], // G? warm resolve
    ],
    chordBeats: 6,
    layers: ["pad", "bass", "musicbox"],
    pluckDensity: 0.42,
    volume: 0.52,
  },
  // After the wish — slightly harder, a heartbeat appears.
  afterglow: {
    bpm: 72,
    chords: [
      [45, 52, 57, 60], // Am add9
      [41, 48, 53, 57], // Fmaj
      [43, 50, 55, 59], // G
      [45, 52, 57, 64], // Am
    ],
    chordBeats: 4,
    layers: ["pad", "bass", "pulse", "musicbox"],
    pluckDensity: 0.3,
    volume: 0.55,
  },
  // The BOOM — driving gothic number, organ-ish chords over a pulse.
  gothic: {
    bpm: 98,
    chords: [
      [38, 50, 53, 57], // Dm
      [34, 46, 53, 58], // Bb
      [33, 45, 52, 57], // A
      [38, 50, 57, 62], // Dm
    ],
    chordBeats: 2,
    layers: ["kick", "hat", "bass", "pad", "bell"],
    pluckDensity: 0.18,
    volume: 0.62,
  },
  // Memory rooms — soft melancholic gothic atmosphere.
  memories: {
    bpm: 60,
    chords: [
      [48, 55, 58, 62], // Cm7
      [44, 51, 56, 60], // Abmaj7
      [46, 53, 58, 62], // Eb? warm
      [43, 50, 55, 59], // G
    ],
    chordBeats: 7,
    layers: ["pad", "bass", "musicbox", "shimmer"],
    pluckDensity: 0.3,
    volume: 0.5,
  },
  // Under the aurora — gentle, luminous, peaceful.
  aurora: {
    bpm: 52,
    chords: [
      [44, 51, 56, 60, 63], // Abmaj9
      [39, 46, 51, 55, 58], // Eb
      [46, 53, 58, 62, 65], // Bb
      [41, 48, 53, 57, 60], // F
    ],
    chordBeats: 9,
    layers: ["pad", "bass", "shimmer", "bell"],
    pluckDensity: 0.12,
    volume: 0.5,
  },
};

function mulberry(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class MusicEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private dry: GainNode | null = null;
  private wet: GainNode | null = null;
  private reverb: ConvolverNode | null = null;
  private noiseBuf: AudioBuffer | null = null;

  private trackId: string | null = null;
  private track: TrackDef | null = null;
  private busGain: GainNode | null = null;
  private timer: number | null = null;
  private step = 0;
  private nextTime = 0;

  volume = 0.8;
  muted = false;

  /** Create / resume the audio context. Must be called from a user gesture. */
  ensure(): boolean {
    try {
      if (!this.ctx) {
        const AC: typeof AudioContext =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        this.ctx = new AC();
        this.buildGraph();
      }
      if (this.ctx.state === "suspended") void this.ctx.resume();
      return true;
    } catch {
      return false;
    }
  }

  private buildGraph() {
    const ctx = this.ctx!;
    this.master = ctx.createGain();
    this.master.gain.value = this.muted ? 0 : this.volume;
    this.master.connect(ctx.destination);

    this.dry = ctx.createGain();
    this.dry.gain.value = 0.85;
    this.dry.connect(this.master);

    this.reverb = ctx.createConvolver();
    this.reverb.buffer = this.makeImpulse(2.8, 2.4);
    this.wet = ctx.createGain();
    this.wet.gain.value = 0.5;
    this.wet.connect(this.reverb);
    this.reverb.connect(this.master);

    const len = ctx.sampleRate * 2;
    this.noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  }

  private makeImpulse(seconds: number, decay: number): AudioBuffer {
    const ctx = this.ctx!;
    const rate = ctx.sampleRate;
    const len = Math.floor(rate * seconds);
    const buf = ctx.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
      }
    }
    return buf;
  }

  setVolume(v: number) {
    this.volume = v;
    if (this.master) {
      this.master.gain.setTargetAtTime(this.muted ? 0 : v, this.ctx!.currentTime, 0.05);
    }
  }

  setMuted(m: boolean) {
    this.muted = m;
    if (this.master) {
      this.master.gain.setTargetAtTime(m ? 0 : this.volume, this.ctx!.currentTime, 0.05);
    }
  }

  suspend() {
    if (this.ctx && this.ctx.state === "running") void this.ctx.suspend();
  }

  resume() {
    if (this.ctx && this.ctx.state === "suspended") void this.ctx.resume();
  }

  /** Crossfade to a named track. Never leaves silence mid-transition. */
  play(id: string, opts?: { fade?: number }) {
    if (!this.ctx || !this.track) return void this.startTrack(id, opts);
    if (this.trackId === id) return;
    const fade = opts?.fade ?? 2.2;
    const now = this.ctx.currentTime;
    if (this.busGain) {
      this.busGain.gain.cancelScheduledValues(now);
      this.busGain.gain.setValueAtTime(this.busGain.gain.value, now);
      this.busGain.gain.linearRampToValueAtTime(0.0001, now + fade);
    }
    const oldTimer = this.timer;
    const oldBus = this.busGain;
    window.setTimeout(() => {
      if (oldTimer !== null) window.clearInterval(oldTimer);
      if (oldBus) {
        try {
          oldBus.disconnect();
        } catch {
          /* already disconnected */
        }
      }
    }, fade * 1000 + 60);
    this.startTrack(id, opts);
  }

  stopAll(fade = 1.5) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (this.busGain) {
      this.busGain.gain.cancelScheduledValues(now);
      this.busGain.gain.setValueAtTime(this.busGain.gain.value, now);
      this.busGain.gain.linearRampToValueAtTime(0.0001, now + fade);
    }
    const oldTimer = this.timer;
    const oldBus = this.busGain;
    this.track = null;
    this.trackId = null;
    this.timer = null;
    this.busGain = null;
    window.setTimeout(() => {
      if (oldTimer !== null) window.clearInterval(oldTimer);
      if (oldBus) {
        try {
          oldBus.disconnect();
        } catch {
          /* noop */
        }
      }
    }, fade * 1000 + 60);
  }

  private startTrack(id: string, opts?: { fade?: number }) {
    if (!this.ctx) return;
    const def = TRACKS[id];
    if (!def) return;
    this.trackId = id;
    this.track = def;
    this.step = 0;
    this.nextTime = this.ctx.currentTime + 0.08;
    this.busGain = this.ctx.createGain();
    const fade = opts?.fade ?? 2.2;
    this.busGain.gain.setValueAtTime(0.0001, this.ctx.currentTime);
    this.busGain.gain.linearRampToValueAtTime(
      def.volume ?? 0.5,
      this.ctx.currentTime + fade
    );
    this.busGain.connect(this.dry!);
    const send = this.ctx.createGain();
    send.gain.value = 0.5;
    this.busGain.connect(send);
    send.connect(this.wet!);
    if (this.timer !== null) window.clearInterval(this.timer);
    this.timer = window.setInterval(() => this.scheduleAhead(), 110);
    this.scheduleAhead();
  }

  private scheduleAhead() {
    if (!this.ctx || !this.track) return;
    const stepDur = 30 / this.track.bpm; // eighth-note duration
    while (this.nextTime < this.ctx.currentTime + 0.4) {
      this.scheduleStep(this.step, this.nextTime);
      this.step++;
      this.nextTime += stepDur;
    }
  }

  private scheduleStep(step: number, t: number) {
    const def = this.track!;
    const rnd = mulberry(step * 7919 + 13);
    const stepsPerChord = Math.round(def.chordBeats * 2);
    const chordIdx = Math.floor(step / stepsPerChord) % def.chords.length;
    const chord = def.chords[chordIdx];
    const stepInChord = step % stepsPerChord;
    const chordDur = stepsPerChord * (30 / def.bpm);

    for (const layer of def.layers) {
      switch (layer) {
        case "drone": {
          if (step === 0) this.voiceDrone(midiToFreq(chord[0] - 12), t, 60);
          break;
        }
        case "pad": {
          if (stepInChord === 0) {
            chord.forEach((n, i) =>
              this.voicePad(midiToFreq(n), t, chordDur * 1.12, 0.05 + i * 0.004)
            );
          }
          break;
        }
        case "bass": {
          if (stepInChord === 0) {
            this.voiceBass(midiToFreq(chord[0] - 12), t, chordDur * 0.95);
          }
          if (def.layers.includes("kick") && stepInChord === stepsPerChord / 2) {
            this.voiceBass(midiToFreq(chord[0]), t, chordDur * 0.4, 0.07);
          }
          break;
        }
        case "musicbox": {
          const d = def.pluckDensity ?? 0.3;
          if (rnd() < d) {
            const pool = [...chord, chord[chord.length - 1] + 12, chord[1] + 12];
            const n = pool[Math.floor(rnd() * pool.length)] + 12;
            this.voicePluck(midiToFreq(n), t, 0.075 + rnd() * 0.03, 1.8);
          }
          break;
        }
        case "bell": {
          if (stepInChord === 0 && rnd() < 0.6) {
            const n = chord[chord.length - 1] + 12;
            this.voicePluck(midiToFreq(n), t + (rnd() * 0.4), 0.05, 3.4);
          }
          break;
        }
        case "shimmer": {
          if (rnd() < 0.055) {
            const n = chord[Math.floor(rnd() * chord.length)] + 24;
            this.voicePluck(midiToFreq(n), t, 0.028, 4.5);
          }
          break;
        }
        case "pulse": {
          if (stepInChord === 0 || stepInChord === stepsPerChord / 2) {
            this.voiceHeart(t);
          }
          break;
        }
        case "kick": {
          if (stepInChord % 2 === 0) this.voiceKick(t, 0.5);
          break;
        }
        case "hat": {
          if (stepInChord % 2 === 1) this.voiceHat(t, 0.05);
          break;
        }
      }
    }
  }

  // ----- voices -----------------------------------------------------

  private toBus(node: AudioNode) {
    if (this.busGain) node.connect(this.busGain);
  }

  private voicePad(freq: number, t: number, dur: number, gain = 0.055) {
    const ctx = this.ctx!;
    const g = ctx.createGain();
    const f = ctx.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.value = 850;
    f.Q.value = 0.4;
    const o1 = ctx.createOscillator();
    o1.type = "sawtooth";
    o1.frequency.value = freq;
    const o2 = ctx.createOscillator();
    o2.type = "sawtooth";
    o2.frequency.value = freq * 1.006;
    const o3 = ctx.createOscillator();
    o3.type = "sine";
    o3.frequency.value = freq / 2;
    const g3 = ctx.createGain();
    g3.gain.value = 0.5;
    o1.connect(f);
    o2.connect(f);
    o3.connect(g3);
    g3.connect(f);
    f.connect(g);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + Math.min(2.2, dur * 0.35));
    g.gain.setValueAtTime(gain, t + dur * 0.8);
    g.gain.linearRampToValueAtTime(0.0001, t + dur + 1.4);
    g.connect(this.ctx!.createGain());
    this.toBus(g);
    const start = t;
    const stop = t + dur + 1.5;
    o1.start(start);
    o2.start(start);
    o3.start(start);
    o1.stop(stop);
    o2.stop(stop);
    o3.stop(stop);
  }

  private voiceDrone(freq: number, t: number, dur: number) {
    const ctx = this.ctx!;
    const g = ctx.createGain();
    const f = ctx.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.value = 300;
    const o = ctx.createOscillator();
    o.type = "sine";
    o.frequency.value = freq;
    const o2 = ctx.createOscillator();
    o2.type = "triangle";
    o2.frequency.value = freq * 1.003;
    const g2 = ctx.createGain();
    g2.gain.value = 0.4;
    o.connect(f);
    o2.connect(g2);
    g2.connect(f);
    f.connect(g);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.12, t + 3);
    g.gain.linearRampToValueAtTime(0.0001, t + dur);
    this.toBus(g);
    o.start(t);
    o2.start(t);
    o.stop(t + dur + 0.5);
    o2.stop(t + dur + 0.5);
  }

  private voicePluck(freq: number, t: number, gain = 0.07, decay = 1.8) {
    const ctx = this.ctx!;
    const g = ctx.createGain();
    const o1 = ctx.createOscillator();
    o1.type = "sine";
    o1.frequency.value = freq;
    const o2 = ctx.createOscillator();
    o2.type = "sine";
    o2.frequency.value = freq * 2;
    const g2 = ctx.createGain();
    g2.gain.value = 0.35;
    const o3 = ctx.createOscillator();
    o3.type = "sine";
    o3.frequency.value = freq * 3.01;
    const g3 = ctx.createGain();
    g3.gain.value = 0.12;
    o1.connect(g);
    o2.connect(g2);
    g2.connect(g);
    o3.connect(g3);
    g3.connect(g);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
    this.toBus(g);
    o1.start(t);
    o2.start(t);
    o3.start(t);
    o1.stop(t + decay + 0.1);
    o2.stop(t + decay + 0.1);
    o3.stop(t + decay + 0.1);
  }

  private voiceBass(freq: number, t: number, dur: number, gain = 0.1) {
    const ctx = this.ctx!;
    const g = ctx.createGain();
    const f = ctx.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.value = 240;
    const o = ctx.createOscillator();
    o.type = "triangle";
    o.frequency.value = freq;
    o.connect(f);
    f.connect(g);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.12);
    g.gain.setValueAtTime(gain, t + dur * 0.7);
    g.gain.linearRampToValueAtTime(0.0001, t + dur);
    this.toBus(g);
    o.start(t);
    o.stop(t + dur + 0.1);
  }

  private voiceKick(t: number, gain = 0.4) {
    const ctx = this.ctx!;
    const g = ctx.createGain();
    const o = ctx.createOscillator();
    o.type = "sine";
    o.frequency.setValueAtTime(95, t);
    o.frequency.exponentialRampToValueAtTime(36, t + 0.22);
    o.connect(g);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.34);
    this.toBus(g);
    o.start(t);
    o.stop(t + 0.4);
  }

  private voiceHat(t: number, gain = 0.05) {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf!;
    const f = ctx.createBiquadFilter();
    f.type = "highpass";
    f.frequency.value = 6500;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
    src.connect(f);
    f.connect(g);
    this.toBus(g);
    src.start(t, Math.random() * 1.5, 0.1);
  }

  private voiceHeart(t: number) {
    this.voiceKick(t, 0.34);
    this.voiceKick(t + 0.28, 0.22);
  }

  // ----- one-shot sound effects -------------------------------------

  sfx(name: string) {
    if (!this.ensure()) return;
    const ctx = this.ctx!;
    const t = ctx.currentTime + 0.01;
    switch (name) {
      case "chime":
        this.voicePluck(midiToFreq(88), t, 0.06, 2.2);
        this.voicePluck(midiToFreq(95), t + 0.09, 0.04, 2.4);
        break;
      case "sparkle":
        [84, 88, 91, 96].forEach((n, i) =>
          this.voicePluck(midiToFreq(n), t + i * 0.06, 0.035, 1.6)
        );
        break;
      case "blow": {
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuf!;
        const f = ctx.createBiquadFilter();
        f.type = "lowpass";
        f.frequency.setValueAtTime(1400, t);
        f.frequency.exponentialRampToValueAtTime(240, t + 0.7);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.4, t + 0.08);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.8);
        src.connect(f);
        f.connect(g);
        g.connect(this.dry!);
        src.start(t, Math.random(), 1);
        break;
      }
      case "boom": {
        const sub = ctx.createOscillator();
        sub.type = "sine";
        sub.frequency.setValueAtTime(70, t);
        sub.frequency.exponentialRampToValueAtTime(30, t + 1);
        const sg = ctx.createGain();
        sg.gain.setValueAtTime(0.9, t);
        sg.gain.exponentialRampToValueAtTime(0.0001, t + 1.4);
        sub.connect(sg);
        sg.connect(this.dry!);
        sub.start(t);
        sub.stop(t + 1.5);
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuf!;
        const f = ctx.createBiquadFilter();
        f.type = "lowpass";
        f.frequency.setValueAtTime(3200, t);
        f.frequency.exponentialRampToValueAtTime(200, t + 0.5);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.5, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
        src.connect(f);
        f.connect(g);
        g.connect(this.dry!);
        src.start(t, Math.random(), 1);
        break;
      }
      case "door": {
        const o = ctx.createOscillator();
        o.type = "sawtooth";
        o.frequency.setValueAtTime(88, t);
        o.frequency.linearRampToValueAtTime(52, t + 0.9);
        const am = ctx.createOscillator();
        am.type = "sine";
        am.frequency.value = 7.5;
        const amG = ctx.createGain();
        amG.gain.value = 0.5;
        const amOff = ctx.createGain();
        amOff.gain.value = 0.6;
        am.connect(amG);
        amG.connect(amOff.gain);
        const f = ctx.createBiquadFilter();
        f.type = "lowpass";
        f.frequency.value = 480;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.16, t + 0.15);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 1);
        o.connect(f);
        f.connect(amOff);
        amOff.connect(g);
        g.connect(this.dry!);
        o.start(t);
        am.start(t);
        o.stop(t + 1.1);
        am.stop(t + 1.1);
        break;
      }
      case "purr": {
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuf!;
        src.loop = true;
        const f = ctx.createBiquadFilter();
        f.type = "lowpass";
        f.frequency.value = 160;
        const lfo = ctx.createOscillator();
        lfo.type = "sine";
        lfo.frequency.value = 24;
        const lfoG = ctx.createGain();
        lfoG.gain.value = 0.14;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.18, t + 0.15);
        g.gain.setValueAtTime(0.18, t + 0.9);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 1.5);
        lfo.connect(lfoG);
        lfoG.connect(g.gain);
        src.connect(f);
        f.connect(g);
        g.connect(this.dry!);
        src.start(t, Math.random());
        lfo.start(t);
        src.stop(t + 1.6);
        lfo.stop(t + 1.6);
        break;
      }
      case "paper": {
        for (let i = 0; i < 3; i++) {
          const src = ctx.createBufferSource();
          src.buffer = this.noiseBuf!;
          const f = ctx.createBiquadFilter();
          f.type = "highpass";
          f.frequency.value = 2200;
          const g = ctx.createGain();
          const ts = t + i * 0.12;
          g.gain.setValueAtTime(0.08, ts);
          g.gain.exponentialRampToValueAtTime(0.0001, ts + 0.09);
          src.connect(f);
          f.connect(g);
          g.connect(this.dry!);
          src.start(ts, Math.random(), 0.12);
        }
        break;
      }
      case "match": {
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuf!;
        const f = ctx.createBiquadFilter();
        f.type = "highpass";
        f.frequency.value = 3000;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.14, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
        src.connect(f);
        f.connect(g);
        g.connect(this.dry!);
        src.start(t, Math.random(), 0.35);
        break;
      }
      case "gramophone": {
        // a tiny music-box tune
        const notes = [72, 76, 79, 84, 79, 76, 72, 69, 72, 76, 72];
        notes.forEach((n, i) => {
          this.voicePluck(midiToFreq(n), t + i * 0.34, 0.07, 2.4);
          if (i % 4 === 0) this.voicePluck(midiToFreq(n - 24), t + i * 0.34, 0.05, 2);
        });
        break;
      }
      case "click":
        this.voicePluck(midiToFreq(79), t, 0.02, 0.5);
        break;
      default:
        break;
    }
  }
}
