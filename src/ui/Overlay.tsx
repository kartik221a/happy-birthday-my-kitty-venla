"use client";

import { useEffect } from "react";
import { AnimatePresence } from "framer-motion";
import { useStore, motionState } from "@/lib/store";
import { audio } from "@/lib/audio";
import LoadingScreen from "./LoadingScreen";
import IntroOverlay from "./IntroOverlay";
import ChapterCard from "./ChapterCard";
import PromptBar from "./PromptBar";
import Toast from "./Toast";
import AudioControls from "./AudioControls";
import InspectModal from "./InspectModal";
import FinalMessage from "./FinalMessage";

/** Full-screen interface layer over the 3D world. */
export default function Overlay() {
  // tab visibility — audio rests and resumes seamlessly
  useEffect(() => {
    const onVis = () => audio.handleVisibility(document.hidden);
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  // keyboard: walk with arrows / A-D, Esc closes, M mutes
  useEffect(() => {
    const held = new Set<string>();
    const update = () => {
      const left = held.has("ArrowLeft") || held.has("a") || held.has("A");
      const right = held.has("ArrowRight") || held.has("d") || held.has("D");
      if (left && !right) motionState.walkTargetX = -5.2;
      else if (right && !left) motionState.walkTargetX = 5.2;
      else if (held.size === 0) motionState.walkTargetX = null;
    };
    const kd = (e: KeyboardEvent) => {
      const k = e.key;
      if (k === "Escape") {
        useStore.getState().setInspect(null);
        return;
      }
      if (k.toLowerCase() === "m") {
        const m = !useStore.getState().muted;
        useStore.getState().setMuted(m);
        audio.setMuted(m);
        return;
      }
      if (["ArrowLeft", "ArrowRight", "a", "A", "d", "D"].includes(k)) {
        held.add(k);
        update();
      }
    };
    const ku = (e: KeyboardEvent) => {
      held.delete(e.key);
      update();
    };
    window.addEventListener("keydown", kd);
    window.addEventListener("keyup", ku);
    return () => {
      window.removeEventListener("keydown", kd);
      window.removeEventListener("keyup", ku);
    };
  }, []);

  return (
    <div className="pointer-events-none fixed inset-0 z-10">
      <div className="vignette-layer absolute inset-0" />
      <div className="grain-layer absolute inset-0" />
      <Fades />
      <LoadingScreen />
      <IntroOverlay />
      <ChapterCard />
      <PromptBar />
      <Toast />
      <AudioControls />
      <InspectModal />
      <FinalMessage />
    </div>
  );
}

function Fades() {
  const transitioning = useStore((s) => s.transitioning);
  const softFading = useStore((s) => s.softFading);
  const flashAt = useStore((s) => s.flashAt);
  return (
    <>
      <div
        className={`black-fade absolute inset-0 z-20 ${
          transitioning ? "opacity-100" : "opacity-0"
        }`}
      />
      <div
        className={`soft-fade absolute inset-0 z-10 ${
          softFading ? "opacity-100" : "opacity-0"
        }`}
      />
      {flashAt ? <div key={flashAt} className="flash-overlay absolute inset-0 z-20" /> : null}
    </>
  );
}

export { AnimatePresence };
