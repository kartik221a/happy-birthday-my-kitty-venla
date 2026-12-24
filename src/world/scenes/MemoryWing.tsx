"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import gsap from "gsap";
import RoomShell, { FLOOR_Y } from "./RoomShell";
import Hoverable from "../Hoverable";
import Flame from "../effects/Flame";
import Dust from "../effects/Dust";
import Snow from "../effects/Snow";
import { useCanvasTexture, useSvgTexture, mulberry32 } from "@/lib/svg";
import {
  drawCarpet,
  paintingSVG,
  photoArtSVG,
  plaqueSVG,
  parchmentSVG,
} from "@/art/props";
import { useStore, motionState, type MemoryRoomId } from "@/lib/store";
import { audio } from "@/lib/audio";
import { memoryRooms, libraryLetter, hiddenBook, keepsakeGift, gramophoneToast, prompts, chapters } from "@/content/content";

// ---------------------------------------------------------------------------
// shared door
// ---------------------------------------------------------------------------

function Door({
  x,
  name,
  plaque,
  tint = "#171009",
  glow = 0,
  locked = false,
  onClick,
}: {
  x: number;
  name: string;
  plaque: "moon" | "book" | "note" | "star";
  tint?: string;
  glow?: number;
  locked?: boolean;
  onClick?: () => void;
}) {
  const plaqueTex = useSvgTexture(plaqueSVG(plaque), 128, 128);
  return (
    <group>
      <group position={[x, FLOOR_Y, -1.55]}>
        {[-0.42, 0.42].map((dx, i) => (
          <mesh key={i} position={[dx, 1.08, 0]}>
            <boxGeometry args={[0.09, 2.16, 0.12]} />
            <meshStandardMaterial color="#241a12" roughness={0.6} />
          </mesh>
        ))}
        <mesh position={[0, 2.2, 0]}>
          <boxGeometry args={[0.94, 0.1, 0.14]} />
          <meshStandardMaterial color="#241a12" roughness={0.6} />
        </mesh>
        <mesh position={[0, 1.04, -0.02]}>
          <boxGeometry args={[0.76, 2.08, 0.05]} />
          <meshStandardMaterial color={tint} roughness={0.78} />
        </mesh>
        {[1.52, 0.78].map((y, i) => (
          <mesh key={i} position={[0, y, 0.012]}>
            <boxGeometry args={[0.52, 0.6, 0.018]} />
            <meshStandardMaterial color="#221812" roughness={0.8} />
          </mesh>
        ))}
        <mesh position={[-0.27, 1.04, 0.05]}>
          <sphereGeometry args={[0.026, 12, 12]} />
          <meshStandardMaterial color="#c9a45c" metalness={0.7} roughness={0.3} />
        </mesh>
        {plaqueTex && (
          <mesh position={[0, 2.38, 0.02]}>
            <planeGeometry args={[0.19, 0.19]} />
            <meshBasicMaterial map={plaqueTex} transparent toneMapped={false} />
          </mesh>
        )}
        <mesh position={[0, 1.1, -0.06]}>
          <planeGeometry args={[1.15, 2.5]} />
          <meshBasicMaterial
            color="#ffd9a0"
            transparent
            opacity={glow}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      </group>
      <Hoverable
        label={name}
        disabled={locked}
        onClick={onClick}
        indicatorX={x}
        indicatorY={FLOOR_Y + 2.55}
        indicatorZ={-1.5}
      >
        <mesh position={[x, FLOOR_Y + 1.08, -1.5]} visible={false}>
          <planeGeometry args={[0.9, 2.2]} />
          <meshBasicMaterial />
        </mesh>
      </Hoverable>
    </group>
  );
}

// ---------------------------------------------------------------------------
// shared painting
// ---------------------------------------------------------------------------

