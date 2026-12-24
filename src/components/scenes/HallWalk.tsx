"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { hallFrames } from "@/content/content";
import { mulberry32, range } from "@/lib/rng";

/* ------------------------------------------------------------------ */
/* procedural canvas textures                                          */
/* ------------------------------------------------------------------ */

function canvasTexture(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D) => void,
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (ctx) draw(ctx);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeWallTexture(): THREE.CanvasTexture {
  const rnd = mulberry32(31);
  return canvasTexture(512, 512, (ctx) => {
    // dark wood paneling
    const shades = ["#181510", "#15120e", "#1a1712", "#131009"];
    let x = 0;
    let i = 0;
    while (x < 512) {
      const w = 46 + Math.floor(rnd() * 26);
      ctx.fillStyle = shades[i % shades.length];
      ctx.fillRect(x, 0, w, 512);
      ctx.fillStyle = "rgba(0,0,0,0.35)";
      ctx.fillRect(x, 0, 1, 512);
      x += w;
      i += 1;
    }
    // faint wood grain
    ctx.strokeStyle = "rgba(0,0,0,0.22)";
    for (let g = 0; g < 26; g += 1) {
      const gx = Math.floor(rnd() * 512);
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.bezierCurveTo(gx + 6, 170, gx - 6, 340, gx + 4, 512);
      ctx.stroke();
    }
    // gold cornice + wainscot rail
    ctx.fillStyle = "rgba(212,175,55,0.55)";
    ctx.fillRect(0, 26, 512, 3);
    ctx.fillStyle = "rgba(212,175,55,0.32)";
    ctx.fillRect(0, 34, 512, 1);
    ctx.fillStyle = "rgba(212,175,55,0.45)";
    ctx.fillRect(0, 448, 512, 4);
  });
}

function makeFloorTexture(): THREE.CanvasTexture {
  const rnd = mulberry32(77);
  return canvasTexture(512, 512, (ctx) => {
    // dark wood floor
    ctx.fillStyle = "#100d08";
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = "rgba(0,0,0,0.4)";
    for (let y = 0; y < 512; y += 42) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }
    // burgundy runner down the middle (x = across corridor width)
    const grad = ctx.createLinearGradient(102, 0, 410, 0);
    grad.addColorStop(0, "#3a1622");
    grad.addColorStop(0.5, "#4a1d2c");
    grad.addColorStop(1, "#3a1622");
    ctx.fillStyle = grad;
    ctx.fillRect(112, 0, 288, 512);
    // gold trim
    ctx.fillStyle = "rgba(212,175,55,0.5)";
    ctx.fillRect(108, 0, 3, 512);
    ctx.fillRect(401, 0, 3, 512);
    // worn edges
    for (let k = 0; k < 40; k += 1) {
      ctx.fillStyle = "rgba(0,0,0,0.28)";
      ctx.fillRect(112 + rnd() * 288, rnd() * 512, 30 + rnd() * 50, 2);
    }
  });
}

function makeWindowTexture(): THREE.CanvasTexture {
  return canvasTexture(256, 512, (ctx) => {
    ctx.clearRect(0, 0, 256, 512);
    // arch shape
    ctx.beginPath();
    ctx.moveTo(24, 512);
    ctx.lineTo(24, 200);
    ctx.quadraticCurveTo(24, 40, 128, 36);
    ctx.quadraticCurveTo(232, 40, 232, 200);
    ctx.lineTo(232, 512);
    ctx.closePath();
    ctx.clip();
    const grad = ctx.createRadialGradient(128, 220, 30, 128, 260, 320);
    grad.addColorStop(0, "#d7e4f4");
    grad.addColorStop(0.5, "#8fa8cc");
    grad.addColorStop(1, "#2a3550");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 512);
    // mullions
    ctx.strokeStyle = "rgba(8, 10, 16, 0.9)";
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(128, 36);
    ctx.lineTo(128, 512);
    ctx.moveTo(24, 300);
    ctx.lineTo(232, 300);
    ctx.stroke();
    // thin frame
    ctx.lineWidth = 8;
    ctx.strokeStyle = "#0a0e17";
    ctx.stroke();
  });
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const attempt = line ? `${line} ${word}` : word;
    if (ctx.measureText(attempt).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = attempt;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function makeMessageTexture(message: string): THREE.CanvasTexture {
  return canvasTexture(512, 640, (ctx) => {
    const grad = ctx.createLinearGradient(0, 0, 512, 640);
    grad.addColorStop(0, "#10141f");
    grad.addColorStop(0.5, "#0b0e17");
    grad.addColorStop(1, "#131926");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 640);

    // double gold border
    ctx.strokeStyle = "rgba(212,175,55,0.75)";
    ctx.lineWidth = 6;
    ctx.strokeRect(26, 26, 460, 588);
    ctx.strokeStyle = "rgba(212,175,55,0.35)";
    ctx.lineWidth = 2;
    ctx.strokeRect(44, 44, 424, 552);

    // flourish
    ctx.strokeStyle = "rgba(212,175,55,0.6)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(120, 118);
    ctx.lineTo(392, 118);
    ctx.stroke();
    ctx.fillStyle = "#d4af37";
    ctx.beginPath();
    ctx.moveTo(256, 110);
    ctx.lineTo(264, 118);
    ctx.lineTo(256, 126);
    ctx.lineTo(248, 118);
    ctx.closePath();
    ctx.fill();

    // hand-lettered message
    ctx.fillStyle = "#e8dcc6";
    ctx.font = "italic 32px Georgia, 'Times New Roman', serif";
    ctx.textAlign = "center";
    const lines = wrapText(ctx, message, 380);
    const startY = 320 - (lines.length - 1) * 24;
    lines.forEach((line, i) => {
      ctx.fillText(line, 256, startY + i * 48);
    });

    // flourish below
    ctx.strokeStyle = "rgba(212,175,55,0.6)";
    ctx.beginPath();
    ctx.moveTo(160, 540);
    ctx.lineTo(352, 540);
    ctx.stroke();
  });
}

