/**
 * Food and drink: the market stalls, the supermarket aisles, the kiosk.
 *
 * This is the cheapest and most-visited end of the catalogue, so it is the
 * widest. A market exists to be walked through, and a stall with four things
 * on it is a backdrop.
 *
 * Nothing here is tied to one country. Produce is produce everywhere; a pack
 * decides which stalls a given city's market actually puts out.
 */

import { item, type CatalogueItem } from './types.js';

/** Fruit, vegetables and anything else sold loose and fresh. */
export const PRODUCE: readonly CatalogueItem[] = [
  item('green-plantain', 'Green plantain', 'produce', 12, 'Needs another day. Or a hot pan.'),
  item('ripe-plantain', 'Ripe plantain', 'produce', 14, 'Black skin, sweet inside. Trust it.'),
  item('sweet-banana', 'Bunch of bananas', 'produce', 10, 'Five of them. Two will go brown.'),
  item('red-tomato', 'Tomatoes', 'produce', 9, 'The base of nearly everything.'),
  item('white-onion', 'Onions', 'produce', 7, 'Buy more than you think you need.'),
  item('garlic-bulb', 'Garlic', 'produce', 5, 'One bulb lasts a fortnight.'),
  item('ginger-root', 'Ginger root', 'produce', 6, 'Knobbly, and worth the peeling.'),
  item('chilli-pepper', 'Hot peppers', 'produce', 8, 'Small, red, and not joking.'),
  item('bell-pepper', 'Sweet peppers', 'produce', 11, 'For colour as much as taste.'),
  item('leafy-greens', 'Leafy greens', 'produce', 10, 'Wilts by Thursday. Use them.'),
  item('white-cabbage', 'Cabbage', 'produce', 9, 'One head feeds you three times.'),
  item('carrot-bunch', 'Carrots', 'produce', 8, 'Good raw, better roasted.'),
  item('potato-sack', 'Bag of potatoes', 'produce', 22, 'Heavy going home, worth it after.'),
  item('sweet-potato', 'Sweet potatoes', 'produce', 16, 'Orange inside. Sweeter than you expect.'),
  item('yam-tuber', 'Yam', 'produce', 26, 'Big, dusty, feeds a household.'),
  item('cassava-root', 'Cassava', 'produce', 18, 'Peel it properly. Properly.'),
  item('okra-pods', 'Okra', 'produce', 12, 'Slippery. That is the point.'),
  item('aubergine', 'Aubergines', 'produce', 13, 'Soaks up whatever you give it.'),
  item('cucumber', 'Cucumber', 'produce', 7, 'Mostly water, entirely refreshing.'),
  item('lemon-pair', 'Lemons', 'produce', 8, 'For the pan, the glass and the sink.'),
  item('lime-pair', 'Limes', 'produce', 8, 'Sharper than lemons and smaller.'),
  item('orange-net', 'Net of oranges', 'produce', 19, 'Eight of them. Juice two.'),
  item('mango-fruit', 'Mangoes', 'produce', 17, 'Eat over the sink. No way round it.'),
  item('pineapple-whole', 'Pineapple', 'produce', 21, 'Awkward to cut. Always worth it.'),
  item('watermelon-half', 'Half a watermelon', 'produce', 24, 'A whole one will not fit.'),
  item('papaya-fruit', 'Papaya', 'produce', 18, 'Lime on top. Not optional.'),
  item('avocado-pair', 'Avocados', 'produce', 20, 'Ready for roughly one hour.'),
  item('coconut-whole', 'Coconut', 'produce', 15, 'Getting into it is the hard part.'),
  item('apple-bag', 'Bag of apples', 'produce', 16, 'Six. One is always bruised.'),
  item('grape-bunch', 'Grapes', 'produce', 19, 'Washed, hopefully.'),
  item('strawberry-punnet', 'Strawberries', 'produce', 23, 'Eat today. Tomorrow is too late.'),
  item('guava-fruit', 'Guavas', 'produce', 14, 'Smell them before you buy them.'),
  item('mushroom-box', 'Mushrooms', 'produce', 15, 'Do not wash them. Brush them.'),
  item('green-beans', 'Green beans', 'produce', 11, 'Snap one. If it bends, walk on.'),
  item('spring-onion', 'Spring onions', 'produce', 5, 'The green part counts too.'),
  item('fresh-herbs', 'Bunch of herbs', 'produce', 7, 'More than one recipe needs. Good.'),
  item('pumpkin-wedge', 'Wedge of pumpkin', 'produce', 13, 'Soup, and then more soup.'),
  item('beetroot', 'Beetroot', 'produce', 10, 'Stains everything. Worth it.'),
  item('corn-cobs', 'Corn on the cob', 'produce', 12, 'Grill them. Butter them. Done.'),
  item('lettuce-head', 'Lettuce', 'produce', 8, 'The crunch is the whole point.'),
];

