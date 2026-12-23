/**
 * The tour: the old film's places (`worldTour.ts`) and the new ones, each
 * with its own life in it and nobody played. The chair's story is cut
 * between them (`docs/films/world/script.md`).
 */

import type { WorldKey, WorldMove } from '../../../packages/content/src/film/worldTour.ts';
import type { FilmShot } from '../../film/shot.ts';

const CITY = 'play&at=home-kerb&debug=1&weather=bright';
const COAST = 'district=coast&panel=off';
const ROW = 'mainland/riverside/market-row';
const CLOSE = 'mainland/riverside/larkhill/fern-close';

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
const walk = (metres: number, pan = 0, eye = 1.5, back = 0, turn = 0): WorldMove => ({
  kind: 'walk',
  metres,
  pan,
  eye,
  back,
  turn,
});
const keys = (...list: readonly WorldKey[]): WorldMove => ({ kind: 'keys', keys: list });
const HOLD: WorldMove = { kind: 'hold' };

const empty = (
  id: string,
  page: string,
  query: string,
  seconds: number,
  move: WorldMove,
): FilmShot => ({ id, stage: 'empty', page: `${page}.html`, query, seconds, move });
/** An open place of the map, from where a raccoon arrives in it. */
const inside = (
  id: string,
  place: string,
  hour: number,
  seconds: number,
  move: WorldMove,
): FilmShot =>
  empty(id, 'index', `play&at=place:${place}&debug=1&hour=${String(hour)}`, seconds, move);
/** A moment of last winter's holiday, from film 3's own sets. */
const winter = (id: string, from: number, seconds: number): FilmShot => ({
  id,
  stage: 'set',
  page: 'film3.html',
  query: '',
  seconds,
  from,
});

