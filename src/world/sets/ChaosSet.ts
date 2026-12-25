/**
 * Chapter 2 — Sweet Chaos. First-bite feeding game across a small table:
 * tap her lips and the fork glides over on its own; she bites, giggles,
 * then feeds YOU back — cream ends up on faces (and on the camera lens).
 */
import * as THREE from "three";
import { Hearts } from "../fx";
import { buildRoomShell } from "../roomShell";
import { mouthWorld, prepareVrm, addCreamSmudge, poseSitting } from "../characters";
import type { SceneSet, SetContext } from "../NightEngine";
import { bus } from "@/lib/bus";
import { mulberry32, range } from "@/lib/rng";

const TABLE_POS = new THREE.Vector3(0, 0, -0.9);
const VENLA_POS = new THREE.Vector3(0, 0, -2.05);
const KARTIK_POS = new THREE.Vector3(0.42, 0, 0.42);
/** world offset of the parlor room */
const ROOM = new THREE.Vector3(200, 0, 0);

type Stage = "approach" | "feed-her" | "bite" | "feed-you" | "fed" | "done";

export class ChaosSet implements SceneSet {
  group = new THREE.Group();
  wants: ("venla" | "kartik")[] = ["venla", "kartik"];

  private stage: Stage = "approach";
  private fork = new THREE.Group();
  private forkRest = new THREE.Vector3(0.2, -0.24, -0.55);
  private forkTarget = new THREE.Vector3();
  private mouth = new THREE.Vector3();
  private hearts = new Hearts();
  private rnd = mulberry32(88);
  private disposables: Array<{ dispose(): void }> = [];

  private round = 0;
  private stageT = 0;
  private venlaLean = 0;
  private venlaLeanTarget = 0;
  private smearVenla: THREE.Mesh | null = null;
  private smearKartik: THREE.Mesh | null = null;
  private camBase = new THREE.Vector3(0.16, 1.42, 1.3);
  private forkHome = new THREE.Vector3();
  private smearQueue: Array<{ x: number; y: number }> = [];
  private spineNode: THREE.Object3D | null = null;
  private headNode: THREE.Object3D | null = null;
  private headWiggle = 0;
  private venlaRoot: THREE.Object3D | null = null;

  /** true when the hit belongs to her avatar */
  private isVenlaPiece(obj: THREE.Object3D): boolean {
    let o: THREE.Object3D | null = obj;
    while (o) {
      if (o === this.venlaRoot) return true;
      o = o.parent;
    }
    return false;
  }

  enter(ctx: SetContext): void {
    this.build(ctx);
    this.stage = "approach";
    this.stageT = 0;
    this.round = 0;
    this.venlaLean = 0;
    this.venlaLeanTarget = 0;
    this.headWiggle = 0;
    this.smearQueue = [];
    if (this.smearVenla) {
      this.smearVenla.parent?.remove(this.smearVenla);
      this.smearVenla = null;
    }
    if (this.smearKartik) {
      this.smearKartik.parent?.remove(this.smearKartik);
      this.smearKartik = null;
    }
    ctx.camera.position.set(ROOM.x + this.camBase.x, this.camBase.y, this.camBase.z);
    ctx.camera.lookAt(ROOM.x + VENLA_POS.x, 1.2, VENLA_POS.z + 0.35);
    ctx.releaseCamera();
    ctx.flyTo(
      new THREE.Vector3(ROOM.x + 0.1, 1.5, 1.7),
      new THREE.Vector3(ROOM.x, 1.25, -1.6),
      2.4,
    );
  }

  exit(ctx: SetContext): void {
    void ctx;
    this.fork.visible = false;
  }

  onPointerDown(ctx: SetContext, hits: THREE.Intersection[]): void {
    if (this.stage !== "feed-her") return;
    /* generous tap: her mouth on screen, or anywhere on her */
    const m = this.mouth.clone().project(ctx.camera);
    const dist = Math.hypot(m.x - ctx.pointer.ndc.x, m.y - ctx.pointer.ndc.y);
    const onHer = hits.some((h) => this.isVenlaPiece(h.object));
    if (dist < 0.42 || onHer) this.feedNow(ctx);
  }

