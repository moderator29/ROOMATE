/**
 * What moves at The Green: the tubs and who is in them, the ducks, the
 * people out walking round the water and everyone sitting beside it.
 */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  BatchedMesh,
  type BufferGeometry,
  Color,
  DoubleSide,
  InstancedMesh,
  Matrix4,
  MeshLambertMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Euler,
  Quaternion,
  Vector3,
} from 'three';
import { greenPoint, GREEN_PATROL, GREEN_PLAN, GREEN_TUBS, type TubPaint } from '@roomate/content';
import type { CrowdPerson } from '@roomate/sim';
import { hash2 } from '../districts/noise.ts';
import { placePeople, type PersonSpot } from '../districts/people.ts';
import { Crowd } from '../life/Crowd.tsx';
import {
  DUCK_COUNT,
  ducksAt,
  floorAt,
  greenPeople,
  groundAt,
  onLoop,
  patrolAt,
  tubAt,
  WALKERS,
} from './greenPlan.ts';
import { duckGeometry, tubGeometry, TUB_DRAUGHT, TUB_SEAT } from './parkPieces.ts';
import { reflect } from './GreenWater.tsx';

type Moving = { -readonly [K in keyof CrowdPerson]: CrowdPerson[K] };

const LEVEL = GREEN_PLAN.water.level;

/** Leaves coming down off the oak over the walk: how many, from how high, how long each takes. */
const FALL = { count: 16, from: 5.2, seconds: 9 } as const;

function leafGeometry(): BufferGeometry {
  const g = new PlaneGeometry(0.075, 0.13, 1, 2);
  const at = g.getAttribute('position');
  at.setX(0, 0);
  at.setX(1, 0.004);
  at.setX(4, -0.006);
  at.setX(5, 0.006);
  at.setZ(2, 0.02);
  at.setZ(3, 0.02);
  return g;
}

export interface GreenLifeProps {
  readonly secondsRef: { readonly current: number };
  readonly viewerRef: { readonly current: { readonly x: number; readonly z: number } };
  readonly shadows: boolean;
}

