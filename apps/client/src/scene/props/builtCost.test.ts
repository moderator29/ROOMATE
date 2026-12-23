/**
 * What the flat's code-built props cost.
 *
 * A built prop is merged into the room's painted meshes, so it adds no draw
 * call: triangles are its whole price. This counts them the way the scene
 * builds them and holds the flat to a ceiling, so a prop rebuilt with real
 * curves cannot quietly spend the room's budget. `BUILT_COST=1` prints the
 * table by kind, for a before and after.
 */

import { describe, expect, it } from 'vitest';
import { FLAT_3B, furnitureModelFor, type InteriorDef } from '@roomate/content';
import { EVERY_BUILDER as BUILDERS } from './everyBuilder.testkit.ts';
import { geometryFor } from './shapes.tsx';

/** Triangles the flat's built props may spend, all rooms together. */
const FLAT_CEILING = 60_000;

function builtCost(interior: InteriorDef): Map<string, { objects: number; triangles: number }> {
  const byKind = new Map<string, { objects: number; triangles: number }>();
  for (const object of interior.objects) {
    if (furnitureModelFor(object) !== undefined) continue;
    let triangles = 0;
    for (const part of BUILDERS[object.kind](object)) {
      const geometry = geometryFor(part.shape);
      triangles += (geometry.index?.count ?? geometry.getAttribute('position').count) / 3;
      geometry.dispose();
    }
    const row = byKind.get(object.kind) ?? { objects: 0, triangles: 0 };
    byKind.set(object.kind, { objects: row.objects + 1, triangles: row.triangles + triangles });
  }
  return byKind;
}

describe('the cost of built props', () => {
  it('keeps the flat under its triangle ceiling', () => {
    const cost = builtCost(FLAT_3B);
    const total = [...cost.values()].reduce((sum, row) => sum + row.triangles, 0);
    if (process.env['BUILT_COST'] === '1') {
      const rows = [...cost].sort((a, b) => b[1].triangles - a[1].triangles);
      console.log(
        rows
          .map(
            ([kind, row]) => `${kind} x${String(row.objects)} ${String(Math.round(row.triangles))}`,
          )
          .join('\n'),
      );
      console.log(`total ${String(Math.round(total))}`);
    }
    expect(total).toBeLessThan(FLAT_CEILING);
  });
});