function makeGlowTexture(): THREE.CanvasTexture {
  return canvasTexture(256, 256, (ctx) => {
    const grad = ctx.createRadialGradient(128, 128, 10, 128, 128, 128);
    grad.addColorStop(0, "rgba(245, 208, 138, 0.95)");
    grad.addColorStop(0.4, "rgba(212, 175, 55, 0.42)");
    grad.addColorStop(1, "rgba(212, 175, 55, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  });
}

function makeDustTexture(): THREE.CanvasTexture {
  return canvasTexture(32, 32, (ctx) => {
    const grad = ctx.createRadialGradient(16, 16, 1, 16, 16, 15);
    grad.addColorStop(0, "rgba(255, 244, 214, 1)");
    grad.addColorStop(0.5, "rgba(217, 201, 160, 0.6)");
    grad.addColorStop(1, "rgba(217, 201, 160, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 32, 32);
  });
}

/* ------------------------------------------------------------------ */
/* the walk                                                            */
/* ------------------------------------------------------------------ */

const CORRIDOR_LENGTH = 46;
const CORRIDOR_WIDTH = 6;
const CORRIDOR_HEIGHT = 4.6;
const FRAME_Z = [-6, -12, -18, -24, -30];
const ARRIVE_Z = CORRIDOR_LENGTH - 4.4;

interface HallWalkProps {
  onArrive: () => void;
}

export function HallWalk({ onArrive }: HallWalkProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const onArriveRef = useRef(onArrive);

  useEffect(() => {
    onArriveRef.current = onArrive;
  }, [onArrive]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const width = mount.clientWidth || window.innerWidth;
    const height = mount.clientHeight || window.innerHeight;

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height, false);
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.className = "walk-canvas";
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x05070d);
    scene.fog = new THREE.Fog(0x05070d, 9, 34);

    const camera = new THREE.PerspectiveCamera(62, width / height, 0.1, 70);
    camera.position.set(0, 1.55, 0);

    const disposables: Array<{ dispose: () => void }> = [];
    const track = <T extends { dispose: () => void }>(x: T): T => {
      disposables.push(x);
      return x;
    };

    /* ----- lights ----- */
    scene.add(new THREE.HemisphereLight(0x2a3550, 0x120a08, 0.7));
    scene.add(new THREE.AmbientLight(0x1a2135, 1.1));
    const moon = new THREE.DirectionalLight(0x8fa8cc, 1.1);
    moon.position.set(6, 6, -14);
    moon.target.position.set(0, 1, -20);
    scene.add(moon);
    scene.add(moon.target);

    /* ----- corridor shell ----- */
    const wallTex = track(makeWallTexture());
    wallTex.wrapS = THREE.RepeatWrapping;
    wallTex.wrapT = THREE.RepeatWrapping;
    wallTex.repeat.set(12, 1);
    wallTex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());

    const floorTex = track(makeFloorTexture());
    floorTex.wrapS = THREE.RepeatWrapping;
    floorTex.wrapT = THREE.RepeatWrapping;
    floorTex.repeat.set(1, 16);
    floorTex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());

    const wallMat = track(
      new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.92, metalness: 0.05 }),
    );
    const floorMat = track(
      new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.85, metalness: 0.08 }),
    );
    const ceilingMat = track(
      new THREE.MeshStandardMaterial({ color: 0x0b0d13, roughness: 1 }),
    );

    const floorGeo = track(new THREE.PlaneGeometry(CORRIDOR_WIDTH, CORRIDOR_LENGTH));
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0, -CORRIDOR_LENGTH / 2);
    scene.add(floor);

    const ceilingGeo = track(new THREE.PlaneGeometry(CORRIDOR_WIDTH, CORRIDOR_LENGTH));
    const ceiling = new THREE.Mesh(ceilingGeo, ceilingMat);
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.set(0, CORRIDOR_HEIGHT, -CORRIDOR_LENGTH / 2);
    scene.add(ceiling);

    const wallGeo = track(new THREE.PlaneGeometry(CORRIDOR_LENGTH, CORRIDOR_HEIGHT));
    const wallLeft = new THREE.Mesh(wallGeo, wallMat);
    wallLeft.rotation.y = Math.PI / 2;
    wallLeft.position.set(-CORRIDOR_WIDTH / 2, CORRIDOR_HEIGHT / 2, -CORRIDOR_LENGTH / 2);
    scene.add(wallLeft);

    const wallRight = new THREE.Mesh(wallGeo, wallMat);
    wallRight.rotation.y = -Math.PI / 2;
    wallRight.position.set(CORRIDOR_WIDTH / 2, CORRIDOR_HEIGHT / 2, -CORRIDOR_LENGTH / 2);
    scene.add(wallRight);

    const endGeo = track(new THREE.PlaneGeometry(CORRIDOR_WIDTH, CORRIDOR_HEIGHT));
    const endWall = new THREE.Mesh(endGeo, wallMat);
    endWall.position.set(0, CORRIDOR_HEIGHT / 2, -CORRIDOR_LENGTH);
    scene.add(endWall);

    /* ----- moonlit windows ----- */
    const windowTex = track(makeWindowTexture());
    const windowMat = track(
      new THREE.MeshBasicMaterial({ map: windowTex, transparent: true }),
    );
    const windowGeo = track(new THREE.PlaneGeometry(1.15, 2.3));
    for (const wz of [-8, -20, -32]) {
      const win = new THREE.Mesh(windowGeo, windowMat);
      win.rotation.y = -Math.PI / 2;
      win.position.set(CORRIDOR_WIDTH / 2 - 0.02, 2.35, wz);
      scene.add(win);
    }

    /* ----- lanterns ----- */
    const cordGeo = track(new THREE.CylinderGeometry(0.012, 0.012, 0.7, 6));
    const cordMat = track(new THREE.MeshBasicMaterial({ color: 0x201a10 }));
    const bulbGeo = track(new THREE.SphereGeometry(0.09, 12, 12));
    const bulbMat = track(new THREE.MeshBasicMaterial({ color: 0xffd98a }));
    const lanternZ = [-6, -14, -22, -30];
    lanternZ.forEach((lz, i) => {
      const x = i % 2 === 0 ? -2.2 : 2.2;
      const cord = new THREE.Mesh(cordGeo, cordMat);
      cord.position.set(x, CORRIDOR_HEIGHT - 0.35, lz);
      scene.add(cord);
      const bulb = new THREE.Mesh(bulbGeo, bulbMat);
      bulb.position.set(x, CORRIDOR_HEIGHT - 0.75, lz);
      scene.add(bulb);
      const light = new THREE.PointLight(0xd4af37, 13, 10, 1.9);
      light.position.set(x, CORRIDOR_HEIGHT - 0.8, lz);
      scene.add(light);
    });

    /* ----- framed moments ----- */
    const goldMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xd4af37,
        metalness: 0.65,
        roughness: 0.32,
      }),
    );
    const loader = new THREE.TextureLoader();
    hallFrames.forEach((frame, i) => {
      const side = i % 2 === 0 ? -1 : 1; // left / right wall
      const z = FRAME_Z[i] ?? -6 * (i + 1);
      const isPhoto = Boolean(frame.src);

      const borderGeo = track(new THREE.PlaneGeometry(1.78, 1.5));
      const border = new THREE.Mesh(borderGeo, goldMat);
      border.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
      border.position.set(side * (CORRIDOR_WIDTH / 2 - 0.06), 1.95, z);
      scene.add(border);

      const artGeo = track(new THREE.PlaneGeometry(1.6, 1.32));
      let artMat: THREE.MeshStandardMaterial;
      if (isPhoto && frame.src) {
        const tex = loader.load(frame.src);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
        disposables.push(tex);
        artMat = track(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55 }));
      } else {
        const tex = track(makeMessageTexture(frame.message ?? ""));
        artMat = track(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7 }));
      }
      const art = new THREE.Mesh(artGeo, artMat);
      art.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
      art.position.set(side * (CORRIDOR_WIDTH / 2 - 0.04), 1.95, z);
      scene.add(art);
    });

    /* ----- the glowing door ----- */
    const glowTex = track(makeGlowTexture());
    const glowMat = track(
      new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false }),
    );
    const glowGeo = track(new THREE.PlaneGeometry(4.4, 5.4));
    const glow = new THREE.Mesh(glowGeo, glowMat);
    glow.position.set(0, 2.3, -CORRIDOR_LENGTH + 0.05);
    scene.add(glow);

    const doorBorderGeo = track(new THREE.PlaneGeometry(2.6, 4.4));
    const doorBorder = new THREE.Mesh(doorBorderGeo, goldMat);
    doorBorder.position.set(0, 2.2, -CORRIDOR_LENGTH + 0.14);
    scene.add(doorBorder);

    const doorGeo = track(new THREE.PlaneGeometry(2.4, 4.24));
    const doorMat = track(
      new THREE.MeshStandardMaterial({ color: 0x10141f, roughness: 0.5, metalness: 0.3 }),
    );
    const door = new THREE.Mesh(doorGeo, doorMat);
    door.position.set(0, 2.2, -CORRIDOR_LENGTH + 0.2);
    scene.add(door);

    const doorLight = new THREE.PointLight(0xf5d08a, 20, 16, 1.6);
    doorLight.position.set(0, 2.2, -CORRIDOR_LENGTH + 1.4);
    scene.add(doorLight);

    /* ----- dust motes (seeded) ----- */
    const dustRnd = mulberry32(1901);
    const dustCount = 240;
    const positions = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i += 1) {
      positions[i * 3] = range(dustRnd, -2.6, 2.6);
      positions[i * 3 + 1] = range(dustRnd, 0.2, 4.3);
      positions[i * 3 + 2] = -dustRnd() * CORRIDOR_LENGTH;
    }
    const dustGeo = track(new THREE.BufferGeometry());
    dustGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const dustTex = track(makeDustTexture());
    const dustMat = track(
      new THREE.PointsMaterial({
        color: 0xd9c9a0,
        size: 0.055,
        map: dustTex,
        transparent: true,
        opacity: 0.6,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    const dust = new THREE.Points(dustGeo, dustMat);
    scene.add(dust);

    /* ----- movement ----- */
    let holding = false;
    let zPos = 0;
    let speed = 0;
    let arrived = false;

    const dom = renderer.domElement;
    const onDown = (e: PointerEvent) => {
      e.preventDefault();
      holding = true;
    };
    const onUp = () => {
      holding = false;
    };
    dom.addEventListener("pointerdown", onDown);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    window.addEventListener("blur", onUp);

    const onResize = () => {
      const w = mount.clientWidth || window.innerWidth;
      const h = mount.clientHeight || window.innerHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    window.addEventListener("resize", onResize);

    let last = performance.now();
    let raf = 0;
    const loop = (nowMs: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min((nowMs - last) / 1000, 0.05);
      last = nowMs;
      const t = nowMs / 1000;

      const target = holding ? 1.55 : 0;
      speed += (target - speed) * Math.min(1, dt * 3.2);
      zPos += speed * dt;
      if (zPos > CORRIDOR_LENGTH - 0.5) zPos = CORRIDOR_LENGTH - 0.5;

      camera.position.set(
        Math.sin(t * 0.55) * 0.06,
        1.55 + Math.sin(t * 5.2) * 0.02 * speed,
        -zPos,
      );
      camera.lookAt(Math.sin(t * 0.55) * 0.02, 1.5, camera.position.z - 4);
      dust.position.z = Math.sin(t * 0.1) * 0.4;

      renderer.render(scene, camera);

      if (!arrived && zPos >= ARRIVE_Z) {
        arrived = true;
        onArriveRef.current();
      }
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      dom.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      window.removeEventListener("blur", onUp);
      window.removeEventListener("resize", onResize);
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      if (dom.parentElement === mount) {
        mount.removeChild(dom);
      }
    };
  }, []);

  return (
    <div
      ref={mountRef}
      className="absolute inset-0 z-0"
      role="application"
      aria-label="A three-dimensional gothic corridor. Hold anywhere to walk forward."
    />
  );
}
