"use client";

import { useId, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { hashString, mulberry32 } from "@/lib/svg";

interface DustProps {
  count?: number;
  /** [width, height, depth] of the volume */
  area?: [number, number, number];
  center?: [number, number, number];
  color?: string;
  size?: number;
  speed?: number;
  seed?: number;
}

const VERT = /* glsl */ `
  attribute float aSeed;
  uniform float uTime;
  uniform float uSize;
  uniform float uSpeed;
  uniform vec3 uArea;
  uniform vec3 uCenter;
  varying float vTwinkle;
  varying float vSeed;
  void main() {
    vec3 p = position;
    float t = uTime * uSpeed + aSeed * 40.0;
    p.x += sin(t * 0.7 + aSeed * 6.28) * 0.28;
    p.y += sin(t * 0.5 + aSeed * 12.0) * 0.2;
    p.z += cos(t * 0.6 + aSeed * 9.0) * 0.18;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = min(uSize * (0.6 + aSeed * 0.9) * (300.0 / -mv.z), 10.0);
    vTwinkle = 0.55 + 0.45 * sin(uTime * (1.2 + aSeed * 2.0) + aSeed * 30.0);
    vSeed = aSeed;
    // wrap drift inside the volume
    if (p.x < uCenter.x - uArea.x / 2.0) p.x += uArea.x;
    if (p.x > uCenter.x + uArea.x / 2.0) p.x -= uArea.x;
  }
`;

const FRAG = /* glsl */ `
  uniform vec3 uColor;
  varying float vTwinkle;
  varying float vSeed;
  void main() {
    vec2 uv = gl_PointCoord - 0.5;
    float d = length(uv);
    float a = smoothstep(0.5, 0.05, d) * vTwinkle * 0.5;
    if (a < 0.01) discard;
    gl_FragColor = vec4(uColor, a);
  }
`;

/** Floating dust motes / fireflies. */
export default function Dust({
  count = 110,
  area = [10, 3.4, 4],
  center = [0, 0.2, 0],
  color = "#d8c9a2",
  size = 2.4,
  speed = 0.25,
  seed,
}: DustProps) {
  const mat = useRef<THREE.ShaderMaterial>(null);
  const reactId = useId();

  const { positions, seeds } = useMemo(() => {
    const rand = mulberry32(seed ?? hashString(reactId));
    const positions = new Float32Array(count * 3);
    const seeds = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = center[0] + (rand() - 0.5) * area[0];
      positions[i * 3 + 1] = center[1] + (rand() - 0.5) * area[1];
      positions[i * 3 + 2] = center[2] + (rand() - 0.5) * area[2];
      seeds[i] = rand();
    }
    return { positions, seeds };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count, seed, reactId]);

  useFrame((state) => {
    if (mat.current) mat.current.uniforms.uTime.value = state.clock.elapsedTime;
  });

  return (
    <points>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-aSeed" args={[seeds, 1]} />
      </bufferGeometry>
      <shaderMaterial
        ref={mat}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        vertexShader={VERT}
        fragmentShader={FRAG}
        uniforms={{
          uTime: { value: 0 },
          uSize: { value: size },
          uSpeed: { value: speed },
          uArea: { value: new THREE.Vector3(...area) },
          uCenter: { value: new THREE.Vector3(...center) },
          uColor: { value: new THREE.Color(color) },
        }}
      />
    </points>
  );
}
