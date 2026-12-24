/**
 * Deterministic pseudo-random helpers.
 * Rendering must stay pure (SSR/hydration safety) — so any
 * randomness used during render comes from a fixed seed.
 */

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function range(rnd: () => number, min: number, max: number): number {
  return min + rnd() * (max - min);
}
