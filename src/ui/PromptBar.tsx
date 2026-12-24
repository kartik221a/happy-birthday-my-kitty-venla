"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useStore } from "@/lib/store";

/** Subtle contextual prompts and hover labels at the bottom of the screen. */
export default function PromptBar() {
  const hovered = useStore((s) => s.hoveredLabel);
  const prompt = useStore((s) => s.prompt);
  const phase = useStore((s) => s.phase);
  const inspect = useStore((s) => s.inspect);
  const showFinal = useStore((s) => s.showFinal);

  const visible =
    (hovered || prompt) && phase !== "intro" && !inspect && !showFinal;
  const text = hovered ?? prompt ?? "";

  return (
    <div className="absolute bottom-8 inset-x-0 flex justify-center z-10">
      <AnimatePresence mode="wait">
        {visible && (
          <motion.div
            key={text}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0, transition: { duration: 0.5 } }}
            exit={{ opacity: 0, y: -6, transition: { duration: 0.3 } }}
            className={`px-6 py-2 rounded-full border backdrop-blur-[2px] font-serif italic text-base md:text-lg text-glow-soft ${
              hovered
                ? "border-gold/40 bg-black/40 text-ivory/95"
                : "border-ivory/10 bg-black/25 text-ivorydim"
            }`}
          >
            {text}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
