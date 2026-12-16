/**
 * Film 4, "The World", the showcase (founder, 16 December: "capture
 * everywhere like viewing the world seeing everything ... like drone
 * entering everywhere"): one slow drone move a shot through every area,
 * day into night, soft music and each place's own sound, no voice, and the
 * title card at the end. Rendered by `tools/film4/`.
 *
 * Each shot opens a page of the client with its own query (the place, the
 * hour, the view) and `&film=world&shot=<id>`, and the lens
 * (`apps/client/src/film4/WorldLens.tsx`) flies its move:
 * - `keys`: through world positions, eased at the ends;
 * - `push`, `crane`, `orbit`: from wherever the page's own view stands the
 *   camera, so a harness's tested framing is the first frame.
 */

export type WorldVec = readonly [number, number, number];

export interface WorldKey {
  /** Shot seconds. */
  readonly t: number;
  readonly pos: WorldVec;
  readonly look: WorldVec;
  readonly fov?: number;
}

export type WorldMove =
  | { readonly kind: 'keys'; readonly keys: readonly WorldKey[] }
  /** In along the view, metres, rising `rise` and turning `pan` degrees on the way. */
  | {
      readonly kind: 'push';
      readonly metres: number;
      readonly rise?: number;
      readonly pan?: number;
    }
  /** Up, metres, still looking at the same point (`focus` metres ahead), easing back `back`. */
  | {
      readonly kind: 'crane';
      readonly metres: number;
      readonly back?: number;
      readonly focus?: number;
    }
  /** Round the point `focus` metres ahead, degrees (positive anticlockwise from above). */
  | { readonly kind: 'orbit'; readonly degrees: number; readonly focus: number }
  /**
   * At eye height where the page's camera was looking (the game's own
   * camera looks at the player's spot): a walk ahead, metres, turning `pan`.
   */
  | {
      readonly kind: 'walk';
      readonly metres: number;
      readonly pan?: number;
      readonly eye?: number;
    }
  /** The page's own camera, which moves itself (a car's dash lens on the road, a scripted film lens). */
  | { readonly kind: 'hold' };

export interface WorldShot {
  readonly id: string;
  /** The page under the client's root, and what is added to its query. */
  readonly page: string;
  readonly query: string;
  readonly seconds: number;
  readonly move: WorldMove;
  /**
   * The place's own sound under the music, layered, from
   * `apps/client/public/assets/audio` (no extension).
   */
  readonly sound: readonly string[];
  /** A stretch of film 3 ("Take Off") instead, in its seconds: its own lens, rendered by its tool. */
  readonly film3?: { readonly from: number; readonly to: number };
}

/** The city's keys, from film 2's tested lines over Market Row (`pitch2.ts`). */
const ROW_EAST: readonly WorldKey[] = [
  { t: 0, pos: [70, 78, 30], look: [-18, 0, 18] },
  { t: 3.5, pos: [30, 36, 26], look: [-18, 3, 17.5] },
  { t: 7, pos: [2, 11, 25.4], look: [-18.5, 3, 17] },
];
const HALL_DESCENT: readonly WorldKey[] = [
  { t: 0, pos: [140, 90, 30], look: [44, 0, 9] },
  { t: 3, pos: [110, 60, 28], look: [44, 2, 10] },
  { t: 6, pos: [86, 36, 26.5], look: [44, 3, 11] },
];
const CLUB_DESCENT: readonly WorldKey[] = [
  { t: 0, pos: [-30, 72, 34], look: [-84, 0, -24] },
  { t: 3, pos: [-52, 40, 9], look: [-86, 2, -30] },
  { t: 6, pos: [-70, 16, -12], look: [-88.6, 3, -35] },
];
const ROW_DOWN: readonly WorldKey[] = [
  { t: 0, pos: [-18, 95, 26.5], look: [-18, 0, 19] },
  { t: 3, pos: [-17, 52, 26.2], look: [-18, 2, 18] },
  { t: 5.5, pos: [-15, 30, 26], look: [-18, 2, 18] },
];
const SHOPFRONT: readonly WorldKey[] = [
  { t: 0, pos: [-6, 1.6, 28.5], look: [-18, 1.6, 18] },
  { t: 3, pos: [-11, 1.5, 24.6], look: [-18.4, 1.3, 18.2] },
  { t: 5.5, pos: [-14.6, 1.4, 22.6], look: [-18.6, 1.2, 18.3] },
];

