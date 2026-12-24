/**
 * Deterministic PRNG (mulberry32).
 * React purity rule: never call Math.random() during render —
 * seed a generator once per component instance with useMemo instead.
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

/** Handy range helper built on any rng. */
export function range(rng: () => number, min: number, max: number): number {
  return min + rng() * (max - min);
}
