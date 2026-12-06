/**
 * The kitchen, proved.
 *
 * Covers the four things that would quietly rot the loop if they were wrong:
 * food going off across day boundaries, cooking with and without what it
 * needs, the arithmetic of portions and what was paid, and eating against
 * the needs model. The last test is the one that matters most — it prices a
 * day of food against the rent, because a food loop that does not bite is
 * decoration.
 */

import { describe, expect, it } from 'vitest';
import {
  coins,
  COOKED_HUNGER_PER_UNIT,
  ECONOMY,
  LARDER_TUNING,
  MEAL_GRADE,
  NEEDS,
  RECIPES,
  catalogueItem,
  foodFor,
  larderPlace,
  mealItemId,
  recipe,
  recipeUnits,
} from '@roomate/content';
import { createNeeds, stepNeeds } from '../needs/needs.js';
import {
  canCook,
  clearSpoiled,
  contentsOf,
  cook,
  cookPlan,
  eat,
  emptyLarder,
  foodDaysIn,
  freeSlots,
  hungerStrain,
  hungerStrainFactor,
  lifeOf,
  missingFor,
  moveToPlace,
  putAway,
  shoppingList,
  spoiledLines,
  turningLines,
  usedSlots,
  type Larder,
} from './index.js';

const DAY = 1;

/** Put a thing away and fail the test loudly if the kitchen refused. */
function stock(
  larder: Larder,
  itemId: string,
  count = 1,
  place: 'shelf' | 'chiller' = 'shelf',
  day = DAY,
): Larder {
  const price = catalogueItem(itemId)?.price ?? 0;
  const done = putAway(larder, { itemId, count, place, paidMinor: price * count }, day);
  if (!done.ok) throw new Error(`could not put ${itemId} away: ${done.reason}`);
  return done.larder;
}

function need(def: (typeof RECIPES)[number]): string {
  return def.needs.map((slot) => `${String(slot.count)} ${slot.tag}`).join(', ');
}

describe('putting shopping away', () => {
  it('takes food and refuses anything else', () => {
    const one = putAway(
      emptyLarder(),
      { itemId: 'red-tomato', count: 2, place: 'shelf', paidMinor: coins(18) },
      DAY,
    );
    expect(one.ok).toBe(true);
    const lamp = putAway(
      emptyLarder(),
      { itemId: 'desk-lamp', count: 1, place: 'shelf', paidMinor: 0 },
      DAY,
    );
    expect(lamp.ok).toBe(false);
  });

  it('counts things, not lines, against the cupboard', () => {
    const larder = stock(stock(emptyLarder(), 'long-rice', 2), 'red-tomato', 3);
    expect(usedSlots(larder, 'shelf')).toBe(5);
    expect(freeSlots(larder, 'shelf')).toBe(larderPlace('shelf').slots - 5);
  });

  it('refuses when the cupboard is full, so the cold space is a choice', () => {
    let larder = emptyLarder();
    larder = stock(larder, 'fresh-milk', larderPlace('chiller').slots, 'chiller');
    expect(freeSlots(larder, 'chiller')).toBe(0);
    const more = putAway(
      larder,
      { itemId: 'red-tomato', count: 1, place: 'chiller', paidMinor: 0 },
      DAY,
    );
    expect(more.ok).toBe(false);
    if (!more.ok) expect(more.reason).toMatch(/no room/i);
  });

  it('keeps two batches of one thing apart, because they go off apart', () => {
    let larder = stock(emptyLarder(), 'red-tomato', 2, 'shelf', 1);
    larder = stock(larder, 'red-tomato', 2, 'shelf', 4);
    expect(contentsOf(larder, 'shelf')).toHaveLength(2);
  });
});

