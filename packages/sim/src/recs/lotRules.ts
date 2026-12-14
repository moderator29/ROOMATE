/**
 * The no-twins rule and the district rules for lot recipes (W-02).
 *
 * Pure checks over hand-written data. Nothing here invents a recipe: it only
 * says what is wrong with the ones that were written.
 */

import {
  LOT_AXES,
  LOT_MAX_SHARED_AXES,
  type DistrictLotRules,
  type LotAxis,
  type LotRecipe,
  type ShowcaseStreet,
} from '@roomate/content';

/** The axes two recipes have in common. */
export function sharedAxes(a: LotRecipe, b: LotRecipe): LotAxis[] {
  return LOT_AXES.filter((axis) => a[axis] === b[axis]);
}

/** Every pair of neighbours: next door on the same side, and straight across the road. */
export function neighbourPairs(street: ShowcaseStreet): [LotRecipe, LotRecipe][] {
  const pairs: [LotRecipe, LotRecipe][] = [];
  for (const side of [street.north, street.south]) {
    for (let i = 0; i < side.length - 1; i += 1) {
      const a = side[i];
      const b = side[i + 1];
      if (a !== undefined && b !== undefined) pairs.push([a, b]);
    }
  }
  for (let i = 0; i < Math.min(street.north.length, street.south.length); i += 1) {
    const a = street.north[i];
    const b = street.south[i];
    if (a !== undefined && b !== undefined) pairs.push([a, b]);
  }
  return pairs;
}

/** Neighbours that are too alike: more than four shared axes, or the same move. */
export function twinProblems(street: ShowcaseStreet): string[] {
  const problems: string[] = [];
  for (const [a, b] of neighbourPairs(street)) {
    const shared = sharedAxes(a, b);
    if (shared.includes('move')) {
      problems.push(`${a.id} and ${b.id} share the move "${a.move}"`);
    }
    if (shared.length > LOT_MAX_SHARED_AXES) {
      problems.push(`${a.id} and ${b.id} share ${shared.length} axes: ${shared.join(', ')}`);
    }
  }
  return problems;
}

const RULED: readonly Exclude<LotAxis, 'move'>[] = [
  'massing',
  'materials',
  'roof',
  'boundary',
  'planting',
  'lights',
];

/** The axes on which a recipe steps outside its district's rules. */
export function ruleBreaks(recipe: LotRecipe, rules: DistrictLotRules): string[] {
  const breaks: string[] = RULED.filter(
    (axis) => !(rules[axis] as readonly string[]).includes(recipe[axis]),
  );
  if (recipe.storeys < rules.storeys[0] || recipe.storeys > rules.storeys[1])
    breaks.push('storeys');
  return breaks;
}

/**
 * What is wrong with a street against its district's rules: an ordinary lot
 * outside them, a hero lot that breaks none, or not exactly one hero.
 */
export function districtProblems(street: ShowcaseStreet, rules: DistrictLotRules): string[] {
  const problems: string[] = [];
  const lots = [...street.north, ...street.south];
  const heroes = lots.filter((one) => one.hero);
  if (heroes.length !== 1) {
    problems.push(`${street.district} has ${heroes.length} hero lots; it needs exactly one`);
  }
  for (const recipe of lots) {
    const breaks = ruleBreaks(recipe, rules);
    if (recipe.hero && breaks.length === 0) {
      problems.push(`${recipe.id} is the hero lot and breaks no rule`);
    }
    if (!recipe.hero && breaks.length > 0) {
      problems.push(`${recipe.id} is outside the district rules on ${breaks.join(', ')}`);
    }
  }
  return problems;
}
