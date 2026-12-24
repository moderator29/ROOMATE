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
import {
  GREEN_PATROL,
  GREEN_PLAN,
  GREEN_TUBS,
  GREEN_WINTER,
  GREEN_CAFE,
  KEEPER_WORKWEAR,
  WORKWEAR,
  type TubPaint,
} from '@roomate/content';
import type { CrowdPerson } from '@roomate/sim';
import { AfterDoor } from '../../perf/AfterDoor.tsx';
import { placePeople, type PersonSpot } from '../districts/people.ts';
import { Crowd, WithCrowd } from '../life/Crowd.tsx';
import { Breath } from '../winter/Breath.tsx';
import {
  DUCK_COUNT,
  ducksAt,
  floorAt,
  greenPeople,
  groundAt,
  house,
  indoors,
  onLoop,
  patrolAt,
  queueAt,
  shoreAt,
  tubAt,
  WALKERS,
} from './greenPlan.ts';
import { duckGeometry, tubGeometry, TUB_DRAUGHT, TUB_SEAT } from './parkPieces.ts';
import { reflect } from './GreenWater.tsx';

type Moving = { -readonly [K in keyof CrowdPerson]: CrowdPerson[K] };

const LEVEL = GREEN_PLAN.water.level;
/** How much higher a tub stands on its blades than it floats. */
const RAISED = TUB_DRAUGHT + GREEN_WINTER.skates.lift;

/** How far off a duck is still worth drawing through the cafe's windows, metres. */
const QUEUE_FROM_INDOORS = 32;

export interface GreenLifeProps {
  readonly secondsRef: { readonly current: number };
  readonly viewerRef: { readonly current: { readonly x: number; readonly z: number } };
  readonly shadows: boolean;
  readonly winter: boolean;
}

export function GreenLife({
  secondsRef,
  viewerRef,
  shadows,
  winter,
}: GreenLifeProps): React.JSX.Element {
  const still = useMemo(() => greenPeople(winter), [winter]);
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
        const spot = still[i - first];
        person.floorY = i < GREEN_TUBS.length ? LEVEL : (spot?.floorY ?? 0);
        if (spot?.keeps === true) person.workwear = WORKWEAR[KEEPER_WORKWEAR];
      });
      return placed;
    }, [still]),
  );
  const roles = useRef<ReadonlyMap<string, string>>(new Map());

  const made = useMemo(() => {
    const material = new MeshStandardMaterial({ vertexColors: true, roughness: 0.42 });
    const paints: readonly TubPaint[] = ['cream', 'mint', 'rose'];
    const shapes = paints.map((paint) => tubGeometry(paint, winter));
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
    const ducks = new InstancedMesh(
      duckGeometry(),
      material,
      Math.max(DUCK_COUNT + GREEN_PATROL.count, GREEN_WINTER.queue.ducks + 1),
    );
    ducks.frustumCulled = false;
    ducks.castShadow = shadows;
    ducks.name = 'green-ducks';
    /* Things that move shake it off (`winter/snowCover.ts`). */
    for (const mesh of [tubs, ducks]) mesh.userData['roomateNoSnow'] = true;
    if (!winter) reflect(tubs);
    return { material, tubs, ducks };
  }, [shadows, winter]);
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
    () => ({
      m: new Matrix4(),
      q: new Quaternion(),
      e: new Euler(0, 0, 0, 'YXZ'),
      at: new Vector3(),
      size: new Vector3(),
    }),
    [],
  );
  /** The one who left the queue and came in: its back to everyone, shuffling from foot to foot at the stove. */
  function warmItself(t: number, index: number): void {
    const h = house();
    const at = h.world(...GREEN_CAFE.duck.at);
    const shuffle = Math.sin(t * 2.6);
    work.q.setFromEuler(work.e.set(0, h.turn + Math.PI + shuffle * 0.16, shuffle * 0.1));
    work.m.compose(
      work.at.set(at.x, GREEN_PLAN.boathouse.floor + 0.17 + Math.abs(shuffle) * 0.01, at.z),
      work.q,
      work.size.setScalar(1.2),
    );
    made.ducks.setMatrixAt(index, work.m);
  }
  /** The queue for the hole: shuffling up, bathing, or hurrying back with wet feet. */
  function waitTheirTurn(t: number): void {
    /* From indoors, only the head of it is near enough to the glass to be seen. */
    const { x, z } = viewerRef.current;
    const reach = indoors(x, z) ? QUEUE_FROM_INDOORS : Number.POSITIVE_INFINITY;
    let drawn = 0;
    queueAt(t).forEach((duck, i) => {
      if (Math.hypot(duck.x - x, duck.z - z) > reach) return;
      const step = Math.sin(t * (duck.pace > 1 ? 21 : 11) + i * 1.9) * Math.min(1, duck.pace);
      /* Standing still, they lean out now and then to see what is taking so long. */
      const peer = duck.pace === 0 ? Math.max(0, Math.sin(t * 0.7 + i * 2.7) - 0.72) * 0.9 : 0;
      const bathing = duck.doing === 'bathing';
      const size = 1.12 + ((i * 7) % 5) * 0.05;
      const onIce = shoreAt(duck.x, duck.z) < 0;
      const floor = onIce ? LEVEL : groundAt(duck.x, duck.z);
      const y = bathing
        ? LEVEL + Math.sin(t * 6) * 0.02
        : floor + 0.14 * size + Math.abs(step) * 0.014;
      work.q.setFromEuler(
        work.e.set(
          bathing ? Math.sin(t * 5) * 0.12 : 0,
          duck.facing + step * 0.09 + peer * 0.5,
          step * 0.13 + peer * 0.3,
        ),
      );
      work.m.compose(work.at.set(duck.x, y, duck.z), work.q, work.size.setScalar(size));
      made.ducks.setMatrixAt(drawn, work.m);
      drawn += 1;
    });
    warmItself(t, drawn);
    made.ducks.count = drawn + 1;
    made.ducks.instanceMatrix.needsUpdate = true;
  }

  useFrame(() => {
    const t = secondsRef.current;
    GREEN_TUBS.forEach((_, i) => {
      const tub = tubAt(i, t, winter);
      /* Afloat it rolls. On skates it leans into the bend, with a chatter from the ice. */
      const bob = winter ? RAISED : Math.sin(t * 1.1 + i * 1.7) * 0.022;
      work.q.setFromEuler(
        winter
          ? work.e.set(Math.sin(t * 17 + i) * 0.004, tub.facing, 0.075)
          : work.e.set(
              Math.sin(t * 0.8 + i) * 0.025,
              tub.facing,
              Math.sin(t * 1.05 + i * 2) * 0.035,
            ),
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
    if (winter) {
      waitTheirTurn(t);
      return;
    }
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
  });

  return (
    <>
      <primitive object={made.tubs} />
      <primitive object={made.ducks} />
      {/* The door waits for the park, not for who is in it: they come once he is there. */}
      <AfterDoor turn={0}>
        <Crowd
          peopleRef={people}
          capacity={people.current.length}
          viewerRef={viewerRef}
          rolesRef={roles}
        />
        {winter ? (
          <WithCrowd>
            <Breath
              heads={() =>
                people.current
                  .filter((p) => !indoors(p.x, p.z))
                  .map((p) => ({
                    id: p.id,
                    x: p.x,
                    y: p.floorY ?? 0,
                    z: p.z,
                    facing: p.facing,
                  }))
              }
              viewerRef={viewerRef}
            />
          </WithCrowd>
        ) : null}
      </AfterDoor>
    </>
  );
}
