"use client";

import { useId, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { hashString, mulberry32 } from "@/lib/svg";

interface StarsProps {
  count?: number;
  width?: number;
  height?: number;
  yBase?: number;
  size?: number;
  position?: [number, number, number];
}

const VERT = /* glsl */ `
  attribute float aSeed;
  uniform float uTime;
  uniform float uSize;
  varying float vTw;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = min(uSize * (0.5 + aSeed * 1.4) * (300.0 / -mv.z), 5.5);
    vTw = 0.5 + 0.5 * sin(uTime * (0.6 + aSeed * 2.4) + aSeed * 80.0);
  }
`;

const FRAG = /* glsl */ `
  varying float vTw;
  void main() {
    vec2 uv = gl_PointCoord - 0.5;
    float d = length(uv);
    float a = smoothstep(0.5, 0.02, d) * (0.35 + 0.65 * vTw);
    if (a < 0.01) discard;
    gl_FragColor = vec4(0.87, 0.9, 0.98, a);
  }
`;

/** Twinkling stars for wide night skies. */
export default function Stars({
  count = 320,
  width = 34,
  height = 8,
  yBase = 1.2,
  size = 2.6,
  position,
}: StarsProps) {
  const mat = useRef<THREE.ShaderMaterial>(null);
  const reactId = useId();

  const { positions, seeds } = useMemo(() => {
    const rand = mulberry32(hashString(reactId));
    const positions = new Float32Array(count * 3);
    const seeds = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (rand() - 0.5) * width;
      positions[i * 3 + 1] = yBase + rand() * height;
      positions[i * 3 + 2] = (rand() - 0.5) * 1.5;
      seeds[i] = rand();
    }
    return { positions, seeds };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count, reactId]);

  useFrame((state) => {
    if (mat.current) mat.current.uniforms.uTime.value = state.clock.elapsedTime;
  });

  return (
    <points position={position}>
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
        }}
      />
    </points>
  );
}
