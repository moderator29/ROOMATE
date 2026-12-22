/**
 * What moves at The Green: the tubs and who is in them, the ducks, the
 * people out walking round the water and everyone sitting beside it.
 */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  BatchedMesh,
  InstancedMesh,
  Matrix4,
  MeshStandardMaterial,
  Euler,
  Quaternion,
  Vector3,
} from 'three';
import { GREEN_PLAN, GREEN_TUBS, type TubPaint } from '@roomate/content';
import type { CrowdPerson } from '@roomate/sim';
import { placePeople, type PersonSpot } from '../districts/people.ts';
import { Crowd } from '../life/Crowd.tsx';
import {
  DUCK_COUNT,
  ducksAt,
  floorAt,
  greenPeople,
  onLoop,
  tubAt,
  WALKERS,
} from './greenPlan.ts';
import { duckGeometry, tubGeometry, TUB_DRAUGHT, TUB_SEAT } from './parkPieces.ts';
import { reflect } from './GreenWater.tsx';

type Moving = { -readonly [K in keyof CrowdPerson]: CrowdPerson[K] };

const LEVEL = GREEN_PLAN.water.level;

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
        ...GREEN_TUBS.map((_, i): PersonSpot => ({ ...tubAt(i, 0), activity: 'sitting', seatY: TUB_SEAT })),
        ...WALKERS.map((w): PersonSpot => ({ ...onLoop(w.from), activity: 'walking' })),
        ...still.map(
          ({ x, z, facing, activity, seatY }): PersonSpot =>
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
    for (const [paint, shape] of ids) if (shape !== undefined) placed.set(paint, tubs.addGeometry(shape));
    for (const shape of shapes) shape.dispose();
    for (const tub of GREEN_TUBS) tubs.addInstance(placed.get(tub.paint) ?? 0);
    tubs.castShadow = shadows;
    tubs.name = 'green-tubs';
    const ducks = new InstancedMesh(duckGeometry(), material, DUCK_COUNT);
    ducks.frustumCulled = false;
    ducks.castShadow = false;
    ducks.name = 'green-ducks';
    reflect(tubs);
    reflect(ducks);
    return { material, tubs, ducks };
  }, [shadows]);
  useEffect(
    () => () => {
      made.tubs.dispose();
      made.ducks.geometry.dispose();
      made.ducks.dispose();
      made.material.dispose();
    },
    [made],
  );

  const work = useMemo(
    () => ({ m: new Matrix4(), q: new Quaternion(), e: new Euler(0, 0, 0, 'YXZ'), at: new Vector3(), size: new Vector3() }),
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
      work.m.compose(work.at.set(tub.x, LEVEL - TUB_DRAUGHT + bob, tub.z), work.q, work.size.setScalar(1));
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
      work.m.compose(work.at.set(duck.x, LEVEL + bob, duck.z), work.q, work.size.setScalar(duck.lead ? 1.25 : 0.95));
      made.ducks.setMatrixAt(i, work.m);
    });
    made.ducks.instanceMatrix.needsUpdate = true;
  });

  return (
    <>
      <primitive object={made.tubs} />
      <primitive object={made.ducks} />
      <Crowd
        peopleRef={people}
        capacity={people.current.length}
        viewerRef={viewerRef}
        rolesRef={roles}
      />
    </>
  );
}
