"use client";

import { useEffect, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import gsap from "gsap";
import { useStore } from "@/lib/store";
import { useCanvasTexture } from "@/lib/svg";
import { drawGlow } from "@/art/props";

interface HoverableProps {
  label: string;
  children: React.ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  /** height of the floating sparkle indicator above the object origin */
  indicatorY?: number;
  indicatorX?: number;
  indicatorZ?: number;
  indicatorScale?: number;
}

/**
 * Wraps an interactive object: hover feedback, cursor, prompt label and a
 * small floating indicator so Venla always knows what can be touched.
 */
export default function Hoverable({
  label,
  children,
  onClick,
  disabled,
  indicatorY = 0,
  indicatorX = 0,
  indicatorZ = 0,
  indicatorScale = 0.14,
}: HoverableProps) {
  const group = useRef<THREE.Group>(null);
  const dot = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);

  const glowTex = useCanvasTexture(128, 128, (ctx, w, h) =>
    drawGlow(ctx, w, h, "236,209,147")
  );

  useEffect(() => {
    const g = group.current;
    if (!g) return;
    gsap.killTweensOf(g.scale);
    gsap.to(g.scale, {
      x: hovered ? 1.02 : 1,
      y: hovered ? 1.02 : 1,
      z: hovered ? 1.02 : 1,
      duration: hovered ? 0.35 : 0.5,
      ease: "power2.out",
    });
  }, [hovered]);

  useFrame((state) => {
    const m = dot.current;
    if (!m) return;
    m.visible = hovered && !disabled;
    if (hovered) {
      const t = state.clock.elapsedTime;
      m.position.y = indicatorY + Math.sin(t * 2.4) * 0.022;
      m.rotation.z = t * 0.9;
    }
  });

  const blocked = () => {
    const s = useStore.getState();
    return disabled || s.transitioning || !!s.inspect;
  };

  return (
    <group
      ref={group}
      onPointerOver={(e) => {
        e.stopPropagation();
        if (blocked()) return;
        setHovered(true);
        useStore.getState().setHoveredLabel(label);
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={(e) => {
        e.stopPropagation();
        setHovered(false);
        useStore.getState().setHoveredLabel(null);
        document.body.style.cursor = "";
      }}
      onClick={(e) => {
        e.stopPropagation();
        if (blocked()) return;
        onClick?.();
      }}
    >
      {children}
      <mesh
        ref={dot}
        position={[indicatorX, indicatorY, indicatorZ]}
        scale={indicatorScale}
        renderOrder={6}
      >
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial
          map={glowTex}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
          opacity={0.85}
        />
      </mesh>
    </group>
  );
}
