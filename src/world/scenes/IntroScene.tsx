"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import gsap from "gsap";
import RoomShell, { FLOOR_Y } from "./RoomShell";
import Flame from "../effects/Flame";
import Dust from "../effects/Dust";
import Stars from "../effects/Stars";
import { useCanvasTexture, useSvgTexture } from "@/lib/svg";
import {
  drawNightSky,
  drawFog,
  gateSVG,
  wallCatSVG,
  skylineSVG,
} from "@/art/props";

/**
 * Chapter I — the invitation. A moonlit courtyard, a gate, lanterns,
 * a cat on the wall, and the whole night waiting behind it.
 */
export default function IntroScene() {
  const skyTex = useCanvasTexture(1024, 576, (ctx, w, h) => drawNightSky(ctx, w, h, 11));
  const skylineTex = useSvgTexture(skylineSVG(), 900, 300);
  const fogTex = useCanvasTexture(512, 256, drawFog, [2, 1]);
  const gateTex = useSvgTexture(gateSVG(), 600, 520);
  const catTex = useSvgTexture(wallCatSVG(), 440, 320);
  const group = useRef<THREE.Group>(null);
  const fog = useRef<THREE.Mesh>(null);

  // slow breathing entrance for the whole vista
  useEffect(() => {
    const g = group.current;
    if (!g) return;
    gsap.fromTo(
      g.position,
      { y: 0.06 },
      { y: 0, duration: 3.4, ease: "power2.out" }
    );
  }, []);

  useFrame((state) => {
    if (fog.current) {
      const map = (fog.current.material as THREE.MeshBasicMaterial).map;
      if (map) map.offset.x = (state.clock.elapsedTime * 0.014) % 1;
    }
  });

  const lanternPositions: [number, number, number][] = useMemo(
    () => [
      [-1.62, 0.32, -2.35],
      [1.62, 0.32, -2.35],
    ],
    []
  );

  return (
    <group ref={group}>
      {/* night sky */}
      <mesh position={[0, 1.7, -8.5]}>
        <planeGeometry args={[19, 10.6]} />
        <meshBasicMaterial map={skyTex} toneMapped={false} />
      </mesh>
      <Stars count={220} width={16} height={4.5} yBase={0.6} position-z={-6} />
      {/* distant rooftops */}
      {skylineTex && (
        <mesh position={[0, 0.5, -6.2]}>
          <planeGeometry args={[15.4, 5.13]} />
          <meshBasicMaterial map={skylineTex} transparent alphaTest={0.05} toneMapped={false} />
        </mesh>
      )}
      {/* ground */}
      <mesh position={[0, FLOOR_Y - 0.01, -3.2]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[18, 6.4]} />
        <meshStandardMaterial color="#0a0d13" roughness={1} />
      </mesh>
      {/* courtyard wall */}
      <mesh position={[0, -0.5, -2.62]}>
        <planeGeometry args={[17, 1.72]} />
        <meshStandardMaterial color="#0c111a" roughness={0.95} />
      </mesh>
      <mesh position={[0, 0.37, -2.58]}>
        <boxGeometry args={[17, 0.09, 0.1]} />
        <meshStandardMaterial color="#131926" roughness={0.9} />
      </mesh>
      {/* gate */}
      {gateTex && (
        <mesh position={[0, -0.225, -2.5]}>
          <planeGeometry args={[2.6, 2.25]} />
          <meshBasicMaterial map={gateTex} transparent alphaTest={0.1} toneMapped={false} />
        </mesh>
      )}
      <mesh position={[0, -0.35, -2.56]}>
        <planeGeometry args={[1.9, 1.6]} />
        <meshBasicMaterial
          color="#a9c6e8"
          transparent
          opacity={0.1}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
      {/* lanterns */}
      {lanternPositions.map((p, i) => (
        <group key={i} position={p}>
          <mesh position={[0, -0.42, 0]}>
            <boxGeometry args={[0.09, 0.86, 0.09]} />
            <meshStandardMaterial color="#0a0c10" roughness={0.8} metalness={0.4} />
          </mesh>
          <mesh>
            <boxGeometry args={[0.16, 0.22, 0.16]} />
            <meshStandardMaterial color="#12151c" roughness={0.7} metalness={0.5} />
          </mesh>
          <mesh position={[0, 0.14, 0]}>
            <boxGeometry args={[0.2, 0.03, 0.2]} />
            <meshStandardMaterial color="#0a0c10" metalness={0.5} roughness={0.6} />
          </mesh>
          <Flame position={[0, 0.04, 0]} scale={0.62} lit seed={i * 3 + 2} />
          <pointLight color="#ffb35c" intensity={2.2} distance={4.5} decay={1.8} />
        </group>
      ))}
      {/* the cat, keeping watch */}
      {catTex && (
        <mesh position={[3.0, 0.64, -2.5]}>
          <planeGeometry args={[0.92, 0.67]} />
          <meshBasicMaterial map={catTex} transparent alphaTest={0.1} toneMapped={false} />
        </mesh>
      )}
      {/* ground fog */}
      <mesh ref={fog} position={[0, -1.02, -2.35]}>
        <planeGeometry args={[17, 1.6]} />
        <meshBasicMaterial
          map={fogTex}
          transparent
          opacity={0.55}
          depthWrite={false}
          color="#8ea4c4"
        />
      </mesh>
      {/* drifting embers near lanterns + cool dust */}
      <Dust
        count={42}
        area={[5, 1.7, 1.2]}
        center={[0, 0.15, -2.1]}
        color="#f2b04d"
        size={2.0}
        speed={0.18}
      />
      <Dust
        count={90}
        area={[15, 3.6, 3]}
        center={[0, 0.4, -3]}
        color="#9db4d8"
        size={2.2}
        speed={0.12}
      />
      <ambientLight intensity={0.34} color="#2c3852" />
    </group>
  );
}
