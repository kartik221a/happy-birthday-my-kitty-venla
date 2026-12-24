"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { Atmosphere } from "@/components/Atmosphere";
import { finale } from "@/content/content";
import { mulberry32, range } from "@/lib/rng";

const SNOW_SEED = 601;
const FLAKE_COUNT = 150;

interface FinaleSceneProps {
  onRestart: () => void;
}

export function FinaleScene({ onRestart }: FinaleSceneProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [letterVisible, setLetterVisible] = useState(false);

  /* 3D-feeling snowfall, drawn on canvas with seeded flakes */
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const rnd = mulberry32(SNOW_SEED);

    interface Flake {
      x: number;
      y: number;
      r: number;
      depth: number;
      speed: number;
      sway: number;
      phase: number;
    }

    let flakes: Flake[] = [];
    const resize = () => {
      const w = canvas.clientWidth || window.innerWidth;
      const h = canvas.clientHeight || window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio, 2);
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      flakes = Array.from({ length: FLAKE_COUNT }, () => {
        const depth = rnd(); // 0 far · 1 near
        return {
          x: rnd() * w,
          y: rnd() * h,
          r: range(rnd, 0.7, 2.6) * (0.5 + depth),
          depth,
          speed: range(rnd, 22, 70) * (0.35 + depth),
          sway: range(rnd, 12, 34),
          phase: rnd() * Math.PI * 2,
        };
      });

      if (reduced) drawFrame(0);
    };

    const drawFrame = (t: number) => {
      const w = canvas.clientWidth || window.innerWidth;
      const h = canvas.clientHeight || window.innerHeight;
      ctx.clearRect(0, 0, w, h);
      for (const f of flakes) {
        ctx.beginPath();
        ctx.fillStyle = `rgba(226, 234, 248, ${0.35 + f.depth * 0.5})`;
        ctx.arc(f.x + Math.sin(t * 0.6 + f.phase) * f.sway * 0.16, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    resize();
    window.addEventListener("resize", resize);

    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const h = canvas.clientHeight || window.innerHeight;
      for (const f of flakes) {
        f.y += f.speed * dt;
        if (f.y - f.r > h) {
          f.y = -f.r * 2;
        }
      }
      drawFrame(last / 1000);
    };
    if (!reduced) raf = requestAnimationFrame(loop);

    const letterTimer = window.setTimeout(() => setLetterVisible(true), 2100);

    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(letterTimer);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <section className="absolute inset-0 h-full w-full select-none overflow-hidden">
      <Image
        src="/art/chapter-5-aurora.jpg"
        alt="Painterly gothic romantic night by a frozen lake in Finland under green and violet aurora borealis, with a bench and a lantern"
        fill
        priority
        sizes="100vw"
        className="object-cover object-center"
      />

      {/* snowfall */}
      <canvas
        ref={canvasRef}
        aria-hidden
        className="pointer-events-none absolute inset-0 z-[2] h-full w-full"
      />

      <Atmosphere variant="soft" />

      {/* lower-third typography (per Stitch finale) */}
      <section className="fade-up relative z-10 flex h-full w-full flex-col items-center justify-end px-6 pb-12 text-center md:pb-14">
        <p className="font-sans mb-3 text-[11px] font-medium uppercase tracking-[0.35em] text-gold md:text-xs">
          {finale.kicker}
        </p>
        <h1 className="font-serif mb-4 text-4xl font-normal tracking-wide text-white text-glow sm:text-5xl md:text-6xl">
          {finale.title}
        </h1>
        <p className="font-whisper mb-6 text-base italic tracking-wide text-slate-200/85 drop-dark sm:text-lg md:text-xl">
          {finale.dedication}
        </p>

        {/* the letter, after the sky has settled */}
        <div
          className={`ornate-card mb-7 max-w-md rounded-sm px-7 py-6 transition-all duration-1000 sm:px-9 ${
            letterVisible
              ? "translate-y-0 opacity-100"
              : "pointer-events-none translate-y-4 opacity-0"
          }`}
        >
          <p className="font-whisper mb-3 text-[10px] uppercase tracking-[0.3em] text-gold/85">
            {finale.letterTitle}
          </p>
          <p className="font-serif whitespace-pre-line text-left text-sm leading-relaxed text-ivory/90">
            {finale.letter}
          </p>
          <p className="font-whisper mt-4 text-right text-base italic text-goldpale/90">
            {finale.signature}
          </p>
        </div>

        <button type="button" onClick={onRestart} className="restart-link">
          {finale.restart}
        </button>
      </section>
    </section>
  );
}
