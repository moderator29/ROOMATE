/**
 * The flat: furniture, kitchen, bedding, the things on the shelves.
 *
 * This is the dear end of the catalogue. A sofa is a week of rent, which is
 * the point — furnishing a place you can barely afford is the game.
 *
 * These are the items a furniture showroom and a homeware shop stock, and
 * they are also what a player buys to change a flat they already live in.
 * Both read the same list.
 */

import { item, type CatalogueItem } from './types.js';

/** The big pieces. Dear, and the reason a payday matters. */
export const FURNITURE: readonly CatalogueItem[] = [
  item('two-seat-sofa', 'Two-seat sofa', 'furniture', 1_400, 'Fits the room. Only just.'),
  item(
    'three-seat-sofa',
    'Three-seat sofa',
    'furniture',
    2_100,
    'Someone is sleeping on this tonight.',
  ),
  item('corner-sofa', 'Corner sofa', 'furniture', 3_200, 'Eats the room. Worth every coin.'),
  item('armchair-soft', 'Armchair', 'furniture', 890, 'Yours. Everyone knows it is yours.'),
  item('bean-bag', 'Bean bag', 'furniture', 240, 'Easy to fall into. Hard to leave.'),
  item(
    'floor-cushion-big',
    'Floor cushion',
    'furniture',
    130,
    'Seating for one more than you have chairs.',
  ),
  item('footstool', 'Footstool', 'furniture', 190, 'Doubles as a table. Badly.'),
  item('coffee-table', 'Coffee table', 'furniture', 520, 'Holds everything except coffee.'),
  item('side-table', 'Side table', 'furniture', 280, 'For the lamp and the half-read book.'),
  item('dining-table', 'Dining table', 'furniture', 1_250, 'Eaten at twice. Worked at daily.'),
  item('folding-table', 'Folding table', 'furniture', 340, 'Out for guests, away by Monday.'),
  item('dining-chair', 'Dining chair', 'furniture', 290, 'Buy four. Buy two. Buy one.'),
  item('bar-stool', 'Bar stool', 'furniture', 310, 'Too tall for the counter. Still bought.'),
  item('desk-small', 'Desk', 'furniture', 680, 'Work happens here. Occasionally.'),
  item('desk-chair', 'Desk chair', 'furniture', 740, 'Your back will thank you eventually.'),
  item('single-bed', 'Single bed', 'furniture', 1_100, 'Enough. Genuinely enough.'),
  item('double-bed', 'Double bed', 'furniture', 1_900, 'Takes the whole room. Fair exchange.'),
  item('bunk-bed', 'Bunk bed', 'furniture', 1_650, 'Someone has to take the top.'),
  item('sofa-bed', 'Sofa bed', 'furniture', 2_300, 'Comfortable as neither. Useful as both.'),
  item('wardrobe-tall', 'Wardrobe', 'furniture', 1_300, 'Where the clothes live. In theory.'),
  item('chest-drawers', 'Chest of drawers', 'furniture', 860, 'Top drawer is chaos. Always.'),
  item(
    'bookshelf-tall',
    'Bookshelf',
    'furniture',
    620,
    'Books on two shelves, everything else on four.',
  ),
  item('shelf-unit', 'Shelving unit', 'furniture', 430, 'Flat-packed. Assembled with feeling.'),
  item('shoe-rack', 'Shoe rack', 'furniture', 210, 'The shoes will not go on it.'),
  item('coat-stand', 'Coat stand', 'furniture', 260, 'Holds eight coats and tips at nine.'),
  item('tv-stand-low', 'TV stand', 'furniture', 540, 'Cables behind it. Do not look.'),
  item(
    'storage-trunk',
    'Storage trunk',
    'furniture',
    390,
    'Seat, table, and somewhere to hide things.',
  ),
  item('room-divider', 'Room divider', 'furniture', 470, 'Makes one room into one and a bit.'),
  item(
    'mirror-full',
    'Full-length mirror',
    'furniture',
    350,
    'Leaning, because hanging it is a project.',
  ),
  item('laundry-basket', 'Laundry basket', 'furniture', 120, 'Full. It is always full.'),
];

