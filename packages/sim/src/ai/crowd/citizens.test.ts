/**
 * Who the crowd is made of.
 *
 * `CrowdKind.heightScale` sat in the schema from the day the kinds were
 * written and was read by nobody, so every kind of townsperson came out
 * exactly as tall as a raccoon and a street of four kinds was a street of
 * one silhouette with different heads on it. This is the test that keeps it
 * wired up.
 */

import { describe, expect, it } from 'vitest';
import { CROWD_KINDS, CROWD_LOOKS } from '@roomate/content';
import { makeCitizens } from './citizens.js';
import type { CrowdGround } from './ground.js';

const ground: CrowdGround = {
  ways: [
    {
      id: 'ring',
      points: [
        { x: 0, z: 0 },
        { x: 10, z: 0 },
        { x: 10, z: 10 },
        { x: 0, z: 10 },
      ],
    },
  ],
  stations: [
    { id: 'door', kind: 'home', x: 1, z: 1, facing: 0, way: 0, at: 0 },
    { id: 'office', kind: 'work', x: 9, z: 1, facing: 0, way: 0, at: 1 },
    { id: 'counter', kind: 'market', x: 9, z: 9, facing: 0, way: 0, at: 2 },
    { id: 'bench', kind: 'green', x: 5, z: 9, facing: 0, way: 0, at: 2 },
    { id: 'shop', kind: 'errand', x: 1, z: 9, facing: 0, way: 0, at: 3 },
  ],
};

const mean = (list: readonly number[]): number =>
  list.reduce((sum, value) => sum + value, 0) / Math.max(1, list.length);

function heightsByKind(count = 400): Map<string, number[]> {
  const out = new Map<string, number[]>();
  for (const citizen of makeCitizens('kinds-test', ground, count)) {
    const heights = out.get(citizen.look.kind.id) ?? [];
    heights.push(citizen.look.height);
    out.set(citizen.look.kind.id, heights);
  }
  return out;
}

describe('a citizen look', () => {
  it('puts every kind in the table on the street', () => {
    const byKind = heightsByKind();
    for (const kind of CROWD_KINDS) {
      expect(byKind.get(kind.id)?.length ?? 0, `no ${kind.id} in four hundred`).toBeGreaterThan(0);
    }
  });

  it('builds a kind at its own height, not only its own head', () => {
    const byKind = heightsByKind();
    for (const kind of CROWD_KINDS) {
      const average = mean(byKind.get(kind.id) ?? []);
      // The kind's scale on top of the cast's own narrow range of builds.
      expect(average / kind.heightScale).toBeGreaterThan(CROWD_LOOKS.height.min * 0.95);
      expect(average / kind.heightScale).toBeLessThan(CROWD_LOOKS.height.max * 1.05);
    }
  });

  it('makes the shorter kind shorter than the taller one', () => {
    const byKind = heightsByKind();
    expect(mean(byKind.get('townsfolk-stout') ?? [])).toBeLessThan(
      mean(byKind.get('townsfolk') ?? []),
    );
  });

  it('is the same crowd on every device', () => {
    const once = makeCitizens('kinds-test', ground, 40);
    const again = makeCitizens('kinds-test', ground, 40);
    expect(once).toEqual(again);
  });
});
