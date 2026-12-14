import { describe, expect, it } from 'vitest';
import {
  EXAMPLE_ROOF,
  EXAMPLE_ROOF_STOPS,
  MOVEMENT,
  ROOF_KIT,
  roofDeckFromRect,
} from '@roomate/content';
import { circleHitsBounds, isWalkable } from '../world/collision.js';
import { poolProblems } from './pool.js';
import {
  liftRide,
  roofArrival,
  roofGardenLevel,
  roofHeightAt,
  roofObstacles,
  roofProblems,
  roofSeats,
} from './roof.js';

describe('the roof park', () => {
  it('is sound as written, and so is its pool', () => {
    expect(roofProblems(EXAMPLE_ROOF)).toEqual([]);
    if (EXAMPLE_ROOF.pool === null) throw new Error('no pool');
    expect(poolProblems(EXAMPLE_ROOF.pool)).toEqual([]);
  });

  it('has three levels: deck, seat-steps and garden', () => {
    const roof = EXAMPLE_ROOF;
    expect(roofHeightAt(roof, roof.deck.x, 0)).toBe(roof.level);
    expect(roofHeightAt(roof, roof.garden.x, 0)).toBeCloseTo(
      roof.level + roof.stepRows * ROOF_KIT.stepRise,
      6,
    );
    const heights = new Set<number>();
    for (
      let x = roof.steps.x - roof.steps.width / 2 + 0.1;
      x < roof.steps.x + roof.steps.width / 2;
      x += 0.3
    ) {
      heights.add(Number(roofHeightAt(roof, x, 0).toFixed(3)));
    }
    expect(heights.size).toBe(roof.stepRows);
    expect(roofGardenLevel(roof)).toBeGreaterThan(roof.level + 1);
  });

  it('is reached by the lift: a ride from the lobby arrives on the deck', () => {
    const ride = liftRide(EXAMPLE_ROOF_STOPS, 0, 3);
    expect(ride.arrived).toBe(true);
    expect(ride.stop.plate).toBe('R');
    expect(ride.seconds).toBeCloseTo(3 * ROOF_KIT.liftSecondsPerStorey, 6);
    const arrival = roofArrival(EXAMPLE_ROOF);
    const obstacles = roofObstacles(EXAMPLE_ROOF);
    expect(isWalkable(arrival.x, arrival.z, MOVEMENT.radius, obstacles)).toBe(true);
    expect(roofHeightAt(EXAMPLE_ROOF, arrival.x, arrival.z)).toBe(EXAMPLE_ROOF.level);
  });

  it('says why when the lift will not stop', () => {
    const ride = liftRide(EXAMPLE_ROOF_STOPS, 0, 1);
    expect(ride.arrived).toBe(false);
    expect(ride.reason).toMatch(/Shops/);
    expect(liftRide(EXAMPLE_ROOF_STOPS, 0, 9).arrived).toBe(false);
  });

  it('seats people on the steps, round the fire and at the bar, none of them in anything solid', () => {
    const seats = roofSeats(EXAMPLE_ROOF);
    const kinds = new Set(seats.map((seat) => seat.kind));
    expect(kinds).toEqual(new Set(['step', 'fire-pit', 'bar-stool']));
    expect(seats.filter((seat) => seat.kind === 'step').length).toBeGreaterThanOrEqual(40);
    const obstacles = roofObstacles(EXAMPLE_ROOF);
    for (const seat of seats) {
      for (const box of obstacles.boxes) {
        expect(
          circleHitsBounds(seat.x, seat.z, 0.2, box),
          `${seat.kind} at ${seat.x},${seat.z}`,
        ).toBe(false);
      }
    }
  });

  it('faces the seat-steps at the deck, where the screen stands', () => {
    for (const seat of roofSeats(EXAMPLE_ROOF)) {
      if (seat.kind !== 'step') continue;
      expect(Math.sin(seat.facing)).toBeCloseTo(-1, 6);
    }
  });

  it('carries planter slots, and builds from any rectangle', () => {
    expect(EXAMPLE_ROOF.planters.length).toBeGreaterThanOrEqual(4);
    const small = roofDeckFromRect('small', { x: 50, z: -20, width: 26, depth: 16 }, 9, {
      band: 'tropical',
    });
    expect(roofProblems(small)).toEqual([]);
    const noPool = roofDeckFromRect('dry', { x: 0, z: 0, width: 24, depth: 14 }, 9, {
      pool: false,
      bar: false,
    });
    expect(noPool.pool).toBeNull();
    expect(roofProblems(noPool)).toEqual([]);
  });
});
