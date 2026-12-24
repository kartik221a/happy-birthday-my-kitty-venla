/**
 * Chapter 5 — Epilogue. A snowy overlook: bench, the two of them,
 * a slow aurora, falling snow and the letter. Forever starts tonight.
 */
import * as THREE from "three";
import { makeStars, makeMoon, Snowfall, makeAurora, Mist } from "../fx";
import { prepareVrm, poseSitting } from "../characters";
import type { SceneSet, SetContext } from "../NightEngine";

export class CliffSet implements SceneSet {
  group = new THREE.Group();
  wants: ("venla" | "kartik")[] = ["venla", "kartik"];

  private snow!: Snowfall;
  private stars!: THREE.Points;
  private aurora!: THREE.Mesh;
  private moon!: THREE.Group;
  private mist!: Mist;
  private disposables: Array<{ dispose(): void }> = [];

  enter(ctx: SetContext): void {
    this.build(ctx);
    ctx.camera.position.set(700, 1.7, 6.2);
    ctx.camera.lookAt(700, 1.3, -2);
    ctx.releaseCamera();
    ctx.flyTo(new THREE.Vector3(700, 1.58, 4.6), new THREE.Vector3(700, 1.28, -2), 5.5);

    const venla = ctx.characters.venla;
    const kartik = ctx.characters.kartik;
    if (venla && kartik) {
      prepareVrm(venla);
      prepareVrm(kartik);
      poseSitting(venla);
      poseSitting(kartik);
      /* both sit on the bench facing the aurora */
      venla.scene.position.set(-0.28, 0.07, -1.62);
      venla.scene.rotation.y = Math.PI;
      kartik.scene.position.set(0.34, 0.07, -1.62);
      kartik.scene.rotation.y = Math.PI;
    }
  }

  exit(ctx: SetContext): void {
    void ctx;
  }

  update(ctx: SetContext, t: number, dt: number): void {
    poseSitting(ctx.characters.venla!);
    poseSitting(ctx.characters.kartik!);
    this.snow.update(dt, t);
    this.mist.update(t);
    this.stars.rotation.y = t * 0.0035;
    const tick = (this.aurora.material as THREE.ShaderMaterial).userData.tick as ((t: number) => void) | undefined;
    tick?.(t);
    /* the camera settles into a quiet, close framing */
    if (!ctx.flyToActive()) {
      const sway = Math.sin(t * 0.32) * 0.05;
      ctx.camera.position.x = 700 + sway;
      ctx.camera.position.y = 1.58 + Math.sin(t * 0.45) * 0.015;
      ctx.camera.lookAt(700 + sway * 0.5, 1.26, -2);
    }
  }

  private built = false;

  private build(ctx: SetContext): void {
    if (this.built) return;
    this.built = true;
    this.group.position.set(700, 0, 0);
    const track = <T extends { dispose(): void }>(x: T): T => {
      this.disposables.push(x);
      return x;
    };

    /* sky */
    this.stars = makeStars(1000, 64, 71);
    this.group.add(this.stars);
    this.aurora = makeAurora(58, 2.4);
    this.aurora.position.set(0, 6, -20);
    this.group.add(this.aurora);
    this.moon = makeMoon(3.2);
    this.moon.position.set(10, 12, -40);
    this.group.add(this.moon);

    /* lights */
    const hemi = new THREE.HemisphereLight(0x33455e, 0x10131c, 0.7);
    this.group.add(hemi);
    const auroraGlow = new THREE.DirectionalLight(0x4ce0a0, 0.5);
    auroraGlow.position.set(0, 8, -18);
    this.group.add(auroraGlow);
    const moonLight = new THREE.DirectionalLight(0x9db4d8, 0.7);
    moonLight.position.set(8, 10, -22);
    this.group.add(moonLight);
    const lantern = new THREE.PointLight(0xe8b96a, 8, 7, 2);
    lantern.position.set(1.9, 1.5, -1.2);
    this.group.add(lantern);

    /* snow ground — a soft hill with a cliff edge */
    const snowMat = track(
      new THREE.MeshStandardMaterial({ color: 0xdfe7f2, roughness: 0.96, metalness: 0 }),
    );
    const hill = new THREE.Mesh(track(new THREE.CircleGeometry(26, 40)), snowMat);
    hill.rotation.x = -Math.PI / 2;
    hill.position.y = -0.05;
    this.group.add(hill);
    /* subtle drift mounds */
    const moundGeo = track(new THREE.SphereGeometry(1, 12, 8));
    for (let i = 0; i < 9; i += 1) {
      const m = new THREE.Mesh(moundGeo, snowMat);
      const a = (i / 9) * Math.PI * 2 + 0.7;
      const d = 7 + (i % 3) * 3;
      m.scale.set(1.6 + (i % 4) * 0.5, 0.42, 1.4);
      m.position.set(Math.cos(a) * d, 0, Math.sin(a) * d - 4);
      this.group.add(m);
    }

    /* stone ledge under the bench */
    const ledge = new THREE.Mesh(track(new THREE.BoxGeometry(3.4, 0.5, 1.6)), track(
      new THREE.MeshStandardMaterial({ color: 0x3a4150, roughness: 0.9 }),
    ));
    ledge.position.set(0, 0.1, -1.65);
    this.group.add(ledge);

    /* the bench */
    const bench = ctx.assets.clone("bench");
    const bBox = new THREE.Box3().setFromObject(bench);
    const bW = bBox.max.x - bBox.min.x;
    bench.scale.setScalar(2.2 / Math.max(0.001, bW));
    bench.position.set(0, 0.34, -1.7);
    bench.rotation.y = Math.PI;
    this.group.add(bench);

    /* a lantern by the bench */
    const lamp = ctx.assets.clone("lantern");
    const lBox = new THREE.Box3().setFromObject(lamp);
    lamp.scale.setScalar(0.85 / Math.max(0.001, lBox.max.y - lBox.min.y));
    lamp.position.set(1.9, 0, -1.2);
    this.group.add(lamp);

    /* a couple of snow-dusted pines */
    for (const [tx, tz, s] of [
      [-5.5, -6, 1.6],
      [6.5, -8, 1.9],
      [-8, -10, 1.4],
    ] as const) {
      const tree = ctx.assets.clone("deadTree");
      tree.position.set(tx, 0, tz);
      tree.scale.setScalar(s);
      tree.rotation.y = tx;
      this.group.add(tree);
    }

    /* snowfall + mist */
    this.snow = new Snowfall(new THREE.Vector3(0, 5, -3), new THREE.Vector3(16, 5, 14), 620, 82);
    this.group.add(this.snow.points);
    this.mist = new Mist({ w: 22, d: 22, y: 0.1 }, 9, 55);
    this.group.add(this.mist.group);
  }

  dispose(): void {
    this.snow?.dispose();
    this.mist?.dispose();
    this.disposables.forEach((d) => d.dispose());
    this.disposables = [];
  }
}
