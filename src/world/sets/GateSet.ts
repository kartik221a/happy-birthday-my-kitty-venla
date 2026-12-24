/**
 * Chapter 0 — The Gate. Moonlit hilltop, iron gate, lantern path.
 * On "Step Inside" the camera walks through the gate.
 */
import * as THREE from "three";
import { makeStars, makeMoon, Fireflies, Mist } from "../fx";
import type { SceneSet, SetContext } from "../NightEngine";

export class GateSet implements SceneSet {
  group = new THREE.Group();
  wants: ("venla" | "kartik")[] = [];

  private stars!: THREE.Points;
  private moon!: THREE.Group;
  private fireflies!: Fireflies;
  private mist!: Mist;
  private legs = -1;
  private lanternLights: THREE.PointLight[] = [];
  private disposables: Array<{ dispose(): void }> = [];

  enter(ctx: SetContext): void {
    this.build(ctx);
    ctx.camera.position.set(0, 1.62, 10.5);
    ctx.camera.lookAt(0, 1.9, 0);
    ctx.releaseCamera();
    this.legs = -1;
  }

  exit(ctx: SetContext): void {
    void ctx;
    this.legs = -1;
  }

  beginApproach(ctx: SetContext): void {
    if (this.legs >= 0) return;
    this.legs = 0;
    ctx.flyTo(new THREE.Vector3(0, 1.55, 0.4), new THREE.Vector3(0, 1.7, -8), 3.4, easeWalk);
  }

  update(ctx: SetContext, t: number, dt: number): void {
    void dt;
    this.fireflies?.update(t);
    this.mist?.update(t);
    /* idle sway before the approach */
    if (this.legs < 0) {
      const sway = Math.sin(t * 0.4) * 0.18;
      ctx.camera.position.x = sway;
      ctx.camera.position.y = 1.62 + Math.sin(t * 0.55) * 0.05;
      ctx.camera.lookAt(sway * 0.4, 1.9, 0);
      return;
    }
    if (ctx.flyToActive()) return;
    this.legs += 1;
    if (this.legs === 1) {
      ctx.flyTo(new THREE.Vector3(0, 1.45, -3.4), new THREE.Vector3(0, 1.6, -10), 3.0, easeWalk);
    } else if (this.legs === 2) {
      ctx.flyTo(new THREE.Vector3(0, 1.4, -7.5), new THREE.Vector3(0, 1.5, -14), 3.0, easeWalk);
    } else {
      this.legs = -1;
      ctx.advance();
    }
  }

  private built = false;

