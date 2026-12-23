/**
 * A street of kit buildings, drawn.
 *
 * Every building in view is assembled at its level of detail by the pure
 * assembler in `@roomate/world`, baked into per-family buffers once, and
 * merged with every other building of the same family, so a whole street
 * costs one draw call per family (about fifteen) however many houses are
 * on it. Which tier a building is drawn at is decided from where the
 * viewer stands, a few times a second, with hysteresis so standing on a
 * boundary costs nothing; a building only re-merges when a tier changes.
 *
 * Tall buildings are not culled inside the city: they are the skyline.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import type { BufferGeometry } from 'three';
import { BUILDING_LOD, designHeight, type KitFamily, type KitTier } from '@roomate/content';
import {
  assembleBuilding,
  rectToWorld,
  type BuildingPlacement,
  type KitParts,
} from '@roomate/world';
import { stillCaster } from '../../../render/stillCasters.ts';
import { bakeParts, mergeFamily, type FamilyBuffers } from './geometry.ts';
import { kitMaterial, setKitTime } from './materials.ts';
import { useKitEnvironment } from './environment.ts';

interface BuildingSetProps {
  readonly placements: readonly BuildingPlacement[];
  /** Where the viewer stands, world metres. Read a few times a second. */
  readonly viewerRef: { readonly current: { readonly x: number; readonly z: number } };
  /** Parts drawn whatever the viewer does: the skyline band, for one. */
  readonly backdrop?: KitParts;
  /** How far up the night is, 0 to 1. */
  readonly night?: number;
  /** The sim hour. Each window keeps its own hours. */
  readonly hour?: number;
  /** Every building at one tier: for the harness's side-by-side shots. */
  readonly tier?: KitTier;
  /** Buildings held at a tier of their own, by id: one that is only ever a backdrop. */
  readonly held?: ReadonlyMap<string, KitTier>;
  /** The place keeps still shadows (`render/StillShadows.ts`), so these cost nothing between bakes. */
  readonly still?: boolean;
  /** Told how many buildings are drawn at each tier, when that changes. */
  readonly onPlan?: (plan: Readonly<Record<KitTier, number>>) => void;
}

/** Families that cast no shadow: light passes through, or they are the light. */
const NO_SHADOW: ReadonlySet<KitFamily> = new Set([
  'glass',
  'interior',
  'lamp',
  'water',
  'paint',
  'lawn',
]);

/** Seconds between tier decisions. */
const REPLAN = 0.25;

interface Placed {
  readonly placement: BuildingPlacement;
  readonly lot: { minX: number; maxX: number; minZ: number; maxZ: number };
  readonly tall: boolean;
}

/** Metres from a point to the nearest point of a rectangle. */
function distanceTo(lot: Placed['lot'], x: number, z: number): number {
  const dx = Math.max(lot.minX - x, 0, x - lot.maxX);
  const dz = Math.max(lot.minZ - z, 0, z - lot.maxZ);
  return Math.hypot(dx, dz);
}

const ORDER: readonly (KitTier | null)[] = ['near', 'mid', 'far', null];

/**
 * The tier a building is drawn at from here. A boundary moves away from the
 * tier the building already has by the hysteresis, so it has to be well
 * past one to change.
 */
function tierAt(distance: number, tall: boolean, last: KitTier | null): KitTier | null {
  const edges = [
    BUILDING_LOD.near,
    BUILDING_LOD.mid,
    tall ? BUILDING_LOD.cullSkyline : BUILDING_LOD.cullLow,
  ];
  const from = ORDER.indexOf(last);
  let index = 0;
  for (const [i, edge] of edges.entries()) {
    if (distance < edge + (i < from ? -BUILDING_LOD.hysteresis : BUILDING_LOD.hysteresis)) break;
    index = i + 1;
  }
  return ORDER[index] ?? null;
}

