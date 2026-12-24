/**
 * Whoever sits outdoors sits on the thing that is drawn there.
 *
 * The founder, 23 December: "no one should sit on the ground". On the beach
 * the towel is the seat and on The Green the picnic rug, and then he is on the
 * cloth, not on the sand or the grass beside it. The people are placed in
 * plain code and the furniture is drawn in other files, so the two are held
 * together here.
 */

import { describe, expect, it } from 'vitest';
import { DEEP_END_INTERIOR, DEEP_END_OFFSET, DEEP_END_PEOPLE, kneesOver } from '@roomate/content';
import { beachLayout } from '../coast/beach/beachLayout.ts';
import { beachPeople } from '../coast/beach/beachPeople.ts';
import { greenPeople, RUG } from '../theGreen/greenPlan.ts';
import { quarterLooks, quarterStanders } from '../nightlife/streetCast.ts';
import { CHAIR_DEPTH_M, terrace } from '../nightlife/layout.ts';

interface Cloth {
  readonly x: number;
  readonly z: number;
  readonly turn: number;
}

/** A point in a thing's own frame, across it and along it. */
function local(on: Cloth, x: number, z: number): readonly [number, number] {
  const [dx, dz] = [x - on.x, z - on.z];
  const [sin, cos] = [Math.sin(on.turn), Math.cos(on.turn)];
  return [dx * cos - dz * sin, dx * sin + dz * cos];
}

/** Hips to toes of a sitter with his legs out in front, metres. */
const LEGS_M = 0.45;

const onCloth = (
  on: Cloth,
  him: { readonly x: number; readonly z: number; readonly facing: number },
  half: readonly [number, number],
): boolean =>
  [0, LEGS_M].every((ahead) => {
    const [u, v] = local(
      on,
      him.x + Math.sin(him.facing) * ahead,
      him.z + Math.cos(him.facing) * ahead,
    );
    return Math.abs(u) <= half[0] && Math.abs(v) <= half[1];
  });

describe('sitting outdoors', () => {
  it('on the beach: every sitter on something low is on a towel, all of him', () => {
    const layout = beachLayout();
    const low = beachPeople(layout).filter(
      ({ activity, seatY }) => activity === 'sitting' && (seatY ?? 1) < 0.1,
    );
    expect(low.length).toBeGreaterThan(3);
    for (const him of low) {
      expect(
        layout.towels.some((towel) => onCloth(towel, him, [0.45, 0.9])),
        him.id,
      ).toBe(true);
    }
  });

  it('on The Green: the picnic is on the rug', () => {
    const low = greenPeople().filter(
      ({ activity, seatY }) => activity === 'sitting' && (seatY ?? 1) < 0.1,
    );
    expect(low).toHaveLength(2);
    for (const him of low) expect(onCloth(RUG, him, [1.05, 0.75])).toBe(true);
  });

  it('on the night terrace: in the chairs, facing the table', () => {
    const { chairs, tables } = terrace();
    const sat = quarterStanders(true, quarterLooks(80)).filter(
      ({ activity }) => activity === 'sitting',
    );
    expect(sat.length).toBeGreaterThan(0);
    for (const him of sat) {
      /* As far forward of the middle as brings his knees over the front edge. */
      const over = kneesOver(CHAIR_DEPTH_M);
      const [x, z] = [him.x - Math.sin(him.facing) * over, him.z - Math.cos(him.facing) * over];
      expect(chairs.some((one) => Math.hypot(one.x - x, one.z - z) < 0.01)).toBe(true);
      const near = Math.min(...tables.map((t) => Math.hypot(t.x - him.x, t.z - him.z)));
      const ahead = tables.map((t) =>
        Math.hypot(
          t.x - him.x - Math.sin(him.facing) * 0.1,
          t.z - him.z - Math.cos(him.facing) * 0.1,
        ),
      );
      expect(Math.min(...ahead)).toBeLessThan(near);
    }
  });

  it('on a lounger his legs lie along it, not down through the mattress', () => {
    const up = beachPeople(beachLayout()).filter(({ legsAlong }) => legsAlong === true);
    const loungers = beachLayout().loungers;
    expect(up.length).toBeGreaterThan(3);
    for (const him of beachPeople(beachLayout())) {
      if (him.activity !== 'sitting') continue;
      const on = loungers.some((one) => Math.hypot(one.x - him.x, one.z - him.z) < 0.4);
      expect(him.legsAlong === true, him.id).toBe(on);
    }
  });

  it('in the Deep End: a booth regular is on a side bench, never on the table', () => {
    const regulars = DEEP_END_PEOPLE.filter(({ seatY }) => seatY !== undefined);
    expect(regulars).toHaveLength(3);
    for (const him of regulars) {
      const [x, z] = [him.x + DEEP_END_OFFSET.x, him.z + DEEP_END_OFFSET.z];
      const under = DEEP_END_INTERIOR.objects.filter(
        (one) =>
          one.id.startsWith('deep-end-booth-') &&
          Math.abs(one.x - x) <= one.width / 2 &&
          Math.abs(one.z - z) <= one.depth / 2,
      );
      expect(under.map(({ id }) => id)).toEqual([him.id.replace('booth-', 'deep-end-booth-side-')]);
      expect(under[0]?.height).toBe(him.seatY);
    }
  });
});
