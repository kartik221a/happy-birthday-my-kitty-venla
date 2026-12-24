/**
 * Chapter 4 — The Question. Through the glowing door: a stone balcony
 * over a sleeping city. Fireworks bloom when she says yes; the two of
 * them stand at the railing together.
 */
import * as THREE from "three";
import { makeStars, makeMoon, Fireworks, Mist, makeCityLights } from "../fx";
import { prepareVrm, poseIdle } from "../characters";
import type { SceneSet, SetContext } from "../NightEngine";

export class BalconySet implements SceneSet {
  group = new THREE.Group();
  wants: ("venla" | "kartik")[] = ["venla", "kartik"];

  private fireworks!: Fireworks;
  private stars!: THREE.Points;
  private moon!: THREE.Group;
  private mist!: Mist;
  private cityLights!: THREE.Group;
  private disposables: Array<{ dispose(): void }> = [];
  private celebrating = false;
  private duoPlaced = false;

  enter(ctx: SetContext): void {
    this.build(ctx);
    this.celebrating = false;
    ctx.camera.position.set(400, 1.7, -42.6);
    ctx.camera.lookAt(400, 1.8, -52);
    ctx.releaseCamera();
    /* the couple steps to the railing, hand in hand */
    const venla = ctx.characters.venla;
    const kartik = ctx.characters.kartik;
    if (venla && kartik) {
      prepareVrm(venla);
      prepareVrm(kartik);
      poseIdle(venla);
      poseIdle(kartik);
      venla.scene.position.set(-0.42, 0, -2.3);
      venla.scene.rotation.y = 0.12;
      kartik.scene.position.set(0.44, 0, -2.28);
      kartik.scene.rotation.y = -0.12;
      this.duoPlaced = true;
    }
  }

  exit(ctx: SetContext): void {
    void ctx;
    this.fireworks?.setActive(false);
  }

  celebrate(): void {
    if (this.celebrating) return;
    this.celebrating = true;
    this.fireworks?.setActive(true);
    /* opening salvo */
    for (let i = 0; i < 5; i += 1) {
      window.setTimeout(() => this.fireworks.burst(), i * 420);
    }
  }

  update(ctx: SetContext, t: number, dt: number): void {
    poseIdle(ctx.characters.venla!);
    poseIdle(ctx.characters.kartik!);
    this.fireworks?.update(dt);
    this.mist?.update(t);
    this.stars.rotation.y = t * 0.004;
    void this.duoPlaced;
    /* slow cinematic orbit while the question hangs in the air */
    const orbit = this.celebrating ? 0.55 : 0.22;
    const ang = Math.sin(t * 0.14) * orbit;
    ctx.camera.position.set(
      400 + Math.sin(ang) * 3.6,
      1.72 + Math.sin(t * 0.5) * 0.03,
      -42.9 + Math.cos(ang) * 0.8,
    );
    ctx.camera.lookAt(400, 1.62, -50.5);
    void dt;
  }

  private built = false;

