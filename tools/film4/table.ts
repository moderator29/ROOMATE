/** What is on a table for a shot: the game's own food and crockery, laid where it says. */

import type { StillFood } from '../../apps/client/src/stills/food/stillFood.ts';

/** How high a dining table's top is in every home of the game, metres. */
const TABLE_Y = 0.755;

export function bowlAt(x: number, z: number, name: string): StillFood {
  return {
    id: name,
    prop: { kind: 'bowl', width: 0.2, depth: 0.2, height: 0.07 },
    x,
    y: TABLE_Y,
    z,
  };
}

export function mugAt(x: number, z: number, name: string): StillFood {
  return {
    id: name,
    prop: { kind: 'mug', width: 0.08, depth: 0.08, height: 0.1 },
    x,
    y: TABLE_Y,
    z,
    turn: x * 300,
  };
}

export function foodAt(id: string, x: number, z: number, turn = 0): StillFood {
  return { id, x, y: TABLE_Y, z, turn };
}
