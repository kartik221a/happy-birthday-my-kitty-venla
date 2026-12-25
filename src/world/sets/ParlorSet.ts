/**
 * Chapter 1 — Nineteen Candles + The First Slice.
 * A real 3D cake on a round table: touch each flame (or blow for real
 * with the mic), then tap the cake — the knife sweeps across and serves
 * the first slice. The cake is split into four real quarter pieces via
 * clipping planes — the slice that lands on the plate is actual geometry.
 */
import * as THREE from "three";
import { SmokeWisps, Sparkles } from "../fx";
import { buildRoomShell, type RoomShell } from "../roomShell";
import type { SceneSet, SetContext } from "../NightEngine";
import { bus } from "@/lib/bus";
import { mulberry32 } from "@/lib/rng";

const TOTAL_CANDLES = 19;
const CAKE_POS = new THREE.Vector3(0.32, 0, -1.05);
/** world offset of the parlor room */
const ROOM = new THREE.Vector3(200, 0, 0);

type Phase = "candles" | "breath" | "cut" | "cutting" | "slicing" | "sliced";

export class ParlorSet implements SceneSet {
  group = new THREE.Group();
  wants: ("venla" | "kartik")[] = [];

  private shell!: RoomShell;
  private cakeGroup = new THREE.Group();
  private quarters: THREE.Group[] = [];
  private quarterHome: THREE.Vector3[] = [];
  private flameMeshes: THREE.Mesh[] = [];
  private hitSpheres: THREE.Mesh[] = [];
  private candleLights: THREE.PointLight[] = [];
  private cakeLight!: THREE.PointLight;
  private smoke!: SmokeWisps;
  private sparkles!: Sparkles;
  private knife = new THREE.Group();
  private cutLine!: THREE.Mesh;
  private plateGroup = new THREE.Group();
  private plateTopY = 0;
  private cakeCenter = new THREE.Vector3();
  private cakeRadius = 0.5;
  private cakeHeight = 0.3;
  private disposables: Array<{ dispose(): void }> = [];
  private track = <T extends { dispose(): void }>(x: T): T => {
    this.disposables.push(x);
    return x;
  };

  private phase: Phase = "candles";
  private out: boolean[] = new Array(TOTAL_CANDLES).fill(false);
  private micEnergy = 0;
  private micArmed = false;
  private micCooldown = 0;
  private cutT = 0;
  /** room-space y of the cake's top surface (computed from the real model) */
  private cakeTopY = 0.8;
  /** visible radius of the placed cake, in room units */
  private cakeWorldR = 0.22;
  private beatTimer = 0;
  private sliceT = -1;
  private flameSeed = mulberry32(1201);
  private flameTextures: THREE.CanvasTexture[] = [];

  enter(ctx: SetContext): void {
    this.build(ctx);
    this.phase = "candles";
    this.out = new Array(TOTAL_CANDLES).fill(false);
    this.sliceT = -1;
    this.micArmed = false;
    this.micEnergy = 0;
    this.micCooldown = 0;
    this.sparkled1 = false;
    this.sparkled2 = false;
    this.sparkled3 = false;
    this.cutT = 0;
    this.knife.visible = false;
    this.knife.rotation.set(0, 0, 0);
    this.cutLine.scale.x = 0;
    this.cutLine.visible = false;
    this.flameMeshes.forEach((f) => {
      f.visible = true;
    });
    this.resetQuarters();
    ctx.camera.position.set(ROOM.x + 0.34, 1.24, 0.74);
    ctx.camera.lookAt(ROOM.x + CAKE_POS.x, 0.86, CAKE_POS.z);
    ctx.releaseCamera();
    this.setRoomMood(1);
  }

  exit(ctx: SetContext): void {
    void ctx;
  }

  /* ---------------- interactions ---------------- */

  onPointerDown(ctx: SetContext, hits: THREE.Intersection[]): void {
    if (this.phase === "candles") {
      for (const hit of hits) {
        const idx = hit.object.userData.candleIndex as number | undefined;
        if (idx !== undefined && !this.out[idx]) {
          this.extinguish(idx);
          break;
        }
      }
      return;
    }
    if (this.phase === "cut") {
      /* one tap anywhere on/near the cake cuts it — no dragging */
      const tapped = hits.some(
        (h) => h.object.userData.isCakeTap === true || this.isCakePiece(h.object),
      );
      if (tapped) this.cutNow(ctx);
    }
  }

