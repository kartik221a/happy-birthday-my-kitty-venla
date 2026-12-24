"use client";

import { AnimatePresence, motion } from "framer-motion";
import { RotateCcw } from "lucide-react";
import { useStore } from "@/lib/store";
import { finalCard } from "@/content/content";

/** The last quiet page of the night. */
export default function FinalMessage() {
  const show = useStore((s) => s.showFinal);
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          key="final"
          className="absolute inset-0 z-20 flex items-center justify-center pb-10 px-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, transition: { duration: 2.6, delay: 0.5 } }}
          exit={{ opacity: 0, transition: { duration: 0.6 } }}
        >
          <div className="max-w-xl text-center">
            <motion.p
              className="font-serif italic text-teal/80 text-sm md:text-base tracked-sm mb-5"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0, transition: { delay: 1.2, duration: 1.6 } }}
            >
              {finalCard.kicker}
            </motion.p>
            <motion.h2
              className="font-display text-3xl md:text-5xl text-ivory text-glow leading-tight"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0, transition: { delay: 1.7, duration: 1.8 } }}
            >
              {finalCard.title}
            </motion.h2>
            <motion.div
              className="flourish w-44 mx-auto my-7"
              initial={{ scaleX: 0.3, opacity: 0 }}
              animate={{ scaleX: 1, opacity: 1, transition: { delay: 2.3, duration: 1.2 } }}
            />
            <motion.p
              className="font-serif text-lg md:text-xl text-ivory/85 whitespace-pre-line leading-relaxed"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1, transition: { delay: 2.8, duration: 2 } }}
            >
              {finalCard.body}
            </motion.p>
            <motion.p
              className="font-serif italic text-ivorydim mt-7"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1, transition: { delay: 3.8, duration: 1.6 } }}
            >
              {finalCard.signature}
            </motion.p>
            <motion.button
              className="pointer-events-auto inline-flex items-center gap-2 mt-9 px-5 py-2.5 rounded-full border border-ivory/15 text-ivorydim hover:text-goldbright hover:border-gold/40 transition-colors font-display text-xs tracked-sm"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1, transition: { delay: 6, duration: 1.4 } }}
              onClick={() => window.location.reload()}
            >
              <RotateCcw size={13} />
              begin again
            </motion.button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
