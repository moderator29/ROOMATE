/**
 * Whatever stands on the floor of an interior is walked round, not through.
 *
 * Asks the obstacles themselves, not the flags: can a raccoon stand in the
 * middle of it? The kinds he can are named here with the reason, so a new
 * thing on the floor that nobody made solid fails.
 */
import { describe, expect, it } from 'vitest';
import {
  INTERIORS,
  MOVEMENT,
  STEP_OVER_M,
  blocksWalking,
  standSpots,
  type ObjectKind,
} from '@roomate/content';
import { isWalkable } from './collision.js';
import { buildObstacles } from './obstacles.js';

const WALKED_THROUGH: Readonly<Partial<Record<ObjectKind, string>>> = {
  'pass-gate': 'opens for a ticket',
  'security-arch': 'walked through on purpose',
  'hanging-sign': 'over his head',
  'sliding-door': 'opens',
  door: 'opens',
  stage: 'stepped onto',
  staff: 'a mark for a person, not a thing',
  pergola: 'walked under; its posts are solid',
  rail: 'the flat terrace pergola, walked under',
  'brand-fitting': 'the escalator is ridden',
};

describe('drawn on the floor is solid', () => {
  it.each(Object.entries(INTERIORS))('in %s', (_place, interior) => {
    const obstacles = buildObstacles(interior);
    const spots = standSpots(interior.objects);
    const soft = interior.objects
      .filter((o) => (o.elevation ?? 0) < 0.05 && o.height >= STEP_OVER_M)
      .filter((o) => Math.min(o.width, o.depth) >= 0.1 && WALKED_THROUGH[o.kind] === undefined)
      .filter((o) => isWalkable(o.x, o.z, MOVEMENT.radius, obstacles))
      /* The one exception (`footprint.ts`): it stands where somebody stands to use a thing. */
      .filter((o) => blocksWalking(o, [], 0) === blocksWalking(o, spots, MOVEMENT.radius))
      .map((o) => `${o.kind} ${o.id}`);
    expect(soft).toEqual([]);
  });
});
