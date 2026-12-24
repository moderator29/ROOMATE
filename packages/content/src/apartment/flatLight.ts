/**
 * Flat 3B by the hour: the sun through its windows by day, its own lamps in
 * the evening. The room he is in has three, set where the flat already has a
 * lamp, a pendant or a downlight. The one between him and the lens burns low
 * by day too, or the side of him the player sees is always in the shade: it
 * hangs south-east of the middle of the room, never over his head.
 */

import { mixHex, type GlowPatch, type HomeLight, type RoomLamp } from '../interior/shell.js';
import { STREET_GLOW } from '../render/citySky.js';

/** Lamps in a room at once. The number is compiled into every shader, so it is one for the whole flat. */
export const FLAT_LAMPS_DRAWN = 3;

const WARM = '#ffa550';
const SHADE = '#ff9440';
/** Where a lit cream sofa and a white wall are both in the picture: warm, and they keep their own colours. */
const SOFT = '#ffddb8';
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
  lamp('living', 'near', [5.2, UNDER_CEILING, 2.7], 7, 6.5, SOFT, 1.4),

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

/** The strip behind a cove: a band along the ceiling, its own lip, and a fainter one down the wall. */
const LED = '#ffd8a6';
function cove(from: number, to: number, wall: 'north' | 'south'): readonly GlowPatch[] {
  const EACH = 2;
  const count = Math.round((to - from) / EACH);
  const step = (to - from) / count;
  const [off, face, z, lip] =
    wall === 'north' ? [0.72, 'south', 0.1, 0.4] : [4.32, 'north', 4.94, 4.64];
  return Array.from({ length: count }, (_, i) => from + step * (i + 0.5)).flatMap(
    (x): GlowPatch[] => [
      {
        room: 'living',
        at: [x, 2.8, off],
        size: [step * 0.95, 0.62],
        faces: 'down',
        colour: LED,
        strength: 0.95,
        day: 0.12,
      },
      {
        room: 'living',
        at: [x, 2.3, z],
        size: [step * 0.95, 0.62],
        faces: face as 'south' | 'north',
        colour: LED,
        strength: 0.6,
        day: 0.08,
      },
      {
        room: 'living',
        at: [x, 2.74, lip],
        size: [step * 0.95, 0.14],
        faces: face as 'south' | 'north',
        colour: LED,
        strength: 0.7,
        day: 0.05,
      },
    ],
  );
}
const COVES: readonly GlowPatch[] = [...cove(2.56, 7.94, 'north'), ...cove(0.1, 11.94, 'south')];

/** Daylight and evening in any home without a light of its own: the sun through its windows, and its lamps. */
export const HOME_LIGHT: Omit<HomeLight, 'lamps'> = {
  day: {
    fill: 0.8,
    reflection: 0.6,
    onBodies: 0.24,
    key: { colour: '#ffe6bd', intensity: 4.8, from: [-4.5, 6, -7] },
  },
  evening: {
    fill: 0.06,
    reflection: 0.05,
    onBodies: 0.28,
    key: { colour: '#b4a898', intensity: 0.14, from: [-4.5, 6.5, -7] },
  },
  glows: [],
};

/** Flat 3B's own: the same sun, and a room of white plaster, cream cloth and oak that gives its lamplight back warm. */
export const FLAT_LIGHT: HomeLight = {
  /* Less fill than other homes and more sun: shade on a pale rug was as light as the rug (24 December). */
  day: {
    ...HOME_LIGHT.day,
    fill: 0.36,
    fillTint: { colour: '#fff0dc', share: 0.6 },
    reflection: 0.2,
    onThings: 0.36,
    onBodies: 0.3,
    key: { ...HOME_LIGHT.day.key, intensity: 5.2 },
  },
  evening: {
    ...HOME_LIGHT.evening,
    fill: 0.12,
    fillTint: { colour: '#ffe8cc', share: 0.9 },
    onThings: 0.16,
  },
  room: { top: '#ffeed2', horizon: '#f5e2c4', bottom: '#b98f68' },
  lamps: LAMPS,
  glows: COVES,
  eveningGrade: {
    lift: [0.008, 0.005, 0.003],
    gain: [1.01, 1, 0.985],
    gamma: 1.03,
    contrast: 0.1,
    saturation: 0.06,
    temperature: 0.03,
  },
};