/** Lamps, rugs, pictures: what makes a flat yours rather than let to you. */
export const HOMEWARE: readonly CatalogueItem[] = [
  item('desk-lamp-warm', 'Desk lamp', 'homeware', 180, 'Better light than the big one.'),
  item('floor-lamp', 'Floor lamp', 'homeware', 320, 'Corner lighting. Changes everything.'),
  item('paper-lantern', 'Paper lantern', 'homeware', 90, 'Soft light, cheap trick, works.'),
  item('string-lights', 'String lights', 'homeware', 110, 'Up in December. Down in July. Maybe.'),
  item('warm-bulb-pack', 'Warm bulbs', 'homeware', 60, 'The ceiling light, forgiven.'),
  item('bedside-lamp', 'Bedside lamp', 'homeware', 140, 'For reading one more page.'),
  item('hall-rug-small', 'Rug', 'homeware', 260, 'Hides a multitude of floors.'),
  item('big-rug', 'Large rug', 'homeware', 680, 'Warms a room that has no heating.'),
  item('door-mat', 'Door mat', 'homeware', 70, 'The first thing anyone sees.'),
  item('wall-poster-art', 'Poster', 'homeware', 55, 'Four corners, four bits of tape.'),
  item('framed-print', 'Framed print', 'homeware', 230, 'A poster that grew up.'),
  item('wall-clock-round', 'Wall clock', 'homeware', 150, 'Three minutes fast. On purpose.'),
  item('photo-frames', 'Photo frames', 'homeware', 120, 'Still showing the ones they came with.'),
  item('throw-blanket', 'Throw', 'homeware', 160, 'On the sofa. Never folded.'),
  item('cushion-pair', 'Cushions', 'homeware', 130, 'Thrown on the floor each night.'),
  item(
    'curtains-pair',
    'Curtains',
    'homeware',
    290,
    'Shorter than the window. Nobody mentions it.',
  ),
  item('blackout-blind', 'Blackout blind', 'homeware', 240, 'The single best sleep purchase.'),
  item('candle-set', 'Candles', 'homeware', 85, 'Lit for guests. Never otherwise.'),
  item('reed-diffuser', 'Diffuser', 'homeware', 135, 'The flat smells deliberate now.'),
  item('vase-tall', 'Vase', 'homeware', 170, 'Empty eleven months a year.'),
  item('fruit-bowl', 'Fruit bowl', 'homeware', 95, 'Holds keys and one old apple.'),
  item(
    'coat-hooks',
    'Coat hooks',
    'homeware',
    65,
    'Four screws and a spirit level you do not own.',
  ),
  item('wastepaper-bin', 'Bin', 'homeware', 50, 'Emptied the moment it overflows.'),
  item('storage-boxes', 'Storage boxes', 'homeware', 110, 'Tidy, in the sense of hidden.'),
  item(
    'bathroom-set',
    'Bathroom set',
    'homeware',
    125,
    'Matching, which feels like an achievement.',
  ),
  item('shower-curtain', 'Shower curtain', 'homeware', 90, 'Sticks to you. All of them do.'),
  item('bath-mat', 'Bath mat', 'homeware', 75, 'The one bit of the floor that is warm.'),
  item('towel-set', 'Towels', 'homeware', 180, 'Good ones. For guests. Used by everyone.'),
  item('ironing-board', 'Ironing board', 'homeware', 200, 'Opened twice. Leaned on often.'),
  item(
    'drying-rack',
    'Drying rack',
    'homeware',
    155,
    'Permanently in the way, permanently needed.',
  ),
  item('fan-standing', 'Standing fan', 'homeware', 380, 'Three settings, one of them useful.'),
  item('heater-small', 'Small heater', 'homeware', 420, 'Warms a metre. That metre is yours.'),
  item('door-stop', 'Door stop', 'homeware', 25, 'Stops the slam at three in the morning.'),
];

