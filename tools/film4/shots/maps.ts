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

/** The airport lies past the city: from near by, the map keeps a key at its edge for it. */
const AIRPORT = `${mark('airport-edge')}, ${id(`edge-${RIVERSIDE}/airport-edge`)}`;
const HOME = row('market-row/block-a/number-14/f3/flat-3b');

export const MAPS: readonly FilmShot[] = [
  {
    /* Outside the Long Room, home is two minutes away. He looks at it, and goes back to the whole city. */
    id: 'map-day',
    stage: 'play',
    ...map('spot:43:-15.2:180', 14),
    seconds: 5.5,
    hands: [
      /* Home is just under the edge of the list: a thumb pulls it up. */
      { kind: 'drag', t: 0.3, until: 0.9, from: [0.13, 0.8], to: [0.13, 0.42] },
      { kind: 'tap', t: 1.5, on: HOME },
      { kind: 'tap', t: 3.7, on: id('panel-back') },
      { kind: 'tap', t: 4.4, on: id('map-whole') },
    ],
  },
  {
    /* The Green instead: the taxi sets off across the city, his face on the map. */
    id: 'map-ride',
    stage: 'play',
    ...map('spot:43:-15.2:180', 14),
    seconds: 6,
    hands: [
      { kind: 'tap', t: 0.7, on: mark('the-green') },
      { kind: 'tap', t: 1.9, on: id('panel-go') },
      { kind: 'tap', t: 2.9, on: id('go-confirm') },
    ],
  },
  {
    /* To the mall: the ways there, the train among them. */
    id: 'map-train',
    stage: 'play',
    ...map('spot:43:-15.2:180', 15.2),
    seconds: 4.6,
    hands: [
      { kind: 'tap', t: 0.6, on: mark('glasswharf') },
      { kind: 'tap', t: 1.8, on: mark('glasswharf/plaza-block/glasswharf-plaza') },
      { kind: 'tap', t: 3, on: id('panel-go') },
    ],
  },
  {
    /* Told that it is 130 metres, he picks the airport. */
    id: 'map-dusk',
    stage: 'play',
    ...map('spot:43:-15.2:180', 16.4),
    seconds: 3.5,
    hands: [{ kind: 'tap', t: 1.6, on: AIRPORT }],
  },
  {
    /* Ninety metres from home, at eleven at night. */
    id: 'map-night',
    stage: 'play',
    ...map('deep-end-front', 23),
    seconds: 4,
    hands: [{ kind: 'tap', t: 1.2, on: HOME }],
  },
];
