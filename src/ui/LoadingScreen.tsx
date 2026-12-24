"use client";

import { motion } from "framer-motion";
import { experience } from "@/content/content";

export default function LoadingScreen({ progress }: { progress: number }) {
  const pct = Math.round(progress * 100);
  return (
    <div className="fixed inset-0 flex items-center justify-center bg-[#07050a]">
      {/* deep burgundy ambience */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 80% 60% at 50% 40%, rgba(74,14,30,0.35), rgba(7,5,10,0) 70%)",
        }}
        aria-hidden
      />
      <div className="relative flex flex-col items-center gap-8 px-6 text-center">
        <motion.p
          className="overline"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.2, ease: "easeOut" }}
        >
          {experience.overline}
        </motion.p>
        <motion.h1
          className="title-cinzel text-[clamp(1.8rem,5vw,3.4rem)] text-[#e2c184]"
          initial={{ opacity: 0, letterSpacing: "0.5em" }}
          animate={{ opacity: 1, letterSpacing: "0.22em" }}
          transition={{ duration: 2.2, ease: [0.16, 1, 0.3, 1] }}
        >
          {experience.title}
        </motion.h1>

        {/* progress hairline */}
        <div className="mt-2 w-[min(18rem,70vw)]">
          <div className="h-px w-full bg-[rgba(201,164,92,0.18)]">
            <div
              className="h-px bg-gradient-to-r from-[#7a1f2b] via-[#c9a45c] to-[#e2c184] transition-[width] duration-300 ease-out"
              style={{ width: `${pct}%` }}
            />
          </div>
          <p className="loading-pulse mt-4 font-body text-sm italic text-[rgba(216,161,166,0.8)]">
            {experience.loading} · {pct}%
          </p>
        </div>
      </div>
    </div>
  );
}
