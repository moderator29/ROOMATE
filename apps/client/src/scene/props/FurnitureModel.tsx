/**
 * One piece of real furniture, drawn from its approved model in place of the
 * code-built parts (`furnitureModelFor`).
 *
 * The object's box in the content is the truth: the model is measured once,
 * then fitted to the footprint and height (or, for a plant or a lamp, scaled
 * evenly to the height and centred), stood on the object's elevation and
 * turned with it. So collision, anchors and verbs are untouched, and moving
 * a sofa in the content moves the model with it. The model's materials take
 * part in the cutaway, like every painted prop. A fitted run (`unit`) is
 * drawn as modules side by side, each fitted to its share of the run.
 */

import { bedMounted } from '../sleptIn.ts';
import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  Box3,
  Color,
  Group,
  type Material,
  Mesh,
  MeshStandardMaterial,
  type Object3D,
  Vector3,
} from 'three';
import {
  REST,
  furnitureModelUrl,
  runOf,
  type FurnitureModel,
  type InteriorObjectDef,
} from '@roomate/content';
import { useAssetGLTF } from '../../perf/gltfLoaders.ts';
import { stillCaster } from '../../render/stillCasters.ts';
import { takeCutaway } from './materials.ts';
import { takeSeat } from '../seatDent.ts';
import { watchForeground } from '../camera/foregroundFade.ts';
import { hangsOnWall } from './wallMounts.ts';

const DEG = Math.PI / 180;

/** Every material of a model, made cutaway-aware once, however many copies are drawn. */
const prepared = new WeakSet<Object3D>();

/**
 * Only a piece taller than this joins the cutaway. A sofa or a chair cut by
 * the camera's tube showed its hollow inside as dark broken folds; anything
 * this low never hides the player anyway.
 */
const CUT_ABOVE = 1.2;

/** How bright a lamp model's glow burns: over one, so the post stack's bloom takes it. */
const GLOW_INTENSITY = 3;

function prepare(scene: Object3D, tall: boolean, soft: boolean, look: FurnitureModel): void {
  const { tint, glow } = look;
  if (prepared.has(scene)) return;
  prepared.add(scene);
  const by = tint === undefined ? null : new Color(tint);
  scene.traverse((child) => {
    if (!(child instanceof Mesh)) return;
    child.castShadow = true;
    child.receiveShadow = true;
    const material: Material | Material[] = (child as Mesh).material;
    const list = Array.isArray(material) ? material : [material];
    if (tall) for (const material of list) takeCutaway(material);
    if (soft) for (const material of list) takeSeat(material);
    for (const material of list) {
      if (!(material instanceof MeshStandardMaterial)) continue;
      if (by !== null) material.color.multiply(by);
      if (glow !== undefined) {
        material.emissive.set(glow);
        material.emissiveMap = material.map;
        material.emissiveIntensity = GLOW_INTENSITY;
      }
    }
  });
}

interface FurnitureModelProps {
  readonly object: InteriorObjectDef;
  readonly model: FurnitureModel;
  /** Fade up over this many seconds when it lands (late dressing); at once if left out. */
  readonly fadeSeconds?: number;
  /** Which level of detail: 0 is the full model, 1 about two fifths of it. */
  readonly level?: 0 | 1;
}

/**
 * This copy's own materials, so its fade touches no other piece drawn from
 * the same model. The cutaway hook is carried over by hand: a material's
 * clone does not copy `onBeforeCompile`.
 */
interface Faded {
  readonly material: Material;
  readonly opacity: number;
  readonly transparent: boolean;
}

function ownMaterials(root: Object3D): Faded[] {
  const own: Faded[] = [];
  root.traverse((child) => {
    if (!(child instanceof Mesh)) return;
    const mesh = child as Mesh;
    const swap = (material: Material): Material => {
      const copy = material.clone();
      copy.onBeforeCompile = material.onBeforeCompile.bind(material);
      copy.customProgramCacheKey = material.customProgramCacheKey.bind(material);
      own.push({ material: copy, opacity: material.opacity, transparent: material.transparent });
      return copy;
    };
    mesh.material = Array.isArray(mesh.material) ? mesh.material.map(swap) : swap(mesh.material);
  });
  return own;
}

