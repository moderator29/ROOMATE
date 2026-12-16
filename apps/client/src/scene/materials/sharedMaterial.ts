/**
 * The shared material library made real: one three.js material for each
 * entry in `MATERIAL_LIBRARY` (`packages/content/src/materials/library.ts`).
 *
 * A lane moving its own materials file onto the library asks for
 * `sharedMaterial('oak')` and gets the same oak the prop kit and every other
 * lane draws. Each material is made once and shared. Standard where that is
 * enough; Physical for fabric sheen and for glass's index of refraction.
 * Glass is see-through by opacity, never transmission, which costs too much
 * on a phone.
 *
 * Maps come after first load: `dressSharedMaterial` puts a set from
 * `loadSharedMaps` on a material once it has arrived, so the first frame
 * draws the plain colour and a second later the grain, weave or veins.
 */

import {
  Color,
  DoubleSide,
  type Material,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  NoColorSpace,
  RepeatWrapping,
  type Texture,
} from 'three';
import {
  type LibraryMaterial,
  type LibraryMaterialId,
  MATERIAL_LIBRARY,
  type SharedMap,
  type SharedMapId,
  SHARED_MAPS,
  sharedMapUrl,
} from '@roomate/content';

export type SharedMaterial = MeshStandardMaterial | MeshPhysicalMaterial;

const made = new Map<LibraryMaterialId, SharedMaterial>();

/**
 * A library finish's colour, roughness and metalness as material parameters,
 * for a file that builds its own material but must agree with the library.
 */
export function libraryParameters(id: LibraryMaterialId): {
  color: Color;
  roughness: number;
  metalness: number;
} {
  const spec: LibraryMaterial = MATERIAL_LIBRARY[id];
  return { color: new Color(spec.colour), roughness: spec.roughness, metalness: spec.metalness };
}

/** Builds one library entry as a fresh material (for a test, or a lane that must own its copy). */
export function buildSharedMaterial(id: LibraryMaterialId): SharedMaterial {
  const spec: LibraryMaterial = MATERIAL_LIBRARY[id];
  const base = {
    name: `library-${id}`,
    color: new Color(spec.colour),
    roughness: spec.roughness,
    metalness: spec.metalness,
  };
  if (spec.model === 'standard') return new MeshStandardMaterial(base);
  const material = new MeshPhysicalMaterial(base);
  if (spec.sheen !== undefined) {
    material.sheen = 1;
    material.sheenColor = new Color(spec.sheen.colour);
    material.sheenRoughness = spec.sheen.roughness;
  }
  if (spec.glass !== undefined) {
    material.transparent = true;
    material.opacity = spec.glass.opacity;
    material.ior = spec.glass.ior;
    material.envMapIntensity = spec.glass.reflection;
    material.depthWrite = false;
    material.side = DoubleSide;
  }
  return material;
}

/** The one shared material for a library entry, made on first use. */
export function sharedMaterial(id: LibraryMaterialId): SharedMaterial {
  const existing = made.get(id);
  if (existing !== undefined) return existing;
  const material = buildSharedMaterial(id);
  made.set(id, material);
  return material;
}

export interface SharedMapSet {
  readonly grain: Texture;
  readonly normal: Texture;
  readonly rough: Texture;
}

/** Anything that loads a KTX2 file: `ktx2LoaderFor(gl)` in the game. */
export interface TextureLoaderLike {
  loadAsync(url: string): Promise<Texture>;
}

const sets = new Map<SharedMapId, Promise<SharedMapSet>>();

/** A shared map's three textures, fetched once however many materials wear them. */
export function loadSharedMaps(id: SharedMapId, loader: TextureLoaderLike): Promise<SharedMapSet> {
  const existing = sets.get(id);
  if (existing !== undefined) return existing;
  const url = sharedMapUrl(id);
  const loading = Promise.all(
    (['grain', 'normal', 'rough'] as const).map((name) => loader.loadAsync(`${url}${name}.ktx2`)),
  ).then(([grain, normal, rough]): SharedMapSet => {
    if (grain === undefined || normal === undefined || rough === undefined) {
      throw new Error(`shared map ${id} did not load`);
    }
    for (const texture of [grain, normal, rough]) {
      texture.wrapS = RepeatWrapping;
      texture.wrapT = RepeatWrapping;
      texture.colorSpace = NoColorSpace;
      texture.anisotropy = 8;
    }
    return { grain, normal, rough };
  });
  sets.set(id, loading);
  return loading;
}

/**
 * Puts a map set on a library material. UVs are in metres, so each texture
 * repeats once per `metresPerTile`. The grain and roughness maps are stored
 * mid-grey, so the colour and roughness are doubled to come back to the
 * library's own on average.
 */
export function dressSharedMaterial(
  material: Material,
  id: LibraryMaterialId,
  set: SharedMapSet,
): void {
  if (!(material instanceof MeshStandardMaterial)) return;
  const spec: LibraryMaterial = MATERIAL_LIBRARY[id];
  if (spec.map === undefined || material.map !== null) return;
  const map: SharedMap = SHARED_MAPS[spec.map];
  const tiled = (texture: Texture): Texture => {
    const copy = texture.clone();
    copy.repeat.set(1 / map.metresPerTile, 1 / map.metresPerTile);
    copy.needsUpdate = true;
    return copy;
  };
  material.map = tiled(set.grain);
  material.normalMap = tiled(set.normal);
  material.normalScale.set(map.normalScale, map.normalScale);
  material.roughnessMap = tiled(set.rough);
  material.roughness = Math.min(1, spec.roughness * 2);
  material.color.set(spec.colour).multiplyScalar(2);
  material.needsUpdate = true;
}
