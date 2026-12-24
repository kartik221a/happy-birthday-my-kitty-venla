"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Canvas, useFrame, type ThreeEvent } from "@react-three/fiber";
import { useExperience } from "@/lib/store";
import { mulberry32, range } from "@/lib/random";

/* ------------------------------------------------------------------
   Palette — matches the painted room (candle warm + moon cool)
------------------------------------------------------------------- */
const COLORS = {
  frosting: "#4a0e1e",
  frostingTop: "#5c1626",
  sponge: "#f1e2cf",
  filling: "#7a1f2b",
  ribbonRose: "#b76e79",
  ribbonGold: "#c9a45c",
  gold: "#a8834a",
  goldBright: "#d9b76a",
  candle: "#f5ead9",
  steel: "#cfd2d8",
  flameCore: "#fff3d6",
  flameGlow: "#f2a65a",
};

/* ---------------- textures (radial sprites, generated once) ---------------- */

function radialTexture(stops: [number, string][]): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (const [offset, color] of stops) g.addColorStop(offset, color);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/* ---------------- cake geometry constants ---------------- */

const TIER1 = { r: 1.05, h: 0.6 };
const TIER2 = { r: 0.68, h: 0.5 };
const PLATE_Y = 0.72;
const TIER1_Y = PLATE_Y + TIER1.h / 2;
const TIER1_TOP = PLATE_Y + TIER1.h;
const TIER2_Y = TIER1_TOP + TIER2.h / 2;
const TIER2_TOP = TIER1_TOP + TIER2.h;
const CANDLE_H = 0.5;
const WEDGE_ANGLE = 0.85;
const CANDLE_R = 0.4;
const CANDLE_COUNT = 5;

/* per-candle variance, deterministic at module scope (React purity) */
const FLAME_PHASES = Array.from({ length: CANDLE_COUNT }, (_, i) => {
  const r = mulberry32(9100 + i * 77);
  return r() * 10;
});
const FLAME_SCALES = Array.from({ length: CANDLE_COUNT }, (_, i) => {
  const r = mulberry32(9100 + i * 77);
  r();
  return range(r, 0.9, 1.1);
});
const LIGHT_PHASE = mulberry32(20261224)() * 10;

/* ---------------- one candle with its flame ---------------- */

interface CandleProps {
  index: number;
  lit: boolean;
  interactive: boolean;
  onExtinguish: (i: number) => void;
  glowTex: THREE.Texture;
  smokeTex: THREE.Texture;
}

/** one wisp of smoke — rises, thins, removes itself */
function SmokeSprite({
  position,
  tex,
  onDone,
}: {
  position: [number, number, number];
  tex: THREE.Texture;
  onDone: () => void;
}) {
  const ref = useRef<THREE.Sprite>(null);
  const age = useRef(0);
  /* deterministic per-candle drift (React purity — no Math.random in render) */
  const drift = useMemo(() => {
    const seed = Math.abs(Math.sin(position[0] * 312.9898 + position[2] * 78.233)) * 43758.5453;
    return ((seed - Math.floor(seed)) - 0.5) * 0.24;
  }, [position]);
  const finished = useRef(false);
  const dur = 2.6;

  useFrame((_, dt) => {
    const s = ref.current;
    if (!s) return;
    age.current += dt;
    const p = Math.min(age.current / dur, 1);
    s.position.y += dt * 0.34;
    s.position.x += drift * dt;
    s.scale.setScalar(0.14 + p * 0.5);
    (s.material as THREE.SpriteMaterial).opacity = 0.4 * (1 - p);
    if (p >= 1 && !finished.current) {
      finished.current = true;
      onDone();
    }
  });

  return (
    <sprite ref={ref} position={position}>
      <spriteMaterial
        map={tex}
        transparent
        opacity={0.4}
        depthWrite={false}
      />
    </sprite>
  );
}

