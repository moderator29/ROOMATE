/**
 * What stands in the market hall: the stalls, their goods, the crates and
 * the people's things. Lane G's list, staged from the approved kit props;
 * the hall itself (walls, floor, door, counter) is `marketHall.ts`.
 *
 * Objects use the hall's metres: x 0 to 24 along the front, z 0 at the back
 * wall to 14 at the street door, room 'hall'.
 */

import type { InteriorObjectDef } from '../apartment/types.js';

/** A stall, solid, standing on the hall floor. `facing` 0 faces the street door, 180 the back. */
function stall(
  id: string,
  kind: InteriorObjectDef['kind'],
  x: number,
  z: number,
  width: number,
  facing: 0 | 180,
): InteriorObjectDef {
  return {
    id,
    kind,
    room: 'hall',
    x,
    z,
    width,
    depth: 1.6,
    height: 2.5,
    rotation: facing,
    solid: true,
  };
}

function crates(id: string, x: number, z: number, height: number): InteriorObjectDef {
  return {
    id,
    kind: 'crate-stack',
    room: 'hall',
    x,
    z,
    width: 0.6,
    depth: 0.42,
    height,
    rotation: 0,
    solid: true,
  };
}

/**
 * Six traders, each with a stall of its own build: the greengrocer and the
 * cheese counter along the back either side of the hall's own counter, then
 * two islands down the hall, each a pair of stalls back to back, so the
 * middle of the hall stays a clear walk from the street door to the counter.
 */
export const MARKET_HALL_DRESSING: readonly InteriorObjectDef[] = [
  stall('market-stall-greens', 'produce-stall', 5, 1.2, 4.2, 0),
  stall('market-stall-cheese', 'cheese-stall', 19, 1.2, 3.8, 0),
  stall('market-stall-bread', 'bread-stall', 5.5, 5.6, 3.6, 180),
  stall('market-stall-fish', 'fish-stall', 5.5, 8.2, 3.6, 0),
  stall('market-stall-flowers', 'flower-stall', 18.5, 5.6, 3.6, 180),
  stall('market-stall-spice', 'spice-stall', 18.5, 8.2, 3.6, 0),
  crates('market-crates-1', 1.0, 3.6, 0.9),
  crates('market-crates-2', 1.0, 4.3, 0.6),
  crates('market-crates-3', 8.4, 1.0, 1.2),
  crates('market-crates-4', 15.6, 1.0, 0.9),
  crates('market-crates-5', 23.0, 3.4, 1.2),
  crates('market-crates-6', 2.6, 11.4, 0.6),
  {
    id: 'market-bin-west',
    kind: 'waste-bin',
    room: 'hall',
    x: 10.2,
    z: 13.3,
    width: 0.5,
    depth: 0.5,
    height: 0.9,
    rotation: 0,
    solid: true,
  },
  {
    id: 'market-bin-east',
    kind: 'waste-bin',
    room: 'hall',
    x: 13.8,
    z: 13.3,
    width: 0.5,
    depth: 0.5,
    height: 0.9,
    rotation: 0,
    solid: true,
  },
  {
    id: 'market-baskets',
    kind: 'basket',
    room: 'hall',
    x: 14.8,
    z: 12.9,
    width: 0.5,
    depth: 0.4,
    height: 0.5,
    rotation: 0,
    solid: false,
  },
];
