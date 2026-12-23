/**
 * The food a shop sells before the game has a model of it.
 *
 * Every picture of a thing is taken of its own model, so these have none: a
 * list shows the sign of their kind instead. The list only shrinks. A food
 * leaves it when its model is made, and nothing new is sold without one
 * (`shopPictures.test.ts`).
 */

/** What sort of thing it is on a shelf, for its sign. */
export type FoodSign =
  | 'fruit'
  | 'vegetable'
  | 'leaves'
  | 'loaf'
  | 'bread'
  | 'sweet'
  | 'cone'
  | 'bottle'
  | 'cup'
  | 'tin'
  | 'shaker'
  | 'cubes'
  | 'grain'
  | 'nuts'
  | 'coffee'
  | 'packet'
  | 'hot';

export const FOOD_UNPICTURED: Readonly<Record<string, FoodSign>> = {
  'avocado-pair': 'fruit',
  'coconut-whole': 'fruit',
  'grape-bunch': 'fruit',
  'green-plantain': 'fruit',
  'guava-fruit': 'fruit',
  'lemon-pair': 'fruit',
  'orange-net': 'fruit',
  'papaya-fruit': 'fruit',
  'red-tomato': 'fruit',
  'strawberry-punnet': 'fruit',
  'fruit-cup': 'fruit',
  aubergine: 'vegetable',
  'cassava-root': 'vegetable',
  'chilli-pepper': 'vegetable',
  'corn-cobs': 'vegetable',
  cucumber: 'vegetable',
  'garlic-bulb': 'vegetable',
  'ginger-root': 'vegetable',
  'green-beans': 'vegetable',
  'okra-pods': 'vegetable',
  'pumpkin-wedge': 'vegetable',
  'yam-tuber': 'vegetable',
  'roast-corn': 'vegetable',
  'leafy-greens': 'leaves',
  'lettuce-head': 'leaves',
  'white-cabbage': 'leaves',
  'salad-box': 'leaves',
  'sliced-bread': 'loaf',
  'sweet-pastry': 'bread',
  'meat-pie': 'bread',
  'veg-samosa': 'bread',
  'biscuit-pack': 'sweet',
  'doughnut-pair': 'sweet',
  'ice-cream-cone': 'cone',
  'cola-bottle': 'bottle',
  'cooking-oil': 'bottle',
  'ginger-drink': 'bottle',
  'iced-tea': 'bottle',
  'malt-drink': 'bottle',
  'orange-fizz': 'bottle',
  'soda-crate': 'bottle',
  'soy-sauce': 'bottle',
  'vinegar-bottle': 'bottle',
  'energy-can': 'tin',
  'hot-chocolate': 'cup',
  'smoothie-cup': 'cup',
  'tea-cup': 'cup',
  'black-pepper': 'shaker',
  'curry-powder': 'shaker',
  'ground-coffee': 'coffee',
  groundnuts: 'nuts',
  'maize-meal': 'grain',
  'milk-powder': 'tin',
  'mixed-spice': 'shaker',
  'rolled-oats': 'grain',
  'stock-cubes': 'cubes',
  'table-salt': 'shaker',
  'tomato-paste': 'tin',
  'white-sugar': 'packet',
  'bean-cake': 'hot',
  'fried-chicken-box': 'hot',
  'fried-plantain-pack': 'hot',
  'fried-rice-plate': 'hot',
};