function Candle({
  index,
  lit,
  interactive,
  onExtinguish,
  glowTex,
  smokeTex,
}: CandleProps) {
  const angle = (index / CANDLE_COUNT) * Math.PI * 2 + 0.3;
  const x = Math.cos(angle) * CANDLE_R;
  const z = Math.sin(angle) * CANDLE_R;
  const yBase = TIER2_TOP;

  const flameRef = useRef<THREE.Sprite>(null);
  const glowRef = useRef<THREE.Sprite>(null);
  const phase = FLAME_PHASES[index] ?? 0;
  const baseScale = FLAME_SCALES[index] ?? 1;
  const extinction = useRef(0);
  const smoked = useRef(false);
  const [smokes, setSmokes] = useState<number[]>([]);
  const smokeId = useRef(0);

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    const target = lit ? 0 : 1;
    extinction.current += (target - extinction.current) * Math.min(dt * 3.2, 1);
    const e = extinction.current;

    if (flameRef.current) {
      const flicker =
        0.86 +
        0.14 * Math.sin(t * 9 + phase * 7) * Math.sin(t * 5.3 + phase) +
        0.06 * Math.sin(t * 17 + phase * 3);
      const s = Math.max(0.001, baseScale * flicker * (1 - e));
      flameRef.current.scale.set(0.13 * s, 0.24 * s, 1);
    }
    if (glowRef.current) {
      const mat = glowRef.current.material as THREE.SpriteMaterial;
      mat.opacity = Math.max(0, (0.3 + 0.08 * Math.sin(t * 7 + phase)) * (1 - e * 2.5));
      glowRef.current.scale.setScalar(Math.max(0.001, 0.42 * baseScale * (1 - e * 0.5)));
    }

    /* one soft wisp of smoke as the flame dies */
    if (!lit && !smoked.current && e > 0.3) {
      smoked.current = true;
      smokeId.current += 1;
      const id = smokeId.current;
      setSmokes((s) => [...s, id]);
    }
  });

  return (
    <group position={[x, yBase, z]}>
      <mesh position={[0, CANDLE_H / 2, 0]}>
        <cylinderGeometry args={[0.032, 0.038, CANDLE_H, 12]} />
        <meshStandardMaterial color={COLORS.candle} roughness={0.55} />
      </mesh>
      <mesh position={[0, CANDLE_H + 0.012, 0]}>
        <cylinderGeometry args={[0.005, 0.005, 0.024, 6]} />
        <meshStandardMaterial color="#2b2016" roughness={1} />
      </mesh>
      <sprite ref={flameRef} position={[0, CANDLE_H + 0.085, 0]}>
        <spriteMaterial
          map={glowTex}
          color={COLORS.flameCore}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>
      <sprite ref={glowRef} position={[0, CANDLE_H + 0.09, 0]}>
        <spriteMaterial
          map={glowTex}
          color={COLORS.flameGlow}
          transparent
          opacity={0.34}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>
      {smokes.map((id) => (
        <SmokeSprite
          key={id}
          position={[0, CANDLE_H + 0.14, 0]}
          tex={smokeTex}
          onDone={() => setSmokes((s) => s.filter((x) => x !== id))}
        />
      ))}
      {interactive && lit && (
        <mesh
          position={[0, CANDLE_H + 0.1, 0]}
          onClick={(ev: ThreeEvent<MouseEvent>) => {
            ev.stopPropagation();
            onExtinguish(index);
          }}
          onPointerOver={() => (document.body.style.cursor = "pointer")}
          onPointerOut={() => (document.body.style.cursor = "auto")}
        >
          <sphereGeometry args={[0.17, 8, 8]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      )}
    </group>
  );
}

/* ---------------- the cake ---------------- */

interface CakeProps {
  outFlames: number[];
  flamesInteractive: boolean;
  knifeInteractive: boolean;
  cut: boolean;
  onExtinguish: (i: number) => void;
  onCut: () => void;
  glowTex: THREE.Texture;
  smokeTex: THREE.Texture;
}

