"use client";

import { useMemo } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useStore } from "@/lib/store";
import { audio } from "@/lib/audio";
import { experience, chapters } from "@/content/content";

/** Chapter I — the invitation. */
export default function IntroOverlay() {
  const phase = useStore((s) => s.phase);
  const transitioning = useStore((s) => s.transitioning);
  const embers = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => ({
        left: `${6 + ((i * 37) % 88)}%`,
        bottom: `${8 + ((i * 53) % 40)}%`,
        duration: `${5 + ((i * 7) % 5)}s`,
        delay: `${(i % 6) * 0.9}s`,
      })),
    []
  );

  const enter = () => {
    const s = useStore.getState();
    if (s.transitioning) return;
    audio.unlock();
    audio.setVolume(s.volume);
    s.unlockAudio();
    audio.playFor("intro", 0.7);
    audio.preload("room");
    audio.preload("afterglow");
    s.transitionTo("room", chapters.intro);
  };

  const visible = phase === "intro" && !transitioning;

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="intro"
          className="absolute inset-0 flex flex-col items-center justify-center px-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, transition: { duration: 2.2, delay: 0.5 } }}
          exit={{ opacity: 0, transition: { duration: 0.8 } }}
        >
          {embers.map((e, i) => (
            <span
              key={i}
              className="ember"
              style={{
                left: e.left,
                bottom: e.bottom,
                animationDuration: e.duration,
                animationDelay: e.delay,
              }}
            />
          ))}

          <motion.p
            className="font-serif italic text-ivorydim/90 text-base md:text-lg tracked-sm mb-5 text-center"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0, transition: { delay: 1.1, duration: 1.4 } }}
          >
            {experience.overline}
          </motion.p>

          <motion.h1
            className="font-display text-4xl md:text-6xl lg:text-7xl text-ivory text-glow text-center leading-tight"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0, transition: { delay: 1.5, duration: 1.8 } }}
          >
            {experience.title}
          </motion.h1>

          <motion.div
            className="flourish w-52 md:w-72 my-7"
            initial={{ opacity: 0, scaleX: 0.4 }}
            animate={{ opacity: 1, scaleX: 1, transition: { delay: 2.1, duration: 1.2 } }}
          />

          <motion.p
            className="font-serif italic text-ivorydim text-base md:text-lg text-center max-w-md"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { delay: 2.5, duration: 1.4 } }}
          >
            {experience.subtitle}
          </motion.p>

          <motion.button
            className="btn-ritual pointer-events-auto mt-12"
            onClick={enter}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0, transition: { delay: 3, duration: 1.4 } }}
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.97 }}
          >
            {experience.enter}
          </motion.button>

          <motion.p
            className="absolute bottom-8 font-serif italic text-ivorydim/70 text-sm text-center px-6"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { delay: 4, duration: 1.6 } }}
          >
            {experience.footnote}
          </motion.p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
