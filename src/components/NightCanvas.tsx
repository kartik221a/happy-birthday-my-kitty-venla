"use client";

import { useEffect, useRef } from "react";
import { createEngine, type EngineHandle } from "@/world/NightEngine";

interface NightCanvasProps {
  onProgress?: (p: number) => void;
  onEngine?: (engine: EngineHandle) => void;
}

/**
 * Mounts the persistent 3D night exactly once.
 */
export function NightCanvas({ onProgress, onEngine }: NightCanvasProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef(onProgress);
  const engineCbRef = useRef(onEngine);

  useEffect(() => {
    progressRef.current = onProgress;
    engineCbRef.current = onEngine;
  }, [onProgress, onEngine]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    let disposed = false;
    let engine: EngineHandle | null = null;

    createEngine(mount, (p) => progressRef.current?.(p))
      .then((e) => {
        if (disposed) {
          e.dispose();
          return;
        }
        engine = e;
        engineCbRef.current?.(e);
      })
      .catch((err) => {
        console.error("night failed to load:", err);
      });

    return () => {
      disposed = true;
      engine?.dispose();
      engine = null;
    };
  }, []);

  return <div ref={mountRef} className="absolute inset-0 z-0" aria-hidden />;
}