function Painting({ kind, position, width, height }: {
  kind: "tree" | "portrait" | "cathedral";
  position: [number, number, number];
  width: number;
  height: number;
}) {
  const tex = useSvgTexture(paintingSVG(kind), 300, 380);
  return (
    <group position={position}>
      {tex && (
        <mesh>
          <planeGeometry args={[width, height]} />
          <meshBasicMaterial map={tex} toneMapped={false} />
        </mesh>
      )}
      <mesh position={[0, 0, -0.004]}>
        <planeGeometry args={[width + 0.06, height + 0.06]} />
        <meshStandardMaterial color="#241a12" roughness={0.55} metalness={0.2} />
      </mesh>
    </group>
  );
}

// ---------------------------------------------------------------------------
// Gallery
// ---------------------------------------------------------------------------

function GalleryFrame({
  x,
  item,
  oval,
}: {
  x: number;
  item: { title: string; caption?: string; body: string; src?: string; art: string };
  oval: boolean;
}) {
  const artTex = useSvgTexture(photoArtSVG(item.art), 400, 300);
  const w = oval ? 0.62 : 0.8;
  const h = oval ? 0.8 : 0.66;
  const y = 0.48;
  return (
    <Hoverable
      label={item.title}
      onClick={() =>
        useStore.getState().setInspect({
          title: item.title,
          caption: item.caption,
          body: item.body,
          image: item.src,
          fallbackArt: photoArtSVG(item.art),
        })
      }
      indicatorX={x}
      indicatorY={FLOOR_Y + y + (oval ? 0.62 : 0.52)}
      indicatorZ={-1.6}
    >
      <group position={[x, FLOOR_Y + y, -1.64]}>
        <mesh position={[0, 0, -0.01]}>
          <planeGeometry args={[w + 0.07, h + 0.07]} />
          <meshStandardMaterial color="#241a12" roughness={0.5} metalness={0.25} />
        </mesh>
        {artTex && (
          <mesh>
            <planeGeometry args={[w, h]} />
            <meshBasicMaterial map={artTex} toneMapped={false} />
          </mesh>
        )}
        {oval && (
          <mesh scale={[w / 0.62, h / 0.62, 1]}>
            <torusGeometry args={[0.31, 0.032, 8, 40]} />
            <meshStandardMaterial color="#c9a45c" metalness={0.6} roughness={0.35} />
          </mesh>
        )}
        {/* picture light */}
        <mesh position={[0, h / 2 + 0.14, 0.08]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.012, 0.012, w * 0.6, 8]} />
          <meshStandardMaterial color="#0e1116" metalness={0.5} roughness={0.4} />
        </mesh>
        <mesh position={[0, h / 2 + 0.1, 0.16]} rotation={[Math.PI / 2.6, 0, 0]}>
          <planeGeometry args={[w * 0.7, 0.16]} />
          <meshBasicMaterial
            color="#ffe9c4"
            transparent
            opacity={0.28}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      </group>
    </Hoverable>
  );
}