const SQ = { x: -82, z: -9 } as const;
/** Eye level across Fairlight Square, a walker's line (`pitch2.ts`). */
const SQUARE_WALK: readonly WorldKey[] = [
  { t: 0, pos: [SQ.x - 12, 2.2, SQ.z + 14], look: [SQ.x, 1.5, SQ.z] },
  { t: 5, pos: [SQ.x - 5, 1.7, SQ.z + 6.5], look: [SQ.x + 1, 1.3, SQ.z] },
];
/** The small hours: straight down over the Row, then level with the one lit window. */
const LATE_DESCENT: readonly WorldKey[] = [
  { t: 0, pos: [-18, 95, 26.5], look: [-18, 0, 19] },
  { t: 3, pos: [-16, 40, 26], look: [-18, 2, 18] },
  { t: 6, pos: [-10, 9, 25.5], look: [-18.3, 4, 17.3] },
];
/** Gull Point's granite headland from the sea, sliding along the cliffs. */
const CLIFFS: readonly WorldKey[] = [
  { t: 0, pos: [-170, 16, -300], look: [-420, 10, -190] },
  { t: 6, pos: [-250, 9, -300], look: [-470, 14, -160] },
];

const CITY = 'play&at=home-kerb&debug=1';
const COAST = 'district=coast&panel=off';

function shot(
  id: string,
  page: string,
  query: string,
  seconds: number,
  move: WorldMove,
  sound: readonly string[],
): WorldShot {
  return { id, page, query, seconds, move, sound };
}

const push = (metres: number, rise = 0, pan = 0): WorldMove => ({
  kind: 'push',
  metres,
  rise,
  pan,
});
const crane = (metres: number, back = 0, focus = 12): WorldMove => ({
  kind: 'crane',
  metres,
  back,
  focus,
});
const keys = (list: readonly WorldKey[]): WorldMove => ({ kind: 'keys', keys: list });
const walk = (metres: number, pan = 0, eye = 1.5): WorldMove => ({
  kind: 'walk',
  metres,
  pan,
  eye,
});
const HOLD: WorldMove = { kind: 'hold' };

/**
 * About seven minutes: drone lines and eye-level walks, day into night, so
 * it builds: the city at dusk, home, out by day (traffic, park, river,
 * station and trains, mall, restaurants), the hospital, the airport and the
 * flight, the drive to the coast, the sea and the yachts, then the night.
 * Each place earns its few seconds; nothing is shown twice from one angle.
 */
