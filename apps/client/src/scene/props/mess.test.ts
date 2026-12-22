/**
 * What the dirty flat costs, and that it is a flat and not a tip.
 *
 * `mergeParts` batches geometry by surface, colour and opacity together, so
 * the number of distinct batches *is* the draw-call cost and it can be
 * counted from the builders alone — which matters here, because this
 * container has no GPU and nothing measured in it may be called a frame
 * rate.
 *
 * The promise this lane made is that the mess costs the flat no more than
 * two extra batches. It actually costs none: every colour the fifteen
 * states paint with is one the clean flat is already drawing. That is what
 * the first test holds, and it is a stricter line than the budget.
 */

import { describe, expect, it } from 'vitest';
import { FLAT_3B, MESS_STATES, messObjects, type MessId, type ObjectDef } from '@roomate/content';
import { EVERY_BUILDER as BUILDERS } from './everyBuilder.testkit.ts';

/** What `mergeParts` keys its batches on. */
const batchesOf = (objects: readonly ObjectDef[]): ReadonlySet<string> => {
  const batches = new Set<string>();
  for (const object of objects) {
    for (const part of BUILDERS[object.kind](object)) {
      batches.add(`${part.surface ?? 'solid'}|${part.colour}|${String(part.opacity ?? 1)}`);
    }
  }
  return batches;
};

const EVERY_FAULT: readonly MessId[] = MESS_STATES.filter((s) => s.cause.kind === 'fault').map(
  (s) => s.id,
);

/** The flat at its worst: no cleanliness left and everything broken. */
const filthy = (): readonly ObjectDef[] => [
  ...FLAT_3B.objects,
  ...messObjects({ cleanliness: 0, faults: EVERY_FAULT }),
];

describe('what the dirty flat costs to draw', () => {
  it('adds no batch the clean flat was not already drawing', () => {
    const clean = batchesOf(FLAT_3B.objects);
    const extra = [...batchesOf(filthy())].filter((batch) => !clean.has(batch));
    expect(extra, `the mess invents ${String(extra.length)} batch(es)`).toEqual([]);
  });

  it('stays inside the two batches this lane was allowed', () => {
    expect(batchesOf(filthy()).size - batchesOf(FLAT_3B.objects).size).toBeLessThanOrEqual(2);
  });
});

describe('the mess itself', () => {
  it('builds all fifteen states', () => {
    expect(MESS_STATES).toHaveLength(15);
    for (const object of filthy().filter((o) => o.kind === 'mess')) {
      expect(BUILDERS.mess(object).length, `${object.id} builds nothing`).toBeGreaterThan(0);
    }
  });

  it('shows nothing in a spotless flat, and everything in a ruined one', () => {
    expect(messObjects({ cleanliness: 100 })).toEqual([]);
    expect(messObjects({ cleanliness: 0 })).toHaveLength(
      MESS_STATES.filter((s) => s.cause.kind === 'cleanliness').length,
    );
  });

  it('only gets worse as the flat does', () => {
    let seen = 0;
    for (let cleanliness = 100; cleanliness >= 0; cleanliness -= 1) {
      const count = messObjects({ cleanliness }).length;
      expect(count).toBeGreaterThanOrEqual(seen);
      seen = count;
    }
  });

  it('leaves breakages to a breakage, not to the washing up', () => {
    const atRockBottom = new Set(messObjects({ cleanliness: 0 }).map((o) => o.id));
    for (const fault of EVERY_FAULT) {
      expect(atRockBottom.has(`mess-${fault}`), `${fault} appears from neglect alone`).toBe(false);
    }
    expect(messObjects({ cleanliness: 100, faults: ['crack'] })).toHaveLength(1);
  });

  it('never blocks a raccoon', () => {
    for (const object of messObjects({ cleanliness: 0, faults: EVERY_FAULT })) {
      expect(object.solid, `${object.id} is solid`).toBe(false);
    }
  });

  it('keeps every state inside the room it belongs to', () => {
    for (const state of MESS_STATES) {
      const room = FLAT_3B.rooms.find((r) => r.id === state.room);
      expect(room, `${state.id} names a room the flat does not have`).toBeDefined();
      if (!room) continue;
      expect(state.x).toBeGreaterThanOrEqual(room.x[0] - 0.2);
      expect(state.x).toBeLessThanOrEqual(room.x[1] + 0.2);
      expect(state.z).toBeGreaterThanOrEqual(room.z[0] - 0.2);
      expect(state.z).toBeLessThanOrEqual(room.z[1] + 0.2);
    }
  });

  it('keeps every part within reach of its own footprint', () => {
    for (const object of filthy().filter((o) => o.kind === 'mess')) {
      const limit = Math.max(object.width, object.depth, object.height) + 0.6;
      for (const part of BUILDERS.mess(object)) {
        for (const axis of [0, 1, 2] as const) {
          expect(
            Math.abs(part.at[axis]),
            `${object.id} has a part ${String(part.at[axis])} m off centre`,
          ).toBeLessThanOrEqual(limit);
        }
      }
    }
  });
});
