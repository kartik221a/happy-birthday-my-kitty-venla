"use client";

import { AnimatePresence, motion } from "framer-motion";

/** A thin gold ornament — hairline, diamond, hairline. */
export function Ornament({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      width="150"
      height="14"
      viewBox="0 0 150 14"
      fill="none"
      aria-hidden
    >
      <line x1="0" y1="7" x2="58" y2="7" stroke="rgba(201,164,92,0.55)" strokeWidth="1" />
      <rect
        x="69"
        y="1"
        width="12"
        height="12"
        transform="rotate(45 75 7)"
        stroke="rgba(201,164,92,0.8)"
        strokeWidth="1"
      />
      <line x1="92" y1="7" x2="150" y2="7" stroke="rgba(201,164,92,0.55)" strokeWidth="1" />
    </svg>
  );
}

/** Chapter card — brief, elegant, self-fading when `show` turns false. */
export default function ChapterCard({
  text,
  show,
}: {
  text: string;
  show: boolean;
}) {
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          className="chapter-card"
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -12 }}
          transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
        >
          <span className="font-display text-[0.72rem] tracking-[0.34em] text-[rgba(226,193,132,0.9)]">
            {text}
          </span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
