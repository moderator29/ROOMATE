/**
 * Who the crowd is made of.
 *
 * `CrowdKind.heightScale` sat in the schema from the day the kinds were
 * written and was read by nobody, so every kind of townsperson came out
 * exactly as tall as a raccoon and a street of four kinds was a street of
 * one silhouette with different heads on it. This is the test that keeps it
 * wired up.
 */

import { describe, expect, it } from 'vitest';
import { BUILD_SCALE, CITIZEN_ROLES, CROWD_KINDS, CROWD_LOOKS, WORKWEAR } from '@roomate/content';
import { hairColour, makeCitizens, workwearFor } from './citizens.js';
import type { CrowdGround } from './ground.js';

const ground: CrowdGround = {
  ways: [
    {
      id: 'ring',
      points: [
        { x: 0, z: 0 },
        { x: 10, z: 0 },
        { x: 10, z: 10 },
        { x: 0, z: 10 },
      ],
    },
  ],
  stations: [
    { id: 'door', kind: 'home', x: 1, z: 1, facing: 0, way: 0, at: 0 },
    { id: 'office', kind: 'work', x: 9, z: 1, facing: 0, way: 0, at: 1 },
    { id: 'counter', kind: 'market', x: 9, z: 9, facing: 0, way: 0, at: 2 },
    { id: 'bench', kind: 'green', x: 5, z: 9, facing: 0, way: 0, at: 2 },
    { id: 'shop', kind: 'errand', x: 1, z: 9, facing: 0, way: 0, at: 3 },
  ],
};

const mean = (list: readonly number[]): number =>
  list.reduce((sum, value) => sum + value, 0) / Math.max(1, list.length);

function heightsByKind(count = 400): Map<string, number[]> {
  const out = new Map<string, number[]>();
  for (const citizen of makeCitizens('kinds-test', ground, count)) {
    const heights = out.get(citizen.look.kind.id) ?? [];
    heights.push(citizen.look.height);
    out.set(citizen.look.kind.id, heights);
  }
  return out;
}

describe('a citizen look', () => {
  it('puts every kind in the table on the street', () => {
    const byKind = heightsByKind();
    for (const kind of CROWD_KINDS) {
      expect(byKind.get(kind.id)?.length ?? 0, `no ${kind.id} in four hundred`).toBeGreaterThan(0);
    }
  });

  it('builds a kind at its own height, not only its own head', () => {
    const byKind = heightsByKind();
    for (const kind of CROWD_KINDS) {
      const average = mean(byKind.get(kind.id) ?? []);
      /*
       * The kind's scale on top of the cast's own narrow range of builds,
       * and the city's ruler on top of both. Taking the ruler back off is
       * what leaves the build roll on its own, which is what this is about:
       * a kind must vary within the band rather than sit at one height.
       */
      const build = average / kind.heightScale / BUILD_SCALE;
      expect(build).toBeGreaterThan(CROWD_LOOKS.height.min * 0.95);
      expect(build).toBeLessThan(CROWD_LOOKS.height.max * 1.05);
    }
  });

  it('makes the shorter kind shorter than the taller one', () => {
    const byKind = heightsByKind();
    expect(mean(byKind.get('townsfolk-stout') ?? [])).toBeLessThan(
      mean(byKind.get('townsfolk') ?? []),
    );
  });

  it('gives hair that does not track skin', () => {
    const people = makeCitizens('kinds-test', ground, 200);
    const hairs = new Set(people.map((person) => person.look.hair));
    /* More than one or two tones on the street. */
    expect(hairs.size).toBeGreaterThan(4);
    for (const hair of hairs) expect(CROWD_LOOKS.hairs).toContain(hair);
    /*
     * The whole reason hair is its own mesh with its own colour: two
     * people in the same skin do not have to share a haircut.
     */
    const bySkin = new Map<string, Set<string>>();
    for (const person of people) {
      const seen = bySkin.get(person.look.fur) ?? new Set<string>();
      seen.add(person.look.hair);
      bySkin.set(person.look.fur, seen);
    }
    const spread = [...bySkin.values()].filter((seen) => seen.size > 1);
    expect(spread.length).toBeGreaterThan(0);
  });

  it('picks a hair colour for any mix, including a negative one', () => {
    for (const mix of [-9, -1, 0, 1, 7, 331]) {
      expect(CROWD_LOOKS.hairs).toContain(hairColour(mix));
    }
  });

  it('is the same crowd on every device', () => {
    const once = makeCitizens('kinds-test', ground, 40);
    const again = makeCitizens('kinds-test', ground, 40);
    expect(once).toEqual(again);
  });

  it('dresses a role for work only at the stop that is the job', () => {
    /*
     * The garment is a function of the role and the stop, with no roll in
     * it — which is why adding it could not shift the seeded crowd by a
     * single person, the fault the hair change had to work around.
     */
    for (const role of CITIZEN_ROLES) {
      if (role.workwear === null) {
        for (const stop of ['home', 'work', 'market', 'green', 'errand'] as const) {
          expect(workwearFor(role, stop)).toBeNull();
        }
        continue;
      }
      expect(workwearFor(role, role.workwear.at)).toBe(WORKWEAR[role.workwear.wear]);
      /* Off duty they are in their own coat, wherever they happen to be. */
      for (const stop of ['home', 'work', 'market', 'green', 'errand'] as const) {
        if (stop === role.workwear.at) continue;
        expect(workwearFor(role, stop)).toBeNull();
      }
    }
  });
});
