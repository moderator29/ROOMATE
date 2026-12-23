/**
 * Draws a subtree of fixed parts as one mesh per look, in the subtree's
 * own space, so it can sit inside something that moves (a tram car) as well
 * as on the ground (the halt, the beach bar).
 *
 * `world/activity/MergeStatic.tsx` bakes into world space, which is right
 * for a building and wrong for a car. This bakes each part relative to the
 * merge's own group and draws the batches beside it, under the same parent.
 * Instanced meshes, and anything marked `userData.live` (a part that moves
 * or changes on its own, like a crossing's boom), are left as they are.
 */

import { useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import {
  BatchedMesh,
  BufferAttribute,
  Color,
  DirectionalLight,
  DoubleSide,
  FrontSide,
  MeshBasicMaterial,
  type Side,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  BufferGeometry,
  type Group,
  Material,
  type Object3D,
  Vector3,
} from 'three';
import { batchTiles } from '../../render/TileBatch.tsx';
import { fuseGeometry } from '../../scene/mergeParts.ts';
import { useReleased } from '../landscape/useReleased.ts';

export interface Batch {
  readonly material: Material;
  readonly geometry: BufferGeometry;
  readonly castShadow: boolean;
  readonly receiveShadow: boolean;
  /** 0, seen; or `SHADOW_ONLY_LAYER`, drawn by the sun's shadow pass alone. */
  readonly layer: number;
  /** Made only of thin parts (`userData.thin`): hidden past `thinFrom`. */
  readonly thin: boolean;
}

/**
 * The layer a strip's one shadow mesh is on. The camera draws layer 0
 * only; the sun's shadow camera is given this layer too (`ShadowOnlyLayer`),
 * and three's shadow pass then draws by the shadow camera's layers.
 */
export const SHADOW_ONLY_LAYER = 5;

const centre = new Vector3();

/** One draw call: a mesh, and the strips it is made of in the order it holds them. */
interface Drawn {
  readonly mesh: Mesh;
  readonly strips: readonly Batch[];
}

/** The batches as few calls as they can be: one for every look, however many strips it runs through. */
export function gathered(batches: readonly Batch[]): readonly Drawn[] {
  const byLook = new Map<string, Batch[]>();
  for (const batch of batches) {
    const { material, castShadow, receiveShadow, layer, thin } = batch;
    const key = [material.uuid, castShadow, receiveShadow, layer, thin].join('|');
    const list = byLook.get(key);
    if (list === undefined) byLook.set(key, [batch]);
    else list.push(batch);
  }
  return [...byLook.values()].flatMap((strips) => {
    const [first] = strips;
    if (first === undefined) return [];
    const mesh =
      strips.length === 1
        ? new Mesh(first.geometry, first.material)
        : batchTiles(
            strips.map(({ geometry }) => geometry),
            first.material,
          );
    for (const { geometry } of strips)
      if (geometry.boundingSphere === null) geometry.computeBoundingSphere();
    mesh.castShadow = first.castShadow;
    mesh.receiveShadow = first.receiveShadow;
    mesh.layers.set(first.layer);
    return [{ mesh, strips }];
  });
}

/* The shadow pass draws depth with its own material; these only carry the side to cull by. */
const SHADOW_FRONT = new MeshBasicMaterial({ side: FrontSide });
const SHADOW_DOUBLE = new MeshBasicMaterial({ side: DoubleSide });

/** Lets every sun in the scene draw the strips' shadow meshes. Mount once beside the merges. */
export function ShadowOnlyLayer(): null {
  const scene = useThree((state) => state.scene);
  const done = useRef(false);
  useFrame(() => {
    if (done.current) return;
    scene.traverse((object) => {
      if (object instanceof DirectionalLight) {
        object.shadow.camera.layers.enable(SHADOW_ONLY_LAYER);
        done.current = true;
      }
    });
  });
  return null;
}

/**
 * Which batch a part's material joins. Parts written with their own inline
 * material of the same colour and finish are one material to the eye, so
 * standard materials are matched on what they look like; anything else on
 * the material itself.
 */
function look(material: Material, withColour = true): string {
  if (!(material instanceof MeshStandardMaterial) || material.type !== 'MeshStandardMaterial') {
    return material.uuid;
  }
  const m = material;
  return [
    withColour ? m.color.getHexString() : '',
    m.emissive.getHexString(),
    m.emissiveIntensity,
    m.roughness,
    m.metalness,
    m.map?.uuid ?? '',
    m.emissiveMap?.uuid ?? '',
    m.normalMap?.uuid ?? '',
    m.roughnessMap?.uuid ?? '',
    m.alphaMap?.uuid ?? '',
    m.side,
    m.transparent,
    m.opacity,
    m.alphaTest,
    m.vertexColors,
    m.flatShading,
    m.envMapIntensity,
    m.depthWrite,
    m.toneMapped,
  ].join('|');
}

/** One attribute layout for every part of a batch: position, normal, uv, and colour where the material reads it. */
function uniform(geometry: BufferGeometry, colours: boolean): BufferGeometry {
  const count = geometry.getAttribute('position').count;
  for (const name of Object.keys(geometry.attributes)) {
    if (
      name !== 'position' &&
      name !== 'normal' &&
      name !== 'uv' &&
      !(colours && name === 'color')
    ) {
      geometry.deleteAttribute(name);
    }
  }
  if (geometry.getAttribute('normal') === undefined) geometry.computeVertexNormals();
  if (geometry.getAttribute('uv') === undefined) {
    geometry.setAttribute('uv', new BufferAttribute(new Float32Array(count * 2), 2));
  }
  if (colours && geometry.getAttribute('color') === undefined) {
    geometry.setAttribute('color', new BufferAttribute(new Float32Array(count * 3).fill(1), 3));
  }
  geometry.morphAttributes = {};
  return geometry;
}

/**
 * A part cut into strips `cell` metres long along x, triangle by triangle,
 * by where each triangle's middle falls in the merge's own space. A long
 * fence rail or a street-length run of wire is then drawn, culled and
 * shadowed strip by strip like everything else, instead of being one long
 * mesh the camera can never leave behind.
 */
function byCell(geometry: BufferGeometry, cell: number): Map<string, BufferGeometry> {
  const position = geometry.getAttribute('position');
  const triangles = position.count / 3;
  const cells = new Map<string, number[]>();
  for (let t = 0; t < triangles; t++) {
    const v = t * 3;
    const a = position.getX(v);
    const b = position.getX(v + 1);
    const c = position.getX(v + 2);
    /* A triangle longer than a strip (the long face of a street-length rail)
       goes with the other long ones, so every strip stays a strip long. */
    const key =
      Math.max(a, b, c) - Math.min(a, b, c) > cell
        ? 'long'
        : String(Math.floor((a + b + c) / 3 / cell));
    const list = cells.get(key) ?? [];
    list.push(t);
    cells.set(key, list);
  }
  const out = new Map<string, BufferGeometry>();
  if (cells.size === 1) {
    for (const key of cells.keys()) out.set(key, geometry);
    return out;
  }
  for (const [key, list] of cells) {
    const part = new BufferGeometry();
    for (const name of Object.keys(geometry.attributes)) {
      const source = geometry.getAttribute(name);
      const size = source.itemSize;
      const data = new Float32Array(list.length * 3 * size);
      list.forEach((t, i) => {
        for (let k = 0; k < 3 * size; k++) {
          const at = t * 3 + Math.floor(k / size);
          data[i * 3 * size + k] = source.getComponent(at, k % size);
        }
      });
      part.setAttribute(name, new BufferAttribute(data, size));
    }
    out.set(key, part);
  }
  geometry.dispose();
  return out;
}

/**
 * True if this part, or a group it is in, carries the flag: `live` for a
 * part that moves on its own, `thin` for a wire.
 */
function flagged(object: Object3D, root: Object3D, flag: 'live' | 'thin'): boolean {
  for (let o: Object3D | null = object; o !== null && o !== root; o = o.parent) {
    if (o.userData[flag] === true) return true;
  }
  return false;
}

export function MergeLocal({
  children,
  cell,
  instances = false,
  oneShadow = false,
  thinFrom,
}: {
  readonly children: ReactNode;
  /**
   * Cut the batches into strips this many metres long (`byCell`), so a
   * long place (a seafront town) is culled and shadowed strip by strip
   * instead of drawn whole whichever way the camera looks. Leave out to
   * keep one batch per look.
   */
  readonly cell?: number;
  /**
   * Bake instanced meshes in too, one copy per instance, with each
   * instance's colour written onto its vertices. For things laid out once
   * and never moved (the beach's loungers and umbrellas): a dozen shapes in
   * one material become one draw call per strip instead of a dozen.
   */
  readonly instances?: boolean;
  /**
   * Cast each strip's shadow as one mesh (positions only, on
   * `SHADOW_ONLY_LAYER`) instead of one per look: the shadow pass then
   * costs a draw call or two per strip near the player. Needs
   * `ShadowOnlyLayer` in the scene.
   */
  readonly oneShadow?: boolean;
  /**
   * Past this many metres from the camera, a strip's thin parts (anything
   * under `userData.thin`: the overhead wires, the droppers) are not drawn.
   * A wire a centimetre thick is under a pixel there, and only flickers.
   */
  readonly thinFrom?: number;
}): React.JSX.Element {
  const source = useRef<Group>(null);
  const [batches, setBatches] = useState<readonly Batch[]>([]);
  /* Baked once at mount: the strip length is the one the merge was made with. */
  const cellAtMount = useRef(cell);

  useLayoutEffect(() => {
    const root = source.current;
    if (root === null) return undefined;
    root.updateWorldMatrix(true, true);
    const toLocal = new Matrix4().copy(root.matrixWorld).invert();
    const parts = new Map<
      string,
      {
        material: Material;
        geometries: BufferGeometry[];
        cast: boolean;
        receive: boolean;
        strip: string;
        thin: boolean;
      }
    >();
    const relative = new Matrix4();
    const one = new Matrix4();
    const tint = new Color();
    const white = new Color(1, 1, 1);
    const each = new Color();
    const under = new Color();
    /*
     * Plain standard materials (no texture) that differ only in colour are
     * one material to the renderer once the colour is on the vertices: a
     * white copy that reads vertex colours, shared by every colour of the
     * same finish. The town's grey steel, black wire and white paint are
     * then one draw call per strip, not three.
     */
    const plain = new Map<string, Material>();
    /* Only a material that is its settings alone: one with a shader patch of its own
       (`surfaceMaterial`, whose maps arrive later) must stay itself. */
    const folds = (material: Material): material is MeshStandardMaterial =>
      material instanceof MeshStandardMaterial &&
      material.type === 'MeshStandardMaterial' &&
      material.map === null &&
      material.onBeforeCompile === Material.prototype.onBeforeCompile;
    const plainFor = (material: MeshStandardMaterial): Material => {
      /* Finishes a step apart that no eye tells apart are one finish: roughness
         to a fifth, metalness to a half. */
      const copy = material.clone();
      copy.color.set(1, 1, 1);
      copy.vertexColors = true;
      copy.roughness = Math.round(copy.roughness * 5) / 5;
      copy.metalness = Math.round(copy.metalness * 2) / 2;
      const key = look(copy);
      const known = plain.get(key);
      if (known !== undefined) {
        copy.dispose();
        return known;
      }
      plain.set(key, copy);
      return copy;
    };
    /* A textured instanced material, copied once to read the instances' colours off its vertices. */
    const painted = new Map<Material, Material>();
    const paint = (material: Material): Material => {
      if (material.onBeforeCompile !== Material.prototype.onBeforeCompile) return material;
      const known = painted.get(material);
      if (known !== undefined) return known;
      const copy = material.clone();
      (copy as MeshStandardMaterial).vertexColors = true;
      painted.set(material, copy);
      return copy;
    };
    const take = (
      source: BufferGeometry,
      matrix: Matrix4,
      material: Material,
      instance: Color | null,
      cast: boolean,
      receive: boolean,
      thin: boolean,
    ): void => {
      const geometry = source.clone();
      geometry.applyMatrix4(relative.multiplyMatrices(toLocal, matrix));
      /* Merging needs one attribute layout: drop the index so boxes and planes agree. */
      const flat = geometry.index === null ? geometry : geometry.toNonIndexed();
      if (flat !== geometry) geometry.dispose();
      let used = material;
      let colour: Color | null = instance;
      if (folds(material)) {
        used = plainFor(material);
        colour = (instance ?? white).clone().multiply(material.color);
      } else if (instance !== null) {
        used = paint(material);
      }
      if (colour !== null) {
        const count = flat.getAttribute('position').count;
        /* The part's own vertex colours, where its material read them, are kept under the tint. */
        const own = material.vertexColors ? flat.getAttribute('color') : undefined;
        const data = new Float32Array(count * 3);
        for (let i = 0; i < count; i++) {
          each.copy(colour);
          if (own !== undefined) each.multiply(under.setRGB(own.getX(i), own.getY(i), own.getZ(i)));
          data.set([each.r, each.g, each.b], i * 3);
        }
        flat.setAttribute('color', new BufferAttribute(data, 3));
      }
      const pieces =
        cellAtMount.current === undefined
          ? new Map([['all', flat]])
          : byCell(flat, cellAtMount.current);
      for (const [strip, piece] of pieces) {
        /* Casters and non-casters apart, so the shadow pass draws only what casts. */
        const key = `${look(used)}|${String(cast)}|${String(thin)}|${strip}`;
        const entry = parts.get(key) ?? {
          material: used,
          geometries: [],
          cast: false,
          receive: false,
          strip,
          thin,
        };
        entry.geometries.push(uniform(piece, used.vertexColors));
        entry.cast ||= cast;
        entry.receive ||= receive;
        parts.set(key, entry);
      }
    };
    root.traverse((child) => {
      if (!(child instanceof Mesh)) return;
      if (!child.visible || flagged(child, root, 'live')) return;
      /* `instanceof Mesh` narrows to the untyped default; this is the shape every Mesh has. */
      const mesh = child as Mesh<BufferGeometry, Material | Material[]>;
      const material = mesh.material;
      if (Array.isArray(material)) return;
      const thin = flagged(child, root, 'thin');
      if (child instanceof InstancedMesh) {
        if (!instances) return;
        const coloured = child.instanceColor !== null;
        for (let i = 0; i < child.count; i++) {
          child.getMatrixAt(i, one);
          if (coloured) child.getColorAt(i, tint);
          take(
            mesh.geometry,
            one.premultiply(child.matrixWorld),
            material,
            coloured ? tint : null,
            child.castShadow,
            child.receiveShadow,
            thin,
          );
        }
      } else {
        take(
          mesh.geometry,
          child.matrixWorld,
          material,
          null,
          child.castShadow,
          child.receiveShadow,
          thin,
        );
      }
      child.visible = false;
    });
    const made: Batch[] = [];
    /* Each strip's casters, for its one shadow mesh: by side, as the shadow pass culls by it. */
    const casters = new Map<string, { side: Side; geometries: BufferGeometry[] }>();
    for (const entry of parts.values()) {
      const geometry = fuseGeometry(entry.geometries);
      made.push({
        material: entry.material,
        geometry,
        castShadow: entry.cast && !oneShadow,
        receiveShadow: entry.receive,
        layer: 0,
        thin: entry.thin,
      });
      if (!oneShadow || !entry.cast) continue;
      const side = entry.material.side === DoubleSide ? DoubleSide : FrontSide;
      const key = `${entry.strip}|${String(side)}`;
      const list = casters.get(key) ?? { side, geometries: [] };
      const outline = new BufferGeometry();
      outline.setAttribute('position', geometry.getAttribute('position'));
      list.geometries.push(outline);
      casters.set(key, list);
    }
    for (const { side, geometries } of casters.values()) {
      made.push({
        material: side === DoubleSide ? SHADOW_DOUBLE : SHADOW_FRONT,
        geometry: fuseGeometry(geometries),
        castShadow: true,
        receiveShadow: false,
        layer: SHADOW_ONLY_LAYER,
        thin: false,
      });
    }
    setBatches(made);
    return () => {
      for (const batch of made) batch.geometry.dispose();
      for (const copy of painted.values()) copy.dispose();
      for (const copy of plain.values()) copy.dispose();
    };
  }, []);

  /* Strips that share a look are one call listing the strips in view (`batchTiles`). */
  const drawn = useMemo(() => gathered(batches), [batches]);
  useReleased(drawn, (gone) => {
    for (const { mesh } of gone) if (mesh instanceof BatchedMesh) mesh.dispose();
  });
  const camera = useThree((state) => state.camera);
  useFrame(() => {
    if (thinFrom === undefined) return;
    for (const { mesh, strips } of drawn) {
      strips.forEach((strip, i) => {
        const sphere = strip.geometry.boundingSphere;
        if (!strip.thin || sphere === null) return;
        centre.copy(sphere.center).applyMatrix4(mesh.matrixWorld);
        const near = centre.distanceTo(camera.position) - sphere.radius < thinFrom;
        if (mesh instanceof BatchedMesh) mesh.setVisibleAt(i, near);
        else mesh.visible = near;
      });
    }
  });

  return (
    <>
      <group ref={source}>{children}</group>
      {drawn.map(({ mesh }) => (
        <primitive key={mesh.id} object={mesh} />
      ))}
    </>
  );
}
