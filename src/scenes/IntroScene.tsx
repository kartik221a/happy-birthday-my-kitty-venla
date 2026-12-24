"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import gsap from "gsap";
import { ART } from "@/lib/assets";
import { audioDirector } from "@/lib/audio";
import { experience } from "@/content/content";
import Particles from "@/fx/Particles";
import { Ornament } from "@/ui/ChapterCard";

interface IntroSceneProps {
  onEnter: () => void;
}

export default function IntroScene({ onEnter }: IntroSceneProps) {
  const root = useRef<HTMLDivElement>(null);
  const bgWrap = useRef<HTMLDivElement>(null);
  const leaving = useRef(false);

  /* gentle opening choreography + slow cinematic push-in */
  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.to(bgWrap.current, {
        scale: 1.08,
        duration: 34,
        ease: "none",
      });
      gsap.fromTo(
        ".intro-el",
        { opacity: 0, y: 22 },
        {
          opacity: 1,
          y: 0,
          duration: 1.6,
          stagger: 0.9,
          delay: 0.6,
          ease: "power2.out",
        },
      );
      gsap.fromTo(
        ".intro-title",
        { opacity: 0, letterSpacing: "0.55em" },
        {
          opacity: 1,
          letterSpacing: "0.22em",
          duration: 2.6,
          delay: 1.1,
          ease: "power2.out",
        },
      );
    }, root);
    return () => ctx.revert();
  }, []);

  /* subtle parallax — the world leans toward her */
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const onMove = (e: PointerEvent) => {
      const nx = e.clientX / window.innerWidth - 0.5;
      const ny = e.clientY / window.innerHeight - 0.5;
      gsap.to(bgWrap.current, {
        x: nx * -14,
        y: ny * -8,
        duration: 1.4,
        ease: "power2.out",
      });
    };
    el.addEventListener("pointermove", onMove);
    return () => el.removeEventListener("pointermove", onMove);
  }, []);

  const enter = () => {
    if (leaving.current) return;
    leaving.current = true;
    /* unlock audio inside the gesture, then let the first notes in */
    audioDirector.unlock();
    audioDirector.play("intro", 1200);
    const ctx = gsap.context(() => {
      gsap
        .timeline({ onComplete: onEnter })
        .to(".intro-el, .intro-title", {
          opacity: 0,
          y: -26,
          duration: 1.1,
          stagger: 0.08,
          ease: "power2.in",
        })
        .to(bgWrap.current, { scale: 1.16, duration: 1.6, ease: "power2.in" }, 0);
    }, root);
    return () => ctx.revert();
  };

  return (
    <div ref={root} className="absolute inset-0">
      {/* painted gate at night */}
      <div ref={bgWrap} className="parallax-wrap will-change-transform">
        <Image
          src={ART.intro}
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover"
          style={{ transform: "scale(1.02)" }}
        />
      </div>
      <div className="mist" aria-hidden />
      <Particles kind="dust" />

      {/* title composition */}
      <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
        <motion.p
          className="intro-el overline"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 2.4, duration: 1.4 }}
        >
          {experience.overline}
        </motion.p>

        <h1 className="intro-title title-cinzel mt-5 text-[clamp(2.1rem,6.5vw,4.6rem)] leading-tight text-[#e9d9b4]">
          {experience.title}
        </h1>

        <Ornament className="intro-el mt-7 opacity-80" />

        <p className="intro-el font-body mt-7 text-[clamp(1.2rem,2.6vw,1.7rem)] italic text-[rgba(230,216,220,0.9)]">
          {experience.intro1}
        </p>

        <button
          type="button"
          onClick={enter}
          className="intro-el ornate-btn mt-12"
        >
          {experience.enter}
        </button>
      </div>
    </div>
  );
}
