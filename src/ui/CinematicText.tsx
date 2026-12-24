"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

interface SequenceProps {
  lines: string[];
  /** ms each line stays before advancing */
  stepMs?: number;
  onDone?: () => void;
  className?: string;
  /** pause the sequence (e.g. while an act transition runs) */
  paused?: boolean;
}

/**
 * A run of cinematic lines. Each fades in, lingers, fades out.
 * A click/tap skips politely to the next line — never skips content.
 */
export default function Sequence({
  lines,
  stepMs = 4200,
  onDone,
  className,
  paused = false,
}: SequenceProps) {
  const [index, setIndex] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const advance = () => {
    setIndex((i) => {
      if (i >= lines.length - 1) {
        onDone?.();
        return i;
      }
      return i + 1;
    });
  };

  useEffect(() => {
    if (paused) return;
    timer.current = setTimeout(advance, stepMs);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, paused, stepMs]);

  const line = lines[Math.min(index, lines.length - 1)];

  return (
    <div
      className={className}
      onClick={advance}
      role="presentation"
      aria-live="polite"
    >
      <AnimatePresence mode="wait">
        <motion.p
          key={`${index}-${line}`}
          className="dialogue-line"
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
        >
          {line}
        </motion.p>
      </AnimatePresence>
    </div>
  );
}

/** A single line that fades in and stays. */
export function Dialogue({
  text,
  className,
}: {
  text: string;
  className?: string;
}) {
  return (
    <div className={className}>
      <AnimatePresence mode="wait">
        <motion.p
          key={text}
          className="dialogue-line"
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
        >
          {text}
        </motion.p>
      </AnimatePresence>
    </div>
  );
}