  /** engine/medallion fallback so the ceremony can never get stuck */
  cutNow(ctx: SetContext): void {
    if (this.phase !== "cut") return;
    this.phase = "cutting";
    this.cutT = 0;
    this.cutLine.visible = true;
    this.cutLine.scale.x = 0;
    void ctx;
  }

  blowAll(ctx: SetContext): void {
    if (this.phase !== "candles") return;
    let delay = 0;
    for (let i = 0; i < TOTAL_CANDLES; i += 1) {
      if (!this.out[i]) {
        const idx = i;
        window.setTimeout(() => this.extinguish(idx), delay);
        delay += 70;
      }
    }
    void ctx;
  }

  micVolume(ctx: SetContext, v: number): void {
    if (this.phase !== "candles") return;
    this.micArmed = true;
    this.micEnergy = Math.max(this.micEnergy * 0.9, v);
    this.micCooldown -= 1 / 60;
    if (this.micEnergy > 0.22 && this.micCooldown <= 0) {
      /* blow out the nearest lit flame on each real puff */
      for (let i = 0; i < TOTAL_CANDLES; i += 1) {
        if (!this.out[i]) {
          this.extinguish(i);
          this.micCooldown = 0.16;
          break;
        }
      }
    }
    void ctx;
  }

  /* ---------------- internals ---------------- */

  private extinguish(index: number): void {
    if (this.out[index] || this.phase !== "candles") return;
    this.out[index] = true;
    const flame = this.flameMeshes[index];
    flame.visible = false;
    this.smoke.emit(
      this.group.worldToLocal(flame.getWorldPosition(new THREE.Vector3())),
      3,
      this.flameSeed,
    );
    const lit = this.out.filter((o) => !o).length;
    bus.emit("candles:progress", { out: TOTAL_CANDLES - lit, total: TOTAL_CANDLES });
    this.setRoomMood(lit / TOTAL_CANDLES);
    if (lit === 0) {
      this.phase = "breath";
      this.beatTimer = 0;
    }
  }

  private setRoomMood(k: number): void {
    /* k = fraction of candles still burning */
    const dim = 0.35 + k * 0.65;
    this.shell.lights.chandelierA.intensity = 4 + 14 * dim;
    this.shell.lights.chandelierB.intensity = 2 + 7 * dim;
    this.cakeLight.intensity = 1.2 + 7.5 * k;
  }

  private resetQuarters(): void {
    this.quarters.forEach((q, i) => {
      q.position.copy(this.quarterHome[i]);
      q.rotation.set(0, 0, 0);
      q.visible = true;
    });
  }

