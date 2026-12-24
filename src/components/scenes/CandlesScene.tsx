"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { Atmosphere } from "@/components/Atmosphere";
import { Medallion } from "@/components/Medallion";
import {
  cakeBand,
  candles,
  flamePositions,
} from "@/content/content";

const TOTAL = flamePositions.length;

type Stage = "wish" | "breath" | "cut" | "sliced";

interface CandlesSceneProps {
  onDone: () => void;
}

export function CandlesScene({ onDone }: CandlesSceneProps) {
  const [out, setOut] = useState<boolean[]>(() =>
    Array.from({ length: TOTAL }, () => false),
  );
  const [stage, setStage] = useState<Stage>("wish");
  const timersRef = useRef<number[]>([]);

  const extinguish = useCallback((i: number) => {
    setOut((prev) => {
      if (prev[i]) return prev;
      const next = [...prev];
      next[i] = true;
      return next;
    });
  }, []);

  const blowAll = useCallback(() => {
    flamePositions.forEach((_, i) => {
      const t = window.setTimeout(() => extinguish(i), i * 45);
      timersRef.current.push(t);
    });
  }, [extinguish]);

  const allOut = out.every(Boolean);

  useEffect(() => {
    if (stage !== "wish" || !allOut) return;
    const t = window.setTimeout(() => setStage("breath"), 850);
    timersRef.current.push(t);
    return () => window.clearTimeout(t);
  }, [allOut, stage]);

  useEffect(() => {
    if (stage !== "breath") return;
    const t = window.setTimeout(() => setStage("cut"), 1900);
    timersRef.current.push(t);
    return () => window.clearTimeout(t);
  }, [stage]);

  useEffect(() => {
    if (stage !== "sliced") return;
    const t = window.setTimeout(onDone, 1300);
    timersRef.current.push(t);
    return () => window.clearTimeout(t);
  }, [stage, onDone]);

  useEffect(() => {
    const timers = timersRef.current;
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, []);

  /* ----- knife drag across the cake ----- */

  const bandRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);
  const progressRef = useRef(0);
  const [knifeX, setKnifeX] = useState(0);
  const [progress, setProgress] = useState(0);

  const updateKnife = useCallback((clientX: number) => {
    const el = bandRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = Math.min(Math.max(((clientX - rect.left) / rect.width) * 100, 0), 100);
    progressRef.current = Math.max(progressRef.current, x);
    setKnifeX(x);
    setProgress(progressRef.current);
  }, []);

  const onBandDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (stage !== "cut") return;
      draggingRef.current = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      updateKnife(e.clientX);
    },
    [stage, updateKnife],
  );

  const onBandMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!draggingRef.current || stage !== "cut") return;
      updateKnife(e.clientX);
    },
    [stage, updateKnife],
  );

  const onBandUp = useCallback(() => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    if (progressRef.current >= 92 && stage === "cut") {
      setStage("sliced");
    }
  }, [stage]);

  const showFlames = stage === "wish" || stage === "breath";
  const sceneDim = stage !== "wish";

  return (
    <section className="absolute inset-0 h-full w-full select-none">
      <Image
        src="/art/chapter-1-parlor.jpg"
        alt="Painterly gothic parlor at night with a dark chocolate cake topped with nineteen glowing candles"
        fill
        priority
        sizes="100vw"
        className="object-cover object-center"
      />
      <Atmosphere variant="parlor" />

      {/* room dims as the candles go out */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 z-[2] transition-opacity duration-1000"
        style={{ opacity: sceneDim ? (stage === "sliced" ? 0.25 : 0.45) : 0, background: "#05070d" }}
      />

      {/* the nineteen flames */}
      {showFlames ? (
        <div className="absolute inset-0 z-10">
          {flamePositions.map((f, i) => (
            <button
              key={i}
              type="button"
              aria-label={`Candle ${i + 1}`}
              onClick={() => extinguish(i)}
              className={`absolute flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center p-1 focus:outline-none focus-visible:ring-1 focus-visible:ring-gold/70 ${
                out[i] ? "pointer-events-none" : ""
              }`}
              style={{ left: `${f.x}%`, top: `${f.y}%` }}
            >
              {!out[i] ? (
                <>
                  <span aria-hidden className="flame-halo absolute inset-0" />
                  <span aria-hidden className="flame" />
                </>
              ) : (
                <>
                  <span aria-hidden className="damp absolute inset-0" />
                  <span aria-hidden className="smoke" />
                </>
              )}
            </button>
          ))}
        </div>
      ) : null}

      {/* the knife pass */}
      {stage === "cut" || stage === "sliced" ? (
        <div
          ref={bandRef}
          role="slider"
          aria-label="Cake cutting band — drag the knife across"
          aria-valuenow={Math.round(progress)}
          aria-valuemin={0}
          aria-valuemax={100}
          className="absolute z-20 cursor-grab touch-none active:cursor-grabbing"
          style={{
            left: `${cakeBand.left}%`,
            width: `${cakeBand.width}%`,
            top: `${cakeBand.top}%`,
            height: `${cakeBand.height}%`,
          }}
          onPointerDown={onBandDown}
          onPointerMove={onBandMove}
          onPointerUp={onBandUp}
          onPointerCancel={onBandUp}
        >
          {/* faint guide */}
          <div
            aria-hidden
            className="absolute left-0 right-0 top-1/2 h-px -translate-y-1/2 bg-gold/25"
          />
          {stage === "sliced" ? (
            <div aria-hidden className="slice-line" />
          ) : (
            <div
              aria-hidden
              className="absolute top-1/2 -translate-y-1/2"
              style={{ left: `${knifeX}%` }}
            >
              <div className="h-px w-0 bg-goldpale shadow-[0_0_10px_rgba(245,208,138,0.9)]" />
              <svg
                width="46"
                height="18"
                viewBox="0 0 46 18"
                className="absolute -left-6 -top-16 drop-shadow-[0_3px_8px_rgba(0,0,0,0.85)]"
              >
                <path d="M2 12 Q2 8 8 8 L34 8 Q40 8 44 4 L44 10 Q40 13 34 13 L10 13 Q6 13 4 15 Z" fill="#cfd6df" />
                <path d="M2 12 Q2 8 8 8 L34 8 Q40 8 44 4" fill="none" stroke="#f0f3f7" strokeWidth="1" />
                <rect x="0" y="9" width="9" height="5" rx="1.5" fill="#4a2e12" />
              </svg>
            </div>
          )}
        </div>
      ) : null}

      {/* lower-third narrative */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30 flex w-full flex-col items-center justify-end px-6 pb-10 text-center sm:pb-14">
        <div className="mx-auto flex max-w-2xl flex-col items-center">
          {stage === "wish" || stage === "breath" ? (
            <>
              <p className="font-sans mb-2.5 text-[11px] font-medium uppercase tracking-[0.28em] text-gold sm:text-xs">
                {stage === "wish" ? candles.kicker : candles.afterWish}
              </p>
              <h1 className="font-serif mb-2.5 text-4xl font-normal tracking-tight text-[#f7f3eb] drop-dark sm:text-5xl md:text-6xl">
                {candles.title}
              </h1>
              <p className="font-whisper mb-6 text-sm italic tracking-wide text-[#dcd5c9]/90 sm:text-base">
                {candles.subtitle}
              </p>
              {stage === "wish" ? (
                <>
                  <div
                    role="group"
                    aria-label="Nineteen candle flame markers"
                    className="mb-7 flex items-center justify-center gap-2 sm:gap-2.5"
                  >
                    {flamePositions.map((_, i) => (
                      <button
                        key={i}
                        type="button"
                        aria-label={`Candle ${i + 1}${out[i] ? " extinguished" : ""}`}
                        onClick={() => extinguish(i)}
                        className={`candle-dot h-2 w-2 rounded-full bg-gold ${
                          out[i] ? "extinguished" : "cursor-pointer"
                        }`}
                      />
                    ))}
                  </div>
                  <div className="pointer-events-auto">
                    <Medallion
                      label={candles.blowLabel}
                      onClick={blowAll}
                      ariaLabel="Blow all the candles out"
                    />
                  </div>
                </>
              ) : null}
            </>
          ) : (
            <>
              <p className="font-sans mb-2.5 text-[11px] font-medium uppercase tracking-[0.28em] text-gold sm:text-xs">
                {candles.cutKicker}
              </p>
              <h1 className="font-serif mb-2.5 text-4xl font-normal tracking-tight text-[#f7f3eb] drop-dark sm:text-5xl md:text-6xl">
                {stage === "sliced" ? candles.afterWish : candles.cutTitle}
              </h1>
              <p className="font-whisper mb-4 text-sm italic tracking-wide text-[#dcd5c9]/90 sm:text-base">
                {stage === "sliced" ? "" : candles.cutSubtitle}
              </p>
              {stage === "cut" ? (
                <p className="hint-pulse font-sans text-[10px] uppercase tracking-[0.3em] text-goldpale/90">
                  {candles.hintDrag}
                </p>
              ) : null}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