  /** tap-to-feed entry — also the medallion fallback, can never get stuck */
  feedNow(ctx: SetContext): void {
    if (this.stage !== "feed-her") return;
    this.stage = "bite";
    this.stageT = 0;
    ctx.chime("soft");
  }

  update(ctx: SetContext, t: number, dt: number): void {
    this.hearts.update(dt, t);
    this.stageT += dt;
    /* the humanoid rig resets each frame — keep the sitting pose applied */
    poseSitting(ctx.characters.venla!);
    mouthWorld(ctx.characters.venla!, this.mouth);
    const camLocal = (world: THREE.Vector3): THREE.Vector3 => ctx.camera.worldToLocal(world.clone());
    const localMouth = camLocal(this.mouth);
    const emitLocal = (v: THREE.Vector3): THREE.Vector3 => this.group.worldToLocal(v.clone());

    /* character rigs */
    this.spineNode = ctx.characters.venla?.humanoid?.getNormalizedBoneNode("spine") ?? this.spineNode;
    this.headNode = ctx.characters.venla?.humanoid?.getNormalizedBoneNode("head") ?? this.headNode;
    this.venlaLean += (this.venlaLeanTarget - this.venlaLean) * Math.min(1, dt * 5);
    if (this.spineNode) this.spineNode.rotation.x = this.venlaLean;
    if (this.headNode) {
      this.headNode.rotation.z = Math.sin(t * 2.1) * 0.04 + this.headWiggle * Math.sin(t * 14) * 0.08;
      this.headNode.rotation.y = Math.sin(t * 0.7) * 0.05;
    }

    if (this.stage === "approach") {
      if (!ctx.flyToActive()) {
        this.stage = "feed-her";
        this.stageT = 0;
        this.fork.visible = true;
        this.fork.position.copy(this.forkRest);
      }
    }

    /* fork motion (fork lives in camera space) */
    if (this.stage === "feed-her") {
      /* rests in the corner of the frame, breathing until the tap */
      this.forkTarget.copy(this.forkRest);
      this.forkTarget.y += Math.sin(t * 1.8) * 0.014;
      this.fork.position.lerp(this.forkTarget, Math.min(1, dt * 6));
      this.fork.rotation.set(-0.5, 0.15, 0.1 + Math.sin(t * 1.6) * 0.05);
    } else if (this.stage === "bite") {
      const T = this.stageT;
      if (T < 0.55) {
        /* she leans in toward the fork */
        this.venlaLeanTarget = -0.34;
      } else if (T < 1.75) {
        /* nom nom — fork bobs at the mouth, hearts pop */
        const hold = localMouth.clone().add(new THREE.Vector3(0, 0.02, 0.16));
        this.fork.position.lerp(hold, Math.min(1, dt * 9));
        if (!this.bitOnce) {
          this.bitOnce = true;
          this.hearts.emit(emitLocal(this.mouth), 5, this.rnd);
        }
        this.fork.position.y += Math.sin(T * 16) * 0.004;
        if (this.round === 2 && !this.smearedHer) {
          this.smearedHer = true;
          this.smearVenla = addCreamSmudge(ctx.characters.venla!, 1);
        }
      } else {
        this.venlaLeanTarget = 0;
        this.forkTarget.copy(this.forkRest);
        this.bitOnce = false;
        this.round += 1;
        this.stage = this.round >= 4 ? "done" : "feed-you";
        this.stageT = 0;
        bus.emit("chaos:round", { round: this.round });
      }
    } else if (this.stage === "feed-you") {
      const T = this.stageT;
      if (T < 0.7) {
        /* her fork lifts from her side (camera-space path) */
        const k = T / 0.7;
        this.fork.position.set(
          THREE.MathUtils.lerp(-0.34, 0.02, k),
          THREE.MathUtils.lerp(-0.42, -0.12, k),
          THREE.MathUtils.lerp(-1.4, -0.5, k),
        );
        this.fork.rotation.set(-0.9 + k * 0.5, 0.2, -0.3 + k * 0.4);
      } else if (T < 1.5) {
        /* it comes right at the lens */
        this.fork.position.lerp(new THREE.Vector3(0.02, -0.1, -0.34), Math.min(1, dt * 7));
        if (T > 1.15 && !this.smearNow) {
          this.smearNow = true;
          const spot = { x: range(this.rnd, 0.25, 0.75), y: range(this.rnd, 0.3, 0.62) };
          this.smearQueue.push(spot);
          bus.emit("chaos:smear", spot);
          if (this.round === 3) {
            this.smearKartik = addCreamSmudge(ctx.characters.kartik!, -1);
          }
        }
        this.fork.rotation.z += dt * 1.4;
      } else {
        this.smearNow = false;
        this.forkTarget.copy(this.forkRest);
        this.round += 1;
        this.stage = this.round >= 4 ? "done" : "feed-her";
        this.stageT = 0;
        this.fork.position.copy(this.forkRest);
        bus.emit("chaos:round", { round: this.round });
      }
    } else if (this.stage === "done") {
      /* the leaning-in moment */
      this.venlaLeanTarget = -0.18;
      this.fork.visible = false;
      if (this.stageT > 0.4 && !this.hugHearts) {
        this.hugHearts = true;
        this.hearts.emit(emitLocal(this.mouth.clone().add(new THREE.Vector3(0, 0.18, 0.35))), 9, this.rnd);
        bus.emit("chaos:done");
      }
      if (this.stageT > 2.2) {
        this.venlaLeanTarget = 0;
        this.stage = "fed";
      }
    }

    /* camera: soft pointer parallax + idle sway (after the approach) */
    if (this.stage !== "approach") {
      const parX = ctx.pointer.ndc.x * 0.06;
      const parY = ctx.pointer.ndc.y * 0.04;
      ctx.camera.position.set(
        ROOM.x + this.camBase.x + parX + Math.sin(t * 0.4) * 0.02,
        this.camBase.y + parY + Math.sin(t * 0.55) * 0.012,
        this.camBase.z,
      );
      ctx.camera.lookAt(ROOM.x + VENLA_POS.x, 1.18, VENLA_POS.z + 0.3);
    }
  }

