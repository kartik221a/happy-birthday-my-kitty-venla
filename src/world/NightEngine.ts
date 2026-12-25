/**
 * NightEngine — one persistent three.js night.
 * Six sets live in the same scene graph, far apart in world space;
 * the camera teleports between them under black fades.
 */
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { loadAssets, type Assets } from "./assets";
import { bus } from "@/lib/bus";
import { GateSet } from "./sets/GateSet";
import { ParlorSet } from "./sets/ParlorSet";
import { ChaosSet } from "./sets/ChaosSet";
import { HallSet } from "./sets/HallSet";
import { BalconySet } from "./sets/BalconySet";
import { CliffSet } from "./sets/CliffSet";
import type { VRM } from "@pixiv/three-vrm";

export type CharacterName = "venla" | "kartik";

export interface SetContext {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  assets: Assets;
  /** cinematic camera glide */
  flyTo(pos: THREE.Vector3, lookAt: THREE.Vector3, seconds: number, ease?: (k: number) => number): void;
  /** true while a flyTo glide is running */
  flyToActive(): boolean;
  /** let the camera be driven by the set each frame instead of the glide */
  releaseCamera(): void;
  /** chapter complete */
  advance(): void;
  /** characters, if granted */
  characters: Partial<Record<CharacterName, VRM>>;
  /** pointer state this frame */
  pointer: { ndc: THREE.Vector2; ray: THREE.Raycaster; down: boolean; justDown: boolean };
  /** audio blips from the generative score engine */
  chime(kind?: "soft" | "bright" | "deep"): void;
}

export interface SceneSet {
  group: THREE.Group;
  /** characters this set wants attached during its chapter */
  wants: CharacterName[];
  /** called when the chapter becomes active */
  enter(ctx: SetContext): void;
  /** called when leaving the chapter */
  exit(ctx: SetContext): void;
  update(ctx: SetContext, t: number, dt: number): void;
  onPointerDown?(ctx: SetContext, hit: THREE.Intersection[]): void;
  onPointerMove?(ctx: SetContext, hit: THREE.Intersection[]): void;
  onPointerUp?(ctx: SetContext, hit: THREE.Intersection[]): void;
}

const NIGHT_FOG: Record<number, { color: number; near: number; far: number }> = {
  0: { color: 0x0a1220, near: 14, far: 60 },
  1: { color: 0x0a0e17, near: 8, far: 34 },
  2: { color: 0x0a0e17, near: 5, far: 22 },
  3: { color: 0x070b14, near: 7, far: 30 },
  4: { color: 0x0a1220, near: 12, far: 75 },
  5: { color: 0x0c1526, near: 16, far: 90 },
};

export interface EngineHandle {
  ready: boolean;
  goTo(chapter: number): void;
  __forceCam(pos: [number, number, number], look: [number, number, number]): void;
  __venla(): unknown;
  debugInfo(): {
    chapter: number;
    camPos: [number, number, number];
    camLookHint: [number, number, number];
    camQuat: [number, number, number, number];
    probes: Record<string, [number, number, number]>;
    humanoid: { exists: boolean; headY: number; autoUpdate: boolean };
    sets: Array<{ visible: boolean; children: number }>;
  };
  /** intro: fly through the gate, then advance */
  enterGate(): void;
  /** candles: blow out the rest progressively (medallion fallback) */
  blowCandles(): void;
  /** candles: progressive extinguish driven by mic volume 0..1 */
  micVolume(v: number): void;
  /** cake: run the slicing ceremony without a tap (medallion fallback) */
  cutCake(): void;
  /** chaos: feed her a bite without a tap (medallion fallback) */
  feedHer(): void;
  /** balcony: celebrate */
  celebrate(): void;
  /** pointer interactions enabled */
  setEnabled(on: boolean): void;
  onAdvance: (() => void) | null;
  dispose(): void;
}

