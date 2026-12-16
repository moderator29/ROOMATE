/**
 * Morning over the Row: the lens drops out of a winter sky straight down
 * the street, between the roofs, past the street lamps and the crowd, onto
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
/** The middle of the street in front of it, open sky all the way up. */
const STREET_Z = 26;

const SHOTS: readonly Shot[] = [
  {
    from: T(0),
    to: T(99),
    drift: 0.04,
    keys: [
      /* Straight down the street's own air, so the lens never passes through a tower. */
      { t: T(0), pos: [HOME.x + 12, 92, STREET_Z + 4], look: [HOME.x - 2, 0, HOME.z - 4], fov: 48 },
      {
        t: T(2.6),
        pos: [HOME.x + 11, 48, STREET_Z + 5],
        look: [HOME.x - 1, 4, HOME.z - 2],
        fov: 44,
      },
      { t: T(5.0), pos: [HOME.x + 9, 17, STREET_Z + 5.5], look: [HOME.x, 7, HOME.z], fov: 40 },
      {
        t: T(6.8),
        pos: [HOME.x + 7, 7.2, HOME.z + 15],
        look: [HOME.x - 0.5, FLAT_Y - 1.2, HOME.z],
        fov: 38,
      },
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