describe('food goes off', () => {
  const tomato = foodFor('red-tomato');

  it('knows its own life', () => {
    expect(tomato?.keepsDays).toBe(4);
  });

  it('is fresh, then turning, then gone, across day boundaries', () => {
    // A tomato keeps four days on the shelf: turning from day three.
    expect(lifeOf('red-tomato', 'shelf', 1, 1)?.state).toBe('fresh');
    expect(lifeOf('red-tomato', 'shelf', 1, 3)?.state).toBe('fresh');
    expect(lifeOf('red-tomato', 'shelf', 1, 4)?.state).toBe('turning');
    expect(lifeOf('red-tomato', 'shelf', 1, 5)?.state).toBe('spoiled');
  });

  it('warns before it bites', () => {
    const larder = stock(emptyLarder(), 'red-tomato', 2, 'shelf', 1);
    expect(turningLines(larder, 4)).toHaveLength(1);
    expect(spoiledLines(larder, 4)).toHaveLength(0);
    expect(spoiledLines(larder, 5)).toHaveLength(1);
  });

  it('buys three times the life in the chiller', () => {
    const shelf = lifeOf('red-tomato', 'shelf', 1, 1);
    const cold = lifeOf('red-tomato', 'chiller', 1, 1);
    expect(cold?.lifeDays).toBe((shelf?.lifeDays ?? 0) * larderPlace('chiller').keepFactor);
    expect(lifeOf('red-tomato', 'chiller', 1, 8)?.state).toBe('fresh');
  });

  it('saves what is left when something wilting goes into the cold', () => {
    const larder = stock(emptyLarder(), 'leafy-greens', 1, 'shelf', 1);
    expect(spoiledLines(larder, 4)).toHaveLength(1);
    const moved = moveToPlace(larder, contentsOf(larder, 'shelf')[0]?.id ?? 0, 'chiller');
    expect(moved.ok).toBe(true);
    if (moved.ok) expect(spoiledLines(moved.larder, 4)).toHaveLength(0);
  });

  it('is an honest loss in coins and in mood, and the mood loss is capped', () => {
    let larder = stock(emptyLarder(), 'red-tomato', 3, 'shelf', 1);
    larder = stock(larder, 'strawberry-punnet', 2, 'shelf', 1);
    const gone = clearSpoiled(larder, 9);
    expect(gone.lostThings).toBe(5);
    expect(gone.lostMinor).toBe(coins(9) * 3 + coins(23) * 2);
    expect(gone.sanityCost).toBe(8);
    expect(gone.larder.inventory.items).toHaveLength(0);
  });
});

