/**
 * Nobody goes through a door leaf, in any room in the game.
 *
 * The founder: "I can walk pass a door", "the character moving inside door
 * like middle of door". So a body is walked and run at every doorway of
 * every interior from both sides, on a smooth machine and on one dropping
 * to ten frames a second, with the leaf moving as `AutoDoors` moves it; the
 * household lives a day in the flat; and the doors that may not be walked
 * through are run into.
 */

import { describe, expect, it } from 'vitest';
import {
  AUTO_DOOR,
  CLOCK,
  FLAT_3B,
  INTERIORS,
  MOVEMENT,
  type InteriorDef,
  type InteriorObjectDef,
} from '@roomate/content';
import {
  buildObstacles,
  createAgents,
  createClock,
  createHousehold,
  createRng,
  isWalkable,
  stepAgents,
  stepMovement,
  tickClock,
  type MoverState,
  type Obstacles,
} from '@roomate/sim';
import {
  advance,
  doorObjectAngle,
  doorways,
  easeSwing,
  inwardReach,
  inwardSide,
  knockedAt,
  leafAt,
  objectLeaf,
  sideOf,
  type Doorway,
  type Swing,
} from './autoDoors.ts';
import { clearAngle, type FloorSpot, type Leaf } from './leafClear.ts';

/** How deep into the wood he may brush, metres: his fur, not him. */
const BRUSH = 0.05;

/** How far a body's middle is from a leaf standing at an angle. */
function gap(leaf: Leaf, angle: number, body: FloorSpot): number {
  const heading = leaf.heading + angle;
  const dx = Math.sin(heading);
  const dz = Math.cos(heading);
  const along = (body.x - leaf.x) * dx + (body.z - leaf.z) * dz;
  const t = Math.min(leaf.length, Math.max(0, along));
  return Math.hypot(body.x - leaf.x - dx * t, body.z - leaf.z - dz * t);
}

const shut = (): Swing => ({ open: 0, hold: 0, side: 1 });

/** One frame of a doorway's leaves; how close the wood came to anybody. */
function frame(door: Doorway, swing: Swing, bodies: readonly FloorSpot[], dt: number): number {
  const wasShut = swing.open <= 0;
  const nearest = advance(swing, door.x, door.z, bodies, dt, AUTO_DOOR);
  if (wasShut && nearest !== null) swing.side = sideOf(door, nearest.x, nearest.z);
  const want = (easeSwing(swing.open) * AUTO_DOOR.swing * Math.PI) / 180;
  let least = Infinity;
  for (let index = 0; index < door.leaves; index += 1) {
    const side = index === 0 ? swing.side : swing.side === 1 ? -1 : 1;
    const leaf = leafAt(door, index);
    const angle = side * clearAngle(leaf, side, want, bodies);
    for (const body of bodies) least = Math.min(least, gap(leaf, angle, body));
  }
  return least;
}

const ROOMS: readonly (readonly [string, InteriorDef, Obstacles])[] = Object.entries(INTERIORS).map(
  ([id, interior]) => [id, interior, buildObstacles(interior)],
);

describe('every doorway in every interior', () => {
  it('is open before a walker or a runner reaches it, and never swings through him', () => {
    const wrong: string[] = [];
    let through = 0;
    for (const [id, interior, obstacles] of ROOMS) {
      for (const door of doorways(interior.walls, interior.objects)) {
        for (const from of [1, -1]) {
          for (const run of [false, true]) {
            for (const dt of [1 / 60, 0.1]) {
              const ahead = { x: -Math.sin(door.angle) * from, z: -Math.cos(door.angle) * from };
              /* As far back as the room lets him start, up to a run-up. */
              let back = 2.4;
              const start = (): FloorSpot => ({
                x: door.x - ahead.x * back,
                z: door.z - ahead.z * back,
              });
              while (back > 0.4 && !isWalkable(start().x, start().z, MOVEMENT.radius, obstacles)) {
                back -= 0.1;
              }
              if (back <= 0.4) continue;
              let body: MoverState = {
                ...start(),
                facing: Math.atan2(ahead.x, ahead.z),
                speed: run ? MOVEMENT.runSpeed : MOVEMENT.walkSpeed,
              };
              const swing = shut();
              for (let t = 0; t < 2.5; t += dt) {
                body = stepMovement(body, { ...ahead, run }, dt, obstacles);
                const near = frame(door, swing, [body], dt);
                if (near < MOVEMENT.radius - BRUSH) {
                  wrong.push(`${id} ${door.id} from ${String(from)} at ${near.toFixed(2)}`);
                  break;
                }
              }
              const past = (body.x - door.x) * ahead.x + (body.z - door.z) * ahead.z;
              if (past > 0.3) through += 1;
            }
          }
        }
      }
    }
    expect(wrong).toEqual([]);
    expect(through).toBeGreaterThan(100);
  });

  it('waits for a body standing in its swing, wherever he stands', () => {
    const wrong: string[] = [];
    for (const [id, interior] of ROOMS) {
      for (const door of doorways(interior.walls, interior.objects)) {
        for (let u = -1.2; u <= 1.2; u += 0.2) {
          for (let v = 0.35; v <= 1.2; v += 0.2) {
            const at = (across: number): FloorSpot => ({
              x: door.x + u * Math.cos(door.angle) + across * Math.sin(door.angle),
              z: door.z - u * Math.sin(door.angle) + across * Math.cos(door.angle),
            });
            const swing = shut();
            for (let t = 0; t < 1; t += 0.05) {
              const near = frame(door, swing, [at(v)], 0.05);
              if (near < MOVEMENT.radius - BRUSH) {
                wrong.push(`${id} ${door.id} at ${u.toFixed(1)}, ${v.toFixed(2)}`);
                break;
              }
            }
          }
        }
      }
    }
    expect(wrong).toEqual([]);
  });
});

