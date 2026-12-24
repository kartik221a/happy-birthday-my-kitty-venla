import * as THREE from "three";
import { useEffect, useMemo, useState } from "react";

/** Deterministic PRNG so procedural art looks the same on every visit. */
export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** FNV-1a hash — maps a string (e.g. a React useId) to a uint32 seed. */
export function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Draw with canvas 2D into a texture. */
export function makeCanvasTexture(
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  repeat?: [number, number]
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  draw(ctx, width, height);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat[0], repeat[1]);
  }
  return tex;
}

/** Rasterise an SVG string into a texture (async image decode). */
export function svgToTexture(
  svg: string,
  width: number,
  height: number,
  onDone: (tex: THREE.CanvasTexture) => void
): () => void {
  const img = new Image();
  let tex: THREE.CanvasTexture | null = null;
  img.onload = () => {
    try {
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d")!;
      ctx.drawImage(img, 0, 0, width, height);
      tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      onDone(tex);
    } catch (e) {
      console.error("[svg] draw failed", e);
    }
  };
  img.onerror = (e) => console.error("[svg] image error", width, height, e);
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  return () => {
    tex?.dispose();
  };
}

/** React hook: rasterise an SVG string into a texture. */
export function useSvgTexture(
  svg: string,
  width = 512,
  height = 512
): THREE.CanvasTexture | null {
  const [tex, setTex] = useState<THREE.CanvasTexture | null>(null);
  useEffect(() => {
    let cancelled = false;
    const cleanup = svgToTexture(svg, width, height, (t) => {
      if (!cancelled) setTex(t);
      else t.dispose();
    });
    return () => {
      cancelled = true;
      cleanup();
    };
  }, [svg, width, height]);
  return tex;
}

/** React hook: build a canvas-drawn texture once. */
export function useCanvasTexture(
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  repeat?: [number, number]
): THREE.CanvasTexture {
  const tex = useMemo(
    () => makeCanvasTexture(width, height, draw, repeat),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );
  useEffect(() => () => tex.dispose(), [tex]);
  return tex;
}

/** Encode an SVG string as a data URI (for <img> fallbacks in the DOM). */
export function svgDataUri(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
