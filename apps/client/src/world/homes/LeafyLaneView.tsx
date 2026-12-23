/**
 * A whole Leafy Modern lane, drawn: the ground (tarmac with its wear, stone
 * kerbs dropped at every drive, grass verges, paved crossings and
 * pavements), the homes, the trees casting dappled shade, the lamps, poles
 * and signs, the parked cars and the people.
 *
 * The look is the one the founder ruled on 15 December, "pick from the two
 * to do 3rd one": the duplex row's architecture on the leafy suburb's street.
 */

import { useEffect, useMemo } from 'react';
import { useThree } from '@react-three/fiber';
import { Mesh, Object3D, PlaneGeometry } from 'three';
import type { ClimateBand, LeafyLaneDef, WeatherId } from '@roomate/content';
import { lanePlanting, leafyLane } from '@roomate/world';
import { Planting } from '../landscape/Planting.tsx';
import { laneGround } from './laneGeometry.ts';
import { laneMaterials, streamLaneMaps } from './laneMaterials.ts';
import { LaneHomes } from './LaneHomes.tsx';
import { LaneFixtures } from './LaneFixtures.tsx';
import { LaneCars } from './LaneCars.tsx';
import { LaneFolk } from './LaneFolk.tsx';

/** How many lamps light the ground at night, unless a place asks for fewer: the nearest to where the viewer stands. */
const LIT_LAMPS = 8;

export interface LeafyLaneViewProps {
  readonly def: LeafyLaneDef;
  readonly band?: ClimateBand;
  readonly weather?: WeatherId;
  readonly night: number;
  readonly hour: number;
  /** Where the viewer is, for which lamps throw real light after dark. */
  readonly focus: { readonly x: number; readonly z: number };
  /** How many street lamps throw real light. */
  readonly lamps?: number;
  /** People and cars: off for a bare architecture shot. */
  readonly life?: boolean;
}

/**
 * A street lamp's light: a warm cone straight down that leaves a pool on the
 * pavement and the road, the way the leafy reference's lamps would at dusk,
 * not a glow that lights the whole street evenly.
 */
function LampPool({
  x,
  y,
  z,
  night,
  pool,
}: {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly night: number;
  readonly pool: LeafyLaneDef['lamps']['pool'];
}): React.JSX.Element {
  const target = useMemo(() => {
    const made = new Object3D();
    made.position.set(x, 0, z);
    made.updateMatrixWorld();
    return made;
  }, [x, z]);
  return (
    <spotLight
      position={[x, y, z]}
      target={target}
      color="#ffcf8a"
      intensity={pool.candela * night}
      angle={pool.angle}
      penumbra={0.65}
      distance={pool.reach}
      decay={2}
    />
  );
}

export function LeafyLaneView({
  def,
  band = 'temperate',
  weather = 'bright',
  night,
  hour,
  focus,
  lamps = LIT_LAMPS,
  life = true,
}: LeafyLaneViewProps): React.JSX.Element {
  const gl = useThree((state) => state.gl);
  const lane = useMemo(() => leafyLane(def), [def]);
  const ground = useMemo(() => laneGround(lane), [lane]);
  const materials = useMemo(() => laneMaterials(lane.x1 - lane.x0, def.seed), [lane, def.seed]);
  useEffect(() => void streamLaneMaps(gl, materials), [gl, materials]);

  const meshes = useMemo(() => {
    const out = [
      new Mesh(ground.road, materials.road),
      new Mesh(ground.wear, materials.wear),
      new Mesh(ground.kerbs, materials.kerb),
      new Mesh(ground.verges, materials.grass),
      new Mesh(ground.paving, materials.paving),
    ];
    /* Grass out past the gardens to the edge of the view, under everything. */
    const field = new Mesh(new PlaneGeometry(1400, 1400).rotateX(-Math.PI / 2), materials.field);
    field.position.y = -0.04;
    out.push(field);
    for (const mesh of out) mesh.receiveShadow = true;
    return out;
  }, [ground, materials]);
  useEffect(
    () => () => {
      for (const mesh of meshes) mesh.geometry.dispose();
    },
    [meshes],
  );

  /* Verge trees, every slot each home's lot leaves, and the belt of old trees behind the gardens. */
  const plants = useMemo(() => lanePlanting(lane, band), [lane, band]);

  const lit = useMemo(
    () =>
      [...lane.lamps]
        .sort(
          (a, b) =>
            Math.hypot(a.x - focus.x, a.z - focus.z) - Math.hypot(b.x - focus.x, b.z - focus.z),
        )
        .slice(0, lamps),
    [lane, lamps, focus.x, focus.z],
  );

  return (
    <group name="leafy-lane">
      {meshes.map((mesh) => (
        <primitive key={mesh.uuid} object={mesh} />
      ))}
      <LaneHomes homes={lane.homes} night={night} hour={hour} lawn={materials.grass} />
      <Planting plants={plants} weather={weather} castShadow />
      <LaneFixtures lane={lane} night={night} />
      {night > 0.2
        ? lit.map((lamp) => (
            <LampPool
              key={`${lamp.x}:${lamp.z}`}
              x={lamp.x}
              y={def.lamps.height - 0.35}
              z={lamp.z + (lamp.side < 0 ? 0.9 : -0.9)}
              night={night}
              pool={def.lamps.pool}
            />
          ))
        : null}
      {life ? <LaneCars lane={lane} hour={hour} /> : null}
      {life ? <LaneFolk lane={lane} /> : null}
    </group>
  );
}
