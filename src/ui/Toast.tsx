"use client";

import { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useStore } from "@/lib/store";

/** Small narrative whispers — cat approvals, discovered details. */
export default function Toast() {
  const toast = useStore((s) => s.toast);
  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(
      () => useStore.getState().clearToast(toast.id),
      4000
    );
    return () => window.clearTimeout(t);
  }, [toast]);

  return (
    <div className="absolute top-7 inset-x-0 flex justify-center z-20 px-4">
      <AnimatePresence mode="wait">
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0, transition: { duration: 0.5 } }}
            exit={{ opacity: 0, y: -8, transition: { duration: 0.4 } }}
            className="px-5 py-2 rounded-full bg-black/50 border border-gold/25 backdrop-blur-[2px] font-serif italic text-ivorydim text-sm md:text-base text-center max-w-md"
          >
            {toast.text}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