export function BuildingSet({
  placements,
  viewerRef,
  backdrop,
  night = 0,
  hour = 12,
  tier,
  held,
  still = false,
  onPlan,
}: BuildingSetProps): React.JSX.Element {
  useKitEnvironment(night);
  useEffect(() => setKitTime(night, hour), [night, hour]);

  const placed = useMemo<readonly Placed[]>(
    () =>
      placements.map((placement) => {
        const { design, x, z, facing } = placement;
        const lot = rectToWorld(
          { x0: -design.lot.width / 2, x1: design.lot.width / 2, z0: -design.lot.depth, z1: 0 },
          x,
          z,
          facing,
        );
        return { placement, lot, tall: designHeight(design) >= BUILDING_LOD.skylineHeight };
      }),
    [placements],
  );

  /* id -> tier. The ref is written each replan; the state copy only when a tier changes. */
  const tiers = useRef(new Map<string, KitTier | null>());
  const [plan, setPlan] = useState<ReadonlyMap<string, KitTier | null>>(() => new Map());
  const since = useRef(REPLAN);

  useFrame((_, delta) => {
    since.current += delta;
    if (since.current < REPLAN) return;
    since.current = 0;
    const { x, z } = viewerRef.current;
    let changed = false;
    for (const item of placed) {
      const last = tiers.current.get(item.placement.id) ?? null;
      const next =
        tier ?? held?.get(item.placement.id) ?? tierAt(distanceTo(item.lot, x, z), item.tall, last);
      if (next !== last || !tiers.current.has(item.placement.id)) {
        tiers.current.set(item.placement.id, next);
        changed = true;
      }
    }
    if (changed) setPlan(new Map(tiers.current));
  });

  /* A building at a tier is baked once and kept: walking back is free. */
  const baked = useRef(new Map<string, Map<KitFamily, FamilyBuffers>>());
  const backdropBaked = useMemo(
    () => (backdrop === undefined ? null : bakeParts(backdrop)),
    [backdrop],
  );

  const meshes = useMemo(() => {
    const byFamily = new Map<KitFamily, FamilyBuffers[]>();
    const add = (buffers: Map<KitFamily, FamilyBuffers>): void => {
      for (const [family, buffer] of buffers) {
        const list = byFamily.get(family) ?? [];
        list.push(buffer);
        byFamily.set(family, list);
      }
    };
    const counts: Record<KitTier, number> = { near: 0, mid: 0, far: 0 };
    for (const item of placed) {
      const at = plan.get(item.placement.id) ?? null;
      if (at === null) continue;
      counts[at] += 1;
      const key = `${item.placement.id}:${item.placement.design.id}:${at}`;
      let buffers = baked.current.get(key);
      if (buffers === undefined) {
        buffers = bakeParts(assembleBuilding(item.placement, at).parts);
        baked.current.set(key, buffers);
      }
      add(buffers);
    }
    if (backdropBaked !== null) add(backdropBaked);
    const out: { family: KitFamily; geometry: BufferGeometry }[] = [];
    for (const [family, list] of byFamily)
      out.push({ family, geometry: mergeFamily(family, list) });
    return { list: out, counts };
  }, [placed, plan, backdropBaked]);

  useEffect(() => onPlan?.(meshes.counts), [meshes, onPlan]);
  useEffect(
    () => () => {
      for (const mesh of meshes.list) mesh.geometry.dispose();
    },
    [meshes],
  );

  return (
    <group name="kit-buildings">
      {meshes.list.map(({ family, geometry }) => (
        <mesh
          key={family}
          ref={still ? stillCaster : null}
          name={`kit-${family}`}
          geometry={geometry}
          material={kitMaterial(family)}
          castShadow={!NO_SHADOW.has(family)}
          receiveShadow={family !== 'lamp' && family !== 'interior'}
          renderOrder={family === 'glass' || family === 'water' ? 2 : 0}
        />
      ))}
    </group>
  );
}
