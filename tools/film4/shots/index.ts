/** Every shot of The World, in the order of `docs/films/world/shots.md`. */

import type { CharacterId } from '../../../packages/content/src/index.ts';
import type { FilmShot } from '../../film/shot.ts';
import { CUES } from '../cues.ts';
import type { ActedShot } from '../shot.ts';
import { saying } from '../voices.ts';
import { AIRPORT } from './airport.ts';
import { CABIN } from './cabin.ts';
import { CLUB } from './club.ts';
import { COAST } from './coast.ts';
import { FLAT } from './flat.ts';
import { FLIGHTS } from './flights.ts';
import { HOMES } from './homes.ts';
import { LAKE } from './lake.ts';
import { MALL } from './mall.ts';
import { MAPS } from './maps.ts';
import { RAIL } from './rail.ts';
import { ROOMS } from './rooms.ts';
import { ROW } from './row.ts';
import { TOUR } from './tour.ts';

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
  ...FLIGHTS,
  ...ROOMS,
];

/** Who says which take to our faces, and when his mouth opens: the same second as in `cues.ts`. */
const SPOKEN: Readonly<Record<string, readonly [CharacterId, string, number]>> = {
  'flat-in': ['boss', 'F4-03', 5.5],
  queue: ['freeloader', 'F1-42', 0.4],
  taken: ['freeloader', 'F4-28', 2.4],
  belted: ['freeloader', 'F3-25', 0.4],
  sunset: ['freeloader', 'F4-36', 3.5],
  supper: ['freeloader', 'F4-41', 2.1],
  'flat-out': ['freeloader', 'F4-46', 2.7],
};

/** The running order. A shot that is not here is not in the film. */
const ORDER = [
  'descent',
  'flat-in',
  'ridge',
  'market-row',
  'walkers',
  'market-hall',
  'corner-shop',
  'bikes',
  'square',
  'reception',
  'ward',
  'hotel-lobby',
  'hotel-room',
  'up-row',
  'map-day',
  'map-ride',
  'green-above',
  'tub',
  'queue',
  'biscuit',
  'junction',
  'cab',
  'towers',
  'studio',
  'mall-entrance',
  'mall-atrium',
  'escalator',
  'fashion',
  'supermarket',
  'forkyard',
  'ninth-course',
  'dealer',
  'station-above',
  'concourse',
  'map-train',
  'platform',
  'taken-wide',
  'taken',
  'rail-aerial',
  'airport-aerial',
  'airport-hall',
  'check-in',
  'security',
  'gate',
  'apron',
  'passport',
  'blinds',
  'take-off',
  'tomato',
  'business',
  'belted',
  'coast-above',
  'tram',
  'beach',
  'beach-bar',
  'harbour-day',
  'yachts',
  'saloon',
  'speedboat',
  'cliffs',
  'sunset',
  'larkhill-above',
  'lane',
  'number-nine',
  'number-four',
  'glasshouse',
  'supper',
  'map-night',
  'club-street',
  'lampside',
  'club',
  'dance-floor',
  'long-night',
  'late',
  'row-night',
  'hush',
  'sits',
  'flat-out',
  'ascent',
] as const;

const ALL: readonly FilmShot[] = [...ACTED, ...MAPS, ...TOUR];

/** The film, in the order it is seen, each shot with its captions and its sound. */
export const SHOTS: readonly FilmShot[] = ORDER.map((id) => {
  const shot = ALL.find((one) => one.id === id);
  if (shot === undefined) throw new Error(`The running order names no such shot: ${id}`);
  const [who, take, from] = SPOKEN[id] ?? [];
  const at = shot.at;
  return {
    ...shot,
    ...(at === undefined || who === undefined || take === undefined || from === undefined
      ? {}
      : { at: (t: number) => saying(at(t), who, take, from, t) }),
    ...CUES[id],
  };
});