/** Dry goods, tins, staples: the things a cupboard is actually made of. */
export const PANTRY: readonly CatalogueItem[] = [
  item('long-rice', 'Bag of rice', 'pantry', 45, 'The foundation of most weeks.'),
  item('dried-beans', 'Dried beans', 'pantry', 28, 'Soak them overnight. Really.'),
  item('plain-flour', 'Plain flour', 'pantry', 24, 'For bread, batter and thickening.'),
  item('dried-pasta', 'Dried pasta', 'pantry', 22, 'Fifteen minutes from cupboard to plate.'),
  item(
    'instant-noodle-pack',
    'Noodle multipack',
    'pantry',
    30,
    'Six. They will not last six days.',
  ),
  item('rolled-oats', 'Rolled oats', 'pantry', 20, 'Breakfast, solved, cheaply.'),
  item('breakfast-cereal', 'Cereal', 'pantry', 24, 'Somebody finished it. Nobody saw.'),
  item('maize-meal', 'Maize meal', 'pantry', 26, 'Stir hard and keep stirring.'),
  item('semolina-bag', 'Semolina', 'pantry', 25, 'Swallows well. Fills properly.'),
  item('cooking-oil', 'Cooking oil', 'pantry', 34, 'Runs out faster than you plan for.'),
  item('table-salt', 'Salt', 'pantry', 6, 'The cheapest thing that fixes food.'),
  item('black-pepper', 'Black pepper', 'pantry', 14, 'Grind it. The pre-ground is dust.'),
  item('curry-powder', 'Curry powder', 'pantry', 16, 'One spoon changes a whole pot.'),
  item('stock-cubes', 'Stock cubes', 'pantry', 12, 'Cheating, and nobody minds.'),
  item('tomato-paste', 'Tomato paste', 'pantry', 11, 'Fry it first. It matters.'),
  item('tinned-tomatoes', 'Tinned tomatoes', 'pantry', 13, 'Better than sad fresh ones.'),
  item('tinned-fish', 'Tinned fish', 'pantry', 18, 'Dinner when there is no dinner.'),
  item('tinned-beans', 'Tinned beans', 'pantry', 14, 'On toast. There is no other way.'),
  item('peanut-butter', 'Peanut butter', 'pantry', 27, 'Half of it eaten with a spoon.'),
  item('jam-jar', 'Jar of jam', 'pantry', 21, 'Lives at the back of the shelf.'),
  item('honey-jar', 'Honey', 'pantry', 38, 'Crystallised. Still fine.'),
  item('white-sugar', 'Sugar', 'pantry', 15, 'For the tea you pretend you take plain.'),
  item('ground-coffee', 'Ground coffee', 'pantry', 48, 'Smells better than it tastes. Usually.'),
  item('tea-bags', 'Box of tea', 'pantry', 24, 'A hundred bags. A month, maybe.'),
  item('milk-powder', 'Powdered milk', 'pantry', 29, 'Keeps for ever. Tastes like it.'),
  item('fresh-milk', 'Milk', 'pantry', 17, 'Check the date. Then check it again.'),
  item('eggs-dozen', 'Dozen eggs', 'pantry', 26, 'Breakfast, binder, emergency dinner.'),
  item('block-cheese', 'Block of cheese', 'pantry', 42, 'Grate it yourself and save half.'),
  item('butter-block', 'Butter', 'pantry', 31, 'Too hard, then suddenly too soft.'),
  item('sliced-bread', 'Sliced bread', 'pantry', 16, 'The ends are nobody’s favourite.'),
  item('bread-loaf', 'Fresh loaf', 'pantry', 23, 'Still warm. Will not survive the walk.'),
  item('vinegar-bottle', 'Vinegar', 'pantry', 13, 'Cooking, cleaning, both.'),
  item('soy-sauce', 'Soy sauce', 'pantry', 19, 'A little. Then slightly more.'),
  item('hot-sauce', 'Hot sauce', 'pantry', 17, 'On the table at every meal.'),
  item('mixed-spice', 'Mixed spice jar', 'pantry', 15, 'You will use three of the nine.'),
  item('dried-fish', 'Dried fish', 'pantry', 33, 'Smells loud. Tastes louder.'),
  item('groundnuts', 'Groundnuts', 'pantry', 16, 'Roasted, salted, gone.'),
];