/** Pots, pans, plates: what makes cooking possible rather than theoretical. */
export const KITCHEN: readonly CatalogueItem[] = [
  item('cook-pot-big', 'Big pot', 'kitchen', 340, 'One pot, four meals, no complaints.'),
  item('sauce-pan', 'Saucepan', 'kitchen', 180, 'For everything that is not the big pot.'),
  item('frying-pan', 'Frying pan', 'kitchen', 220, 'Seasoned by accident. Never washed properly.'),
  item('non-stick-pan', 'Non-stick pan', 'kitchen', 290, 'Non-stick for eight months.'),
  item('baking-tray', 'Baking tray', 'kitchen', 120, 'Everything on it, at two hundred degrees.'),
  item('mixing-bowl', 'Mixing bowl', 'kitchen', 95, 'Also a salad bowl. Also a popcorn bowl.'),
  item('chopping-board', 'Chopping board', 'kitchen', 85, 'Smells faintly of garlic for ever.'),
  item('kitchen-knife', 'Kitchen knife', 'kitchen', 210, 'One good one beats a block of bad ones.'),
  item('knife-block', 'Knife block', 'kitchen', 430, 'Six knives. You use two.'),
  item('wooden-spoons', 'Wooden spoons', 'kitchen', 45, 'Burnt on one edge within a month.'),
  item('spatula-set', 'Spatulas', 'kitchen', 65, 'The silicone one is the only one.'),
  item('can-opener', 'Tin opener', 'kitchen', 55, 'Missed only when missing.'),
  item('peeler-tool', 'Peeler', 'kitchen', 35, 'Faster than a knife. Safer, too.'),
  item('grater-box', 'Grater', 'kitchen', 70, 'Four sides. One gets used.'),
  item('sieve-mesh', 'Sieve', 'kitchen', 60, 'Rice, pasta, tea. Earns its drawer.'),
  item('colander-plastic', 'Colander', 'kitchen', 75, 'Doubles as a fruit bowl. Honestly.'),
  item(
    'measuring-jug',
    'Measuring jug',
    'kitchen',
    50,
    'Used once per recipe, guessed thereafter.',
  ),
  item('kitchen-scales', 'Scales', 'kitchen', 160, 'For baking, and for pretending to bake.'),
  item('plate-set', 'Plates', 'kitchen', 190, 'Four. Two will survive the year.'),
  item('bowl-set', 'Bowls', 'kitchen', 170, 'Used more than the plates.'),
  item('mug-set', 'Mugs', 'kitchen', 140, 'Six bought. Eleven in the flat. Nobody knows.'),
  item('glass-set', 'Glasses', 'kitchen', 150, 'For water, mostly.'),
  item('cutlery-set', 'Cutlery', 'kitchen', 230, 'The teaspoons vanish first.'),
  item('kettle-fast', 'Kettle', 'kitchen', 300, 'Boils before you have found the mug.'),
  item('toaster-two', 'Toaster', 'kitchen', 340, 'One slot browner than the other.'),
  item('microwave-small', 'Microwave', 'kitchen', 780, 'Dinner, reheated, at midnight.'),
  item('blender-jug', 'Blender', 'kitchen', 520, 'Smoothies for a fortnight, then the cupboard.'),
  item('rice-cooker', 'Rice cooker', 'kitchen', 640, 'Does one job perfectly, for ever.'),
  item('air-fryer', 'Air fryer', 'kitchen', 980, 'Replaced the oven within a week.'),
  item('coffee-maker', 'Coffee maker', 'kitchen', 850, 'Pays for itself. You tell yourself.'),
  item('food-containers', 'Food containers', 'kitchen', 115, 'Lids and bases, never matching.'),
  item('lunch-flask', 'Flask', 'kitchen', 160, 'Hot at noon. A small miracle.'),
  item('water-filter-jug', 'Filter jug', 'kitchen', 210, 'Nobody ever refills it.'),
  item('bin-liners', 'Bin liners', 'kitchen', 40, 'Run out at the worst moment.'),
  item('foil-roll', 'Foil', 'kitchen', 35, 'Tears everywhere except the line.'),
  item('tea-towels', 'Tea towels', 'kitchen', 55, 'Clean for one day.'),
];