  private build(ctx: SetContext): void {
    if (this.built) return;
    this.built = true;
    this.group.position.set(400, 0, -46);
    const track = <T extends { dispose(): void }>(x: T): T => {
      this.disposables.push(x);
      return x;
    };

    /* sky */
    this.stars = makeStars(1100, 70, 51);
    this.group.add(this.stars);
    this.moon = makeMoon(4.2);
    this.moon.position.set(-9, 13, -46);
    this.group.add(this.moon);
    const moonLight = new THREE.DirectionalLight(0x9db4d8, 1.0);
    moonLight.position.set(-8, 14, -30);
    this.group.add(moonLight);
    const hemi = new THREE.HemisphereLight(0x24344e, 0x0e0c12, 0.6);
    this.group.add(hemi);

    /* balcony platform — same brick as the hall */
    const brick = ctx.assets.textures.castleBrick;
    brick.diff.repeat.set(3, 1);
    if (brick.nor) brick.nor.repeat.set(3, 1);
    const stoneMat = track(
      new THREE.MeshStandardMaterial({
        map: brick.diff,
        normalMap: brick.nor ?? undefined,
        roughnessMap: brick.rough ?? undefined,
        roughness: 0.92,
        color: 0x8a8f99,
      }),
    );
    const platform = new THREE.Mesh(track(new THREE.BoxGeometry(7.5, 0.6, 5.4)), stoneMat);
    platform.position.set(0, -0.3, 0);
    this.group.add(platform);

    /* balustrade */
    const railMat = track(new THREE.MeshStandardMaterial({ color: 0x3a3f47, roughness: 0.5, metalness: 0.4 }));
    const balusterGeo = track(new THREE.CylinderGeometry(0.045, 0.055, 0.85, 8));
    const railTopGeo = track(new THREE.BoxGeometry(7.6, 0.08, 0.16));
    const putRail = (z: number) => {
      const top = new THREE.Mesh(railTopGeo, railMat);
      top.position.set(0, 1.02, z);
      this.group.add(top);
      for (let x = -3.4; x <= 3.4; x += 0.44) {
        const b = new THREE.Mesh(balusterGeo, railMat);
        b.position.set(x, 0.58, z);
        this.group.add(b);
      }
    };
    putRail(-2.55);
    for (const x of [-3.7, 3.7]) {
      const sideTop = new THREE.Mesh(track(new THREE.BoxGeometry(0.16, 0.08, 5.2)), railMat);
      sideTop.position.set(x, 1.02, 0);
      this.group.add(sideTop);
      for (let z = -2.5; z <= 2.5; z += 0.44) {
        const b = new THREE.Mesh(balusterGeo, railMat);
        b.position.set(x, 0.58, z);
        this.group.add(b);
      }
    }

    /* door frame behind (visual continuity with the hall door) */
    const doorFrame = track(new THREE.Mesh(track(new THREE.BoxGeometry(2.9, 3.9, 0.3)), stoneMat));
    doorFrame.position.set(0, 1.85, 2.55);
    this.group.add(doorFrame);
    const doorway = track(
      new THREE.Mesh(
        track(new THREE.PlaneGeometry(2.2, 3.3)),
        track(new THREE.MeshBasicMaterial({ color: 0x120d08 })),
      ),
    );
    doorway.position.set(0, 1.6, 2.38);
    this.group.add(doorway);
    const spill = track(
      new THREE.Mesh(
        track(new THREE.PlaneGeometry(2.6, 3.8)),
        track(
          new THREE.MeshBasicMaterial({
            color: 0xd9b36a,
            transparent: true,
            opacity: 0.16,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          }),
        ),
      ),
    );
    spill.position.set(0, 1.7, 2.2);
    this.group.add(spill);

    /* city below */
    this.cityLights = makeCityLights(new THREE.Vector3(0, -14, -30), 34, 500, 909);
    this.group.add(this.cityLights);

    /* two lanterns on the railing */
    for (const lx of [-3.55, 3.55]) {
      const lantern = ctx.assets.clone("lantern");
      const lBox = new THREE.Box3().setFromObject(lantern);
      lantern.scale.setScalar(0.95 / Math.max(0.001, lBox.max.y - lBox.min.y));
      lantern.position.set(lx, 0.9, -2.4);
      this.group.add(lantern);
      const glow = new THREE.PointLight(0xe8b96a, 6, 6, 2);
      glow.position.set(lx, 1.6, -2.4);
      this.group.add(glow);
    }

    /* fireworks */
    this.fireworks = new Fireworks(new THREE.Vector3(0, 10, -22), -3.4);
    this.group.add(this.fireworks.points);
    this.fireworks.points.position.sub(new THREE.Vector3(0, 0, 0));

    this.mist = new Mist({ w: 26, d: 26, y: -6 }, 8, 61);
    this.group.add(this.mist.group);
  }

  dispose(): void {
    this.fireworks?.dispose();
    this.mist?.dispose();
    this.disposables.forEach((d) => d.dispose());
    this.disposables = [];
  }
}
