"use client";

import { Canvas } from "@react-three/fiber";
import { Suspense, useEffect } from "react";
import * as THREE from "three";
import SceneDirector from "./SceneDirector";
import PostFX from "./PostFX";
import CameraRig from "./CameraRig";
import { useStore } from "@/lib/store";

export default function Experience() {
  const setMobile = useStore((s) => s.setMobile);
  const mobile = useStore((s) => s.mobile);

  useEffect(() => {
    const check = () => {
      const coarse = window.matchMedia("(pointer: coarse)").matches;
      setMobile(coarse || window.innerWidth < 768);
    };
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, [setMobile]);

  return (
    <Canvas
      dpr={mobile ? [1, 1.35] : [1, 1.75]}
      gl={{
        antialias: true,
        alpha: false,
        powerPreference: "high-performance",
      }}
      camera={{ fov: 34, near: 0.1, far: 90, position: [0, 0.4, 6.6] }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.08;
        useStore.getState().setWorldReady(true);
      }}
    >
      <color attach="background" args={["#05060a"]} />
      <Suspense fallback={null}>
        <CameraRig />
        <SceneDirector />
        {!mobile && <PostFX />}
      </Suspense>
    </Canvas>
  );
}
