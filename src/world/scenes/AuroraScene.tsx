"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import gsap from "gsap";
import { FLOOR_Y } from "./RoomShell";
import Dust from "../effects/Dust";
import Snow from "../effects/Snow";
import Stars from "../effects/Stars";
import Smoke from "../effects/Smoke";
import { useSvgTexture, useCanvasTexture, mulberry32 } from "@/lib/svg";
import { characterArt } from "@/art/characters";
import { drawGlow } from "@/art/props";
import { useStore } from "@/lib/store";
import { audio } from "@/lib/audio";

// ---------------------------------------------------------------------------
// shaders
// ---------------------------------------------------------------------------

const AURORA_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const NOISE_GLSL = /* glsl */ `
  float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453123); }
  float noise(in vec2 p){
    vec2 i = floor(p); vec2 f = fract(p);
    vec2 u = f*f*(3.0-2.0*f);
    return mix(mix(hash(i+vec2(0.0,0.0)), hash(i+vec2(1.0,0.0)), u.x),
               mix(hash(i+vec2(0.0,1.0)), hash(i+vec2(1.0,1.0)), u.x), u.y);
  }
  float fbm(vec2 p){
    float v = 0.0; float a = 0.5;
    for(int i=0;i<4;i++){ v += a*noise(p); p *= 2.03; a *= 0.55; }
    return v;
  }
`;

const AURORA_FRAG = /* glsl */ `
  varying vec2 vUv;
  uniform float uTime;
  ${NOISE_GLSL}
  void main() {
    vec2 uv = vUv;
    float t = uTime * 0.06;
    vec3 col = vec3(0.0);
    for (int i = 0; i < 3; i++) {
      float fi = float(i);
      vec2 q = vec2(uv.x * (1.6 + fi * 0.5) + t * (0.7 + fi * 0.4), uv.y * (0.55 + fi * 0.22));
      float n = fbm(q * 2.2);
      float x = uv.x + (n - 0.5) * 0.5;
      float center = (fi - 1.0) * 0.24 + sin(t * 1.6 + fi) * 0.05;
      float band = exp(-pow((x - center) * 7.5, 2.0));
      float vert = pow(abs(sin(uv.x * 18.0 + n * 9.0 + t * 9.0)), 3.0) * 0.6 + 0.4;
      float mask = smoothstep(0.02, 0.4, uv.y) * (1.0 - smoothstep(0.55, 0.98, uv.y));
      vec3 c = mix(vec3(0.16, 0.75, 0.5), vec3(0.42, 0.4, 0.85), clamp(uv.y * 0.9 + fi * 0.16, 0.0, 1.0));
      col += c * band * vert * mask * (0.62 - fi * 0.14);
    }
    col += vec3(0.01, 0.03, 0.045) * smoothstep(0.7, 0.0, uv.y);
    gl_FragColor = vec4(col, 1.0);
  }
`;

const LAKE_FRAG = /* glsl */ `
  varying vec2 vUv;
  uniform float uTime;
  ${NOISE_GLSL}
  float band(vec2 uv, float t, float off) {
    float x = uv.x * 2.6 + sin(uv.x * 6.0 + t * 0.4) * 0.12 + off;
    float n = sin(x * 2.1 + t * 0.5) * 0.5 + sin(x * 5.0 - t * 0.34) * 0.3 + sin(x * 10.0 + t * 0.2) * 0.2;
    return exp(-pow((uv.y - 0.5 - n * 0.3) * 4.5, 2.0));
  }
  void main() {
    float ripple = 0.55 + 0.45 * sin(vUv.y * 90.0 + sin(vUv.x * 26.0) * 3.0 + uTime * 1.8);
    float stretch = smoothstep(0.0, 0.5, vUv.y);
    vec2 muv = vec2(vUv.x + sin(vUv.y * 40.0 + uTime * 1.2) * 0.012, 1.0 - vUv.y);
    float b1 = band(muv, uTime * 0.65, 0.0) * 0.8;
    float b2 = band(vec2(muv.x * 1.35, muv.y * 0.85), uTime * 0.45, 2.2) * 0.5;
    vec3 green = vec3(0.14, 0.5, 0.36);
    vec3 violet = vec3(0.24, 0.22, 0.5);
    vec3 col = green * b1 + violet * b2;
    col *= (0.4 + 0.6 * ripple * 0.55) * (0.55 + 0.45 * stretch);
    col += vec3(0.012, 0.028, 0.045);
    float fade = smoothstep(0.02, 0.22, vUv.y);
    gl_FragColor = vec4(col * fade, 1.0);
  }
`;

const AURORA_UNIFORMS = { uTime: { value: 0 } };

// ---------------------------------------------------------------------------
// helpers
// ---------------------------------------------------------------------------

