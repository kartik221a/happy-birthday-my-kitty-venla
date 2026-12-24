"use client";

import { useEffect, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import gsap from "gsap";
import { useSvgTexture, useCanvasTexture } from "@/lib/svg";
import { characterArt } from "@/art/characters";
import { drawBlobShadow } from "@/art/props";

interface CharacterProps {
  who: "venla" | "kartik";
  position: [number, number, number];
  rotationY?: number;
  scale?: number;
  celebrate?: boolean;
  walking?: boolean;
}

/**
 * Layered illustrated character: hair-back → body → head (with blink).
 * The same art is used in every scene so the characters stay consistent.
 */
export default function Character({
  who,
  position,
  rotationY = 0,
  scale = 1,
  celebrate = false,
  walking = false,
}: CharacterProps) {
  const art = characterArt[who];
  const bodyTex = useSvgTexture(art.body, 400, 960);
  const hairTex = useSvgTexture(art.hairBack ?? art.body, 300, 560);
  const headOpenTex = useSvgTexture(art.headOpen, 340, 420);
  const headClosedTex = useSvgTexture(art.headClosed, 340, 420);
  const blobTex = useCanvasTexture(128, 64, drawBlobShadow);

  const root = useRef<THREE.Group>(null);
  const breathe = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const [blink, setBlink] = useState(false);
  const celebrating = useRef(false);

  // blink timer
  useEffect(() => {
    let timer: number;
    let closeTimer: number;
    const schedule = () => {
      timer = window.setTimeout(() => {
        setBlink(true);
        closeTimer = window.setTimeout(() => {
          setBlink(false);
          schedule();
        }, 140);
      }, 2200 + Math.random() * 3200);
    };
    schedule();
    return () => {
      window.clearTimeout(timer);
      window.clearTimeout(closeTimer);
    };
  }, []);

  useEffect(() => {
    const g = root.current;
    if (!g) return;
    if (celebrate) {
      celebrating.current = true;
      gsap.killTweensOf(g.position);
      gsap.fromTo(
        g.position,
        { y: 0 },
        {
          y: 0.055,
          duration: 0.17,
          yoyo: true,
          repeat: 7,
          ease: "sine.inOut",
          onComplete: () => {
            g.position.y = 0;
            celebrating.current = false;
          },
        }
      );
    } else {
      celebrating.current = false;
      gsap.killTweensOf(g.position);
      g.position.y = 0;
    }
  }, [celebrate]);

  const phaseSeed = who === "venla" ? 0 : 2.1;

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (breathe.current) {
      breathe.current.scale.y = 1 + 0.0055 * Math.sin(t * 1.15 + phaseSeed);
      breathe.current.rotation.z = walking ? Math.sin(t * 7.5) * 0.02 : 0;
    }
    if (head.current) {
      head.current.position.y = 1.32 + 0.004 * Math.sin(t * 1.15 + phaseSeed);
      head.current.rotation.y = Math.sin(t * 0.35 + phaseSeed) * 0.045;
    }
    if (root.current) {
      if (walking) root.current.position.y = Math.abs(Math.sin(t * 7.5)) * 0.028;
      else if (!celebrating.current) root.current.position.y = 0;
    }
  });

  return (
    <group position={position} rotation-y={rotationY} scale={scale}>
      <mesh position={[0, 0.008, 0.02]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.72, 0.34]} />
        <meshBasicMaterial map={blobTex} transparent depthWrite={false} opacity={0.55} />
      </mesh>
      <group ref={root}>
        <group ref={breathe}>
          {art.hairBack && hairTex && (
            <mesh position={[0, 1.06, -0.014]}>
              <planeGeometry args={[0.44, 0.82]} />
              <meshBasicMaterial map={hairTex} transparent alphaTest={0.12} toneMapped={false} />
            </mesh>
          )}
          {bodyTex && (
            <mesh position={[0, 0.75, 0]}>
              <planeGeometry args={[0.62, 1.5]} />
              <meshBasicMaterial map={bodyTex} transparent alphaTest={0.12} toneMapped={false} />
            </mesh>
          )}
          {headOpenTex && (
            <group ref={head}>
              <mesh position={[0, 0, 0.008]}>
                <planeGeometry args={[0.34, 0.42]} />
                <meshBasicMaterial
                  map={blink && headClosedTex ? headClosedTex : headOpenTex}
                  transparent
                  alphaTest={0.12}
                  toneMapped={false}
                />
              </mesh>
            </group>
          )}
        </group>
      </group>
    </group>
  );
}
