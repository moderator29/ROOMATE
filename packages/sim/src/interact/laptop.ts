/**
 * Where a laptop stands for whoever sits down to it.
 *
 * It lies in the middle of the dining table, for any of the chairs on its
 * side, and so for none: he sat with his paws in his lap and it stood over a
 * metre away, aside. So it comes to him: straight in front of his seat, just
 * in from the table's edge, its screen to his face, and never on to or
 * through anything else that stands on that table. Where nothing is free it
 * stays where it is.
 *
 * Pure geometry, like the seat itself: every player sees it in one place.
 */

import { LAPTOP, type InteriorObjectDef } from '@roomate/content';
import type { RestFrame } from './rest.js';

/** A laptop in front of somebody, its middle, and the way its screen faces, in radians. */
export interface LaptopStand {
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly facing: number;
  readonly depth: number;
  /** He works at it: his paws type. */
  readonly typed: boolean;
  /** Where it turns on its way there; null where it comes straight. */
  readonly by: { readonly x: number; readonly z: number } | null;
}

/** A thing seen from above: its middle, its half sizes and its turn. */
interface Box {
  readonly x: number;
  readonly z: number;
  readonly halfX: number;
  readonly halfZ: number;
  readonly turn: number;
}

const DEG = Math.PI / 180;

const boxOf = (thing: InteriorObjectDef): Box => ({
  x: thing.x,
  z: thing.z,
  halfX: thing.width / 2,
  halfZ: thing.depth / 2,
  turn: thing.rotation * DEG,
});

/** How far `box` reaches either way along a direction. */
const reach = (box: Box, alongX: number, alongZ: number): number => {
  const [sin, cos] = [Math.sin(box.turn), Math.cos(box.turn)];
  return (
    box.halfX * Math.abs(alongX * cos - alongZ * sin) +
    box.halfZ * Math.abs(alongX * sin + alongZ * cos)
  );
};

/** Whether two boxes come within `clearM` of each other: apart along the side of either is apart. */
function meet(a: Box, b: Box, clearM: number): boolean {
  return [a.turn, a.turn + Math.PI / 2, b.turn, b.turn + Math.PI / 2].every((turn) => {
    const [x, z] = [Math.cos(turn), -Math.sin(turn)];
    const apart = Math.abs((a.x - b.x) * x + (a.z - b.z) * z);
    return apart < reach(a, x, z) + reach(b, x, z) + clearM;
  });
}

/** Whether a box is on the top of a table whole. */
function isOn(table: Box, box: Box): boolean {
  const [x, z] = [Math.cos(table.turn), -Math.sin(table.turn)];
  const [dx, dz] = [box.x - table.x, box.z - table.z];
  return (
    Math.abs(dx * x + dz * z) + reach(box, x, z) <= table.halfX &&
    Math.abs(dz * x - dx * z) + reach(box, -z, x) <= table.halfZ
  );
}

/** Part of the way from one place to another, turning the short way round. */
function between(from: Box, to: Box, share: number): Box {
  const turn = Math.atan2(Math.sin(to.turn - from.turn), Math.cos(to.turn - from.turn));
  return {
    ...from,
    x: from.x + (to.x - from.x) * share,
    z: from.z + (to.z - from.z) * share,
    turn: from.turn + turn * share,
  };
}

/** Everything standing on the same top that would be in a laptop's way: paper and cables are not. */
function othersOn(
  objects: readonly InteriorObjectDef[],
  laptop: InteriorObjectDef,
  table: InteriorObjectDef,
): readonly Box[] {
  const top = (table.elevation ?? 0) + table.height;
  return objects
    .filter(
      (thing) =>
        thing.id !== laptop.id &&
        thing.id !== table.id &&
        thing.room === table.room &&
        thing.height > LAPTOP.overM &&
        Math.abs((thing.elevation ?? 0) - top) < LAPTOP.standsWithinM,
    )
    .map(boxOf);
}

const SHARES = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1] as const;

/**
 * The way there past everything else: first towards him and then along the
 * edge, where nothing is ever put down, or else straight; undefined with none.
 */
function wayRound(
  from: Box,
  to: Box,
  { facing }: RestFrame,
  free: (box: Box) => boolean,
): LaptopStand['by'] | undefined {
  const clear = (a: Box, b: Box): boolean => SHARES.every((share) => free(between(a, b, share)));
  const [sin, cos] = [Math.sin(facing), Math.cos(facing)];
  const nearer = (to.x - from.x) * sin + (to.z - from.z) * cos;
  const by: Box = { ...to, x: from.x + sin * nearer, z: from.z + cos * nearer };
  if (clear(from, by) && clear(by, to)) return { x: by.x, z: by.z };
  return clear(from, to) ? null : undefined;
}

/**
 * Where `laptop` comes to for a sitter in `frame` at `table`, or null where
 * he is at no table or there is no room for it before him.
 */
export function laptopStand(
  objects: readonly InteriorObjectDef[],
  laptop: InteriorObjectDef,
  table: InteriorObjectDef,
  frame: RestFrame,
  typed: boolean,
): LaptopStand | null {
  if (frame.table === undefined || laptop.id === table.id) return null;
  const [sin, cos] = [Math.sin(frame.facing), Math.cos(frame.facing)];
  const from = boxOf(laptop);
  const top = boxOf(table);
  const others = othersOn(objects, laptop, table);
  const free = (box: Box): boolean => !others.some((other) => meet(box, other, LAPTOP.clearM));
  const near = frame.table.nearM + LAPTOP.inM + laptop.depth / 2;
  const steps = Math.round(LAPTOP.asideMostM / LAPTOP.stepM);
  /* Straight before him first, then a little to either side; then the same further in. */
  for (let inwards = 0; inwards <= LAPTOP.furtherM + 1e-6; inwards += LAPTOP.stepM) {
    for (let step = 0; step <= 2 * steps; step += 1) {
      const aside = Math.ceil(step / 2) * LAPTOP.stepM * (step % 2 === 0 ? 1 : -1);
      const ahead = near + inwards;
      const to: Box = {
        ...from,
        x: frame.head.x + sin * ahead + cos * aside,
        z: frame.head.z + cos * ahead - sin * aside,
        turn: frame.facing + Math.PI,
      };
      if (!isOn(top, to) || !free(to)) continue;
      const by = wayRound(from, to, frame, free);
      if (by === undefined) continue;
      return {
        id: laptop.id,
        x: to.x,
        y: laptop.elevation ?? 0,
        z: to.z,
        facing: Math.atan2(Math.sin(to.turn), Math.cos(to.turn)),
        depth: laptop.depth,
        typed,
        by,
      };
    }
  }
  return null;
}
