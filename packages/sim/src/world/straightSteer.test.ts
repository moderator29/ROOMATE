import { describe, expect, it } from 'vitest';
import { FLAT_3B, INTERIORS } from '@roomate/content';
import { stepMovement } from '../core/movement.js';
import { restAnchorsFor, restFrame } from '../interact/rest.js';
import type { Obstacles } from './collision.js';
import { buildObstacles, gapsTooNarrow } from './obstacles.js';
import { stopsOf } from './straightSteer.testkit.js';

/**
 * Pieces that still stop him dead between two doors, by home. This list may
 * only shrink: a home that is not in it has none, and a piece that no longer
 * stops anybody must be taken out.
 */
const STILL_STOPS: Readonly<Record<string, readonly string[]>> = {
  'flat-3b': ['chair-3', 'plant-corner', 'sofa', 'table'],
  'keyhole-lettings': ['keyhole-chair-4', 'keyhole-desk'],
  'landlord-home': [
    'landlord-armchair',
    'landlord-coffee-table',
    'landlord-home-chair-19',
    'landlord-sofa',
    'landlord-table',
  ],
  'larkhill-duplex-upper': ['plant-corridor'],
  'overnight-roof': ['overnight-sign-cabins'],
  'tern-house-12a': ['coffee-table', 'side-table-sofa', 'sofa'],
};

describe('steering straight from any door to the next is never stopped dead', () => {
  it.each(Object.values(INTERIORS).map((home) => [home.id, home] as const))('%s', (id, home) => {
    const stops = stopsOf(home);
    const pieces = new Set(stops.flatMap(({ against }) => against).filter((by) => by !== 'wall'));
    expect([...pieces].sort(), JSON.stringify(stops)).toEqual(STILL_STOPS[id] ?? []);
    const byWall = stops.filter(({ against }) => against.every((by) => by === 'wall'));
    expect(byWall, 'stopped by a wall alone').toEqual([]);
  });
});

describe('a gap a little too narrow for him', () => {
  it('does not catch him in its mouth: from the corridor door past the sofa to the front door', () => {
    const obstacles = buildObstacles(FLAT_3B);
    const to = { x: 0.9, z: 2.7 };
    const caught: string[] = [];
    for (let fromX = 5.6; fromX <= 6.2; fromX += 0.05)
      for (let fromZ = 4.4; fromZ <= 4.9; fromZ += 0.1) {
        let him = { x: fromX, z: fromZ, facing: -2, speed: 0 };
        for (let i = 0; i < 400 && Math.hypot(to.x - him.x, to.z - him.z) > 0.3; i += 1) {
          const way = Math.atan2(to.x - him.x, to.z - him.z);
          const push = { x: Math.sin(way), z: Math.cos(way), run: true };
          him = stepMovement(him, push, 1 / 30, obstacles);
        }
        if (Math.hypot(to.x - him.x, to.z - him.z) > 0.3)
          caught.push(`${him.x.toFixed(2)}, ${him.z.toFixed(2)}`);
      }
    expect(caught).toEqual([]);
  });

  it('is shut, and one he fits through or cannot sink into is left alone', () => {
    const wall = { minX: 0, maxX: 4, minZ: 0, maxZ: 0.1 };
    const sofa = (gap: number) => ({ minX: 1, maxX: 3, minZ: 0.1 + gap, maxZ: 1 + gap });
    expect(gapsTooNarrow([wall, sofa(0.59)])).toEqual([
      { minX: 1, maxX: 3, minZ: 0.1, maxZ: expect.closeTo(0.69) as number },
    ]);
    for (const gap of [0, 0.2, 0.61, 2]) expect(gapsTooNarrow([wall, sofa(gap)])).toEqual([]);
  });

  it('keeps nobody where he gets up, comes in or stands to use a thing', () => {
    /** How far he gets in a second, whichever way serves him best. */
    const away = (from: { readonly x: number; readonly z: number }, among: Obstacles): number => {
      let furthest = 0;
      for (let turn = 0; turn < 360; turn += 15) {
        const facing = (turn * Math.PI) / 180;
        const push = { x: Math.sin(facing), z: Math.cos(facing), run: false };
        let him = { x: from.x, z: from.z, facing, speed: 0 };
        for (let i = 0; i < 30; i += 1) him = stepMovement(him, push, 1 / 30, among);
        furthest = Math.max(furthest, Math.hypot(him.x - from.x, him.z - from.z));
      }
      return furthest;
    };
    const kept: string[] = [];
    let places = 0;
    for (const home of Object.values(INTERIORS)) {
      const now = buildObstacles(home);
      const { boxes, solid = boxes } = now;
      const real = { ...now, boxes: solid };
      const spots = [
        ...home.spawnPoints,
        ...home.objects.flatMap((object) => [
          ...(object.interactAt === undefined ? [] : [object.interactAt]),
          ...(['sit', 'lie'] as const).flatMap((pose) =>
            restAnchorsFor(object, pose).flatMap((anchor) => [anchor, restFrame(anchor).origin]),
          ),
        ]),
      ];
      for (const spot of spots) {
        places += 1;
        const least = Math.min(0.5, away(spot, real));
        if (away(spot, now) < least - 0.01)
          kept.push(`${home.id} at ${spot.x.toFixed(2)}, ${spot.z.toFixed(2)}`);
      }
    }
    expect(places).toBeGreaterThan(500);
    expect(kept).toEqual([]);
  }, 60_000);
});
