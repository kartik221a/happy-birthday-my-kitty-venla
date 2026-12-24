"use client";

import { useEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { bus } from "@/lib/bus";

const COUNT = 220;
const PALETTE = ["#c9a45c", "#6e2438", "#3fae9f", "#e8dcc6", "#8e3a52"];

interface P {
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  rot: number;
  rotV: number;
  life: number;
  scale: number;
}

/** Golden celebratory burst — fired on the cake-cutting BOOM. */
export default function Confetti() {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const parts = useRef<P[]>([]);
  const dummy = useRef(new THREE.Object3D());
  const burst = useRef(false);

  useEffect(() => {
    parts.current = Array.from({ length: COUNT }, () => ({
      pos: new THREE.Vector3(),
      vel: new THREE.Vector3(),
      rot: Math.random() * Math.PI,
      rotV: (Math.random() - 0.5) * 12,
      life: -1,
      scale: 0.7 + Math.random() * 0.6,
    }));
    const m = mesh.current;
    if (m) {
      for (let i = 0; i < COUNT; i++) {
        m.setColorAt(i, new THREE.Color(PALETTE[i % PALETTE.length]));
      }
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
    return bus.on("celebrate", (payload) => {
      const origin = (payload as [number, number, number]) ?? [0, 0, 0];
      burst.current = true;
      parts.current.forEach((p, i) => {
        p.pos.set(
          origin[0] + (Math.random() - 0.5) * 0.24,
          origin[1] + (Math.random() - 0.5) * 0.1,
          origin[2] + (Math.random() - 0.5) * 0.2
        );
        const a = Math.random() * Math.PI * 2;
        const r = 0.4 + Math.random() * 1.6;
        p.vel.set(
          Math.cos(a) * r * 0.9,
          2.1 + Math.random() * 2.8,
          Math.sin(a) * r * 0.5 + 0.6
        );
        p.rot = Math.random() * Math.PI;
        p.rotV = (Math.random() - 0.5) * 14;
        p.life = 0;
      });
    });
  }, []);

  useFrame((_, delta) => {
    const m = mesh.current;
    if (!m || !burst.current) return;
    const dt = Math.min(delta, 0.05);
    let alive = 0;
    parts.current.forEach((p, i) => {
      if (p.life >= 0) {
        alive++;
        p.life += dt;
        p.vel.y -= 3.2 * dt;
        p.vel.multiplyScalar(1 - 0.7 * dt);
        p.pos.addScaledVector(p.vel, dt);
        p.pos.x += Math.sin(p.life * 5 + i) * 0.18 * dt;
        p.rot += p.rotV * dt;
        if (p.life > 4.6) p.life = -1;
      }
      const s =
        p.life < 0
          ? 0
          : p.scale * (p.life > 3.9 ? Math.max(0, 1 - (p.life - 3.9) / 0.7) : 1);
      dummy.current.position.copy(p.pos);
      dummy.current.rotation.set(p.rot, p.rot * 0.7, p.rot * 1.3);
      dummy.current.scale.setScalar(Math.max(0.0001, s));
      dummy.current.updateMatrix();
      m.setMatrixAt(i, dummy.current.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
    if (alive === 0) burst.current = false;
  });

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, COUNT]} frustumCulled={false}>
      <planeGeometry args={[0.03, 0.052]} />
      <meshBasicMaterial side={THREE.DoubleSide} toneMapped={false} />
    </instancedMesh>
  );
}
