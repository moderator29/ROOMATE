import { describe, expect, it } from 'vitest';
import { FLAT_3B, INTERIORS, MOVEMENT, type InteriorDef } from '@roomate/content';
import { createRng, nextRandom } from '../core/rng.js';
import { stepMovement, type MoverState } from '../core/movement.js';
import { isWalkable, outOfThings, type Obstacles, type Position } from './collision.js';
import { buildObstacles } from './obstacles.js';
import { wallBetween } from './wallBetween.js';

const { radius } = MOVEMENT;
const HOMES = Object.values(INTERIORS).map((home): [string, InteriorDef] => [home.id, home]);

/** Two seconds of one push. */
function push(from: Position, degrees: number, obstacles: Obstacles): MoverState {
  const way = (degrees * Math.PI) / 180;
  let him: MoverState = { x: from.x, z: from.z, facing: way, speed: 0 };
  for (let i = 0; i < 60; i += 1)
    him = stepMovement(him, { x: Math.sin(way), z: Math.cos(way), run: false }, 1 / 30, obstacles);
  return him;
}

/** Whether there is floor to stand on a step from here, on this side of the walls. */
function floorBy(home: InteriorDef, from: Position, obstacles: Obstacles): boolean {
  for (let turn = 0; turn < 24; turn += 1)
    for (const far of [0.2, 0.4, 0.6]) {
      const way = (turn * Math.PI) / 12;
      const to = { x: from.x + Math.sin(way) * far, z: from.z + Math.cos(way) * far };
      if (isWalkable(to.x, to.z, radius, obstacles) && !wallBetween(home, from, to)) return true;
    }
  return false;
}

describe('put down against the sofa of 3B, four centimetres into it', () => {
  const obstacles = buildObstacles(FLAT_3B);
  const sofa = FLAT_3B.objects.find(({ id }) => id === 'sofa');
  if (sofa === undefined) throw new Error('3B has no sofa');
  const spot = { x: 3.47, z: sofa.z - sofa.depth / 2 - radius + 0.04 };

  it('is a place he cannot stand in', () => {
    expect(isWalkable(spot.x, spot.z, radius, obstacles)).toBe(false);
  });

  it.each([45, 90, 135, 180, 225, 270, 315])('pushed towards %d degrees, he walks', (degrees) => {
    const him = push(spot, degrees, obstacles);
    expect(Math.hypot(him.x - spot.x, him.z - spot.z)).toBeGreaterThan(0.5);
  });

  it('is moved no further than he has to be, and without a push too', () => {
    const him = stepMovement(
      { ...spot, facing: 0, speed: 0 },
      { x: 0, z: 0, run: false },
      0,
      obstacles,
    );
    expect(isWalkable(him.x, him.z, radius, obstacles)).toBe(true);
    expect(Math.hypot(him.x - spot.x, him.z - spot.z)).toBeLessThan(0.06);
  });
});

describe.each(HOMES)('%s', (_, home) => {
  const obstacles = buildObstacles(home);

  it('has a way out of everything he could be put down in, and never through a wall', () => {
    const left: string[] = [];
    const through: string[] = [];
    for (let x = 0.05; x < home.width; x += 0.25)
      for (let z = 0.05; z < home.depth; z += 0.25) {
        const from = { x, z };
        if (isWalkable(x, z, radius, obstacles)) continue;
        const to = outOfThings(from, radius, obstacles);
        const name = `${x.toFixed(2)}, ${z.toFixed(2)}`;
        if (!isWalkable(to.x, to.z, radius, obstacles)) {
          if (floorBy(home, from, obstacles)) left.push(name);
        } else if (wallBetween(home, from, to))
          through.push(`${name} to ${to.x.toFixed(2)}, ${to.z.toFixed(2)}`);
      }
    expect(through).toEqual([]);
    expect(left).toEqual([]);
  });

  it('does nothing to anybody who walks about in it', () => {
    let rng = createRng(home.width * 100 + home.depth);
    const roll = (): number => {
      const next = nextRandom(rng);
      rng = next.state;
      return next.value;
    };
    for (const spot of home.spawnPoints) {
      const start = outOfThings(spot, radius, obstacles);
      let him: MoverState = { x: start.x, z: start.z, facing: 0, speed: 0 };
      let way = 0;
      for (let i = 0; i < 1500; i += 1) {
        if (i % 20 === 0) way = roll() * 2 * Math.PI;
        him = stepMovement(
          him,
          { x: Math.sin(way), z: Math.cos(way), run: i % 200 < 120 },
          1 / 30,
          obstacles,
        );
        expect(outOfThings(him, radius, obstacles)).toBe(him);
      }
    }
  });
});
