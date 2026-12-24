"use client";

import Image from "next/image";
import { Medallion } from "@/components/Medallion";
import { chaos } from "@/content/content";

interface ChaosSceneProps {
  onDone: () => void;
}

export function ChaosScene({ onDone }: ChaosSceneProps) {
  return (
    <section className="nocturne-backdrop absolute inset-0 h-full w-full select-none">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 z-0"
        style={{
          background:
            "radial-gradient(ellipse at center, transparent 40%, rgba(5, 7, 12, 0.72) 82%, rgba(3, 4, 8, 0.94) 100%)",
        }}
      />

      <main className="relative z-10 mx-auto flex h-full w-full max-w-7xl flex-col items-center justify-center px-5 py-5 sm:px-8 md:px-12">
        {/* the diptych */}
        <section
          aria-label="Storybook illustration diptych"
          className="grid w-full max-w-6xl grid-cols-1 items-center justify-center gap-5 md:grid-cols-2 lg:gap-9"
        >
          {chaos.panels.map((panel) => (
            <figure
              key={panel.src}
              className="gold-frame rounded-sm transition-transform duration-500 hover:scale-[1.01] focus-within:scale-[1.01]"
            >
              <div className="gold-frame-inner relative w-full overflow-hidden bg-[#0a0e17]">
                <div className="relative aspect-[1200/896] max-h-[38vh] w-full md:max-h-[54vh]">
                  <Image
                    src={panel.src}
                    alt={panel.alt}
                    fill
                    sizes="(min-width: 768px) 44vw, 92vw"
                    className="object-cover"
                  />
                </div>
                <div aria-hidden className="panel-vignette absolute inset-0" />
              </div>
              <figcaption className="font-whisper py-1.5 text-center text-[11px] italic tracking-wide text-ivory/55 sm:text-xs">
                {panel.caption}
              </figcaption>
            </figure>
          ))}
        </section>

        {/* narrative */}
        <section className="mt-5 max-w-3xl px-4 text-center md:mt-7">
          <p className="font-sans mb-2 text-xs font-semibold uppercase tracking-[0.32em] text-gold md:text-sm">
            {chaos.kicker}
          </p>
          <h1 className="font-serif mb-2 text-3xl font-semibold tracking-tight text-[#f5f2eb] drop-dark sm:text-4xl md:text-5xl">
            {chaos.title}
          </h1>
          <p className="font-whisper text-sm italic tracking-wide text-[#b8b5ad] md:text-base">
            {chaos.subtitle}
          </p>
          <div className="mt-5 md:mt-6">
            <Medallion
              label={chaos.continueLabel}
              onClick={onDone}
              ariaLabel="Walk it off — continue"
              small
            />
          </div>
        </section>
      </main>
    </section>
  );
}
