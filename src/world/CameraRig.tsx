"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import gsap from "gsap";
import { useStore, motionState } from "@/lib/store";
import { bus } from "@/lib/bus";

const RIG: Record<
  string,
  { pos: [number, number, number]; look: [number, number, number]; follow?: boolean }
> = {
  intro: { pos: [0, 0.34, 6.9], look: [0, 0.5, -2.2] },
  room: { pos: [0, 0.34, 6.5], look: [0, 0.16, -0.5], follow: true },
  memories: { pos: [0, 0.34, 6.5], look: [0, 0.16, -0.5], follow: true },
  aurora: { pos: [0, 0.85, 11.5], look: [0, 0.15, -2.5] },
};

/**
 * Cinematic camera — slow drift, gentle pointer parallax, follows the
 * walking character inside rooms, and shakes on the big moment.
 */
export default function CameraRig() {
  const phase = useStore((s) => s.phase);
  const camera = useThree((s) => s.camera);
  const base = useRef(new THREE.Vector3(...RIG.intro.pos));
  const look = useRef(new THREE.Vector3(...RIG.intro.look));
  const lookTarget = useRef(new THREE.Vector3(...RIG.intro.look));
  const shake = useRef(0);

  useEffect(
    () =>
      bus.on("shake", (v) => {
        shake.current = Math.max(shake.current, (v as number) ?? 0.3);
      }),
    []
  );

  useEffect(() => {
    if (phase === "aurora") {
      // start far out in the night, then settle slowly into the composition
      base.current.set(0, 1.25, 14.5);
      lookTarget.current.set(0, 0.3, -3);
      gsap.to(base.current, {
        x: 0,
        y: 0.52,
        z: 7.4,
        duration: 10,
        delay: 0.5,
        ease: "power2.inOut",
      });
      gsap.to(lookTarget.current, {
        x: 0,
        y: 0.1,
        z: -2.5,
        duration: 10,
        delay: 0.5,
        ease: "power2.inOut",
      });
      return;
    }
    const rig = RIG[phase] ?? RIG.room;
    gsap.to(base.current, {
      x: rig.pos[0],
      y: rig.pos[1],
      z: rig.pos[2],
      duration: 2.6,
      ease: "power2.out",
    });
    gsap.to(lookTarget.current, {
      x: rig.look[0],
      y: rig.look[1],
      z: rig.look[2],
      duration: 2.6,
      ease: "power2.out",
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const p = state.pointer;
    const mobile = useStore.getState().mobile;
    const px = mobile ? 0 : p.x;
    const py = mobile ? 0 : p.y;

    const rig = RIG[phase] ?? RIG.room;
    const follow = rig.follow
      ? THREE.MathUtils.clamp(motionState.charX * 0.62, -2.3, 2.3)
      : 0;

    shake.current = Math.max(0, shake.current - delta * 1.6);
    const sh = shake.current;

    const idleX = phase === "intro" ? Math.sin(t * 0.4) * 0.14 : Math.sin(t * 0.31) * 0.035;
    const idleY = Math.sin(t * 0.47) * 0.022;

    camera.position.set(
      base.current.x +
        px * 0.22 +
        follow +
        idleX +
        (sh > 0 ? (Math.random() - 0.5) * sh * 0.55 : 0),
      base.current.y +
        py * 0.14 +
        idleY +
        (sh > 0 ? (Math.random() - 0.5) * sh * 0.4 : 0),
      base.current.z
    );

    look.current.lerp(lookTarget.current, Math.min(1, delta * 2.2));
    camera.lookAt(look.current);
  });

  return null;
}