  private bitOnce = false;
  private smearedHer = false;
  private smearNow = false;
  private hugHearts = false;

  private built = false;

  private build(ctx: SetContext): void {
    if (this.built) return;
    this.built = true;
    this.group.position.set(200, 0, 0);

    const shell = buildRoomShell(ctx.assets);
    this.group.add(shell.group);
    shell.lights.chandelierA.intensity = 10;
    shell.lights.chandelierB.intensity = 6;
    this.hearts.group.position.set(0, 0, 0);
    this.group.add(this.hearts.group);

    /* small table + chairs */
    const table = ctx.assets.clone("tableRound");
    const tBox = new THREE.Box3().setFromObject(table);
    table.position.set(TABLE_POS.x, -tBox.min.y, TABLE_POS.z);
    this.group.add(table);
    const tableTop = tBox.max.y;

    /* her chair at the table (his is behind the camera — it's your POV) */
    const chair = ctx.assets.clone("chair");
    const cBox = new THREE.Box3().setFromObject(chair);
    chair.position.set(VENLA_POS.x, -cBox.min.y, VENLA_POS.z);
    this.group.add(chair);
    const seat = 0.5;
    void KARTIK_POS;

    /* characters */
    const venla = ctx.characters.venla!;
    venla.scene.name = "venla-root";
    this.venlaRoot = venla.scene;
    prepareVrm(venla);
    poseSitting(venla);
    venla.scene.position.set(VENLA_POS.x, seat - 0.72, VENLA_POS.z);
    venla.scene.rotation.y = 0; /* faces +z toward camera */
    this.group.add(venla.scene);
    const kartik = ctx.characters.kartik!;
    kartik.scene.name = "kartik-root";
    prepareVrm(kartik);
    poseSitting(kartik);
    /* he sits just behind the camera — the scene is your POV */
    kartik.scene.position.set(-0.55, seat - 0.72, 1.78);
    kartik.scene.rotation.y = Math.PI + 0.5;
    this.group.add(kartik.scene);

    /* table props: two plates + the already-served slice */
    const plate = ctx.assets.clone("plate");
    const pBox = new THREE.Box3().setFromObject(plate);
    plate.scale.setScalar(0.3 / Math.max(0.001, pBox.max.x - pBox.min.x));
    plate.position.set(TABLE_POS.x - 0.24, tableTop, TABLE_POS.z);
    this.group.add(plate);
    const plate2 = ctx.assets.clone("plate");
    const p2Box = new THREE.Box3().setFromObject(plate2);
    plate2.scale.setScalar(0.3 / Math.max(0.001, p2Box.max.x - p2Box.min.x));
    plate2.position.set(TABLE_POS.x + 0.26, tableTop, TABLE_POS.z - 0.05);
    this.group.add(plate2);

    /* the fork, held in camera space */
    this.buildFork(ctx);
    this.fork.position.copy(this.forkRest);
    this.fork.visible = false;
    ctx.camera.add(this.fork);
    this.forkHome.copy(this.forkRest);
  }