export function FurnitureModelView({
  object,
  model,
  fadeSeconds,
  level = 0,
}: FurnitureModelProps): React.JSX.Element {
  const { scene } = useAssetGLTF(furnitureModelUrl(model.asset, level));
  const placed = useMemo(() => {
    prepare(scene, object.height > CUT_ABOVE, REST.seat.soft.includes(object.kind), model);
    const source = model.part === undefined ? scene : scene.getObjectByName(model.part);
    const copy = new Group();
    if (source !== undefined) copy.add(source.clone(true));
    /* In a home lit through its windows a lamp on the ceiling stands in no light to block. */
    if (level === 1 && object.kind === 'pendant-lamp') {
      copy.traverse((child) => {
        child.castShadow = false;
      });
    }
    copy.rotation.y = model.turn * DEG;
    copy.updateMatrixWorld(true);
    const box = new Box3().setFromObject(copy);
    const size = box.getSize(new Vector3());
    const centre = box.getCenter(new Vector3());
    const tall = model.stands ?? object.height;
    const fitTo = (x: number, z: number): Vector3 =>
      model.fit === 'box'
        ? new Vector3(
            x / Math.max(size.x, 1e-3),
            tall / Math.max(size.y, 1e-3),
            z / Math.max(size.z, 1e-3),
          )
        : new Vector3().setScalar(tall / Math.max(size.y, 1e-3));
    const at = (scale: Vector3, x: number): Tile => ({
      copy: copy.clone(true),
      scale,
      offset: new Vector3(x - centre.x * scale.x, -box.min.y * scale.y, -centre.z * scale.z),
    });
    if (model.unit === undefined) {
      return { turn: 0, tiles: [at(fitTo(object.width, object.depth), 0)] };
    }
    const run = runOf(object, model.unit);
    const along = run.long / run.count;
    const scale = fitTo(along, run.short);
    return {
      turn: run.alongZ ? -Math.PI / 2 : 0,
      tiles: Array.from({ length: run.count }, (_, i) =>
        at(scale, -run.long / 2 + along * (i + 0.5)),
      ),
    };
  }, [
    scene,
    model.part,
    model.turn,
    model.fit,
    model.stands,
    model.unit,
    model.tint,
    object.width,
    object.height,
    object.depth,
    object.kind,
    level,
  ]);

  const fading = useMemo(
    () =>
      fadeSeconds === undefined ? [] : placed.tiles.flatMap((tile) => ownMaterials(tile.copy)),
    [placed, fadeSeconds],
  );
  /* Furniture stands still, so the sun's shadow of it is kept between frames. */
  useEffect(() => {
    const releases: (() => void)[] = [];
    for (const { copy } of placed.tiles)
      copy.traverse((child) => {
        const release = child instanceof Mesh ? stillCaster(child as Mesh) : undefined;
        if (release !== undefined) releases.push(release);
      });
    return () => {
      for (const release of releases) release();
    };
  }, [placed]);

  const age = useRef(0);
  useEffect(() => {
    age.current = 0;
    for (const { material } of fading) {
      material.transparent = true;
      material.opacity = 0;
    }
    return () => {
      for (const { material } of fading) material.dispose();
    };
  }, [fading]);
  useFrame((_, delta) => {
    if (fadeSeconds === undefined || fading.length === 0 || age.current >= fadeSeconds) return;
    age.current = Math.min(fadeSeconds, age.current + delta);
    const k = age.current / fadeSeconds;
    const done = k >= 1;
    const eased = k * k * (3 - 2 * k);
    for (const { material, opacity, transparent } of fading) {
      material.opacity = opacity * eased;
      if (done) {
        material.transparent = transparent;
        material.needsUpdate = true;
      }
    }
  });

  /*
   * In the way of the low indoor camera the whole piece goes to a ghost, and
   * a piece on a faded wall goes with the wall (`camera/foregroundFade.ts`).
   * Its own materials are made only the first time it has to fade.
   */
  const root = useRef<Group>(null);
  const elevation = object.elevation ?? 0;
  const hung = hangsOnWall(object);
  useEffect(() => {
    let ghost: readonly (Faded & { readonly depth: boolean })[] | null = null;
    const stop = watchForeground(
      {
        id: object.id,
        x: object.x,
        z: object.z,
        reach: Math.hypot(object.width, object.depth) / 2,
        top: elevation + object.height,
        hung,
      },
      (opacity) => {
        if (ghost === null && opacity >= 1) return;
        ghost ??= (
          fading.length > 0 ? fading : placed.tiles.flatMap((tile) => ownMaterials(tile.copy))
        ).map((entry) => ({ ...entry, depth: entry.material.depthWrite }));
        for (const { material, opacity: whole, transparent, depth } of ghost) {
          material.opacity = whole * opacity;
          const blended = transparent || opacity < 0.995;
          /* A ghost writes no depth, or it would hide a raccoon drawn after it. */
          material.depthWrite = opacity >= 0.995 ? depth : false;
          if (material.transparent !== blended) {
            material.transparent = blended;
            material.needsUpdate = true;
          }
        }
        if (root.current !== null) root.current.visible = opacity > 0.02;
      },
    );
    return () => {
      stop();
      if (ghost !== null && fading.length === 0)
        for (const { material } of ghost) material.dispose();
    };
  }, [
    placed,
    fading,
    object.x,
    object.z,
    object.width,
    object.depth,
    object.height,
    elevation,
    hung,
  ]);

  /* A bed somebody got out of is still that bed when its model is mounted again. */
  useEffect(
    () => (root.current === null ? undefined : bedMounted(object.id, root.current)),
    [object.id, placed],
  );

  return (
    <group
      ref={root}
      name={object.id}
      position={[object.x, object.elevation ?? 0, object.z]}
      rotation={[0, object.rotation * DEG + placed.turn, 0]}
    >
      {placed.tiles.map((tile, i) => (
        <group key={i} position={tile.offset} scale={tile.scale}>
          <primitive object={tile.copy} />
        </group>
      ))}
    </group>
  );
}

/** One copy of the model, scaled and placed in the object's frame. */
interface Tile {
  readonly copy: Object3D;
  readonly scale: Vector3;
  readonly offset: Vector3;
}
