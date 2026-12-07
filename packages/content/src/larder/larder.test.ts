/**
 * The kitchen's data, held to its own promises.
 *
 * Content tests are cheap and they catch the thing a rule cannot: a recipe
 * that asks for a tag no food carries is a recipe nobody can ever cook, and
 * it would pass every type check in the repository.
 */

import { describe, expect, it } from 'vitest';
import { catalogueItem } from '../catalogue/index.js';
import {
  APPLIANCES,
  appliance,
  foodFor,
  foodTagPhrase,
  FOOD_TAGS,
  FOOD_TAG_LABEL,
  FOOD_TAG_PLURAL,
  larderPlace,
  LARDER_COPY,
  LARDER_PLACES,
  LARDER_PLACE_IDS,
  MEAL_GRADES,
  mealDef,
  mealItemId,
  parseMealItemId,
  RECIPES,
  recipeUnits,
  shoppingPicks,
  WRITTEN_FOODS,
} from './index.js';

describe('the cupboards and the appliances', () => {
  it('cover their own unions, which is what lets the lookups be total', () => {
    for (const id of LARDER_PLACE_IDS) expect(larderPlace(id).id).toBe(id);
    expect(LARDER_PLACES).toHaveLength(LARDER_PLACE_IDS.length);
    for (const def of APPLIANCES) expect(appliance(def.id).id).toBe(def.id);
  });

  it('are both real objects in the flat, and one of them heats', () => {
    expect(APPLIANCES.some((def) => def.heats)).toBe(true);
    expect(APPLIANCES.map((def) => def.objectId)).toEqual(['cooker', 'counter']);
  });
});

describe('the foods', () => {
  it('are all things the catalogue actually sells', () => {
    for (const entry of WRITTEN_FOODS) {
      expect(catalogueItem(entry.id), entry.id).toBeDefined();
    }
  });

  it('keep for a sensible time and give something back', () => {
    for (const entry of WRITTEN_FOODS) {
      expect(entry.keepsDays, entry.id).toBeGreaterThan(0);
      expect(entry.rawHunger, entry.id).toBeGreaterThan(0);
    }
  });

  it('give every grocery an answer, written out or by its shelf', () => {
    expect(foodFor('red-tomato')).toBeDefined();
    expect(foodFor('cola-bottle')?.tags).toEqual(['drink']);
    // Not food. The kitchen refuses to hold it.
    expect(foodFor('desk-lamp')).toBeUndefined();
  });
});

describe('the recipe book', () => {
  it('asks for nothing no food carries', () => {
    for (const def of RECIPES) {
      for (const slot of def.needs) {
        expect(FOOD_TAGS, `${def.id} wants ${slot.tag}`).toContain(slot.tag);
        const picks = shoppingPicks(slot.tag);
        expect(picks.length, `nothing on a shelf is ${slot.tag}`).toBeGreaterThan(0);
      }
    }
  });

  it('never makes more than it eats, so a pot always has somewhere to go', () => {
    for (const def of RECIPES) {
      expect(def.portions, def.id).toBeLessThanOrEqual(recipeUnits(def));
    }
  });

  it('is written, not generated', () => {
    for (const def of RECIPES) {
      expect(def.name.length, def.id).toBeGreaterThan(2);
      expect(def.line.split(' ').length, `${def.id} runs long`).toBeLessThanOrEqual(12);
    }
  });
});

describe('meal ids', () => {
  it('survive a round trip, grade and all', () => {
    for (const def of RECIPES) {
      for (const grade of MEAL_GRADES) {
        const id = mealItemId(def.id, grade);
        expect(parseMealItemId(id)).toEqual({ recipeId: def.id, grade });
        expect(mealDef(id)?.name).toBe(def.name);
      }
    }
  });

  it('are not confused with anything else that is owned', () => {
    expect(parseMealItemId('red-tomato')).toBeUndefined();
    expect(parseMealItemId('meal-nothing-fine')).toBeUndefined();
    expect(parseMealItemId('meal-pot-of-plenty-splendid')).toBeUndefined();
  });

  it('are worth more the better they came out', () => {
    const plain = mealDef(mealItemId('pot-of-plenty', 'plain'));
    const fine = mealDef(mealItemId('pot-of-plenty', 'fine'));
    expect(fine?.hunger ?? 0).toBeGreaterThan(plain?.hunger ?? 0);
    expect(fine?.sanity ?? 0).toBeGreaterThan(plain?.sanity ?? 0);
  });
});

describe('the words', () => {
  it('counts a kind of food the way a player would say it', () => {
    expect(foodTagPhrase('veg', 1)).toBe(FOOD_TAG_LABEL.veg);
    expect(foodTagPhrase('veg', 2)).toBe(`2 ${FOOD_TAG_PLURAL.veg}`);
  });

  /*
   * No currency symbol is checked here on purpose: `neutrality.test.ts`
   * already scans every file under `packages/content/src` for one, this
   * table included, and a second copy of that rule would have to name the
   * symbols — which is the very thing that guard forbids outside itself.
   */
  it('ship no emoji and nothing left to finish', () => {
    for (const [id, line] of Object.entries(LARDER_COPY)) {
      expect(line, id).not.toMatch(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u);
      expect(line.toLowerCase(), id).not.toContain('coming soon');
      expect(line.split(' ').length, `${id} runs long`).toBeLessThanOrEqual(12);
    }
  });
});