  private buildFork(ctx: SetContext): void {
    const handleMat = new THREE.MeshStandardMaterial({ color: 0xb8bcc6, metalness: 0.85, roughness: 0.3 });
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.22, 8), handleMat);
    handle.rotation.x = Math.PI / 2;
    handle.position.set(0, 0, 0);
    this.fork.add(handle);
    const neck = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.006, 0.05), handleMat);
    neck.position.set(0, 0, -0.13);
    this.fork.add(neck);
    const tineGeo = new THREE.CylinderGeometry(0.004, 0.003, 0.06, 6);
    for (const tx of [-0.014, 0, 0.014]) {
      const tine = new THREE.Mesh(tineGeo, handleMat);
      tine.rotation.x = Math.PI / 2;
      tine.position.set(tx, 0, -0.18);
      this.fork.add(tine);
    }
    /* a piece of cake skewered on the tines */
    const crumb = this.makeCrumbMat();
    const piece = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.038, 0.04), crumb);
    piece.position.set(0, 0.004, -0.155);
    piece.rotation.y = 0.3;
    this.fork.add(piece);
    const cream = new THREE.Mesh(
      new THREE.SphereGeometry(0.012, 8, 6),
      new THREE.MeshStandardMaterial({ color: 0xf2e8d8, roughness: 0.4 }),
    );
    cream.position.set(0.01, 0.026, -0.16);
    this.fork.add(cream);
    void ctx;
  }

  private crumbMatCache: THREE.MeshStandardMaterial | null = null;
  private makeCrumbMat(): THREE.MeshStandardMaterial {
    if (!this.crumbMatCache) {
      const canvas = document.createElement("canvas");
      canvas.width = 64;
      canvas.height = 64;
      const c2 = canvas.getContext("2d");
      if (c2) {
        c2.fillStyle = "#2e1b10";
        c2.fillRect(0, 0, 64, 64);
        c2.fillStyle = "rgba(238,224,200,0.9)";
        c2.fillRect(0, 26, 64, 8);
        c2.fillStyle = "rgba(196,90,90,0.55)";
        c2.fillRect(0, 32, 64, 5);
      }
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      this.crumbMatCache = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 });
    }
    return this.crumbMatCache;
  }

  dispose(): void {
    this.hearts.dispose();
    this.disposables.forEach((d) => d.dispose());
    this.disposables = [];
  }
}
