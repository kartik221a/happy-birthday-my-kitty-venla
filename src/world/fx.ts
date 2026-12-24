/**
 * Particle systems, procedural skies and shader effects.
 * All randomness is seeded so the night looks identical every visit.
 */
import * as THREE from "three";
import { mulberry32, range } from "@/lib/rng";

export function canvasTexture(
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

/* -------------------------------------------------- soft dot sprite */

export function makeDotTexture(color = "rgba(255,244,214,1)"): THREE.CanvasTexture {
  return canvasTexture(64, 64, (ctx) => {
    const g = ctx.createRadialGradient(32, 32, 1, 32, 32, 30);
    g.addColorStop(0, color);
    g.addColorStop(0.45, color.replace("1)", "0.55)"));
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
  });
}

/* -------------------------------------------------- stars */

export function makeStars(count: number, radius: number, seed = 99): THREE.Points {
  const rnd = mulberry32(seed);
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  for (let i = 0; i < count; i += 1) {
    const u = rnd() * 2 - 1;
    const th = rnd() * Math.PI * 2;
    const r = radius;
    const y = Math.abs(u) * 0.92 + 0.08; // upper dome only
    const xz = Math.sqrt(Math.max(0, 1 - y * y));
    pos[i * 3] = Math.cos(th) * xz * r;
    pos[i * 3 + 1] = y * r;
    pos[i * 3 + 2] = Math.sin(th) * xz * r;
    const warm = rnd();
    const c = new THREE.Color().setHSL(warm > 0.8 ? 0.12 : 0.58, 0.35, range(rnd, 0.75, 0.95));
    col[i * 3] = c.r;
    col[i * 3 + 1] = c.g;
    col[i * 3 + 2] = c.b;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const mat = new THREE.PointsMaterial({
    size: radius * 0.008,
    vertexColors: true,
    map: makeDotTexture(),
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true,
  });
  return new THREE.Points(geo, mat);
}

/* -------------------------------------------------- moon */

export function makeMoon(radius: number): THREE.Group {
  const group = new THREE.Group();
  const tex = canvasTexture(256, 256, (ctx) => {
    const g = ctx.createRadialGradient(128, 128, 40, 128, 128, 118);
    g.addColorStop(0, "#fffbe8");
    g.addColorStop(0.78, "#f4ecd2");
    g.addColorStop(1, "#c9bfa4");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(128, 128, 108, 0, Math.PI * 2);
    ctx.fill();
    const rnd = mulberry32(7);
    for (let i = 0; i < 14; i += 1) {
      const x = range(rnd, 60, 196);
      const y = range(rnd, 60, 196);
      const r = range(rnd, 5, 16);
      const cg = ctx.createRadialGradient(x, y, 1, x, y, r);
      cg.addColorStop(0, "rgba(190,180,155,0.5)");
      cg.addColorStop(1, "rgba(190,180,155,0)");
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  const disc = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }),
  );
  disc.scale.setScalar(radius * 2);
  group.add(disc);

  const halo = canvasTexture(256, 256, (ctx) => {
    const g = ctx.createRadialGradient(128, 128, 60, 128, 128, 128);
    g.addColorStop(0, "rgba(220,228,245,0.5)");
    g.addColorStop(0.4, "rgba(200,210,240,0.16)");
    g.addColorStop(1, "rgba(200,210,240,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
  });
  const glow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: halo,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  glow.scale.setScalar(radius * 4.6);
  group.add(glow);
  return group;
}

/* -------------------------------------------------- fireflies */

export class Fireflies {
  points: THREE.Points;
  private base: Float32Array;
  private phase: Float32Array;
  private count: number;

  constructor(area: { x: number; y: number; z: number; w: number; d: number }, count = 40, seed = 5) {
    const rnd = mulberry32(seed);
    this.count = count;
    const pos = new Float32Array(count * 3);
    this.base = new Float32Array(count * 3);
    this.phase = new Float32Array(count * 2);
    for (let i = 0; i < count; i += 1) {
      const x = area.x + range(rnd, -area.w / 2, area.w / 2);
      const y = area.y + range(rnd, 0.15, 1.6);
      const z = area.z + range(rnd, -area.d / 2, area.d / 2);
      pos[i * 3] = x;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = z;
      this.base[i * 3] = x;
      this.base[i * 3 + 1] = y;
      this.base[i * 3 + 2] = z;
      this.phase[i * 2] = rnd() * Math.PI * 2;
      this.phase[i * 2 + 1] = range(rnd, 0.4, 1.3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    this.points = new THREE.Points(
      geo,
      new THREE.PointsMaterial({
        color: 0xffe9a8,
        size: 0.075,
        map: makeDotTexture(),
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
  }

  update(t: number): void {
    const attr = this.points.geometry.getAttribute("position") as THREE.BufferAttribute;
    for (let i = 0; i < this.count; i += 1) {
      const p = this.phase[i * 2];
      const s = this.phase[i * 2 + 1];
      attr.setXYZ(
        i,
        this.base[i * 3] + Math.sin(t * s + p) * 0.5,
        this.base[i * 3 + 1] + Math.sin(t * s * 1.4 + p * 2) * 0.28,
        this.base[i * 3 + 2] + Math.cos(t * s * 0.8 + p) * 0.5,
      );
    }
    attr.needsUpdate = true;
    const mat = this.points.material as THREE.PointsMaterial;
    mat.opacity = 0.55 + Math.sin(t * 1.7) * 0.3;
  }

  dispose(): void {
    this.points.geometry.dispose();
    (this.points.material as THREE.Material).dispose();
  }
}

/* -------------------------------------------------- dust motes */

export class DustMotes {
  points: THREE.Points;
  private count: number;
  private phase: Float32Array;

  constructor(center: THREE.Vector3, size: THREE.Vector3, count = 220, seed = 1901) {
    const rnd = mulberry32(seed);
    this.count = count;
    const pos = new Float32Array(count * 3);
    this.phase = new Float32Array(count * 2);
    for (let i = 0; i < count; i += 1) {
      pos[i * 3] = center.x + range(rnd, -size.x, size.x);
      pos[i * 3 + 1] = center.y + range(rnd, -size.y, size.y);
      pos[i * 3 + 2] = center.z + range(rnd, -size.z, size.z);
      this.phase[i * 2] = rnd() * Math.PI * 2;
      this.phase[i * 2 + 1] = range(rnd, 0.15, 0.5);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    this.points = new THREE.Points(
      geo,
      new THREE.PointsMaterial({
        color: 0xd9c9a0,
        size: 0.035,
        map: makeDotTexture(),
        transparent: true,
        opacity: 0.5,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
  }

  update(t: number): void {
    const attr = this.points.geometry.getAttribute("position") as THREE.BufferAttribute;
    for (let i = 0; i < this.count; i += 1) {
      const p = this.phase[i * 2];
      const s = this.phase[i * 2 + 1];
      attr.setY(i, attr.getY(i) + Math.sin(t * s + p) * 0.0008);
      attr.setX(i, attr.getX(i) + Math.cos(t * s * 0.7 + p) * 0.0006);
    }
    attr.needsUpdate = true;
  }

  dispose(): void {
    this.points.geometry.dispose();
    (this.points.material as THREE.Material).dispose();
  }
}

/* -------------------------------------------------- snow */

export class Snowfall {
  points: THREE.Points;
  private count: number;
  private speed: Float32Array;
  private sway: Float32Array;
  private bounds: { yTop: number; yBottom: number };

  constructor(center: THREE.Vector3, size: THREE.Vector3, count = 500, seed = 42) {
    const rnd = mulberry32(seed);
    this.count = count;
    this.speed = new Float32Array(count);
    this.sway = new Float32Array(count * 2);
    this.bounds = { yTop: center.y + size.y, yBottom: center.y - size.y };
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      pos[i * 3] = center.x + range(rnd, -size.x, size.x);
      pos[i * 3 + 1] = center.y + range(rnd, -size.y, size.y);
      pos[i * 3 + 2] = center.z + range(rnd, -size.z, size.z);
      this.speed[i] = range(rnd, 0.35, 1.0);
      this.sway[i * 2] = rnd() * Math.PI * 2;
      this.sway[i * 2 + 1] = range(rnd, 0.4, 1.1);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    this.points = new THREE.Points(
      geo,
      new THREE.PointsMaterial({
        color: 0xf2f5ff,
        size: 0.085,
        map: makeDotTexture("rgba(255,255,255,1)"),
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
      }),
    );
  }

  update(dt: number, t: number): void {
    const attr = this.points.geometry.getAttribute("position") as THREE.BufferAttribute;
    for (let i = 0; i < this.count; i += 1) {
      let y = attr.getY(i) - this.speed[i] * dt;
      if (y < this.bounds.yBottom) y = this.bounds.yTop;
      attr.setY(i, y);
      const p = this.sway[i * 2];
      const s = this.sway[i * 2 + 1];
      attr.setX(i, attr.getX(i) + Math.sin(t * s + p) * dt * 0.14);
    }
    attr.needsUpdate = true;
  }

  dispose(): void {
    this.points.geometry.dispose();
    (this.points.material as THREE.Material).dispose();
  }
}

/* -------------------------------------------------- fireworks */

interface Spark {
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  color: THREE.Color;
}

export class Fireworks {
  points: THREE.Points;
  private sparks: Spark[] = [];
  private cap = 900;
  private free: number[] = [];
  private cooldown = 1.2;
  private origin: THREE.Vector3;
  private rnd = mulberry32(777);
  private gravity: number;
  private active = false;

  constructor(origin: THREE.Vector3, gravity = -3.2) {
    this.origin = origin.clone();
    this.gravity = gravity;
    const pos = new Float32Array(this.cap * 3);
    const col = new Float32Array(this.cap * 3);
    for (let i = 0; i < this.cap; i += 1) {
      pos[i * 3] = 0;
      pos[i * 3 + 1] = -1000;
      pos[i * 3 + 2] = 0;
      this.free.push(i);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
    this.points = new THREE.Points(
      geo,
      new THREE.PointsMaterial({
        size: 0.16,
        vertexColors: true,
        map: makeDotTexture(),
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    this.points.frustumCulled = false;
  }

  setActive(on: boolean): void {
    this.active = on;
  }

  burst(center?: THREE.Vector3, count = 90): void {
    const palette = [0xf5d08a, 0xffb56b, 0xe86f8a, 0x9fd8ff, 0xd9b3ff];
    const origin = center ?? this.origin.clone().add(new THREE.Vector3(
      range(this.rnd, -7, 7),
      range(this.rnd, 4, 9),
      range(this.rnd, -4, 2),
    ));
    const color = new THREE.Color(palette[Math.floor(this.rnd() * palette.length)]);
    const attr = this.points.geometry.getAttribute("position") as THREE.BufferAttribute;
    for (let i = 0; i < count; i += 1) {
      const idx = this.free.pop();
      if (idx === undefined) break;
      /* seed the spark at the burst point */
      attr.setXYZ(
        idx,
        origin.x + range(this.rnd, -0.12, 0.12),
        origin.y + range(this.rnd, -0.12, 0.12),
        origin.z + range(this.rnd, -0.12, 0.12),
      );
      const dir = new THREE.Vector3(
        this.rnd() * 2 - 1,
        this.rnd() * 2 - 1,
        this.rnd() * 2 - 1,
      ).normalize();
      const speed = range(this.rnd, 2.2, 5.4);
      this.sparks[idx] = {
        vel: dir.multiplyScalar(speed),
        life: 0,
        maxLife: range(this.rnd, 1.1, 2.1),
        color: color.clone().offsetHSL(0, 0, range(this.rnd, -0.12, 0.12)),
      };
    }
  }

  update(dt: number): void {
    if (this.active) {
      this.cooldown -= dt;
      if (this.cooldown <= 0) {
        this.burst();
        this.cooldown = range(this.rnd, 0.7, 1.6);
      }
    }
    const attr = this.points.geometry.getAttribute("position") as THREE.BufferAttribute;
    const colAttr = this.points.geometry.getAttribute("color") as THREE.BufferAttribute;
    for (let i = 0; i < this.cap; i += 1) {
      const s = this.sparks[i];
      if (!s) continue;
      s.life += dt;
      if (s.life >= s.maxLife) {
        attr.setY(i, -1000);
        this.sparks[i] = undefined as unknown as Spark;
        this.free.push(i);
        continue;
      }
      s.vel.y += this.gravity * dt;
      attr.setXYZ(
        i,
        attr.getX(i) + s.vel.x * dt,
        attr.getY(i) + s.vel.y * dt,
        attr.getZ(i) + s.vel.z * dt,
      );
      const fade = 1 - s.life / s.maxLife;
      colAttr.setXYZ(i, s.color.r * fade, s.color.g * fade, s.color.b * fade);
    }
    attr.needsUpdate = true;
    colAttr.needsUpdate = true;
  }

  dispose(): void {
    this.points.geometry.dispose();
    (this.points.material as THREE.Material).dispose();
  }
}

/* -------------------------------------------------- hearts */

export class Hearts {
  group: THREE.Group;
  private sprites: THREE.Sprite[] = [];
  private times: number[] = [];
  private durations: number[] = [];
  private velocities: THREE.Vector3[] = [];

  constructor() {
    this.group = new THREE.Group();
    const tex = canvasTexture(64, 64, (ctx) => {
      ctx.fillStyle = "rgba(255,150,170,0.95)";
      ctx.beginPath();
      ctx.moveTo(32, 56);
      ctx.bezierCurveTo(6, 36, 6, 14, 22, 12);
      ctx.bezierCurveTo(30, 11, 32, 18, 32, 20);
      ctx.bezierCurveTo(32, 18, 34, 11, 42, 12);
      ctx.bezierCurveTo(58, 14, 58, 36, 32, 56);
      ctx.fill();
      ctx.shadowColor = "rgba(255,120,150,0.9)";
      ctx.shadowBlur = 10;
      ctx.fill();
    });
    for (let i = 0; i < 14; i += 1) {
      const sp = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: tex,
          transparent: true,
          opacity: 0,
          depthWrite: false,
        }),
      );
      sp.scale.setScalar(0.18);
      sp.visible = false;
      this.sprites.push(sp);
      this.times.push(0);
      this.durations.push(0);
      this.velocities.push(new THREE.Vector3());
      this.group.add(sp);
    }
  }

  emit(origin: THREE.Vector3, count = 5, rnd = mulberry32(3)): void {
    for (let n = 0; n < count; n += 1) {
      const i = this.sprites.findIndex((_, k) => !this.sprites[k].visible);
      if (i === -1) break;
      const sp = this.sprites[i];
      sp.position.copy(origin).add(
        new THREE.Vector3(range(rnd, -0.25, 0.25), range(rnd, 0, 0.15), range(rnd, -0.2, 0.2)),
      );
      sp.visible = true;
      sp.scale.setScalar(range(rnd, 0.12, 0.22));
      this.times[i] = 0;
      this.durations[i] = range(rnd, 1.0, 1.7);
      this.velocities[i] = new THREE.Vector3(range(rnd, -0.15, 0.15), range(rnd, 0.55, 0.9), range(rnd, -0.1, 0.1));
    }
  }

  update(dt: number, t: number): void {
    for (let i = 0; i < this.sprites.length; i += 1) {
      const sp = this.sprites[i];
      if (!sp.visible) continue;
      this.times[i] += dt;
      const k = this.times[i] / this.durations[i];
      if (k >= 1) {
        sp.visible = false;
        continue;
      }
      sp.position.addScaledVector(this.velocities[i], dt);
      sp.position.x += Math.sin(t * 3 + i) * dt * 0.12;
      (sp.material as THREE.SpriteMaterial).opacity = k < 0.15 ? k / 0.15 : 1 - (k - 0.15) / 0.85;
    }
  }

  dispose(): void {
    for (const sp of this.sprites) {
      sp.geometry?.dispose?.();
      (sp.material as THREE.Material).dispose();
    }
  }
}

/* -------------------------------------------------- smoke wisps */

export class SmokeWisps {
  group: THREE.Group;
  private sprites: THREE.Sprite[] = [];
  private age: number[] = [];
  private durations: number[] = [];
  private sharedTex: THREE.CanvasTexture | null = null;

  constructor(count = 22) {
    this.group = new THREE.Group();
    this.sharedTex = canvasTexture(64, 64, (ctx2) => {
      const g = ctx2.createRadialGradient(32, 32, 2, 32, 32, 30);
      g.addColorStop(0, "rgba(205,208,218,0.55)");
      g.addColorStop(0.6, "rgba(205,208,218,0.18)");
      g.addColorStop(1, "rgba(205,208,218,0)");
      ctx2.fillStyle = g;
      ctx2.fillRect(0, 0, 64, 64);
    });
    for (let i = 0; i < count; i += 1) {
      const sp = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: this.sharedTex,
          transparent: true,
          opacity: 0,
          depthWrite: false,
        }),
      );
      sp.visible = false;
      this.sprites.push(sp);
      this.age.push(0);
      this.durations.push(0);
      this.group.add(sp);
    }
  }

  emit(origin: THREE.Vector3, count = 3, rnd = mulberry32(11)): void {
    for (let n = 0; n < count; n += 1) {
      const i = this.sprites.findIndex((_, k) => !this.sprites[k].visible);
      if (i === -1) return;
      const sp = this.sprites[i];
      sp.position.copy(origin).add(new THREE.Vector3(range(rnd, -0.02, 0.02), 0, range(rnd, -0.02, 0.02)));
      sp.scale.setScalar(0.05);
      sp.visible = true;
      this.age[i] = 0;
      this.durations[i] = range(rnd, 1.2, 2.0);
    }
  }

  update(dt: number, t: number): void {
    for (let i = 0; i < this.sprites.length; i += 1) {
      const sp = this.sprites[i];
      if (!sp.visible) continue;
      this.age[i] += dt;
      const k = this.age[i] / this.durations[i];
      if (k >= 1) {
        sp.visible = false;
        continue;
      }
      sp.position.y += dt * 0.28;
      sp.position.x += Math.sin(t * 1.5 + i * 2.1) * dt * 0.05;
      sp.scale.setScalar(0.05 + k * 0.34);
      (sp.material as THREE.SpriteMaterial).opacity = (k < 0.2 ? k / 0.2 : 1 - (k - 0.2) / 0.8) * 0.5;
    }
  }

  dispose(): void {
    for (const sp of this.sprites) {
      (sp.material as THREE.Material).dispose();
    }
    this.sharedTex?.dispose();
  }
}

/* -------------------------------------------------- gold sparkle burst */

export class Sparkles {
  points: THREE.Points;
  private cap = 120;
  private vel: THREE.Vector3[] = [];
  private life: number[] = [];
  private max: number[] = [];

  constructor() {
    const pos = new Float32Array(this.cap * 3);
    const col = new Float32Array(this.cap * 3);
    for (let i = 0; i < this.cap; i += 1) {
      pos[i * 3 + 1] = -1000;
      this.vel.push(new THREE.Vector3());
      this.life.push(0);
      this.max.push(0);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
    this.points = new THREE.Points(
      geo,
      new THREE.PointsMaterial({
        size: 0.07,
        vertexColors: true,
        map: makeDotTexture(),
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    this.points.frustumCulled = false;
  }

  emit(origin: THREE.Vector3, count = 24, rnd = mulberry32(21)): void {
    for (let n = 0; n < count; n += 1) {
      const i = this.life.findIndex((l) => l >= this.max[l]);
      if (i === -1) return;
      this.points.geometry.getAttribute("position").setXYZ(
        i,
        origin.x + range(rnd, -0.06, 0.06),
        origin.y + range(rnd, -0.03, 0.06),
        origin.z + range(rnd, -0.06, 0.06),
      );
      this.vel[i].set(range(rnd, -1.1, 1.1), range(rnd, 0.6, 2.2), range(rnd, -1.1, 1.1));
      this.life[i] = 0;
      this.max[i] = range(rnd, 0.5, 1.1);
    }
  }

  update(dt: number): void {
    const attr = this.points.geometry.getAttribute("position") as THREE.BufferAttribute;
    const colAttr = this.points.geometry.getAttribute("color") as THREE.BufferAttribute;
    const gold = new THREE.Color(0xf5d08a);
    for (let i = 0; i < this.cap; i += 1) {
      if (this.life[i] >= this.max[i]) continue;
      this.life[i] += dt;
      this.vel[i].y -= 2.6 * dt;
      attr.setXYZ(
        i,
        attr.getX(i) + this.vel[i].x * dt,
        attr.getY(i) + this.vel[i].y * dt,
        attr.getZ(i) + this.vel[i].z * dt,
      );
      const fade = Math.max(0, 1 - this.life[i] / this.max[i]);
      colAttr.setXYZ(i, gold.r * fade, gold.g * fade, gold.b * fade);
    }
    attr.needsUpdate = true;
    colAttr.needsUpdate = true;
  }

  dispose(): void {
    this.points.geometry.dispose();
    (this.points.material as THREE.Material).dispose();
  }
}

/* -------------------------------------------------- aurora sky */

export function makeAurora(radius: number, height: number): THREE.Mesh {
  const geo = new THREE.SphereGeometry(radius, 48, 24, 0, Math.PI * 2, Math.PI * 0.28, Math.PI * 0.24);
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.BackSide,
    blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec3 vPos;
      void main() {
        vPos = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vPos;
      uniform float uTime;
      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }
      float noise(vec2 p) {
        vec2 i = floor(p); vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
                   mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
      }
      void main() {
        vec3 dir = normalize(vPos);
        float band = atan(dir.z, dir.x);
        float y = dir.y;
        float curtain = 0.0;
        for (int k = 0; k < 3; k++) {
          float fk = float(k);
          float speed = 0.10 + fk * 0.05;
          float w = 2.4 + fk * 1.7;
          float n = noise(vec2(band * w + uTime * speed, y * 3.0 + fk * 7.0));
          curtain += n * (0.5 + 0.5 * sin(band * (1.6 + fk) + uTime * (0.14 + fk * 0.07)));
        }
        curtain *= smoothstep(0.02, 0.34, y) * smoothstep(0.62, 0.30, y);
        vec3 green = vec3(0.16, 0.85, 0.52);
        vec3 teal = vec3(0.20, 0.62, 0.72);
        vec3 violet = vec3(0.45, 0.30, 0.72);
        vec3 col = mix(green, teal, smoothstep(0.1, 0.4, y));
        col = mix(col, violet, smoothstep(0.35, 0.6, y));
        gl_FragColor = vec4(col * curtain * 0.85, curtain * 0.85);
      }
    `,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.scale.setY(height);
  (mat as THREE.ShaderMaterial).userData.tick = (t: number) => {
    mat.uniforms.uTime.value = t;
  };
  return mesh;
}

/* -------------------------------------------------- ground mist */

export class Mist {
  group: THREE.Group;
  private planes: THREE.Mesh[] = [];

  constructor(area: { w: number; d: number; y: number }, count = 10, seed = 31) {
    this.group = new THREE.Group();
    const tex = canvasTexture(256, 256, (ctx) => {
      const g = ctx.createRadialGradient(128, 128, 10, 128, 128, 128);
      g.addColorStop(0, "rgba(120,132,160,0.20)");
      g.addColorStop(1, "rgba(120,132,160,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 256, 256);
    });
    const rnd = mulberry32(seed);
    const geo = new THREE.PlaneGeometry(1, 1);
    for (let i = 0; i < count; i += 1) {
      const mat = new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        depthWrite: false,
        opacity: range(rnd, 0.5, 1),
      });
      const plane = new THREE.Mesh(geo, mat);
      const w = range(rnd, 6, 14);
      plane.scale.set(w, w * 0.4, 1);
      plane.rotation.x = -Math.PI / 2;
      plane.rotation.z = rnd() * Math.PI;
      plane.position.set(
        range(rnd, -area.w / 2, area.w / 2),
        area.y + range(rnd, 0.05, 0.4),
        range(rnd, -area.d / 2, area.d / 2),
      );
      this.planes.push(plane);
      this.group.add(plane);
    }
  }

  update(t: number): void {
    this.planes.forEach((p, i) => {
      p.position.x += Math.sin(t * 0.12 + i * 1.7) * 0.0035;
      p.position.z += Math.cos(t * 0.09 + i) * 0.0035;
    });
  }

  dispose(): void {
    for (const p of this.planes) (p.material as THREE.Material).dispose();
  }
}

/* -------------------------------------------------- distant city */

export function makeCityLights(
  origin: THREE.Vector3,
  spread: number,
  count = 420,
  seed = 65,
): THREE.Group {
  const group = new THREE.Group();
  const rnd = mulberry32(seed);
  /* silhouette towers */
  const towerMat = new THREE.MeshBasicMaterial({ color: 0x0a0f1c });
  const towerGeo = new THREE.BoxGeometry(1, 1, 1);
  for (let i = 0; i < 26; i += 1) {
    const h = range(rnd, 8, 42);
    const t = new THREE.Mesh(towerGeo, towerMat);
    const ang = range(rnd, -0.9, 0.9);
    const dist = range(rnd, spread * 0.55, spread);
    t.scale.set(range(rnd, 3, 9), h, range(rnd, 3, 9));
    t.position.set(origin.x + Math.sin(ang) * dist, origin.y + h / 2 - range(rnd, 4, 12), origin.z - Math.cos(ang) * dist - spread * 0.35);
    group.add(t);
  }
  /* window lights */
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  for (let i = 0; i < count; i += 1) {
    const ang = range(rnd, -1.0, 1.0);
    const dist = range(rnd, spread * 0.5, spread * 1.02);
    pos[i * 3] = origin.x + Math.sin(ang) * dist;
    pos[i * 3 + 1] = origin.y + range(rnd, -8, 26);
    pos[i * 3 + 2] = origin.z - Math.cos(ang) * dist - spread * 0.35;
    const warm = rnd();
    const c = new THREE.Color().setHSL(warm > 0.55 ? 0.11 : 0.56, 0.5, range(rnd, 0.55, 0.8));
    col[i * 3] = c.r;
    col[i * 3 + 1] = c.g;
    col[i * 3 + 2] = c.b;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const pts = new THREE.Points(
    geo,
    new THREE.PointsMaterial({
      size: 0.5,
      vertexColors: true,
      map: makeDotTexture(),
      transparent: true,
      opacity: 0.75,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
    }),
  );
  group.add(pts);
  return group;
}
