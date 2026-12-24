"use client";

import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import { Atmosphere } from "@/components/Atmosphere";
import { Medallion } from "@/components/Medallion";
import { hall } from "@/content/content";
import { HallWalk } from "./HallWalk";

interface HallSceneProps {
  onArrive: () => void;
}

export function HallScene({ onArrive }: HallSceneProps) {
  const [walking, setWalking] = useState(false);
  const [hintVisible, setHintVisible] = useState(true);

  const begin = useCallback(() => {
    setWalking(true);
    setHintVisible(true);
  }, []);

  useEffect(() => {
    if (!walking) return;
    const t = window.setTimeout(() => setHintVisible(false), 4200);
    return () => window.clearTimeout(t);
  }, [walking]);

  if (!walking) {
    return (
      <section className="absolute inset-0 h-full w-full select-none">
        <Image
          src="/art/chapter-3-corridor.jpg"
          alt="Painterly gothic palace corridor at night with moonlit arched windows, burgundy carpet runner and ornate gold portrait frames"
          fill
          priority
          sizes="100vw"
          className="object-cover object-center"
        />
        <Atmosphere variant="gate" />
        <div className="absolute inset-x-0 bottom-0 z-10 flex flex-col items-center px-6 pb-12 text-center md:pb-16">
          <p className="font-sans mb-3 text-xs font-medium uppercase tracking-[0.35em] text-gold md:text-sm">
            {hall.kicker}
          </p>
          <h1 className="font-serif mb-3 text-4xl font-normal tracking-wide leading-tight text-[#f8f6f0] text-glow sm:text-5xl md:text-6xl">
            {hall.title}
          </h1>
          <p className="font-whisper mb-7 text-base italic tracking-wide text-slate-300/80 md:text-lg">
            {hall.subtitle}
          </p>
          <Medallion
            label={hall.beginLabel}
            onClick={begin}
            ariaLabel="Begin the walk"
          />
        </div>
      </section>
    );
  }

  return (
    <section className="absolute inset-0 h-full w-full select-none">
      <HallWalk onArrive={onArrive} />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 z-10"
        style={{
          background:
            "radial-gradient(ellipse at center, transparent 55%, rgba(5, 7, 13, 0.55) 100%)",
        }}
      />
      {hintVisible ? (
        <p className="hint-pulse font-sans pointer-events-none absolute inset-x-0 top-6 z-20 text-center text-[11px] uppercase tracking-[0.3em] text-goldpale/90">
          {hall.hint}
        </p>
      ) : null}
    </section>
  );
}
