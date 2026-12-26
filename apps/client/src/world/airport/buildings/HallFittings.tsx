/**
 * The hall's finish, over the terminal plan's own furniture: a polished
 * terrazzo floor that gives back the sky and the lights, warm pools of
 * light under the ceiling, a queue channel of retractable belts into the
 * security gates and stacks of trays beside the scanner, charging posts at
 * the ends of the gate rows, a travelator along the pier walk, a glass lift,
 * and a run of lit shop and café fronts along the airside wall.
 *
 * Everything here stands clear of the plan's walking lines (`terminal.ts`):
 * the queue belts make a channel the player walks down, the travelator lies
 * beside the walkway inlay, and the lift and fronts stand against walls.
 */

import { useEffect, useMemo } from 'react';
import { MeshStandardMaterial, PlaneGeometry } from 'three';
import { useAnisotropy, usePbrSet } from '../../../render/foundation/hooks.ts';
import { wearPbr } from '../../../render/foundation/pbr.ts';
import { AIRPORT_HALL_LOOK, PBR_SETS, eveningShare } from '@roomate/content';
import { HALL_POOLS as POOLS } from './hallPools.ts';
import { Structure } from './structure.ts';
import { StructureMeshes } from './StructureMeshes.tsx';

/** The polished floor: the plan's hall plus the kit's strip east of it. */
const FLOOR = { x0: 0, x1: 50, z0: 14, z1: 34, y: 0.003 } as const;

function PolishedFloor(): React.JSX.Element {
  const maps = usePbrSet('terrazzo-white');
  const anisotropy = useAnisotropy();
  const geometry = useMemo(() => {
    const g = new PlaneGeometry(FLOOR.x1 - FLOOR.x0, FLOOR.z1 - FLOOR.z0);
    g.rotateX(-Math.PI / 2);
    g.translate((FLOOR.x0 + FLOOR.x1) / 2, FLOOR.y, (FLOOR.z0 + FLOOR.z1) / 2);
    return g;
  }, []);
  const material = useMemo(
    () =>
      new MeshStandardMaterial({
        color: '#efebe3',
        roughness: 0.22,
        envMapIntensity: 1.15,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      }),
    [],
  );
  useEffect(() => {
    if (maps === null) return;
    /* The scan's own tile is 2 m, which reads as boulders on a hall floor: tiled finer. */
    const finer = PBR_SETS['terrazzo-white'].tileMetres / AIRPORT_HALL_LOOK.floorTileM;
    wearPbr(material, 'terrazzo-white', maps, {
      metres: [(FLOOR.x1 - FLOOR.x0) * finer, (FLOOR.z1 - FLOOR.z0) * finer],
      anisotropy,
      normalScale: 0.35,
    });
    /* Polished: the scan's roughness, brought down to a wet-look sheen. */
    material.roughness = AIRPORT_HALL_LOOK.floorRoughness;
    material.metalness = 0;
  }, [maps, material, anisotropy]);
  useEffect(
    () => () => {
      geometry.dispose();
      material.map?.dispose();
      material.normalMap?.dispose();
      material.roughnessMap?.dispose();
      material.dispose();
    },
    [geometry, material],
  );
  return <mesh geometry={geometry} material={material} receiveShadow name="airport-hall-floor" />;
}

/** A retractable belt between two posts. */
function belt(s: Structure, x0: number, x1: number, z: number): void {
  for (let x = x0; x <= x1 + 0.01; x += (x1 - x0) / Math.max(1, Math.round((x1 - x0) / 2.2))) {
    s.cylinder('dark', [x, 0, z], 0.16, 0.18, 0.04, 14);
    s.cylinder('steel', [x, 0.04, z], 0.028, 0.028, 0.92, 8);
    s.cylinder('dark', [x, 0.94, z], 0.045, 0.045, 0.06, 10);
  }
  s.box('hivis', [(x0 + x1) / 2, 0.9, z], [x1 - x0, 0.05, 0.01]);
}

/** A travelator: a pair of moving walkways with glass balustrades and dark rails. */
function travelator(s: Structure, x0: number, x1: number, z: number): void {
  const mid = (x0 + x1) / 2;
  const len = x1 - x0;
  for (const side of [-0.7, 0.7]) {
    s.box('dark', [mid, 0.06, z + side], [len, 0.12, 1.2]);
    s.box('steel', [mid, 0.125, z + side], [len - 0.6, 0.01, 1.0]);
  }
  for (const side of [-1.35, 0, 1.35]) {
    s.box('steel', [mid, 0.18, z + side], [len + 0.8, 0.36, 0.14]);
    s.box('glass', [mid, 0.68, z + side], [len, 0.64, 0.03]);
    s.box('dark', [mid, 1.02, z + side], [len + 0.4, 0.06, 0.1]);
  }
  for (const end of [x0 - 0.6, x1 + 0.6]) s.box('steel', [end, 0.006, z], [1.2, 0.012, 2.6]);
}

