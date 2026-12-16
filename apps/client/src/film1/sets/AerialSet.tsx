/**
 * Morning over the Row: the lens comes down out of a winter sky, over the
 * roofs and the towers, past the street lamps and the crowd, and settles on
 * the third floor of Number 14 — Flat 3B's window — where the morning
 * inside begins. The game's own street, lit for a quarter past eight.
 */

import { meetSet } from '@roomate/content';
import { FilmStage } from '../../film3/FilmStage.tsx';
import type { Shot } from '../../film3/ShotCamera.tsx';
import { WinterRow } from '../../film3/sets/WinterRow.tsx';
import { filmSeconds } from '../clock.ts';

const SET = meetSet('aerial');
const T = (s: number): number => SET.from + s;

/** Number 14's front, and Flat 3B's windows on its third floor. */
const HOME = { x: -18.3, z: 16.7 } as const;
const FLAT_Y = 10.6;

const SHOTS: readonly Shot[] = [
  {
    from: T(0),
    to: T(99),
    drift: 0.04,
    keys: [
      { t: T(0), pos: [HOME.x + 64, 72, HOME.z + 84], look: [HOME.x - 4, 6, HOME.z - 6], fov: 46 },
      { t: T(2.6), pos: [HOME.x + 34, 38, HOME.z + 44], look: [HOME.x - 2, 9, HOME.z - 2], fov: 42 },
      { t: T(5.0), pos: [HOME.x + 14, 12, HOME.z + 22], look: [HOME.x, 8, HOME.z], fov: 40 },
      { t: T(6.8), pos: [HOME.x + 7, 7.2, HOME.z + 15], look: [HOME.x - 0.5, FLAT_Y - 1.2, HOME.z], fov: 38 },
    ],
  },
];

export function AerialSet(): React.JSX.Element {
  return (
    <FilmStage shots={SHOTS} tone="agx" exposure={1.0} seconds={filmSeconds}>
      <WinterRow hour={8.3} viewer={{ x: HOME.x, z: HOME.z + 8 }} />
    </FilmStage>
  );
}