function SpongeFace({ angle }: { angle: number }) {
  /* a vertical radial face at `angle`, sponge with a crimson filling stripe.
     Slight emissive keeps the cut readable once the candles are out. */
  return (
    <group rotation={[0, angle, 0]}>
      <mesh position={[TIER1.r / 2, TIER1_Y, 0]}>
        <planeGeometry args={[TIER1.r, TIER1.h]} />
        <meshStandardMaterial
          color={COLORS.sponge}
          emissive={"#3d3226"}
          emissiveIntensity={0.5}
          roughness={0.9}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh position={[TIER1.r / 2, TIER1_Y, 0.004]} scale={[1, 0.14, 1]}>
        <planeGeometry args={[TIER1.r - 0.02, TIER1.h]} />
        <meshStandardMaterial
          color={COLORS.filling}
          emissive={"#571320"}
          emissiveIntensity={0.45}
          roughness={0.85}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  );
}

function Cake({
  outFlames,
  flamesInteractive,
  knifeInteractive,
  cut,
  onExtinguish,
  onCut,
  glowTex,
  smokeTex,
}: CakeProps) {
  const wedge = useRef<THREE.Group>(null);
  const knife = useRef<THREE.Group>(null);
  const candleLight = useRef<THREE.PointLight>(null);
  const dragState = useRef({ active: false, dist: 0, lastX: 0 });
  const cutting = useRef(false);
  const lightPhase = LIGHT_PHASE;

  const slideDir = useMemo(
    () => new THREE.Vector3(Math.cos(WEDGE_ANGLE / 2), 0, Math.sin(WEDGE_ANGLE / 2)),
    [],
  );

  /* releasing the pointer anywhere ends a drag */
  useEffect(() => {
    const clear = () => {
      dragState.current.active = false;
    };
    window.addEventListener("pointerup", clear);
    window.addEventListener("pointercancel", clear);
    return () => {
      window.removeEventListener("pointerup", clear);
      window.removeEventListener("pointercancel", clear);
    };
  }, []);

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    const litRatio = 1 - outFlames.length / CANDLE_COUNT;
    const flicker =
      0.9 +
      0.1 * Math.sin(t * 11 + lightPhase * 9) * Math.sin(t * 6.1 + lightPhase) +
      0.05 * Math.sin(t * 21);
    if (candleLight.current) {
      /* after the wish the candles are gone — the room's other candelabra
         lend a softer, steadier warmth while the cake is cut */
      const target =
        2.4 * litRatio * flicker + (knifeInteractive ? 0.55 * flicker : 0);
      candleLight.current.intensity +=
        (target - candleLight.current.intensity) * Math.min(dt * 4, 1);
    }

    /* the slice slides out and turns a little, like it is being served */
    if (wedge.current) {
      const targetOffset = cut ? 0.62 : 0;
      const cur = (wedge.current.userData.offset as number) ?? 0;
      const next = cur + (targetOffset - cur) * Math.min(dt * 2.2, 1);
      wedge.current.userData.offset = next;
      wedge.current.position.set(slideDir.x * next, 0, slideDir.z * next);
      wedge.current.rotation.y = next * 0.16;
    }

    /* the knife lifts away once its job is done */
    if (knife.current) {
      const targetY = cut ? 3.1 : 2.05;
      knife.current.position.y += (targetY - knife.current.position.y) * Math.min(dt * 2, 1);
      if (cut) {
        knife.current.children.forEach((child) => {
          const mesh = child as THREE.Mesh;
          const mat = mesh.material as THREE.MeshStandardMaterial;
          mat.transparent = true;
          mat.opacity = Math.max(0, (mat.opacity ?? 1) - dt * 0.9);
        });
      }
    }
  });

  const beginCut = () => {
    if (!cutting.current) {
      cutting.current = true;
      dragState.current.active = false;
      document.body.style.cursor = "auto";
      onCut();
    }
  };

  const onPlaneDown = (e: ThreeEvent<PointerEvent>) => {
    if (!knifeInteractive || cut || cutting.current) return;
    e.stopPropagation();
    dragState.current = { active: true, dist: 0, lastX: e.point.x };
  };

  const onPlaneMove = (e: ThreeEvent<PointerEvent>) => {
    if (!knifeInteractive || cut || cutting.current) return;
    if (dragState.current.active) {
      dragState.current.dist += Math.abs(e.point.x - dragState.current.lastX);
      dragState.current.lastX = e.point.x;
      if (dragState.current.dist > 0.85) {
        beginCut();
        return;
      }
    }
    /* the knife follows the hand across the cake */
    if (knife.current) {
      const x = Math.max(-1.15, Math.min(1.15, e.point.x));
      const z = Math.max(-0.7, Math.min(0.7, e.point.z * 0.5)) + 0.34;
      knife.current.position.x += (x - knife.current.position.x) * 0.4;
      knife.current.position.z += (z - knife.current.position.z) * 0.4;
    }
  };

  const onPlaneUp = () => {
    /* a simple click/tap also cuts — accessibility first */
    if (
      knifeInteractive &&
      !cut &&
      !cutting.current &&
      dragState.current.active &&
      dragState.current.dist < 0.4
    ) {
      beginCut();
    }
    dragState.current.active = false;
  };

  return (
    <group>
      {/* antique-gold cake stand */}
      <mesh position={[0, 0.04, 0]}>
        <cylinderGeometry args={[0.72, 0.86, 0.08, 32]} />
        <meshStandardMaterial color={COLORS.gold} metalness={0.65} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.4, 0]}>
        <cylinderGeometry args={[0.14, 0.2, 0.6, 20]} />
        <meshStandardMaterial color={COLORS.gold} metalness={0.65} roughness={0.35} />
      </mesh>
      <mesh position={[0, PLATE_Y - 0.035, 0]}>
        <cylinderGeometry args={[1.42, 1.42, 0.07, 40]} />
        <meshStandardMaterial color={COLORS.goldBright} metalness={0.7} roughness={0.3} />
      </mesh>

      {/* shadow pooling on the plate */}
      <mesh position={[0, PLATE_Y + 0.003, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[1.28, 32]} />
        <meshBasicMaterial color="#12060a" transparent opacity={0.32} depthWrite={false} />
      </mesh>

      {/* bottom tier — the cake with one slice missing */}
      <mesh position={[0, TIER1_Y, 0]} rotation={[0, WEDGE_ANGLE, 0]}>
        <cylinderGeometry
          args={[TIER1.r, TIER1.r, TIER1.h, 48, 1, false, 0, Math.PI * 2 - WEDGE_ANGLE]}
        />
        <meshStandardMaterial color={COLORS.frosting} roughness={0.5} />
      </mesh>

      {/* the slice itself (theta 0 → WEDGE_ANGLE) */}
      <group ref={wedge}>
        <mesh position={[0, TIER1_Y, 0]}>
          <cylinderGeometry
            args={[TIER1.r, TIER1.r, TIER1.h, 24, 1, false, 0, WEDGE_ANGLE]}
          />
          <meshStandardMaterial color={COLORS.frosting} roughness={0.5} />
        </mesh>
        {cut && (
          <>
            <SpongeFace angle={0.002} />
            <SpongeFace angle={WEDGE_ANGLE - 0.002} />
          </>
        )}
      </group>

      {/* exposed sponge on the remainder, visible once the slice leaves */}
      {cut && (
        <>
          <SpongeFace angle={-0.002} />
          <SpongeFace angle={WEDGE_ANGLE + 0.002} />
        </>
      )}

      {/* top tier */}
      <mesh position={[0, TIER2_Y, 0]}>
        <cylinderGeometry args={[TIER2.r, TIER2.r, TIER2.h, 40]} />
        <meshStandardMaterial color={COLORS.frostingTop} roughness={0.5} />
      </mesh>
      <mesh position={[0, TIER1_TOP - 0.14, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[TIER1.r - 0.02, 0.045, 12, 60]} />
        <meshStandardMaterial color={COLORS.ribbonRose} roughness={0.6} />
      </mesh>
      <mesh position={[0, TIER2_TOP - 0.1, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[TIER2.r - 0.02, 0.035, 12, 48]} />
        <meshStandardMaterial
          color={COLORS.ribbonGold}
          roughness={0.55}
          metalness={0.25}
        />
      </mesh>

      {/* candles */}
      {Array.from({ length: CANDLE_COUNT }, (_, i) => (
        <Candle
          key={i}
          index={i}
          lit={!outFlames.includes(i)}
          interactive={flamesInteractive}
          onExtinguish={onExtinguish}
          glowTex={glowTex}
          smokeTex={smokeTex}
        />
      ))}

      {/* warm candle glow, cool moon fill */}
      <pointLight
        ref={candleLight}
        position={[0, TIER2_TOP + CANDLE_H + 0.25, 0.25]}
        color="#f2c078"
        intensity={2.4}
        distance={7}
        decay={2}
      />

      {/* the knife */}
      <group ref={knife} position={[1.1, 2.05, 0.34]} rotation={[0.15, -0.4, 0.42]}>
        <mesh>
          <boxGeometry args={[0.6, 0.014, 0.11]} />
          <meshStandardMaterial color={COLORS.steel} metalness={0.85} roughness={0.22} />
        </mesh>
        <mesh position={[0.37, -0.02, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.026, 0.03, 0.17, 10]} />
          <meshStandardMaterial color="#2b2016" roughness={0.6} />
        </mesh>
      </group>

      {/* invisible interaction plane hovering over the cake */}
      {knifeInteractive && !cut && (
        <mesh
          position={[0, TIER1_Y + 0.4, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          onPointerDown={onPlaneDown}
          onPointerMove={onPlaneMove}
          onPointerUp={onPlaneUp}
          onPointerOver={() => (document.body.style.cursor = "crosshair")}
          onPointerOut={() => (document.body.style.cursor = "auto")}
        >
          <circleGeometry args={[1.5, 24]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      )}
    </group>
  );
}

/* ---------------- canvas root ---------------- */

interface CakeCanvasProps {
  flamesInteractive: boolean;
  knifeInteractive: boolean;
  onExtinguish: (i: number) => void;
  onCut: () => void;
}

export default function CakeCanvas({
  flamesInteractive,
  knifeInteractive,
  onExtinguish,
  onCut,
}: CakeCanvasProps) {
  const outFlames = useExperience((s) => s.outFlames);
  const cut = useExperience((s) => s.cakeCut);

  const glowTex = useMemo(
    () =>
      radialTexture([
        [0, "rgba(255,246,224,1)"],
        [0.35, "rgba(255,214,150,0.9)"],
        [0.7, "rgba(242,166,90,0.35)"],
        [1, "rgba(242,166,90,0)"],
      ]),
    [],
  );
  const smokeTex = useMemo(
    () =>
      radialTexture([
        [0, "rgba(200,195,205,0.7)"],
        [0.55, "rgba(170,168,180,0.3)"],
        [1, "rgba(160,158,170,0)"],
      ]),
    [],
  );

  /* dispose generated textures when the canvas unmounts */
  useEffect(() => {
    return () => {
      glowTex.dispose();
      smokeTex.dispose();
    };
  }, [glowTex, smokeTex]);

  return (
    <Canvas
      dpr={[1, 1.75]}
      camera={{ position: [0, 2.35, 4.4], fov: 34 }}
      gl={{ alpha: true, antialias: true }}
      style={{ background: "transparent" }}
    >
      <ambientLight intensity={0.3} color="#c9b8a8" />
      <directionalLight position={[-2.6, 4.5, 1.6]} intensity={0.55} color="#9fb4d8" />
      <group position={[0, -1.3, 0]}>
        <Cake
          outFlames={outFlames}
          flamesInteractive={flamesInteractive}
          knifeInteractive={knifeInteractive}
          cut={cut}
          onExtinguish={onExtinguish}
          onCut={onCut}
          glowTex={glowTex}
          smokeTex={smokeTex}
        />
      </group>
    </Canvas>
  );
}