describe('cooking', () => {
  const pot = recipe('pot-of-plenty');

  it('says what a recipe needs, and what is missing, in shoppable words', () => {
    expect(pot).toBeDefined();
    if (pot === undefined) return;
    expect(need(pot)).toBe('1 starch, 2 veg, 1 flavour');
    const bare = missingFor(emptyLarder(), pot, DAY);
    expect(bare).toEqual([
      { tag: 'starch', short: 1 },
      { tag: 'veg', short: 2 },
      { tag: 'flavour', short: 1 },
    ]);
  });

  it('counts a half-stocked kitchen honestly', () => {
    if (pot === undefined) return;
    let larder = stock(emptyLarder(), 'long-rice', 1);
    larder = stock(larder, 'red-tomato', 1);
    expect(missingFor(larder, pot, DAY)).toEqual([
      { tag: 'veg', short: 1 },
      { tag: 'flavour', short: 1 },
    ]);
  });

  it('never counts one thing twice for two slots', () => {
    const brew = recipe('house-brew');
    if (brew === undefined) return;
    // Milk is both a drink and a fat, and one carton is still one thing.
    const larder = stock(emptyLarder(), 'fresh-milk', 1, 'chiller');
    expect(missingFor(larder, brew, DAY)).toEqual([{ tag: 'sweet', short: 1 }]);
  });

  it('makes a meal, eats the ingredients and carries what they cost', () => {
    if (pot === undefined) return;
    let larder = stock(emptyLarder(), 'long-rice', 1);
    larder = stock(larder, 'red-tomato', 2);
    larder = stock(larder, 'garlic-bulb', 1);
    const made = cook(larder, pot, 'cooker', DAY);
    expect(made.ok).toBe(true);
    if (!made.ok) return;
    expect(made.grade).toBe('fine');
    expect(made.portions).toBe(pot.portions);
    expect(made.itemId).toBe(mealItemId('pot-of-plenty', 'fine'));
    expect(made.minutes).toBe(pot.minutes);
    // 45 + 9 + 9 + 5, whole Coins, carried onto the pot.
    expect(made.ingredientsMinor).toBe(coins(68));
    // Three lines in, one pot out.
    expect(made.larder.inventory.items).toHaveLength(1);
    expect(made.larder.inventory.items[0]?.count).toBe(pot.portions);
  });

  it('reaches for what is closest to going off first', () => {
    if (pot === undefined) return;
    let larder = stock(emptyLarder(), 'long-rice', 1);
    larder = stock(larder, 'carrot-bunch', 2, 'shelf', DAY); // ten days
    larder = stock(larder, 'leafy-greens', 2, 'shelf', DAY); // two days
    larder = stock(larder, 'garlic-bulb', 1);
    const plan = cookPlan(larder, pot, DAY);
    expect(plan.ok).toBe(true);
    if (!plan.ok) return;
    const veg = plan.picks.filter((pick) => pick.tag === 'veg');
    expect(veg.every((pick) => pick.itemId === 'leafy-greens')).toBe(true);
  });

  it('caps the grade at good when something on the turn goes in', () => {
    if (pot === undefined) return;
    let larder = stock(emptyLarder(), 'long-rice', 1, 'shelf', 1);
    larder = stock(larder, 'red-tomato', 2, 'shelf', 1);
    larder = stock(larder, 'garlic-bulb', 1, 'shelf', 1);
    const made = cook(larder, pot, 'cooker', 4);
    expect(made.ok).toBe(true);
    if (made.ok) expect(made.grade).toBe('good');
  });

  it('cooks a hot recipe on a cold counter, and the meal is plain', () => {
    if (pot === undefined) return;
    let larder = stock(emptyLarder(), 'long-rice', 1);
    larder = stock(larder, 'red-tomato', 2);
    larder = stock(larder, 'garlic-bulb', 1);
    const made = cook(larder, pot, 'counter', DAY);
    expect(made.ok).toBe(true);
    if (!made.ok) return;
    expect(made.grade).toBe('plain');
    expect(made.coldCooked).toBe(true);
  });

  it('will not put anything spoiled in the pot', () => {
    if (pot === undefined) return;
    let larder = stock(emptyLarder(), 'long-rice', 1, 'shelf', 1);
    larder = stock(larder, 'leafy-greens', 2, 'shelf', 1);
    larder = stock(larder, 'garlic-bulb', 1, 'shelf', 1);
    expect(canCook(larder, pot, 1)).toBe(true);
    expect(canCook(larder, pot, 6)).toBe(false);
    expect(missingFor(larder, pot, 6)).toEqual([{ tag: 'veg', short: 2 }]);
  });

  it('can never strand a finished pot for want of room', () => {
    for (const def of RECIPES) {
      expect(def.portions, def.id).toBeLessThanOrEqual(recipeUnits(def));
    }
  });
});

