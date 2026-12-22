/**
 * Copies that can fade, worn only while the picture is being drawn.
 *
 * A late model fades in on copies of its materials. They used to be put on
 * its meshes for the length of the fade, and anything that copied what a mesh
 * wore in that quarter of a second kept a copy with no opacity: a far level
 * made then (`perf/characterLod.ts`) was a raccoon nobody could ever see, and
 * one put to bed then got up invisible (22 December). So the copies go on as
 * the renderer starts on the scene and come off as it finishes, and nothing
 * outside the draw ever meets one.
 */

import type { Material, Mesh, Object3D, Scene } from 'three';

export interface Swap {
  readonly mesh: Mesh;
  readonly original: Material | Material[];
  readonly clones: readonly Material[];
  readonly opacity: readonly number[];
}

/** Copies that can fade, of everything under `root`, worn by nothing yet. */
export function seeThrough(root: Object3D): Swap[] {
  const swaps: Swap[] = [];
  root.traverse((object) => {
    const mesh = object as Mesh;
    if (!mesh.isMesh) return;
    const original = mesh.material;
    const list = Array.isArray(original) ? original : [original];
    const clones = list.map((material) => {
      const copy = material.clone();
      /* three leaves these behind: without them he fades in with no face and somebody else's fur. */
      copy.onBeforeCompile = material.onBeforeCompile.bind(material);
      copy.customProgramCacheKey = material.customProgramCacheKey.bind(material);
      /*
       * A raccoon is two-sided, and blended he is drawn twice, the inside of
       * his far side showing through the near one. Speckled he is drawn once
       * and hides what is behind him. What was see-through already stays so.
       */
      if (!material.transparent) copy.alphaHash = true;
      copy.opacity = 0;
      return copy;
    });
    swaps.push({ mesh, original, clones, opacity: list.map((m) => m.opacity) });
  });
  return swaps;
}

/** Puts the copies on, and hands back what takes them off. A mesh given something else since keeps it. */
export function wear(swaps: readonly Swap[]): () => void {
  const worn = swaps.filter(({ mesh, original }) => mesh.material === original);
  for (const { mesh, original, clones } of worn) {
    /* The bed cuts off what is under the duvet with a plane it puts on the original, whenever he lies down. */
    const list = Array.isArray(original) ? original : [original];
    clones.forEach((clone, i) => {
      const from = list[i];
      if (from === undefined) return;
      clone.clippingPlanes = from.clippingPlanes;
      clone.clipShadows = from.clipShadows;
    });
    mesh.material = Array.isArray(original) ? [...clones] : (clones[0] ?? original);
  }
  return () => {
    for (const { mesh, original } of worn) mesh.material = original;
  };
}

const fading = new WeakMap<Scene, Set<readonly Swap[]>>();

/** The scene's own draw, asked once to put on whatever is fading in it. */
function fadingIn(scene: Scene): Set<readonly Swap[]> {
  const known = fading.get(scene);
  if (known !== undefined) return known;
  const all = new Set<readonly Swap[]>();
  fading.set(scene, all);
  const before = scene.onBeforeRender.bind(scene);
  const after = scene.onAfterRender.bind(scene);
  let off: (() => void)[] = [];
  scene.onBeforeRender = (...draw) => {
    before(...draw);
    off = [...all].map(wear);
  };
  scene.onAfterRender = (...draw) => {
    for (const takeOff of off) takeOff();
    off = [];
    after(...draw);
  };
  return all;
}

/** From now until the returned call, the scene is drawn with these on. */
export function drawWith(scene: Scene, swaps: readonly Swap[]): () => void {
  const all = fadingIn(scene);
  all.add(swaps);
  return () => {
    all.delete(swaps);
    for (const { clones } of swaps) for (const clone of clones) clone.dispose();
  };
}