export const WORLD_SHOTS: readonly WorldShot[] = [
  /* The opener: dusk over the towers, down into the banner-lined Row. */
  shot('skyline', 'index.html', `${CITY}&hour=18.3`, 6, keys(HALL_DESCENT), [
    'tone-night-city',
    'wind-light',
  ]),
  shot('market-row', 'index.html', `${CITY}&hour=17.2`, 6, keys(ROW_EAST), [
    'tone-market',
    'walla-out-busy',
  ]),
  shot('shopfront', 'index.html', `${CITY}&hour=17.6`, 5, keys(SHOPFRONT), [
    'tone-street',
    'walla-out-sparse',
  ]),
  shot('square', 'index.html', 'play&at=square&debug=1&hour=18.4', 5, keys(SQUARE_WALK), [
    'tone-square-night',
    'walla-out-sparse',
  ]),
  shot('dusk-corner', 'districts.html', 'district=corner&view=corner&panel=off', 5, push(5, 0.3), [
    'tone-street',
    'car-pass',
  ]),
  shot('dusk-above', 'districts.html', 'district=corner&view=above&panel=off', 5, push(18, -5, 8), [
    'tone-night-city',
    'wind-light',
  ]),
  /* Home: the flat, the plaza below, a showroom of homes. */
  shot('flat', 'index.html', 'play&debug=1&hour=9', 5, walk(1.4, 8), ['tone-room', 'kettle']),
  shot('flat-window', 'index.html', 'play&debug=1&hour=9.2', 4.5, walk(0.6, -24, 1.3), [
    'tone-room',
    'bird-1',
  ]),
  shot('showroom', 'index.html', 'play&at=keyturn&debug=1&hour=10', 5, walk(2, 10), [
    'tone-room',
    'shop-bell',
  ]),
  shot(
    'lease',
    'index.html',
    'play&at=short-lease-glasswharf&debug=1&hour=10',
    4.5,
    walk(1.5, -8),
    ['tone-room', 'typing'],
  ),
  /* Out by day: the traffic and the lights, the crossings, the park and the river. */
  shot('crossing', 'index.html', `${CITY}&hour=12.5`, 5, keys(ROW_DOWN), [
    'tone-ring-road',
    'car-pass',
  ]),
  shot('traffic', 'transit.html', 'view=street&hours=12&panel=off', 5, push(4, 0.3), [
    'tone-ring-road',
    'bus-pass',
  ]),
  shot('junction', 'transit.html', 'view=block&hours=8.5&panel=off', 5, push(10, 2), [
    'tone-ring-road',
    'horn-car',
  ]),
  shot('park-street', 'districts.html', 'district=park&view=street&panel=off', 5, push(6, 0.6), [
    'tone-garden',
    'walla-out-sparse',
  ]),
  shot('park', 'districts.html', 'district=park&view=deck&panel=off', 5, push(7, 0.5, 6), [
    'tone-garden',
    'bird-2',
  ]),
  shot('park-above', 'districts.html', 'district=park&view=above&panel=off', 5, push(20, -6), [
    'wind-light',
    'tone-birdsong',
  ]),
  shot('river', 'districts.html', 'district=lake&view=lake&panel=off', 5.5, push(8, 0.8), [
    'tone-river',
    'bird-3',
  ]),
  shot('lake-street', 'districts.html', 'district=lake&view=street&panel=off', 5, push(6), [
    'tone-street',
    'tone-river',
  ]),
  shot('lake-above', 'districts.html', 'district=lake&view=above&panel=off', 5, push(22, -4, -8), [
    'tone-river',
    'wind-light',
  ]),
  /* The station and the trains. */
  shot('rail-aerial', 'rail.html', 'view=aerial&panel=off', 5, push(30, -8), [
    'train-run',
    'wind-light',
  ]),
  shot('station-quarter', 'districts.html', 'district=station&view=edge&panel=off', 5, push(6), [
    'train-run',
    'tone-street',
  ]),
  shot('station-below', 'districts.html', 'district=station&view=below&panel=off', 5, push(8, 1), [
    'train-run',
    'tone-street',
  ]),
  shot('rail-forecourt', 'rail.html', 'view=forecourt&panel=off', 5, push(7, 1), [
    'walla-out-busy',
    'radio/STN-03',
  ]),
  shot('concourse', 'rail.html', 'view=concourse&panel=off', 5, push(4, 0.2, -6), [
    'walla-in-busy',
    'radio/STN-01',
  ]),
  shot('platform', 'rail.html', 'view=platform&panel=off', 5.5, push(6, 0, 6), [
    'train-brakes',
    'radio/STN-02',
  ]),
  shot('train', 'rail.html', 'view=interior&panel=off', 5, push(2.5), [
    'train-cabin',
    'radio/STN-04',
  ]),
  /* The mall: the doors, the atrium, the shops, the food. */
  shot('mall-entrance', 'mall.html', 'view=entrance&panel=off', 5, push(6), [
    'tone-atrium',
    'walla-in-busy',
  ]),
  shot('mall-atrium', 'mall.html', 'view=atrium&panel=off', 5.5, crane(5, 2, 25), [
    'tone-atrium',
    'escalator-hum',
  ]),
  shot('mall-escalator', 'mall.html', 'view=escalator&panel=off', 5, push(4, 1.2), [
    'escalator-hum',
    'walla-in-busy',
  ]),
  shot('mall-gallery', 'mall.html', 'view=gallery&panel=off', 5, push(6, 0, -6), [
    'tone-atrium',
    'walla-in-sparse',
  ]),
  shot('fashion', 'mall.html', 'view=fashion&panel=off', 4.5, push(3), ['tone-atrium', 'cloth']),
  shot('phones', 'mall.html', 'view=phones&panel=off', 4.5, push(3), [
    'tone-atrium',
    'notice-chime',
  ]),
  shot('toys', 'mall.html', 'view=toys&panel=off', 4.5, push(3), [
    'tone-atrium',
    'walla-in-sparse',
  ]),
  shot('supermarket', 'mall.html', 'view=supermarket&panel=off', 5, push(3), [
    'tone-supermarket',
    'till',
  ]),
  shot('cinema', 'mall.html', 'view=cinema&panel=off', 4.5, push(4), [
    'tone-atrium',
    'walla-in-sparse',
  ]),
  shot('mall-parking', 'mall.html', 'view=parking&panel=off', 4.5, push(5), [
    'engine-car',
    'tone-pipes',
  ]),
  /* The restaurants: the food court, Forkyard's counters, the plaza's cafes. */
  shot('food-court', 'mall.html', 'view=dining&panel=off', 5, push(4), [
    'tone-restaurant-kitchen',
    'walla-in-packed',
  ]),
  shot('food-counters', 'mall.html', 'view=foodcounters&panel=off', 4.5, push(3, 0, 8), [
    'griddle-sizzle',
    'walla-in-busy',
  ]),
  shot('restaurant', 'index.html', 'play&at=forkyard&debug=1&hour=13', 5, walk(2.5, 8), [
    'tone-restaurant-kitchen',
    'griddle-sizzle',
    'walla-in-busy',
  ]),
  shot('counter', 'index.html', 'play&at=forkyard-counter-0&debug=1&hour=13', 4.5, walk(0.8, -6), [
    'tone-restaurant-kitchen',
    'wok-flame',
    'till',
  ]),
  shot('plaza', 'index.html', 'play&at=glasswharf-fronts&debug=1&hour=16', 5, walk(3, 10, 1.7), [
    'tone-cafe',
    'espresso-machine',
  ]),
  shot('glasswharf', 'index.html', 'play&at=glasswharf&debug=1&hour=16.5', 5, walk(3.5, -10, 1.7), [
    'tone-cafe',
    'walla-out-busy',
  ]),
  /* The hospital: the front, the desk, the ward and a bed. */
  shot('hospital', 'index.html', 'play&at=the-mend-front&debug=1&hour=11', 5, walk(3, 6, 1.6), [
    'tone-street',
    'siren-far',
  ]),
  shot('reception', 'index.html', 'play&at=the-mend&debug=1&hour=11', 5, walk(1.8, -8), [
    'tone-ward',
    'call-chime',
  ]),
  shot('ward', 'index.html', 'play&at=the-mend-ward&debug=1&hour=11', 5, walk(1.6, 10), [
    'tone-ward',
    'monitor-beep',
  ]),
  shot('bed', 'index.html', 'play&at=the-mend-bed&debug=1&hour=11.5', 4.5, walk(0.8, -12, 1.4), [
    'tone-ward',
    'monitor-beep',
  ]),
  /* The airport and the flight. */
  shot('airport-aerial', 'airport.html', 'view=aerial&panel=off&hour=16', 5.5, push(40, -6), [
    'tone-runway',
    'wind-light',
  ]),
  shot('airport-drone', 'airport.html', 'view=drone&panel=off&hour=16.2', 5, push(25, -3, 10), [
    'tone-runway',
    'radio/ATC-01',
  ]),
  shot('airport-kerb', 'airport.html', 'view=kerb&panel=off&hour=16.5', 5, push(5), [
    'tone-runway',
    'car-pull-away',
  ]),
  shot('airport-front', 'airport.html', 'view=front&panel=off&hour=17.8', 5, push(9, 1.2), [
    'tone-runway',
    'walla-out-busy',
  ]),
  shot('airport-doors', 'airport.html', 'view=doors&panel=off&hour=14', 4.5, push(4), [
    'glass-door-open',
    'walla-in-busy',
  ]),
  shot('airport-hall', 'airport.html', 'view=hall&panel=off&hour=14', 5, push(6, 0.5, -6), [
    'tone-atrium',
    'walla-in-busy',
    'radio/ANN-05',
  ]),
  shot('check-in', 'airport.html', 'view=checkin&panel=off&hour=14', 5, push(4), [
    'tone-atrium',
    'walla-in-busy',
    'radio/ANN-06',
  ]),
  shot('security', 'airport.html', 'view=security&panel=off&hour=14', 4.5, push(3), [
    'tone-atrium',
    'radio/ANN-07',
  ]),
  shot('boards', 'airport.html', 'view=boards&panel=off&hour=14', 4.5, push(2), [
    'board-flap',
    'radio/ANN-03',
  ]),
  shot('gate', 'airport.html', 'view=gate&panel=off&hour=14.5', 5, push(3.5, 0, -8), [
    'tone-atrium',
    'radio/ANN-01',
  ]),
  shot('apron', 'airport.html', 'view=apron&panel=off&hour=15', 5, push(10, 1), [
    'tone-runway',
    'engine-diesel',
  ]),
  shot('window', 'airport.html', 'view=window&panel=off&hour=15', 4.5, push(2), [
    'tone-atrium',
    'radio/ANN-02',
  ]),
  shot('cabin', 'cabin.html', 'view=aisle&panel=off', 5, push(3, 0.2), [
    'train-cabin',
    'call-chime',
  ]),
  shot('economy', 'cabin.html', 'view=economy&panel=off', 4.5, push(1.5, 0, 6), ['train-cabin']),
  shot('business', 'cabin.html', 'view=business&panel=off', 4.5, push(1.5), [
    'train-cabin',
    'glass',
  ]),
  shot('trolley', 'cabin.html', 'view=trolley&panel=off', 4.5, push(1.2), ['train-cabin', 'cart']),
  {
    ...shot('take-off', 'film3.html', '', 6, HOLD, ['tone-runway', 'wind-strong', 'radio/ATC-09']),
    film3: { from: 118, to: 124 },
  },
  shot('runway', 'airport.html', 'view=runway&panel=off&hour=16', 5, push(12, 2), [
    'tone-runway',
    'wind-strong',
  ]),
  /* On the road to the coast. */
  shot('car-doors', 'car.html', 'lens=doors&play=1', 5, HOLD, ['car-door-open', 'tone-street']),
  shot('car', 'car.html', 'lens=dash&beat=away&play=1', 5, HOLD, ['car-drive', 'tone-street']),
  shot('car-passenger', 'car.html', 'lens=passenger&beat=away&after=3&play=1', 5, HOLD, [
    'car-drive',
  ]),
  shot('car-follow', 'car.html', 'lens=follow&beat=away&play=1', 5, HOLD, [
    'car-drive',
    'tone-street',
  ]),
  shot('coast-road', 'coast.html', `${COAST}&view=road`, 5, push(10, 0.5), [
    'tone-waves',
    'car-pass',
  ]),
  shot('tram', 'coast.html', `${COAST}&view=platform`, 5, push(4), ['tram-pass', 'tone-waves']),
  shot('promenade', 'coast.html', `${COAST}&view=promenade`, 5, push(6, 0.3), [
    'tone-waves',
    'walla-out-sparse',
  ]),
  /* The sea: the beach, the harbour, Yacht Row, the speedboat, the granite. */
  shot('beach', 'coast.html', `${COAST}&view=beach`, 5.5, push(6, -0.6), ['tone-waves', 'gulls']),
  shot('shore', 'coast.html', `${COAST}&view=shore`, 4.5, push(3, 0.4), ['tone-waves', 'splash']),
  shot('beach-bar', 'coast.html', `${COAST}&view=bar`, 4.5, push(2), [
    'tone-waves',
    'bottle',
    'walla-out-sparse',
  ]),
  shot('coast-above', 'coast.html', `${COAST}&view=above`, 5, push(30, -8, 6), [
    'tone-waves',
    'wind-light',
  ]),
  shot('harbour', 'coast.html', `${COAST}&view=harbour`, 6, push(14, 3), [
    'tone-lapping',
    'gulls',
    'halyard-tick',
  ]),
  shot('jetty', 'coast.html', `${COAST}&view=jetty`, 5, push(3, -0.2), [
    'tone-lapping',
    'hull-creak',
  ]),
  shot('helm', 'coast.html', `${COAST}&view=helm`, 4.5, push(1, 0.1), [
    'tone-lapping',
    'engine-small',
  ]),
  shot('speedboat', 'coast.html', `${COAST}&view=drive`, 5, HOLD, ['engine-small', 'tone-waves']),
  shot('yachts', 'coast.html', `${COAST}&view=yachts`, 5.5, push(10, 0, -10), [
    'tone-lapping',
    'gulls',
  ]),
  shot('saloon', 'coast.html', `${COAST}&view=saloon`, 5, push(3), ['tone-room', 'tone-lapping']),
  shot('anchorage', 'coast.html', `${COAST}&view=anchorage`, 5, push(18, 3), [
    'tone-waves',
    'ferry-horn',
  ]),
  shot('cliffs', 'coast.html', `${COAST}&view=bay&hour=17`, 6, keys(CLIFFS), [
    'tone-waves',
    'gulls',
    'wind-gust',
  ]),
  shot('rain', 'coast.html', `${COAST}&view=rain&weather=rain`, 4.5, push(3), [
    'tone-rain',
    'tone-lapping',
  ]),
  shot('sunset', 'coast.html', `${COAST}&view=sunset`, 5.5, push(6, 0.5), [
    'tone-waves',
    'wind-light',
  ]),
  /* Night: the harbour lit, Lampside, the club, the Row asleep. */
  shot('harbour-night', 'coast.html', `${COAST}&view=night`, 5.5, push(6, 0.4, 6), [
    'tone-lapping',
    'tone-crickets',
  ]),
  shot(
    'club-street',
    'index.html',
    'play&at=deep-end-front&debug=1&hour=21.5',
    6,
    keys(CLUB_DESCENT),
    ['tone-square-night', 'club-deep-bass'],
  ),
  shot('lampside', 'nightlife.html', 'view=corner&time=night&panel=off', 5, push(6, 0.4), [
    'tone-lampside-night',
    'walla-out-busy',
  ]),
  shot('lane', 'nightlife.html', 'view=lane&time=night&panel=off', 5, push(8), [
    'tone-lampside-night',
    'neighbour-laugh',
  ]),
  shot('parade', 'nightlife.html', 'view=parade&time=night&panel=off', 5, push(6), [
    'tone-lampside-night',
    'walla-out-busy',
  ]),
  shot('club', 'nightlife.html', 'inside=deep-end&panel=off', 5, push(2.5), [
    'club-deep-drums',
    'club-deep-bass',
    'walla-in-packed',
  ]),
  shot('long-night', 'index.html', 'play&at=the-long-night&debug=1&hour=22', 5, walk(2, 8), [
    'tone-venue-music',
    'walla-in-packed',
  ]),
  shot('late', 'index.html', `${CITY}&hour=0.8`, 6, keys(LATE_DESCENT), [
    'tone-row-night',
    'tone-snow-hush',
  ]),
];

/** The end card's two lines, and how long it holds, seconds. */
export const WORLD_CARD = {
  title: 'ROOMATE',
  line: 'Slow is smooth. Smooth is fast.',
  tease: 'Coming soon',
  seconds: 6,
} as const;

export function worldShot(id: string): WorldShot | undefined {
  return WORLD_SHOTS.find((shot) => shot.id === id);
}
