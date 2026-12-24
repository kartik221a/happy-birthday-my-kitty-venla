"use client";

import { useId, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { hashString, mulberry32 } from "@/lib/svg";

interface SmokeProps {
  origin: [number, number, number];
  /** particles per second */
  rate?: number;
  count?: number;
  /** seconds each particle lives */
  life?: number;
  color?: [number, number, number];
  wind?: [number, number, number];
  active?: boolean;
  opacity?: number;
}

const VERT = /* glsl */ `
  attribute float aBirth;
  attribute float aSeed;
  uniform float uTime;
  uniform float uLife;
  uniform vec3 uWind;
  varying float vAge;
  varying float vSeed;
  void main() {
    float age = (uTime - aBirth) / uLife;
    vAge = age;
    vSeed = aSeed;
    if (age < 0.0 || age > 1.0) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      gl_PointSize = 0.0;
      return;
    }
    vec3 p = position;
    float k = age * uLife;
    p += uWind * k;
    p.x += sin(aSeed * 43.0 + age * 5.0) * 0.05 * age;
    p.z += cos(aSeed * 31.0 + age * 4.0) * 0.04 * age;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = min((7.0 + aSeed * 8.0) * (0.35 + age * 2.1) * (300.0 / -mv.z), 56.0);
  }
`;

const FRAG = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  varying float vAge;
  varying float vSeed;
  void main() {
    vec2 uv = gl_PointCoord - 0.5;
    float d = length(uv);
    float circle = smoothstep(0.5, 0.08, d);
    float fadeIn = smoothstep(0.0, 0.12, vAge);
    float fadeOut = 1.0 - smoothstep(0.55, 1.0, vAge);
    float a = circle * fadeIn * fadeOut * uOpacity;
    if (a < 0.004) discard;
    gl_FragColor = vec4(uColor, a);
  }
`;

/** GPU-friendly drifting smoke — candle wisps, cigarette trails. */
export default function Smoke({
  origin,
  rate = 9,
  count = 64,
  life = 3.2,
  color = [0.62, 0.66, 0.74],
  wind = [0.04, 0.55, 0],
  active = true,
  opacity = 0.34,
}: SmokeProps) {
  const mat = useRef<THREE.ShaderMaterial>(null);
  const geo = useRef<THREE.BufferGeometry>(null);
  const nextSpawn = useRef(0);
  const cursor = useRef(0);
  const reactId = useId();

  const { positions, births, seeds } = useMemo(() => {
    const rand = mulberry32(hashString(reactId));
    const positions = new Float32Array(count * 3);
    const births = new Float32Array(count);
    const seeds = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = origin[0] + (rand() - 0.5) * 0.012;
      positions[i * 3 + 1] = origin[1];
      positions[i * 3 + 2] = origin[2] + (rand() - 0.5) * 0.012;
      births[i] = -1000;
      seeds[i] = rand();
    }
    return { positions, births, seeds };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count, reactId]);

  useFrame((state) => {
    const m = mat.current;
    if (!m) return;
    const now = state.clock.elapsedTime;
    m.uniforms.uTime.value = now;
    if (!active) return;
    const interval = 1 / rate;
    if (now >= nextSpawn.current) {
      nextSpawn.current = now + interval;
      const attr = geo.current?.getAttribute("aBirth") as
        | THREE.BufferAttribute
        | undefined;
      if (attr) {
        attr.setX(cursor.current, now);
        attr.needsUpdate = true;
        cursor.current = (cursor.current + 1) % count;
      }
    }
  });

  return (
    <points>
      <bufferGeometry ref={geo}>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-aBirth" args={[births, 1]} />
        <bufferAttribute attach="attributes-aSeed" args={[seeds, 1]} />
      </bufferGeometry>
      <shaderMaterial
        ref={mat}
        transparent
        depthWrite={false}
        vertexShader={VERT}
        fragmentShader={FRAG}
        uniforms={{
          uTime: { value: 0 },
          uLife: { value: life },
          uWind: { value: new THREE.Vector3(...wind) },
          uColor: { value: new THREE.Color(...color) },
          uOpacity: { value: opacity },
        }}
      />
    </points>
  );
}
