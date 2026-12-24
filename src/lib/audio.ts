"use client";

import { Howl, Howler } from "howler";
import { sfx, tracks, type SfxId, type TrackId } from "@/content/content";
import { useExperience } from "@/lib/store";

/**
 * Audio director for the night.
 * - One music voice at a time, smooth crossfades between acts.
 * - Upcoming tracks are preloaded so nothing falls silent mid-scene.
 * - Missing/corrupt files fail quietly — the night continues.
 * - SFX fire once, at a polite volume.
 */
class AudioDirector {
  private current: { howl: Howl; id: TrackId } | null = null;
  private preloaded = new Map<TrackId, Howl>();
  private sfxCache = new Map<SfxId, Howl>();
  private unlocked = false;

  /** Must be called from inside the first user gesture (the Enter button). */
  unlock() {
    if (this.unlocked) return;
    this.unlocked = true;
    Howler.volume(0.75);
  }

  private makeHowl(track: TrackId): Howl {
    return new Howl({
      src: [tracks[track]],
      loop: true,
      volume: 0,
      html5: false,
      preload: true,
    });
  }

  private getHowl(track: TrackId): Howl {
    const existing = this.preloaded.get(track);
    if (existing) return existing;
    const howl = this.makeHowl(track);
    this.preloaded.set(track, howl);
    return howl;
  }

  /** Begin loading a track in the background (for pre-rolling the next act). */
  preload(track: TrackId) {
    if (!this.unlocked) return;
    const howl = this.getHowl(track);
    if (!howl.state()) howl.load();
  }

  /** Crossfade to a track. Same track → no-op. */
  play(track: TrackId, fade = 2400) {
    if (!this.unlocked) return;
    if (this.current?.id === track) return;
    const next = this.getHowl(track);
    if (!next.state()) next.load();

    const startWhenReady = () => {
      next.volume(0);
      next.play();
      next.fade(0, this.targetVolume(), fade);
      next.once("playerror", () => {
        /* placeholder missing or blocked — continue in silence */
      });

      const prev = this.current;
      this.current = { howl: next, id: track };
      if (prev) {
        const prevHowl = prev.howl;
        prevHowl.fade(prevHowl.volume(), 0, fade * 0.8);
        prevHowl.once("fade", () => {
          prevHowl.stop();
          prevHowl.unload();
          this.preloaded.delete(prev.id);
        });
      }
    };

    if (next.state() === "loaded") startWhenReady();
    else next.once("load", startWhenReady);
  }

  private targetVolume(): number {
    const { muted, volume } = useExperience.getState();
    return muted ? 0 : volume * 0.8;
  }

  /** Apply current mute/volume from the store to the live music voice. */
  applyVolumes() {
    const { muted, volume } = useExperience.getState();
    Howler.volume(volume);
    if (this.current) {
      this.current.howl.volume(muted ? 0 : volume * 0.8);
    }
  }

  sfx(id: SfxId, volume = 0.5) {
    if (!this.unlocked) return;
    let howl = this.sfxCache.get(id);
    if (!howl) {
      howl = new Howl({ src: [sfx[id]], volume, preload: true });
      this.sfxCache.set(id, howl);
    }
    howl.volume(volume);
    howl.play();
  }

  stopAll() {
    this.current?.howl.stop();
    this.current = null;
  }
}

export const audioDirector = new AudioDirector();

/** Keep the store (mute / volume slider) and Howler in sync. */
export function bindAudioToStore() {
  useExperience.subscribe((state, prev) => {
    if (state.muted !== prev.muted || state.volume !== prev.volume) {
      audioDirector.applyVolumes();
    }
  });
}
