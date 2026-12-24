"use client";

import { Howl, Howler } from "howler";
import { MusicEngine } from "./engine";
import { tracks, type TrackId } from "@/content/content";

/**
 * Audio manager — the single entry point the experience talks to.
 *
 * Strategy:
 *  · If a real track exists at its configured path, Howler plays it with
 *    a smooth volume crossfade.
 *  · If the file is missing (placeholder phase), the generative Web Audio
 *    engine plays instead — so the experience never falls silent.
 *  · Tracks for upcoming cinematic beats can be preloaded in advance.
 */
class AudioManager {
  engine = new MusicEngine();

  private howls = new Map<TrackId, Howl>();
  private howlReady = new Set<TrackId>();
  private failed = new Set<TrackId>();
  private current: TrackId | null = null;
  private started = false;

  muted = false;
  volume = 0.8;

  /** Called from the Enter click (the browser's audio unlock gesture). */
  unlock() {
    if (this.started) return;
    this.started = true;
    this.engine.ensure();
    Howler.volume(this.muted ? 0 : this.volume);
  }

  private targetVolume() {
    return this.muted ? 0 : this.volume;
  }

  preload(id: TrackId) {
    if (this.failed.has(id) || this.howls.has(id)) return;
    const src = tracks[id];
    if (!src) return;
    try {
      const h = new Howl({
        src: [src],
        loop: true,
        volume: 0,
        html5: false,
        preload: true,
        onload: () => {
          this.howlReady.add(id);
        },
        onloaderror: () => {
          // no file yet — the generative engine covers this scene
          this.failed.add(id);
          h.unload();
          this.howls.delete(id);
        },
        onplayerror: () => {
          this.failed.add(id);
        },
      });
      this.howls.set(id, h);
    } catch {
      this.failed.add(id);
    }
  }

  /** Crossfade to the music of a scene. Fade must never pause the story. */
  playFor(id: TrackId, fade = 2.2) {
    if (!this.started) return;
    const prevId = this.current;
    this.current = id;

    if (prevId && prevId !== id) {
      const prev = this.howls.get(prevId);
      if (prev) {
        try {
          const v = (prev.volume() as number) ?? 0;
          prev.fade(v, 0, fade * 1000);
          const toStop = prev;
          window.setTimeout(() => {
            try {
              toStop.stop();
            } catch {
              /* noop */
            }
          }, fade * 1000 + 80);
        } catch {
          /* noop */
        }
      }
    }

    this.preload(id);
    const h = this.howls.get(id);
    if (h && this.howlReady.has(id)) {
      try {
        h.volume(0);
        if (!h.playing()) h.play();
        h.fade(0, this.targetVolume(), fade * 1000);
        this.engine.stopAll(fade);
        return;
      } catch {
        /* fall through to engine */
      }
    }
    this.engine.play(id, { fade });
  }

  sfx(name: string) {
    if (!this.started) return;
    this.engine.sfx(name);
  }

  setVolume(v: number) {
    this.volume = v;
    Howler.volume(this.muted ? 0 : v);
    this.engine.setVolume(v);
  }

  setMuted(m: boolean) {
    this.muted = m;
    Howler.volume(m ? 0 : this.volume);
    this.engine.setMuted(m);
  }

  /** Tab hidden — rest the audio; visible again — resume seamlessly. */
  handleVisibility(hidden: boolean) {
    if (hidden) {
      this.engine.suspend();
      try {
        Howler.mute(true);
      } catch {
        /* noop */
      }
    } else {
      this.engine.resume();
      try {
        Howler.mute(this.muted);
      } catch {
        /* noop */
      }
    }
  }
}

export const audio = new AudioManager();