export function GreenLife({ secondsRef, viewerRef, shadows }: GreenLifeProps): React.JSX.Element {
  const still = useMemo(greenPeople, []);
  const people = useRef<Moving[]>(
    useMemo(() => {
      const spots: PersonSpot[] = [
        ...GREEN_TUBS.map((_, i): PersonSpot => ({
          ...tubAt(i, 0),
          activity: 'sitting',
          seatY: TUB_SEAT,
        })),
        ...WALKERS.map((w): PersonSpot => ({ ...onLoop(w.from), activity: 'walking' })),
        ...still.map(({ x, z, facing, activity, seatY }): PersonSpot =>
          seatY === undefined ? { x, z, facing, activity } : { x, z, facing, activity, seatY },
        ),
      ];
      const placed: Moving[] = placePeople('the-green', spots);
      const first = GREEN_TUBS.length + WALKERS.length;
      placed.forEach((person, i) => {
        person.floorY = i < GREEN_TUBS.length ? LEVEL : (still[i - first]?.floorY ?? 0);
      });
      return placed;
    }, [still]),
  );
  const roles = useRef<ReadonlyMap<string, string>>(new Map());

  const made = useMemo(() => {
    const material = new MeshStandardMaterial({ vertexColors: true, roughness: 0.42 });
    const paints: readonly TubPaint[] = ['cream', 'mint', 'rose'];
    const shapes = paints.map(tubGeometry);
    const vertices = shapes.reduce((sum, g) => sum + g.getAttribute('position').count, 0);
    const tubs = new BatchedMesh(GREEN_TUBS.length, vertices, 0, material);
    const ids = new Map(paints.map((paint, i) => [paint, shapes[i]] as const));
    const placed = new Map<TubPaint, number>();
    for (const [paint, shape] of ids)
      if (shape !== undefined) placed.set(paint, tubs.addGeometry(shape));
    for (const shape of shapes) shape.dispose();
    for (const tub of GREEN_TUBS) tubs.addInstance(placed.get(tub.paint) ?? 0);
    tubs.castShadow = shadows;
    tubs.name = 'green-tubs';
    const ducks = new InstancedMesh(duckGeometry(), material, DUCK_COUNT + GREEN_PATROL.count);
    ducks.frustumCulled = false;
    ducks.castShadow = shadows;
    ducks.name = 'green-ducks';
    reflect(tubs);
    const leafMaterial = new MeshLambertMaterial({ side: DoubleSide });
    const leaves = new InstancedMesh(leafGeometry(), leafMaterial, FALL.count);
    leaves.frustumCulled = false;
    leaves.name = 'green-leaves';
    const colour = new Color();
    for (let i = 0; i < FALL.count; i++) {
      leaves.setColorAt(
        i,
        colour.set(['#b9983a', '#8fa63f', '#d9a441', '#7f9c3a'][i % 4] ?? '#8fa63f'),
      );
    }
    return { material, tubs, ducks, leafMaterial, leaves };
  }, [shadows]);
  useEffect(
    () => () => {
      made.tubs.dispose();
      made.ducks.geometry.dispose();
      made.ducks.dispose();
      made.leaves.geometry.dispose();
      made.leaves.dispose();
      made.leafMaterial.dispose();
      made.material.dispose();
    },
    [made],
  );

  const work = useMemo(
    () => ({
      m: new Matrix4(),
      q: new Quaternion(),
      e: new Euler(0, 0, 0, 'YXZ'),
      at: new Vector3(),
      size: new Vector3(),
    }),
    [],
  );
  useFrame(() => {
    const t = secondsRef.current;
    GREEN_TUBS.forEach((_, i) => {
      const tub = tubAt(i, t);
      const bob = Math.sin(t * 1.1 + i * 1.7) * 0.022;
      work.q.setFromEuler(
        work.e.set(Math.sin(t * 0.8 + i) * 0.025, tub.facing, Math.sin(t * 1.05 + i * 2) * 0.035),
      );
      work.m.compose(
        work.at.set(tub.x, LEVEL - TUB_DRAUGHT + bob, tub.z),
        work.q,
        work.size.setScalar(1),
      );
      made.tubs.setMatrixAt(i, work.m);
      const rider = people.current[i];
      if (rider === undefined) return;
      /* He sits towards the back, where the slipper end holds him up. */
      rider.x = tub.x - Math.sin(tub.facing) * 0.3;
      rider.z = tub.z - Math.cos(tub.facing) * 0.3;
      rider.facing = tub.facing;
      rider.floorY = LEVEL + bob;
    });
    WALKERS.forEach((walker, i) => {
      const person = people.current[GREEN_TUBS.length + i];
      if (person === undefined) return;
      const p = onLoop(walker.from + walker.speed * t);
      person.x = p.x + Math.cos(p.facing) * (i % 2 === 0 ? 0.45 : -0.45);
      person.z = p.z - Math.sin(p.facing) * (i % 2 === 0 ? 0.45 : -0.45);
      person.facing = walker.speed < 0 ? p.facing + Math.PI : p.facing;
      person.speed = Math.abs(walker.speed);
      person.floorY = floorAt(person.x, person.z) + 0.045;
    });
    ducksAt(t).forEach((duck, i) => {
      const bob = Math.sin(t * 2.2 + i * 1.3) * 0.008;
      work.q.setFromEuler(work.e.set(Math.sin(t * 2.4 + i) * 0.04, duck.facing, 0));
      work.m.compose(
        work.at.set(duck.x, LEVEL + bob, duck.z),
        work.q,
        work.size.setScalar(duck.lead ? 1.25 : 0.95),
      );
      made.ducks.setMatrixAt(i, work.m);
    });
    patrolAt(t).forEach((duck, i) => {
      /* A waddle: rolled from foot to foot, the head going with it. */
      const step = Math.sin(t * 9 + i * 1.9);
      const size = duck.lead ? 1.2 : 0.92;
      work.q.setFromEuler(work.e.set(0, duck.facing + step * 0.09, step * 0.13));
      const y = groundAt(duck.x, duck.z) + 0.05 + 0.14 * size + Math.abs(step) * 0.012;
      work.m.compose(work.at.set(duck.x, y, duck.z), work.q, work.size.setScalar(size));
      made.ducks.setMatrixAt(DUCK_COUNT + i, work.m);
    });
    made.ducks.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < FALL.count; i++) {
      const run = t / FALL.seconds + hash2(i, 3.3);
      const turn = Math.floor(run);
      const down = run - turn;
      const from = greenPoint([1.5 + hash2(i, turn) * 11, -4.5 + hash2(turn, i + 0.5) * 7]);
      const swing = Math.sin(down * 17 + i) * 0.38;
      const x = from.x + swing + down * 0.9;
      const z = from.z + Math.cos(down * 13 + i) * 0.3 + down * 0.7;
      work.q.setFromEuler(
        work.e.set(down * 11 + i, down * 7 + i * 2, Math.sin(down * 17 + i) * 0.9),
      );
      /* Each grows out of nothing in the crown and is gone as it lands: no pops. */
      const size = Math.min(1, down * 12) * Math.min(1, (1 - down) * 14);
      work.m.compose(
        work.at.set(x, groundAt(x, z) + 0.06 + (1 - down) * FALL.from, z),
        work.q,
        work.size.setScalar(Math.max(0.0001, size)),
      );
      made.leaves.setMatrixAt(i, work.m);
    }
    made.leaves.instanceMatrix.needsUpdate = true;
  });

  return (
    <>
      <primitive object={made.tubs} />
      <primitive object={made.ducks} />
      <primitive object={made.leaves} />
      <Crowd
        peopleRef={people}
        capacity={people.current.length}
        viewerRef={viewerRef}
        rolesRef={roles}
      />
    </>
  );
}
