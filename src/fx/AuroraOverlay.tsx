"use client";

import { useEffect, useRef } from "react";
import { mulberry32 } from "@/lib/random";

/**
 * Animated aurora borealis — soft flowing ribbons, teal and muted rose,
 * drawn on a low-resolution canvas and blurred + screen-blended by CSS.
 * Purely additive over the painted background; seeded, disposed cleanly.
 */
export default function AuroraOverlay({ className }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const W = 480;
    const H = 270;
    canvas.width = W;
    canvas.height = H;

    const rng = mulberry32(8301);

    interface Ribbon {
      baseY: number;
      amp: number;
      freq: number;
      speed: number;
      phase: number;
      colorTop: string;
      colorBottom: string;
      height: number;
      sway: number;
    }

    const ribbons: Ribbon[] = [
      {
        baseY: 62 + rng() * 14,
        amp: 16,
        freq: 2.2,
        speed: 0.055,
        phase: rng() * 10,
        colorTop: "rgba(120, 235, 195, 0.30)",
        colorBottom: "rgba(70, 160, 130, 0.05)",
        height: 120,
        sway: 26,
      },
      {
        baseY: 84 + rng() * 12,
        amp: 20,
        freq: 1.6,
        speed: 0.038,
        phase: rng() * 10,
        colorTop: "rgba(216, 161, 166, 0.22)",
        colorBottom: "rgba(150, 90, 110, 0.04)",
        height: 96,
        sway: 34,
      },
      {
        baseY: 48 + rng() * 10,
        amp: 12,
        freq: 3.1,
        speed: 0.07,
        phase: rng() * 10,
        colorTop: "rgba(226, 193, 132, 0.14)",
        colorBottom: "rgba(160, 130, 80, 0.03)",
        height: 70,
        sway: 20,
      },
    ];

    let raf = 0;
    let t = 0;
    let last = performance.now();

    const drawRibbon = (rb: Ribbon) => {
      const grad = ctx.createLinearGradient(0, 0, 0, rb.height);
      grad.addColorStop(0, rb.colorTop);
      grad.addColorStop(1, rb.colorBottom);

      for (let x = 0; x <= W; x += 3) {
        const u = x / W;
        const y =
          rb.baseY +
          Math.sin(u * Math.PI * rb.freq + t * rb.speed * 10 + rb.phase) * rb.amp +
          Math.sin(u * Math.PI * rb.freq * 2.3 + t * rb.speed * 6) * (rb.amp * 0.35) +
          Math.sin(t * rb.speed * 3) * (rb.sway * 0.3);
        const h = rb.height * (0.7 + 0.3 * Math.sin(u * 7 + t * rb.speed * 4 + rb.phase));
        ctx.fillStyle = grad;
        ctx.fillRect(x, y, 3, h);
      }
    };

    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      t += dt;
      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = "lighter";
      for (const rb of ribbons) drawRibbon(rb);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className={
        className ??
        "pointer-events-none absolute inset-0 h-full w-full opacity-80 mix-blend-screen blur-[10px]"
      }
    />
  );
}