export async function createEngine(
  container: HTMLElement,
  onProgress?: (p: number) => void,
): Promise<EngineHandle> {
  /* optional cinematic time-scale (?speed=2 doubles the night's pace).
   * An explicit speed also relaxes the per-frame dt cap so slow devices
   * (and headless software-rendering rigs) don't stretch cinematics. */
  const speed = Math.max(1, Math.min(8, Number(new URLSearchParams(window.location.search).get("speed")) || 1));
  const dtCap = speed > 1 ? 0.35 : 0.12;
  const assets = await loadAssets(onProgress);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight, false);
  renderer.domElement.style.width = "100%";
  renderer.domElement.style.height = "100%";
  renderer.domElement.className = "night-canvas";
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.localClippingEnabled = true;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x070b14);
  scene.fog = new THREE.Fog(0x070b14, 14, 60);

  const camera = new THREE.PerspectiveCamera(
    58,
    (container.clientWidth || window.innerWidth) / (container.clientHeight || window.innerHeight),
    0.1,
    400,
  );

  /* environment reflections from the CC0 night HDRI */
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envRT = pmrem.fromEquirectangular(assets.envMap);
  scene.environment = envRT.texture;
  pmrem.dispose();

  /* post */
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(
    new THREE.Vector2(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight),
    0.5,
    0.62,
    0.78,
  );
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  /* characters bank */
  const characters: Partial<Record<CharacterName, VRM>> = {};
  const charScenes: Record<CharacterName, THREE.Group | null> = { venla: null, kartik: null };
  for (const name of ["venla", "kartik"] as CharacterName[]) {
    const vrm = assets.characters[name];
    vrm.scene.visible = false;
    charScenes[name] = vrm.scene;
  }

  /* sets */
  const ctx: SetContext = {
    scene,
    camera,
    assets,
    flyTo: (pos, lookAt, seconds, ease) => {
      glide.active = true;
      glide.from.copy(camera.position);
      glide.to.copy(pos);
      /* start the gaze from where the camera is actually looking NOW */
      camera.getWorldDirection(fwdDir);
      glide.lookFrom.copy(camera.position).addScaledVector(fwdDir, 6);
      glide.lookTo.copy(lookAt);
      glide.duration = Math.max(0.001, seconds);
      glide.time = 0;
      glide.ease = ease ?? easeInOutCubic;
    },
    releaseCamera: () => {
      glide.active = false;
    },
    flyToActive: () => glide.active,
    advance: () => bus.emit("world:advance", undefined),
    characters,
    pointer: { ndc: new THREE.Vector2(), ray: new THREE.Raycaster(), down: false, justDown: false },
    chime: () => {},
  };

  const sets: SceneSet[] = [
    new GateSet(),
    new ParlorSet(),
    new ChaosSet(),
    new HallSet(),
    new BalconySet(),
    new CliffSet(),
  ];
  sets.forEach((set, i) => {
    set.group.visible = false;
    scene.add(set.group);
    void i;
  });

  /* advance event wiring — ctx.advance emits a private event; subscribe */
  let onAdvanceCb: (() => void) | null = null;
  bus.on("world:advance", () => onAdvanceCb?.());

  /* camera glide state */
  const glide = {
    active: false,
    from: new THREE.Vector3(),
    to: new THREE.Vector3(),
    lookFrom: new THREE.Vector3(),
    lookTo: new THREE.Vector3(),
    duration: 1,
    time: 0,
    ease: easeInOutCubic,
  };
  const currentLook = new THREE.Vector3(0, 1.4, -6);
  const fwdDir = new THREE.Vector3(0, 0, -1);

  let chapter = -1;
  let disposed = false;
  let enabled = true;

  function attachCharacters(set: SceneSet): void {
    for (const name of ["venla", "kartik"] as CharacterName[]) {
      const vrm = assets.characters[name];
      const g = charScenes[name];
      if (!g) continue;
      if (set.wants.includes(name)) {
        if (g.parent !== set.group) {
          g.parent?.remove(g);
          set.group.add(g);
        }
        characters[name] = vrm;
        vrm.scene.visible = true;
      } else {
        delete characters[name];
        vrm.scene.visible = false;
      }
    }
  }

  function detachCharacters(set: SceneSet): void {
    for (const name of set.wants) {
      const vrm = assets.characters[name];
      if (charScenes[name]?.parent) charScenes[name]?.parent?.remove(charScenes[name]);
      vrm.scene.visible = false;
      delete characters[name];
    }
  }

  function goTo(next: number): void {
    if (chapter >= 0) {
      sets[chapter].exit(ctx);
      detachCharacters(sets[chapter]);
      sets[chapter].group.visible = false;
    }
    chapter = next;
    const fog = NIGHT_FOG[next] ?? NIGHT_FOG[0];
    const sceneFog = scene.fog as THREE.Fog | null;
    if (sceneFog) {
      sceneFog.color.setHex(fog.color);
      sceneFog.near = fog.near;
      sceneFog.far = fog.far;
    }
    (scene.background as THREE.Color).setHex(fog.color);
    const set = sets[chapter];
    set.group.visible = true;
    attachCharacters(set);
    set.enter(ctx);
    /* start any glide from the gaze the new chapter set up */
    camera.getWorldDirection(fwdDir);
    currentLook.copy(camera.position).addScaledVector(fwdDir, 6);
  }

  /* pointer routing */
  const ndc = ctx.pointer.ndc;
  const raycaster = ctx.pointer.ray;
  const justDownReset = () => {
    ctx.pointer.justDown = false;
  };

  const onPointerMove = (e: PointerEvent) => {
    const rect = renderer.domElement.getBoundingClientRect();
    ndc.set(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1,
    );
    if (!enabled || chapter < 0) return;
    raycaster.setFromCamera(ndc, camera);
    sets[chapter].onPointerMove?.(ctx, raycaster.intersectObject(sets[chapter].group, true));
  };
  const onPointerDown = (e: PointerEvent) => {
    const rect = renderer.domElement.getBoundingClientRect();
    ndc.set(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1,
    );
    ctx.pointer.down = true;
    ctx.pointer.justDown = true;
    setTimeout(justDownReset, 60);
    if (!enabled || chapter < 0) return;
    raycaster.setFromCamera(ndc, camera);
    sets[chapter].onPointerDown?.(ctx, raycaster.intersectObject(sets[chapter].group, true));
  };
  const onPointerUp = () => {
    ctx.pointer.down = false;
    if (!enabled || chapter < 0) return;
    raycaster.setFromCamera(ndc, camera);
    sets[chapter].onPointerUp?.(ctx, raycaster.intersectObject(sets[chapter].group, true));
  };
  renderer.domElement.addEventListener("pointermove", onPointerMove);
  renderer.domElement.addEventListener("pointerdown", onPointerDown);
  window.addEventListener("pointerup", onPointerUp);
  window.addEventListener("pointercancel", onPointerUp);

  const onResize = () => {
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    composer.setSize(w, h);
    bloom.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  window.addEventListener("resize", onResize);

  /* loop */
  const clock = new THREE.Clock();
  let raf = 0;
  /* adaptive quality: on weak devices drop resolution and bloom */
  let frameCount = 0;
  let slowFrames = 0;
  let quality = 2;
  const loop = () => {
    if (disposed) return;
    raf = requestAnimationFrame(loop);
    try {
    const dt = Math.min(clock.getDelta() * speed, dtCap);
    const t = clock.elapsedTime * speed;

    if (forceHold.on) {
      camera.position.copy(forceHold.pos);
      camera.lookAt(forceHold.look);
    }

    if (chapter >= 0) {
      const set = sets[chapter];
      if (glide.active) {
        glide.time += dt;
        const k = glide.ease(Math.min(1, glide.time / glide.duration));
        camera.position.lerpVectors(glide.from, glide.to, k);
        currentLook.lerpVectors(glide.lookFrom, glide.lookTo, k);
        camera.lookAt(currentLook);
        if (glide.time >= glide.duration) glide.active = false;
      }
      set.update(ctx, t, dt);
      /* keep the glide's start-gaze honest when sets steer the camera */
      if (!glide.active) {
        camera.getWorldDirection(fwdDir);
        currentLook.copy(camera.position).addScaledVector(fwdDir, 6);
      }
      for (const name of Object.keys(characters) as CharacterName[]) {
        assets.characters[name].update(dt);
      }
    }

    /* adaptive quality */
    frameCount += 1;
    if (dt > 0.045) slowFrames += 1;
    if (frameCount === 150 && slowFrames > 90 && quality > 1) {
      quality = 1;
      renderer.setPixelRatio(1);
      bloom.strength = 0.32;
      onResize();
    }
    composer.render();
    } catch (err) {
      console.error("[night] loop error:", err);
      disposed = true;
    }
  };
  raf = requestAnimationFrame(loop);

  const forceHold = { on: false, pos: new THREE.Vector3(), look: new THREE.Vector3() };
  return {
    ready: true,
    goTo,
    __forceCam(pos, look): void {
      forceHold.on = true;
      forceHold.pos.set(pos[0], pos[1], pos[2]);
      forceHold.look.set(look[0], look[1], look[2]);
    },
    __venla(): unknown {
      return assets.characters.venla;
    },
    debugInfo(): {
      chapter: number;
      camPos: [number, number, number];
      camLookHint: [number, number, number];
      camQuat: [number, number, number, number];
      probes: Record<string, [number, number, number]>;
      humanoid: { exists: boolean; headY: number; autoUpdate: boolean };
      sets: Array<{ visible: boolean; children: number }>;
    } {
      const probes: Record<string, [number, number, number]> = {};
      for (const probeName of ["venla-root", "kartik-root", "bookshelf", "clock", "tableRound"]) {
        const found = scene.getObjectByName(probeName);
        if (found) {
          const wp = new THREE.Vector3();
          found.getWorldPosition(wp);
          probes[probeName] = [wp.x, wp.y, wp.z];
        }
      }
      const vrm = assets.characters.venla;
      const headNode = vrm.humanoid?.getNormalizedBoneNode("head");
      const headPos = new THREE.Vector3();
      headNode?.getWorldPosition(headPos);
      const q = camera.quaternion;
      return {
        humanoid: {
          exists: Boolean(vrm.humanoid),
          headY: headNode ? +headPos.y.toFixed(2) : -1,
          autoUpdate: vrm.humanoid?.autoUpdateHumanBones ?? false,
        },
        chapter,
        camPos: [camera.position.x, camera.position.y, camera.position.z],
        camLookHint: [currentLook.x, currentLook.y, currentLook.z],
        camQuat: [q.x, q.y, q.z, q.w],
        probes,
        sets: sets.map((st) => ({ visible: st.group.visible, children: st.group.children.length })),
      };
    },
    enterGate(): void {
      (sets[0] as GateSet).beginApproach(ctx);
    },
    blowCandles(): void {
      (sets[1] as ParlorSet).blowAll(ctx);
    },
    micVolume(v: number): void {
      (sets[1] as ParlorSet).micVolume(ctx, v);
    },
    cutCake(): void {
      (sets[1] as ParlorSet).cutNow(ctx);
    },
    feedHer(): void {
      (sets[2] as ChaosSet).feedNow(ctx);
    },
    celebrate(): void {
      (sets[4] as BalconySet).celebrate();
    },
    setEnabled(on: boolean): void {
      enabled = on;
    },
    set onAdvance(cb: (() => void) | null) {
      onAdvanceCb = cb;
    },
    dispose(): void {
      disposed = true;
      cancelAnimationFrame(raf);
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
      window.removeEventListener("resize", onResize);
      sets.forEach((s) => s.exit(ctx));
      assets.dispose();
      composer.dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
    },
  };
}

function easeInOutCubic(k: number): number {
  return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
}
