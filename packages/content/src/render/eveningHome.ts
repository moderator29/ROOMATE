/**
 * A lived-in home after dark, lit by what stands in it: the fire, the lamps
 * on the floor and the tables, the pendants over the table.
 *
 * The showcase homes were lit by the clock alone, so at ten in the evening
 * Glasshouse was the same grey room as at noon with every lamp in it off.
 * The rebuilt home has its own light (`interior/shell.ts`); this is for the
 * others, worked out from their furniture so a lamp that is moved takes its
 * light along.
 */

import type { InteriorObjectDef, ObjectKind } from '../apartment/types.js';
import { NIGHT_HOME, type HomeLightLook, type PracticalLamp } from './homeLight.js';

type Bulb = Omit<PracticalLamp, 'objectId' | 'shadows' | 'height'> & {
  /** Where the light sits on the piece, as a share of its height. */
  readonly up: number;
};

/** What gives light, the ones to light first at the front. */
const BULBS: readonly (readonly [ObjectKind, Bulb])[] = [
  ['fireplace', { up: 0.32, colour: '#ff8f45', intensity: 3.2, reach: 5 }],
  ['floor-lamp', { up: 0.9, colour: '#ffbf7a', intensity: 2.4, reach: 5 }],
  ['lamp', { up: 0.9, colour: '#ffbf7a', intensity: 2.4, reach: 5 }],
  ['pendant-lamp', { up: 0, colour: '#ffcf96', intensity: 2.1, reach: 4.6 }],
  ['table-lamp', { up: 0.8, colour: '#ffb86b', intensity: 1.6, reach: 3.6 }],
];

/** Every light is drawn on every surface, so a home burns no more than this many. */
const MOST = 6;
/** Two lamps nearer than this light the same wall: the second stays off, metres. A fire is low and lights the floor, so it puts no lamp out. */
const APART_M = 2.2;

export function eveningHome(objects: readonly InteriorObjectDef[]): HomeLightLook {
  const lit: { readonly at: InteriorObjectDef; readonly lamp: PracticalLamp }[] = [];
  for (const [kind, { up, ...bulb }] of BULBS) {
    for (const object of objects) {
      if (object.kind !== kind || lit.length >= MOST) continue;
      if (
        lit.some(
          ({ at }) =>
            at.kind !== 'fireplace' && Math.hypot(at.x - object.x, at.z - object.z) < APART_M,
        )
      )
        continue;
      const height = (object.elevation ?? 0) + object.height * up;
      /* One lamp throws the shadows: each that does costs a pass of the whole room. */
      const shadows = kind !== 'fireplace' && !lit.some(({ lamp }) => lamp.shadows);
      lit.push({ at: object, lamp: { ...bulb, objectId: object.id, height, shadows } });
    }
  }
  return {
    ...NIGHT_HOME,
    /* Brighter between the lamps than the flat at three in the morning: people are up. */
    fillScale: 0.32,
    lamps: lit.map(({ lamp }) => lamp),
  };
}
