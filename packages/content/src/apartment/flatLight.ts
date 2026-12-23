/**
 * Flat 3B by the hour: the sun through its windows by day, its own lamps in
 * the evening. The room he is in has three, set where the flat already has a
 * lamp, a pendant or a downlight. The one between him and the lens burns low
 * by day too, or the side of him the player sees is always in the shade: it
 * hangs south-east of the middle of the room, never over his head.
 */

import { mixHex, type HomeLight, type RoomLamp } from '../interior/shell.js';
import { STREET_GLOW } from '../render/citySky.js';

/** Lamps in a room at once. The number is compiled into every shader, so it is one for the whole flat. */
export const FLAT_LAMPS_DRAWN = 3;

const WARM = '#ffa550';
const SHADE = '#ff9440';
/** Where a lit cream sofa and a white wall are both in the picture: warm, and they keep their own colours. */
const SOFT = '#ffd0a0';
/** Well under a downlight, so the ceiling and the wall beside it glow and are not burned. */
const UNDER_CEILING = 1.72;
/** The corridor is a metre wide: what lights the side of him the lens sees hangs past its south wall. */
const BY_CORRIDOR = 6.4;

/**
 * The lamp inside a front door: halfway from the street's own glow to a
 * home's lamp, so he changes colour by degrees on the step. All of the
 * street's, near white, was a cold hall beside warm rooms.
 */
export const DOORWAY = mixHex(STREET_GLOW.colour, WARM, 0.5);

type At = readonly [number, number, number];

const lamp = (
  room: string,
  id: string,
  at: At,
  evening: number,
  reach = 5,
  colour = WARM,
  day = 0,
): RoomLamp => ({ room, id, at, evening, reach, colour, day });

const LAMPS: readonly RoomLamp[] = [
  lamp('living', 'pendant-dining', [7.35, 1.62, 3.12], 5, 6.5, SOFT),
  lamp('living', 'lamp-floor', [3.1, 1.42, 1.3], 3.2, 5.5, SOFT, 0.3),
  lamp('living', 'near', [5.2, UNDER_CEILING, 3.2], 3.8, 6, SOFT, 1.4),

  lamp('kitchen', 'over-hob', [10.6, UNDER_CEILING, 1.3], 6, 5),
  lamp('kitchen', 'near', [10.9, UNDER_CEILING, 3.5], 3.8, 5, WARM, 1.2),
  lamp('kitchen', 'next-door', [7.35, 1.62, 3.12], 6, 5.5),

  lamp('hall', 'near-door', [1.9, UNDER_CEILING, 4.3], 3.2, 5, DOORWAY, 0.6),
  lamp('hall', 'far', [1.25, UNDER_CEILING, 1.6], 4, 4.5, WARM, 1),
  lamp('hall', 'next-door', [2.95, 1.42, 1.2], 5, 5, SHADE),

  lamp('corridor', 'west', [3, UNDER_CEILING, BY_CORRIDOR], 3.8, 4.4, WARM, 0.8),
  lamp('corridor', 'middle', [7, UNDER_CEILING, BY_CORRIDOR], 3.8, 4.4, WARM, 0.8),
  lamp('corridor', 'east', [11, UNDER_CEILING, BY_CORRIDOR], 3.8, 4.4, WARM, 0.8),

  lamp('study', 'desk', [13.05, 1.12, 1.55], 4, 3.6, SHADE, 0.4),
  lamp('study', 'pendant', [13.5, 1.7, 1.75], 5, 4.6),
  lamp('study', 'shelves', [14.3, UNDER_CEILING, 3.4], 4, 4.4, WARM, 1),

  lamp('terrace', 'pergola', [16.5, 2.2, 2.5], 5, 5, SHADE),
  lamp('terrace', 'doorway', [15.3, 2, 3.6], 3, 4),

  lamp('laundry', 'near', [14.7, UNDER_CEILING, 6.3], 3, 4),
  lamp('laundry', 'corridor', [11, UNDER_CEILING, BY_CORRIDOR], 3.8, 4.4, WARM, 0.8),

  lamp('bedroom-a', 'bedside', [1.12, 1, 6.5], 1.7, 4.2, SHADE, 0.3),
  lamp('bedroom-a', 'near', [3.2, UNDER_CEILING, 8.4], 2.8, 4.8, WARM, 1),

  lamp('bedroom-b', 'bedside', [6.8, 1, 6.78], 1.7, 4.2, SHADE, 0.3),
  lamp('bedroom-b', 'near', [6.6, UNDER_CEILING, 8.2], 3.2, 4.6, WARM, 1),

  lamp('balcony', 'wall', [8.25, 2, 6.4], 4, 4, SHADE),
  lamp('balcony', 'near', [8.8, UNDER_CEILING, 8.5], 2.8, 4, SHADE),

  lamp('bathroom', 'over-mirror', [10.4, 1.7, 6.5], 4, 3.8),
  lamp('bathroom', 'near', [11.3, UNDER_CEILING, 8.5], 2.8, 4.8, WARM, 1),

  lamp('bedroom-c', 'bedside', [13.55, 1, 8.45], 1.7, 4.2, SHADE, 0.3),
  lamp('bedroom-c', 'near', [14.2, UNDER_CEILING, 8.4], 1.6, 4.6, WARM, 1),

  lamp('dressing', 'near', [17.1, 1.62, 8], 4.2, 4.6, WARM, 1),
  lamp('dressing', 'rails', [16.5, UNDER_CEILING, 6], 4, 4.4),
];

export const FLAT_LIGHT: HomeLight = {
  day: {
    fill: 0.8,
    reflection: 0.6,
    onBodies: 0.24,
    key: { colour: '#ffe6bd', intensity: 4.8, from: [-4.5, 6, -7] },
  },
  evening: {
    fill: 0.12,
    fillTint: { colour: '#ffd9b0', share: 0.9 },
    reflection: 0.05,
    onBodies: 0.28,
    key: { colour: '#b4a898', intensity: 0.14, from: [-4.5, 6.5, -7] },
  },
  lamps: LAMPS,
  glows: [],
};