  private build(ctx: SetContext): void {
    if (this.built) return;
    this.built = true;
    const { assets } = ctx;
    const track = <T extends { dispose(): void }>(x: T): T => {
      this.disposables.push(x);
      return x;
    };

    /* lights */
    const hemi = new THREE.HemisphereLight(0x25344e, 0x0c0a12, 0.55);
    this.group.add(hemi);
    const moonLight = new THREE.DirectionalLight(0x9db4d8, 1.15);
    moonLight.position.set(6, 12, -18);
    this.group.add(moonLight);
    const warm = new THREE.PointLight(0xd4a55f, 9, 9, 2);
    warm.position.set(0, 2.3, 1.2);
    this.group.add(warm);
    this.lanternLights.push(warm);

    /* sky */
    this.stars = makeStars(900, 52, 17);
    this.group.add(this.stars);
    this.moon = makeMoon(3.4);
    this.moon.position.set(5.5, 10.5, -34);
    this.group.add(this.moon);

    /* ground */
    const groundGeo = track(new THREE.CircleGeometry(46, 40));
    const groundMat = track(
      new THREE.MeshStandardMaterial({ color: 0x131c17, roughness: 0.96, metalness: 0 }),
    );
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.02;
    this.group.add(ground);

    /* cobblestone path through the gate */
    const cobble = assets.textures.cobblestone;
    cobble.diff.repeat.set(3, 8);
    if (cobble.nor) cobble.nor.repeat.set(3, 8);
    const pathGeo = track(new THREE.PlaneGeometry(3.4, 26));
    const pathMat = track(
      new THREE.MeshStandardMaterial({
        map: cobble.diff,
        normalMap: cobble.nor ?? undefined,
        roughnessMap: cobble.rough ?? undefined,
        roughness: 0.94,
        color: 0x9aa0ad,
      }),
    );
    const path = new THREE.Mesh(pathGeo, pathMat);
    path.rotation.x = -Math.PI / 2;
    path.position.set(0, 0.01, -6);
    this.group.add(path);

    /* stone wall + pillars around the gate */
    const brick = assets.textures.castleBrick;
    brick.diff.repeat.set(2, 1);
    if (brick.nor) brick.nor.repeat.set(2, 1);
    const stoneMat = track(
      new THREE.MeshStandardMaterial({
        map: brick.diff,
        normalMap: brick.nor ?? undefined,
        roughnessMap: brick.rough ?? undefined,
        roughness: 0.9,
        color: 0x8a8f99,
      }),
    );
    const boxGeo = track(new THREE.BoxGeometry(1, 1, 1));
    const pillar = (x: number, z: number, w: number, h: number, d: number) => {
      const m = new THREE.Mesh(boxGeo, stoneMat);
      m.scale.set(w, h, d);
      m.position.set(x, h / 2, z);
      this.group.add(m);
    };
    pillar(-3.1, 0, 1.2, 3.4, 1.2);
    pillar(3.1, 0, 1.2, 3.4, 1.2);
    /* wing walls */
    for (const side of [-1, 1]) {
      pillar(side * 6.4, 0, 6.4, 2.3, 0.8);
      pillar(side * 12.3, 0, 5.6, 2.0, 0.8);
    }

    /* the iron gate itself — slightly ajar */
    const gate = assets.clone("gate");
    const gateBox = new THREE.Box3().setFromObject(gate);
    const gateH = gateBox.max.y - gateBox.min.y;
    const gateW = gateBox.max.x - gateBox.min.x;
    const s = 4.4 / Math.max(gateH, gateW * 0.62);
    gate.scale.setScalar(s);
    gate.position.set(0, -gateBox.min.y * s, 0);
    gate.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (mesh.isMesh) {
        mesh.castShadow = false;
        const mat = mesh.material as THREE.MeshStandardMaterial;
        if (mat && "color" in mat) {
          mat.color = new THREE.Color(0x1c1f26);
          mat.metalness = 0.85;
          mat.roughness = 0.42;
        }
      }
    });
    this.group.add(gate);

    /* lantern posts along the path */
    for (const [x, z] of [
      [-2.4, 2.8],
      [2.4, 2.8],
      [-2.4, -3.6],
      [2.4, -3.6],
    ] as const) {
      const lantern = assets.clone("lantern");
      const lb = new THREE.Box3().setFromObject(lantern);
      const ls = 1.35 / Math.max(0.001, lb.max.y - lb.min.y);
      lantern.scale.setScalar(ls);
      lantern.position.set(x, 0, z);
      this.group.add(lantern);
      const glow = new THREE.PointLight(0xe8b96a, 7, 8, 2);
      glow.position.set(x, 1.15, z);
      this.group.add(glow);
      this.lanternLights.push(glow);
    }

    /* dead trees framing the hill */
    for (const [x, z, r] of [
      [-7.5, -6, 0],
      [7.8, -8, Math.PI],
      [-9.5, 2, Math.PI * 0.4],
      [9.2, 3, Math.PI * 1.2],
    ] as const) {
      const tree = assets.clone("deadTree");
      tree.position.set(x, 0, z);
      tree.rotation.y = r;
      tree.scale.setScalar(1.35);
      this.group.add(tree);
    }

    /* atmosphere */
    this.fireflies = new Fireflies({ x: 0, y: 0.7, z: -4, w: 9, d: 12 }, 44, 9);
    this.group.add(this.fireflies.points);
    this.mist = new Mist({ w: 20, d: 24, y: 0.12 }, 12, 41);
    this.group.add(this.mist.group);
  }

  dispose(): void {
    this.fireflies?.dispose();
    this.mist?.dispose();
    this.disposables.forEach((d) => d.dispose());
    this.disposables = [];
  }
}

function easeWalk(k: number): number {
  return k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
}
