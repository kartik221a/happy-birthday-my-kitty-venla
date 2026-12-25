/**
 * Asset pipeline: GLB models (meshopt + WebP textures), PBR textures, HDRI, VRM characters.
 * Everything lives under /public — nothing remote, nothing can expire.
 *
 * Loader guarantees:
 *  - byte-weighted progress that moves *during* big downloads (no dead 97%),
 *  - per-item timeout + retry, optional items degrade to placeholders,
 *  - only truly critical items (characters, environment) can fail the load,
 *    and when they do, the UI shows a retry card instead of a stuck veil.
 */
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { HDRLoader } from "three/examples/jsm/loaders/HDRLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { VRMLoaderPlugin, type VRM } from "@pixiv/three-vrm";

export interface ModelEntry {
  dir: string;
  file: string;
}

export const MODEL_MANIFEST: Record<string, ModelEntry> = {
  gate: { dir: "gate", file: "large_iron_gate_1k.glb" },
  castleDoor: { dir: "castle-door", file: "large_castle_door_1k.glb" },
  cake: { dir: "cake", file: "strawberry_chocolate_cake_1k.glb" },
  cabinet: { dir: "gothic-cabinet", file: "GothicCabinet_01_1k.glb" },
  bed: { dir: "gothic-bed", file: "GothicBed_01_1k.glb" },
  armchair: { dir: "armchair", file: "ArmChair_01_1k.glb" },
  sofa: { dir: "sofa", file: "Sofa_01_1k.glb" },
  table: { dir: "table", file: "WoodenTable_01_1k.glb" },
  tableRound: { dir: "table-round", file: "WoodenTable_02_1k.glb" },
  chair: { dir: "chair", file: "WoodenChair_01_1k.glb" },
  clock: { dir: "grandfather-clock", file: "vintage_grandfather_clock_01_1k.glb" },
  chandelier: { dir: "chandelier", file: "Chandelier_01_1k.glb" },
  lantern: { dir: "lantern", file: "Lantern_01_1k.glb" },
  mirror: { dir: "mirror", file: "ornate_mirror_01_1k.glb" },
  vase: { dir: "vase", file: "antique_ceramic_vase_01_1k.glb" },
  candlestick: { dir: "candlestick", file: "wooden_candlestick_1k.glb" },
  plate: { dir: "plate", file: "carved_wooden_plate_1k.glb" },
  bench: { dir: "bench", file: "painted_wooden_bench_1k.glb" },
  streetLamp: { dir: "street-lamp", file: "street_lamp_01_1k.glb" },
  bookshelf: { dir: "bookshelf", file: "wooden_bookshelf_worn_1k.glb" },
  oilLamp: { dir: "oil-lamp", file: "vintage_oil_lamp_1k.glb" },
  deadTree: { dir: "dead-tree", file: "dead_tree_trunk_1k.glb" },
};

export const TEXTURES = {
  castleBrick: "castle-brick",
  castleWall: "castle-wall",
  woodFloor: "wood-floor",
  parquet: "parquet",
  marble: "marble",
  velvet: "velvet",
  plaster: "plaster",
  cobblestone: "cobblestone",
  leather: "leather",
} as const;

export type TextureId = keyof typeof TEXTURES;

export interface PbrTex {
  diff: THREE.Texture;
  nor: THREE.Texture | null;
  rough: THREE.Texture | null;
}

export interface Assets {
  models: Record<string, THREE.Group>;
  characters: { venla: VRM; kartik: VRM };
  textures: Record<TextureId, PbrTex>;
  envMap: THREE.Texture;
  /** clone a loaded model into a fresh scene graph */
  clone(name: string): THREE.Group;
  dispose(): void;
}

/* ---------------- progress tracker ---------------- */

class Progress {
  private weights = new Map<string, number>();
  private doneWeights = new Set<string>();
  private inflight = new Map<string, number>(); // key -> 0..1 fraction
  private lastValue = 0;

  constructor(
    private total: number,
    private onUpdate: (p: number) => void,
  ) {}

  add(key: string, weight: number): void {
    this.weights.set(key, weight);
  }

  fraction(key: string, frac: number): void {
    this.inflight.set(key, Math.max(0, Math.min(1, frac)));
    this.flush();
  }

