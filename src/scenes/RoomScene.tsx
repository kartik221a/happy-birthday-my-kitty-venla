"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import dynamic from "next/dynamic";
import { AnimatePresence, motion } from "framer-motion";
import gsap from "gsap";
import { ART } from "@/lib/assets";
import { audioDirector } from "@/lib/audio";
import { chapters, roomLines } from "@/content/content";
import { useAllCandlesOut, useExperience, type Stage } from "@/lib/store";
import Particles from "@/fx/Particles";
import ChapterCard, { Ornament } from "@/ui/ChapterCard";
import { Dialogue } from "@/ui/CinematicText";

const CakeCanvas = dynamic(() => import("@/cake/CakeCanvas"), { ssr: false });

interface RoomSceneProps {
  stage: Extract<Stage, "room" | "wish" | "cake">;
  onAdvance: (next: Stage) => void;
}

export default function RoomScene({ stage, onAdvance }: RoomSceneProps) {
  const root = useRef<HTMLDivElement>(null);
  const bgWrap = useRef<HTMLDivElement>(null);
  const zoom = useRef<HTMLDivElement>(null);
  const dim = useRef<HTMLDivElement>(null);
  const kartik = useRef<HTMLDivElement>(null);
  const venla = useRef<HTMLDivElement>(null);

  const allOut = useAllCandlesOut();
  const cakeCut = useExperience((s) => s.cakeCut);
  const extinguishFlame = useExperience((s) => s.extinguishFlame);
  const blowAll = useExperience((s) => s.blowAll);
  const cutCake = useExperience((s) => s.cutCake);

  const [ctaBeat, setCtaBeat] = useState<"none" | "room" | "cake" | "cut">("none");
  const [blowAllShown, setBlowAllShown] = useState(false);
  const [catPurred, setCatPurred] = useState(false);

  /* slow breath of the room + gentle push-in per act */
  useEffect(() => {
    const ctx = gsap.context(() => {
      const targets = { room: 1.04, wish: 1.09, cake: 1.12 } as const;
      gsap.to(zoom.current, {
        scale: targets[stage],
        duration: stage === "room" ? 18 : 6,
        ease: "power1.inOut",
      });
      if (allOut && dim.current) {
        gsap.to(dim.current, { opacity: 0.36, duration: 3, ease: "power2.out" });
      }
      /* the two of them drift a little closer to the cake as the night deepens */
      gsap.to(kartik.current, { x: stage === "room" ? 0 : "2.5%", duration: 4, ease: "power2.inOut" });
      gsap.to(venla.current, { x: stage === "room" ? 0 : "-2.5%", duration: 4, ease: "power2.inOut" });
    }, root);
    return () => ctx.revert();
  }, [stage, allOut]);

  /* parallax */
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const onMove = (e: PointerEvent) => {
      const nx = e.clientX / window.innerWidth - 0.5;
      const ny = e.clientY / window.innerHeight - 0.5;
      gsap.to(bgWrap.current, { x: nx * -10, y: ny * -6, duration: 1.6, ease: "power2.out" });
    };
    el.addEventListener("pointermove", onMove);
    return () => el.removeEventListener("pointermove", onMove);
  }, []);

  /* act beats: when each invitation may appear (timers, never sync setState) */
  useEffect(() => {
    if (stage === "room") {
      const t = setTimeout(() => setCtaBeat("room"), 3600);
      return () => clearTimeout(t);
    }
    if (stage === "cake" && !cakeCut) {
      const t = setTimeout(() => setCtaBeat("cake"), 3200);
      return () => clearTimeout(t);
    }
    if (stage === "wish" && !allOut) {
      const t = setTimeout(() => setBlowAllShown(true), 11000);
      return () => clearTimeout(t);
    }
  }, [stage, cakeCut, allOut]);

  /* the room chimes softly once every flame is out */
  useEffect(() => {
    if (allOut) audioDirector.sfx("chime", 0.5);
  }, [allOut]);

  const onFlameOut = (i: number) => {
    audioDirector.sfx("blow", 0.45);
    extinguishFlame(i);
  };

  const onCut = () => {
    audioDirector.sfx("cut", 0.6);
    setTimeout(() => audioDirector.sfx("chime", 0.4), 700);
    cutCake();
    setCtaBeat("none");
    setTimeout(() => setCtaBeat("cut"), 4200);
  };

  const chapterText =
    stage === "room" ? chapters.room : stage === "wish" ? chapters.wish : chapters.cake;

  return (
    <div ref={root} className="absolute inset-0">
      {/* painted birthday room */}
      <div ref={bgWrap} className="parallax-wrap">
        <div ref={zoom} className="absolute inset-0 will-change-transform">
          <Image src={ART.room} alt="" fill priority sizes="100vw" className="object-cover" />
        </div>
      </div>

      {/* Kartik & Venla — mid-ground, in the candlelight */}
      <div
        ref={kartik}
        className="pointer-events-none absolute bottom-[4%] left-[2%] w-[clamp(150px,24vw,340px)] will-change-transform sm:left-[6%]"
      >
        <div className="breathe relative aspect-[3/4] w-full opacity-90">
          <Image
            src={ART.kartik}
            alt=""
            fill
            sizes="(max-width: 640px) 40vw, 30vw"
            className="object-contain object-bottom"
            style={{ filter: "brightness(0.82) saturate(0.9) sepia(0.12)" }}
          />
        </div>
      </div>
      <div
        ref={venla}
        className="pointer-events-none absolute bottom-[4%] right-[2%] w-[clamp(150px,24vw,340px)] will-change-transform sm:right-[6%]"
      >
        <div className="breathe relative aspect-[3/4] w-full opacity-90">
          <Image
            src={ART.venla}
            alt=""
            fill
            sizes="(max-width: 640px) 40vw, 30vw"
            className="object-contain object-bottom"
            style={{ filter: "brightness(0.82) saturate(0.92) sepia(0.1)", animationDelay: "1.8s" }}
          />
        </div>
      </div>

      {/* the cake — a small 3D jewel set into the painting */}
      <div
        className="absolute left-1/2 bottom-[3vh] -translate-x-1/2"
        style={{
          width: "min(88vw, 620px)",
          aspectRatio: "4 / 3",
          pointerEvents: stage === "room" ? "none" : "auto",
        }}
      >
        <div
          className="absolute left-1/2 bottom-[6%] h-[9%] w-[62%] -translate-x-1/2"
          style={{
            background: "radial-gradient(ellipse, rgba(4,2,6,0.5), transparent 70%)",
            filter: "blur(4px)",
          }}
          aria-hidden
        />
        <CakeCanvas
          flamesInteractive={stage === "wish" && !allOut}
          knifeInteractive={stage === "cake" && !cakeCut}
          onExtinguish={onFlameOut}
          onCut={onCut}
        />
      </div>

      {/* the black cat, keeping watch */}
      <button
        type="button"
        aria-label="A black cat"
        onClick={() => {
          setCatPurred(true);
          audioDirector.sfx("chime", 0.25);
        }}
        className="absolute right-[10%] top-[30%] z-10 hidden opacity-80 transition-opacity hover:opacity-100 md:block"
      >
        <svg width="54" height="44" viewBox="0 0 54 44" fill="none" aria-hidden>
          <path
            d="M8 42c0-14 5-24 14-27l-3-9 7 6c2-.8 4.2-1 6-1s4 .2 6 1l7-6-3 9c9 3 14 13 14 27"
            fill="#0b070d"
            stroke="rgba(201,164,92,0.35)"
            strokeWidth="0.8"
          />
          <circle cx="21" cy="24" r="1.6" fill="#e2c184" className="flicker" />
          <circle cx="33" cy="24" r="1.6" fill="#e2c184" className="flicker" />
        </svg>
      </button>
      <AnimatePresence>
        {catPurred && (
          <motion.p
            key="cat"
            className="absolute right-[6%] top-[24%] z-10 hidden max-w-[240px] font-body text-sm italic text-[rgba(216,161,166,0.9)] md:block"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.2 }}
          >
            {roomLines.cat}
          </motion.p>
        )}
      </AnimatePresence>

      {/* atmosphere */}
      <Particles kind="dust" />
      <div className="mist" aria-hidden />
      <div ref={dim} className="pointer-events-none absolute inset-0 opacity-0"
        style={{
          background:
            "radial-gradient(ellipse 90% 70% at 50% 55%, rgba(4,2,8,0.55), rgba(4,2,8,0.85))",
        }}
        aria-hidden
      />

      {/* celebration petals once the cake is cut */}
      {cakeCut && <Particles kind="petals" active={cakeCut} />}

      {/* ---- act overlay: chapter, words, invitations ---- */}
      <div className="pointer-events-none absolute inset-x-0 top-[7vh] z-20 flex flex-col items-center gap-6 px-6">
        <ChapterCard text={chapterText} show />

        {stage === "room" && (
          <>
            <Dialogue text={roomLines.arrive} />
            <AnimatePresence>
              {stage === "room" && ctaBeat === "room" && (
                <motion.button
                  type="button"
                  onClick={() => onAdvance("wish")}
                  className="ornate-btn pointer-events-auto"
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 1.2 }}
                >
                  Make a Wish
                </motion.button>
              )}
            </AnimatePresence>
          </>
        )}

        {stage === "wish" && (
          <>
            <Dialogue text={allOut ? roomLines.afterWish : roomLines.wishPrompt} />
            {!allOut && (
              <motion.p
                className="overline !tracking-[0.3em]"
                initial={{ opacity: 0 }}
                animate={{ opacity: 0.75 }}
                transition={{ delay: 1.4, duration: 1.4 }}
              >
                {roomLines.wishHint} — touch each flame
              </motion.p>
            )}
            {blowAllShown && !allOut && (
              <button
                type="button"
                onClick={() => {
                  blowAll();
                }}
                className="pointer-events-auto font-body text-sm italic text-[rgba(201,164,92,0.85)] underline decoration-dotted underline-offset-4 transition-colors hover:text-[#e2c184]"
              >
                blow them all at once
              </button>
            )}
            <AnimatePresence>
              {allOut && (
                <motion.div
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 1.2, delay: 1.6 }}
                  className="pointer-events-auto"
                >
                  <Ornament className="mx-auto mb-6 opacity-70" />
                  <button
                    type="button"
                    onClick={() => onAdvance("cake")}
                    className="ornate-btn"
                  >
                    Come Closer
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </>
        )}

        {stage === "cake" && (
          <>
            <Dialogue text={cakeCut ? roomLines.afterCut : roomLines.cakePrompt} />
            {!cakeCut && (
              <motion.p
                className="overline !tracking-[0.3em]"
                initial={{ opacity: 0 }}
                animate={{ opacity: 0.75 }}
                transition={{ delay: 1.2, duration: 1.4 }}
              >
                {roomLines.cakeHint}
              </motion.p>
            )}
            <AnimatePresence>
              {stage === "cake" && cakeCut && ctaBeat === "cut" && (
                <motion.button
                  type="button"
                  onClick={() => onAdvance("proposal")}
                  className="ornate-btn pointer-events-auto"
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 1.2 }}
                >
                  Step Into the Night
                </motion.button>
              )}
            </AnimatePresence>
          </>
        )}
      </div>
    </div>
  );
}
