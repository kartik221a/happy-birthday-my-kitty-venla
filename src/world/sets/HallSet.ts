/**
 * Chapter 3 — The Hall of Us. First-person walk down a real stone
 * corridor: brick walls, arch ribs, moonlit windows, chandeliers,
 * framed moments (Stitch art + hand-lettered notes) and a glowing
 * castle door at the end.
 */
import * as THREE from "three";
import { DustMotes } from "../fx";
import { canvasTexture } from "../fx";
import type { SceneSet, SetContext } from "../NightEngine";
import { hallFrames } from "@/content/content";
import { mulberry32, range } from "@/lib/rng";

const LENGTH = 44;
const WIDTH = 4.6;
const HEIGHT = 4.9;
const ARRIVE_Z = LENGTH - 3.6;
/** world offset of the corridor */
const ROOM = new THREE.Vector3(400, 0, 0);

export class HallSet implements SceneSet {
  group = new THREE.Group();
  wants: ("venla" | "kartik")[] = [];

  private dust!: DustMotes;
  private disposables: Array<{ dispose(): void }> = [];
  private track = <T extends { dispose(): void }>(x: T): T => {
    this.disposables.push(x);
    return x;
  };

  private zPos = 0;
  private xPos = 0;
  private speed = 0;
  private holding = false;
  private arrived = false;
  private keys = new Set<string>();
  private frameGlows: THREE.Mesh[] = [];
  private doorGlow!: THREE.Sprite;
  private doorLight!: THREE.PointLight;
  private chandelierLights: THREE.PointLight[] = [];

  enter(ctx: SetContext): void {
    this.build(ctx);
    this.zPos = 0;
    this.xPos = 0;
    this.speed = 0;
    this.holding = false;
    this.arrived = false;
    ctx.camera.position.set(ROOM.x, 1.58, 0);
    ctx.camera.lookAt(ROOM.x, 1.5, -6);
    ctx.releaseCamera();
    window.addEventListener("keydown", this.onKeyDown);
    window.addEventListener("keyup", this.onKeyUp);
  }

  exit(ctx: SetContext): void {
    void ctx;
    this.holding = false;
    window.removeEventListener("keydown", this.onKeyDown);
    window.removeEventListener("keyup", this.onKeyUp);
  }

  private onKeyDown = (e: KeyboardEvent) => {
    this.keys.add(e.key.toLowerCase());
    if (["arrowup", "arrowdown", " ", "w", "a", "s", "d"].includes(e.key.toLowerCase())) {
      e.preventDefault();
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.key.toLowerCase());
  };

  onPointerDown(ctx: SetContext): void {
    void ctx;
    this.holding = true;
  }

  onPointerUp(ctx: SetContext): void {
    void ctx;
    this.holding = false;
  }

  update(ctx: SetContext, t: number, dt: number): void {
    this.dust.update(t);
    const forward =
      (this.holding || this.keys.has("w") || this.keys.has("arrowup") ? 1 : 0) -
      (this.keys.has("s") || this.keys.has("arrowdown") ? 1 : 0);
    const strafe =
      (this.keys.has("d") ? 1 : 0) - (this.keys.has("a") ? 1 : 0);
    const target = forward * 1.5;
    this.speed += (target - this.speed) * Math.min(1, dt * 3.2);
    this.zPos = THREE.MathUtils.clamp(this.zPos + this.speed * dt, 0, LENGTH - 0.6);
    this.xPos = THREE.MathUtils.clamp(
      this.xPos + strafe * dt * 1.1,
      -WIDTH / 2 + 0.55,
      WIDTH / 2 - 0.55,
    );
    const xBase = this.xPos;
    const bob = Math.sin(t * 5.4) * 0.024 * Math.min(1, this.speed);

    ctx.camera.position.set(ROOM.x + xBase + Math.sin(t * 0.5) * 0.04, 1.58 + bob, -this.zPos);
    ctx.camera.lookAt(ROOM.x + xBase * 0.4, 1.5 + bob * 0.4, ctx.camera.position.z - 4);

    /* frame glows breathe when close */
    this.frameGlows.forEach((g, i) => {
      const dist = Math.abs(-this.zPos - g.position.z);
      const mat = g.material as THREE.MeshBasicMaterial;
      mat.opacity = THREE.MathUtils.clamp(0.55 - dist * 0.06, 0.06, 0.5) + Math.sin(t * 1.6 + i) * 0.05;
    });
    const doorDist = LENGTH - this.zPos;
    this.doorLight.intensity = 26 + Math.sin(t * 1.4) * 6 + Math.max(0, (10 - doorDist) * 3);
    (this.doorGlow.material as THREE.SpriteMaterial).opacity = 0.5 + Math.sin(t * 1.3) * 0.12;

    if (!this.arrived && this.zPos >= ARRIVE_Z) {
      this.arrived = true;
      this.holding = false;
      ctx.advance();
    }
  }

