"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { experience, railLabels } from "@/content/content";
import { audio } from "@/lib/audio";
import type { TrackId } from "@/content/content";

const HallScene = dynamic(
  () => import("./scenes/HallScene").then((m) => ({ default: m.HallScene })),
  { ssr: false, loading: () => <div className="absolute inset-0 bg-[#05070d]" /> },
);

import { IntroScene } from "./scenes/IntroScene";
import { CandlesScene } from "./scenes/CandlesScene";
import { ChaosScene } from "./scenes/ChaosScene";
import { ProposalScene } from "./scenes/ProposalScene";
import { FinaleScene } from "./scenes/FinaleScene";

const ART_TO_PRELOAD = [
  "/art/chapter-0-gate.png",
  "/art/chapter-1-parlor.jpg",
  "/art/chapter-2-feed.jpg",
  "/art/chapter-2-smear.jpg",
  "/art/chapter-3-corridor.jpg",
  "/art/chapter-4-garden.jpg",
  "/art/chapter-5-aurora.jpg",
];

const AUDIO_SLOTS: TrackId[] = [
  "intro",
  "candles",
  "chaos",
  "hall",
  "question",
  "finale",
];

const TOTAL_CHAPTERS = 6;

export function Experience() {
  const [chapter, setChapter] = useState(0);
  const [veiled, setVeiled] = useState(true);
  const [fading, setFading] = useState(false);
  const [muted, setMuted] = useState(false);
  const timersRef = useRef<number[]>([]);
  const transitionRef = useRef(false);

  /* preload every illustration up front — all Stitch art is local */
  useEffect(() => {
    let done = 0;
    let settled = false;
    const settle = () => {
      if (settled) return;
      settled = true;
      setVeiled(false);
    };
    const safety = window.setTimeout(settle, 3800);
    timersRef.current.push(safety);
    ART_TO_PRELOAD.slice(0, 2).forEach((src) => {
      const img = new window.Image();
      img.onload = () => {
        done += 1;
        if (done >= 2) settle();
      };
      img.onerror = () => {
        done += 1;
        if (done >= 2) settle();
      };
      img.src = src;
    });
    ART_TO_PRELOAD.slice(2).forEach((src) => {
      const img = new window.Image();
      img.src = src;
    });
    return () => window.clearTimeout(safety);
  }, []);

  useEffect(() => {
    const timers = timersRef.current;
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, []);

  const goTo = useCallback(
    (next: number) => {
      if (transitionRef.current) return;
      transitionRef.current = true;
      setFading(true);
      const t1 = window.setTimeout(() => {
        setChapter(Math.max(0, Math.min(TOTAL_CHAPTERS - 1, next)));
        const t2 = window.setTimeout(() => {
          setFading(false);
          transitionRef.current = false;
        }, 140);
        timersRef.current.push(t2);
      }, 680);
      timersRef.current.push(t1);
    },
    [],
  );

  const advance = useCallback(() => goTo(chapter + 1), [chapter, goTo]);
  const restart = useCallback(() => goTo(0), [goTo]);

  const start = useCallback(() => {
    audio.start();
    setMuted(audio.isMuted);
    advance();
  }, [advance]);

  useEffect(() => {
    audio.setSlot(AUDIO_SLOTS[chapter]);
  }, [chapter]);

  const toggleMute = useCallback(() => {
    setMuted(audio.toggleMute());
  }, []);

  return (
    <main className="relative h-dvh w-screen overflow-hidden bg-midnight text-ivory">
      {/* active chapter */}
      <div className="absolute inset-0">
        {veiled ? (
          <div className="nocturne-backdrop absolute inset-0 flex items-center justify-center">
            <p className="font-whisper text-sm italic tracking-wide text-ivory/60">
              {experience.loading}…
            </p>
          </div>
        ) : chapter === 0 ? (
          <IntroScene onStart={start} />
        ) : chapter === 1 ? (
          <CandlesScene onDone={advance} />
        ) : chapter === 2 ? (
          <ChaosScene onDone={advance} />
        ) : chapter === 3 ? (
          <HallScene onArrive={advance} />
        ) : chapter === 4 ? (
          <ProposalScene onDone={advance} />
        ) : (
          <FinaleScene onRestart={restart} />
        )}
      </div>

      {/* chapter rail */}
      <nav
        aria-label="Chapters"
        className="absolute left-1/2 top-5 z-40 flex -translate-x-1/2 items-center gap-3"
      >
        {railLabels.map((label, i) => (
          <span
            key={label}
            title={label}
            aria-label={label}
            className={`rail-gem ${i === chapter ? "active" : i < chapter ? "done" : ""}`}
          />
        ))}
      </nav>

      {/* sound toggle */}
      {chapter > 0 ? (
        <button
          type="button"
          onClick={toggleMute}
          aria-pressed={muted}
          aria-label={muted ? "Unmute the night" : "Mute the night"}
          className="absolute right-5 top-5 z-40 rounded-full border border-gold/30 bg-midnight/50 p-2 text-goldpale/80 transition-colors duration-300 hover:border-gold/70 hover:text-goldpale"
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden
          >
            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
            {muted ? (
              <>
                <line x1="23" y1="9" x2="17" y2="15" />
                <line x1="17" y1="9" x2="23" y2="15" />
              </>
            ) : (
              <>
                <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
              </>
            )}
          </svg>
        </button>
      ) : null}

      {/* the fade between chapters */}
      <div
        aria-hidden
        className={`black-fade pointer-events-none fixed inset-0 z-50 ${
          fading ? "opacity-100" : "opacity-0"
        }`}
      />
    </main>
  );
}