/** A glass lift: shaft to the ceiling, a car inside, a lit call panel. */
function lift(s: Structure, x: number, z: number): void {
  const h = 4.4;
  s.box('glass', [x, h / 2, z], [1.9, h, 1.9]);
  for (const [dx, dz] of [
    [-0.95, -0.95],
    [0.95, -0.95],
    [-0.95, 0.95],
    [0.95, 0.95],
  ] as const) {
    s.box('steel', [x + dx, h / 2, z + dz], [0.08, h, 0.08]);
  }
  s.box('white', [x, 1.15, z], [1.6, 2.3, 1.6]);
  s.box('dark', [x - 0.96, 1.1, z], [0.04, 2.2, 1.1]);
  s.box('lit', [x - 0.98, 1.2, z + 0.75], [0.02, 0.2, 0.08]);
  s.box('steel', [x, 0.02, z], [2.1, 0.04, 2.1]);
}

/** A shop or café front against the airside's south wall, facing north. */
function front(s: Structure, x0: number, x1: number, lit: boolean): void {
  const z = 33.82;
  const mid = (x0 + x1) / 2;
  s.box('dark', [mid, 3.3, z], [x1 - x0, 0.7, 0.12]);
  s.box(lit ? 'lit' : 'hivis', [mid, 3.3, z - 0.07], [Math.min(3, x1 - x0 - 1), 0.28, 0.02]);
  s.box('steel', [mid, 2.92, z - 0.04], [x1 - x0, 0.06, 0.1]);
  for (const x of [x0, x1]) s.box('dark', [x, 1.8, z - 0.05], [0.18, 3.6, 0.16]);
}

function buildFittings(): Structure {
  const s = new Structure();
  /* The queue channel into the security gates. */
  belt(s, 12.2, 16.4, 18.7);
  belt(s, 12.2, 16.4, 21.3);
  /* Tray stacks at the head of the scanner belt, and a returned stack at its end. */
  for (const [x, n] of [
    [18.5, 9],
    [22.9, 5],
  ] as const) {
    s.box('steel', [x, 0.35, 17.3], [0.7, 0.7, 0.55]);
    for (let i = 0; i < n; i += 1) s.box('dark', [x, 0.73 + i * 0.045, 17.3], [0.62, 0.04, 0.44]);
  }
  /* Charging posts at both ends of every gate row pair. */
  for (const x of [26, 32.4, 33.8, 40.2]) {
    s.box('dark', [x, 0.4, 19.55], [0.26, 0.8, 0.26]);
    s.box('lit', [x, 0.7, 19.41], [0.16, 0.05, 0.02]);
    s.box('lit', [x, 0.7, 19.69], [0.16, 0.05, 0.02]);
  }
  /* The travelator along the pier walk, south of the inlay. */
  travelator(s, 27.5, 40.6, 26.5);
  /* The glass lift to the lounge, at the airside's east end. */
  lift(s, 42.9, 27.2);
  /* The shop and café fronts. */
  front(s, 19.6, 26.8, true);
  front(s, 27.2, 30.2, false);
  front(s, 30.6, 38.6, true);
  front(s, 39, 43.8, false);
  /* Pendant rings over the pools of light. */
  for (const [x, z] of POOLS) {
    s.cylinder('dark', [x, 3.8, z], 0.7, 0.7, 0.06, 24);
    s.cylinder('lit', [x, 3.76, z], 0.62, 0.62, 0.04, 24);
    s.cylinder('steel', [x, 3.86, z], 0.01, 0.01, 2.4, 4);
  }
  return s;
}

export function HallFittings({ hour }: { readonly hour: number }): React.JSX.Element {
  /* By night the hall is lit by its lamps, not by the sky. */
  const { poolIntensity, poolByNight } = AIRPORT_HALL_LOOK;
  const strength = poolIntensity * (1 + (poolByNight - 1) * eveningShare(hour));
  const parts = useMemo(() => buildFittings().build(), []);
  return (
    <group name="airport-hall-fittings">
      <PolishedFloor />
      <StructureMeshes parts={parts} name="airport-hall-fixtures" />
      {POOLS.map(([x, z]) => (
        <pointLight
          key={`${x}-${z}`}
          position={[x, 3.6, z]}
          color={AIRPORT_HALL_LOOK.poolColour}
          intensity={strength}
          distance={AIRPORT_HALL_LOOK.poolReachM}
          decay={2}
        />
      ))}
    </group>
  );
}
