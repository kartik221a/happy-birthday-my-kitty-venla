/**
 * Shared gothic parlor shell — walls, floor, chandelier and furniture.
 * Used by the candles chapter and the sweet-chaos chapter (same room).
 */
import * as THREE from "three";
import type { Assets } from "./assets";

export interface RoomShell {
  group: THREE.Group;
  /** things the caller can animate (chandelier glow etc.) */
  lights: { chandelierA: THREE.PointLight; chandelierB: THREE.PointLight; fill: THREE.HemisphereLight };
  track<T extends { dispose(): void }>(x: T): T;
}

export function buildRoomShell(assets: Assets): RoomShell {
  const group = new THREE.Group();
  const disposables: Array<{ dispose(): void }> = [];
  const track = <T extends { dispose(): void }>(x: T): T => {
    disposables.push(x);
    return x;
  };

  const W = 11;
  const D = 11;
  const H = 4.4;

  /* floor — herringbone parquet */
  const parquet = assets.textures.parquet;
  parquet.diff.repeat.set(4, 4);
  if (parquet.nor) parquet.nor.repeat.set(4, 4);
  const floorMat = track(
    new THREE.MeshStandardMaterial({
      map: parquet.diff,
      normalMap: parquet.nor ?? undefined,
      roughnessMap: parquet.rough ?? undefined,
      roughness: 0.8,
      color: 0x6b5340,
    }),
  );
  const floor = new THREE.Mesh(track(new THREE.PlaneGeometry(W, D)), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

  /* burgundy rug */
  const velvet = assets.textures.velvet;
  velvet.diff.repeat.set(2, 2);
  const rugMat = track(
    new THREE.MeshStandardMaterial({ map: velvet.diff, roughnessMap: velvet.rough ?? undefined, roughness: 1, color: 0x7a2440 }),
  );
  const rug = new THREE.Mesh(track(new THREE.PlaneGeometry(5.6, 4.2)), rugMat);
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(0, 0.012, -1.2);
  rug.receiveShadow = true;
  group.add(rug);

  /* walls — weathered plaster with dark wainscot */
  const plaster = assets.textures.plaster;
  plaster.diff.repeat.set(3, 1.4);
  if (plaster.nor) plaster.nor.repeat.set(3, 1.4);
  const wallMat = track(
    new THREE.MeshStandardMaterial({
      map: plaster.diff,
      normalMap: plaster.nor ?? undefined,
      roughnessMap: plaster.rough ?? undefined,
      roughness: 0.95,
      color: 0x8e8578,
    }),
  );
  const wood = assets.textures.woodFloor;
  wood.diff.repeat.set(4, 0.6);
  const wainscotMat = track(
    new THREE.MeshStandardMaterial({ map: wood.diff, roughness: 0.8, color: 0x4a3423 }),
  );

  const mkWall = (w: number, h: number) => new THREE.Mesh(track(new THREE.PlaneGeometry(w, h)), wallMat);
  const back = mkWall(W, H);
  back.position.set(0, H / 2, -D / 2);
  group.add(back);
  const front = mkWall(W, H);
  front.position.set(0, H / 2, D / 2);
  front.rotation.y = Math.PI;
  group.add(front);
  const left = mkWall(D, H);
  left.position.set(-W / 2, H / 2, 0);
  left.rotation.y = Math.PI / 2;
  group.add(left);
  const right = mkWall(D, H);
  right.position.set(W / 2, H / 2, 0);
  right.rotation.y = -Math.PI / 2;
  group.add(right);

  /* wainscot strips */
  const wainscotGeo = track(new THREE.BoxGeometry(W, 1.0, 0.08));
  for (const [px, pz, ry] of [
    [0, -D / 2 + 0.05, 0],
    [0, D / 2 - 0.05, 0],
  ] as const) {
    const m = new THREE.Mesh(wainscotGeo, wainscotMat);
    m.position.set(px, 0.5, pz);
    m.rotation.y = ry;
    group.add(m);
  }
  for (const px of [-W / 2 + 0.05, W / 2 - 0.05]) {
    const m = new THREE.Mesh(wainscotGeo, wainscotMat);
    m.position.set(px, 0.5, 0);
    m.rotation.y = Math.PI / 2;
    group.add(m);
  }

  /* ceiling */
  const ceilMat = track(new THREE.MeshStandardMaterial({ color: 0x14121a, roughness: 1 }));
  const ceil = new THREE.Mesh(track(new THREE.PlaneGeometry(W, D)), ceilMat);
  ceil.rotation.x = Math.PI / 2;
  ceil.position.y = H;
  group.add(ceil);

  /* crown moulding */
  const corniceMat = track(new THREE.MeshStandardMaterial({ color: 0x2c2417, roughness: 0.7, metalness: 0.15 }));
  const corniceGeo = track(new THREE.BoxGeometry(W, 0.22, 0.12));
  for (const [px, pz, ry] of [
    [0, -D / 2 + 0.07, 0],
    [0, D / 2 - 0.07, 0],
    [-W / 2 + 0.07, 0, Math.PI / 2],
    [W / 2 - 0.07, 0, Math.PI / 2],
  ] as const) {
    const m = new THREE.Mesh(corniceGeo, corniceMat);
    m.position.set(px, H - 0.2, pz);
    m.rotation.y = ry;
    group.add(m);
  }

  /* arched moonlit windows on the back wall */
  const windowTexCanvas = document.createElement("canvas");
  windowTexCanvas.width = 128;
  windowTexCanvas.height = 256;
  const wctx = windowTexCanvas.getContext("2d");
  if (wctx) {
    const grad = wctx.createRadialGradient(64, 110, 8, 64, 130, 150);
    grad.addColorStop(0, "#c7d6ee");
    grad.addColorStop(0.55, "#5b6f96");
    grad.addColorStop(1, "#1d2a44");
    wctx.fillStyle = grad;
    wctx.beginPath();
    wctx.moveTo(18, 250);
    wctx.lineTo(18, 96);
    wctx.quadraticCurveTo(18, 20, 64, 18);
    wctx.quadraticCurveTo(110, 20, 110, 96);
    wctx.lineTo(110, 250);
    wctx.closePath();
    wctx.fill();
    wctx.strokeStyle = "rgba(6,8,14,0.95)";
    wctx.lineWidth = 7;
    wctx.stroke();
    wctx.beginPath();
    wctx.moveTo(64, 18);
    wctx.lineTo(64, 250);
    wctx.moveTo(18, 150);
    wctx.lineTo(110, 150);
    wctx.lineWidth = 4;
    wctx.stroke();
  }
  const windowTex = track(new THREE.CanvasTexture(windowTexCanvas));
  windowTex.colorSpace = THREE.SRGBColorSpace;
  const windowMat = track(new THREE.MeshBasicMaterial({ map: windowTex, transparent: false }));
  const windowGeo = track(new THREE.PlaneGeometry(1.15, 2.3));
  for (const wx of [-2.9, 2.9]) {
    const win = new THREE.Mesh(windowGeo, windowMat);
    win.position.set(wx, 2.35, -D / 2 + 0.06);
    group.add(win);
    const shaft = new THREE.Mesh(
      track(new THREE.PlaneGeometry(1.5, 4.6)),
      track(
        new THREE.MeshBasicMaterial({
          color: 0x51648c,
          transparent: true,
          opacity: 0.1,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      ),
    );
    shaft.position.set(wx, 2.1, -D / 2 + 2.1);
    shaft.rotation.x = Math.PI / 2 - 0.28;
    group.add(shaft);
  }

  /* furniture */
  const place = (name: string, x: number, z: number, ry: number, scale = 1) => {
    const m = assets.clone(name);
    m.name = name;
    const box = new THREE.Box3().setFromObject(m);
    const baseY = -box.min.y;
    m.position.set(x, baseY, z);
    m.rotation.y = ry;
    m.scale.setScalar(scale);
    m.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (mesh.isMesh) mesh.receiveShadow = false;
    });
    group.add(m);
    return m;
  };
  place("sofa", -3.1, -4.6, 0, 1.05);
  place("armchair", 3.4, -4.35, -0.5, 1.05);
  place("cabinet", -4.9, -0.6, Math.PI / 2, 1);
  place("bookshelf", 4.95, -1.4, -Math.PI / 2, 1);
  const clock = place("clock", -4.85, 3.4, Math.PI / 2, 1);
  clock.rotation.y = Math.PI / 2;
  place("mirror", 4.95, 2.2, -Math.PI / 2, 1);
  place("vase", -4.55, -0.5, 0, 1);
  place("oilLamp", 4.55, 2.15, 0, 0.85);
  place("bed", 0, 4.55, Math.PI, 1);

  /* chandelier */
  const chandelier = assets.clone("chandelier");
  const cbox = new THREE.Box3().setFromObject(chandelier);
  const chH = cbox.max.y - cbox.min.y;
  chandelier.position.set(0, H - chH - 0.25, -1.2);
  const cMat = chandelier.children[0] ? undefined : undefined;
  void cMat;
  chandelier.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (mesh.isMesh) {
      const mat = mesh.material as THREE.MeshStandardMaterial;
      if (mat && mat.emissive) {
        mat.emissive = new THREE.Color(0x2a1c08);
      }
    }
  });
  group.add(chandelier);
  const bulbGeo = track(new THREE.SphereGeometry(0.045, 8, 8));
  const bulbMat = track(new THREE.MeshBasicMaterial({ color: 0xffd98a }));
  for (const [bx, bz] of [
    [0.35, -0.35],
    [-0.35, -0.35],
    [0.35, 0.35],
    [-0.35, 0.35],
  ] as const) {
    const bulb = new THREE.Mesh(bulbGeo, bulbMat);
    bulb.position.set(bx, H - chH + 0.05, -1.2 + bz);
    group.add(bulb);
  }

  const chandelierA = new THREE.PointLight(0xd9a75f, 13, 11, 2);
  chandelierA.position.set(0, H - 0.9, -1.2);
  group.add(chandelierA);
  const chandelierB = new THREE.PointLight(0xc9975a, 8, 8, 2);
  chandelierB.position.set(0, H - 1.6, -1.2);
  group.add(chandelierB);
  const fill = new THREE.HemisphereLight(0x2a3550, 0x1a130c, 0.5);
  group.add(fill);

  return { group, lights: { chandelierA, chandelierB, fill }, track };
}
