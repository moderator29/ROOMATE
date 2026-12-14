/**
 * A district, drawn.
 *
 * Everything here is a pure function of the layout and of where the viewer
 * stands: the streaming plan decides which blocks are in memory and at what
 * detail, the kit turns those into boxes, and the boxes go up as instanced
 * meshes. Nothing is authored, nothing is downloaded, and the cost of a
 * bigger district is a longer array rather than more draw calls.
 */

import { useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Color } from 'three';
import { DISTRICT_SURROUND, SURFACE_DETAIL } from '@roomate/content';
import {
  groupBy,
  planDistrict,
  planInstances,
  streetFurniture,
  streetParts,
  type DistrictLayout,
  type DistrictPlan,
  type KitInstance,
  type LodTuning,
} from '@roomate/world';
import { batchKeyOf, InstancedParts } from './InstancedParts.tsx';
import { type Batch } from './districtMaterials.ts';
import { tiledDetailMap } from './detailMap.ts';
import { DISTRICT_LOD, DISTRICT_TILE_M } from './lodTuning.ts';
import { batchOfTileKey, tileKey } from '../perf/tiles.ts';

interface DistrictViewProps {
  readonly layout: DistrictLayout;
  /** Where the player is standing, in district metres. */
  readonly viewer: { readonly x: number; readonly z: number };
  /** A moving viewer, read each frame. Wins over `viewer`. */
  readonly viewerRef?: { readonly current: { readonly x: number; readonly z: number } };
  readonly tuning?: LodTuning;
  /** How far up the night is, 0 to 1. Lit windows and signs read it. */
  readonly night?: number;
  /** The sim hour. A pane keeps its own hours within the night. */
  readonly hour?: number;
  /** Called whenever the plan changes, for the measurement overlay. */
  readonly onPlan?: (plan: DistrictPlan, instances: number) => void;
  /**
   * Kit the scene around the district wants drawn in the district's own
   * batches: the market's stalls, the pavement counters and whoever is
   * standing behind them. They are the same shapes in the same materials,
   * and a second instanced mesh for them is a second draw call for nothing.
   */
  readonly extra?: readonly KitInstance[];
}

export function DistrictView({
  layout,
  viewer,
  viewerRef,
  tuning = DISTRICT_LOD,
  night = 0,
  hour = 0,
  onPlan,
  extra,
}: DistrictViewProps): React.JSX.Element {
  /*
   * The ground and everything standing on it that does not stream: the
   * carriageways, the paint, the pavements, the street furniture built from
   * `sheet-05-road.png`, and whatever kit the scene handed in. All of it
   * goes up in the batches the district already draws, so the furniture
   * costs matrices and not draw calls.
   */
  const fixed = useMemo(
    () => [...streetParts(layout), ...streetFurniture(layout), ...(extra ?? [])],
    [layout, extra],
  );
  const [plan, setPlan] = useState<DistrictPlan>(() => planDistrict(layout, viewer, tuning));
  const planRef = useRef(plan);

  /*
   * The plan is recomputed every frame — it is a distance per block and
   * nothing more — but the instance lists are rebuilt only when a block
   * actually changes tier. That is the difference between a street that
   * streams and a street that stalls.
   */
  useFrame(() => {
    const at = viewerRef?.current ?? viewer;
    const next = planDistrict(layout, at, tuning, planRef.current);
    if (!next.changed) return;
    planRef.current = next;
    setPlan(next);
  });

  /*
   * The ground and the streamed blocks go into the *same* batches.
   *
   * They were two `groupBy` calls and so two sets of instanced meshes, and
   * a shape the ground and the buildings share — the chamfered chunk, the
   * blob, the hipped roof, the lit pane — was drawn twice over for no
   * reason. One map is three fewer draw calls by day and four at night, and
   * the only cost is that a block changing tier rewrites the ground's
   * matrices along with its own, which happens when a tier changes and not
   * per frame.
   */
  const parts = useMemo(() => {
    const instances = planInstances(layout, plan);
    onPlan?.(plan, instances.length + fixed.length);
    /*
     * By batch and by tile (`perf/tiles.ts`): each tile is its own mesh with
     * its own bounding sphere, so the tiles out of view are not drawn.
     */
    return groupBy([...fixed, ...instances], (instance) =>
      tileKey(batchKeyOf(instance), instance.x, instance.z, DISTRICT_TILE_M),
    );
  }, [layout, plan, onPlan, fixed]);

  /*
   * The land past the district's own kerbs: one plane, grained and taken a
   * notch down from the pavement's own colour, so there is a horizon under
   * the sky rather than a slab the same colour as it. `DISTRICT_SURROUND`
   * in `packages/content` holds both numbers.
   */
  const ground = useMemo(() => {
    const width = (layout.bounds.maxX - layout.bounds.minX) * 3;
    const depth = (layout.bounds.maxZ - layout.bounds.minZ) * 3;
    const across = Math.max(width, depth);
    return {
      width,
      depth,
      colour: new Color(layout.def.palette.ground).multiplyScalar(DISTRICT_SURROUND.shade),
      map: tiledDetailMap(
        Math.min(DISTRICT_SURROUND.maxTiles, across * SURFACE_DETAIL.tilesPerMetre),
      ),
    };
  }, [layout]);

  const draw = (groups: ReadonlyMap<string, readonly KitInstance[]>): React.JSX.Element[] =>
    [...groups.entries()].map(([key, instances]) => (
      <InstancedParts
        key={key}
        batch={batchOfTileKey(key) as Batch}
        instances={instances}
        night={night}
        hour={hour}
      />
    ));

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow={false}>
        <planeGeometry args={[ground.width, ground.depth]} />
        <meshLambertMaterial color={ground.colour} map={ground.map} />
      </mesh>
      {draw(parts)}
    </group>
  );
}
