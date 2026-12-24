"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useStore } from "@/lib/store";

/** Elegant chapter title card shown during transitions. */
export default function ChapterCard() {
  const transitioning = useStore((s) => s.transitioning);
  const chapter = useStore((s) => s.chapter);
  return (
    <AnimatePresence>
      {transitioning && chapter && (
        <motion.div
          key="chapter"
          className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, transition: { delay: 0.2, duration: 1 } }}
          exit={{ opacity: 0, transition: { duration: 0.7 } }}
        >
          <motion.div
            className="flourish w-56"
            initial={{ scaleX: 0.3, opacity: 0 }}
            animate={{ scaleX: 1, opacity: 1, transition: { delay: 0.35, duration: 0.9 } }}
          />
          <motion.div
            className="font-display text-ivory/90 text-sm md:text-base tracked text-glow-soft text-center px-6"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0, transition: { delay: 0.5, duration: 0.9 } }}
          >
            {chapter}
          </motion.div>
          <motion.div
            className="flourish w-56"
            initial={{ scaleX: 0.3, opacity: 0 }}
            animate={{ scaleX: 1, opacity: 1, transition: { delay: 0.35, duration: 0.9 } }}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
