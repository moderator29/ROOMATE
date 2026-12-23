/** Every shot of The World, in the order of `docs/films/world/shots.md`. */

import type { CharacterId } from '../../../packages/content/src/index.ts';
import type { Grade } from '../../film/grade.ts';
import type { FilmShot } from '../../film/shot.ts';
import { CUES } from '../cues.ts';
import type { ActedShot } from '../shot.ts';
import { saying } from '../voices.ts';
import { AIRPORT } from './airport.ts';
import { CABIN } from './cabin.ts';
import { CLUB } from './club.ts';
import { COAST } from './coast.ts';
import { FLAT } from './flat.ts';
import { DAY, FLIGHTS } from './flights.ts';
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
  'descent-hold',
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
  'forkyard',
  'ninth-course',
  'dealer',
  'station-above',
  'concourse',
  'map-train',
  'platform',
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
  'tram',
  'beach',
  'beach-bar',
  'harbour-day',
  'yachts',
  'saloon',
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
  'late',
  'row-night',
  'hush',
  'sits',
  'flat-out',
  'ascent',
] as const;

/** A little more light and colour, evenly: rooms and views come off the page a shade flat. */
const ROOM = { curve: '0/0 0.1/0.1 0.4/0.46 0.75/0.86 1/1', saturation: 1.18 } as const;
/** Inside a car on a grey winter street: their faces come up out of the shade. */
const CAR = { curve: '0/0 0.08/0.12 0.25/0.4 0.6/0.77 0.85/0.94 1/1', saturation: 1.16 } as const;
/** The airfield late in the day, with the sun behind the terminal. */
const FIELD = { curve: '0/0 0.1/0.13 0.4/0.6 0.7/0.93 1/1', saturation: 1.12 } as const;
const OWN: Readonly<Record<string, Grade>> = {
  'market-row': DAY,
  walkers: DAY,
  junction: CAR,
  cab: CAR,
  'airport-aerial': FIELD,
  apron: FIELD,
  lane: FIELD,
  'larkhill-above': { curve: '0/0 0.2/0.08 0.45/0.5 0.65/0.86 1/1', saturation: 1.02 },
  bikes: { curve: '0/0 0.15/0.1 0.45/0.5 0.8/0.88 1/1', saturation: 1.2 },
  sits: { curve: '0/0 0.1/0.12 0.4/0.5 0.75/0.86 1/1', saturation: 1.12 },
};
/** The map is the game's own page, with its own colours. */
const gradeOf = (shot: FilmShot): Grade | undefined =>
  shot.grade ?? OWN[shot.id] ?? (shot.stage === 'play' ? undefined : ROOM);

const ALL: readonly FilmShot[] = [...ACTED, ...MAPS, ...TOUR];

/** The film, in the order it is seen, each shot with its captions and its sound. */
export const SHOTS: readonly FilmShot[] = ORDER.map((id) => {
  const shot = ALL.find((one) => one.id === id);
  if (shot === undefined) throw new Error(`The running order names no such shot: ${id}`);
  const [who, take, from] = SPOKEN[id] ?? [];
  const at = shot.at;
  const grade = gradeOf(shot);
  return {
    ...shot,
    ...(grade === undefined ? {} : { grade }),
    ...(at === undefined || who === undefined || take === undefined || from === undefined
      ? {}
      : { at: (t: number) => saying(at(t), who, take, from, t) }),
    ...CUES[id],
  };
});
