"use client";

import Image from "next/image";
import { useCallback, useRef, useState } from "react";
import { Atmosphere } from "@/components/Atmosphere";
import { Medallion } from "@/components/Medallion";
import { proposal } from "@/content/content";
import { mulberry32, range } from "@/lib/rng";

const SPARKLE_SEED = 1402;
const sparkles = (() => {
  const rnd = mulberry32(SPARKLE_SEED);
  return Array.from({ length: 18 }, (_, i) => {
    const angle = (i / 18) * Math.PI * 2 + range(rnd, -0.15, 0.15);
    const dist = range(rnd, 70, 150);
    return {
      id: i,
      dx: `${Math.cos(angle) * dist}px`,
      dy: `${Math.sin(angle) * dist}px`,
      delay: `${range(rnd, 0, 0.25)}s`,
    };
  });
})();

interface ProposalSceneProps {
  onDone: () => void;
}

export function ProposalScene({ onDone }: ProposalSceneProps) {
  const [answered, setAnswered] = useState(false);
  const [noPos, setNoPos] = useState<{ x: number; y: number } | null>(null);
  const [taunt, setTaunt] = useState<string | null>(null);
  const fleeCountRef = useRef(0);
  const sectionRef = useRef<HTMLElement>(null);
  const noRef = useRef<HTMLButtonElement>(null);

  /**
   * The shy "no". It never allows itself to be pressed — the instant
   * a cursor or finger reaches for it, it teleports somewhere else.
   * Forever. Coordinates are relative to the centered content column,
   * which is the button's positioning context.
   */
  const dodge = useCallback(() => {
    if (answered) return;
    const section = sectionRef.current;
    const btn = noRef.current;
    if (!section || !btn) return;

    if (!noPos) {
      const sRect = section.getBoundingClientRect();
      const bRect = btn.getBoundingClientRect();
      setNoPos({
        x: Math.min(
          Math.max((((bRect.left + bRect.width / 2) - sRect.left) / sRect.width) * 100, 6),
          94,
        ),
        y: Math.min(
          Math.max((((bRect.top + bRect.height / 2) - sRect.top) / sRect.height) * 100, 8),
          78,
        ),
      });
      fleeCountRef.current = 1;
      setTaunt(proposal.noTaunts[0]);
      return;
    }

    setNoPos({ x: 8 + Math.random() * 84, y: 12 + Math.random() * 62 });
    fleeCountRef.current += 1;
    setTaunt(proposal.noTaunts[fleeCountRef.current % proposal.noTaunts.length]);
  }, [answered, noPos]);

  const sayYes = useCallback(() => {
    setAnswered(true);
    setTaunt(null);
  }, []);

  return (
    <section className="absolute inset-0 h-full w-screen select-none overflow-hidden">
      <div className="absolute inset-0">
        <Image
          src="/art/chapter-4-garden.jpg"
          alt="Painterly dark romantic gothic garden at midnight, framed by deep burgundy velvet curtains"
          fill
          priority
          sizes="100vw"
          className="pointer-events-none object-cover object-center"
        />
        <Atmosphere variant="gate" />

        <section
          ref={sectionRef}
          className="relative z-10 mx-auto flex h-full w-full max-w-3xl flex-col items-center justify-center px-6 text-center"
        >
          <p className="font-display mb-6 text-xs uppercase tracking-[0.35em] text-gold drop-dark sm:text-sm">
            {proposal.kicker}
          </p>
          <p className="font-serif mb-9 max-w-[580px] text-base leading-relaxed text-ivory drop-dark sm:text-lg md:text-xl">
            {proposal.letter}
          </p>

          <div className="ornate-card relative mb-6 rounded-sm px-8 py-7 sm:px-14 sm:py-9">
            <span
              aria-hidden
              className="pointer-events-none absolute left-2 top-2 h-4 w-4 border-l border-t border-gold/80"
            />
            <span
              aria-hidden
              className="pointer-events-none absolute right-2 top-2 h-4 w-4 border-r border-t border-gold/80"
            />
            <span
              aria-hidden
              className="pointer-events-none absolute bottom-2 left-2 h-4 w-4 border-b border-l border-gold/80"
            />
            <span
              aria-hidden
              className="pointer-events-none absolute bottom-2 right-2 h-4 w-4 border-b border-r border-gold/80"
            />
            <h1
              className={`font-script text-5xl leading-snug tracking-wide text-ivory sm:text-6xl md:text-7xl ${
                answered
                  ? "drop-shadow-[0_2px_16px_rgba(245,208,138,0.55)]"
                  : "drop-shadow-[0_2px_14px_rgba(212,175,55,0.3)]"
              }`}
            >
              {proposal.question}
            </h1>
            {answered ? (
              <div aria-hidden className="absolute inset-0 overflow-visible">
                {sparkles.map((s) => (
                  <span
                    key={s.id}
                    className="sparkle"
                    style={
                      {
                        "--dx": s.dx,
                        "--dy": s.dy,
                        animationDelay: s.delay,
                      } as React.CSSProperties
                    }
                  />
                ))}
              </div>
            ) : null}
          </div>

          {!answered ? (
            <>
              <div className="flex items-center justify-center gap-8">
                <button
                  type="button"
                  onClick={sayYes}
                  className="medallion-btn font-display flex h-24 w-24 cursor-pointer items-center justify-center rounded-full text-lg font-bold uppercase tracking-[0.2em] text-midnight focus:outline-none focus:ring-2 focus:ring-gold/80 sm:h-28 sm:w-28 sm:text-xl"
                >
                  {proposal.yes}
                </button>
                {noPos ? (
                  <button
                    ref={noRef}
                    type="button"
                    tabIndex={-1}
                    onPointerEnter={dodge}
                    onPointerDown={dodge}
                    onFocus={dodge}
                    style={{
                      left: `${noPos.x}%`,
                      top: `${noPos.y}%`,
                      transform: "translate(-50%, -50%)",
                    }}
                    className="absolute rounded-full border border-ivory/15 px-3 py-1.5 font-serif text-xs lowercase text-ivory/35 transition-all duration-200"
                  >
                    {proposal.no}
                  </button>
                ) : (
                  <button
                    ref={noRef}
                    type="button"
                    tabIndex={-1}
                    onPointerEnter={dodge}
                    onPointerDown={dodge}
                    onFocus={dodge}
                    className="rounded-full border border-ivory/15 px-3 py-1.5 font-serif text-xs lowercase text-ivory/35 transition-all duration-200"
                  >
                    {proposal.no}
                  </button>
                )}
              </div>
              <p
                aria-live="polite"
                className={`font-whisper mt-5 h-5 text-sm italic text-ivory/45 transition-opacity duration-300 ${
                  taunt ? "opacity-100" : "opacity-0"
                }`}
              >
                {taunt ?? ""}
              </p>
            </>
          ) : (
            <div className="fade-up flex flex-col items-center">
              <p className="font-serif mb-6 text-base italic tracking-wide text-gold drop-dark sm:text-lg">
                {proposal.afterYes}
              </p>
              <Medallion
                label={proposal.continueLabel}
                onClick={onDone}
                ariaLabel="Continue to the epilogue"
                small
              />
            </div>
          )}
        </section>
      </div>
    </section>
  );
}
