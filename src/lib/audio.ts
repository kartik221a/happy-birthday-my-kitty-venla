/**
 * A Night Made For You — ambient score.
 *
 * Each chapter maps to one MP3 slot in /public/audio/. If the file
 * exists it is played (looped); if it is missing, a quiet generative
 * Web Audio score stands in, so the night is never silent.
 */

import { tracks, type TrackId } from "@/content/content";

type Slot = TrackId;

interface Tuning {
  root: number;
  fifth: number;
}

const TUNING: Record<Slot, Tuning> = {
  intro: { root: 98.0, fifth: 147.0 }, // G2 · D3  — slow arrival
  candles: { root: 110.0, fifth: 164.81 }, // A2 · E3  — warm hush
  chaos: { root: 123.47, fifth: 185.0 }, // B2 · F#3 — playful lift
  hall: { root: 87.31, fifth: 130.81 }, // F2 · C3  — long corridor
  question: { root: 82.41, fifth: 123.47 }, // E2 · B2  — held breath
  finale: { root: 110.0, fifth: 164.81 }, // A2 · E3  — gentle glow
};

const BELLS = [220.0, 246.94, 293.66, 329.63, 392.0, 440.0];

const GENERATIVE_VOLUME = 0.14;
const MP3_VOLUME = 0.62;

class AudioEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private oscRoot: OscillatorNode | null = null;
  private oscFifth: OscillatorNode | null = null;
  private padGain: GainNode | null = null;
  private delayWet: GainNode | null = null;
  private htmlAudio: HTMLAudioElement | null = null;
  private mp3Broken = false;
  /** slots whose MP3 we already probed and found missing (probe once only) */
  private mp3Missing = new Set<Slot>();
  private bellTimer: ReturnType<typeof setTimeout> | null = null;
  private slot: Slot = "intro";
  private started = false;
  private muted = false;

  /** Must be called from a user gesture (the "Step Inside" click). */
  start(): void {
    if (this.started) return;
    this.started = true;
    try {
      const Ctor =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!Ctor) return;
      this.ctx = new Ctor();
      void this.ctx.resume();
      this.buildGenerative();
      this.tryMp3(this.slot);
      this.scheduleBell();
    } catch {
      /* no audio available — stay silent, never block the experience */
    }
  }

  private buildGenerative(): void {
    const ctx = this.ctx;
    if (!ctx) return;

    const master = ctx.createGain();
    master.gain.value = this.muted ? 0 : GENERATIVE_VOLUME;
    master.connect(ctx.destination);
    this.master = master;

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 760;
    filter.Q.value = 0.4;
    filter.connect(master);

    const pad = ctx.createGain();
    pad.gain.value = 0.55;
    pad.connect(filter);
    this.padGain = pad;

    const t = ctx.currentTime;
    const tuning = TUNING[this.slot];

    const oscA = ctx.createOscillator();
    oscA.type = "sine";
    oscA.frequency.setValueAtTime(tuning.root, t);
    const gainA = ctx.createGain();
    gainA.gain.value = 0.5;
    oscA.connect(gainA);
    gainA.connect(pad);
    oscA.start(t);
    this.oscRoot = oscA;

    const oscB = ctx.createOscillator();
    oscB.type = "sine";
    oscB.frequency.setValueAtTime(tuning.fifth, t);
    oscB.detune.setValueAtTime(4, t);
    const gainB = ctx.createGain();
    gainB.gain.value = 0.24;
    oscB.connect(gainB);
    gainB.connect(pad);
    oscB.start(t);
    this.oscFifth = oscB;

    const oscC = ctx.createOscillator();
    oscC.type = "triangle";
    oscC.frequency.setValueAtTime(tuning.root * 2, t);
    const gainC = ctx.createGain();
    gainC.gain.value = 0.07;
    oscC.connect(gainC);
    gainC.connect(pad);
    oscC.start(t);

    const lfo = ctx.createOscillator();
    lfo.type = "sine";
    lfo.frequency.value = 0.07;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.22;
    lfo.connect(lfoGain);
    lfoGain.connect(pad.gain);
    lfo.start(t);

    const delay = ctx.createDelay(1.2);
    delay.delayTime.value = 0.38;
    const feedback = ctx.createGain();
    feedback.gain.value = 0.34;
    const wet = ctx.createGain();
    wet.gain.value = 0.0;
    delay.connect(feedback);
    feedback.connect(delay);
    delay.connect(wet);
    wet.connect(master);
    this.delayWet = wet;
  }

  private tryMp3(slot: Slot): void {
    if (typeof window === "undefined") return;
    if (this.mp3Missing.has(slot)) {
      /* already probed once and it wasn't there — don't re-log the 404 */
      this.mp3Broken = true;
      this.setGenerativeVolume(GENERATIVE_VOLUME);
      return;
    }
    const previous = this.htmlAudio;
    if (previous) {
      previous.pause();
      previous.src = "";
    }
    this.mp3Broken = false;

    /* probe the file with fetch first: a missing MP3 (user hasn't dropped
       one in yet) falls back to the generative score quietly */
    void fetch(tracks[slot], { method: "HEAD" })
      .then((res) => {
        if (!res.ok) {
          this.mp3Missing.add(slot);
          this.mp3Broken = true;
          this.setGenerativeVolume(GENERATIVE_VOLUME);
          return;
        }
        this.attachMp3(slot);
      })
      .catch(() => {
        this.mp3Missing.add(slot);
        this.mp3Broken = true;
        this.setGenerativeVolume(GENERATIVE_VOLUME);
      });
  }

  private attachMp3(slot: Slot): void {
    const audio = new window.Audio();
    audio.loop = true;
    audio.preload = "auto";
    audio.volume = MP3_VOLUME;
    audio.muted = this.muted;

    audio.addEventListener("error", () => {
      if (this.htmlAudio !== audio) return;
      this.mp3Broken = true;
      this.htmlAudio = null;
      this.setGenerativeVolume(GENERATIVE_VOLUME);
    });
    audio.addEventListener("canplay", () => {
      if (this.htmlAudio !== audio) return;
      audio.play().catch(() => {
        /* autoplay refused — generative score keeps playing */
      });
      this.setGenerativeVolume(0.05);
    });

    audio.src = tracks[slot];
    audio.load();
    this.htmlAudio = audio;
  }

  private setGenerativeVolume(v: number): void {
    const ctx = this.ctx;
    if (!ctx || !this.master) return;
    const target = this.muted ? 0 : v;
    this.master.gain.cancelScheduledValues(ctx.currentTime);
    this.master.gain.linearRampToValueAtTime(target, ctx.currentTime + 1.4);
  }

  private scheduleBell(): void {
    const ring = () => {
      this.ringBell();
      this.bellTimer = setTimeout(ring, 7000 + Math.random() * 9000);
    };
    this.bellTimer = setTimeout(ring, 4200);
  }

  private ringBell(): void {
    const ctx = this.ctx;
    if (!ctx || !this.master || !this.delayWet) return;
    const t = ctx.currentTime;
    const freq = BELLS[Math.floor(Math.random() * BELLS.length)];

    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, t);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.05, t + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 3.6);
    osc.connect(gain);
    gain.connect(this.master);
    gain.connect(this.delayWet);
    osc.start(t);
    osc.stop(t + 4);
  }

  setSlot(slot: Slot): void {
    if (!this.started || slot === this.slot) return;
    this.slot = slot;
    const ctx = this.ctx;
    if (ctx && this.oscRoot && this.oscFifth) {
      const tuning = TUNING[slot];
      const t = ctx.currentTime;
      this.oscRoot.frequency.linearRampToValueAtTime(tuning.root, t + 2.4);
      this.oscFifth.frequency.linearRampToValueAtTime(tuning.fifth, t + 2.4);
    }
    if (!this.mp3Broken) {
      this.tryMp3(slot);
    }
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    if (this.master && this.ctx) {
      const target = this.muted ? 0 : this.mp3Broken ? GENERATIVE_VOLUME : 0.05;
      this.master.gain.cancelScheduledValues(this.ctx.currentTime);
      this.master.gain.linearRampToValueAtTime(
        target,
        this.ctx.currentTime + 0.5,
      );
    }
    if (this.htmlAudio) {
      this.htmlAudio.muted = this.muted;
    }
    return this.muted;
  }

  get isMuted(): boolean {
    return this.muted;
  }
}

export const audio = new AudioEngine();