/** Bedding: cheap, and it decides how well you sleep. */
export const BEDDING: readonly CatalogueItem[] = [
  item('single-duvet', 'Single duvet', 'bedding', 320, 'Warm enough for most of the year.'),
  item('double-duvet', 'Double duvet', 'bedding', 480, 'Shared badly. Always.'),
  item('duvet-cover', 'Duvet cover', 'bedding', 180, 'Getting it on is a twenty-minute fight.'),
  item('fitted-sheet', 'Fitted sheet', 'bedding', 120, 'Never folded. Balled.'),
  item('pillow-pair', 'Pillows', 'bedding', 150, 'One too flat, one too thick.'),
  item('pillow-good', 'Good pillow', 'bedding', 290, 'The best money in this whole list.'),
  item('pillow-cases', 'Pillowcases', 'bedding', 85, 'Two pairs, so one is always washed.'),
  item('wool-blanket', 'Blanket', 'bedding', 240, 'For the end of the bed and cold nights.'),
  item('mattress-topper', 'Mattress topper', 'bedding', 520, 'Turns a bad bed into a bed.'),
  item('spare-bedding', 'Spare bedding', 'bedding', 300, 'For whoever is on the sofa.'),
  item('sleep-mask', 'Sleep mask', 'bedding', 45, 'For street lights and flatmates.'),
  item('hot-bottle', 'Hot water bottle', 'bedding', 60, 'Cheaper than heating the room.'),
];

/** Plants. Cheap, alive, and the fastest way to make a flat feel inhabited. */
export const PLANTS: readonly CatalogueItem[] = [
  item('small-succulent', 'Succulent', 'plants', 45, 'Survives you. Barely needs you.'),
  item('desk-cactus', 'Cactus', 'plants', 55, 'Thrives on neglect. Finally, a match.'),
  item(
    'leafy-houseplant',
    'Houseplant',
    'plants',
    140,
    'Needs water on Sundays. Gets it on Wednesdays.',
  ),
  item('tall-palm', 'Tall palm', 'plants', 380, 'Fills a corner nothing else could.'),
  item('hanging-plant', 'Hanging plant', 'plants', 170, 'Trails over the shelf. Gets in the way.'),
  item('herb-pots', 'Herb pots', 'plants', 95, 'Cooking and decoration in one.'),
  item('flowering-plant', 'Flowering plant', 'plants', 190, 'Three good weeks a year.'),
  item('bonsai-tree', 'Bonsai', 'plants', 420, 'A hobby disguised as an ornament.'),
  item('plant-pot-clay', 'Clay pot', 'plants', 70, 'Heavier and better than plastic.'),
  item('plant-pot-set', 'Pot set', 'plants', 130, 'Three sizes, two of them wrong.'),
  item('watering-can', 'Watering can', 'plants', 85, 'A jug would do. This is nicer.'),
  item('potting-soil', 'Potting soil', 'plants', 40, 'More than you need. Always.'),
  item('plant-food', 'Plant food', 'plants', 50, 'Used once, then forgotten under the sink.'),
  item('window-box', 'Window box', 'plants', 160, 'Green from the street. That counts.'),
];

export const HOME: readonly CatalogueItem[] = [
  ...FURNITURE,
  ...HOMEWARE,
  ...KITCHEN,
  ...BEDDING,
  ...PLANTS,
];
