/**
 * Asset pipeline: GLB/gltf models, PBR textures, HDRI, characters.
 * Everything lives under /public — nothing remote, nothing can expire.
 */
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { RGBELoader } from "three/examples/jsm/loaders/RGBELoader.js";
import { VRMLoaderPlugin, type VRM } from "@pixiv/three-vrm";

export interface ModelEntry {
  /** folder under /models */
  dir: string;
  /** main gltf filename */
  file: string;
}

export const MODEL_MANIFEST: Record<string, ModelEntry> = {
  gate: { dir: "gate", file: "large_iron_gate_1k.gltf" },
  castleDoor: { dir: "castle-door", file: "large_castle_door_1k.gltf" },
  cake: { dir: "cake", file: "strawberry_chocolate_cake_1k.gltf" },
  cabinet: { dir: "gothic-cabinet", file: "GothicCabinet_01_1k.gltf" },
  bed: { dir: "gothic-bed", file: "GothicBed_01_1k.gltf" },
  armchair: { dir: "armchair", file: "ArmChair_01_1k.gltf" },
  sofa: { dir: "sofa", file: "Sofa_01_1k.gltf" },
  table: { dir: "table", file: "WoodenTable_01_1k.gltf" },
  tableRound: { dir: "table-round", file: "WoodenTable_02_1k.gltf" },
  chair: { dir: "chair", file: "WoodenChair_01_1k.gltf" },
  clock: { dir: "grandfather-clock", file: "vintage_grandfather_clock_01_1k.gltf" },
  chandelier: { dir: "chandelier", file: "Chandelier_01_1k.gltf" },
  lantern: { dir: "lantern", file: "Lantern_01_1k.gltf" },
  mirror: { dir: "mirror", file: "ornate_mirror_01_1k.gltf" },
  vase: { dir: "vase", file: "antique_ceramic_vase_01_1k.gltf" },
  candlestick: { dir: "candlestick", file: "wooden_candlestick_1k.gltf" },
  plate: { dir: "plate", file: "carved_wooden_plate_1k.gltf" },
  bench: { dir: "bench", file: "painted_wooden_bench_1k.gltf" },
  streetLamp: { dir: "street-lamp", file: "street_lamp_01_1k.gltf" },
  bookshelf: { dir: "bookshelf", file: "wooden_bookshelf_worn_1k.gltf" },
  oilLamp: { dir: "oil-lamp", file: "vintage_oil_lamp_1k.gltf" },
  deadTree: { dir: "dead-tree", file: "dead_tree_trunk_1k.gltf" },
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

function loadTexture(url: string, srgb: boolean): Promise<THREE.Texture> {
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
      undefined,
      () => reject(new Error(`texture failed: ${url}`)),
    );
  });
}

export async function loadAssets(onProgress?: (p: number) => void): Promise<Assets> {
  const items: Array<{ key: string; run: () => Promise<void>; weight: number }> = [];

  const models: Record<string, THREE.Group> = {};
  const textures: Partial<Record<TextureId, PbrTex>> = {};
  const chars: Partial<{ venla: VRM; kartik: VRM }> = {};
  let envMap: THREE.Texture | null = null;

  const draco = new DRACOLoader();
  draco.setDecoderPath("https://www.gstatic.com/draco/versioned/decoders/1.5.6/");
  const gltfLoader = new GLTFLoader();
  gltfLoader.setDRACOLoader(draco);
  gltfLoader.register((parser) => new VRMLoaderPlugin(parser));

  const loadGltf = (url: string) =>
    new Promise<{ scene: THREE.Group; vrm?: VRM }>((resolve, reject) => {
      gltfLoader.load(
        url,
        (gltf) =>
          resolve({ scene: gltf.scene as unknown as THREE.Group, vrm: (gltf.userData.vrm as VRM) ?? undefined }),
        undefined,
        (err) => reject(err),
      );
    });

  for (const [name, entry] of Object.entries(MODEL_MANIFEST)) {
    items.push({
      key: name,
      weight: 1,
      run: async () => {
        const { scene } = await loadGltf(`/models/${entry.dir}/${entry.file}`);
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
    weight: 3,
    run: async () => {
      const { vrm } = await loadGltf("/models/characters/venla.vrm");
      if (!vrm) throw new Error("venla VRM failed");
      chars.venla = vrm;
    },
  });
  items.push({
    key: "char-kartik",
    weight: 3,
    run: async () => {
      const { vrm } = await loadGltf("/models/characters/kartik.vrm");
      if (!vrm) throw new Error("kartik VRM failed");
      chars.kartik = vrm;
    },
  });

  for (const id of Object.keys(TEXTURES) as TextureId[]) {
    items.push({
      key: `tex-${id}`,
      weight: 0.5,
      run: async () => {
        const base = `/tex/${TEXTURES[id]}`;
        const [diff, nor, rough] = await Promise.all([
          loadTexture(`${base}/diff.jpg`, true).catch((err) => {
            console.error(`diff failed for ${id}:`, err);
            return null;
          }),
          loadTexture(`${base}/nor.jpg`, false).catch(() => null),
          loadTexture(`${base}/rough.jpg`, false).catch(() => null),
        ]);
        if (!diff) throw new Error(`missing diffuse for ${id}`);
        textures[id] = { diff, nor: nor ?? null, rough: rough ?? null };
      },
    });
  }

  items.push({
    key: "env",
    weight: 1,
    run: async () => {
      const tex = await new Promise<THREE.Texture>((resolve, reject) => {
        new RGBELoader().load("/env/moonless_golf_2k.hdr", resolve, undefined, reject);
      });
      envMap = tex;
    },
  });

  const total = items.reduce((a, b) => a + b.weight, 0);
  let done = 0;

  /* two parallel lanes to halve wall-clock time */
  const queue = [...items];
  const worker = async () => {
    while (queue.length) {
      const item = queue.shift();
      if (!item) break;
      await item.run();
      done += item.weight;
      onProgress?.(Math.min(0.99, done / total));
    }
  };
  await Promise.all([worker(), worker()]);

  if (!envMap) throw new Error("env map failed");
  if (!chars.venla || !chars.kartik) throw new Error("characters failed");
  for (const id of Object.keys(TEXTURES) as TextureId[]) {
    if (!textures[id]) throw new Error(`texture missing: ${id}`);
  }

  onProgress?.(1);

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
      draco.dispose();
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
