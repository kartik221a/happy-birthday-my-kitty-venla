"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import gsap from "gsap";
import RoomShell, { FLOOR_Y } from "./RoomShell";
import Hoverable from "../Hoverable";
import Character from "../Characters";
import Cat from "../Cat";
import Flame from "../effects/Flame";
import Smoke from "../effects/Smoke";
import Dust from "../effects/Dust";
import Confetti from "../effects/Confetti";
import { useCanvasTexture, useSvgTexture } from "@/lib/svg";
import {
  drawNightSky,
  drawCarpet,
  drawGlow,
  paintingSVG,
  plaqueSVG,
} from "@/art/props";
import { useStore, motionState } from "@/lib/store";
import { audio } from "@/lib/audio";
import { bus } from "@/lib/bus";
import { chapters, prompts } from "@/content/content";

const TABLE = new THREE.Vector3(0.1, FLOOR_Y, 1.0);
const TABLE_TOP = FLOOR_Y + 0.78;
const CAKE_BASE = TABLE_TOP + 0.03;

function drawShaft(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, "rgba(169,198,232,0.55)");
  g.addColorStop(1, "rgba(169,198,232,0)");
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

function drawBlob(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
  g.addColorStop(0, "rgba(0,0,0,0.5)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

// ---------------------------------------------------------------------------

function Chair({ position, rotationY = 0 }: { position: [number, number, number]; rotationY?: number }) {
  const wood = <meshStandardMaterial color="#1b1209" roughness={0.7} metalness={0.08} />;
  return (
    <group position={position} rotation-y={rotationY}>
      <mesh position={[0, 0.43, 0]}>
        <boxGeometry args={[0.4, 0.045, 0.38]} />
        {wood}
      </mesh>
      {[
        [-0.16, 0.16],
        [0.16, 0.16],
        [-0.16, -0.16],
        [0.16, -0.16],
      ].map(([x, z], i) => (
        <mesh key={i} position={[x, 0.21, z]}>
          <cylinderGeometry args={[0.018, 0.022, 0.42, 8]} />
          {wood}
        </mesh>
      ))}
      {[-0.13, 0, 0.13].map((x, i) => (
        <mesh key={i} position={[x, 0.78, -0.17]}>
          <boxGeometry args={[0.045, 0.62, 0.03]} />
          {wood}
        </mesh>
      ))}
      <mesh position={[0, 1.12, -0.17]} rotation={[0, 0, 0]}>
        <torusGeometry args={[0.14, 0.022, 8, 24, Math.PI]} />
        {wood}
      </mesh>
    </group>
  );
}

function Gift({ position, size = 0.24, color = "#3c1220", ribbon = "#c9a45c" }: {
  position: [number, number, number];
  size?: number;
  color?: string;
  ribbon?: string;
}) {
  return (
    <group position={position}>
      <mesh>
        <boxGeometry args={[size, size * 0.72, size * 0.8]} />
        <meshStandardMaterial color={color} roughness={0.6} />
      </mesh>
      <mesh position={[0, size * 0.365, 0]}>
        <boxGeometry args={[size * 1.04, 0.018, size * 0.1]} />
        <meshStandardMaterial color={ribbon} roughness={0.4} metalness={0.3} />
      </mesh>
      <mesh position={[0, size * 0.365, 0]}>
        <boxGeometry args={[size * 0.1, 0.018, size * 0.84]} />
        <meshStandardMaterial color={ribbon} roughness={0.4} metalness={0.3} />
      </mesh>
    </group>
  );
}

function Sconce({ position, on = true, intensity = 1.6 }: {
  position: [number, number, number];
  on?: boolean;
  intensity?: number;
}) {
  return (
    <group position={position}>
      <mesh position={[0, -0.12, 0.02]}>
        <boxGeometry args={[0.05, 0.24, 0.03]} />
        <meshStandardMaterial color="#241a10" roughness={0.5} metalness={0.5} />
      </mesh>
      <mesh position={[0, 0.02, 0.03]}>
        <cylinderGeometry args={[0.012, 0.016, 0.14, 8]} />
        <meshStandardMaterial color="#e6dbc2" roughness={0.5} />
      </mesh>
      <Flame position={[0, 0.13, 0.03]} scale={0.5} lit={on} seed={position[0] * 3} />
      {on && <pointLight color="#ffab52" intensity={intensity} distance={3.4} decay={1.7} />}
    </group>
  );
}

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

export default function BirthdayRoom() {
  const candlesLit = useStore((s) => s.candlesLit);
  const candlesBlown = useStore((s) => s.candlesBlown);
  const cakeCut = useStore((s) => s.cakeCut);
  const doorRevealed = useStore((s) => s.doorRevealed);

  const skyTex = useCanvasTexture(512, 640, (ctx, w, h) => drawNightSky(ctx, w, h, 4));
  const carpetTex = useCanvasTexture(256, 256, drawCarpet, [1.6, 1]);
  const shaftTex = useCanvasTexture(64, 256, drawShaft);
  const blobTex = useCanvasTexture(128, 128, drawBlob);
  const glowTex = useCanvasTexture(96, 96, (ctx, w, h) => drawGlow(ctx, w, h, "255,214,150"));
  const starPlaque = useSvgTexture(plaqueSVG("star"), 128, 128);

  const [flames, setFlames] = useState([true, true, true, true, true]);
  const [smokeOn, setSmokeOn] = useState([false, false, false, false, false]);
  const [garlandOn, setGarlandOn] = useState(false);
  const [catCelebrate, setCatCelebrate] = useState(false);
  const [charsCelebrate, setCharsCelebrate] = useState(false);

  const candleLight = useRef<THREE.PointLight>(null);
  const chandelierLight = useRef<THREE.PointLight>(null);
  const moonLight = useRef<THREE.SpotLight>(null);
  const roomAmbient = useRef<THREE.AmbientLight>(null);
  const knife = useRef<THREE.Group>(null);
  const slice = useRef<THREE.Mesh>(null);
  const garlandMat = useRef<THREE.PointsMaterial>(null);
  const doorGlow = useRef<THREE.Mesh>(null);
  const venla = useRef<THREE.Group>(null);
  const blowing = useRef(false);
  const cutting = useRef(false);
  const spotTarget = useMemo(() => new THREE.Object3D(), []);
  const flags = useRef<(THREE.Group | null)[]>([]);

  // candle positions on the top tier
  const candleOffsets = useMemo<[number, number][]>(
    () => [
      [0, 0],
      [0.078, 0.02],
      [-0.072, 0.045],
      [0.05, -0.065],
      [-0.06, -0.05],
    ],
    []
  );

  // bunting + garland curve
  const bunting = useMemo(() => {
    const pts: { x: number; y: number; t: number }[] = [];
    for (let i = 0; i <= 16; i++) {
      const t = i / 16;
      const x = -4.6 + 9.2 * t;
      const y = 1.4 - 0.26 * (1 - Math.pow(2 * t - 1, 2));
      pts.push({ x, y, t });
    }
    return pts;
  }, []);
  const garlandPts = useMemo(() => {
    const arr: number[] = [];
    for (let i = 0; i <= 26; i++) {
      const t = i / 26;
      arr.push(-4.6 + 9.2 * t, 1.4 - 0.26 * (1 - Math.pow(2 * t - 1, 2)) - 0.06, -1.64);
    }
    return new Float32Array(arr);
  }, []);

  // entrance prompt + music
  useEffect(() => {
    const s = useStore.getState();
    if (!candlesBlown && !cakeCut) {
      audio.playFor("room", 3);
      s.setPrompt(prompts.roomArrive);
    } else if (cakeCut) {
      audio.playFor("gothic", 2.5);
      s.setPrompt(prompts.door);
    } else {
      audio.playFor("afterglow", 2.5);
      s.setPrompt(prompts.afterBlow);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // flickering candlelight
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (candleLight.current && candlesLit) {
      candleLight.current.intensity =
        3.6 * (0.82 + 0.14 * Math.sin(t * 9.3) + 0.08 * Math.sin(t * 23.7));
    }
    if (chandelierLight.current) {
      chandelierLight.current.intensity =
        (garlandOn ? 6.2 : 3.4) * (0.9 + 0.08 * Math.sin(t * 7.7) + 0.05 * Math.sin(t * 17.3));
    }
  });

  // walking (Venla explores)
  const vx = useRef(-1.15);
  useFrame((_, delta) => {
    const g = venla.current;
    if (!g) return;
    const tx = motionState.walkTargetX;
    let walking = false;
    if (tx !== null) {
      const d = tx - vx.current;
      if (Math.abs(d) > 0.04) {
        const step = Math.sign(d) * Math.min(Math.abs(d), 1.3 * delta);
        vx.current += step;
        walking = true;
        g.rotation.y = d > 0 ? 0.85 : -0.85;
      } else {
        g.rotation.y = 0.35;
      }
    }
    g.position.x = vx.current;
    g.rotation.y = walking ? g.rotation.y : 0.35;
    motionState.charX = vx.current;
  });

  // ------------------------------------------------------------------
  const doBlow = () => {
    if (blowing.current || !candlesLit || candlesBlown) return;
    blowing.current = true;
    useStore.getState().setPrompt(prompts.blow);
    window.setTimeout(() => audio.sfx("blow"), 120);
    [0, 1, 2, 3, 4].forEach((i) => {
      window.setTimeout(() => {
        setFlames((f) => {
          const n = [...f];
          n[i] = false;
          return n;
        });
        setSmokeOn((s) => {
          const n = [...s];
          n[i] = true;
          return n;
        });
      }, 160 + i * 110);
    });
    window.setTimeout(() => {
      useStore.getState().blowCandles();
      gsap.to(candleLight.current, { intensity: 0.35, duration: 1.8 });
      gsap.to(chandelierLight.current, { intensity: 1.6, duration: 2.2 });
      gsap.to(moonLight.current, { intensity: 26, duration: 2.4 });
      gsap.to(roomAmbient.current, { intensity: 0.26, duration: 2.2 });
      audio.playFor("afterglow", 2.8);
      audio.preload("gothic");
      window.setTimeout(() => setSmokeOn([false, false, false, false, false]), 2800);
      window.setTimeout(() => useStore.getState().setPrompt(prompts.afterBlow), 2500);
      blowing.current = false;
    }, 900);
  };

  const impact = () => {
    audio.sfx("boom");
    bus.emit("shake", 0.55);
    useStore.getState().setFlash();
    bus.emit("celebrate", [TABLE.x, CAKE_BASE + 0.52, TABLE.z]);
    audio.playFor("gothic", 0.45);
    gsap.to(chandelierLight.current, { intensity: 7.4, duration: 0.7 });
    gsap.to(roomAmbient.current, { intensity: 0.55, duration: 1.2 });
    gsap.to(moonLight.current, { intensity: 18, duration: 1.4 });
    setGarlandOn(true);
    setCatCelebrate(true);
    setCharsCelebrate(true);
    useStore.getState().cutCake();
    if (slice.current) {
      gsap.to(slice.current.position, {
        x: slice.current.position.x + 0.18,
        y: slice.current.position.y + 0.05,
        z: slice.current.position.z + 0.1,
        duration: 0.9,
        ease: "power2.out",
      });
      gsap.to(slice.current.rotation, { z: 0.35, duration: 0.9, ease: "bounce.out" });
    }
    window.setTimeout(() => {
      useStore.getState().revealDoor();
      useStore.getState().setPrompt(prompts.door);
    }, 2700);
  };

  const doCut = () => {
    if (cutting.current || !candlesBlown || cakeCut) return;
    cutting.current = true;
    const k = knife.current;
    if (k) {
      const tl = gsap.timeline();
      tl.to(k.position, { x: TABLE.x + 0.12, y: TABLE_TOP + 0.34, z: TABLE.z, duration: 0.55, ease: "power2.inOut" });
      tl.to(k.rotation, { z: -1.2, duration: 0.32, ease: "power2.inOut" }, "<");
      tl.to(k.position, { y: TABLE_TOP + 0.46, duration: 0.26, ease: "power2.in" });
      tl.add(() => impact(), "+=0.03");
      tl.to(k.position, { y: TABLE_TOP + 0.75, x: 0.72, duration: 0.8, ease: "power1.out" }, "+=0.25");
      tl.to(k.rotation, { z: 0.35, duration: 0.55, ease: "power1.inOut" }, "<");
    } else {
      impact();
    }
  };

  const onCakeClick = () => {
    const s = useStore.getState();
    if (!candlesBlown) {
      s.setPrompt(prompts.wish);
      audio.sfx("chime");
    } else if (!cakeCut) {
      doCut();
    } else {
      s.showToast("Half cake, half miracle. All yours.");
    }
  };

  const onDoorClick = () => {
    motionState.walkTargetX = 4.2;
    audio.sfx("door");
    window.setTimeout(() => {
      audio.playFor("memories", 3.2);
      useStore.getState().transitionTo("memories", chapters.memories);
    }, 850);
  };

  const garlandPositions = useMemo(
    () => new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(garlandPts, 3)),
    [garlandPts]
  );

  useEffect(() => {
    if (garlandMat.current) {
      gsap.to(garlandMat.current, { opacity: garlandOn ? 0.95 : 0, duration: 1.2 });
    }
  }, [garlandOn]);

  useEffect(() => {
    if (doorGlow.current) {
      gsap.to(doorGlow.current.material as THREE.MeshBasicMaterial, {
        opacity: doorRevealed ? 0.3 : 0.05,
        duration: 1.4,
      });
    }
  }, [doorRevealed]);

  // spotlight target
  useEffect(() => {
    spotTarget.position.set(0.4, FLOOR_Y, 1.5);
  }, [spotTarget]);

  return (
    <group>
      <RoomShell>
        {/* rug */}
        <mesh position={[TABLE.x, FLOOR_Y + 0.006, 1.0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[3.8, 2.3]} />
          <meshStandardMaterial map={carpetTex} roughness={1} />
        </mesh>

        {/* paintings */}
        <Painting kind="tree" position={[-1.75, 0.52, -1.68]} width={0.72} height={0.92} />
        <Painting kind="portrait" position={[0.45, 0.5, -1.68]} width={0.6} height={0.76} />
        <Painting kind="cathedral" position={[-4.15, 1.62, -1.66]} width={0.34} height={0.43} />

        {/* bunting */}
        {bunting.slice(0, 16).map((p, i) => (
          <group
            key={i}
            position={[p.x, p.y - 0.1, -1.66]}
            ref={(g) => {
              flags.current[i] = g;
            }}
          >
            <mesh>
              <planeGeometry args={[0.15, 0.19]} />
              <meshStandardMaterial
                color={["#3c1220", "#c9a45c", "#1d4b46", "#5e1f30"][i % 4]}
                roughness={0.8}
                side={THREE.DoubleSide}
              />
            </mesh>
          </group>
        ))}
        <BuntingSway flags={flags} />
        <BuntingRope />

        {/* garland lights (celebration) */}
        <points geometry={garlandPositions}>
          <pointsMaterial
            ref={garlandMat}
            map={glowTex}
            color="#ffd9a0"
            size={0.075}
            transparent
            opacity={0}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            toneMapped={false}
            sizeAttenuation
          />
        </points>

        {/* window */}
        <group position={[3.1, 0.15, -1.66]}>
          <mesh position={[0, 0.1, -0.03]}>
            <planeGeometry args={[1.02, 1.5]} />
            <meshBasicMaterial map={skyTex} toneMapped={false} />
          </mesh>
          <mesh position={[0, 0.35, -0.035]}>
            <planeGeometry args={[1.3, 1.7]} />
            <meshBasicMaterial
              color="#a9c6e8"
              transparent
              opacity={0.14}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
              toneMapped={false}
            />
          </mesh>
          {[-0.5, 0.5].map((x, i) => (
            <mesh key={i} position={[x, 0.1, 0]}>
              <boxGeometry args={[0.06, 1.62, 0.07]} />
              <meshStandardMaterial color="#241a12" roughness={0.6} metalness={0.15} />
            </mesh>
          ))}
          <mesh position={[0, 0.62, 0]} rotation={[0, 0, 0]}>
            <torusGeometry args={[0.5, 0.038, 8, 24, Math.PI]} />
            <meshStandardMaterial color="#241a12" roughness={0.6} metalness={0.15} />
          </mesh>
          <mesh position={[0, 0.05, 0.015]}>
            <boxGeometry args={[0.024, 1.24, 0.04]} />
            <meshStandardMaterial color="#241a12" roughness={0.6} />
          </mesh>
          <mesh position={[0, 0.32, 0.015]}>
            <boxGeometry args={[1.0, 0.024, 0.04]} />
            <meshStandardMaterial color="#241a12" roughness={0.6} />
          </mesh>
          <mesh position={[0, -0.68, 0.03]}>
            <boxGeometry args={[1.3, 0.09, 0.26]} />
            <meshStandardMaterial color="#2e2117" roughness={0.7} />
          </mesh>
          <mesh position={[0, -0.55, 0.01]}>
            <boxGeometry args={[1.16, 0.05, 0.18]} />
            <meshStandardMaterial color="#241a12" roughness={0.7} />
          </mesh>
        </group>
        {/* moon shaft */}
        <mesh position={[2.5, -0.55, 0.35]} rotation={[0, 0, 0.55]}>
          <planeGeometry args={[0.9, 2.8]} />
          <meshBasicMaterial
            map={shaftTex}
            transparent
            opacity={0.1}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            color="#a9c6e8"
            side={THREE.DoubleSide}
          />
        </mesh>
        <primitive object={spotTarget} />
        <spotLight
          ref={moonLight}
          position={[3.35, 0.9, -1.2]}
          target={spotTarget}
          color="#9fc3e8"
          intensity={18}
          angle={0.52}
          penumbra={0.9}
          distance={12}
          decay={1.6}
        />

        {/* fireplace */}
        <group position={[-4.15, FLOOR_Y, -1.5]}>
          <mesh position={[0, 0.86, 0]}>
            <boxGeometry args={[1.5, 0.12, 0.4]} />
            <meshStandardMaterial color="#20242c" roughness={0.4} metalness={0.2} />
          </mesh>
          {[-0.68, 0.68].map((x, i) => (
            <mesh key={i} position={[x, 0.43, 0]}>
              <boxGeometry args={[0.16, 0.9, 0.36]} />
              <meshStandardMaterial color="#20242c" roughness={0.4} metalness={0.2} />
            </mesh>
          ))}
          <mesh position={[0, 1.4, 0]}>
            <boxGeometry args={[1.34, 1.1, 0.3]} />
            <meshStandardMaterial color="#1a1e26" roughness={0.5} metalness={0.15} />
          </mesh>
          <mesh position={[0, 0.34, 0.02]}>
            <planeGeometry args={[1.2, 0.7]} />
            <meshBasicMaterial color="#020202" />
          </mesh>
          <mesh position={[0, 0.18, 0.08]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.035, 0.035, 0.6, 8]} />
            <meshStandardMaterial color="#1a0f08" roughness={1} />
          </mesh>
          <mesh position={[0, 0.22, 0.06]}>
            <planeGeometry args={[0.7, 0.4]} />
            <meshBasicMaterial
              color="#ff7a2d"
              transparent
              opacity={0.16}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
              toneMapped={false}
            />
          </mesh>
          <Flame position={[0.1, 0.38, 0.1]} scale={1.15} lit seed={9} />
          <Flame position={[-0.12, 0.34, 0.09]} scale={0.85} lit seed={5} />
          <pointLight position={[0, 0.42, 0.35]} color="#ff8c3d" intensity={5} distance={5.5} decay={1.7} />
          {/* mantel candle */}
          <mesh position={[0.5, 0.99, 0.05]}>
            <cylinderGeometry args={[0.014, 0.018, 0.16, 8]} />
            <meshStandardMaterial color="#e6dbc2" roughness={0.5} />
          </mesh>
          <Flame position={[0.5, 1.11, 0.05]} scale={0.55} lit seed={13} />
        </group>

        {/* sconces */}
        <Sconce position={[-2.9, 0.78, -1.64]} />
        <Sconce position={[2.3, 0.82, -1.64]} />

        {/* the far door to the memory wing */}
        <group position={[4.95, FLOOR_Y, -1.5]}>
          {[-0.4, 0.4].map((x, i) => (
            <mesh key={i} position={[x, 1.05, 0]}>
              <boxGeometry args={[0.08, 2.1, 0.12]} />
              <meshStandardMaterial color="#241a12" roughness={0.6} />
            </mesh>
          ))}
          <mesh position={[0, 2.12, 0]}>
            <boxGeometry args={[0.88, 0.1, 0.14]} />
            <meshStandardMaterial color="#241a12" roughness={0.6} />
          </mesh>
          <mesh position={[0, 1.02, -0.02]}>
            <boxGeometry args={[0.74, 2.02, 0.05]} />
            <meshStandardMaterial color="#171009" roughness={0.75} />
          </mesh>
          {[1.45, 0.7].map((y, i) => (
            <mesh key={i} position={[0, y, 0.012]}>
              <boxGeometry args={[0.5, 0.58, 0.02]} />
              <meshStandardMaterial color="#1d150d" roughness={0.8} />
            </mesh>
          ))}
          <mesh position={[-0.28, 1.02, 0.05]}>
            <sphereGeometry args={[0.028, 12, 12]} />
            <meshStandardMaterial color="#c9a45c" metalness={0.7} roughness={0.3} />
          </mesh>
          {starPlaque && (
            <mesh position={[0, 2.3, 0.02]}>
              <planeGeometry args={[0.17, 0.17]} />
              <meshBasicMaterial map={starPlaque} transparent toneMapped={false} />
            </mesh>
          )}
          <mesh ref={doorGlow} position={[0, 1.05, -0.06]}>
            <planeGeometry args={[1.1, 2.4]} />
            <meshBasicMaterial
              color="#ffd9a0"
              transparent
              opacity={0.05}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
              toneMapped={false}
            />
          </mesh>
          <Sconce position={[-0.62, 1.16, 0.02]} on={doorRevealed} intensity={2.4} />
        </group>
        <Hoverable
          label="the far door"
          disabled={!doorRevealed}
          onClick={onDoorClick}
          indicatorY={FLOOR_Y + 2.5}
          indicatorX={4.95}
          indicatorZ={-1.45}
        >
          <mesh position={[4.95, FLOOR_Y + 1.05, -1.45]} visible={false}>
            <planeGeometry args={[1, 2.2]} />
            <meshBasicMaterial />
          </mesh>
        </Hoverable>

        {/* table */}
        <mesh position={[TABLE.x, TABLE.y + 0.04, TABLE.z]}>
          <cylinderGeometry args={[0.085, 0.11, 0.72, 12]} />
          <meshStandardMaterial color="#2e2117" roughness={0.6} />
        </mesh>
        <mesh position={[TABLE.x, TABLE_TOP, TABLE.z]}>
          <cylinderGeometry args={[0.78, 0.74, 0.05, 28]} />
          <meshStandardMaterial color="#3a2a1a" roughness={0.55} metalness={0.08} />
        </mesh>
        <mesh position={[TABLE.x, TABLE_TOP - 0.12, TABLE.z]}>
          <cylinderGeometry args={[0.8, 0.76, 0.24, 28, 1, true]} />
          <meshStandardMaterial color="#3c1220" roughness={0.85} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[TABLE.x, TABLE_TOP + 0.01, TABLE.z]}>
          <torusGeometry args={[0.8, 0.012, 8, 40]} />
          <meshStandardMaterial color="#c9a45c" metalness={0.6} roughness={0.35} />
        </mesh>
        <mesh position={[TABLE.x, FLOOR_Y + 0.008, TABLE.z]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[2.2, 1.1]} />
          <meshBasicMaterial map={blobTex} transparent depthWrite={false} opacity={0.6} />
        </mesh>

        {/* chairs */}
        <Chair position={[-0.85, FLOOR_Y, 1.75]} rotationY={0.5} />
        <Chair position={[1.15, FLOOR_Y, 1.75]} rotationY={-0.5} />

        {/* ---------------- the cake ---------------- */}
        <Hoverable
          label={candlesBlown ? (cakeCut ? "the birthday cake" : "cut the cake") : "the birthday cake"}
          onClick={onCakeClick}
          indicatorX={TABLE.x}
          indicatorY={0.42}
          indicatorZ={TABLE.z}
        >
          <group position={[TABLE.x, TABLE_TOP, TABLE.z]}>
            <mesh position={[0, 0.06, 0]}>
              <cylinderGeometry args={[0.07, 0.1, 0.1, 12]} />
              <meshStandardMaterial color="#c9a45c" metalness={0.7} roughness={0.3} />
            </mesh>
            <mesh position={[0, 0.125, 0]}>
              <cylinderGeometry args={[0.42, 0.4, 0.025, 28]} />
              <meshStandardMaterial color="#d9cdb4" roughness={0.35} metalness={0.1} />
            </mesh>
            {/* tiers */}
            <mesh position={[0, CAKE_BASE - TABLE_TOP + 0.085, 0]}>
              <cylinderGeometry args={[0.33, 0.335, 0.17, 28]} />
              <meshStandardMaterial color="#e6dbc2" roughness={0.55} />
            </mesh>
            <mesh position={[0, CAKE_BASE - TABLE_TOP + 0.17, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.325, 0.022, 8, 32]} />
              <meshStandardMaterial color="#efe6cf" roughness={0.45} />
            </mesh>
            <mesh position={[0, CAKE_BASE - TABLE_TOP + 0.245, 0]}>
              <cylinderGeometry args={[0.235, 0.24, 0.15, 26]} />
              <meshStandardMaterial color="#e2d5b8" roughness={0.55} />
            </mesh>
            <mesh position={[0, CAKE_BASE - TABLE_TOP + 0.32, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.23, 0.02, 8, 30]} />
              <meshStandardMaterial color="#efe6cf" roughness={0.45} />
            </mesh>
            <mesh ref={slice} position={[0, CAKE_BASE - TABLE_TOP + 0.385, 0]}>
              <cylinderGeometry args={[0.152, 0.155, 0.13, 24, 1, false, 0.5, 0.85]} />
              <meshStandardMaterial color="#e6dbc2" roughness={0.55} side={THREE.DoubleSide} />
            </mesh>
            <mesh position={[0, CAKE_BASE - TABLE_TOP + 0.385, 0]}>
              <cylinderGeometry args={[0.15, 0.152, 0.132, 24, 1, true, 1.35, Math.PI * 2 - 1.35]} />
              <meshStandardMaterial color="#e6dbc2" roughness={0.55} side={THREE.DoubleSide} />
            </mesh>
            <mesh position={[0, CAKE_BASE - TABLE_TOP + 0.452, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.148, 0.017, 8, 28]} />
              <meshStandardMaterial color="#efe6cf" roughness={0.45} />
            </mesh>
            {/* gold ribbons */}
            {[0.02, 0.2, 0.345].map((y, i) => (
              <mesh key={i} position={[0, CAKE_BASE - TABLE_TOP + y, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[i === 0 ? 0.336 : i === 1 ? 0.241 : 0.153, 0.008, 6, 36]} />
                <meshStandardMaterial color="#c9a45c" metalness={0.65} roughness={0.3} />
              </mesh>
            ))}
            {/* candles */}
            {candleOffsets.map(([ox, oz], i) => (
              <group key={i} position={[ox, CAKE_BASE - TABLE_TOP + 0.51, oz]}>
                <mesh position={[0, 0.11, 0]}>
                  <cylinderGeometry args={[0.011, 0.013, 0.22, 8]} />
                  <meshStandardMaterial
                    color={["#e6dbc2", "#5e1f30", "#c9a45c", "#e6dbc2", "#1d4b46"][i]}
                    roughness={0.45}
                  />
                </mesh>
                <Flame position={[0, 0.24, 0]} scale={0.62} lit={flames[i]} seed={i * 4 + 3} />
              </group>
            ))}
            {/* candle glow */}
            <pointLight
              ref={candleLight}
              position={[0, CAKE_BASE - TABLE_TOP + 0.72, 0]}
              color="#ffab52"
              intensity={3.6}
              distance={6.5}
              decay={1.7}
            />
          </group>
        </Hoverable>
        {/* candle smoke wisps */}
        {candleOffsets.map(([ox, oz], i) => (
          <Smoke
            key={i}
            origin={[TABLE.x + ox, TABLE_TOP + CAKE_BASE - TABLE_TOP + 0.74, TABLE.z + oz]}
            active={smokeOn[i]}
            rate={11}
            count={40}
            life={2.6}
            opacity={0.4}
            wind={[0.02, 0.5, 0]}
          />
        ))}
        {/* candles hover zone (blow the wish out) */}
        <Hoverable
          label={candlesLit && !candlesBlown ? "make a wish" : candlesBlown && !cakeCut ? "cut the cake" : "the candles"}
          disabled={cakeCut}
          onClick={() => {
            if (candlesLit && !candlesBlown) doBlow();
            else if (candlesBlown && !cakeCut) doCut();
          }}
          indicatorY={TABLE_TOP + 0.95}
          indicatorX={TABLE.x}
          indicatorZ={TABLE.z}
        >
          <mesh position={[TABLE.x, TABLE_TOP + 0.75, TABLE.z + 0.07]} visible={false}>
            <planeGeometry args={[0.9, 0.8]} />
            <meshBasicMaterial />
          </mesh>
        </Hoverable>

        {/* knife */}
        <group ref={knife} position={[0.72, TABLE_TOP + 0.02, 1.25]} rotation={[0, 0.4, 0]}>
          <mesh position={[0, 0.004, 0]}>
            <boxGeometry args={[0.3, 0.007, 0.055]} />
            <meshStandardMaterial color="#a8b0ba" metalness={0.85} roughness={0.25} />
          </mesh>
          <mesh position={[0.19, 0.008, 0]}>
            <boxGeometry args={[0.1, 0.018, 0.032]} />
            <meshStandardMaterial color="#241a12" roughness={0.5} />
          </mesh>
        </group>

        {/* balloons */}
        <group position={[-2.75, FLOOR_Y, -1.05]}>
          {[
            [-0.1, 1.28, 0.02, "#3c1220"],
            [0.14, 1.4, -0.04, "#1d4b46"],
            [-0.28, 1.46, -0.06, "#2c2416"],
          ].map(([x, y, z, c], i) => (
            <group key={i} position={[x as number, y as number, z as number]}>
              <mesh scale={[1, 1.22, 1]}>
                <sphereGeometry args={[0.115, 16, 16]} />
                <meshStandardMaterial color={c as string} roughness={0.35} metalness={0.25} />
              </mesh>
              <mesh position={[0, -0.26, 0]}>
                <cylinderGeometry args={[0.0035, 0.0035, 0.5, 4]} />
                <meshStandardMaterial color="#8a7a5c" roughness={1} />
              </mesh>
            </group>
          ))}
        </group>

        {/* gifts */}
        <Hoverable
          label="a pile of gifts"
          onClick={() => useStore.getState().showToast("One of them is heavier than it looks.")}
          indicatorY={FLOOR_Y + 0.48}
          indicatorX={1.95}
          indicatorZ={-1.2}
        >
          <group position={[1.95, FLOOR_Y, -1.2]}>
            <Gift position={[0, 0.11, 0]} size={0.24} color="#3c1220" />
            <Gift position={[0.28, 0.08, 0.1]} size={0.18} color="#1d4b46" ribbon="#e8dcc6" />
            <Gift position={[-0.24, 0.14, 0.06]} size={0.3} color="#2c2416" ribbon="#c9a45c" />
          </group>
        </Hoverable>

        {/* the cat, on the sill */}
        <Cat
          position={[3.1, -0.545, -1.38]}
          rotationY={-0.12}
          scale={0.78}
          interactive
          celebrate={catCelebrate}
        />

        {/* characters */}
        <group ref={venla} position={[-1.15, FLOOR_Y, 0.72]}>
          <Character who="venla" position={[0, 0, 0]} rotationY={0.35} scale={0.98} celebrate={charsCelebrate} />
        </group>
        <group position={[1.15, FLOOR_Y, 0.72]}>
          <Character who="kartik" position={[0, 0, 0]} rotationY={-0.35} scale={1} celebrate={charsCelebrate} />
        </group>

        {/* chandelier */}
        <group position={[TABLE.x, 0, TABLE.z]}>
          <mesh position={[0, 2.02, 0]}>
            <cylinderGeometry args={[0.008, 0.008, 0.5, 6]} />
            <meshStandardMaterial color="#241a12" roughness={0.6} />
          </mesh>
          <mesh position={[0, 1.76, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.27, 0.02, 8, 32]} />
            <meshStandardMaterial color="#3a2c1a" metalness={0.5} roughness={0.4} />
          </mesh>
          {[0, 1, 2].map((i) => {
            const a = (i / 3) * Math.PI * 2;
            return (
              <group key={i} position={[Math.cos(a) * 0.27, 1.76, Math.sin(a) * 0.27]}>
                <mesh position={[0, 0.06, 0]}>
                  <cylinderGeometry args={[0.01, 0.013, 0.12, 8]} />
                  <meshStandardMaterial color="#e6dbc2" roughness={0.5} />
                </mesh>
                <Flame position={[0, 0.16, 0]} scale={0.5} lit={candlesLit} seed={20 + i} />
              </group>
            );
          })}
          <pointLight
            ref={chandelierLight}
            position={[0, 1.7, 0]}
            color="#ffc372"
            intensity={3.4}
            distance={9}
            decay={1.7}
          />
        </group>

        {/* floor click-to-walk */}
        <mesh
          position={[0, FLOOR_Y + 0.004, 0.9]}
          rotation={[-Math.PI / 2, 0, 0]}
          onClick={(e) => {
            e.stopPropagation();
            const s = useStore.getState();
            if (s.transitioning || s.inspect) return;
            motionState.walkTargetX = THREE.MathUtils.clamp(e.point.x, -4.4, 4.4);
          }}
        >
          <planeGeometry args={[11, 4.6]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
        </mesh>

        <Dust
          count={110}
          area={[10.5, 3, 3.6]}
          center={[0, 0.3, 0.2]}
          color="#d8c9a2"
          size={2.3}
          speed={0.22}
        />
        <Confetti />
        <BuntingSway flags={flags} />
      </RoomShell>
    </group>
  );
}

/** Gentle idle sway for the bunting flags. */
function BuntingSway({ flags }: { flags: React.MutableRefObject<(THREE.Group | null)[]> }) {
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    flags.current.forEach((f, i) => {
      if (f) f.rotation.z = Math.sin(t * 1.7 + i * 0.7) * 0.07;
    });
  });
  return null;
}

/** The rope the flags hang from. */
function BuntingRope() {
  const geo = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 32; i++) {
      const t = i / 32;
      pts.push(
        new THREE.Vector3(-4.6 + 9.2 * t, 1.4 - 0.26 * (1 - Math.pow(2 * t - 1, 2)), -1.66)
      );
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    return new THREE.TubeGeometry(curve, 48, 0.009, 6, false);
  }, []);
  return (
    <mesh geometry={geo} position={[0, 0, 0]}>
      <meshStandardMaterial color="#2e2117" roughness={0.8} />
    </mesh>
  );
}
