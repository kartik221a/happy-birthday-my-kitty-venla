"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import gsap from "gsap";
import { audioDirector, bindAudioToStore } from "@/lib/audio";
import { preloadAssets } from "@/lib/assets";
import { useExperience, type Stage } from "@/lib/store";
import LoadingScreen from "@/ui/LoadingScreen";
import AudioControls from "@/ui/AudioControls";
import IntroScene from "@/scenes/IntroScene";
import RoomScene from "@/scenes/RoomScene";
import ProposalScene from "@/scenes/ProposalScene";
import FinaleScene from "@/scenes/FinaleScene";

const roomStages: Stage[] = ["room", "wish", "cake"];

/** Which music belongs to which act. */
function trackForStage(stage: Stage) {
  switch (stage) {
    case "intro":
      return "intro" as const;
    case "room":
      return "room" as const;
    case "wish":
      return "wish" as const;
    case "cake":
      return "cake" as const;
    case "proposal":
      return "proposal" as const;
    case "finale":
      return "finale" as const;
  }
}

export default function Experience() {
  const setStage = useExperience((s) => s.setStage);
  const assetsReady = useExperience((s) => s.assetsReady);
  const setAssetsReady = useExperience((s) => s.setAssetsReady);

  const [progress, setProgress] = useState(0);
  const [renderedStage, setRenderedStage] = useState<Stage>("intro");
  const veilRef = useRef<HTMLDivElement>(null);
  const busy = useRef(false);

  /* preload key art once */
  useEffect(() => {
    let cancelled = false;
    preloadAssets((p) => {
      if (!cancelled) setProgress(p);
    }).then(() => {
      if (!cancelled) setAssetsReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, [setAssetsReady]);

  /* bind mute/volume store → Howler */
  useEffect(() => {
    bindAudioToStore();
    return () => audioDirector.stopAll();
  }, []);

  /* music follows the act; next acts preloaded ahead of time */
  useEffect(() => {
    audioDirector.play(trackForStage(renderedStage));
    if (renderedStage === "room") {
      audioDirector.preload("wish");
      audioDirector.preload("cake");
    }
    if (renderedStage === "cake") {
      audioDirector.preload("proposal");
    }
  }, [renderedStage]);

  /** Cinematic veil transition: fade to dark, swap the act, fade back. */
  const goto = useCallback(
    (next: Stage) => {
      if (busy.current) return;
      busy.current = true;
      setStage(next);
      const veil = veilRef.current;
      if (!veil) {
        setRenderedStage(next);
        busy.current = false;
        return;
      }
      gsap
        .timeline({ onComplete: () => (busy.current = false) })
        .to(veil, { opacity: 1, duration: 0.85, ease: "power2.in" })
        .add(() => {
          setRenderedStage(next);
          window.scrollTo(0, 0);
        })
        .to(veil, { opacity: 0, duration: 1.15, ease: "power2.out", delay: 0.25 });
    },
    [setStage],
  );

  /* room / wish / cake share one continuous shot — keep the instance alive */
  const isRoom = roomStages.includes(renderedStage);

  return (
    <main className="fixed inset-0 overflow-hidden select-none">
      <AnimatePresence mode="wait">
        {!assetsReady && (
          <motion.div
            key="loading"
            className="relative z-[70]"
            exit={{ opacity: 0, transition: { duration: 0.9 } }}
          >
            <LoadingScreen progress={progress} />
          </motion.div>
        )}
      </AnimatePresence>

      {assetsReady && (
        <>
          {renderedStage === "intro" && <IntroScene onEnter={() => goto("room")} />}
          {isRoom && (
            <RoomScene
              stage={renderedStage as Extract<Stage, "room" | "wish" | "cake">}
              onAdvance={goto}
            />
          )}
          {renderedStage === "proposal" && <ProposalScene onDone={() => goto("finale")} />}
          {renderedStage === "finale" && <FinaleScene onRestart={() => goto("intro")} />}
        </>
      )}

      {/* filmic frame */}
      <div className="frame" aria-hidden>
        <div className="frame-bars" />
      </div>
      <div className="grain" aria-hidden />

      {/* transition veil */}
      <div ref={veilRef} className="veil" aria-hidden />

      {assetsReady && renderedStage !== "intro" && <AudioControls />}
    </main>
  );
}
