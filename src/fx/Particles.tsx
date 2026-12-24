"use client";

import { useEffect, useRef } from "react";
import { mulberry32, range } from "@/lib/random";

export type ParticleKind = "dust" | "snow" | "fireflies" | "petals";

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
  rot: number;
  vrot: number;
  hue: number;
}

interface ParticlesProps {
  kind: ParticleKind;
  count?: number;
  /** petals: false stops spawning and lets the burst fade away */
  active?: boolean;
  className?: string;
}

const CONFIG: Record<
  ParticleKind,
  { count: number; speed: number; alpha: number }
> = {
  dust: { count: 90, speed: 0.35, alpha: 0.5 },
  snow: { count: 110, speed: 1.1, alpha: 0.75 },
  fireflies: { count: 34, speed: 0.5, alpha: 0.9 },
  petals: { count: 140, speed: 2.4, alpha: 0.95 },
};

/**
 * Canvas particle layer — dust motes, snow, fireflies, celebration petals.
 * All randomness is seeded (React purity), all work happens in one rAF loop,
 * fully cleaned up on unmount.
 */
export default function Particles({
  kind,
  count,
  active = true,
  className,
}: ParticlesProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const activeRef = useRef(active);
  useEffect(() => {
    activeRef.current = active;
  }, [active]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const cfg = CONFIG[kind];
    const n = count ?? cfg.count;
    let width = 0;
    let height = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rng = mulberry32(
      kind === "dust" ? 1917 : kind === "snow" ? 2412 : kind === "fireflies" ? 3313 : 4207,
    );

    const make = (initial: boolean): Particle => {
      const base = {
        x: range(rng, 0, 1),
        y: initial ? range(rng, 0, 1) : kind === "petals" ? -0.08 : range(rng, 0, 1),
        size: 0,
        alpha: range(rng, 0.35, 1),
        phase: range(rng, 0, Math.PI * 2),
        rot: range(rng, 0, Math.PI * 2),
        vrot: range(rng, -1.2, 1.2),
        hue: rng(),
        vx: 0,
        vy: 0,
      };
      switch (kind) {
        case "dust":
          base.size = range(rng, 1.2, 3.2);
          base.vx = range(rng, -0.12, 0.12);
          base.vy = range(rng, -0.28, -0.08);
          break;
        case "snow":
          base.size = range(rng, 1.4, 3.6);
          base.vx = range(rng, -0.18, 0.18);
          base.vy = range(rng, 0.5, 1.3);
          break;
        case "fireflies":
          base.size = range(rng, 1.6, 3.4);
          base.vx = range(rng, -0.3, 0.3);
          base.vy = range(rng, -0.22, 0.22);
          break;
        case "petals":
          base.size = range(rng, 4, 9);
          base.vx = range(rng, -0.5, 0.5);
          base.vy = range(rng, 1.6, 3.2);
          break;
      }
      return base;
    };

    let particles: Particle[] = Array.from({ length: n }, () => make(true));

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(rect.width, 1);
      height = Math.max(rect.height, 1);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    let raf = 0;
    let t = 0;
    let last = performance.now();
    let spawnBudget = 0;

    const drawParticle = (p: Particle) => {
      const px = p.x * width;
      const py = p.y * height;
      switch (kind) {
        case "dust": {
          const twinkle = 0.55 + 0.45 * Math.sin(t * 1.7 + p.phase);
          ctx.globalAlpha = p.alpha * twinkle * 0.55;
          ctx.fillStyle = "rgba(242, 196, 130, 1)";
          ctx.beginPath();
          ctx.arc(px, py, p.size, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        case "snow": {
          ctx.globalAlpha = p.alpha * 0.7;
          ctx.fillStyle = "rgba(216, 226, 240, 1)";
          ctx.beginPath();
          ctx.arc(px, py, p.size, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        case "fireflies": {
          const blink = Math.max(0, Math.sin(t * 2.1 + p.phase));
          const a = blink * blink * p.alpha;
          if (a <= 0.02) break;
          ctx.globalAlpha = a;
          const g = ctx.createRadialGradient(px, py, 0, px, py, p.size * 3.2);
          g.addColorStop(0, "rgba(226, 193, 132, 0.95)");
          g.addColorStop(0.4, "rgba(201, 164, 92, 0.5)");
          g.addColorStop(1, "rgba(201, 164, 92, 0)");
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(px, py, p.size * 3.2, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        case "petals": {
          const colors = [
            "#7a1f2b",
            "#b76e79",
            "#c9a45c",
            "#d8a1a6",
            "#4a0e1e",
          ];
          ctx.globalAlpha = p.alpha * 0.9;
          ctx.fillStyle = colors[Math.floor(p.hue * colors.length)];
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(p.rot);
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size, p.size * 0.55, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
          break;
        }
      }
    };

    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      t += dt;
      ctx.clearRect(0, 0, width, height);

      // petals: a burst — keep spawning while active, let existing ones fall out
      if (kind === "petals") {
        if (activeRef.current) {
          spawnBudget += dt * 90;
          while (spawnBudget > 1 && particles.length < n) {
            spawnBudget -= 1;
            particles.push(make(false));
          }
        } else if (particles.length === 0) {
          raf = requestAnimationFrame(tick);
          return;
        }
        particles = particles.filter((p) => p.y < 1.1);
      }

      for (const p of particles) {
        switch (kind) {
          case "dust":
            p.x += (p.vx + Math.sin(t * 0.6 + p.phase) * 0.05) * dt * cfg.speed;
            p.y += p.vy * dt * cfg.speed;
            if (p.y < -0.05) p.y = 1.05;
            if (p.x < -0.05) p.x = 1.05;
            if (p.x > 1.05) p.x = -0.05;
            break;
          case "snow":
            p.x += (p.vx + Math.sin(t * 0.9 + p.phase) * 0.14) * dt * cfg.speed;
            p.y += p.vy * dt * cfg.speed;
            if (p.y > 1.05) {
              p.y = -0.05;
              p.x = rng();
            }
            break;
          case "fireflies":
            p.vx += Math.sin(t * 0.7 + p.phase * 2) * 0.05 * dt;
            p.vy += Math.cos(t * 0.6 + p.phase) * 0.05 * dt;
            p.vx = Math.max(-0.4, Math.min(0.4, p.vx));
            p.vy = Math.max(-0.3, Math.min(0.3, p.vy));
            p.x += p.vx * dt * cfg.speed;
            p.y += p.vy * dt * cfg.speed;
            if (p.x < 0) p.x = 1;
            if (p.x > 1) p.x = 0;
            if (p.y < 0) p.y = 1;
            if (p.y > 1) p.y = 0;
            break;
          case "petals":
            p.x += (p.vx + Math.sin(t * 1.4 + p.phase) * 0.4) * dt * 0.6;
            p.y += p.vy * dt * cfg.speed * 0.35;
            p.rot += p.vrot * dt;
            break;
        }
        drawParticle(p);
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [kind, count]);

  return (
    <canvas
      ref={canvasRef}
      className={className ?? "pointer-events-none absolute inset-0 h-full w-full"}
      aria-hidden
    />
  );
}
