"use client";

import { Volume2, VolumeX } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { useStore } from "@/lib/store";
import { audio } from "@/lib/audio";

/** Minimal audio ritual — mute and volume, appearing once sound exists. */
export default function AudioControls() {
  const unlocked = useStore((s) => s.audioUnlocked);
  const muted = useStore((s) => s.muted);
  const volume = useStore((s) => s.volume);

  return (
    <div className="absolute bottom-5 right-5 z-20">
      <AnimatePresence>
        {unlocked && (
          <motion.div
            initial={{ opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0, transition: { delay: 1.2, duration: 1 } }}
            className="pointer-events-auto flex items-center gap-3 px-4 py-2.5 rounded-full bg-black/35 border border-ivory/10 backdrop-blur-[2px]"
          >
            <button
              aria-label={muted ? "unmute" : "mute"}
              onClick={() => {
                const m = !muted;
                useStore.getState().setMuted(m);
                audio.setMuted(m);
              }}
              className="text-ivorydim hover:text-goldbright transition-colors"
            >
              {muted ? <VolumeX size={17} /> : <Volume2 size={17} />}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={volume}
              aria-label="volume"
              className="ritual-range"
              onChange={(e) => {
                const v = Number(e.target.value);
                useStore.getState().setVolume(v);
                audio.setVolume(v);
              }}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
