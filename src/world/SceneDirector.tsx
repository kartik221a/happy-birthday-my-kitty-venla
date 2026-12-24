"use client";

import { useStore } from "@/lib/store";
import IntroScene from "./scenes/IntroScene";
import BirthdayRoom from "./scenes/BirthdayRoom";
import MemoryWing from "./scenes/MemoryWing";
import AuroraScene from "./scenes/AuroraScene";

/** Mounts the scene that belongs to the current phase. */
export default function SceneDirector() {
  const phase = useStore((s) => s.phase);
  switch (phase) {
    case "intro":
      return <IntroScene />;
    case "room":
      return <BirthdayRoom />;
    case "memories":
      return <MemoryWing />;
    case "aurora":
      return <AuroraScene />;
    default:
      return <IntroScene />;
  }
}