describe('eating', () => {
  const pot = recipe('pot-of-plenty');

  it('moves the need, and a meal is worth more than its parts', () => {
    if (pot === undefined) return;
    const needs = createNeeds({ hunger: 30 });
    let larder = stock(emptyLarder(), 'long-rice', 1);
    larder = stock(larder, 'red-tomato', 3);
    larder = stock(larder, 'garlic-bulb', 1);

    const raw = eat(larder, needs, contentsOf(larder, 'shelf')[1]?.id ?? 0, DAY);
    expect(raw.ok).toBe(true);
    if (!raw.ok) return;
    expect(raw.hunger).toBe(foodFor('red-tomato')?.rawHunger);
    expect(raw.cooked).toBe(false);

    const made = cook(larder, pot, 'cooker', DAY);
    if (!made.ok) return;
    const bowl = made.larder.inventory.items.find((line) => line.itemId === made.itemId);
    const meal = eat(made.larder, needs, bowl?.id ?? 0, DAY);
    expect(meal.ok).toBe(true);
    if (!meal.ok) return;
    expect(meal.hunger).toBe(Math.round(pot.hunger * MEAL_GRADE.fine.hunger));
    expect(meal.hunger).toBeGreaterThan(raw.hunger * 3);
    expect(meal.sanity).toBeGreaterThan(0);
    expect(meal.left).toBe(pot.portions - 1);
    expect(meal.cooked).toBe(true);
  });

  it('refuses a full raccoon and anything that has turned', () => {
    const larder = stock(emptyLarder(), 'red-tomato', 1, 'shelf', 1);
    const lineId = contentsOf(larder, 'shelf')[0]?.id ?? 0;
    const full = eat(larder, createNeeds({ hunger: NEEDS.max }), lineId, DAY);
    expect(full.ok).toBe(false);
    const gone = eat(larder, createNeeds({ hunger: 10 }), lineId, 9);
    expect(gone.ok).toBe(false);
    if (!gone.ok) expect(gone.reason).toMatch(/turned/i);
  });

  it('makes a hungry day harder through the needs model, not beside it', () => {
    expect(hungerStrainFactor(NEEDS.max)).toBe(0);
    expect(hungerStrainFactor(LARDER_TUNING.strainBelow)).toBe(0);
    expect(hungerStrainFactor(0)).toBe(1);

    const fed = createNeeds({ hunger: 80, energy: 60, sanity: 60 });
    const starving = createNeeds({ hunger: 0, energy: 60, sanity: 60 });
    expect(hungerStrain(fed)).toEqual({});

    const fedHour = stepNeeds(fed, 1, hungerStrain(fed));
    const hungryHour = stepNeeds(starving, 1, hungerStrain(starving));
    expect(hungryHour.energy).toBeLessThan(fedHour.energy);
    expect(hungryHour.sanity).toBeLessThan(fedHour.sanity);
  });
});

describe('the shopping list', () => {
  it('asks for a tag once, with the largest shortfall, and what would do', () => {
    const list = shoppingList(emptyLarder(), DAY);
    const veg = list.entries.find((entry) => entry.tag === 'veg');
    expect(veg?.count).toBe(2);
    expect(veg?.forRecipes.length).toBeGreaterThan(1);
    expect(veg?.picks.length).toBeGreaterThan(0);
    expect(list.short).toBe(true);
    expect(list.daysIn).toBe(0);
  });

  it('names what wants eating today and goes quiet when the kitchen is stocked', () => {
    let larder = stock(emptyLarder(), 'leafy-greens', 2, 'shelf', 1);
    larder = stock(larder, 'long-rice', 2);
    larder = stock(larder, 'garlic-bulb', 1);
    larder = stock(larder, 'tinned-beans', 2);
    larder = stock(larder, 'cooking-oil', 1);
    larder = stock(larder, 'apple-bag', 2);
    larder = stock(larder, 'carrot-bunch', 2);
    larder = stock(larder, 'fresh-milk', 1, 'chiller');
    const list = shoppingList(larder, 2);
    expect(list.useFirst.map((line) => line.itemId)).toContain('leafy-greens');
    expect(list.entries).toEqual([]);
    expect(list.daysIn).toBeGreaterThan(1);
  });
});

