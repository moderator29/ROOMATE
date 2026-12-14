/**
 * Every activity anchor the Overnight offers Lane 18 is inside its place,
 * uses a prop that exists there, and can be walked to from the way in.
 */

import { describe, expect, it } from 'vitest';
import {
  MOVEMENT,
  OVERNIGHT_ANCHORS,
  OVERNIGHT_POOL,
  OVERNIGHT_SERVICE_ANCHORS,
  freeAnchor,
  interiorAt,
  type InteriorDef,
} from '@roomate/content';
import { buildObstacles } from '../world/obstacles.js';
import { isWalkable } from '../world/collision.js';

const STEP = 0.25;

/** Every floor cell reachable on foot from the place's first spawn point. */
function reachable(interior: InteriorDef): (x: number, z: number) => boolean {
  const obstacles = buildObstacles(interior);
  const cols = Math.ceil(interior.width / STEP);
  const rows = Math.ceil(interior.depth / STEP);
  const seen = new Uint8Array(cols * rows);
  const walk = (c: number, r: number): boolean =>
    c >= 0 &&
    r >= 0 &&
    c < cols &&
    r < rows &&
    isWalkable((c + 0.5) * STEP, (r + 0.5) * STEP, MOVEMENT.radius, obstacles);
  const spawn = interior.spawnPoints[0] ?? { x: 0, z: 0 };
  const queue: [number, number][] = [[Math.floor(spawn.x / STEP), Math.floor(spawn.z / STEP)]];
  while (queue.length > 0) {
    const next = queue.pop();
    if (next === undefined) break;
    const [c, r] = next;
    if (!walk(c, r) || seen[r * cols + c] === 1) continue;
    seen[r * cols + c] = 1;
    queue.push([c + 1, r], [c - 1, r], [c, r + 1], [c, r - 1]);
  }
  return (x, z) => {
    const c = Math.floor(x / STEP);
    const r = Math.floor(z / STEP);
    for (let dc = -1; dc <= 1; dc += 1) {
      for (let dr = -1; dr <= 1; dr += 1) {
        if (seen[(r + dr) * cols + (c + dc)] === 1) return true;
      }
    }
    return false;
  };
}

const ALL = [...OVERNIGHT_ANCHORS, ...OVERNIGHT_SERVICE_ANCHORS];

describe('the Overnight’s activity anchors (ACTIVITIES.md §5)', () => {
  it('names every anchor once', () => {
    const ids = ALL.map((anchor) => anchor.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('stands every anchor inside its place, on a prop that is there', () => {
    for (const anchor of ALL) {
      const interior = interiorAt(anchor.place);
      expect(interior, anchor.id).not.toBeNull();
      if (interior === null) continue;
      for (const point of [anchor.at, anchor.approach]) {
        expect(point.x, anchor.id).toBeGreaterThan(0);
        expect(point.x, anchor.id).toBeLessThan(interior.width);
        expect(point.z, anchor.id).toBeGreaterThan(0);
        expect(point.z, anchor.id).toBeLessThan(interior.depth);
      }
      if (anchor.prop !== null) {
        expect(
          interior.objects.some((object) => object.id === anchor.prop),
          `${anchor.id}: ${anchor.prop}`,
        ).toBe(true);
      }
      expect(anchor.capacity).toBeGreaterThanOrEqual(1);
    }
  });

  it('can walk to every anchor from the way in', () => {
    const places = new Map<string, (x: number, z: number) => boolean>();
    for (const anchor of ALL) {
      const interior = interiorAt(anchor.place);
      if (interior === null) continue;
      const can = places.get(anchor.place) ?? reachable(interior);
      places.set(anchor.place, can);
      expect(can(anchor.approach.x, anchor.approach.z), `${anchor.id} cannot be reached`).toBe(
        true,
      );
    }
  });

  it('puts every swimming anchor in the water', () => {
    for (const anchor of ALL.filter((a) => a.pose === 'swim')) {
      expect(Math.abs(anchor.at.x - OVERNIGHT_POOL.x), anchor.id).toBeLessThan(
        OVERNIGHT_POOL.width / 2 - OVERNIGHT_POOL.coping,
      );
      expect(Math.abs(anchor.at.z - OVERNIGHT_POOL.z), anchor.id).toBeLessThan(
        OVERNIGHT_POOL.depth / 2 - OVERNIGHT_POOL.coping,
      );
    }
  });

  it('offers the kinds the rooftop and the pool need, and hands out a set in order', () => {
    const kinds = new Set(OVERNIGHT_ANCHORS.map((anchor) => anchor.kind));
    for (const kind of ['roof-lift', 'roof-terrace', 'amphitheatre-step', 'pool-lane'] as const) {
      expect(kinds.has(kind), kind).toBe(true);
    }
    const first = freeAnchor(OVERNIGHT_ANCHORS[0]?.place ?? '', 'pool-lane', []);
    expect(first?.id).toBe('pool-lane-1');
    expect(freeAnchor(first?.place ?? '', 'pool-lane', ['pool-lane-1'])?.id).toBe('pool-lane-2');
  });
});
