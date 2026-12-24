"use client";

import { ReactNode, useMemo } from "react";
import * as THREE from "three";
import { useCanvasTexture } from "@/lib/svg";
import { drawWallpaper, drawWoodFloor } from "@/art/props";

export const FLOOR_Y = -1.35;

interface RoomShellProps {
  width?: number;
  height?: number;
  wallZ?: number;
  wallColor?: string;
  ambient?: number;
  ambientColor?: string;
  children?: ReactNode;
}

function drawEdgeShade(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const g = ctx.createLinearGradient(0, 0, w, 0);
  g.addColorStop(0, "rgba(2,3,6,0.85)");
  g.addColorStop(1, "rgba(2,3,6,0)");
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

/**
 * Shared gothic room: wallpapered wall, wainscot, wooden floor, soft
 * edge shading. Every interior scene builds on this shell.
 */
export default function RoomShell({
  width = 11,
  height = 3.4,
  wallZ = -1.7,
  wallColor = "#101720",
  ambient = 0.42,
  ambientColor = "#39404f",
  children,
}: RoomShellProps) {
  const wallTex = useCanvasTexture(
    512,
    512,
    (ctx, w, h) => drawWallpaper(ctx, w, h, wallColor),
    [width / 2.8, height / 2.8]
  );
  const floorTex = useCanvasTexture(512, 512, drawWoodFloor, [width / 2.6, 2.4]);
  const edgeTex = useCanvasTexture(256, 32, drawEdgeShade);

  const topShade = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: "#02030a",
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
      }),
    []
  );

  return (
    <group>
      <mesh position={[0, FLOOR_Y + height / 2, wallZ]}>
        <planeGeometry args={[width, height]} />
        <meshStandardMaterial map={wallTex} roughness={0.95} metalness={0} />
      </mesh>
      {/* wainscot */}
      <mesh position={[0, FLOOR_Y + 0.42, wallZ + 0.012]}>
        <planeGeometry args={[width, 0.85]} />
        <meshStandardMaterial color="#1d150d" roughness={0.85} />
      </mesh>
      <mesh position={[0, FLOOR_Y + 0.87, wallZ + 0.02]}>
        <boxGeometry args={[width, 0.05, 0.035]} />
        <meshStandardMaterial color="#3a2c1a" roughness={0.6} metalness={0.15} />
      </mesh>
      {/* crown shading */}
      <mesh position={[0, FLOOR_Y + height - 0.17, wallZ + 0.015]} material={topShade}>
        <planeGeometry args={[width, 0.34]} />
      </mesh>
      {/* floor */}
      <mesh position={[0, FLOOR_Y, 1.1]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[width + 3.4, 5.8]} />
        <meshStandardMaterial map={floorTex} roughness={0.92} />
      </mesh>
      {/* edge shading */}
      <mesh position={[-width / 2 + 0.6, FLOOR_Y + height / 2, wallZ + 0.2]}>
        <planeGeometry args={[2.4, height]} />
        <meshBasicMaterial
          map={edgeTex}
          transparent
          opacity={0.8}
          depthWrite={false}
          color="#02030a"
        />
      </mesh>
      <mesh
        position={[width / 2 - 0.6, FLOOR_Y + height / 2, wallZ + 0.2]}
        rotation={[0, Math.PI, 0]}
      >
        <planeGeometry args={[2.4, height]} />
        <meshBasicMaterial
          map={edgeTex}
          transparent
          opacity={0.8}
          depthWrite={false}
          color="#02030a"
        />
      </mesh>
      <ambientLight intensity={ambient} color={ambientColor} />
      {children}
    </group>
  );
}
