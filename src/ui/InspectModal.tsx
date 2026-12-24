"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { useStore, type InspectData } from "@/lib/store";
import { svgDataUri } from "@/lib/svg";

/** Ornate inspection card — photographs, letters and small discoveries. */
export default function InspectModal() {
  const inspect = useStore((s) => s.inspect);
  const imageKey = inspect?.image ?? "fallback";
  // Track which image failed to load; reset happens implicitly when the
  // image changes because imgFailed is derived from the key.
  const [failedKey, setFailedKey] = useState<string | null>(null);
  const imgFailed = failedKey === imageKey;

  return (
    <AnimatePresence>
      {inspect && (
        <motion.div
          key="inspect"
          className="absolute inset-0 z-30 flex items-center justify-center p-4 md:p-8 pointer-events-auto bg-black/60 backdrop-blur-[3px]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, transition: { duration: 0.4 } }}
          exit={{ opacity: 0, transition: { duration: 0.3 } }}
          onClick={() => useStore.getState().setInspect(null)}
        >
          <motion.div
            className="ornate-frame relative max-w-lg w-full max-h-[86vh] overflow-y-auto p-6 md:p-8"
            initial={{ opacity: 0, scale: 0.94, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0, transition: { duration: 0.5, ease: "easeOut" } }}
            exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.28 } }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              aria-label="close"
              className="absolute top-3.5 right-3.5 text-ivorydim/70 hover:text-goldbright transition-colors p-1"
              onClick={() => useStore.getState().setInspect(null)}
            >
              <X size={18} />
            </button>

            {inspect.caption && (
              <p className="font-serif italic text-gold/80 text-sm tracked-sm mb-2 pr-6">
                {inspect.caption}
              </p>
            )}
            <h3 className="font-display text-2xl md:text-3xl text-ivory text-glow-soft leading-snug">
              {inspect.title}
            </h3>
            <div className="flourish w-36 my-5" />

            {(inspect.image || inspect.fallbackArt) && (
              <div className="mb-6 border border-gold/20 bg-black/40">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  key={inspect.image ?? "fallback"}
                  src={
                    inspect.image && !imgFailed
                      ? inspect.image
                      : svgDataUri(inspect.fallbackArt!)
                  }
                  alt={inspect.title}
                  className="w-full object-contain max-h-72"
                  onError={() => setFailedKey(imageKey)}
                />
              </div>
            )}

            {inspect.body && (
              <p className="font-serif text-lg md:text-xl text-ivory/85 whitespace-pre-line leading-relaxed">
                {inspect.body}
              </p>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export type { InspectData };