  private built = false;

  private build(ctx: SetContext): void {
    if (this.built) return;
    this.built = true;
    this.group.position.set(400, 0, 0);
    const { assets } = ctx;

    /* lights */
    const hemi = new THREE.HemisphereLight(0x2c3854, 0x14100c, 0.42);
    this.group.add(hemi);
    const moon = new THREE.DirectionalLight(0x8fa8cc, 0.9);
    moon.position.set(4, 6, -18);
    this.group.add(moon);

    /* stone floor */
    const cobble = assets.textures.cobblestone;
    cobble.diff.repeat.set(2, 20);
    if (cobble.nor) cobble.nor.repeat.set(2, 20);
    const floorMat = this.track(
      new THREE.MeshStandardMaterial({
        map: cobble.diff,
        normalMap: cobble.nor ?? undefined,
        roughnessMap: cobble.rough ?? undefined,
        roughness: 0.9,
        color: 0x7d8288,
      }),
    );
    const floor = new THREE.Mesh(this.track(new THREE.PlaneGeometry(WIDTH, LENGTH)), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0, -LENGTH / 2);
    this.group.add(floor);

    /* burgundy runner */
    const velvet = assets.textures.velvet;
    velvet.diff.repeat.set(1, 14);
    const runner = new THREE.Mesh(
      this.track(new THREE.PlaneGeometry(1.7, LENGTH - 2)),
      this.track(
        new THREE.MeshStandardMaterial({
          map: velvet.diff,
          roughnessMap: velvet.rough ?? undefined,
          roughness: 1,
          color: 0x5d1f33,
        }),
      ),
    );
    runner.rotation.x = -Math.PI / 2;
    runner.position.set(0, 0.012, -LENGTH / 2);
    this.group.add(runner);

    /* brick walls */
    const brick = assets.textures.castleBrick;
    brick.diff.repeat.set(9, 1.6);
    if (brick.nor) brick.nor.repeat.set(9, 1.6);
    const wallMat = this.track(
      new THREE.MeshStandardMaterial({
        map: brick.diff,
        normalMap: brick.nor ?? undefined,
        roughnessMap: brick.rough ?? undefined,
        roughness: 0.94,
        color: 0x8a8f99,
      }),
    );
    const mkWall = (w: number, h: number) => new THREE.Mesh(this.track(new THREE.PlaneGeometry(w, h)), wallMat);
    const leftWall = mkWall(LENGTH, HEIGHT);
    leftWall.rotation.y = Math.PI / 2;
    leftWall.position.set(-WIDTH / 2, HEIGHT / 2, -LENGTH / 2);
    this.group.add(leftWall);
    const rightWall = mkWall(LENGTH, HEIGHT);
    rightWall.rotation.y = -Math.PI / 2;
    rightWall.position.set(WIDTH / 2, HEIGHT / 2, -LENGTH / 2);
    this.group.add(rightWall);
    const endWall = mkWall(WIDTH, HEIGHT);
    endWall.position.set(0, HEIGHT / 2, -LENGTH);
    this.group.add(endWall);
    const startWall = mkWall(WIDTH, HEIGHT);
    startWall.rotation.y = Math.PI;
    startWall.position.set(0, HEIGHT / 2, 0.4);
    this.group.add(startWall);

    /* ceiling + arch ribs every 5.5m */
    const ceilMat = this.track(new THREE.MeshStandardMaterial({ color: 0x191720, roughness: 1 }));
    const ceil = new THREE.Mesh(this.track(new THREE.PlaneGeometry(WIDTH, LENGTH)), ceilMat);
    ceil.rotation.x = Math.PI / 2;
    ceil.position.set(0, HEIGHT, -LENGTH / 2);
    this.group.add(ceil);
    const ribMat = this.track(
      new THREE.MeshStandardMaterial({
        map: brick.diff,
        roughness: 0.9,
        color: 0x9aa0ab,
      }),
    );
    const ribGeo = this.track(new THREE.TorusGeometry(WIDTH / 2 - 0.08, 0.16, 7, 20, Math.PI));
    for (let z = -3; z >= -LENGTH + 2; z -= 5.5) {
      const rib = new THREE.Mesh(ribGeo, ribMat);
      rib.position.set(0, HEIGHT - 0.02, z);
      rib.rotation.y = Math.PI / 2;
      rib.rotation.z = Math.PI / 2;
      this.group.add(rib);
    }

    /* moonlit windows on the right wall */
    const winTex = this.makeWindowTexture();
    const winGeo = this.track(new THREE.PlaneGeometry(1.1, 2.2));
    const winMat = this.track(new THREE.MeshBasicMaterial({ map: winTex }));
    const shaftGeo = this.track(new THREE.PlaneGeometry(1.35, 4.4));
    const shaftMat = this.track(
      new THREE.MeshBasicMaterial({
        color: 0x51648c,
        transparent: true,
        opacity: 0.12,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    for (const wz of [-8, -16, -24, -32]) {
      const win = new THREE.Mesh(winGeo, winMat);
      win.rotation.y = -Math.PI / 2;
      win.position.set(WIDTH / 2 - 0.03, 2.4, wz);
      this.group.add(win);
      const shaft = new THREE.Mesh(shaftGeo, shaftMat);
      shaft.position.set(WIDTH / 2 - 0.9, 2.2, wz);
      shaft.rotation.y = -Math.PI / 2;
      shaft.rotation.x = Math.PI / 2 - 0.3;
      this.group.add(shaft);
    }

    /* chandeliers */
    const chandGeo = new THREE.Box3();
    for (const cz of [-7, -19, -31]) {
      const chand = assets.clone("chandelier");
      const cBox = new THREE.Box3().setFromObject(chand);
      chandGeo.copy(cBox);
      const h = cBox.max.y - cBox.min.y;
      chand.position.set(0, HEIGHT - h - 0.15, cz);
      this.group.add(chand);
      const bulbMat = this.track(new THREE.MeshBasicMaterial({ color: 0xffd98a }));
      const bulbGeo = this.track(new THREE.SphereGeometry(0.05, 8, 8));
      for (const bx of [-0.3, 0.3]) {
        const bulb = new THREE.Mesh(bulbGeo, bulbMat);
        bulb.position.set(bx, HEIGHT - h + 0.02, cz);
        this.group.add(bulb);
      }
      const pl = new THREE.PointLight(0xd9a75f, 13, 10, 2);
      pl.position.set(0, HEIGHT - h, cz);
      this.group.add(pl);
      this.chandelierLights.push(pl);
    }

    /* framed moments */
    const goldMat = this.track(
      new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.65, roughness: 0.32 }),
    );
    const loader = new THREE.TextureLoader();
    const glowTex = this.track(
      canvasTexture(128, 128, (c) => {
        const g = c.createRadialGradient(64, 64, 8, 64, 64, 64);
        g.addColorStop(0, "rgba(245,208,138,0.55)");
        g.addColorStop(1, "rgba(245,208,138,0)");
        c.fillStyle = g;
        c.fillRect(0, 0, 128, 128);
      }),
    );
    hallFrames.forEach((frame, i) => {
      const side = i % 2 === 0 ? -1 : 1;
      const z = -6.5 - i * 7.4;
      const isPhoto = Boolean(frame.src);
      const border = new THREE.Mesh(this.track(new THREE.PlaneGeometry(1.74, 1.46)), goldMat);
      border.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
      border.position.set(side * (WIDTH / 2 - 0.07), 1.95, z);
      this.group.add(border);

      let artMat: THREE.MeshStandardMaterial;
      if (isPhoto && frame.src) {
        const tex = loader.load(frame.src);
        tex.colorSpace = THREE.SRGBColorSpace;
        this.track(tex);
        artMat = this.track(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55 }));
      } else {
        artMat = this.track(
          new THREE.MeshStandardMaterial({ map: this.makeMessageTexture(frame.message ?? ""), roughness: 0.7 }),
        );
      }
      const art = new THREE.Mesh(this.track(new THREE.PlaneGeometry(1.56, 1.28)), artMat);
      art.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
      art.position.set(side * (WIDTH / 2 - 0.05), 1.95, z);
      this.group.add(art);

      const glow = new THREE.Mesh(
        this.track(new THREE.PlaneGeometry(1.9, 1.6)),
        this.track(
          new THREE.MeshBasicMaterial({
            map: glowTex,
            transparent: true,
            opacity: 0.2,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
          }),
        ),
      );
      glow.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
      glow.position.set(side * (WIDTH / 2 - 0.16), 1.95, z);
      this.frameGlows.push(glow);
      this.group.add(glow);
    });

