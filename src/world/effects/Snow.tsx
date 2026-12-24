"use client";

import { useId, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { hashString, mulberry32 } from "@/lib/svg";

interface SnowProps {
  count?: number;
  area?: [number, number, number];
  center?: [number, number, number];
  speed?: number;
  size?: number;
}

const VERT = /* glsl */ `
  attribute float aSeed;
  uniform float uTime;
  uniform float uSize;
  uniform float uSpeed;
  uniform float uHeight;
  varying float vFade;
  void main() {
    vec3 p = position;
    float fall = mod(aSeed * 90.0 + uTime * uSpeed * (0.6 + aSeed * 0.8), uHeight);
    p.y -= fall;
    p.x += sin(uTime * (0.5 + aSeed) + aSeed * 20.0) * 0.22;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    float edge = 1.0 - smoothstep(uHeight - 0.35, uHeight, fall);
    vFade = edge * (0.5 + 0.5 * sin(uTime * 2.0 + aSeed * 40.0));
    gl_PointSize = min(uSize * (0.5 + aSeed) * (300.0 / -mv.z), 9.0);
  }
`;

const FRAG = /* glsl */ `
  varying float vFade;
  void main() {
    vec2 uv = gl_PointCoord - 0.5;
    float d = length(uv);
    float a = smoothstep(0.5, 0.05, d) * vFade * 0.75;
    if (a < 0.01) discard;
    gl_FragColor = vec4(0.85, 0.88, 0.95, a);
  }
`;

/** Slow falling snow. */
export default function Snow({
  count = 220,
  area = [12, 4, 3],
  center = [0, 1.2, -0.5],
  speed = 0.5,
  size = 2.2,
}: SnowProps) {
  const mat = useRef<THREE.ShaderMaterial>(null);
  const reactId = useId();

  const { positions, seeds } = useMemo(() => {
    const rand = mulberry32(hashString(reactId));
    const positions = new Float32Array(count * 3);
    const seeds = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = center[0] + (rand() - 0.5) * area[0];
      positions[i * 3 + 1] = center[1];
      positions[i * 3 + 2] = center[2] + (rand() - 0.5) * area[2];
      seeds[i] = rand();
    }
    return { positions, seeds };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count, reactId]);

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
        vertexShader={VERT}
        fragmentShader={FRAG}
        uniforms={{
          uTime: { value: 0 },
          uSize: { value: size },
          uSpeed: { value: speed },
          uHeight: { value: area[1] },
        }}
      />
    </points>
  );
}
