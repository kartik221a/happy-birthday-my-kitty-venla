"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useStore } from "@/lib/store";
import { experience } from "@/content/content";

/** First breath of the night — hides the world until it is ready. */
export default function LoadingScreen() {
  const worldReady = useStore((s) => s.worldReady);
  return (
    <AnimatePresence>
      {!worldReady && (
        <motion.div
          key="loading"
          className="absolute inset-0 z-40 bg-ink flex flex-col items-center justify-center gap-7"
          exit={{ opacity: 0, transition: { duration: 1.4, ease: "easeOut" } }}
        >
          <div className="candle-dot" />
          <p className="font-serif italic text-ivorydim text-lg tracked-sm">
            {experience.loading}…
          </p>
          <div className="relative w-40 h-6 opacity-70">
            {[0, 1, 2, 3].map((i) => (
              <span
                key={i}
                className="ember"
                style={{
                  left: `${18 + i * 21}%`,
                  bottom: 0,
                  animationDuration: `${4 + i}s`,
                  animationDelay: `${i * 0.8}s`,
                }}
              />
            ))}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