export const TOUR: readonly FilmShot[] = [
  empty(
    'market-row',
    'index',
    `${CITY}&hour=10.5`,
    5,
    keys(
      { t: 0, pos: [30, 14, 27], look: [-18, 2, 18] },
      { t: 5, pos: [6, 4, 25.8], look: [-22, 2.4, 18] },
    ),
  ),
  /* Down on the pavement with everybody: walkers in twos, and the cycle lane beside them. */
  {
    ...empty(
      'walkers',
      'index',
      `${CITY}&hour=12`,
      4,
      keys(
        { t: 0, pos: [-36, 1.55, 19.7], look: [-8, 1, 18.4], fov: 38 },
        { t: 4, pos: [-33.6, 1.5, 19.7], look: [-6, 1, 18.6], fov: 36 },
      ),
    ),
    lead: 6,
  },
  {
    ...empty(
      'bikes',
      'index',
      `${CITY}&hour=16.6`,
      4.4,
      keys(
        { t: 0, pos: [-30, 1.35, 20.3], look: [-6, 0.9, 22.6], fov: 36 },
        { t: 4.4, pos: [-31.4, 1.3, 20.3], look: [-10, 0.95, 22.4], fov: 40 },
      ),
    ),
    lead: 8,
  },
  {
    ...empty(
      'junction',
      'index',
      `${CITY}&hour=8.7`,
      4.6,
      keys(
        { t: 0, pos: [-10.5, 2.1, 17.4], look: [8, 0.8, 30], fov: 50 },
        { t: 4.6, pos: [-9.6, 1.7, 16.8], look: [6, 0.9, 32], fov: 46 },
      ),
    ),
    lead: 6,
  },
  inside('market-hall', `${ROW}/block-b/market-hall`, 10.5, 4.6, walk(2, 10)),
  inside('grocer', `${ROW}/block-d/green-crate`, 10.5, 3.5, walk(1.2, 12)),
  empty('corner-shop', 'index', 'play&at=corner-shop&debug=1&hour=10.8', 5.4, walk(1, 6, 1.5, 3)),
  empty(
    'square',
    'index',
    'play&at=square&debug=1&hour=11.5',
    4.6,
    keys(
      { t: 0, pos: [-94, 2.2, 5], look: [-82, 1.5, -9] },
      { t: 5, pos: [-87, 1.7, -2.5], look: [-81, 1.3, -9] },
    ),
  ),
  empty(
    'reception',
    'index',
    'play&at=the-mend&debug=1&hour=11',
    3.8,
    walk(0.6, -45, 1.5, 1.6, 20),
  ),
  empty('ward', 'index', 'play&at=the-mend-ward&debug=1&hour=11', 3, walk(1.6, 10)),
  inside('hotel-lobby', `${ROW}/block-j/the-overnight/f0`, 12, 4.6, walk(2.2, 10)),
  inside('hotel-roof', `${ROW}/block-j/the-overnight/roof`, 12.5, 4, walk(2, 14, 1.7)),
  inside('hotel-room', `${ROW}/block-j/the-overnight/f9/room-904`, 12.5, 4, walk(0.8, 14)),
  /* Up again, out of the Row, to the whole city. */
  empty(
    'up-row',
    'index',
    `${CITY}&hour=13`,
    4,
    keys(
      { t: 0, pos: [-40, 9, 27], look: [-90, 4, 0] },
      { t: 4, pos: [-20, 85, 95], look: [-70, 0, -30] },
    ),
  ),
  empty(
    'green-above',
    'districts',
    'district=green&view=above&panel=off&hour=14',
    4.8,
    push(34, -14, 6),
  ),
  empty('crossing', 'index', `${CITY}&hour=12.8`, 4.6, {
    kind: 'keys',
    keys: [
      { t: 0, pos: [-17, 70, 26.4], look: [-18, 0, 18.6] },
      { t: 4.6, pos: [-15, 26, 26], look: [-18, 2, 18] },
    ],
  }),
  empty('cab', 'car', 'lens=follow&beat=away&play=1', 4, HOLD),
  empty('towers', 'architecture', 'view=tower&panel=off&hour=15', 5, crane(16, -3, 60)),
  empty('tower-lobby', 'architecture', 'view=tower-lobby&panel=off&hour=15', 3.2, push(5)),
  inside(
    'studio',
    'mainland/riverside/tower-quay/block-a/tern-house/f12/12a',
    15.4,
    4.4,
    walk(1.4, 16),
  ),
  empty('mall-entrance', 'mall', 'view=entrance&panel=off', 4.4, push(6)),
  empty('mall-atrium', 'mall', 'view=atrium&panel=off', 4, crane(5, 2, 25)),
  empty('fashion', 'mall', 'view=fashion&panel=off', 3.8, push(3)),
  empty('supermarket', 'mall', 'view=supermarket&panel=off', 3.4, push(3)),
  empty('forkyard', 'index', 'play&at=forkyard&debug=1&hour=15.6', 4.8, walk(2.5, 8)),
  empty('ninth-course', 'mall', 'view=r-ninth-course&panel=off', 4, push(1.8)),
  inside(
    'dealer',
    'mainland/riverside/glasswharf/motor-row/keyturn-motors',
    15.8,
    4.6,
    walk(2, 12),
  ),
  empty('station-above', 'districts', 'district=station&view=above&panel=off', 3, push(18, -6)),
  empty('concourse', 'rail', 'view=concourse&panel=off', 4.6, push(4, 0.2, -6)),
  empty('rail-aerial', 'rail', 'view=aerial&panel=off', 3.6, push(26, -7)),
  empty('airport-aerial', 'airport', 'view=aerial&panel=off&people=1&hour=16', 4.6, push(40, -6)),
  empty('airport-hall', 'airport', 'view=hall&panel=off&people=1&hour=16', 4.4, push(6, 0.5, -6)),
  empty('check-in', 'airport', 'view=checkin&panel=off&people=1&hour=16', 3.8, push(2.2, 0.3)),
  empty('security', 'airport', 'view=security&panel=off&people=1&hour=16', 3, push(3)),
  empty('apron', 'airport', 'view=apron&panel=off&people=1&hour=16.4', 5, push(10, 1)),
  winter('passport', 70.5, 3.9),
  winter('blinds', 111.9, 4.3),
  winter('take-off', 118, 5),
  winter('tomato', 167.4, 4.8),
  empty('business', 'cabin', 'view=business&panel=off', 3, push(1.5)),
  empty('coast-above', 'coast', `${COAST}&view=above&hour=16.8`, 4, push(34, -10, 6)),
  empty('tram', 'coast', `${COAST}&view=platform&hour=16.8`, 3.4, push(4)),
  empty('beach', 'coast', `${COAST}&view=beach&hour=16.8`, 4.8, push(3, -0.3, 14)),
  empty('beach-bar', 'coast', `${COAST}&view=bar&hour=16.9`, 3, push(2)),
  empty('harbour-day', 'coast', `${COAST}&view=harbour&hour=17`, 4.6, push(14, 3)),
  empty('yachts', 'coast', `${COAST}&view=yachts&hour=17.2`, 4.6, push(10, 0, -10)),
  empty('saloon', 'coast', `${COAST}&view=saloon&hour=17.2`, 3.4, push(2.5)),
  empty('speedboat', 'coast', `${COAST}&view=drive&hour=17.3`, 3.6, HOLD),
  empty(
    'cliffs',
    'coast',
    `${COAST}&view=bay&hour=17.4`,
    4.6,
    keys(
      { t: 0, pos: [-170, 16, -300], look: [-420, 10, -190] },
      { t: 6, pos: [-250, 9, -300], look: [-470, 14, -160] },
    ),
  ),
  empty(
    'larkhill-above',
    'homes',
    'lane=fern-close&view=above&hour=18&tier=high',
    3.8,
    push(30, -10, 4),
  ),
  inside('number-nine', `${CLOSE}/number-9`, 18.6, 5.4, walk(1.6, 14)),
  inside('number-four', `${CLOSE}/number-4/f0`, 18.8, 4, walk(1.8, 12)),
  empty(
    'club-street',
    'index',
    'play&at=deep-end-front&debug=1&hour=21.5&weather=bright',
    5,
    keys(
      { t: 0, pos: [-30, 72, 34], look: [-84, 0, -24] },
      { t: 3, pos: [-52, 40, 9], look: [-86, 2, -30] },
      { t: 6, pos: [-70, 16, -12], look: [-88.6, 3, -35] },
    ),
  ),
  empty('lampside', 'nightlife', 'view=corner&time=night&panel=off', 4.8, push(6, 0.4)),
  empty('dusk-corner', 'districts', 'district=corner&view=corner&panel=off&hour=21', 3, push(5)),
  empty('club', 'nightlife', 'inside=deep-end&panel=off', 5, push(2.5)),
  empty('long-night', 'index', 'play&at=the-long-night&debug=1&hour=23', 3.6, walk(2, 8)),
  /* Straight down over the sleeping Row. */
  empty(
    'late',
    'index',
    `${CITY}&hour=23.9`,
    6.8,
    keys(
      { t: 0, pos: [-18, 95, 26.5], look: [-18, 0, 19] },
      { t: 3, pos: [-16, 40, 26], look: [-18, 2, 18] },
      { t: 6, pos: [-10, 9, 25.5], look: [-18.3, 4, 17.3] },
    ),
  ),
];