/** Food you do not have to cook. Dearer, faster, and the reason rent is late. */
export const READYMADE: readonly CatalogueItem[] = [
  item('rice-plate', 'Plate of rice', 'readymade', 38, 'Smoky at the bottom. The best part.'),
  item('fried-rice-plate', 'Fried rice', 'readymade', 36, 'Yesterday’s rice, improved.'),
  item('grilled-skewer', 'Grilled skewers', 'readymade', 29, 'Spiced hard. Eaten standing up.'),
  item('meat-pie', 'Meat pie', 'readymade', 18, 'Hot enough to hurt. Eat it anyway.'),
  item('veg-samosa', 'Samosas', 'readymade', 16, 'Three. You wanted six.'),
  item('fried-plantain-pack', 'Fried plantain', 'readymade', 15, 'Sweet, soft, slightly burnt.'),
  item('bean-cake', 'Bean cakes', 'readymade', 14, 'Crisp outside. Pepper inside.'),
  item('roast-corn', 'Roast corn', 'readymade', 11, 'Charred. Chewy. Correct.'),
  item('hot-soup-bowl', 'Bowl of soup', 'readymade', 32, 'Whatever was in the pot today.'),
  item('noodle-bowl', 'Hot noodle bowl', 'readymade', 21, 'Three minutes and no washing up.'),
  item('sandwich-wrap', 'Wrap', 'readymade', 24, 'Falls apart two bites from the end.'),
  item('cold-pizza-slice', 'Pizza slice', 'readymade', 26, 'Reheated badly. Still pizza.'),
  item('fried-chicken-box', 'Fried chicken', 'readymade', 44, 'The good kind. Not the other kind.'),
  item('burger-box', 'Burger', 'readymade', 40, 'Eaten over the wrapper, always.'),
  item('chip-bag', 'Bag of chips', 'readymade', 19, 'Too hot, then suddenly cold.'),
  item('salad-box', 'Salad box', 'readymade', 28, 'A decision you make on a Monday.'),
  item('doughnut-pair', 'Doughnuts', 'readymade', 17, 'Two, so you can pretend to share.'),
  item('sweet-pastry', 'Pastry', 'readymade', 15, 'Flakes everywhere. Worth the hoover.'),
  item('chocolate-bar', 'Chocolate bar', 'readymade', 12, 'Rent money, in small change.'),
  item('biscuit-pack', 'Packet of biscuits', 'readymade', 13, 'Gone in one sitting. Every time.'),
  item('ice-cream-cone', 'Ice cream', 'readymade', 16, 'A race against the weather.'),
  item('yoghurt-pot', 'Yoghurt', 'readymade', 14, 'Bought with good intentions.'),
  item('fruit-cup', 'Cut fruit cup', 'readymade', 18, 'Someone else did the chopping.'),
  item('breakfast-pack', 'Breakfast pack', 'readymade', 34, 'Eggs, bread, and no effort.'),
];

/** Drink, soft and otherwise. */
export const DRINK: readonly CatalogueItem[] = [
  item('water-bottle', 'Bottle of water', 'drink', 6, 'The thing you should have bought first.'),
  item('water-crate', 'Crate of water', 'drink', 42, 'Heavy now, clever later.'),
  item('cola-bottle', 'Cola', 'drink', 11, 'Cold, fizzy, bad for you.'),
  item('orange-fizz', 'Orange fizz', 'drink', 11, 'Brighter than any real orange.'),
  item('fizz-can', 'Can of fizz', 'drink', 8, 'Opened with a hiss everyone hears.'),
  item('ginger-drink', 'Ginger drink', 'drink', 13, 'Catches the back of your throat.'),
  item('fresh-juice', 'Fresh juice', 'drink', 22, 'Pressed while you waited.'),
  item('malt-drink', 'Malt drink', 'drink', 15, 'Thick, sweet, strangely filling.'),
  item('iced-tea', 'Iced tea', 'drink', 14, 'Sweeter than anyone admits to liking.'),
  item('energy-can', 'Energy drink', 'drink', 18, 'A loan against tomorrow.'),
  item('coffee-cup', 'Cup of coffee', 'drink', 24, 'The first good decision of the day.'),
  item('tea-cup', 'Cup of tea', 'drink', 16, 'Made properly. Left to go cold.'),
  item('hot-chocolate', 'Hot chocolate', 'drink', 20, 'For weather and for moods.'),
  item('smoothie-cup', 'Smoothie', 'drink', 27, 'Fruit, technically.'),
  item('coconut-water', 'Coconut water', 'drink', 17, 'Straight from the thing itself.'),
  item('lemonade-jug', 'Lemonade', 'drink', 19, 'Sharp enough to make you blink.'),
  item('soda-crate', 'Crate of soda', 'drink', 58, 'For when people are coming round.'),
];

export const GROCERY: readonly CatalogueItem[] = [...PRODUCE, ...PANTRY, ...READYMADE, ...DRINK];
