/**
 * Planting, drawn: every plant the placement rules hand it, in four draw
 * calls whatever the species mix.
 *
 * 1. **Near and mid plants: one `BatchedMesh`.** Every species' near and
 *    mid geometry lives in one batch with one material (the foliage atlas,
 *    `windMaterial.ts`), so a street of planes, pines, palms, hedges and
 *    grasses is one multi-draw. A plant changes tier by changing which of
 *    its species' two geometries its instance points at.
 * 2. **Far trees: one instanced mesh of baked cards** (`impostors.ts`).
 * 3. **Contact shadows:** a soft dark disc under every plant, one instanced
 *    quad. The street draws without a shadow map, and a tree without one
 *    stands on the paving like a sticker.
 * 4. **Containers:** tree pits, planters and pots, one instanced box.
 *
 * Tiers are worked out from the camera, and only when it has moved a couple
 * of metres: a walk costs a few hundred distance checks now and then, never
 * a rebuild per frame. The wind is set from the weather and eased, so a
 * shower arriving makes the trees pick up rather than snap.
 */

import { useLayoutEffect, useMemo, useRef } from 'react';
import { useReleased } from './useReleased.ts';
import { useFrame, useThree } from '@react-three/fiber';
import {
  BatchedMesh,
  BoxGeometry,
  Color,
  DataTexture,
  DoubleSide,
  type InstancedBufferAttribute,
  InstancedMesh,
  LinearFilter,
  Matrix4,
  MeshBasicMaterial,
  MeshDepthMaterial,
  MeshLambertMaterial,
  PlaneGeometry,
  RGBADepthPacking,
  RGBAFormat,
  UnsignedByteType,
  Vector3,
} from 'three';
import {
  WIND_BY_WEATHER,
  isLinear,
  speciesOf,
  type SpeciesId,
  type WeatherId,
} from '@roomate/content';
import type { PlantRecord } from '@roomate/world';
import { foliageAtlas } from './foliageAtlas.ts';
import { builtSpecies } from './plantShapes.ts';
import { hasImpostor, impostorAtlas, impostorCards } from './impostors.ts';
import { plantBaseY, plantMatrix, plantTint, tierAt, type PlantTier } from './plantMatrix.ts';
import { PLANT_WIND, plantMaterial } from './windMaterial.ts';

export interface PlantingProps {
  readonly plants: readonly PlantRecord[];
  /** Today's weather; sets how hard the wind blows. */
  readonly weather?: WeatherId;
  /** Or the wind itself, 0 to 1, when the scene knows it (Lane 2's weather). */
  readonly wind?: number;
  /** Radians: the way the wind blows across the ground. */
  readonly windBearing?: number;
  /**
   * Cast real shadows through the leaves: the dappled shade under a street
   * of mature trees (the leafy suburb reference). Needs the scene's sun to
   * cast; the soft ground discs give way to it. Off by default.
   */
  readonly castShadow?: boolean;
  /** Winter: the broadleaf trees stand bare, with snow along their limbs. */
  readonly winter?: boolean;
}

/** Re-tier only after the camera has moved this far. */
const RETIER_METRES = 2;

/** A soft round shadow, dark in the middle and gone at the rim. */
function shadowTexture(): DataTexture {
  const size = 64;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const d = Math.hypot(x + 0.5 - size / 2, y + 0.5 - size / 2) / (size / 2);
      const a = Math.max(0, 1 - d);
      const i = (y * size + x) * 4;
      data[i] = 0;
      data[i + 1] = 0;
      data[i + 2] = 0;
      data[i + 3] = Math.round(255 * a * a * (3 - 2 * a));
    }
  }
  const texture = new DataTexture(data, size, size, RGBAFormat, UnsignedByteType);
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

const CONTAINER_COLOUR = {
  pit: '#3f372f',
  planter: '#b8b2a5',
  pot: '#9c6a4e',
} as const;

interface Slot {
  readonly record: PlantRecord;
  readonly species: SpeciesId;
  readonly instance: number;
  readonly near: number;
  readonly mid: number;
  tier: PlantTier;
}

