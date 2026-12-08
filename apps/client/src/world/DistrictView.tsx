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
import { DISTRICT_LOD } from './lodTuning.ts';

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
}

export function DistrictView({
  layout,
  viewer,
  viewerRef,
  tuning = DISTRICT_LOD,
  night = 0,
  hour = 0,
  onPlan,
}: DistrictViewProps): React.JSX.Element {
  /*
   * The ground and everything standing on it that does not stream: the
   * carriageways, the paint, the pavements, and the street furniture built
   * from `sheet-05-road.png`. All of it goes up in the batches the district
   * already draws, so the furniture costs matrices and not draw calls.
   */
  const ground = useMemo(
    () => groupBy([...streetParts(layout), ...streetFurniture(layout)], batchKeyOf),
    [layout],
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

  const parts = useMemo(() => {
    const instances = planInstances(layout, plan);
    onPlan?.(
      plan,
      instances.length + streetParts(layout).length + streetFurniture(layout).length,
    );
    return groupBy(instances, batchKeyOf);
  }, [layout, plan, onPlan]);

  const draw = (groups: ReadonlyMap<string, readonly KitInstance[]>): React.JSX.Element[] =>
    [...groups.entries()].map(([batch, instances]) => (
      <InstancedParts
        key={batch}
        batch={batch as Batch}
        instances={instances}
        night={night}
        hour={hour}
      />
    ));

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow={false}>
        <planeGeometry
          args={[
            (layout.bounds.maxX - layout.bounds.minX) * 3,
            (layout.bounds.maxZ - layout.bounds.minZ) * 3,
          ]}
        />
        <meshLambertMaterial color={layout.def.palette.ground} />
      </mesh>
      {draw(ground)}
      {draw(parts)}
    </group>
  );
}
