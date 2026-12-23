/**
 * Whoever sits down to a laptop has it before him, at home as in every place.
 *
 * At the dining table it stood 1.2 m off and aside, and he sat with his paws
 * hanging down. Asked of every laptop there is and of every seat that would
 * do for it, from the rooms' own data.
 */

import { describe, expect, it } from 'vitest';
import {
  INTERIORS,
  LAPTOP,
  SEATING,
  type InteriorDef,
  type InteriorObjectDef,
} from '@roomate/content';
import { NO_RESERVATIONS, reserveSeat } from '../ai/reservations.js';
import { dressingSlots } from '../life/livedIn.js';
import { findInteraction } from './catalogue.js';
import type { LaptopStand } from './laptop.js';
import { restCapacity, type RestFrame } from './rest.js';
import { laptopMoves, poseOf, seatingFor } from './seating.js';

interface Sitter {
  readonly name: string;
  readonly place: InteriorDef;
  readonly laptop: InteriorObjectDef;
  readonly seatKind: string;
  readonly frame: RestFrame;
}

/** Everybody who could sit down to work at this laptop, one after the other until no seat is left. */
function sittersAt(name: string, place: InteriorDef, laptop: InteriorObjectDef): Sitter[] {
  const def = findInteraction('laptop', 'work');
  const out: Sitter[] = [];
  let taken = NO_RESERVATIONS;
  for (;;) {
    const on = def && seatingFor(place, laptop, def, taken, 'him')?.on;
    const piece = place.objects.find(({ id }) => id === on?.objectId);
    if (!on || !piece) return out;
    const use = {
      targetObjectId: laptop.id,
      verb: 'work',
      seatOn: piece.id,
      seat: on.seat,
    } as const;
    const frame = poseOf(place, use)?.frame;
    if (frame)
      out.push({ name: `${name} on ${piece.id}`, place, laptop, seatKind: piece.kind, frame });
    const other = `other-${String(out.length)}`;
    taken = reserveSeat(taken, piece.id, on.seat, other, restCapacity(piece, 'sit'));
  }
}

const SITTERS = Object.entries(INTERIORS).flatMap(([id, place]) =>
  place.objects
    .filter(({ kind }) => kind === 'laptop')
    .flatMap((laptop) =>
      sittersAt(`${id.slice(id.lastIndexOf('/') + 1)}/${laptop.id}`, place, laptop),
    ),
);
const AT_TABLE = SITTERS.filter(
  ({ seatKind }) => !SEATING.lounge.some((kind) => kind === seatKind),
);

const standOf = ({ frame, name }: Sitter): LaptopStand => {
  if (frame.laptop === undefined) throw new Error(`${name}: nothing before him`);
  return frame.laptop;
};

/** Points over the whole of a laptop's foot, `stand` as its middle. */
function footOf(
  { width, depth }: InteriorObjectDef,
  at: { readonly x: number; readonly z: number },
  facing: number,
): { readonly x: number; readonly z: number }[] {
  const [sin, cos] = [Math.sin(facing), Math.cos(facing)];
  const shares = [-0.5, -0.25, 0, 0.25, 0.5];
  return shares.flatMap((u) =>
    shares.map((v) => ({
      x: at.x + u * width * cos + v * depth * sin,
      z: at.z - u * width * sin + v * depth * cos,
    })),
  );
}

/** How far a point is outside a thing's box from above; under nothing inside it. */
function outside(
  thing: InteriorObjectDef,
  point: { readonly x: number; readonly z: number },
): number {
  const turn = (thing.rotation * Math.PI) / 180;
  const [dx, dz] = [point.x - thing.x, point.z - thing.z];
  return Math.max(
    Math.abs(dx * Math.cos(turn) - dz * Math.sin(turn)) - thing.width / 2,
    Math.abs(dx * Math.sin(turn) + dz * Math.cos(turn)) - thing.depth / 2,
  );
}

/** Every place it is at on its way to him, the last where it stays. */
function wayOf(
  { laptop }: Sitter,
  stand: LaptopStand,
): { readonly x: number; readonly z: number }[] {
  const stops = stand.by === null ? [laptop, stand] : [laptop, stand.by, stand];
  return stops.slice(1).flatMap((to, i) => {
    const from = stops[i] ?? to;
    return Array.from({ length: 21 }, (_, k) => ({
      x: from.x + ((to.x - from.x) * k) / 20,
      z: from.z + ((to.z - from.z) * k) / 20,
    }));
  });
}

