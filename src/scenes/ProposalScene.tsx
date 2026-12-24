"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import gsap from "gsap";
import { ART } from "@/lib/assets";
import { audioDirector } from "@/lib/audio";
import {
  chapters,
  proposalChoices,
  proposalLines,
  proposalQuestion,
  type ProposalChoiceId,
} from "@/content/content";
import { useExperience } from "@/lib/store";
import AuroraOverlay from "@/fx/AuroraOverlay";
import Particles from "@/fx/Particles";
import ChapterCard, { Ornament } from "@/ui/ChapterCard";
import Sequence from "@/ui/CinematicText";

export default function ProposalScene({ onDone }: { onDone: () => void }) {
  const root = useRef<HTMLDivElement>(null);
  const zoom = useRef<HTMLDivElement>(null);
  const duo = useRef<HTMLDivElement>(null);

  const answerProposal = useExperience((s) => s.answerProposal);

  const [phase, setPhase] = useState<"lines" | "question" | "reply">("lines");
  const [answer, setAnswer] = useState<ProposalChoiceId | null>(null);
  const [showContinue, setShowContinue] = useState(false);

  /* a very slow push-in — the world leans in to listen */
  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(
        zoom.current,
        { scale: 1 },
        { scale: 1.14, duration: 70, ease: "none" },
      );
      gsap.fromTo(
        duo.current,
        { opacity: 0, y: 30 },
        { opacity: 1, y: 0, duration: 2.4, delay: 0.8, ease: "power2.out" },
      );
    }, root);
    return () => ctx.revert();
  }, []);

  const choose = (id: ProposalChoiceId) => {
    setAnswer(id);
    answerProposal(id);
    audioDirector.sfx("chime", 0.5);
    setPhase("reply");
    setTimeout(() => setShowContinue(true), 3200);
  };

  const reply = proposalChoices.find((c) => c.id === answer)?.reply ?? "";

  return (
    <div ref={root} className="absolute inset-0">
      {/* painted aurora night */}
      <div className="parallax-wrap">
        <div ref={zoom} className="absolute inset-0 will-change-transform">
          <Image src={ART.aurora} alt="" fill priority sizes="100vw" className="object-cover" />
        </div>
      </div>
      <AuroraOverlay />
      <Particles kind="snow" />
      <div className="mist" aria-hidden />

      {/* the two of them, together */}
      <div
        ref={duo}
        className="absolute bottom-0 left-1/2 -translate-x-1/2 opacity-0"
        style={{ width: "min(60vw, 470px)" }}
      >
        <div className="breathe relative aspect-[4/3] w-full">
          <Image
            src={ART.duo}
            alt=""
            fill
            priority
            sizes="(max-width: 640px) 70vw, 40vw"
            className="object-contain object-bottom"
          />
          {/* moonlit ground-shadow so they belong to the snow */}
          <div
            className="absolute bottom-[2%] left-1/2 h-[6%] w-[70%] -translate-x-1/2"
            style={{
              background: "radial-gradient(ellipse, rgba(10,14,26,0.55), transparent 70%)",
              filter: "blur(5px)",
            }}
            aria-hidden
          />
        </div>
      </div>

      {/* ---- the words ---- */}
      <div className="absolute inset-x-0 top-[9vh] z-20 flex flex-col items-center gap-7 px-6">
        <ChapterCard text={chapters.proposal} show />

        {phase === "lines" && (
          <Sequence
            lines={proposalLines}
            stepMs={4800}
            className="flex min-h-[6rem] items-center justify-center"
            onDone={() => setPhase("question")}
          />
        )}

        <AnimatePresence>
          {phase === "question" && (
            <motion.div
              key="question"
              className="flex flex-col items-center gap-9"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 1.6 }}
            >
              <Ornament className="opacity-80" />
              <p
                className="font-script text-center leading-snug text-[#e9d9b4]"
                style={{
                  fontSize: "clamp(2rem, 5.4vw, 3.4rem)",
                  textShadow:
                    "0 0 30px rgba(226,193,132,0.35), 0 2px 26px rgba(7,5,10,0.9)",
                }}
              >
                {proposalQuestion}
              </p>
              <div className="flex flex-col items-center gap-4 sm:flex-row sm:gap-6">
                {proposalChoices.map((c, i) => (
                  <motion.button
                    key={c.id}
                    type="button"
                    className="choice-btn"
                    onClick={() => choose(c.id)}
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 1.8 + i * 0.5, duration: 1 }}
                  >
                    {c.label}
                  </motion.button>
                ))}
              </div>
              <p className="overline">answer only if — and when — you want to</p>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {phase === "reply" && (
            <motion.div
              key="reply"
              className="flex min-h-[6rem] flex-col items-center gap-8"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 1.6 }}
            >
              <p className="dialogue-line">{reply}</p>
              {showContinue && (
                <motion.button
                  type="button"
                  onClick={onDone}
                  className="ornate-btn"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 1.4 }}
                >
                  Come Away With Me
                </motion.button>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
