import { describe, expect, it } from 'vitest';
import { FLAT_3B, INTERACT, INTERIORS, INTERACTIONS, MOVEMENT } from '@roomate/content';
import { inReachOf, interactSpot } from '../interact/interact.js';
import { isWalkable } from './collision.js';
import { buildObstacles } from './obstacles.js';
import { wallBetween } from './wallBetween.js';

const OFFERS = new Set(INTERACTIONS.flatMap(({ kinds }) => kinds));

/** Hung over a bed and over a sofa: only ever reached through the wall behind them. */
const OUT_OF_HAND = ['flat-3b picture-bedroom-a', 'flat-3b picture-living'];

describe('a hand never reaches through a wall', () => {
  it('leaves the living room mirror to the living room', () => {
    const mirror = FLAT_3B.objects.find(({ id }) => id === 'mirror-dining');
    if (mirror === undefined) throw new Error('the flat has lost its round mirror');
    expect(inReachOf(FLAT_3B, { x: mirror.x, z: 5.5 }, mirror)).toBe(false);
    expect(inReachOf(FLAT_3B, { x: mirror.x, z: 4.5 }, mirror)).toBe(true);
  });

  it('reaches through a doorway and over a balcony rail', () => {
    expect(wallBetween(FLAT_3B, { x: 9, z: 4.6 }, { x: 9, z: 5.5 })).toBe(false);
    expect(wallBetween(FLAT_3B, { x: 7.8, z: 4.6 }, { x: 7.8, z: 5.5 })).toBe(true);
    expect(wallBetween(FLAT_3B, { x: 8.2, z: 8.7 }, { x: 8.2, z: 9.5 })).toBe(false);
  });

  it.each(Object.values(INTERIORS).map((home) => [home.id, home] as const))(
    '%s: whatever could be used can still be used, from its own side',
    (_, home) => {
      const obstacles = buildObstacles(home);
      const lost = home.objects.filter((object) => {
        if (!OFFERS.has(object.kind)) return false;
        const spot = interactSpot(object);
        let near = false;
        for (let x = -INTERACT.reachMetres; x <= INTERACT.reachMetres; x += 0.1) {
          for (let z = -INTERACT.reachMetres; z <= INTERACT.reachMetres; z += 0.1) {
            const he = { x: spot.x + x, z: spot.z + z };
            if (Math.hypot(x, z) > INTERACT.reachMetres) continue;
            if (!isWalkable(he.x, he.z, MOVEMENT.radius, obstacles)) continue;
            if (inReachOf(home, he, object)) return false;
            near = true;
          }
        }
        return near;
      });
      const named = lost.map(({ id }) => `${home.id} ${id}`);
      expect(named).toEqual(OUT_OF_HAND.filter((one) => one.startsWith(`${home.id} `)));
    },
  );
});