function makeRidgeGeometry(width: number, height: number, seed: number): THREE.ShapeGeometry {
  const rnd = mulberry32(seed);
  const shape = new THREE.Shape();
  shape.moveTo(-width / 2, 0);
  const n = 48;
  for (let i = 0; i <= n; i++) {
    const x = -width / 2 + (width * i) / n;
    const peak = i % 2 === 0 ? 0.35 + rnd() * 0.65 : 0.12 + rnd() * 0.3;
    const y = Math.max(0.015, peak * height);
    shape.lineTo(x, y);
  }
  shape.lineTo(width / 2, 0);
  shape.closePath();
  return new THREE.ShapeGeometry(shape);
}

function drawSmokeSprite(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
  g.addColorStop(0, "rgba(170,220,205,0.5)");
  g.addColorStop(1, "rgba(170,220,205,0)");
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

// ---------------------------------------------------------------------------

/**
 * Chapter V — under the aurora. A quiet lake, moving lights, and two
 * people sitting close together at the end of a long night.
 */
export default function AuroraScene() {
  const auroraMat = useRef<THREE.ShaderMaterial>(null);
  const lakeMat = useRef<THREE.ShaderMaterial>(null);
  const emberK = useRef<THREE.Mesh>(null);
  const emberV = useRef<THREE.Mesh>(null);

  const kartikTex = useSvgTexture(characterArt.kartikSit, 460, 480);
  const venlaTex = useSvgTexture(characterArt.venlaSit, 460, 480);
  const glowTex = useCanvasTexture(128, 128, (ctx, w, h) => drawGlow(ctx, w, h, "111,220,190"));

  const ridges = useMemo(
    () => [
      { geo: makeRidgeGeometry(34, 2.6, 11), color: "#101c26", z: -11.5 },
      { geo: makeRidgeGeometry(30, 2.0, 23), color: "#0a121a", z: -9 },
      { geo: makeRidgeGeometry(26, 1.4, 37), color: "#060b10", z: -6.5 },
    ],
    []
  );

  const auroraUniforms = useMemo(() => ({ uTime: { value: 0 } }), []);
  const lakeUniforms = useMemo(() => ({ uTime: { value: 0 } }), []);

  useEffect(() => {
    audio.playFor("aurora", 4.5);
    const t = window.setTimeout(() => useStore.getState().beginFinal(), 7200);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (auroraMat.current) auroraMat.current.uniforms.uTime.value = t;
    if (lakeMat.current) lakeMat.current.uniforms.uTime.value = t;
    const flick = 0.75 + 0.25 * Math.abs(Math.sin(t * 2.3)) + 0.12 * Math.sin(t * 17.0);
    if (emberK.current) {
      (emberK.current.material as THREE.MeshBasicMaterial).color.setRGB(1.0 * flick, 0.42 * flick, 0.18 * flick);
    }
    if (emberV.current) {
      const f = 0.7 + 0.3 * Math.abs(Math.sin(t * 2.7 + 1)) + 0.1 * Math.sin(t * 19.0);
      (emberV.current.material as THREE.MeshBasicMaterial).color.setRGB(1.0 * f, 0.42 * f, 0.18 * f);
    }
  });

  // cigarette geometry (tiny, angled up from each hand)
  const cig = (dir: 1 | -1) => (
    <group rotation={[0, 0, dir * -0.7]}>
      <mesh>
        <cylinderGeometry args={[0.0065, 0.0065, 0.085, 6]} />
        <meshBasicMaterial color="#d8cfc0" toneMapped={false} />
      </mesh>
    </group>
  );

  return (
    <group>
      {/* night sky base */}
      <mesh position={[0, 3.2, -16]}>
        <planeGeometry args={[42, 14]} />
        <meshBasicMaterial color="#040711" toneMapped={false} />
      </mesh>
      <Stars count={420} width={40} height={8.5} yBase={1.0} size={2.6} position-z={-15.5} />

      {/* aurora curtains */}
      <mesh position={[0, 3.4, -15]}>
        <planeGeometry args={[38, 11.5]} />
        <shaderMaterial
          ref={auroraMat}
          vertexShader={AURORA_VERT}
          fragmentShader={AURORA_FRAG}
          uniforms={auroraUniforms}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </mesh>
      {/* closer, fainter curtain for parallax depth */}
      <mesh position={[3.5, 2.6, -11]} rotation={[0, -0.12, 0]}>
        <planeGeometry args={[24, 8.5]} />
        <shaderMaterial
          vertexShader={AURORA_VERT}
          fragmentShader={AURORA_FRAG}
          uniforms={auroraUniforms}
          transparent
          opacity={0.4}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </mesh>

      {/* moon */}
      <mesh position={[-6.2, 3.6, -14.5]}>
        <circleGeometry args={[0.5, 32]} />
        <meshBasicMaterial color="#e4e1cf" toneMapped={false} />
      </mesh>
      <mesh position={[-6.2, 3.6, -14.5]}>
        <planeGeometry args={[5, 5]} />
        <meshBasicMaterial
          map={glowTex}
          transparent
          opacity={0.3}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>

      {/* mountain silhouettes */}
      {ridges.map((r, i) => (
        <mesh key={i} position={[0, FLOOR_Y, r.z]} geometry={r.geo}>
          <meshBasicMaterial color={r.color} toneMapped={false} />
        </mesh>
      ))}

      {/* lake */}
      <mesh position={[0, FLOOR_Y - 0.02, -7]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[42, 11]} />
        <shaderMaterial
          ref={lakeMat}
          vertexShader={AURORA_VERT}
          fragmentShader={LAKE_FRAG}
          uniforms={lakeUniforms}
          toneMapped={false}
        />
      </mesh>

      {/* near shore */}
      <mesh position={[0, FLOOR_Y - 0.01, 2.4]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[42, 7]} />
        <meshBasicMaterial color="#05080e" toneMapped={false} />
      </mesh>

      {/* aurora backlight behind the bench */}
      <mesh position={[0, 0.2, 0.4]}>
        <planeGeometry args={[4.5, 2.6]} />
        <meshBasicMaterial
          map={glowTex}
          transparent
          opacity={0.14}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>

      {/* bench */}
      <group position={[0, FLOOR_Y, 1.7]}>
        <mesh position={[0, 0.46, 0]}>
          <boxGeometry args={[1.7, 0.06, 0.44]} />
          <meshStandardMaterial color="#1a120c" roughness={0.7} />
        </mesh>
        {[-0.7, 0.7].map((dx, i) => (
          <mesh key={i} position={[dx, 0.22, 0]}>
            <boxGeometry args={[0.09, 0.44, 0.4]} />
            <meshStandardMaterial color="#120c08" roughness={0.75} />
          </mesh>
        ))}
      </group>

      {/* the two of them, shoulder to shoulder, facing the lights */}
      {kartikTex && (
        <mesh position={[-0.36, FLOOR_Y + 0.85, 1.66]}>
          <planeGeometry args={[0.76, 0.79]} />
          <meshBasicMaterial map={kartikTex} transparent alphaTest={0.1} toneMapped={false} />
        </mesh>
      )}
      {venlaTex && (
        <mesh position={[0.38, FLOOR_Y + 0.85, 1.64]}>
          <planeGeometry args={[0.76, 0.79]} />
          <meshBasicMaterial map={venlaTex} transparent alphaTest={0.1} toneMapped={false} />
        </mesh>
      )}

      {/* cigarettes + embers + smoke */}
      <group position={[-0.19, FLOOR_Y + 0.36, 1.68]}>{cig(1)}</group>
      <mesh ref={emberK} position={[-0.145, FLOOR_Y + 0.42, 1.69]}>
        <sphereGeometry args={[0.009, 8, 8]} />
        <meshBasicMaterial color="#ff7a3d" toneMapped={false} />
      </mesh>
      <Smoke
        origin={[-0.14, FLOOR_Y + 0.43, 1.69]}
        rate={7}
        count={48}
        life={4.4}
        opacity={0.24}
        wind={[-0.05, 0.42, 0]}
        color={[0.66, 0.74, 0.72]}
      />
      <group position={[0.17, FLOOR_Y + 0.36, 1.66]}>{cig(-1)}</group>
      <mesh ref={emberV} position={[0.115, FLOOR_Y + 0.42, 1.67]}>
        <sphereGeometry args={[0.009, 8, 8]} />
        <meshBasicMaterial color="#ff7a3d" toneMapped={false} />
      </mesh>
      <Smoke
        origin={[0.12, FLOOR_Y + 0.43, 1.67]}
        rate={7}
        count={48}
        life={4.4}
        opacity={0.24}
        wind={[0.05, 0.42, 0]}
        color={[0.66, 0.74, 0.72]}
      />

      {/* snow + fireflies */}
      <Snow count={240} area={[20, 6, 4]} center={[0, 2.2, -1]} speed={0.4} size={1.9} />
      <Dust count={70} area={[14, 2, 3]} center={[0, -0.2, -1]} color="#7fe3c0" size={2.1} speed={0.2} />
      <Dust count={60} area={[10, 2.4, 2]} center={[0, 0.2, 1.4]} color="#9db4d8" size={2} speed={0.12} />

      <ambientLight intensity={0.32} color="#2c4452" />
      <directionalLight position={[-5, 4, 2]} intensity={0.5} color="#3fae9f" />
    </group>
  );
}

// keep unused-but-imported symbol references tidy
void drawSmokeSprite;
