/**
 * Walk into everything, and prove nothing lets a raccoon through.
 *
 * The founder, 14 December: the character walked through walls, out of the
 * house without the door, and stood inside the wardrobe "like a spirit".
 * This drives the real mover — `stepMovement`, the same function the client
 * predicts with — at a run, straight at every wall run and every solid piece
 * of furniture in every interior the game can put a player in, from each of
 * the four sides it can be reached from. At no frame may the raccoon's
 * circle overlap the thing it is walking into, and it may never leave the
 * interior's outline.
 *
 * Then the other half of the complaint: a piece of furniture that stands on
 * the floor and is big enough to bump into must be solid in the data at all.
 */

import { describe, expect, it } from 'vitest';
import { INTERIORS, MOVEMENT, type InteriorDef } from '@roomate/content';
import { stepMovement, type MoverState } from '../core/movement.js';
import { circleHitsBounds, isWalkable, type Bounds } from './collision.js';
import { buildObstacles } from './obstacles.js';

const DT = 1 / 60;
const SECONDS = 3;
/** Floating-point slack: a circle resting exactly on a face is touching, not inside. */
const SLACK = 1e-6;

interface Side {
  readonly name: string;
  /** Where to start, from the box. */
  readonly start: (box: Bounds) => { x: number; z: number };
  /** The stick, pointing at the box. */
  readonly input: { x: number; z: number };
}

const GAP = MOVEMENT.radius + 0.6;

const SIDES: readonly Side[] = [
  {
    name: 'from the west',
    start: (b) => ({ x: b.minX - GAP, z: (b.minZ + b.maxZ) / 2 }),
    input: { x: 1, z: 0 },
  },
  {
    name: 'from the east',
    start: (b) => ({ x: b.maxX + GAP, z: (b.minZ + b.maxZ) / 2 }),
    input: { x: -1, z: 0 },
  },
  {
    name: 'from the north',
    start: (b) => ({ x: (b.minX + b.maxX) / 2, z: b.minZ - GAP }),
    input: { x: 0, z: 1 },
  },
  {
    name: 'from the south',
    start: (b) => ({ x: (b.minX + b.maxX) / 2, z: b.maxZ + GAP }),
    input: { x: 0, z: -1 },
  },
];

function shrink(b: Bounds, by: number): Bounds {
  return { minX: b.minX + by, maxX: b.maxX - by, minZ: b.minZ + by, maxZ: b.maxZ - by };
}

/** Every box of an interior, named, so a failure says which one. */
function namedBoxes(interior: InteriorDef): { name: string; box: Bounds }[] {
  const obstacles = buildObstacles(interior);
  const named: { name: string; box: Bounds }[] = [];
  /* buildObstacles lays walls first, then solid objects, in source order. */
  const solids = interior.objects.filter((object) => object.solid);
  const wallCount = obstacles.boxes.length - solids.length;
  obstacles.boxes.forEach((box, index) => {
    named.push({
      name:
        index < wallCount ? `wall run ${String(index)}` : (solids[index - wallCount]?.id ?? '?'),
      box,
    });
  });
  return named;
}

describe.each(Object.entries(INTERIORS))('walking into everything in %s', (_place, interior) => {
  const obstacles = buildObstacles(interior);

  it('never lets the raccoon overlap a wall or a piece of furniture, or leave the room', () => {
    const breaches: string[] = [];
    let walks = 0;
    for (const { name, box } of namedBoxes(interior)) {
      for (const side of SIDES) {
        const start = side.start(box);
        // Only from a side a raccoon can actually stand on.
        if (!isWalkable(start.x, start.z, MOVEMENT.radius, obstacles)) continue;
        walks += 1;
        let state: MoverState = {
          x: start.x,
          z: start.z,
          facing: Math.atan2(side.input.x, side.input.z),
          speed: 0,
        };
        for (let t = 0; t < SECONDS; t += DT) {
          state = stepMovement(state, { ...side.input, run: true }, DT, obstacles);
          if (circleHitsBounds(state.x, state.z, MOVEMENT.radius - SLACK, box)) {
            breaches.push(
              `${name} ${side.name}: inside it at (${state.x.toFixed(2)}, ${state.z.toFixed(2)})`,
            );
            break;
          }
          const a = shrink(obstacles.arena, -SLACK);
          if (
            state.x - MOVEMENT.radius < a.minX ||
            state.x + MOVEMENT.radius > a.maxX ||
            state.z - MOVEMENT.radius < a.minZ ||
            state.z + MOVEMENT.radius > a.maxZ
          ) {
            breaches.push(
              `${name} ${side.name}: left the interior at (${state.x.toFixed(2)}, ${state.z.toFixed(2)})`,
            );
            break;
          }
        }
      }
    }
    expect(walks).toBeGreaterThan(0);
    expect(breaches).toEqual([]);
  });

  it('holds at a long frame too, so a slow phone cannot tunnel through a wall', () => {
    const breaches: string[] = [];
    /* The client clamps a frame to a fifteenth of a second. */
    const longFrame = 1 / 15;
    for (const { name, box } of namedBoxes(interior)) {
      for (const side of SIDES) {
        const start = side.start(box);
        if (!isWalkable(start.x, start.z, MOVEMENT.radius, obstacles)) continue;
        let state: MoverState = {
          x: start.x,
          z: start.z,
          facing: Math.atan2(side.input.x, side.input.z),
          speed: MOVEMENT.runSpeed,
        };
        for (let t = 0; t < SECONDS; t += longFrame) {
          state = stepMovement(state, { ...side.input, run: true }, longFrame, obstacles);
          if (circleHitsBounds(state.x, state.z, MOVEMENT.radius - SLACK, box)) {
            breaches.push(`${name} ${side.name}`);
            break;
          }
        }
      }
    }
    expect(breaches).toEqual([]);
  });
});

/**
 * What stands on the floor and has to be walked round. Wall-hung things,
 * things on a surface, rugs and slippers are not here; nor is a chair, which
 * is sat on and so is left soft on purpose where it tucks under a desk.
 */
const FLOOR_FURNITURE = new Set([
  'wardrobe',
  'bed',
  'table',
  'desk',
  'sofa',
  'fridge',
  'cooker',
  'counter',
  'sideboard',
  'tv-stand',
  'washer',
  'toilet',
  'shower',
  'basin',
]);

describe('floor furniture is solid', () => {
  it.each(Object.entries(INTERIORS))('in %s', (_place, interior) => {
    const soft = interior.objects
      .filter((object) => FLOOR_FURNITURE.has(object.kind) && !object.solid)
      .map((object) => object.id);
    expect(soft).toEqual([]);
  });

  it('includes both wardrobes, both beds and the table in Flat 3B', () => {
    const flat = Object.values(INTERIORS).find((interior) =>
      interior.objects.some((object) => object.id === 'wardrobe-a'),
    );
    expect(flat).toBeDefined();
    const solid = new Set(
      flat?.objects.filter((object) => object.solid).map((object) => object.id),
    );
    for (const id of ['wardrobe-a', 'wardrobe-b', 'bed-a', 'bed-b', 'table', 'desk-a', 'desk-b']) {
      expect(solid.has(id), id).toBe(true);
    }
  });
});
