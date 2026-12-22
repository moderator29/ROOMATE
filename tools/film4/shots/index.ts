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

/** The running order. A shot that is not here is not in the first cut. */
const ORDER = [
  'ridge',
  'map-day',
  'map-ride',
  'tub',
  'queue',
  'biscuit',
  'map-train',
  'platform',
  'taken-wide',
  'taken',
  'escalator',
  'map-dusk',
  'gate',
  'belted',
  'sunset',
  'lane',
  'glasshouse',
  'supper',
  'map-night',
  'dance-floor',
  'row-night',
  'hush',
  'down',
  'sits',
] as const;

const ALL: readonly FilmShot[] = [...ACTED, ...MAPS];

/** The film, in the order it is seen, each shot with its captions and its sound. */
export const SHOTS: readonly FilmShot[] = ORDER.map((id) => {
  const shot = ALL.find((one) => one.id === id);
  if (shot === undefined) throw new Error(`The running order names no such shot: ${id}`);
  return { ...shot, ...CUES[id] };
});
