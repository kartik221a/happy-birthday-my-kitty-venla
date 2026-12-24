"use client";

import { useEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import gsap from "gsap";
import { useCanvasTexture } from "@/lib/svg";
import { drawFlame } from "@/art/props";

interface FlameProps {
  position?: [number, number, number];
  scale?: number;
  lit: boolean;
  seed?: number;
}

/** A candle flame — additive sprite with organic flicker. */
export default function Flame({
  position = [0, 0, 0],
  scale = 1,
  lit,
  seed = 1,
}: FlameProps) {
  const outer = useRef<THREE.Group>(null);
  const inner = useRef<THREE.Group>(null);
  const tex = useCanvasTexture(128, 128, drawFlame);

  useEffect(() => {
    const g = inner.current;
    if (!g) return;
    gsap.killTweensOf(g.scale);
    if (lit) {
      g.visible = true;
      gsap.fromTo(
        g.scale,
        { x: 0.001, y: 0.001, z: 0.001 },
        { x: scale, y: scale, z: scale, duration: 0.55, ease: "back.out(2)" }
      );
    } else {
      gsap.to(g.scale, {
        x: 0.001,
        y: 0.001,
        z: 0.001,
        duration: 0.3,
        ease: "power2.in",
        onComplete: () => {
          g.visible = false;
        },
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lit]);

  useFrame((state) => {
    const g = outer.current;
    if (!g || !g.visible) return;
    const t = state.clock.elapsedTime;
    const flick =
      1 +
      0.1 * Math.sin(t * 11 + seed * 7) +
      0.05 * Math.sin(t * 23 + seed * 3) +
      0.04 * Math.sin(t * 37 + seed);
    g.scale.set(0.92 * flick, flick, 1);
    g.rotation.z = Math.sin(t * 7 + seed) * 0.06;
    g.position.x = position[0] + Math.sin(t * 9 + seed) * 0.004;
    g.position.y = position[1] + Math.sin(t * 5 + seed * 2) * 0.003;
    g.position.z = position[2];
  });

  return (
    <group ref={outer} position={position}>
      <group ref={inner} scale={scale}>
        <mesh>
          <planeGeometry args={[0.17, 0.26]} />
          <meshBasicMaterial
            map={tex}
            transparent
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            toneMapped={false}
          />
        </mesh>
      </group>
    </group>
  );
}
