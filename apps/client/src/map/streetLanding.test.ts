/**
 * Every journey that ends on the street ends somewhere a raccoon can stand.
 *
 * Travelling to Block D, G or H used to put the player inside the building
 * the street generator had put on that spot — the world graph's arrival and
 * the generator's buildings had never been checked against each other — and
 * the camera with them, so the screen was one flat wall. This walks every
 * place in the world graph, and every one that lands on the street must be
 * clear of every obstacle box by the landing clearance.
 */

import { describe, expect, it } from 'vitest';
import { SEED_DISTRICT, TRAVEL_LANDING } from '@roomate/content';
import { MARKET_ROW_OBSTACLES } from '../world/marketRow.ts';
import { WORLD } from '../world/place/arrive.ts';
import { nodeOf, reachable, targetFor } from './travelWorld.ts';

describe('landing on the street', () => {
  const onStreet = [...WORLD.nodes.keys()]
    .map((id) => ({ id, target: targetFor(id) }))
    .filter((row) => row.target !== null && row.target.place === SEED_DISTRICT);

  it('covers the blocks that used to land inside a building', () => {
    const ids = onStreet.map((row) => row.id);
    for (const block of ['block-d', 'block-g', 'block-h']) {
      expect(ids).toContain(`${SEED_DISTRICT}/${block}`);
    }
  });

  it.each(onStreet.map((row) => [row.id, row.target] as const))(
    '%s lands clear of every wall',
    (_id, target) => {
      const at = target?.landing;
      expect(at).toBeDefined();
      if (at === undefined) return;
      const margin = TRAVEL_LANDING.clearanceM - 1e-6;
      const inside = MARKET_ROW_OBSTACLES.boxes.filter(
        (box) =>
          at.x > box.minX - margin &&
          at.x < box.maxX + margin &&
          at.z > box.minZ - margin &&
          at.z < box.maxZ + margin,
      );
      expect(inside).toEqual([]);
    },
  );

  /*
   * The root of it: eight blocks wrote their arrival in district metres,
   * and travel adds the block's position on, so the landing was at twice
   * the lot's distance from the centre of the Row. The clearance search
   * would hide that by finding some pavement somewhere; this does not let
   * it. Every block lands beside its own lot.
   */
  it.each([...'abcdefghi'].map((letter) => `${SEED_DISTRICT}/block-${letter}`))(
    '%s lands beside its own lot',
    (id) => {
      const node = nodeOf(id);
      const at = targetFor(id)?.landing;
      expect(node).not.toBeNull();
      expect(at).toBeDefined();
      if (node === null || at === undefined) return;
      const reach = Math.max(node.size.width, node.size.depth) / 2 + 8;
      expect(Math.hypot(at.x - node.position.x, at.z - node.position.z)).toBeLessThan(reach);
    },
  );

  it('still offers every block on the Row', () => {
    for (const block of 'abcdefghi')
      expect(reachable(`${SEED_DISTRICT}/block-${block}`)).toBe(true);
  });
});
