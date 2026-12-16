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
import {
  SKYLINE_TOWERS,
  CLOCK,
  DEEP_END_FRONT,
  DEEP_END_LOT,
  DISTRICT_ROAD_LIGHT,
  DISTRICT_SURROUND,
  SURFACE_DETAIL,
} from '@roomate/content';
import {
  blockGround,
  groupBy,
  lightPools,
  planDistrict,
  planInstances,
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
import { districtRoadNetwork } from './road/districtNetwork.ts';
import { layoutRoads } from './road/layout.ts';
import { fixtureParts } from './road/RoadFixtures.tsx';
import { RoadKit, useRoadLights, type RoadLight } from './road/RoadKit.tsx';
import { signalPoles } from './road/signalPoles.ts';
import { streetPieces } from './road/furnish.ts';
import { StreetFurniture } from './road/StreetFurniture.tsx';
import { roadLightsOf } from './road/Streetlights.tsx';
import { streetlightSpots } from './road/streetlights.ts';
import { StreetMotion, stallVents } from './life/StreetMotion.tsx';
import { signalBodyParts, TrafficSignals } from './road/TrafficSignals.tsx';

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
  /** 0 dry to 1 soaked: the road kit's surfaces, from the weather. */
  readonly wetness?: number;
  /** Cold or wet: the market stalls steam (`StreetMotion`). */
  readonly cold?: boolean;
  /**
   * Signal seconds now, read every frame (`signalSeconds` of the street's
   * own running clock), so the heads change on the second the cars do.
   * Left out, the heads read `hour`, which a scene may only update every
   * few minutes of sim time.
   */
  readonly signalClockRef?: { readonly current: number };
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
  wetness = 0,
  cold = false,
  signalClockRef,
}: DistrictViewProps): React.JSX.Element {
  /*
   * The ground and everything standing on it that does not stream: the
   * carriageways, the paint, the pavements, the street furniture built from
   * `sheet-05-road.png`, and whatever kit the scene handed in. All of it
   * goes up in the batches the district already draws, so the furniture
   * costs matrices and not draw calls.
   */
  const fixed = useMemo(() => [...blockGround(layout), ...(extra ?? [])], [layout, extra]);

  /*
   * The streets themselves: the road kit (ROADS.md §12) draws carriageways,
   * kerbs, footways, crossings, paint, drains and the signals from the
   * district's own grid. The lamps and lit shopfronts light its surface.
   */
  const roads = useMemo(() => layoutRoads(districtRoadNetwork(layout)), [layout]);
  const poles = useMemo(() => signalPoles(roads), [roads]);
  const bodies = useMemo(
    () => [...signalBodyParts(poles), ...fixtureParts(roads.fixtures)],
    [poles, roads],
  );
  /* Doors are kept clear on the furniture line. */
  const doors = useMemo(
    () =>
      layout.buildings.flatMap((b) => {
        const door = { x: b.entrance.x, z: b.entrance.z };
        if (b.id !== DEEP_END_LOT) return [door];
        /*
         * The Deep End's steps are wider than a door and its rope runs along
         * the kerb line: clear the kerb from the canopy's far side to the
         * rope's end, a door's width at a time (each clears 1.5 m either way).
         */
        const f = (b.facing * Math.PI) / 2;
        const along = { x: Math.cos(f), z: -Math.sin(f) };
        const r = DEEP_END_FRONT.rope;
        const out = [];
        for (
          let k = -DEEP_END_FRONT.canopy.widthM / 2;
          k <= r.fromM + (r.posts - 1) * r.pitchM + 1;
          k += 2.5
        )
          out.push({ x: door.x + along.x * k, z: door.z + along.z * k });
        return out;
      }),
    [layout],
  );
  const lamps = useMemo(() => streetlightSpots(roads, doors), [roads, doors]);
  const pieces = useMemo(() => streetPieces(roads, doors), [roads, doors]);
  const lampLights = useMemo(() => roadLightsOf(lamps), [lamps]);
  const vents = useMemo(() => stallVents(layout, extra), [layout, extra]);
  /* Lit shopfronts throw their own pools on the footway. */
  const pools = useMemo(
    (): readonly RoadLight[] =>
      lightPools(layout, DISTRICT_ROAD_LIGHT.radius)
        .filter((pool) => pool.id.startsWith('front-'))
        .map((pool) => ({
          x: pool.x,
          y: DISTRICT_ROAD_LIGHT.height,
          z: pool.z,
          colour: DISTRICT_ROAD_LIGHT.colour,
          intensity: DISTRICT_ROAD_LIGHT.intensity * pool.strength,
          range: pool.radius * 2.2,
          coneCos: 0.05,
        })),
    [layout],
  );
  const signalLights = useRef<readonly RoadLight[]>([]);
  useRoadLights(() => [
    ...lampLights.map((l) => ({ ...l, intensity: l.intensity * night })),
    ...pools.map((p) => ({ ...p, intensity: p.intensity * night })),
    ...signalLights.current,
  ]);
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
    /* Out past the skyline's last tower, so the far city stands on ground. */
    const margin = SKYLINE_TOWERS.outer * 2 + SKYLINE_TOWERS.maxWidth * 2;
    const width = layout.bounds.maxX - layout.bounds.minX + margin;
    const depth = layout.bounds.maxZ - layout.bounds.minZ + margin;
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
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
        <planeGeometry args={[ground.width, ground.depth]} />
        <meshStandardMaterial color={ground.colour} map={ground.map} roughness={0.95} />
      </mesh>
      <RoadKit layout={roads} wetness={wetness} />
      <StreetFurniture pieces={pieces} lamps={lamps} on={night} extra={bodies} />
      <TrafficSignals
        poles={poles}
        seconds={() => signalClockRef?.current ?? hour * CLOCK.secondsPerSimHour}
        lightsOut={signalLights}
      />
      <StreetMotion vents={vents} lamps={lamps} cold={cold} />
      {draw(parts)}
    </group>
  );
}
