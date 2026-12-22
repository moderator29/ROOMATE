/** Every shot of The World, in the order of `docs/films/world/shots.md`. */

import type { FilmShot } from '../shot.ts';
import { AIRPORT } from './airport.ts';
import { CLUB } from './club.ts';
import { COAST } from './coast.ts';
import { FLAT } from './flat.ts';
import { HOMES } from './homes.ts';
import { LAKE } from './lake.ts';
import { MALL } from './mall.ts';
import { RAIL } from './rail.ts';
import { ROW } from './row.ts';

export const SHOTS: readonly FilmShot[] = [
  ...ROW,
  ...LAKE,
  ...RAIL,
  ...MALL,
  ...HOMES,
  ...AIRPORT,
  ...COAST,
  ...CLUB,
  ...FLAT,
];
