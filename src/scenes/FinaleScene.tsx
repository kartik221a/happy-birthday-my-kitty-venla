"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import gsap from "gsap";
import { RotateCcw } from "lucide-react";
import { ART } from "@/lib/assets";
import { audioDirector } from "@/lib/audio";
import { chapters, finaleCard } from "@/content/content";
import { useExperience } from "@/lib/store";
import Particles from "@/fx/Particles";
import ChapterCard, { Ornament } from "@/ui/ChapterCard";

export default function FinaleScene({ onRestart }: { onRestart: () => void }) {
  const root = useRef<HTMLDivElement>(null);
  const resetCandles = useExperience((s) => s.resetCandles);

  /* slow settling zoom; the night finally exhales */
  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(
        ".finale-el",
        { opacity: 0, y: 20 },
        { opacity: 1, y: 0, duration: 1.6, stagger: 0.7, delay: 0.8, ease: "power2.out" },
      );
    }, root);
    return () => ctx.revert();
  }, []);

  const restart = () => {
    resetCandles();
    audioDirector.play("intro", 1600);
    onRestart();
  };

  return (
    <div ref={root} className="absolute inset-0">
      {/* the moonlit garden */}
      <div className="parallax-wrap">
        <div className="absolute inset-0 will-change-transform">
          <Image src={ART.finale} alt="" fill priority sizes="100vw" className="object-cover" />
        </div>
      </div>
      <Particles kind="fireflies" />
      <div className="mist" aria-hidden />

      {/* them, at the edge of the garden */}
      <div className="absolute bottom-0 right-[4%] w-[min(44vw,360px)] sm:right-[8%]">
        <div className="breathe relative aspect-[4/3] w-full opacity-95">
          <Image
            src={ART.duo}
            alt=""
            fill
            priority
            sizes="(max-width: 640px) 46vw, 30vw"
            className="object-contain object-bottom"
            style={{ filter: "brightness(0.9)" }}
          />
        </div>
      </div>

      {/* the last page of the night */}
      <div className="absolute inset-x-0 top-[10vh] z-20 flex justify-center px-6">
        <motion.div
          className="max-w-[38rem] border border-[rgba(201,164,92,0.3)] bg-[rgba(7,5,10,0.55)] px-7 py-8 backdrop-blur-md sm:px-10 sm:py-10"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.6, delay: 0.5, ease: [0.22, 1, 0.36, 1] }}
        >
          <p className="finale-el overline text-center">{finaleCard.kicker}</p>
          <h2 className="finale-el title-cinzel mt-4 text-center text-[clamp(1.5rem,3.6vw,2.3rem)] text-[#e9d9b4]">
            {finaleCard.title}
          </h2>
          <Ornament className="finale-el mx-auto mt-5 opacity-80" />
          <p className="finale-el font-body mt-6 whitespace-pre-line text-[1.06rem] leading-relaxed text-[rgba(230,216,220,0.92)]">
            {finaleCard.body}
          </p>
          <p className="finale-el font-script mt-6 text-right text-[1.7rem] text-[#d8a1a6]">
            {finaleCard.signature}
          </p>
        </motion.div>
      </div>

      <div className="absolute inset-x-0 bottom-[9vh] z-20 flex justify-center">
        <ChapterCard text={chapters.finale} show />
      </div>

      {/* discreet replay */}
      <button
        type="button"
        aria-label="Begin the night again"
        onClick={restart}
        className="audio-pill fixed bottom-[4.6vh] left-4 z-50 sm:left-6"
      >
        <RotateCcw size={15} />
      </button>
    </div>
  );
}