describe('a door object, a flat’s front door', () => {
  const DOORS: readonly (readonly [string, InteriorObjectDef, Obstacles])[] = ROOMS.flatMap(
    ([id, interior, obstacles]) =>
      interior.objects
        .filter((object) => object.kind === 'door' && object.interactAt !== undefined)
        .map((object) => [id, object, obstacles] as const),
  );

  it('cannot be run through, from any angle', () => {
    const wrong: string[] = [];
    for (const [id, door, obstacles] of DOORS) {
      const spot = door.interactAt;
      if (spot === undefined) continue;
      const toward = Math.atan2(door.x - spot.x, door.z - spot.z);
      const sideNow = (x: number, z: number): number =>
        (x - door.x) * Math.sin(toward) + (z - door.z) * Math.cos(toward);
      for (const off of [-0.5, 0, 0.5]) {
        let body: MoverState = { x: spot.x, z: spot.z, facing: toward, speed: MOVEMENT.runSpeed };
        for (let t = 0; t < 2; t += 0.05) {
          const heading = toward + off;
          body = stepMovement(
            body,
            { x: Math.sin(heading), z: Math.cos(heading), run: true },
            0.05,
            obstacles,
          );
        }
        if (sideNow(body.x, body.z) > 0.05 && Math.hypot(body.x - door.x, body.z - door.z) < 1) {
          wrong.push(`${id}/${door.id}`);
        }
      }
    }
    expect(DOORS.length).toBeGreaterThan(10);
    expect([...new Set(wrong)]).toEqual([]);
  });

  it('swings clear of whoever walks up to it', () => {
    const wrong: string[] = [];
    for (const [id, door, obstacles] of DOORS) {
      const spot = door.interactAt;
      if (spot === undefined) continue;
      const leaf = objectLeaf(door, { x: 0, z: -door.depth / 2 });
      const side = inwardSide(door);
      const away = Math.atan2(spot.x - door.x, spot.z - door.z);
      for (const off of [-0.6, 0, 0.6]) {
        const at = away + off;
        let body: MoverState = {
          x: door.x + Math.sin(at) * 3.2,
          z: door.z + Math.cos(at) * 3.2,
          facing: at + Math.PI,
          speed: MOVEMENT.runSpeed,
        };
        if (!isWalkable(body.x, body.z, MOVEMENT.radius, obstacles)) continue;
        const swing = shut();
        for (let t = 0; t < 2; t += 0.05) {
          const input = { x: -Math.sin(at), z: -Math.cos(at), run: true };
          body = stepMovement(body, input, 0.05, obstacles);
          advance(swing, door.x, door.z, [body], 0.05, inwardReach(door));
          const want = Math.abs(doorObjectAngle(door, swing.open));
          const angle = side * clearAngle(leaf, side, want, [body]);
          /* Leant on the hinge itself no angle is further from him than that is (`leafClear.ts`). */
          const hinge = Math.hypot(body.x - leaf.x, body.z - leaf.z);
          if (gap(leaf, angle, body) < Math.min(hinge, MOVEMENT.radius - BRUSH) - 1e-9) {
            wrong.push(`${id}/${door.id} from ${off.toFixed(1)}`);
            break;
          }
        }
      }
    }
    expect(wrong).toEqual([]);
  });
});

describe('the household over a day', () => {
  it('never stands inside a leaf of the flat', () => {
    const obstacles = buildObstacles(FLAT_3B);
    const doors = doorways(FLAT_3B.walls, FLAT_3B.objects).map((door) => ({
      door,
      swing: shut(),
    }));
    const seconds = CLOCK.secondsPerSimHour / 60 / 5;
    let state = createAgents(FLAT_3B, createRng(7));
    let household = createHousehold();
    let clock = createClock(1, 6);
    let worst = Infinity;
    let opened = 0;
    for (let i = 0; i < 60 * 24 * 5; i += 1) {
      const previousClock = clock;
      clock = tickClock(clock, seconds);
      const out = stepAgents(state, {
        clock,
        previousClock,
        household,
        obstacles,
        apartment: FLAT_3B,
        player: { id: 'local', x: 6, z: 2 },
        dtSeconds: seconds,
        dtMinutes: 0.2,
      });
      state = out.state;
      household = out.household;
      const bodies = state.agents.map((agent) => agent.mover);
      for (const { door, swing } of doors) {
        const was = swing.open;
        worst = Math.min(worst, frame(door, swing, bodies, seconds));
        if (was === 0 && swing.open > 0) opened += 1;
      }
    }
    expect(opened).toBeGreaterThan(10);
    expect(worst).toBeGreaterThanOrEqual(MOVEMENT.radius - BRUSH);
  });
});

describe('a door being knocked at', () => {
  const door = { x: 0, z: 0 };
  const knocker = { x: 0, z: 0.7, knocking: true };
  it('waits for the knock, unless somebody is stood in it', () => {
    expect(knockedAt(door, [knocker])).toBe(true);
    expect(knockedAt(door, [{ ...knocker, knocking: false }])).toBe(false);
    expect(knockedAt(door, [knocker, { x: 0.1, z: 0, knocking: false }])).toBe(false);
  });
});
