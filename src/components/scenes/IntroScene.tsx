"use client";

import Image from "next/image";
import { Atmosphere } from "@/components/Atmosphere";
import { Medallion } from "@/components/Medallion";
import { experience } from "@/content/content";
import { mulberry32, range } from "@/lib/rng";

const EMBER_SEED = 1901;
const embers = (() => {
  const rnd = mulberry32(EMBER_SEED);
  return Array.from({ length: 9 }, (_, i) => ({
    id: i,
    left: range(rnd, 8, 92),
    bottom: range(rnd, 2, 30),
    duration: range(rnd, 4.5, 8.5),
    delay: range(rnd, 0, 6),
  }));
})();

interface IntroSceneProps {
  onStart: () => void;
}

export function IntroScene({ onStart }: IntroSceneProps) {
  return (
    <section className="absolute inset-0 h-full w-full select-none">
      <Image
        src="/art/chapter-0-gate.png"
        alt="Ornate wrought-iron gate ajar under a luminous full moon, burgundy roses and warm candle lanterns"
        fill
        priority
        sizes="100vw"
        className="object-cover object-center"
      />
      <Atmosphere variant="gate" />

      {/* rising embers near the lanterns */}
      <div aria-hidden className="absolute inset-0 z-[2] overflow-hidden">
        {embers.map((e) => (
          <span
            key={e.id}
            className="ember"
            style={{
              left: `${e.left}%`,
              bottom: `${e.bottom}%`,
              animationDuration: `${e.duration}s`,
              animationDelay: `${e.delay}s`,
            }}
          />
        ))}
      </div>

      <div className="relative z-10 flex h-full w-full flex-col items-center justify-end px-6 pb-12 text-center sm:pb-14">
        <div className="flex max-w-3xl flex-col items-center">
          <p className="font-whisper text-xs font-medium uppercase tracking-[0.38em] text-gold drop-dark sm:text-sm">
            {experience.kicker}
          </p>
          <h1 className="fade-up mt-3 font-serif text-4xl font-normal tracking-wide text-ivory text-glow sm:text-5xl md:text-6xl">
            {experience.title}
          </h1>
          <p className="fade-up-slow mt-3 font-whisper text-lg italic tracking-wide text-ivory/80 drop-dark sm:text-xl">
            {experience.whisper}
          </p>
          <p className="font-sans mt-2 text-[10px] uppercase tracking-[0.3em] text-ivory/45">
            {experience.soundHint}
          </p>
          <div className="fade-up mt-7" style={{ animationDelay: "0.55s" }}>
            <Medallion
              label={experience.enter}
              onClick={onStart}
              ariaLabel="Step inside"
              pulse
            />
          </div>
        </div>
      </div>
    </section>
  );
}
