"use client";

import { create } from "zustand";
import { chapters } from "@/content/content";

export type Phase = "intro" | "room" | "memories" | "aurora";
export type MemoryRoomId = "corridor" | "gallery" | "library" | "keepsake";

export interface InspectData {
  title: string;
  caption?: string;
  body?: string;
  image?: string;
  fallbackArt?: string;
  meta?: string;
}

/**
 * Non-reactive mutable state shared between the DOM world and the WebGL
 * world without triggering React re-renders.
 */
export const motionState = {
  /** current x of the walking character in world units */
  charX: 0,
  /** requested walk target (null = idle) */
  walkTargetX: null as number | null,
  /** last camera shake energy, consumed by the camera rig */
  shake: 0,
};

interface ExperienceState {
  phase: Phase;
  transitioning: boolean;
  chapter: string | null;
  softFading: boolean;
  worldReady: boolean;
  audioUnlocked: boolean;
  muted: boolean;
  volume: number;
  mobile: boolean;

  candlesLit: boolean;
  candlesBlown: boolean;
  cakeCut: boolean;
  doorRevealed: boolean;

  activeMemoryRoom: MemoryRoomId;
  roomsVisited: MemoryRoomId[];

  inspect: InspectData | null;
  hoveredLabel: string | null;
  prompt: string | null;
  toast: { id: number; text: string } | null;
  flashAt: number | null;
  showFinal: boolean;

  setWorldReady: (v: boolean) => void;
  setMobile: (v: boolean) => void;
  setMuted: (v: boolean) => void;
  setVolume: (v: number) => void;
  unlockAudio: () => void;

  transitionTo: (phase: Phase, chapter?: string | null) => void;
  softTransition: (apply: () => void) => void;

  setPrompt: (p: string | null) => void;
  setHoveredLabel: (l: string | null) => void;
  showToast: (t: string) => void;
  clearToast: (id: number) => void;
  setInspect: (d: InspectData | null) => void;
  setFlash: () => void;

  blowCandles: () => void;
  cutCake: () => void;
  revealDoor: () => void;

  enterMemoryRoom: (id: MemoryRoomId) => void;
  returnToCorridor: () => void;

  beginFinal: () => void;
}

let toastId = 0;

export const useStore = create<ExperienceState>()((set, get) => ({
  phase: "intro",
  transitioning: false,
  chapter: null,
  softFading: false,
  worldReady: false,
  audioUnlocked: false,
  muted: false,
  volume: 0.8,
  mobile: false,

  candlesLit: true,
  candlesBlown: false,
  cakeCut: false,
  doorRevealed: false,

  activeMemoryRoom: "corridor",
  roomsVisited: [],

  inspect: null,
  hoveredLabel: null,
  prompt: null,
  toast: null,
  flashAt: null,
  showFinal: false,

  setWorldReady: (v) => set({ worldReady: v }),
  setMobile: (v) => set({ mobile: v }),
  setMuted: (v) => set({ muted: v }),
  setVolume: (v) => set({ volume: v }),
  unlockAudio: () => set({ audioUnlocked: true }),

  transitionTo: (phase, chapter = null) => {
    const s = get();
    if (s.transitioning || s.phase === phase) return;
    set({
      transitioning: true,
      chapter,
      hoveredLabel: null,
      inspect: null,
      prompt: null,
    });
    window.setTimeout(() => {
      motionState.walkTargetX = null;
      set({ phase, showFinal: false });
    }, 820);
    window.setTimeout(() => {
      set({ transitioning: false, chapter: null });
    }, 2750);
  },

  softTransition: (apply) => {
    const s = get();
    if (s.softFading || s.transitioning) return;
    set({ softFading: true, hoveredLabel: null });
    window.setTimeout(apply, 430);
    window.setTimeout(() => set({ softFading: false }), 900);
  },

  setPrompt: (p) => set({ prompt: p }),
  setHoveredLabel: (l) => set({ hoveredLabel: l }),

  showToast: (t) => set({ toast: { id: ++toastId, text: t } }),
  clearToast: (id) => {
    if (get().toast?.id === id) set({ toast: null });
  },

  setInspect: (d) => set({ inspect: d, hoveredLabel: null }),
  setFlash: () => set({ flashAt: Date.now() }),

  blowCandles: () => set({ candlesLit: false, candlesBlown: true }),
  cutCake: () => set({ cakeCut: true }),
  revealDoor: () => set({ doorRevealed: true }),

  enterMemoryRoom: (id) => {
    const s = get();
    if (s.activeMemoryRoom === id) return;
    if (id !== "corridor" && !s.roomsVisited.includes(id)) {
      set({ roomsVisited: [...s.roomsVisited, id] });
    }
    set({ activeMemoryRoom: id });
  },

  returnToCorridor: () => set({ activeMemoryRoom: "corridor" }),

  beginFinal: () => set({ showFinal: true }),
}));

/** Convenience helper for chapter labels. */
export const chapterLabel = (key: keyof typeof chapters) => chapters[key];
