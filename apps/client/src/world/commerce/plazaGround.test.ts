/** Glasswharf Plaza: the way to the doors stays open, the water is water, and both open sides are built. */

import { describe, expect, it } from 'vitest';
import {
  BUILDING_DESIGNS,
  GLASSWHARF,
  GLASSWHARF_ARRIVAL,
  GLASSWHARF_CROWD,
  GLASSWHARF_PLAZA,
  PLAZA_NEIGHBOURS,
  PORTALS,
  ROOM_LIFE,
  WATER_GRID,
} from '@roomate/content';
import { findPath, navGridFor } from '@roomate/sim';
import { WATER_JETS, dropAt, jetTop } from './waterJets.ts';

function doors(): { readonly x: number; readonly z: number } {
  const at = GLASSWHARF_PLAZA.objects.find((o) => o.id === 'gw-doors')?.interactAt;
  if (at === undefined) throw new Error('the mall has doors');
  return at;
}
const DOORS = doors();

/** Metres from a point to the straight way from the crossing to the doors. */
function offTheWay(x: number, z: number): number {
  const from = GLASSWHARF_ARRIVAL;
  const [dx, dz] = [DOORS.x - from.x, DOORS.z - from.z];
  const t = Math.min(1, Math.max(0, ((x - from.x) * dx + (z - from.z) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(x - from.x - dx * t, z - from.z - dz * t);
}

describe('the ground of Glasswharf Plaza', () => {
  it('keeps the way from the crossing to the doors clear of everything solid', () => {
    const inTheWay = GLASSWHARF_PLAZA.objects.filter(
      (o) =>
        o.solid &&
        o.id !== 'gw-doors' &&
        offTheWay(o.x, o.z) - Math.max(o.width, o.depth) / 2 < 1.25,
    );
    /* The pillars stand either side of the doors themselves. */
    expect(inTheWay.map((o) => o.id).filter((id) => !id.startsWith('gw-pillar'))).toEqual([]);
  });

  it('puts nobody still on it, and no water', () => {
    for (const who of GLASSWHARF_CROWD.posted)
      if (who.id !== 'gw-guard') expect(offTheWay(who.x, who.z), who.id).toBeGreaterThan(1.25);
    const { x, z, columns, pitch } = WATER_GRID;
    expect(offTheWay(x + ((columns - 1) / 2) * pitch, z)).toBeGreaterThan(1.25);
  });

  it('lets him sit at every table and walk to every seat', () => {
    const grid = navGridFor(GLASSWHARF_PLAZA);
    const seats = GLASSWHARF_PLAZA.objects.filter((o) => o.restAt !== undefined);
    expect(seats.length).toBeGreaterThanOrEqual(10);
    for (const seat of seats) {
      const turn = (seat.rotation * Math.PI) / 180;
      const at = { x: seat.x + Math.sin(turn) * 0.9, z: seat.z + Math.cos(turn) * 0.9 };
      expect(findPath(grid, GLASSWHARF_ARRIVAL, at).length, seat.id).toBeGreaterThan(0);
    }
  });

  it('is built across both streets, with houses the kit knows', () => {
    for (const house of PLAZA_NEIGHBOURS)
      expect(BUILDING_DESIGNS[house.design], house.id).toBeDefined();
    const south = PLAZA_NEIGHBOURS.filter((house) => house.facing === 2);
    const east = PLAZA_NEIGHBOURS.filter((house) => house.facing === 3);
    const width = (id: string): number => BUILDING_DESIGNS[id]?.lot.width ?? 0;
    /* From end to end of the plaza on either side, no gap wider than a lane. */
    const covered = (
      from: number,
      to: number,
      lots: readonly (readonly [number, number])[],
    ): void => {
      let edge = from;
      for (const [at, w] of [...lots].sort((a, b) => a[0] - b[0])) {
        expect(at - w / 2 - edge).toBeLessThan(6);
        edge = Math.max(edge, at + w / 2);
      }
      expect(edge).toBeGreaterThanOrEqual(to);
    };
    covered(
      0,
      GLASSWHARF_PLAZA.width,
      south.map((h) => [h.x, width(h.design)] as const),
    );
    covered(
      0,
      GLASSWHARF_PLAZA.depth,
      east.map((h) => [h.z, width(h.design)] as const),
    );
  });

  it('names the way up the same over the doors and in Go', () => {
    const up = PORTALS.find((portal) => portal.from === GLASSWHARF && portal.to !== null);
    const board = ROOM_LIFE[GLASSWHARF_PLAZA.id]?.boards.find((b) => b.id === 'forkyard-up');
    expect(board?.title).toBe(up?.label);
    expect(Math.abs((board?.x ?? 0) - DOORS.x)).toBeLessThan(0.5);
  });
});

describe('the jets', () => {
  const cell = { x: 1, z: 2, phase: 0.7, share: 1 };

  it('are drops that rise and fall, never as high as his eyes, back on the slab', () => {
    const heights: number[] = [];
    for (let t = 0; t < 12; t += 0.03) {
      expect(jetTop(cell, t)).toBeLessThanOrEqual(WATER_JETS.high);
      for (let i = 0; i < WATER_JETS.dropsEach; i += 1) {
        const drop = dropAt(cell, i, t);
        heights.push(drop.y);
        expect(drop.y).toBeGreaterThan(0);
        expect(Math.hypot(drop.x - cell.x, drop.z - cell.z)).toBeLessThanOrEqual(WATER_JETS.spread);
        /* Thin enough to see him through. */
        expect(drop.size).toBeLessThan(0.05);
      }
    }
    expect(Math.max(...heights)).toBeGreaterThan(0.6);
    expect(Math.max(...heights)).toBeLessThan(0.85);
    expect(Math.min(...heights)).toBeLessThan(0.05);
  });
});