describe('the food economy, in numbers', () => {
  /*
   * These are assertions about the shape of the game, not about the code.
   * If a price or a need changes and the loop stops biting, this fails and
   * somebody has to decide on purpose rather than by accident.
   */
  const pot = recipe('pot-of-plenty');

  it('asks a raccoon for a day of food that rent can still be paid around', () => {
    if (pot === undefined) return;
    // A day takes 132 hunger points: 5.5 an hour, twenty-four hours.
    expect(LARDER_TUNING.hungerPerDay).toBe(132);

    // One pot of plenty: rice 45, two tomatoes 18, garlic 5 = 68 Coins,
    // four portions at 38 hunger each once it is graded fine.
    const ingredients = coins(45 + 9 + 9 + 5);
    const perPortion = Math.round(pot.hunger * MEAL_GRADE.fine.hunger);
    expect(perPortion).toBe(38);
    const portionsPerDay = LARDER_TUNING.hungerPerDay / perPortion;
    const dayOfCooking = (ingredients / pot.portions) * portionsPerDay;

    // Cooking a day costs about 59 Coins. Rent is 1,200 a week, so 171 a
    // day: food is roughly a third of rent and never the whole problem.
    expect(Math.round(dayOfCooking / 100)).toBe(59);
    const rentPerDay = ECONOMY.rentAmount / ECONOMY.rentEveryDays;
    expect(dayOfCooking).toBeLessThan(rentPerDay / 2);

    // The 250 a player starts on is two days of food and nothing else, which
    // is why the week has to be worked.
    expect(ECONOMY.startBalance / dayOfCooking).toBeLessThan(5);
  });

  it('makes cooking clearly better value than buying it hot', () => {
    if (pot === undefined) return;
    const ingredients = coins(45 + 9 + 9 + 5);
    const cookedPerHunger =
      ingredients / (pot.portions * Math.round(pot.hunger * MEAL_GRADE.fine.hunger));

    const box = catalogueItem('fried-chicken-box');
    const boxFood = foodFor('fried-chicken-box');
    const boughtPerHunger = (box?.price ?? 0) / (boxFood?.rawHunger ?? 1);
    expect(cookedPerHunger * 2).toBeLessThan(boughtPerHunger);

    const tomato = catalogueItem('red-tomato');
    const tomatoFood = foodFor('red-tomato');
    const rawPerHunger = (tomato?.price ?? 0) / (tomatoFood?.rawHunger ?? 1);
    expect(cookedPerHunger).toBeLessThan(rawPerHunger);
  });

  it('a stocked kitchen holds about two days, which is what it is sized for', () => {
    let larder = stock(emptyLarder(), 'long-rice', 2);
    larder = stock(larder, 'red-tomato', 4, 'chiller');
    larder = stock(larder, 'garlic-bulb', 1);
    larder = stock(larder, 'dried-beans', 2);
    larder = stock(larder, 'cooking-oil', 1);
    larder = stock(larder, 'carrot-bunch', 2);
    larder = stock(larder, 'rolled-oats', 1);
    // Thirteen things, at the book's own twenty-one hunger a thing.
    expect(COOKED_HUNGER_PER_UNIT).toBe(21);
    expect(foodDaysIn(larder, DAY)).toBeGreaterThan(LARDER_TUNING.stockDays);
  });
});

describe('the slot allocator', () => {
  /*
   * The bug this was written for: spring onions are both a vegetable and a
   * flavour, and the vegetable slot used to take the last bunch because it
   * was closest to going off — leaving the flavour slot to report a kitchen
   * short of something it was standing in.
   */
  it('does not spend a multi-purpose food on a slot another one needs', () => {
    const pot = recipe('pot-of-plenty');
    if (pot === undefined) return;
    let larder = stock(emptyLarder(), 'corn-cobs', 1, 'chiller');
    larder = stock(larder, 'carrot-bunch', 2, 'chiller');
    larder = stock(larder, 'spring-onion', 1, 'chiller');
    expect(missingFor(larder, pot, DAY)).toEqual([]);

    const plan = cookPlan(larder, pot, DAY);
    expect(plan.ok).toBe(true);
    if (!plan.ok) return;
    expect(plan.picks.find((pick) => pick.tag === 'flavour')?.itemId).toBe('spring-onion');
    expect(plan.picks.filter((pick) => pick.tag === 'veg').map((pick) => pick.itemId)).toEqual([
      'carrot-bunch',
    ]);
  });

  it('still reports what is missing in the order the recipe reads', () => {
    const stew = recipe('long-stew');
    if (stew === undefined) return;
    const larder = stock(emptyLarder(), 'carrot-bunch', 2);
    expect(missingFor(larder, stew, DAY).map((gap) => gap.tag)).toEqual([
      'protein',
      'starch',
      'flavour',
    ]);
  });
});
