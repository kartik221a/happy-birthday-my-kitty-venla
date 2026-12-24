"use client";

import { EffectComposer, Bloom, Vignette, Noise } from "@react-three/postprocessing";

/** Cinematic post — bloom on flames and aurora, gentle vignette and grain. */
export default function PostFX() {
  return (
    <EffectComposer multisampling={0}>
      <Bloom
        intensity={0.62}
        luminanceThreshold={0.22}
        luminanceSmoothing={0.32}
        mipmapBlur
        radius={0.72}
      />
      <Vignette eskil={false} offset={0.24} darkness={0.78} />
      <Noise opacity={0.05} />
    </EffectComposer>
  );
}
