"use client";

import { useEffect, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import gsap from "gsap";
import { useCanvasTexture, useSvgTexture } from "@/lib/svg";
import { drawBlobShadow, drawStripes, drawGlow } from "@/art/props";
import { useStore } from "@/lib/store";
import { catToasts } from "@/content/content";
import { audio } from "@/lib/audio";

const catBodySVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 150">
  <g fill="#07090d">
    <path d="M66,50 L56,58 L62,72 L72,68 Z"/>
    <path d="M94,46 L106,52 L102,66 L92,64 Z"/>
    <circle cx="82" cy="70" r="21"/>
    <path d="M84,84 C68,92 60,110 62,142 L152,142 C158,112 146,90 126,84 C112,80 96,78 84,84 Z"/>
    <path d="M70,106 C68,120 68,132 70,142 L84,142 C81,130 81,118 84,108 Z"/>
  </g>
  <path d="M60,74 L40,70 M60,78 L40,84" stroke="rgba(220,224,235,0.16)" stroke-width="1.6"/>
  <path d="M66,88 Q82,96 98,88" stroke="#c9a45c" stroke-width="3" fill="none" opacity="0.75"/>
  <circle cx="82" cy="95" r="3.4" fill="#c9a45c" opacity="0.9"/>
</svg>`;

const catTailSVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 60">
  <path d="M4,50 C28,48 44,36 50,18 C53,9 63,8 62,17 C58,40 36,56 6,58 Z" fill="#07090d"/>
</svg>`;

interface CatProps {
  position: [number, number, number];
  rotationY?: number;
  scale?: number;
  interactive?: boolean;
  celebrate?: boolean;
}

/** The black cat — part of the world, keeper of small secrets. */
export default function Cat({
  position,
  rotationY = 0,
  scale = 1,
  interactive = false,
  celebrate = false,
}: CatProps) {
  const bodyTex = useSvgTexture(catBodySVG, 400, 300);
  const tailTex = useSvgTexture(catTailSVG, 240, 120);

  const blobTex = useCanvasTexture(128, 64, drawBlobShadow);
  const stripeTex = useCanvasTexture(64, 64, drawStripes);
  const heartTex = useCanvasTexture(96, 96, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "#d76a7a";
    ctx.beginPath();
    ctx.moveTo(w / 2, h * 0.82);
    ctx.bezierCurveTo(w * 0.05, h * 0.5, w * 0.12, h * 0.12, w / 2, h * 0.3);
    ctx.bezierCurveTo(w * 0.88, h * 0.12, w * 0.95, h * 0.5, w / 2, h * 0.82);
    ctx.fill();
  });
  const glowTex = useCanvasTexture(96, 96, (ctx, w, h) => drawGlow(ctx, w, h, "242,176,77"));

  const tail = useRef<THREE.Group>(null);
  const bodyGroup = useRef<THREE.Group>(null);
  const eyeL = useRef<THREE.Mesh>(null);
  const eyeR = useRef<THREE.Mesh>(null);
  const hat = useRef<THREE.Group>(null);
  const hearts = useRef<(THREE.Mesh | null)[]>([]);
  const [blink, setBlink] = useState(false);
  const toastIdx = useRef(0);

  useEffect(() => {
    let t1: number, t2: number;
    const loop = () => {
      t1 = window.setTimeout(() => {
        setBlink(true);
        t2 = window.setTimeout(() => {
          setBlink(false);
          loop();
        }, 130);
      }, 2600 + Math.random() * 3600);
    };
    loop();
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, []);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (tail.current) {
      tail.current.rotation.z = Math.sin(t * 1.35) * 0.16 - 0.08;
    }
    if (bodyGroup.current) {
      bodyGroup.current.scale.y = 1 + 0.006 * Math.sin(t * 1.6);
    }
    const eyeScale = blink ? 0.12 : 1 + 0.1 * Math.sin(t * 2.1);
    if (eyeL.current) eyeL.current.scale.y = eyeScale;
    if (eyeR.current) eyeR.current.scale.y = eyeScale;
    if (hat.current && hat.current.visible) {
      hat.current.rotation.z = 0.18 + Math.sin(t * 5) * 0.05;
    }
  });

  const pet = () => {
    if (!interactive) return;
    audio.sfx("purr");
    useStore
      .getState()
      .showToast(catToasts[toastIdx.current++ % catToasts.length]);
    hearts.current.forEach((m, i) => {
      if (!m) return;
      const mat = m.material as THREE.MeshBasicMaterial;
      gsap.killTweensOf(m.position);
      gsap.killTweensOf(mat);
      m.position.set(
        (Math.random() - 0.5) * 0.14,
        0.3 + Math.random() * 0.06,
        0.02
      );
      mat.opacity = 0.9;
      m.visible = true;
      gsap.to(m.position, {
        y: "+=0.24",
        x: "+=0.04",
        duration: 1.3,
        delay: i * 0.07,
        ease: "sine.out",
      });
      gsap.to(mat, {
        opacity: 0,
        duration: 1.3,
        delay: i * 0.07,
        onComplete: () => {
          m.visible = false;
        },
      });
    });
  };

  return (
    <group
      position={position}
      rotation-y={rotationY}
      scale={scale}
      onClick={
        interactive
          ? (e) => {
              e.stopPropagation();
              if (useStore.getState().transitioning || useStore.getState().inspect) return;
              document.body.style.cursor = "";
              useStore.getState().setHoveredLabel(null);
              pet();
            }
          : undefined
      }
      onPointerOver={
        interactive
          ? (e) => {
              e.stopPropagation();
              if (useStore.getState().transitioning || useStore.getState().inspect) return;
              useStore.getState().setHoveredLabel("the black cat");
              document.body.style.cursor = "pointer";
            }
          : undefined
      }
      onPointerOut={
        interactive
          ? (e) => {
              e.stopPropagation();
              useStore.getState().setHoveredLabel(null);
              document.body.style.cursor = "";
            }
          : undefined
      }
    >
      <mesh position={[0, 0.006, 0.01]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.62, 0.26]} />
        <meshBasicMaterial map={blobTex} transparent depthWrite={false} opacity={0.5} />
      </mesh>
      <group ref={bodyGroup}>
        <group ref={tail} position={[-0.2, 0.02, 0]}>
          {tailTex && (
            <mesh position={[0.13, 0.1, 0]}>
              <planeGeometry args={[0.3, 0.15]} />
              <meshBasicMaterial map={tailTex} transparent alphaTest={0.12} toneMapped={false} />
            </mesh>
          )}
        </group>
        {bodyTex && (
          <mesh position={[0.05, 0.19, 0]}>
            <planeGeometry args={[0.5, 0.375]} />
            <meshBasicMaterial map={bodyTex} transparent alphaTest={0.12} toneMapped={false} />
          </mesh>
        )}
        {/* glowing eyes */}
        <mesh ref={eyeL} position={[-0.06, 0.26, 0.01]}>
          <planeGeometry args={[0.036, 0.011]} />
          <meshBasicMaterial color="#f2b04d" toneMapped={false} />
        </mesh>
        <mesh ref={eyeR} position={[0.03, 0.26, 0.01]}>
          <planeGeometry args={[0.036, 0.011]} />
          <meshBasicMaterial color="#f2b04d" toneMapped={false} />
        </mesh>
        {/* party hat appears at the celebration */}
        <group ref={hat} position={[0.02, 0.35, 0]} visible={false}>
          <mesh rotation={[0, 0, 0.18]}>
            <coneGeometry args={[0.042, 0.12, 18]} />
            <meshBasicMaterial map={stripeTex} toneMapped={false} />
          </mesh>
          <mesh position={[0.018, 0.075, 0]} scale={0.02}>
            <sphereGeometry args={[1, 8, 8]} />
            <meshBasicMaterial color="#e8dcc6" toneMapped={false} />
          </mesh>
        </group>
      </group>
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <mesh
          key={i}
          ref={(m) => {
            hearts.current[i] = m;
          }}
          position={[0, 0.3, 0.02]}
          scale={0.05}
          visible={false}
          renderOrder={8}
        >
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial
            map={heartTex}
            transparent
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      ))}
      <mesh position={[0, 0.3, -0.01]} scale={0.14} visible={interactive}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial
          map={glowTex}
          transparent
          opacity={0.16}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}