describe('a laptop somebody sits down to at a table', () => {
  it('is looked for in every place, for every seat', () => {
    expect(AT_TABLE.length).toBeGreaterThan(8);
    expect(AT_TABLE.some(({ name }) => name.includes('laptop-table on chair'))).toBe(true);
  });

  it.each(AT_TABLE)('$name: is straight before him, in reach, its screen to his face', (sitter) => {
    const { frame } = sitter;
    const stand = standOf(sitter);
    const [dx, dz] = [stand.x - frame.head.x, stand.z - frame.head.z];
    const ahead = dx * Math.sin(frame.facing) + dz * Math.cos(frame.facing);
    const aside = dx * Math.cos(frame.facing) - dz * Math.sin(frame.facing);
    expect(ahead).toBeGreaterThan(0.3);
    expect(ahead).toBeLessThan(0.6);
    expect(Math.abs(aside)).toBeLessThan(0.1);
    expect(Math.cos(stand.facing - frame.facing)).toBeCloseTo(-1, 6);
  });

  it.each(AT_TABLE)(
    '$name: stands on the table whole, and touches nothing on its way',
    (sitter) => {
      const { place, laptop, frame } = sitter;
      const stand = standOf(sitter);
      const top = laptop.elevation ?? 0;
      const on = place.objects.find(
        (thing) =>
          thing.room === laptop.room &&
          Math.abs((thing.elevation ?? 0) + thing.height - top) < 0.06 &&
          footOf(laptop, stand, stand.facing).every((point) => outside(thing, point) < 1e-6),
      );
      expect(on).toBeDefined();
      expect(frame.table?.topY).toBeCloseTo((on?.elevation ?? 0) + (on?.height ?? 0), 6);
      const inTheWay = place.objects.filter(
        (thing) =>
          thing.id !== laptop.id &&
          thing.room === laptop.room &&
          thing.height > LAPTOP.overM &&
          Math.abs((thing.elevation ?? 0) - top) < 0.06,
      );
      for (const at of wayOf(sitter, stand))
        for (const point of footOf(laptop, at, stand.facing))
          for (const thing of inTheWay) expect(outside(thing, point), thing.id).toBeGreaterThan(0);
    },
  );

  it.each(AT_TABLE)('$name: nor what the household leaves lying on that table', (sitter) => {
    const { place, laptop } = sitter;
    const stand = standOf(sitter);
    const cups = dressingSlots(place).filter(
      ({ room, elevation }) =>
        room === laptop.room && Math.abs(elevation - (laptop.elevation ?? 0)) < 0.06,
    );
    for (const at of wayOf(sitter, stand))
      for (const point of footOf(laptop, at, stand.facing))
        for (const cup of cups)
          expect(Math.hypot(point.x - cup.x, point.z - cup.z), cup.id).toBeGreaterThan(0.05);
  });

  it('stands before the chair already where a desk has one chair', () => {
    const desks = AT_TABLE.filter(
      ({ laptop }) => AT_TABLE.filter((other) => other.laptop === laptop).length === 1,
    );
    expect(desks.length).toBeGreaterThan(4);
    expect(
      desks.filter(({ place, laptop }) => laptopMoves(place, laptop)).map(({ name }) => name),
    ).toEqual([]);
  });

  it('is typed on for work, and not for a film', () => {
    const typedFor = (verb: 'work' | 'watch'): boolean[] => {
      const place = Object.values(INTERIORS).find(({ objects }) =>
        objects.some(({ id }) => id === 'laptop-table'),
      );
      const laptop = place?.objects.find(({ id }) => id === 'laptop-table');
      const def = findInteraction('laptop', verb);
      const on =
        place && laptop && def && seatingFor(place, laptop, def, NO_RESERVATIONS, 'him')?.on;
      if (!place || !on) throw new Error('no seat at the dining table');
      const use = { targetObjectId: 'laptop-table', verb, seatOn: on.objectId, seat: on.seat };
      return [poseOf(place, use)?.frame?.laptop?.typed].filter((typed) => typed !== undefined);
    };
    expect(typedFor('work')).toEqual([true]);
    expect(typedFor('watch')).toEqual([false]);
  });
});