function GalleryRoom() {
  const items = memoryRooms[0].items ?? [];
  useEffect(() => {
    useStore.getState().setPrompt("moments, framed and waiting");
    audio.playFor("memories", 1.6);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <RoomShell width={11} height={3.3} ambient={0.34} wallColor="#131922">
      {items.map((it, i) => (
        <GalleryFrame key={it.id} x={-4.2 + i * 2.1} item={it} oval={i % 2 === 1} />
      ))}
      <Dust count={70} area={[10, 2.8, 3]} center={[0, 0.2, 0]} color="#d8c9a2" size={2.1} speed={0.16} />
      <pointLight position={[0, 1.6, 2.2]} color="#e8d9b8" intensity={4.4} distance={9} decay={1.7} />
      <BackDoor x={-5.15} />
    </RoomShell>
  );
}

// ---------------------------------------------------------------------------
// Library
// ---------------------------------------------------------------------------

const BOOK_COLORS = ["#3c1220", "#1d4b46", "#2c2416", "#26303e", "#4a2a1a", "#3e1e2e", "#1e2a20"];

function Bookshelf({ x, tint }: { x: number; tint?: string }) {
  const instanced = useRef<THREE.InstancedMesh>(null);

  useEffect(() => {
    const mesh = instanced.current;
    if (!mesh) return;
    const rnd = mulberry32(Math.floor(x * 100 + 7));
    const dummy = new THREE.Object3D();
    let idx = 0;
    for (let s = 0; s < 4; s++) {
      for (let b = 0; b < 16; b++) {
        dummy.position.set(-0.62 + b * 0.082 + rnd() * 0.012, 0.42 + s * 0.52 + 0.12, 0.03);
        const h = 0.3 + rnd() * 0.16;
        dummy.scale.set(0.05 + rnd() * 0.024, h, 0.2);
        dummy.rotation.z = rnd() < 0.06 ? 0.12 : 0;
        dummy.updateMatrix();
        mesh.setMatrixAt(idx, dummy.matrix);
        mesh.setColorAt(
          idx,
          new THREE.Color(BOOK_COLORS[Math.floor(rnd() * BOOK_COLORS.length)]).offsetHSL(0, 0, (rnd() - 0.5) * 0.06)
        );
        idx++;
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [x]);

  return (
    <group position={[x, FLOOR_Y, -1.5]}>
      <mesh position={[0, 1.06, -0.02]}>
        <boxGeometry args={[1.5, 2.12, 0.08]} />
        <meshStandardMaterial color={tint ?? "#191009"} roughness={0.8} />
      </mesh>
      {[0.2, 0.72, 1.24, 1.76].map((y, i) => (
        <mesh key={i} position={[0, y, 0.06]}>
          <boxGeometry args={[1.44, 0.045, 0.3]} />
          <meshStandardMaterial color="#2e2117" roughness={0.7} />
        </mesh>
      ))}
      {[-0.72, 0.72].map((dx, i) => (
        <mesh key={i} position={[dx, 1.06, 0.06]}>
          <boxGeometry args={[0.07, 2.12, 0.3]} />
          <meshStandardMaterial color="#2e2117" roughness={0.7} />
        </mesh>
      ))}
      <mesh position={[0, 2.16, 0.06]}>
        <boxGeometry args={[1.5, 0.07, 0.32]} />
        <meshStandardMaterial color="#3a2c1a" roughness={0.65} />
      </mesh>
      <instancedMesh ref={instanced} args={[undefined, undefined, 64]} position={[0, 0, 0.02]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial roughness={0.85} />
      </instancedMesh>
    </group>
  );
}

function LibraryRoom() {
  const parchment = useSvgTexture(parchmentSVG(), 512, 680);
  const letter = libraryLetter;
  useEffect(() => {
    useStore.getState().setPrompt("every conversation, shelved");
    audio.playFor("memories", 1.6);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <RoomShell width={11} height={3.3} ambient={0.3} wallColor="#101724">
      <Bookshelf x={-4.3} />
      <Bookshelf x={-2.6} tint="#1e1410" />
      <Bookshelf x={-0.9} />

      {/* hidden book */}
      <Hoverable
        label="a book, wedged the wrong way round"
        onClick={() => useStore.getState().setInspect(hiddenBook)}
        indicatorX={-2.1}
        indicatorY={FLOOR_Y + 1.9}
        indicatorZ={-1.4}
      >
        <mesh position={[-2.1, FLOOR_Y + 1.62, -1.42]} rotation={[0, 0, 0.06]}>
          <boxGeometry args={[0.05, 0.3, 0.18]} />
          <meshStandardMaterial color="#8e3a52" roughness={0.5} emissive="#4a1626" emissiveIntensity={0.55} />
        </mesh>
      </Hoverable>

      {/* desk with letter */}
      <group position={[3.3, FLOOR_Y, -1.1]}>
        <mesh position={[0, 0.62, 0]}>
          <boxGeometry args={[1.5, 0.06, 0.7]} />
          <meshStandardMaterial color="#2e2117" roughness={0.6} />
        </mesh>
        {[-0.6, 0.6].map((dx, i) => (
          <mesh key={i} position={[dx, 0.3, 0]}>
            <boxGeometry args={[0.08, 0.62, 0.6]} />
            <meshStandardMaterial color="#241a12" roughness={0.7} />
          </mesh>
        ))}
        {parchment && (
          <mesh position={[-0.2, 0.655, 0.05]} rotation={[-Math.PI / 2, 0, 0.2]}>
            <planeGeometry args={[0.42, 0.55]} />
            <meshBasicMaterial map={parchment} toneMapped={false} />
          </mesh>
        )}
        <mesh position={[0.52, 0.72, 0.18]}>
          <cylinderGeometry args={[0.016, 0.02, 0.16, 8]} />
          <meshStandardMaterial color="#e6dbc2" roughness={0.5} />
        </mesh>
        <Flame position={[0.52, 0.84, 0.18]} scale={0.5} lit seed={31} />
        <pointLight position={[0.52, 0.9, 0.2]} color="#ffab52" intensity={2.2} distance={4} decay={1.7} />
        <Hoverable
          label={letter.caption}
          onClick={() => useStore.getState().setInspect(letter)}
          indicatorX={3.1}
          indicatorY={FLOOR_Y + 0.95}
          indicatorZ={-1.05}
        >
          <mesh position={[0, 0.8, 0]} visible={false}>
            <planeGeometry args={[1.6, 0.9]} />
            <meshBasicMaterial />
          </mesh>
        </Hoverable>
      </group>

      {/* globe on a shelf */}
      <Hoverable
        label="a well-worn globe"
        onClick={() => {
          audio.sfx("sparkle");
        }}
        indicatorX={0.9}
        indicatorY={FLOOR_Y + 2.35}
        indicatorZ={-1.4}
      >
        <Globe position={[0.9, FLOOR_Y + 2.26, -1.42]} />
      </Hoverable>

      {/* window with snow */}
      <group position={[5.0, 0.2, -1.62]}>
        <mesh position={[0, 0.1, -0.03]}>
          <planeGeometry args={[0.9, 1.4]} />
          <meshBasicMaterial color="#16233a" />
        </mesh>
        {[-0.44, 0.44].map((dx, i) => (
          <mesh key={i} position={[dx, 0.1, 0]}>
            <boxGeometry args={[0.06, 1.5, 0.07]} />
            <meshStandardMaterial color="#241a12" roughness={0.6} />
          </mesh>
        ))}
        <mesh position={[0, 0.82, 0]}>
          <boxGeometry args={[0.94, 0.06, 0.07]} />
          <meshStandardMaterial color="#241a12" roughness={0.6} />
        </mesh>
        <mesh position={[0, -0.62, 0.03]}>
          <boxGeometry args={[1.05, 0.08, 0.22]} />
          <meshStandardMaterial color="#2e2117" roughness={0.7} />
        </mesh>
      </group>
      <Snow count={90} area={[2.4, 3, 1]} center={[5.0, 1.1, -1.45]} speed={0.32} size={1.8} />

      <Dust count={60} area={[10, 2.6, 3]} center={[0, 0.3, 0]} color="#c9b98e" size={2} speed={0.14} />
      <pointLight position={[-1.5, 1.7, 2.4]} color="#d9c9a5" intensity={3.6} distance={9} decay={1.7} />
      <BackDoor x={-5.15} />
    </RoomShell>
  );
}

function Globe({ position }: { position: [number, number, number] }) {
  const g = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (g.current) g.current.rotation.y = state.clock.elapsedTime * 0.14;
  });
  return (
    <group position={position}>
      <mesh position={[0, -0.12, 0]}>
        <cylinderGeometry args={[0.08, 0.1, 0.06, 12]} />
        <meshStandardMaterial color="#241a12" roughness={0.5} metalness={0.3} />
      </mesh>
      <group ref={g}>
        <mesh>
          <sphereGeometry args={[0.13, 20, 20]} />
          <meshStandardMaterial color="#1d4b46" roughness={0.5} metalness={0.2} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.135, 0.008, 6, 32]} />
          <meshStandardMaterial color="#c9a45c" metalness={0.7} roughness={0.3} />
        </mesh>
      </group>
      <mesh position={[0.135, 0, 0]} rotation={[0, 0, Math.PI / 8]}>
        <cylinderGeometry args={[0.006, 0.006, 0.3, 6]} />
        <meshStandardMaterial color="#c9a45c" metalness={0.6} roughness={0.35} />
      </mesh>
    </group>
  );
}

// ---------------------------------------------------------------------------
// Keepsake room
// ---------------------------------------------------------------------------

function Gramophone({ position }: { position: [number, number, number] }) {
  const horn = useRef<THREE.Group>(null);
  const spin = useRef(false);
  useFrame((state) => {
    if (horn.current && spin.current) {
      horn.current.rotation.z = Math.sin(state.clock.elapsedTime * 9) * 0.05;
    } else if (horn.current) {
      horn.current.rotation.z = Math.sin(state.clock.elapsedTime * 1.2) * 0.012;
    }
  });
  const play = () => {
    audio.sfx("gramophone");
    spin.current = true;
    window.setTimeout(() => (spin.current = false), 3800);
    useStore.getState().showToast(gramophoneToast);
  };
  return (
    <Hoverable
      label="the gramophone"
      onClick={play}
      indicatorX={position[0]}
      indicatorY={position[1] + 0.5}
      indicatorZ={position[2]}
    >
      <group position={position}>
        <mesh position={[0, 0.09, 0]}>
          <boxGeometry args={[0.34, 0.18, 0.26]} />
          <meshStandardMaterial color="#241a12" roughness={0.55} />
        </mesh>
        <mesh position={[0, 0.2, 0]}>
          <cylinderGeometry args={[0.13, 0.14, 0.03, 20]} />
          <meshStandardMaterial color="#c9a45c" metalness={0.7} roughness={0.3} />
        </mesh>
        <group ref={horn} position={[0.02, 0.24, -0.02]}>
          <mesh position={[0, 0.16, 0]} rotation={[0.7, 0, -0.35]}>
            <coneGeometry args={[0.14, 0.3, 20, 1, true]} />
            <meshStandardMaterial color="#b8924f" metalness={0.75} roughness={0.3} side={THREE.DoubleSide} />
          </mesh>
        </group>
        <mesh position={[-0.14, 0.24, 0.08]} rotation={[0, 0, 0.6]}>
          <cylinderGeometry args={[0.008, 0.008, 0.12, 6]} />
          <meshStandardMaterial color="#c9a45c" metalness={0.7} roughness={0.3} />
        </mesh>
      </group>
    </Hoverable>
  );
}

function KeepsakeRoom() {
  const [giftOpen, setGiftOpen] = useState(false);
  const lid = useRef<THREE.Group>(null);
  const innerGlow = useRef<THREE.Mesh>(null);
  const globe = useRef<THREE.Group>(null);

  const openGift = () => {
    if (!giftOpen && lid.current) {
      setGiftOpen(true);
      audio.sfx("sparkle");
      gsap.to(lid.current.rotation, { z: -1.9, x: 0.4, duration: 1.1, ease: "back.out(1.4)" });
      gsap.to(lid.current.position, { y: "+=0.16", z: "-=0.1", duration: 1.1, ease: "back.out(1.4)" });
      if (innerGlow.current) {
        gsap.fromTo(
          (innerGlow.current.material as THREE.MeshBasicMaterial),
          { opacity: 0 },
          { opacity: 0.75, duration: 1.2, delay: 0.5 }
        );
      }
    }
    window.setTimeout(() => useStore.getState().setInspect(keepsakeGift), giftOpen ? 0 : 1000);
  };

  const shakeGlobe = () => {
    audio.sfx("sparkle");
    if (globe.current) {
      gsap.fromTo(
        globe.current.rotation,
        { z: 0 },
        { z: 0.22, duration: 0.12, yoyo: true, repeat: 7, ease: "sine.inOut" }
      );
    }
  };

  useEffect(() => {
    useStore.getState().setPrompt("small things, kept");
    audio.playFor("memories", 1.6);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <RoomShell width={11} height={3.3} ambient={0.36} wallColor="#161527">
      <Gramophone position={[-2.9, FLOOR_Y, -1.15]} />
      <mesh position={[-2.9, FLOOR_Y + 0.32, -1.15]}>
        <boxGeometry args={[0.5, 0.62, 0.4]} />
        <meshStandardMaterial color="#2e2117" roughness={0.65} />
      </mesh>

      {/* gift table */}
      <group position={[0.6, FLOOR_Y, -1.05]}>
        <mesh position={[0, 0.55, 0]}>
          <boxGeometry args={[1.1, 0.05, 0.6]} />
          <meshStandardMaterial color="#2e2117" roughness={0.6} />
        </mesh>
        {[-0.45, 0.45].map((dx, i) => (
          <mesh key={i} position={[dx, 0.27, 0]}>
            <boxGeometry args={[0.07, 0.55, 0.5]} />
            <meshStandardMaterial color="#241a12" roughness={0.7} />
          </mesh>
        ))}
        <group position={[-0.1, 0.575, 0]}>
          <mesh>
            <boxGeometry args={[0.3, 0.2, 0.26]} />
            <meshStandardMaterial color="#3c1220" roughness={0.55} />
          </mesh>
          <mesh>
            <boxGeometry args={[0.315, 0.03, 0.06]} />
            <meshStandardMaterial color="#c9a45c" metalness={0.5} roughness={0.35} />
          </mesh>
          <mesh>
            <boxGeometry args={[0.06, 0.03, 0.275]} />
            <meshStandardMaterial color="#c9a45c" metalness={0.5} roughness={0.35} />
          </mesh>
          <group ref={lid} position={[0, 0.115, 0]}>
            <mesh position={[0, 0.02, 0]}>
              <boxGeometry args={[0.32, 0.05, 0.28]} />
              <meshStandardMaterial color="#4a1a2c" roughness={0.55} />
            </mesh>
            <mesh position={[0, 0.06, 0]}>
              <sphereGeometry args={[0.03, 10, 10]} />
              <meshStandardMaterial color="#c9a45c" metalness={0.6} roughness={0.3} />
            </mesh>
          </group>
          <mesh ref={innerGlow} position={[0, 0.1, 0]}>
            <planeGeometry args={[0.3, 0.2]} />
            <meshBasicMaterial
              color="#ffd9a0"
              transparent
              opacity={0}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
              toneMapped={false}
            />
          </mesh>
        </group>
        <Hoverable
          label="a small box, not entirely surprising"
          onClick={openGift}
          indicatorX={0.5}
          indicatorY={FLOOR_Y + 0.85}
          indicatorZ={-1.05}
        >
          <mesh position={[0, 0.75, 0]} visible={false}>
            <planeGeometry args={[1.1, 0.8]} />
            <meshBasicMaterial />
          </mesh>
        </Hoverable>
        <mesh position={[0.4, 0.6, 0.1]}>
          <cylinderGeometry args={[0.016, 0.02, 0.14, 8]} />
          <meshStandardMaterial color="#e6dbc2" roughness={0.5} />
        </mesh>
        <Flame position={[0.4, 0.71, 0.1]} scale={0.48} lit seed={41} />
      </group>

      {/* trinket shelf */}
      <group position={[3.6, FLOOR_Y, -1.5]}>
        <mesh position={[0, 1.5, 0]}>
          <boxGeometry args={[1.7, 0.05, 0.3]} />
          <meshStandardMaterial color="#2e2117" roughness={0.65} />
        </mesh>
        {[-0.6, 0.6].map((dx, i) => (
          <mesh key={i} position={[dx, 1.0, 0]}>
            <boxGeometry args={[0.05, 1.0, 0.24]} />
            <meshStandardMaterial color="#241a12" roughness={0.7} />
          </mesh>
        ))}
        {/* snow globe */}
        <Hoverable
          label="a snow globe"
          onClick={shakeGlobe}
          indicatorX={3.3}
          indicatorY={FLOOR_Y + 1.85}
          indicatorZ={-1.5}
        >
          <group ref={globe} position={[-0.3, 1.66, 0]}>
            <mesh position={[0, -0.1, 0]}>
              <cylinderGeometry args={[0.09, 0.11, 0.07, 12]} />
              <meshStandardMaterial color="#241a12" roughness={0.5} />
            </mesh>
            <mesh>
              <sphereGeometry args={[0.1, 18, 18]} />
              <meshStandardMaterial color="#9fc3e8" transparent opacity={0.32} roughness={0.15} />
            </mesh>
            <mesh position={[0, -0.06, 0]}>
              <coneGeometry args={[0.045, 0.09, 8]} />
              <meshStandardMaterial color="#1d4b46" roughness={0.6} />
            </mesh>
          </group>
        </Hoverable>
        <Painting kind="cathedral" position={[0.45, 1.68, 0.02]} width={0.3} height={0.38} />
      </group>

      <Dust count={70} area={[10, 2.8, 3]} center={[0, 0.4, 0]} color="#e6c9a2" size={2.2} speed={0.18} />
      <pointLight position={[0.6, 1.6, 2.2]} color="#e8c9a0" intensity={4} distance={9} decay={1.7} />
      <BackDoor x={-5.15} />
    </RoomShell>
  );
}

// ---------------------------------------------------------------------------
// Corridor
// ---------------------------------------------------------------------------

function BackDoor({ x }: { x: number }) {
  const back = () => {
    audio.sfx("door");
    motionState.walkTargetX = x + 0.7;
    window.setTimeout(() => {
      useStore.getState().softTransition(() => useStore.getState().returnToCorridor());
    }, 650);
  };
  return (
    <group>
      <group position={[x, FLOOR_Y, -1.55]}>
        <mesh position={[0, 1.08, -0.01]}>
          <boxGeometry args={[0.7, 2.16, 0.04]} />
          <meshStandardMaterial color="#131018" roughness={0.8} />
        </mesh>
        {[-0.38, 0.38].map((dx, i) => (
          <mesh key={i} position={[dx, 1.08, 0.01]}>
            <boxGeometry args={[0.07, 2.16, 0.1]} />
            <meshStandardMaterial color="#241a12" roughness={0.6} />
          </mesh>
        ))}
      </group>
      <Hoverable
        label="back to the corridor"
        onClick={back}
        indicatorX={x}
        indicatorY={FLOOR_Y + 2.4}
        indicatorZ={-1.5}
      >
        <mesh position={[x, FLOOR_Y + 1.08, -1.5]} visible={false}>
          <planeGeometry args={[0.8, 2.2]} />
          <meshBasicMaterial />
        </mesh>
      </Hoverable>
    </group>
  );
}

function Arch({ x }: { x: number }) {
  return (
    <group position={[x, FLOOR_Y, -1.58]}>
      {[-0.55, 0.55].map((dx, i) => (
        <mesh key={i} position={[dx, 0.85, 0]}>
          <boxGeometry args={[0.12, 1.7, 0.14]} />
          <meshStandardMaterial color="#1a1410" roughness={0.8} />
        </mesh>
      ))}
      <mesh position={[0, 1.72, 0]}>
        <torusGeometry args={[0.55, 0.065, 8, 24, Math.PI]} />
        <meshStandardMaterial color="#1a1410" roughness={0.8} />
      </mesh>
      <mesh position={[0, 1.05, 0.05]}>
        <planeGeometry args={[1.1, 1.4]} />
        <meshBasicMaterial color="#05060a" />
      </mesh>
      <Flame position={[0, 0.6, 0.12]} scale={0.45} lit seed={x * 5} />
      <pointLight position={[0, 0.7, 0.3]} color="#ffab52" intensity={1.6} distance={3.5} decay={1.7} />
    </group>
  );
}

export default function MemoryWing() {
  const active = useStore((s) => s.activeMemoryRoom);
  const visited = useStore((s) => s.roomsVisited);
  const corridorCarpet = useCanvasTexture(256, 256, drawCarpet, [1, 3]);

  useEffect(() => {
    if (active === "corridor") {
      const all = visited.length >= 3;
      useStore.getState().setPrompt(all ? prompts.auroraHint : prompts.corridor);
      audio.playFor("memories", 2);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  const goRoom = (id: MemoryRoomId, x: number) => {
    audio.sfx("door");
    motionState.walkTargetX = x - 0.65;
    window.setTimeout(() => {
      useStore.getState().softTransition(() => useStore.getState().enterMemoryRoom(id));
    }, 700);
  };

  const goAurora = () => {
    audio.sfx("door");
    motionState.walkTargetX = 4.8;
    window.setTimeout(() => {
      audio.playFor("aurora", 4.5);
      useStore.getState().transitionTo("aurora", chapters.aurora);
    }, 900);
  };

  const glowForAurora = visited.length * 0.14 + 0.06;

  if (active === "gallery") return <GalleryRoom />;
  if (active === "library") return <LibraryRoom />;
  if (active === "keepsake") return <KeepsakeRoom />;

  return (
    <RoomShell width={12.4} height={3.4} ambient={0.3} wallColor="#0f141d">
      <mesh position={[0, FLOOR_Y + 0.008, 0.6]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.7, 6.4]} />
        <meshStandardMaterial map={corridorCarpet} roughness={1} />
      </mesh>

      {/* arch niches between doors */}
      <Arch x={-1.95} />
      <Arch x={1.35} />

      <Door
        x={-3.9}
        name="The Gallery"
        plaque="moon"
        tint="#1a2620"
        glow={visited.includes("gallery") ? 0.1 : 0.2}
        onClick={() => goRoom("gallery", -3.9)}
      />
      <Door
        x={-0.3}
        name="The Library"
        plaque="book"
        tint="#2a1a12"
        glow={visited.includes("library") ? 0.1 : 0.2}
        onClick={() => goRoom("library", -0.3)}
      />
      <Door
        x={3.2}
        name="The Keepsake Room"
        plaque="note"
        tint="#1e1a2c"
        glow={visited.includes("keepsake") ? 0.1 : 0.2}
        onClick={() => goRoom("keepsake", 3.2)}
      />
      <Door
        x={5.6}
        name={visited.length >= 3 ? "the night beyond" : "the far door"}
        plaque="star"
        tint="#101318"
        glow={glowForAurora + (visited.length >= 3 ? 0.24 : 0)}
        locked={false}
        onClick={goAurora}
      />

      {/* corridor sconces */}
      {[
        [-5.5, 0.9],
        [2.0, 0.95],
        [4.6, 1.0],
      ].map(([x, y], i) => (
        <group key={i} position={[x, y, -1.6]}>
          <mesh position={[0, -0.1, 0.02]}>
            <boxGeometry args={[0.05, 0.22, 0.03]} />
            <meshStandardMaterial color="#241a10" roughness={0.5} metalness={0.5} />
          </mesh>
          <mesh position={[0, 0.04, 0.03]}>
            <cylinderGeometry args={[0.012, 0.016, 0.14, 8]} />
            <meshStandardMaterial color="#e6dbc2" roughness={0.5} />
          </mesh>
          <Flame position={[0, 0.15, 0.03]} scale={0.5} lit seed={60 + i} />
          <pointLight color="#ffab52" intensity={1.8} distance={3.8} decay={1.7} />
        </group>
      ))}

      <Dust count={90} area={[11.5, 3, 3.4]} center={[0, 0.3, 0]} color="#c9b98e" size={2.2} speed={0.16} />
      <pointLight position={[0, 1.7, 2.6]} color="#d9c9a5" intensity={3.8} distance={10} decay={1.7} />
    </RoomShell>
  );
}
