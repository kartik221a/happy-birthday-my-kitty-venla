"use client";

import { Volume2, VolumeX } from "lucide-react";
import { useExperience } from "@/lib/store";

export default function AudioControls() {
  const muted = useExperience((s) => s.muted);
  const volume = useExperience((s) => s.volume);
  const setMuted = useExperience((s) => s.setMuted);
  const setVolume = useExperience((s) => s.setVolume);

  return (
    <div className="fixed bottom-[4.6vh] right-4 z-50 flex items-center sm:right-6">
      <div className="audio-pill">
        <button
          type="button"
          aria-label={muted ? "Unmute music" : "Mute music"}
          onClick={() => setMuted(!muted)}
          className="text-[#c9a45c] transition-colors hover:text-[#e2c184]"
        >
          {muted ? <VolumeX size={17} /> : <Volume2 size={17} />}
        </button>
        <input
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={volume}
          aria-label="Music volume"
          className="volume-slider"
          onChange={(e) => {
            const v = Number(e.target.value);
            setVolume(v);
            if (v > 0 && muted) setMuted(false);
          }}
        />
      </div>
    </div>
  );
}
