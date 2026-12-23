/**
 * What the loft's built pieces cost. They are merged into the room's painted
 * meshes, so triangles are their whole price, and the room draws them twice:
 * once in the picture and, when the light moves, once in the key's shadow. `BUILT_COST=1` prints
 * the table by object.
 */

import { describe, expect, it } from 'vitest';
import { furnitureModelFor, LOFT_3B } from '@roomate/content';
import { EVERY_BUILDER as BUILDERS } from '../props/everyBuilder.testkit.ts';
import { geometryFor } from '../props/shapes.tsx';

/**
 * Triangles each room's built pieces may spend. The frame's own limits are
 * `HOME_BUDGET`, and `tools/world/shoot-home.ts` holds a still to them; from
 * the kitchen the living room is in the picture too.
 */
const CEILINGS = [
  ['loft-living', 56_000],
  ['loft-kitchen', 26_000],
] as const;

describe.each(CEILINGS)('%s', (room, ceiling) => {
  it('keeps its built pieces under their triangle ceiling', () => {
    const rows = LOFT_3B.objects
      .filter((o) => o.room === room && furnitureModelFor(o) === undefined)
      .map((object) => {
        const triangles = BUILDERS[object.kind](object).reduce((sum, part) => {
          const geometry = geometryFor(part.shape);
          return sum + (geometry.index?.count ?? geometry.getAttribute('position').count) / 3;
        }, 0);
        return { id: object.id, triangles };
      })
      .sort((a, b) => b.triangles - a.triangles);
    const total = rows.reduce((sum, row) => sum + row.triangles, 0);
    if (process.env['BUILT_COST'] === '1') {
      console.log(
        [...rows.map((r) => `${r.id} ${String(r.triangles)}`), `total ${String(total)}`].join('\n'),
      );
    }
    expect(total).toBeLessThan(ceiling);
  });
});
