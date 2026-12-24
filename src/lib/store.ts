"use client";

import { create } from "zustand";

/** The five acts of the night, in order. */
export type Stage = "intro" | "room" | "wish" | "cake" | "proposal" | "finale";

export const stageOrder: Stage[] = [
  "intro",
  "room",
  "wish",
  "cake",
  "proposal",
  "finale",
];

export type ProposalAnswer = "yes" | "thinking" | "no" | null;

interface ExperienceState {
  /** current act */
  stage: Stage;
  /** true while the veil is mid-transition */
  transitioning: boolean;
  /** wish act — indices of candles that are out */
  outFlames: number[];
  candleTotal: number;
  /** cake act */
  cakeCut: boolean;
  /** proposal act */
  proposalAnswered: ProposalAnswer;
  /** ui */
  muted: boolean;
  volume: number;
  /** loading */
  assetsReady: boolean;

  setStage: (stage: Stage) => void;
  setTransitioning: (v: boolean) => void;
  extinguishFlame: (i: number) => void;
  blowAll: () => void;
  resetCandles: () => void;
  cutCake: () => void;
  answerProposal: (a: ProposalAnswer) => void;
  setMuted: (v: boolean) => void;
  setVolume: (v: number) => void;
  setAssetsReady: (v: boolean) => void;
}

export const useExperience = create<ExperienceState>((set) => ({
  stage: "intro",
  transitioning: false,
  outFlames: [],
  candleTotal: 5,
  cakeCut: false,
  proposalAnswered: null,
  muted: false,
  volume: 0.75,
  assetsReady: false,

  setStage: (stage) => set({ stage }),
  setTransitioning: (transitioning) => set({ transitioning }),
  extinguishFlame: (i) =>
    set((s) =>
      s.outFlames.includes(i)
        ? s
        : { outFlames: [...s.outFlames, i] },
    ),
  blowAll: () =>
    set((s) => ({
      outFlames: Array.from({ length: s.candleTotal }, (_, i) => i),
    })),
  resetCandles: () => set({ outFlames: [], cakeCut: false, proposalAnswered: null }),
  cutCake: () => set({ cakeCut: true }),
  answerProposal: (proposalAnswered) => set({ proposalAnswered }),
  setMuted: (muted) => set({ muted }),
  setVolume: (volume) => set({ volume }),
  setAssetsReady: (assetsReady) => set({ assetsReady }),
}));

/** All candles out? */
export const useAllCandlesOut = () => {
  const out = useExperience((s) => s.outFlames);
  const total = useExperience((s) => s.candleTotal);
  return total > 0 && out.length >= total;
};
