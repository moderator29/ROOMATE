/**
 * The kitchen is not allowed to invent a colour.
 *
 * Parts merge by surface, colour and opacity together (`mergeParts` in
 * `shapes.tsx`), so the flat draws one mesh per material and **one new
 * colour anywhere is one more draw call for the whole flat**. The kitchen
 * pass of 8 December was given a hard ceiling for that reason.
 *
 * Counting the kitchen's own materials is not the test worth writing: the
 * kitchen may use twelve and cost nothing, if every one of them is already
 * being drawn for the bedroom or the living room. What costs a draw call is
 * a material *only* the kitchen uses. So that is what is pinned here, by
 * name, with the one entry that is allowed and why.
 *
 * If this fails, a kitchen prop has reached for a colour outside
 * `PROPS` or for one no other room uses. Pick the nearest token the flat
 * already draws rather than raising the number.
 */

import { describe, expect, it } from 'vitest';
import { FLAT_3B, type InteriorObjectDef, type ObjectKind } from '@roomate/content';
import { EVERY_BUILDER as BUILDERS } from './everyBuilder.testkit.ts';
import type { Part } from './shapes.tsx';

/** The kinds this file owns, as `registry.ts` maps them. */
const KITCHEN: readonly ObjectKind[] = [
  'fridge',
  'cooker',
  'sink',
  'counter',
  'cupboard',
  'kettle',
  'washer',
  'drying-rack',
  'bin-bag',
];

/**
 * The one material the kitchen is allowed to have to itself.
 *
 * The wall cupboard throws a soft shadow down the splashback behind the
 * worktop at an opacity nothing else in the flat uses. It buys a wall unit
 * that is attached to the wall rather than floating off it, which is worth
 * the call; every other kitchen material is shared with another room.
 */
const ALLOWED_TO_ITSELF = ['soft|#46503f|0.18'];

const keyOf = (p: Part): string => `${p.surface ?? 'solid'}|${p.colour}|${p.opacity ?? 1}`;

function materialsOf(kinds: (kind: ObjectKind) => boolean): Set<string> {
  const keys = new Set<string>();
  for (const object of FLAT_3B.objects as readonly InteriorObjectDef[]) {
    if (!kinds(object.kind)) continue;
    for (const part of BUILDERS[object.kind](object)) keys.add(keyOf(part));
  }
  return keys;
}

describe('the kitchen, counted by the draw calls it costs', () => {
  it('uses no material the rest of the flat is not already drawing', () => {
    const mine = materialsOf((kind) => KITCHEN.includes(kind));
    const theirs = materialsOf((kind) => !KITCHEN.includes(kind));
    const alone = [...mine].filter((key) => !theirs.has(key)).sort();
    expect(alone).toEqual(ALLOWED_TO_ITSELF);
  });

  it('leaves the flat on the same number of merged materials either way', () => {
    const everything = materialsOf(() => true);
    const withoutKitchen = materialsOf((kind) => !KITCHEN.includes(kind));
    expect(everything.size - withoutKitchen.size).toBe(ALLOWED_TO_ITSELF.length);
  });
});