export function Planting({
  plants,
  weather = 'bright',
  wind,
  windBearing = 0.65,
  castShadow = false,
  winter = false,
}: PlantingProps): React.JSX.Element | null {
  const gl = useThree((state) => state.gl);

  const species = useMemo(
    () => [...new Set(plants.map((plant) => plant.species))].sort(),
    [plants],
  );

  /* The batch: every species' two geometries, one instance per plant. */
  const batch = useMemo(() => {
    let vertices = 0;
    let indices = 0;
    for (const id of species) {
      const built = builtSpecies(id, winter);
      for (const g of [built.near, built.mid]) {
        vertices += g.getAttribute('position').count;
        indices += g.getIndex()?.count ?? 0;
      }
    }
    const mesh = new BatchedMesh(
      Math.max(1, plants.length),
      Math.max(3, vertices),
      Math.max(3, indices),
      plantMaterial(foliageAtlas()),
    );
    const ids = new Map<SpeciesId, { near: number; mid: number }>();
    for (const id of species) {
      const built = builtSpecies(id, winter);
      ids.set(id, { near: mesh.addGeometry(built.near), mid: mesh.addGeometry(built.mid) });
    }
    const matrix = new Matrix4();
    const colour = new Color();
    const slots: Slot[] = [];
    for (const record of plants) {
      const pair = ids.get(record.species);
      if (pair === undefined) continue;
      const instance = mesh.addInstance(pair.mid);
      mesh.setMatrixAt(instance, plantMatrix(record, builtSpecies(record.species, winter), matrix));
      mesh.setColorAt(instance, plantTint(record, colour));
      mesh.setVisibleAt(instance, false);
      slots.push({
        record,
        species: record.species,
        instance,
        near: pair.near,
        mid: pair.mid,
        tier: 'hidden',
      });
    }
    /* The batch sorts nothing: alpha-tested leaves write depth like any
       opaque surface, and sorting a few hundred plants is time for nothing. */
    mesh.sortObjects = false;
    mesh.frustumCulled = false;
    if (castShadow) {
      /* The leaf cards cut out of the shadow as they are cut out of the picture. */
      mesh.castShadow = true;
      mesh.customDepthMaterial = new MeshDepthMaterial({
        depthPacking: RGBADepthPacking,
        map: foliageAtlas(),
        alphaTest: 0.42,
        side: DoubleSide,
      });
    }
    return { mesh, slots };
  }, [plants, species, castShadow, winter]);

  /* The far cards: one per tree, filled per re-tier. */
  const far = useMemo(() => {
    const trees = plants.filter((plant) => hasImpostor(plant.species));
    const atlas = impostorAtlas(gl, species, winter);
    const geometry = impostorCards(Math.max(1, trees.length));
    const mesh = new InstancedMesh(geometry, atlas.material, Math.max(1, trees.length));
    mesh.count = 0;
    mesh.frustumCulled = false;
    return {
      mesh,
      atlas,
      cellAttribute: geometry.getAttribute('aCell') as InstancedBufferAttribute,
    };
  }, [gl, plants, species, winter]);

  /* Shadows and containers never change tier: written once. */
  const ground = useMemo(() => {
    const disc = new InstancedMesh(
      new PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
      new MeshBasicMaterial({
        map: shadowTexture(),
        color: '#1d241a',
        transparent: true,
        opacity: 0.5,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      }),
      Math.max(1, plants.length),
    );
    const containers = plants.filter(
      (plant) => plant.container !== undefined || plant.planterBox !== undefined,
    );
    const boxes = new InstancedMesh(
      new BoxGeometry(1, 1, 1).translate(0, 0.5, 0),
      new MeshLambertMaterial(),
      Math.max(1, containers.length),
    );
    const m = new Matrix4();
    const at = new Vector3();
    const size = new Vector3();
    let shadows = 0;
    for (const plant of plants) {
      const def = speciesOf(plant.species);
      const linear = isLinear(def.form);
      const tree = hasImpostor(plant.species);
      const reach = tree ? plant.spread * 0.62 : plant.spread * 1.15;
      at.set(plant.x, plantBaseY(plant) + 0.025, plant.z);
      if (linear) {
        size.set((plant.length ?? 1) + 0.5, 1, plant.spread + 0.6);
        m.makeRotationY(plant.rotationY).scale(size).setPosition(at);
      } else {
        m.makeScale(reach, 1, reach).setPosition(at);
      }
      disc.setMatrixAt(shadows, m);
      shadows += 1;
    }
    disc.count = shadows;
    const colour = new Color();
    containers.forEach((plant, i) => {
      const shared = plant.planterBox;
      if (shared !== undefined) {
        /* A long planter, drawn once for every plant standing in it. */
        m.makeScale(shared.width, plant.soil ?? 0.6, shared.depth).setPosition(
          at.set(shared.x, plant.y, shared.z),
        );
        boxes.setMatrixAt(i, m);
        boxes.setColorAt(i, colour.set(CONTAINER_COLOUR.planter));
        return;
      }
      const kind = plant.container ?? 'pit';
      const width = kind === 'pit' ? 1.3 : Math.min(1.6, Math.max(0.6, plant.spread * 0.55));
      const height = kind === 'pit' ? 0.05 : (plant.soil ?? 0.5);
      m.makeRotationY(plant.rotationY)
        .scale(size.set(width, height, width))
        .setPosition(at.set(plant.x, plant.y, plant.z));
      boxes.setMatrixAt(i, m);
      boxes.setColorAt(i, colour.set(CONTAINER_COLOUR[kind]));
    });
    boxes.count = containers.length;
    disc.frustumCulled = false;
    boxes.frustumCulled = false;
    return { disc, boxes };
  }, [plants]);

  useReleased(batch, (gone) => {
    gone.mesh.dispose();
    gone.mesh.customDepthMaterial?.dispose();
  });
  useReleased(far, (gone) => {
    gone.mesh.geometry.dispose();
  });
  useReleased(ground, (gone) => {
    gone.disc.geometry.dispose();
    gone.disc.material.dispose();
    gone.boxes.geometry.dispose();
    gone.boxes.material.dispose();
  });

  const lastAt = useRef<{ x: number; z: number } | null>(null);
  const scratch = useMemo(
    () => ({ matrix: new Matrix4(), colour: new Color(), frame: new Vector3() }),
    [],
  );

  /* Force a re-tier whenever the plant list changes. */
  useLayoutEffect(() => {
    lastAt.current = null;
  }, [batch, far]);

  useFrame((state, delta) => {
    PLANT_WIND.uTime.value = state.clock.elapsedTime;
    const target = wind ?? WIND_BY_WEATHER[weather];
    PLANT_WIND.uWind.value += (target - PLANT_WIND.uWind.value) * Math.min(1, delta * 0.5);
    PLANT_WIND.uDir.value[0] = Math.sin(windBearing);
    PLANT_WIND.uDir.value[1] = Math.cos(windBearing);

    const eye = state.camera.position;
    const last = lastAt.current;
    if (last !== null && Math.hypot(eye.x - last.x, eye.z - last.z) < RETIER_METRES) return;
    lastAt.current = { x: eye.x, z: eye.z };

    let farCount = 0;
    for (const slot of batch.slots) {
      const def = speciesOf(slot.species);
      const distance = Math.hypot(slot.record.x - eye.x, slot.record.z - eye.z);
      let tier = tierAt(distance, def.lod);
      /* Hedges, shrubs and grasses have no card: their mid shape carries
         them out to their last distance. */
      if (tier === 'far' && !hasImpostor(slot.species)) tier = 'mid';
      if (tier !== slot.tier) {
        if (tier === 'near' || tier === 'mid') {
          batch.mesh.setGeometryIdAt(slot.instance, tier === 'near' ? slot.near : slot.mid);
          batch.mesh.setVisibleAt(slot.instance, true);
        } else {
          batch.mesh.setVisibleAt(slot.instance, false);
        }
        slot.tier = tier;
      }
      if (tier === 'far') {
        const cell = far.atlas.cells.get(slot.species);
        if (cell === undefined) continue;
        const built = builtSpecies(slot.species, winter);
        plantMatrix(slot.record, built, scratch.matrix);
        /* The card is a unit square: scale it to the photograph's frame. */
        scratch.matrix.scale(scratch.frame.setScalar(cell.frame));
        far.mesh.setMatrixAt(farCount, scratch.matrix);
        far.mesh.setColorAt(farCount, plantTint(slot.record, scratch.colour));
        far.cellAttribute.setXYZW(farCount, cell.cell[0], cell.cell[1], cell.cell[2], cell.cell[3]);
        farCount += 1;
      }
    }
    far.mesh.count = farCount;
    far.mesh.instanceMatrix.needsUpdate = true;
    if (far.mesh.instanceColor !== null) far.mesh.instanceColor.needsUpdate = true;
    far.cellAttribute.needsUpdate = true;
  });

  if (plants.length === 0) return null;
  return (
    <group>
      {castShadow ? null : <primitive object={ground.disc} />}
      <primitive object={ground.boxes} />
      <primitive object={batch.mesh} />
      <primitive object={far.mesh} />
    </group>
  );
}
