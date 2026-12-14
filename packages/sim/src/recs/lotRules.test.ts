import { describe, expect, it } from 'vitest';
import {
  DISTRICT_LOT_RULES,
  LOT_AXES,
  SHOWCASE_STREETS,
  type LotRecipe,
  type ShowcaseStreet,
} from '@roomate/content';
import { districtProblems, neighbourPairs, sharedAxes, twinProblems } from './lotRules.js';

describe('designed variation: no two neighbours alike', () => {
  for (const street of SHOWCASE_STREETS) {
    it(`${street.name}: no neighbours share a move or more than four axes`, () => {
      expect(twinProblems(street)).toEqual([]);
    });

    it(`${street.name}: every lot follows the district rules, and one hero breaks them`, () => {
      const rules = DISTRICT_LOT_RULES[street.district];
      if (rules === undefined) throw new Error(`no rules for ${street.district}`);
      expect(districtProblems(street, rules)).toEqual([]);
    });
  }

  it('gives every lot an id and a name of its own', () => {
    const lots = SHOWCASE_STREETS.flatMap((street) => [...street.north, ...street.south]);
    expect(new Set(lots.map((one) => one.id)).size).toBe(lots.length);
    for (const street of SHOWCASE_STREETS) {
      const names = [...street.north, ...street.south].map((one) => one.name);
      expect(new Set(names).size, street.name).toBe(names.length);
    }
  });

  it('uses all six moves in every district with six lots or more', () => {
    for (const street of SHOWCASE_STREETS) {
      const moves = new Set([...street.north, ...street.south].map((one) => one.move));
      expect(moves.size, street.name).toBe(6);
    }
  });

  it('counts across the road as a neighbour', () => {
    const street = SHOWCASE_STREETS[0];
    if (street === undefined) throw new Error('no street');
    expect(neighbourPairs(street)).toHaveLength(
      street.north.length -
        1 +
        street.south.length -
        1 +
        Math.min(street.north.length, street.south.length),
    );
  });

  it('catches a clone, and catches a shared move on its own', () => {
    const street = SHOWCASE_STREETS[0];
    const first = street?.north[0];
    const second = street?.north[1];
    if (street === undefined || first === undefined || second === undefined)
      throw new Error('no lots');
    const clone: LotRecipe = { ...first, id: 'clone' };
    expect(sharedAxes(first, clone)).toHaveLength(LOT_AXES.length);
    const cloned: ShowcaseStreet = { ...street, north: [first, clone], south: [] };
    expect(twinProblems(cloned).length).toBeGreaterThanOrEqual(2);
    /* Different in everything but the move: still refused. */
    const sameMove: ShowcaseStreet = {
      ...street,
      north: [first, { ...second, move: first.move }],
      south: [],
    };
    expect(twinProblems(sameMove)).toHaveLength(1);
  });
});