  finish(key: string): void {
    this.inflight.delete(key);
    this.doneWeights.add(key);
    this.flush();
  }

  value(): number {
    let done = 0;
    for (const [k, w] of this.weights) {
      if (this.doneWeights.has(k)) done += w;
      else done += w * (this.inflight.get(k) ?? 0);
    }
    return Math.min(0.99, done / Math.max(1, this.total));
  }

  private flush(): void {
    const v = this.value();
    if (v !== this.lastValue) {
      this.lastValue = v;
      this.onUpdate(v);
    }
  }
}

/* ---------------- helpers ---------------- */

const ITEM_TIMEOUT_MS = 90_000;

function withTimeout<T>(p: Promise<T>, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`timeout: ${label}`)), ITEM_TIMEOUT_MS);
    p.then(
      (v) => {
        clearTimeout(timer);
        resolve(v);
      },
      (e) => {
        clearTimeout(timer);
        reject(e instanceof Error ? e : new Error(String(e)));
      },
    );
  });
}

/** xhr fraction; if the server withholds total length, estimate by bytes */
function xhrFraction(loaded: number, total: number): number {
  if (total > 0) return loaded / total;
  return Math.min(0.95, loaded / 4_000_000);
}

function fallbackTexture(color: number): THREE.Texture {
  const tex = new THREE.DataTexture(new Uint8Array([color, color, color, 255]), 1, 1);
  tex.needsUpdate = true;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function loadTexture(url: string, srgb: boolean, onFrac?: (f: number) => void): Promise<THREE.Texture> {
  return new Promise((resolve, reject) => {
    const loader = new THREE.TextureLoader();
    loader.load(
      url,
      (tex) => {
        if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.anisotropy = 4;
        resolve(tex);
      },
      (ev) => onFrac?.(xhrFraction(ev.loaded, ev.total)),
      () => reject(new Error(`texture failed: ${url}`)),
    );
  });
}

/* ---------------- main ---------------- */

export async function loadAssets(onProgress?: (p: number) => void): Promise<Assets> {
  const report = (p: number) => onProgress?.(p);

  const models: Record<string, THREE.Group> = {};
  const textures: Partial<Record<TextureId, PbrTex>> = {};
  const chars: Partial<{ venla: VRM; kartik: VRM }> = {};
  let envMap: THREE.Texture | null = null;
  const failures: string[] = [];

  const gltfLoader = new GLTFLoader();
  gltfLoader.setMeshoptDecoder(MeshoptDecoder);
  gltfLoader.register((parser) => new VRMLoaderPlugin(parser));

  const loadGltf = (url: string, onFrac?: (f: number) => void) =>
    new Promise<{ scene: THREE.Group; vrm?: VRM }>((resolve, reject) => {
      gltfLoader.load(
        url,
        (gltf) =>
          resolve({
            scene: gltf.scene as unknown as THREE.Group,
            vrm: (gltf.userData.vrm as VRM) ?? undefined,
          }),
        (ev) => {
          if (ev.total > 0) onFrac?.(xhrFraction(ev.loaded, ev.total));
        },
        (err) => reject(err instanceof Error ? err : new Error(`gltf failed: ${url}`)),
      );
    });

  interface Item {
    key: string;
    weight: number;
    critical: boolean;
    run(onFrac: (f: number) => void): Promise<void>;
  }
  const items: Item[] = [];

  /* approx byte-proportional weights so the bar reflects real download size */
  const MODEL_WEIGHTS: Record<string, number> = {
    cake: 1.4,
    gate: 0.8,
    candleholders: 3.4,
    candlestick: 0.9,
    chandelier: 0.7,
    lantern: 0.8,
  };

  for (const [name, entry] of Object.entries(MODEL_MANIFEST)) {
    items.push({
      key: `model-${name}`,
      weight: MODEL_WEIGHTS[name] ?? 0.4,
      critical: false,
      run: async (onFrac) => {
        const { scene } = await loadGltf(`/models/${entry.dir}/${entry.file}`, onFrac);
        scene.traverse((o) => {
          o.castShadow = false;
          o.receiveShadow = false;
        });
        models[name] = scene;
      },
    });
  }

  items.push({
    key: "char-venla",
    weight: 5.0,
    critical: true,
    run: async (onFrac) => {
      const { vrm } = await loadGltf("/models/characters/venla.glb?v=3", onFrac);
      if (!vrm) throw new Error("venla VRM failed to parse");
      chars.venla = vrm;
    },
  });
  items.push({
    key: "char-kartik",
    weight: 4.4,
    critical: true,
    run: async (onFrac) => {
      const { vrm } = await loadGltf("/models/characters/kartik.glb", onFrac);
      if (!vrm) throw new Error("kartik VRM failed to parse");
      chars.kartik = vrm;
    },
  });

  for (const id of Object.keys(TEXTURES) as TextureId[]) {
    items.push({
      key: `tex-${id}`,
      weight: 0.3,
      critical: false,
      run: async (onFrac) => {
        const base = `/tex/${TEXTURES[id]}`;
        const shared = { f: 0 };
        const bump = () => {
          shared.f = Math.min(0.99, shared.f + 0.34);
          onFrac(shared.f);
        };
        const [diff, nor, rough] = await Promise.all([
          loadTexture(`${base}/diff.jpg`, true, bump).catch(() => null),
          loadTexture(`${base}/nor.jpg`, false, bump).catch(() => null),
          loadTexture(`${base}/rough.jpg`, false, bump).catch(() => null),
        ]);
        if (!diff) throw new Error(`missing diffuse for ${id}`);
        textures[id] = { diff, nor: nor ?? null, rough: rough ?? null };
      },
    });
  }

  items.push({
    key: "env",
    weight: 2,
    critical: true,
    run: async (onFrac) => {
      const tex = await new Promise<THREE.Texture>((resolve, reject) => {
        new HDRLoader().load(
          "/env/moonless_golf_1k.hdr",
          resolve,
          (ev) => onFrac(xhrFraction(ev.loaded, ev.total)),
          () => reject(new Error("hdr failed")),
        );
      });
      envMap = tex;
    },
  });

  const total = items.reduce((a, b) => a + b.weight, 0);
  const progress = new Progress(total, report);
  for (const it of items) progress.add(it.key, it.weight);
  progress.value(); // seed

  const runItem = async (item: Item): Promise<void> => {
    progress.fraction(item.key, 0);
    let lastErr: unknown = null;
    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        await withTimeout(item.run((f) => progress.fraction(item.key, f)), item.key);
        progress.finish(item.key);
        return;
      } catch (err) {
        lastErr = err;
        if (attempt === 0) {
          await new Promise((r) => setTimeout(r, 600)); // brief pause before retry
        }
      }
    }
    if (item.critical) {
      throw lastErr instanceof Error ? lastErr : new Error(`critical item failed: ${item.key}`);
    }
    failures.push(item.key);
    /* optional item degrades gracefully */
    if (item.key.startsWith("model-")) {
      const name = item.key.slice("model-".length);
      const ph = new THREE.Group();
      ph.name = `placeholder-${name}`;
      models[name] = ph;
    } else if (item.key.startsWith("tex-")) {
      const id = item.key.slice("tex-".length) as TextureId;
      const mid = 0x40;
      textures[id] = {
        diff: fallbackTexture(mid),
        nor: fallbackTexture(0x80),
        rough: fallbackTexture(mid),
      };
    }
    progress.finish(item.key);
  };

  /* six parallel lanes: HTTP/2 multiplexing loves this */
  const queue = [...items];
  const worker = async () => {
    while (queue.length) {
      const item = queue.shift();
      if (!item) break;
      await runItem(item);
    }
  };
  await Promise.all([worker(), worker(), worker(), worker(), worker(), worker()]);

  if (!envMap) throw new Error(`env map failed${failures.length ? ` (also degraded: ${failures.join(", ")})` : ""}`);
  if (!chars.venla || !chars.kartik) throw new Error("characters failed");

  report(1);

  return {
    models,
    characters: { venla: chars.venla, kartik: chars.kartik },
    textures: textures as Record<TextureId, PbrTex>,
    envMap,
    clone(name: string): THREE.Group {
      const src = models[name];
      if (!src) throw new Error(`unknown model ${name}`);
      return src.clone(true);
    },
    dispose(): void {
      for (const m of Object.values(models)) {
        m.traverse((o) => {
          const mesh = o as THREE.Mesh;
          if (mesh.isMesh) {
            mesh.geometry?.dispose?.();
          }
        });
      }
    },
  };
}
