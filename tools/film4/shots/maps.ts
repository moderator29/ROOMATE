/**
 * The city map, played for real by a thumb: what it says (the metres, the
 * minutes, the fare) is whatever the game says that day.
 */

import type { FilmShot } from '../../film/shot.ts';

const RIVERSIDE = 'mainland/riverside';
const id = (name: string): string => `[data-testid="${name}"]`;
const row = (place: string): string => id(`row-${RIVERSIDE}/${place}`);
const mark = (district: string): string => id(`mark-${RIVERSIDE}/${district}`);

/** The map, opened where he stands, at an hour. */
const map = (at: string, hour: number): Pick<FilmShot, 'page' | 'query' | 'player'> => ({
  page: 'index.html',
  player: { id: 'freeloader' },
  query: `at=${at}&debug=1&hour=${String(hour)}#map`,
});

export const MAPS: readonly FilmShot[] = [
  {
    /* Home is two minutes away. He looks at it, goes back, and picks the lake. */
    id: 'map-day',
    stage: 'play',
    ...map('long-room', 11),
    seconds: 5,
    hands: [
      { kind: 'tap', t: 1.1, on: row('market-row/block-a/number-14/f3/flat-3b') },
      { kind: 'tap', t: 2.5, on: id('panel-back') },
      { kind: 'tap', t: 3.4, on: mark('the-green') },
    ],
  },
  {
    /* The taxi sets off across the city, his face on the map. */
    id: 'map-ride',
    stage: 'play',
    ...map('long-room', 11.2),
    seconds: 5,
    hands: [
      { kind: 'tap', t: 0.4, on: mark('the-green'), unseen: true },
      { kind: 'tap', t: 1.2, on: id('panel-go') },
      { kind: 'tap', t: 2.1, on: id('go-confirm') },
    ],
  },
  {
    /* To the mall: the ways there, the train among them. */
    id: 'map-train',
    stage: 'play',
    ...map('home-kerb', 13.2),
    seconds: 4,
    hands: [
      { kind: 'tap', t: 0.8, on: row('glasswharf/plaza-block/glasswharf-plaza') },
      { kind: 'tap', t: 2.2, on: id('panel-go') },
    ],
  },
  {
    id: 'map-dusk',
    stage: 'play',
    ...map('home-kerb', 16.4),
    seconds: 3.5,
    hands: [
      { kind: 'tap', t: 0.7, on: mark('hillcrest') },
      { kind: 'tap', t: 2.4, on: id('map-whole') },
    ],
  },
  {
    /* Ninety metres from home, at eleven at night. */
    id: 'map-night',
    stage: 'play',
    ...map('the-deep-end', 23),
    seconds: 4,
    hands: [{ kind: 'tap', t: 1.4, on: row('market-row/block-a/number-14/f3/flat-3b') }],
  },
];