    /* side props */
    const clock = assets.clone("clock");
    const clkBox = new THREE.Box3().setFromObject(clock);
    clock.position.set(-WIDTH / 2 + 0.6, -clkBox.min.y, -13.6);
    clock.rotation.y = Math.PI / 2;
    this.group.add(clock);
    const cabinet = assets.clone("cabinet");
    const cabBox = new THREE.Box3().setFromObject(cabinet);
    cabinet.position.set(WIDTH / 2 - 0.7, -cabBox.min.y, -20.5);
    cabinet.rotation.y = -Math.PI / 2;
    this.group.add(cabinet);
    const vase = assets.clone("vase");
    const vBox = new THREE.Box3().setFromObject(vase);
    vase.scale.setScalar(0.85);
    vase.position.set(WIDTH / 2 - 0.75, -vBox.min.y * 0.85, -26.5);
    this.group.add(vase);

    /* the glowing door at the end */
    const door = assets.clone("castleDoor");
    const dBox = new THREE.Box3().setFromObject(door);
    const dH = dBox.max.y - dBox.min.y;
    const dW = dBox.max.x - dBox.min.x;
    const ds = Math.min(3.4 / dH, 2.6 / dW);
    door.scale.setScalar(ds);
    door.position.set(0, -dBox.min.y * ds, -LENGTH + 0.35);
    door.rotation.y = 0;
    this.group.add(door);
    door.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (mesh.isMesh) {
        const mat = mesh.material as THREE.MeshStandardMaterial;
        if (mat && mat.emissive) mat.emissive = new THREE.Color(0x1a1206);
      }
    });

    const doorGlowTex = this.track(
      canvasTexture(256, 256, (c) => {
        const g = c.createRadialGradient(128, 128, 20, 128, 128, 128);
        g.addColorStop(0, "rgba(245,208,138,0.9)");
        g.addColorStop(0.4, "rgba(212,175,55,0.35)");
        g.addColorStop(1, "rgba(212,175,55,0)");
        c.fillStyle = g;
        c.fillRect(0, 0, 256, 256);
      }),
    );
    this.doorGlow = new THREE.Sprite(
      this.track(
        new THREE.SpriteMaterial({
          map: doorGlowTex,
          transparent: true,
          opacity: 0.5,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        }),
      ),
    );
    this.doorGlow.scale.set(5.2, 6.2, 1);
    this.doorGlow.position.set(0, 2.2, -LENGTH + 0.25);
    this.group.add(this.doorGlow);
    this.doorLight = new THREE.PointLight(0xf5d08a, 26, 15, 1.7);
    this.doorLight.position.set(0, 2.2, -LENGTH + 1.5);
    this.group.add(this.doorLight);

    /* dust */
    this.dust = new DustMotes(new THREE.Vector3(0, 2.2, -LENGTH / 2), new THREE.Vector3(2, 2, LENGTH / 2), 260, 3301);
    this.group.add(this.dust.points);
  }

  private makeWindowTexture(): THREE.CanvasTexture {
    return this.track(
      canvasTexture(128, 256, (ctx) => {
        const grad = ctx.createRadialGradient(64, 110, 8, 64, 130, 150);
        grad.addColorStop(0, "#c7d6ee");
        grad.addColorStop(0.55, "#5b6f96");
        grad.addColorStop(1, "#1d2a44");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(18, 250);
        ctx.lineTo(18, 96);
        ctx.quadraticCurveTo(18, 20, 64, 18);
        ctx.quadraticCurveTo(110, 20, 110, 96);
        ctx.lineTo(110, 250);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = "rgba(6,8,14,0.95)";
        ctx.lineWidth = 6;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(64, 18);
        ctx.lineTo(64, 250);
        ctx.lineWidth = 3;
        ctx.stroke();
      }),
    );
  }

  private makeMessageTexture(message: string): THREE.CanvasTexture {
    const rnd = mulberry32(9);
    void range;
    return this.track(
      canvasTexture(512, 640, (ctx) => {
        const grad = ctx.createLinearGradient(0, 0, 512, 640);
        grad.addColorStop(0, "#10141f");
        grad.addColorStop(0.5, "#0b0e17");
        grad.addColorStop(1, "#131926");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 512, 640);
        ctx.strokeStyle = "rgba(212,175,55,0.75)";
        ctx.lineWidth = 6;
        ctx.strokeRect(26, 26, 460, 588);
        ctx.strokeStyle = "rgba(212,175,55,0.35)";
        ctx.lineWidth = 2;
        ctx.strokeRect(44, 44, 424, 552);
        ctx.strokeStyle = "rgba(212,175,55,0.6)";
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
        ctx.fillStyle = "#e8dcc6";
        ctx.font = "italic 30px Georgia, 'Times New Roman', serif";
        ctx.textAlign = "center";
        const words = message.split(/\s+/);
        const lines: string[] = [];
        let line = "";
        for (const w of words) {
          const attempt = line ? `${line} ${w}` : w;
          if (ctx.measureText(attempt).width > 370 && line) {
            lines.push(line);
            line = w;
          } else {
            line = attempt;
          }
        }
        if (line) lines.push(line);
        const startY = 320 - (lines.length - 1) * 24;
        lines.forEach((l, i) => ctx.fillText(l, 256, startY + i * 48));
        ctx.strokeStyle = "rgba(212,175,55,0.6)";
        ctx.beginPath();
        ctx.moveTo(160, 540);
        ctx.lineTo(352, 540);
        ctx.stroke();
        void rnd;
      }),
    );
  }

  dispose(): void {
    this.dust?.dispose();
    this.disposables.forEach((d) => d.dispose());
    this.disposables = [];
  }
}
