/**
 * A cooked meal, and how well it came out.
 *
 * A meal is not in the catalogue: nobody sells it, it is made. But it is
 * still an owned thing with a count, which is what lets the one ownership
 * model in `packages/sim/src/items/owned.ts` hold it with no second shape to
 * keep in step. So a meal's id carries its recipe and its grade —
 * `meal-pot-of-plenty-fine` — and two bowls of the same pot stack while a
 * good pot and a plain one do not, which is right: they are not the same
 * dinner.
 *
 * Grades, and what earns them, in `packages/sim/src/larder/cooking.ts`:
 *
 * - **fine** — everything fresh, made where it was meant to be made.
 * - **good** — something was on the turn.
 * - **plain** — made without the heat it wanted. Edible. Nobody is pleased.
 */

import { recipe, type RecipeDef } from './recipes.js';

export type MealGrade = 'plain' | 'good' | 'fine';

export const MEAL_GRADES: readonly MealGrade[] = ['plain', 'good', 'fine'];

/** What each grade does to a portion, and what it is called. */
export const MEAL_GRADE: Readonly<
  Record<MealGrade, { readonly label: string; readonly hunger: number; readonly sanity: number }>
> = {
  plain: { label: 'Plain', hunger: 0.7, sanity: 0 },
  good: { label: 'Good', hunger: 1, sanity: 1 },
  fine: { label: 'Fine', hunger: 1.25, sanity: 1.75 },
};

/** How long a cooked meal lasts on the shelf before it turns. */
export const MEAL_KEEPS_DAYS = 2;

const PREFIX = 'meal-';

/** The owned-item id for a cooked meal. */
export function mealItemId(recipeId: string, grade: MealGrade): string {
  return `${PREFIX}${recipeId}-${grade}`;
}

export interface MealId {
  readonly recipeId: string;
  readonly grade: MealGrade;
}

/**
 * Read a meal's id back, or undefined when it is not one.
 *
 * The grade is the last segment and a recipe id may itself hold dashes, so
 * the grade is matched off the end rather than by splitting and counting.
 */
export function parseMealItemId(itemId: string): MealId | undefined {
  if (!itemId.startsWith(PREFIX)) return undefined;
  const body = itemId.slice(PREFIX.length);
  for (const grade of MEAL_GRADES) {
    const tail = `-${grade}`;
    if (!body.endsWith(tail)) continue;
    const recipeId = body.slice(0, body.length - tail.length);
    if (recipe(recipeId) === undefined) return undefined;
    return { recipeId, grade };
  }
  return undefined;
}

/** Whether an owned line is a cooked meal rather than a grocery. */
export function isMealItem(itemId: string): boolean {
  return parseMealItemId(itemId) !== undefined;
}

export interface MealDef extends MealId {
  readonly itemId: string;
  readonly recipe: RecipeDef;
  /** `Pot of plenty`. The grade is drawn as a chip, not stuck on the name. */
  readonly name: string;
  readonly line: string;
  /** Hunger one portion gives at this grade, rounded to a whole point. */
  readonly hunger: number;
  readonly sanity: number;
  readonly keepsDays: number;
}

/** Everything a screen needs about one cooked meal. */
export function mealDef(itemId: string): MealDef | undefined {
  const parsed = parseMealItemId(itemId);
  if (parsed === undefined) return undefined;
  const def = recipe(parsed.recipeId);
  if (def === undefined) return undefined;
  const grade = MEAL_GRADE[parsed.grade];
  return {
    ...parsed,
    itemId,
    recipe: def,
    name: def.name,
    line: def.line,
    hunger: Math.round(def.hunger * grade.hunger),
    sanity: Math.round(def.sanity * grade.sanity),
    keepsDays: MEAL_KEEPS_DAYS,
  };
}
