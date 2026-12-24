/**
 * VRM character helpers — sitting pose, mouth target, cream decals.
 */
import * as THREE from "three";
import { VRMUtils, type VRM, type VRMHumanBoneName } from "@pixiv/three-vrm";

export function prepareVrm(vrm: VRM): void {
  /* VRM0 models face away from the camera by default */
  VRMUtils.rotateVRM0(vrm);
  vrm.scene.traverse((o) => {
    o.frustumCulled = false;
    const mesh = o as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.castShadow = false;
      mesh.receiveShadow = false;
    }
  });
}

function rotateBone(vrm: VRM, name: VRMHumanBoneName, x: number, y: number, z: number): void {
  const node = vrm.humanoid?.getNormalizedBoneNode(name);
  if (node) node.rotation.set(x, y, z);
}

/** A relaxed sitting pose for chairs/benches. */
export function poseSitting(vrm: VRM): void {
  rotateBone(vrm, "leftUpperLeg", -1.42, 0.06, 0.1);
  rotateBone(vrm, "rightUpperLeg", -1.42, -0.06, -0.1);
  rotateBone(vrm, "leftLowerLeg", 1.28, 0, 0);
  rotateBone(vrm, "rightLowerLeg", 1.28, 0, 0);
  rotateBone(vrm, "leftUpperArm", 0, 0, 0.95);
  rotateBone(vrm, "rightUpperArm", 0, 0, -0.95);
  rotateBone(vrm, "leftLowerArm", 0.22, 0, 0.12);
  rotateBone(vrm, "rightLowerArm", 0.22, 0, -0.12);
  rotateBone(vrm, "leftHand", 0.1, 0, 0);
  rotateBone(vrm, "rightHand", 0.1, 0, 0);
}

/** Standing idle — arms softened from the T-pose. */
export function poseIdle(vrm: VRM): void {
  rotateBone(vrm, "leftUpperArm", 0.06, 0, 1.15);
  rotateBone(vrm, "rightUpperArm", 0.06, 0, -1.15);
  rotateBone(vrm, "leftLowerArm", 0.15, 0, 0.1);
  rotateBone(vrm, "rightLowerArm", 0.15, 0, -0.1);
  rotateBone(vrm, "leftUpperLeg", 0, 0, 0.04);
  rotateBone(vrm, "rightUpperLeg", 0, 0, -0.04);
}

/** World position of the mouth (head bone + face offset). */
export function mouthWorld(vrm: VRM, out: THREE.Vector3): THREE.Vector3 {
  const head = vrm.humanoid?.getNormalizedBoneNode("head" as VRMHumanBoneName);
  if (!head) return out.set(0, 1.4, 0);
  head.getWorldPosition(out);
  const forward = new THREE.Vector3(0, 0, 1).applyQuaternion(head.getWorldQuaternion(new THREE.Quaternion()));
  out.addScaledVector(forward, 0.085);
  out.y -= 0.03;
  return out;
}

/** Attach a small cream-smudge blob near a cheek. Returns detach fn. */
export function addCreamSmudge(vrm: VRM, side: 1 | -1): THREE.Mesh | null {
  const head = vrm.humanoid?.getNormalizedBoneNode("head");
  if (!head) return null;
  const geo = new THREE.SphereGeometry(0.028, 10, 8);
  const mat = new THREE.MeshStandardMaterial({ color: 0xf2e8d8, roughness: 0.35 });
  const blob = new THREE.Mesh(geo, mat);
  blob.scale.set(1, 0.72, 0.5);
  blob.position.set(side * 0.055, -0.02, 0.075);
  head.add(blob);
  return blob;
}

/** Seat a VRM onto a chair of the given seat height. */
export function seatAt(vrm: VRM, x: number, seatY: number, z: number, faceY: number): void {
  poseSitting(vrm);
  /* hips sit above the seat; VRM origin is at the feet in T-pose */
  const hips = vrm.humanoid?.getNormalizedBoneNode("hips");
  const hipHeight = hips ? 0.92 : 0.92;
  vrm.scene.position.set(x, seatY - hipHeight + 0.24, z);
  vrm.scene.rotation.y = faceY;
}
