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
  seatLine,
  runOf,
  type FurnitureModel,
  type InteriorObjectDef,
} from '@roomate/content';
import { useAssetGLTF } from '../../perf/gltfLoaders.ts';
import { standsInRoom } from '../../render/behindWalls.ts';
import { stillCaster } from '../../render/stillCasters.ts';
import { WHITE, joinHouse } from './houseFamily.ts';
import { lightShade } from './litShades.ts';
import { takeSeat } from '../seatDent.ts';
import { rungOf } from './chairRung.ts';
import { moveSeat } from './moveSeat.ts';
import { pieceIsHere } from './piecesHere.ts';

const DEG = Math.PI / 180;

/** Every model whose materials have been seen to, once, however many copies are drawn. */
const prepared = new WeakSet<Object3D>();

/** How bright a lamp model's glow burns: over one, so the post stack's bloom takes it. */
const GLOW_INTENSITY = 3;

function prepare(scene: Object3D, object: InteriorObjectDef, look: FurnitureModel): void {
  const soft = REST.seat.soft.includes(object.kind);
  const worn = new Set<Material>();
  const { tint, glow, roughness } = look;
  if (prepared.has(scene)) return;
  prepared.add(scene);
  joinHouse(scene);
  const by = tint === undefined ? null : new Color(tint);
  scene.traverse((child) => {
    if (!(child instanceof Mesh)) return;
    child.castShadow = true;
    child.receiveShadow = true;
    const material: Material | Material[] = (child as Mesh).material;
    const list = Array.isArray(material) ? material : [material];
    for (const material of list) worn.add(material);
    if (soft) for (const material of list) takeSeat(material);
    for (const material of list) {
      if (!(material instanceof MeshStandardMaterial)) continue;
      if (by !== null) material.color.multiply(by);
      if (roughness !== undefined) {
        material.roughnessMap = WHITE;
        material.roughness = roughness;
      }
      if (glow !== undefined) {
        material.emissive.set(glow);
        material.emissiveMap = material.map;
        material.emissiveIntensity = GLOW_INTENSITY;
      }
    }
  });
  if (glow === undefined) lightShade(object.kind, [...worn]);
}

interface FurnitureModelProps {
  readonly object: InteriorObjectDef;
  readonly model: FurnitureModel;
  /** Which level of detail: 0 is the full model, 1 about two fifths of it. */
  readonly level?: 0 | 1;
}

export function FurnitureModelView({
  object,
  model,
  level = 0,
}: FurnitureModelProps): React.JSX.Element {
  const { scene } = useAssetGLTF(furnitureModelUrl(model.asset, level));
  const placed = useMemo(() => {
    prepare(scene, object, model);
    const source = model.part === undefined ? scene : scene.getObjectByName(model.part);
    const copy = new Group();
    if (source !== undefined) copy.add(source.clone(true));
    if (blocksNothing(object.kind, level)) {
      copy.traverse((child) => {
        child.castShadow = false;
      });
    }
    copy.rotation.y = model.turn * DEG;
    copy.updateMatrixWorld(true);
    const box = new Box3().setFromObject(copy);
    const line = seatLine(object, model);
    if (line !== null) moveSeat(copy, box, line, rungOf(object, model, line.to));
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
    model.frontLegs,
    model.tint,
    object.width,
    object.height,
    object.depth,
    object.kind,
    object.restAt,
    level,
  ]);

  /* Furniture stands still, so the sun's shadow of it is kept between frames. */
  useEffect(() => {
    const releases: (() => void)[] = [];
    for (const { copy } of placed.tiles)
      copy.traverse((child) => {
        if (!(child instanceof Mesh)) return;
        const release = stillCaster(child as Mesh);
        if (release !== undefined) releases.push(release);
        releases.push(standsInRoom(child as Mesh, object.room));
      });
    return () => {
      for (const release of releases) release();
    };
  }, [placed, object.room]);

  const root = useRef<Group>(null);
  useEffect(() => pieceIsHere(object.id), [object.id, placed]);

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

/**
 * The sun is let in through the ceiling, so what is fixed to one stands in no
 * light to block. A downlight's housing left a round stain on the sofa, the
 * door and the picture at noon; a pendant hangs low enough for its shade to
 * be its own, but not in a home lit through its windows alone.
 */
export const blocksNothing = (kind: InteriorObjectDef['kind'], level: 0 | 1): boolean =>
  kind === 'ceiling-light' || (level === 1 && kind === 'pendant-lamp');

/** One copy of the model, scaled and placed in the object's frame. */
interface Tile {
  readonly copy: Object3D;
  readonly scale: Vector3;
  readonly offset: Vector3;
}
