/** Every shot of The World, in the order of `docs/films/world/shots.md`. */

import type { FilmShot } from '../../film/shot.ts';
import { CUES } from '../cues.ts';
import type { ActedShot } from '../shot.ts';
import { AIRPORT } from './airport.ts';
import { CABIN } from './cabin.ts';
import { CLUB } from './club.ts';
import { COAST } from './coast.ts';
import { FLAT } from './flat.ts';
import { HOMES } from './homes.ts';
import { LAKE } from './lake.ts';
import { MALL } from './mall.ts';
import { MAPS } from './maps.ts';
import { RAIL } from './rail.ts';
import { ROW } from './row.ts';

/** The shots on the photographer's stage, for `tools/film4/stage.ts`. */
export const ACTED: readonly ActedShot[] = [
  ...ROW,
  ...LAKE,
  ...RAIL,
  ...MALL,
  ...HOMES,
  ...AIRPORT,
  ...CABIN,
  ...COAST,
  ...CLUB,
  ...FLAT,
];

export const SHOTS: readonly FilmShot[] = [...ACTED, ...MAPS].map((shot) => ({
  ...shot,
  ...CUES[shot.id],
}));