  update(ctx: SetContext, t: number, dt: number): void {
    this.smoke.update(dt, t);
    this.sparkles.update(dt);
    this.flameMeshes.forEach((f, i) => {
      if (!f.visible) return;
      const s = 1 + Math.sin(t * (9 + i * 1.3) + i * 2.1) * 0.14;
      f.scale.set(s, 1 + Math.sin(t * 11 + i) * 0.2, s);
    });

    if (this.phase === "breath") {
      this.beatTimer += dt;
      if (this.beatTimer > 1.6) {
        this.phase = "cut";
        bus.emit("cake:phase", { phase: "cut" });
        ctx.flyTo(
          new THREE.Vector3(ROOM.x + CAKE_POS.x, 1.06, CAKE_POS.z + 0.78),
          new THREE.Vector3(ROOM.x + CAKE_POS.x, 0.86, CAKE_POS.z),
          2.2,
        );
        this.knife.visible = true;
      }
      return;
    }

    /* waiting for the tap — knife hovers over the cake, gently swaying */
    if (this.phase === "cut") {
      const hoverY = this.cakeTopY + 0.17;
      this.knife.position.set(
        CAKE_POS.x - this.cakeWorldR * 0.25,
        hoverY + Math.sin(t * 2.1) * 0.012,
        CAKE_POS.z + this.cakeWorldR * 0.62,
      );
      this.knife.rotation.z = THREE.MathUtils.lerp(this.knife.rotation.z, -0.34, dt * 5);
      this.knife.rotation.x = -0.3;
      if (!ctx.flyToActive()) {
        /* gentle camera parallax so the room feels alive */
        ctx.camera.position.y = 1.06 + Math.sin(t * 0.5) * 0.012;
        ctx.camera.lookAt(ROOM.x + CAKE_POS.x, 0.86, CAKE_POS.z);
      }
    }

    /* the tap happened — the knife sweeps across on its own */
    if (this.phase === "cutting") {
      this.cutT += dt;
      const D = 0.85;
      const k = Math.min(1, this.cutT / D);
      const e = easeInOut(k);
      const span = this.cakeWorldR * 1.18;
      this.knife.position.x = CAKE_POS.x - span + 2 * span * e;
      this.knife.position.y = this.cakeTopY + 0.17 - Math.sin(e * Math.PI) * 0.14;
      this.knife.position.z = CAKE_POS.z + this.cakeWorldR * 0.62;
      this.knife.rotation.z = THREE.MathUtils.lerp(-0.34, -0.12, e);
      this.knife.rotation.x = -0.3 + Math.sin(e * Math.PI) * 0.34;
      this.cutLine.scale.x = e;
      if (!ctx.flyToActive()) {
        ctx.camera.position.y = 1.06 + Math.sin(t * 0.5) * 0.012;
        ctx.camera.lookAt(ROOM.x + CAKE_POS.x, 0.86, CAKE_POS.z);
      }
      if (this.cutT >= D) {
        this.phase = "slicing";
        this.sliceT = 0;
        this.knife.visible = false;
        this.cutLine.visible = false;
        this.sparkles.emit(
          this.group.worldToLocal(this.cakeCenterWorld().add(new THREE.Vector3(0, 0.06, 0))),
          30,
          this.flameSeed,
        );
        this.sparkled1 = true;
        ctx.chime("soft");
      }
    }

    if (this.phase === "slicing") {
      this.sliceT += dt;
      const T = this.sliceT;
      const q = this.quarters;
      if (T < 0.45) {
        /* first cut — halves part with a breath */
        const k = easeOut(T / 0.45);
        for (let i = 0; i < 4; i += 1) {
          const sx = i % 2 === 0 ? 1 : -1;
          q[i].position.x = this.quarterHome[i].x + sx * 0.014 * k;
        }
      } else if (T < 0.95) {
        /* pause beat */
      } else if (T < 2.2) {
        /* the slice rises and glides to the plate */
        const k = easeInOut((T - 0.95) / 1.25);
        const slice = q[1];
        const home = this.quarterHome[1];
        const platePoint = new THREE.Vector3(CAKE_POS.x - 0.4, this.plateTopY + 0.01, CAKE_POS.z + 0.42);
        this.plateGroup.parent?.localToWorld(platePoint);
        const targetLocal = this.cakeGroup.worldToLocal(platePoint.clone());
        slice.position.lerpVectors(home, targetLocal, k);
        slice.position.y = home.y + (targetLocal.y - home.y) * k + Math.sin(k * Math.PI) * 0.32;
        slice.rotation.z = Math.sin(k * Math.PI) * -0.16;
        slice.rotation.x = Math.sin(k * Math.PI) * 0.1;
        if (T > 1.05 && !this.sparkled2) {
          this.sparkles.emit(
            this.group.worldToLocal(slice.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.1, 0))),
            26,
            this.flameSeed,
          );
          this.sparkled2 = true;
        }
        if (T > 1.9 && !this.sparkled3) {
          const sparkAt = new THREE.Vector3(CAKE_POS.x - 0.4, this.plateTopY + 0.12, CAKE_POS.z + 0.42);
          this.plateGroup.parent?.localToWorld(sparkAt);
          this.sparkles.emit(this.group.worldToLocal(sparkAt), 22, this.flameSeed);
          this.sparkled3 = true;
        }
      } else if (this.phase === "slicing") {
        this.phase = "sliced";
        bus.emit("cake:phase", { phase: "sliced" });
        window.setTimeout(() => ctx.advance(), 1600);
      }
    }
  }

  private sparkled1 = false;
  private sparkled2 = false;
  private sparkled3 = false;

  private cakeCenterWorld(): THREE.Vector3 {
    return this.cakeGroup.localToWorld(this.cakeCenter.clone());
  }

  /* ---------------- construction ---------------- */

  private built = false;

  private build(ctx: SetContext): void {
    if (this.built) return;
    this.built = true;
    this.group.position.set(200, 0, 0);

    this.shell = buildRoomShell(ctx.assets);
    this.group.add(this.shell.group);
    this.smoke = new SmokeWisps(26);
    this.group.add(this.smoke.group);
    this.sparkles = new Sparkles();
    this.group.add(this.sparkles.points);

    /* candle spotlight */
    this.cakeLight = new THREE.PointLight(0xffc37a, 12, 4.4, 2);
    this.cakeLight.position.set(CAKE_POS.x, 1.75, CAKE_POS.z + 0.2);
    this.group.add(this.cakeLight);
    const spot = new THREE.SpotLight(0xffd9a0, 26, 5, 0.5, 0.5, 1.6);
    spot.position.set(CAKE_POS.x, 2.6, CAKE_POS.z + 0.7);
    spot.target.position.set(CAKE_POS.x, 1.0, CAKE_POS.z);
    spot.castShadow = true;
    spot.shadow.mapSize.set(512, 512);
    this.group.add(spot);
    this.group.add(spot.target);

    /* table + plate */
    const table = ctx.assets.clone("tableRound");
    table.scale.setScalar(1.5);
    const tBox = new THREE.Box3().setFromObject(table);
    const tableTop = tBox.max.y;
    table.position.set(CAKE_POS.x, -tBox.min.y, CAKE_POS.z);
    this.group.add(table);

    const plate = ctx.assets.clone("plate");
    const pBox = new THREE.Box3().setFromObject(plate);
    const pScale = 0.34 / Math.max(0.001, pBox.max.x - pBox.min.x);
    plate.scale.setScalar(pScale);
    const pBox2 = new THREE.Box3().setFromObject(plate);
    this.plateTopY = tableTop + (pBox2.max.y - pBox2.min.y);
    plate.position.set(CAKE_POS.x - 0.4, tableTop - pBox2.min.y, CAKE_POS.z + 0.42);
    this.plateGroup.add(plate);
    this.group.add(this.plateGroup);

    /* cake, split into 4 quarter clones with clipping planes */
    this.cakeGroup.position.set(CAKE_POS.x, tableTop, CAKE_POS.z);
    this.cakeGroup.scale.setScalar(1.8);
    this.group.add(this.cakeGroup);
    const cakeSample = ctx.assets.clone("cake");
    const cBox = new THREE.Box3().setFromObject(cakeSample);
    this.cakeRadius = Math.max(cBox.max.x - cBox.min.x, cBox.max.z - cBox.min.z) / 2 * 0.92;
    this.cakeHeight = cBox.max.y - cBox.min.y;
    this.cakeCenter.set((cBox.min.x + cBox.max.x) / 2, (cBox.min.y + cBox.max.y) / 2, (cBox.min.z + cBox.max.z) / 2);

    const clipPlanes: THREE.Plane[][] = [];
    /* clipping planes live in WORLD space — derive them from the cake's
       world transform so the cut always goes through the cake centre */
    this.cakeGroup.updateWorldMatrix(true, false);
    const worldQ = this.cakeGroup.getWorldQuaternion(new THREE.Quaternion());
    const worldC = this.cakeCenterWorld();
    const mkPlane = (ln: THREE.Vector3): THREE.Plane => {
      const wn = ln.clone().applyQuaternion(worldQ).normalize();
      return new THREE.Plane(wn, -wn.dot(worldC));
    };
    clipPlanes.push([mkPlane(new THREE.Vector3(1, 0, 0)), mkPlane(new THREE.Vector3(0, 0, 1))]);
    clipPlanes.push([mkPlane(new THREE.Vector3(1, 0, 0)), mkPlane(new THREE.Vector3(0, 0, -1))]);
    clipPlanes.push([mkPlane(new THREE.Vector3(-1, 0, 0)), mkPlane(new THREE.Vector3(0, 0, 1))]);
    clipPlanes.push([mkPlane(new THREE.Vector3(-1, 0, 0)), mkPlane(new THREE.Vector3(0, 0, -1))]);

    for (let i = 0; i < 4; i += 1) {
      const q = ctx.assets.clone("cake");
      q.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (mesh.isMesh) {
          const applyPlanes = (mat: THREE.Material) => {
            const m = mat.clone() as THREE.MeshStandardMaterial;
            m.side = THREE.DoubleSide;
            m.clippingPlanes = clipPlanes[i];
            m.clipShadows = false;
            return m;
          };
          if (Array.isArray(mesh.material)) {
            mesh.material = mesh.material.map(applyPlanes);
          } else {
            mesh.material = applyPlanes(mesh.material);
          }
          mesh.castShadow = true;
        }
      });
      q.visible = true;
      this.quarters.push(q);
      this.quarterHome.push(new THREE.Vector3(0, 0, 0));
      this.cakeGroup.add(q);
    }

    /* real placed dimensions in room space (the group has no y offset,
       so world y == room y) — the knife and cut line live at this height */
    this.cakeGroup.updateWorldMatrix(true, true);
    const placedBox = new THREE.Box3().setFromObject(this.cakeGroup);
    this.cakeTopY = placedBox.max.y;
    this.cakeWorldR = Math.max(placedBox.max.x - placedBox.min.x, placedBox.max.z - placedBox.min.z) / 2;
    const cakeWorldH = placedBox.max.y - placedBox.min.y;

    /* generous invisible tap zone over the whole cake — one tap cuts it */
    const tapZone = new THREE.Mesh(
      this.track(new THREE.CylinderGeometry(this.cakeWorldR * 1.5, this.cakeWorldR * 1.5, cakeWorldH + 0.18, 16)),
      this.track(new THREE.MeshBasicMaterial({ visible: false })),
    );
    tapZone.position.set(CAKE_POS.x, tableTop + cakeWorldH / 2 + 0.03, CAKE_POS.z);
    tapZone.userData.isCakeTap = true;
    this.group.add(tapZone);

    /* crumb-colored inner caps for the cut faces (local, per quarter) */
    const crumbTex = this.makeCrumbTexture();
    const capMat = this.track(
      new THREE.MeshStandardMaterial({
        map: crumbTex,
        roughness: 0.9,
        side: THREE.DoubleSide,
        clippingPlanes: [],
      }),
    );
    const capGeo = this.track(new THREE.PlaneGeometry(this.cakeHeight, this.cakeRadius * 2 * 0.98));
    const rCapGeo = this.track(new THREE.PlaneGeometry(this.cakeRadius * 2 * 0.98, this.cakeHeight));
    for (let i = 0; i < 4; i += 1) {
      const capX = new THREE.Mesh(capGeo, capMat);
      const capZ = new THREE.Mesh(rCapGeo, capMat);
      const sx = i % 2 === 0 ? 1 : -1;
      const sz = i < 2 ? 1 : -1;
      capX.rotation.set(0, Math.PI / 2, 0);
      capX.position.set(this.cakeCenter.x + sx * 0.0015, this.cakeCenter.y, this.cakeCenter.z);
      capZ.rotation.set(0, 0, Math.PI / 2);
      capZ.rotation.x = 0;
      capZ.position.set(this.cakeCenter.x, this.cakeCenter.y, this.cakeCenter.z + sz * 0.0015);
      this.quarters[i].add(capX, capZ);
    }

    /* nineteen candles in two rings + center */
    const waxMat = this.track(new THREE.MeshStandardMaterial({ color: 0xe9dfc8, roughness: 0.55 }));
    const wickMat = this.track(new THREE.MeshBasicMaterial({ color: 0x1a140c }));
    const candleGeo = this.track(new THREE.CylinderGeometry(0.008, 0.01, 0.1, 8));
    const wickGeo = this.track(new THREE.CylinderGeometry(0.0025, 0.0025, 0.024, 4));
    const flameGeo = this.track(new THREE.PlaneGeometry(0.05, 0.09));
    for (const c of ["#fff3c4", "#ffcf7e", "#ff9d4d"]) {
      this.flameTextures.push(this.makeFlameTexture(c));
    }
    const positions: THREE.Vector3[] = [];
    positions.push(new THREE.Vector3(this.cakeCenter.x, 0, this.cakeCenter.z));
    for (let ring = 0; ring < 2; ring += 1) {
      const count = ring === 0 ? 6 : 12;
      const radius = this.cakeRadius * (ring === 0 ? 0.38 : 0.72);
      for (let i = 0; i < count; i += 1) {
        const a = (i / count) * Math.PI * 2 + ring * 0.31;
        positions.push(
          new THREE.Vector3(
            this.cakeCenter.x + Math.cos(a) * radius,
            0,
            this.cakeCenter.z + Math.sin(a) * radius,
          ),
        );
      }
    }
    const candleParts: THREE.Object3D[][] = [];
    positions.forEach((p, i) => {
      const h = 0.085 + this.flameSeed() * 0.03;
      const candle = new THREE.Mesh(candleGeo, waxMat);
      candle.scale.setY(h / 0.16);
      candle.position.set(p.x, this.cakeHeight + h / 2, p.z);
      const wick = new THREE.Mesh(wickGeo, wickMat);
      wick.position.set(p.x, this.cakeHeight + h + 0.01, p.z);
      const flame = new THREE.Mesh(flameGeo, this.flameMaterial(i));
      flame.position.set(p.x, this.cakeHeight + h + 0.055, p.z);
      flame.visible = true;
      const hit = new THREE.Mesh(
        this.track(new THREE.SphereGeometry(0.075, 8, 8)),
        this.track(new THREE.MeshBasicMaterial({ visible: false })),
      );
      hit.position.copy(flame.position);
      hit.userData.candleIndex = i;
      this.flameMeshes.push(flame);
      this.hitSpheres.push(hit);
      candleParts.push([candle, wick, flame, hit]);
      this.cakeGroup.add(candle, wick, flame, hit);
    });
    this.reparentCandlesIntoQuarters(candleParts);

    /* knife */
    this.buildKnife();
    this.knife.visible = false;
    this.group.add(this.knife);

    /* the cut guide line — sits just above the real cake top */
    const lineTex = this.makeGlowLineTexture();
    this.cutLine = new THREE.Mesh(
      this.track(new THREE.PlaneGeometry(this.cakeWorldR * 2.05, 0.014)),
      this.track(
        new THREE.MeshBasicMaterial({
          map: lineTex,
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        }),
      ),
    );
    this.cutLine.rotation.x = -Math.PI / 2;
    this.cutLine.position.set(CAKE_POS.x, this.cakeTopY + 0.012, CAKE_POS.z);
    this.cutLine.scale.x = 0;
    this.cutLine.visible = false;
    this.group.add(this.cutLine);
  }

  /** true when the hit belongs to one of the cake's quarter pieces */
  private isCakePiece(obj: THREE.Object3D): boolean {
    let o: THREE.Object3D | null = obj;
    while (o) {
      if (o === this.cakeGroup) return true;
      o = o.parent;
    }
    return false;
  }

  private reparentCandlesIntoQuarters(parts: THREE.Object3D[][]): void {
    /* candles+flames+hits live in cakeGroup; move each into its quarter */
    for (const group of parts) {
      const p = group[0].position;
      const sx = p.x >= this.cakeCenter.x ? 1 : -1;
      const sz = p.z >= this.cakeCenter.z ? 1 : -1;
      let qi: number;
      if (sx >= 0 && sz >= 0) qi = 0;
      else if (sx >= 0 && sz < 0) qi = 1;
      else if (sx < 0 && sz >= 0) qi = 2;
      else qi = 3;
      this.quarters[qi].add(...group);
    }
  }

  private buildKnife(): void {
    const bladeShape = new THREE.Shape();
    bladeShape.moveTo(0, 0);
    bladeShape.lineTo(0.34, 0);
    bladeShape.quadraticCurveTo(0.44, 0.008, 0.46, 0.022);
    bladeShape.lineTo(0.44, 0.03);
    bladeShape.lineTo(0, 0.034);
    bladeShape.closePath();
    const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, { depth: 0.006, bevelEnabled: false });
    bladeGeo.rotateY(Math.PI / 2);
    const bladeMat = new THREE.MeshStandardMaterial({
      color: 0xcfd6df,
      metalness: 0.92,
      roughness: 0.22,
      emissive: 0x11151c,
    });
    const blade = new THREE.Mesh(bladeGeo, bladeMat);
    blade.position.set(-0.017, 0.05, -0.1);
    this.knife.add(blade);

    const edge = new THREE.Mesh(
      new THREE.BoxGeometry(0.004, 0.004, 0.4),
      new THREE.MeshBasicMaterial({ color: 0xf5d08a, transparent: true, opacity: 0.55 }),
    );
    edge.position.set(0, 0.052, -0.1);
    this.knife.add(edge);

    const handleMat = new THREE.MeshStandardMaterial({ color: 0x2e1c10, roughness: 0.6 });
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.019, 0.17, 10), handleMat);
    handle.rotation.x = Math.PI / 2;
    handle.position.set(0, 0.066, 0.07);
    this.knife.add(handle);
    const ferrule = new THREE.Mesh(
      new THREE.TorusGeometry(0.019, 0.005, 8, 14),
      new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.8, roughness: 0.35 }),
    );
    ferrule.rotation.x = 0;
    ferrule.position.set(0, 0.066, -0.016);
    this.knife.add(ferrule);
  }

  private flameMaterial(i: number): THREE.MeshBasicMaterial {
    const mat = new THREE.MeshBasicMaterial({
      map: this.flameTextures[i % this.flameTextures.length],
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    this.track(mat);
    return mat;
  }

  private makeFlameTexture(inner: string): THREE.CanvasTexture {
    const tex = makeFlameCanvas(inner);
    this.track(tex);
    return tex;
  }

  private makeCrumbTexture(): THREE.CanvasTexture {
    const tex = makeCrumbCanvas();
    this.track(tex);
    return tex;
  }

  private makeGlowLineTexture(): THREE.CanvasTexture {
    const tex = makeGlowLineCanvas();
    this.track(tex);
    return tex;
  }

  dispose(): void {
    this.smoke?.dispose();
    this.sparkles?.dispose();
    this.disposables.forEach((d) => d.dispose());
    this.disposables = [];
  }
}

/* -------------------------------------------------- canvas textures */

function makeFlameCanvas(inner: string): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 32;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const g = ctx.createRadialGradient(16, 40, 2, 16, 36, 26);
    g.addColorStop(0, "#fff8dc");
    g.addColorStop(0.35, inner);
    g.addColorStop(0.8, "rgba(255,120,30,0.25)");
    g.addColorStop(1, "rgba(255,90,20,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(16, 4);
    ctx.quadraticCurveTo(28, 34, 16, 58);
    ctx.quadraticCurveTo(4, 34, 16, 4);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeCrumbCanvas(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#2e1b10";
    ctx.fillRect(0, 0, 128, 128);
    const rnd = mulberry32(4);
    for (let i = 0; i < 260; i += 1) {
      const x = rnd() * 128;
      const y = rnd() * 128;
      const r = 1 + rnd() * 2.6;
      ctx.fillStyle = rnd() > 0.5 ? "rgba(72,45,26,0.8)" : "rgba(20,12,7,0.9)";
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    /* cream filling stripe */
    ctx.fillStyle = "rgba(238,224,200,0.85)";
    ctx.fillRect(0, 58, 128, 10);
    ctx.fillStyle = "rgba(196,90,90,0.5)";
    ctx.fillRect(0, 66, 128, 4);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeGlowLineCanvas(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 8;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const g = ctx.createLinearGradient(0, 0, 256, 0);
    g.addColorStop(0, "rgba(245,208,138,0)");
    g.addColorStop(0.5, "rgba(255,232,180,0.95)");
    g.addColorStop(1, "rgba(245,208,138,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 2, 256, 4);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function easeOut(k: number): number {
  return 1 - Math.pow(1 - k, 3);
}

function easeInOut(k: number): number {
  return k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
}
