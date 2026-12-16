/**
 * Tactile paving from the kit's runs: guide lines as raised bars along the
 * walk, warning pads as a grid of domes, both in the tactile yellow. Two
 * instanced batches for a whole place.
 */

import { useMemo } from 'react';
import type { Material } from 'three';
import type { TactileRun } from '@roomate/content';
import { Many, type Piece } from '../rail/parts.tsx';

const BAR_W = 0.035;
const BAR_H = 0.006;
/** Domes on a 6 cm grid. */
const DOME_PITCH = 0.06;
const DOME = 0.03;

/** The strips under the bars and domes, and the bars and domes themselves. */
export function tactilePieces(runs: readonly TactileRun[]): { base: Piece[]; relief: Piece[] } {
  const base: Piece[] = [];
  const relief: Piece[] = [];
  for (const run of runs) {
    const dx = run.to[0] - run.from[0];
    const dz = run.to[1] - run.from[1];
    const length = Math.hypot(dx, dz);
    if (length < 0.01) continue;
    const turn = Math.atan2(dx, dz);
    const mx = (run.from[0] + run.to[0]) / 2;
    const mz = (run.from[1] + run.to[1]) / 2;
    base.push({ at: [mx, 0.003, mz], size: [run.width, 0.006, length], turn });
    const ax = dx / length;
    const az = dz / length;
    /* Across the walk: (az, -ax). */
    if (run.kind === 'guide') {
      const bars = Math.max(2, Math.round(run.width / 0.075));
      for (let i = 0; i < bars; i += 1) {
        const off = (i - (bars - 1) / 2) * (run.width / bars);
        relief.push({
          at: [mx + az * off, 0.006 + BAR_H / 2, mz - ax * off],
          size: [BAR_W, BAR_H, length - 0.04],
          turn,
        });
      }
    } else {
      const across = Math.max(1, Math.floor(run.width / DOME_PITCH));
      const along = Math.max(1, Math.floor(length / DOME_PITCH));
      for (let i = 0; i < across; i += 1) {
        for (let j = 0; j < along; j += 1) {
          const off = (i - (across - 1) / 2) * (run.width / across);
          const t = (j + 0.5) / along - 0.5;
          relief.push({
            at: [mx + az * off + ax * t * length, 0.008, mz - ax * off + az * t * length],
            size: [DOME, 0.01, DOME],
          });
        }
      }
    }
  }
  return { base, relief };
}

export function Tactile({
  runs,
  material,
}: {
  readonly runs: readonly TactileRun[];
  readonly material: Material;
}): React.JSX.Element {
  const pieces = useMemo(() => tactilePieces(runs), [runs]);
  return (
    <group>
      <Many pieces={pieces.base} material={material} castShadow={false} />
      <Many pieces={pieces.relief} material={material} castShadow={false} />
    </group>
  );
}
