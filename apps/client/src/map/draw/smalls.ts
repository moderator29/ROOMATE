/**
 * The small things on the open ground round Market Row: a length of fence,
 * the bins, somebody's prints across the snow, and one snowman who has lain
 * down for the night. Two or three to a block, no two blocks alike.
 *
 * There is no door here, no sign and no car: nothing a player could read off
 * the map and go looking for in the street.
 */

import { clearOf, pickFrom, rollFrom } from './shapes.ts';
import type { CityPoint, DrawnRoad, DrawnSmall, DrawnSolid, DrawnTree } from './types.ts';

type Kind = DrawnSmall['kind'];

/** Each block's own few. Walked in order, so neighbours differ. */
const BLOCK_SETS: readonly (readonly Kind[])[] = [
  ['fence', 'prints', 'bins'],
  ['snowman', 'prints', 'fence'],
  ['bins', 'fence'],
  ['prints', 'bins'],
  ['prints', 'fence'],
  ['fence', 'bins', 'prints'],
  ['bins', 'prints', 'prints'],
  ['fence', 'prints'],
];

/** Room each one needs round it, metres. */
const ROOM: Readonly<Record<Kind, number>> = { fence: 7, bins: 2.6, prints: 6, snowman: 4 };
/** How far out from the Row's last pavement the open ground is looked for. */
const OUT = { from: 6, to: 66 } as const;
const TRIES = 60;
const APART = 13;
/** Prints walk this far; a fence runs this long. */
const LONG = { prints: [18, 30], fence: [11, 17] } as const;

interface Block {
  readonly x: number;
  readonly z: number;
  readonly width: number;
  readonly depth: number;
}

interface Ground {
  readonly blocks: readonly Block[];
  readonly roads: readonly DrawnRoad[];
  readonly solids: readonly DrawnSolid[];
  readonly trees: readonly DrawnTree[];
}

const isClear = (ground: Ground, at: CityPoint, room: number): boolean =>
  ground.roads.every((road) =>
    clearOf(road.points, at.x, at.z, road.width / 2 + road.pavement + room),
  ) &&
  ground.solids.every(
    (solid) =>
      Math.hypot(solid.x - at.x, solid.z - at.z) > Math.hypot(solid.width, solid.depth) / 2 + room,
  ) &&
  ground.trees.every((tree) => Math.hypot(tree.x - at.x, tree.z - at.z) > tree.r + room * 0.6);

export function smallsRound(ground: Ground): readonly DrawnSmall[] {
  const top = Math.min(...ground.blocks.map((block) => block.z));
  const foot = Math.max(...ground.blocks.map((block) => block.z + block.depth));
  const columns = ground.blocks.filter((block) => block.z === top);
  const smalls: DrawnSmall[] = [];
  columns.forEach((block, column) => {
    [0, 1].forEach((side) => {
      const roll = rollFrom(`smalls:${String(column)}:${String(side)}`);
      const kinds = pickFrom(BLOCK_SETS, (side * columns.length + column) / BLOCK_SETS.length, []);
      for (const kind of kinds) {
        for (let k = 0; k < TRIES; k += 1) {
          const out = OUT.from + roll() * (OUT.to - OUT.from);
          const at = {
            x: block.x + roll() * block.width,
            z: side === 0 ? top - out : foot + out,
          };
          const near = smalls.some((small) => Math.hypot(small.x - at.x, small.z - at.z) < APART);
          if (near || !isClear(ground, at, ROOM[kind])) continue;
          const [short, long] = kind === 'prints' || kind === 'fence' ? LONG[kind] : [0, 0];
          smalls.push({
            kind,
            ...at,
            /* A fence runs with the street, side on to the viewer; feet go where they like. */
            turn: kind === 'fence' ? 0 : (roll() - 0.5) * 2.4,
            long: Math.min(ROOM[kind] * 4, short + roll() * (long - short)),
            tone: roll(),
          });
          break;
        }
      }
    });
  });
  return smalls;
}
