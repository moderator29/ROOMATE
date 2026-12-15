/**
 * The hall's inner ceiling: a warm vault just under the kit's metal roof,
 * with long lines of light running the length of the hall, so looking up inside reads as a lit terminal ceiling, not
 * the underside of a sheet of metal.
 *
 * It follows the roof's own curve (`flight/shell.ts`: walls 4.5 m, eaves
 * 2.5 m above them, a 6 m rise over the hall's 20 m depth), so it is never
 * lower than the roof the camera already sees past.
 */

import { useMemo } from 'react';
import { Structure } from './structure.ts';
import { StructureMeshes } from './StructureMeshes.tsx';

const HALL = { x0: 0.3, x1: 49.7, z0: 14.3, z1: 33.7, eaves: 4.45, rise: 5.5 } as const;

/** The ceiling's height at a point across the hall. */
function heightAt(z: number): number {
  const u = ((z - HALL.z0) / (HALL.z1 - HALL.z0)) * 2 - 1;
  return HALL.eaves + HALL.rise * (1 - u * u);
}

function buildCeiling(): Structure {
  const s = new Structure();
  s.vault('ceiling', HALL.x0, HALL.x1, HALL.z0, HALL.z1, HALL.eaves, HALL.rise, 20);
  /* Lines of light along the hall. */
  for (const z of [16.6, 19.2, 21.8, 24, 26.2, 28.8, 31.4]) {
    s.box(
      'lit',
      [(HALL.x0 + HALL.x1) / 2, heightAt(z) - 0.12, z],
      [HALL.x1 - HALL.x0 - 2, 0.06, 0.22],
    );
  }
  return s;
}

export function HallCeiling(): React.JSX.Element {
  const parts = useMemo(() => buildCeiling().build(), []);
  return <StructureMeshes parts={parts} name="airport-hall-ceiling" shadows={false} />;
}
