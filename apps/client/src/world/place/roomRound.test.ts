/** Nobody is put down a hair's breadth from a sofa: there is room round him to walk off every way. */
import { describe, expect, it } from 'vitest';
import { INTERIORS, MOVEMENT, PORTALS, interiorAt } from '@roomate/content';
import { buildObstacles, clearanceAt } from '@roomate/sim';
import { landingFor } from './arrive.ts';

/** The least room between him and the nearest thing, in metres. */
const LEAST_M = 0.1;

describe('room round him where he is put down', () => {
  it('through every door, stair and lift', () => {
    const tight = PORTALS.flatMap((portal) => {
      const place = portal.to === null ? null : interiorAt(portal.to);
      if (place === null) return [];
      const { x, z } = landingFor(portal);
      const room = clearanceAt(x, z, buildObstacles(place)) - MOVEMENT.radius;
      return room < LEAST_M ? [`${portal.id}: ${room.toFixed(3)}`] : [];
    });
    expect(tight).toEqual([]);
  });

  it('where a day begins, in every home', () => {
    const tight = Object.values(INTERIORS).flatMap((home) =>
      home.spawnPoints.flatMap(({ x, z }, i) => {
        const room = clearanceAt(x, z, buildObstacles(home)) - MOVEMENT.radius;
        return room < LEAST_M ? [`${home.id} ${String(i)}: ${room.toFixed(3)}`] : [];
      }),
    );
    expect(tight).toEqual([]);
  });
});
