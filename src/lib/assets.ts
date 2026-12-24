"use client";

/**
 * Asset manifest + preloader.
 * The preloader resolves when every key visual is decoded, so the
 * loading screen reflects real progress and nothing pops in late.
 */

export interface AssetDef {
  key: string;
  src: string;
  /** rough relative weight for the progress bar */
  weight: number;
}

export const ART = {
  intro: "/art/bg-intro.jpg",
  room: "/art/bg-room.jpg",
  aurora: "/art/bg-aurora.jpg",
  finale: "/art/bg-finale.jpg",
  kartik: "/art/char-kartik.webp",
  venla: "/art/char-venla.webp",
  duo: "/art/char-duo.webp",
} as const;

export const MANIFEST: AssetDef[] = [
  { key: "intro", src: ART.intro, weight: 3 },
  { key: "room", src: ART.room, weight: 3 },
  { key: "aurora", src: ART.aurora, weight: 3 },
  { key: "finale", src: ART.finale, weight: 3 },
  { key: "kartik", src: ART.kartik, weight: 2 },
  { key: "venla", src: ART.venla, weight: 2 },
  { key: "duo", src: ART.duo, weight: 2 },
];

/** Preload images, calling onProgress with a 0..1 fraction. */
export function preloadAssets(onProgress: (p: number) => void): Promise<void> {
  const total = MANIFEST.reduce((a, b) => a + b.weight, 0);
  let done = 0;
  return new Promise((resolve) => {
    let settled = 0;
    const settle = () => {
      settled += 1;
      if (settled >= MANIFEST.length) resolve();
    };
    for (const asset of MANIFEST) {
      const img = new Image();
      const finish = () => {
        done += asset.weight;
        onProgress(Math.min(done / total, 1));
        settle();
      };
      img.onload = finish;
      img.onerror = finish; // a failed image must not wedge the night
      img.src = asset.src;
    }
    // absolute safety net
    setTimeout(() => resolve(), 20000);
  });
}
