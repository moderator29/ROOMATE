/**
 * Everything a raccoon can wear.
 *
 * The founder: *"wearing a slippers should be wearing it not just stuffs you
 * get can have eye glass clothes closets etc"*. So every item in this file
 * names the slot it fills, and buying one puts it in the wardrobe rather than
 * adding a row to a list.
 *
 * The slot model itself lives in `../wearables.ts` — one item per slot, and
 * putting a hat on takes the last one off. This file is only the stock.
 *
 * No real brand, logo, team or country appears here, and none ever may: these
 * are described by what they are, which is also what makes them readable on a
 * tile at phone size.
 */

import { item, type CatalogueItem } from './types.js';

/**
 * Worn on the body or the legs.
 *
 * One garment per slot, so a tee and a pair of jeans are worn at the same
 * time and a boiler suit takes the place of both. Trousers, shorts and
 * skirts name `legs`; what covers the chest names `body`; jackets, coats, a
 * dressing gown and a poncho name `outer`, so a tee stays on under them.
 */
export const CLOTHING: readonly CatalogueItem[] = [
  item('plain-tee', 'Plain tee', 'clothing', 45, 'Goes with everything. Says nothing.', {
    wearSlot: 'body',
  }),
  item('striped-tee', 'Striped tee', 'clothing', 52, 'Stripes do most of the work.', {
    wearSlot: 'body',
  }),
  item('faded-tee', 'Faded tee', 'clothing', 38, 'Washed a hundred times. Softest thing you own.', {
    wearSlot: 'body',
  }),
  item('work-shirt', 'Work shirt', 'clothing', 95, 'Collar stiff enough to mean business.', {
    wearSlot: 'body',
  }),
  item('linen-shirt', 'Linen shirt', 'clothing', 120, 'Creases the moment you sit down.', {
    wearSlot: 'body',
  }),
  item('print-shirt', 'Printed shirt', 'clothing', 110, 'Loud on purpose.', { wearSlot: 'body' }),
  item('denim-shirt', 'Denim shirt', 'clothing', 130, 'A jacket pretending to be a shirt.', {
    wearSlot: 'body',
  }),
  item('hooded-top', 'Hooded top', 'clothing', 145, 'The hood is for mood, not weather.', {
    wearSlot: 'body',
  }),
  item('zip-hoodie', 'Zip hoodie', 'clothing', 160, 'The zip will stick. It always does.', {
    wearSlot: 'body',
  }),
  item('wool-jumper', 'Wool jumper', 'clothing', 175, 'Itchy for a week, then perfect.', {
    wearSlot: 'body',
  }),
  item('knit-cardigan', 'Cardigan', 'clothing', 185, 'For people who are always slightly cold.', {
    wearSlot: 'body',
  }),
  item('track-top', 'Track top', 'clothing', 140, 'Sporty. You will not be running.', {
    wearSlot: 'body',
  }),
  item('denim-jacket', 'Denim jacket', 'clothing', 260, 'Gets better the worse it looks.', {
    wearSlot: 'outer',
  }),
  item('bomber-jacket', 'Bomber jacket', 'clothing', 310, 'Zipped to the chin or not at all.', {
    wearSlot: 'outer',
  }),
  item('rain-coat', 'Rain coat', 'clothing', 280, 'Rustles. Keeps you dry. Fair trade.', {
    wearSlot: 'outer',
  }),
  item('puffer-coat', 'Puffer coat', 'clothing', 420, 'Warm enough to sleep in. Some do.', {
    wearSlot: 'outer',
  }),
  item(
    'wool-overcoat',
    'Overcoat',
    'clothing',
    620,
    'Makes any outfit underneath look deliberate.',
    { wearSlot: 'outer' },
  ),
  item(
    'leather-jacket',
    'Leather jacket',
    'clothing',
    780,
    'An investment in a version of yourself.',
    { wearSlot: 'outer' },
  ),
  item('smart-blazer', 'Blazer', 'clothing', 540, 'Turns a tee into an outfit.', {
    wearSlot: 'outer',
  }),
  item('full-suit', 'Suit', 'clothing', 1_400, 'For weddings, court and very good news.', {
    wearSlot: 'body',
  }),
  item(
    'evening-dress',
    'Evening dress',
    'clothing',
    1_150,
    'Bought for one night. Worn for ten years.',
    { wearSlot: 'body' },
  ),
  item('day-dress', 'Day dress', 'clothing', 290, 'One decision instead of two.', {
    wearSlot: 'body',
  }),
  item('wrap-dress', 'Wrap dress', 'clothing', 340, 'Adjusts to whatever lunch you had.', {
    wearSlot: 'body',
  }),
  item('jeans-blue', 'Blue jeans', 'clothing', 190, 'Stiff at first. Yours by month two.', {
    wearSlot: 'legs',
  }),
  item('jeans-black', 'Black jeans', 'clothing', 200, 'Smart from a distance.', {
    wearSlot: 'legs',
  }),
  item('cargo-trousers', 'Cargo trousers', 'clothing', 170, 'Pockets you will never fill.', {
    wearSlot: 'legs',
  }),
  item('smart-trousers', 'Smart trousers', 'clothing', 230, 'Need pressing. Rarely get it.', {
    wearSlot: 'legs',
  }),
  item(
    'tracksuit-bottoms',
    'Tracksuit bottoms',
    'clothing',
    125,
    'The correct answer most evenings.',
    { wearSlot: 'legs' },
  ),
  item('cotton-shorts', 'Shorts', 'clothing', 85, 'Two months a year. Worth it.', {
    wearSlot: 'legs',
  }),
  item('pleated-skirt', 'Skirt', 'clothing', 160, 'Swings properly when you turn.', {
    wearSlot: 'legs',
  }),
  item('dungarees', 'Dungarees', 'clothing', 215, 'Hard to take seriously. Harder to take off.', {
    wearSlot: 'body',
  }),
  item('boiler-suit', 'Boiler suit', 'clothing', 245, 'One garment, whole problem solved.', {
    wearSlot: 'body',
  }),
  item('pyjama-set', 'Pyjamas', 'clothing', 110, 'Worn well past noon on a Sunday.', {
    wearSlot: 'body',
  }),
  item('dressing-gown', 'Dressing gown', 'clothing', 165, 'The most honest thing you own.', {
    wearSlot: 'outer',
  }),
  item('swim-shorts', 'Swim shorts', 'clothing', 95, 'Optimistic, most of the year.', {
    wearSlot: 'legs',
  }),
  item('gym-vest', 'Gym vest', 'clothing', 65, 'Clean once a week whatever happens.', {
    wearSlot: 'body',
  }),
  item('waistcoat', 'Waistcoat', 'clothing', 270, 'Formal from the front only.', {
    wearSlot: 'body',
  }),
  item('poncho-wrap', 'Poncho', 'clothing', 190, 'Weather gear that reads as a choice.', {
    wearSlot: 'outer',
  }),
  item('fleece-top', 'Fleece', 'clothing', 155, 'Unglamorous. Unbeatable.', { wearSlot: 'body' }),
  item('party-shirt', 'Party shirt', 'clothing', 225, 'Visible across a dark room.', {
    wearSlot: 'body',
  }),
  item('hi-vis-vest', 'Hi-vis vest', 'clothing', 60, 'Seen from the far end of the street.', {
    wearSlot: 'body',
  }),
];

/** Worn on the feet. The founder named slippers, so slippers lead. */
export const FOOTWEAR: readonly CatalogueItem[] = [
  item('house-slippers', 'Slippers', 'footwear', 55, 'Slippers on. The day is over now.', {
    wearSlot: 'feet',
  }),
  item('fur-slippers', 'Fluffy slippers', 'footwear', 75, 'Ridiculous. Non-negotiable.', {
    wearSlot: 'feet',
  }),
  item('flip-flops', 'Flip-flops', 'footwear', 32, 'For the corridor and the corner shop.', {
    wearSlot: 'feet',
  }),
  item('rubber-sandals', 'Sandals', 'footwear', 68, 'Survive anything. Match nothing.', {
    wearSlot: 'feet',
  }),
  item('canvas-shoes', 'Canvas shoes', 'footwear', 140, 'White for a week. Then character.', {
    wearSlot: 'feet',
  }),
  item(
    'running-trainers',
    'Running trainers',
    'footwear',
    320,
    'Bought to run in. Used to walk in.',
    { wearSlot: 'feet' },
  ),
  item('court-trainers', 'Court trainers', 'footwear', 380, 'Kept clean with genuine effort.', {
    wearSlot: 'feet',
  }),
  item(
    'chunky-trainers',
    'Chunky trainers',
    'footwear',
    450,
    'Heavier than they look. On purpose.',
    { wearSlot: 'feet' },
  ),
  item('leather-loafers', 'Loafers', 'footwear', 520, 'No laces. No excuses.', {
    wearSlot: 'feet',
  }),
  item(
    'dress-shoes',
    'Dress shoes',
    'footwear',
    640,
    'Polished twice a year, both times in a hurry.',
    { wearSlot: 'feet' },
  ),
  item('work-boots', 'Work boots', 'footwear', 480, 'Steel toes. Heavy conscience.', {
    wearSlot: 'feet',
  }),
  item('chelsea-boots', 'Chelsea boots', 'footwear', 590, 'Pull them on and look sorted.', {
    wearSlot: 'feet',
  }),
  item('wellington-boots', 'Wellingtons', 'footwear', 210, 'For rain that means it.', {
    wearSlot: 'feet',
  }),
  item(
    'hiking-boots',
    'Hiking boots',
    'footwear',
    560,
    'Ready for a weekend you keep postponing.',
    { wearSlot: 'feet' },
  ),
  item('heeled-shoes', 'Heels', 'footwear', 480, 'Worn in. Carried home.', { wearSlot: 'feet' }),
  item('ballet-flats', 'Flats', 'footwear', 260, 'Live in a bag for exactly this reason.', {
    wearSlot: 'feet',
  }),
  item('thick-socks', 'Thick socks', 'footwear', 28, 'The real answer to a cold floor.', {
    wearSlot: 'feet',
  }),
  item('sport-socks', 'Sports socks', 'footwear', 22, 'Five pairs. Four will survive.', {
    wearSlot: 'feet',
  }),
];

/** Worn on the head. */
export const HEADWEAR: readonly CatalogueItem[] = [
  item('baseball-cap', 'Cap', 'headwear', 70, 'For bad hair and bright days.', {
    wearSlot: 'head',
  }),
  item('flat-cap-hat', 'Flat cap', 'headwear', 95, 'For looking like you have a plan.', {
    wearSlot: 'head',
  }),
  item('bucket-hat', 'Bucket hat', 'headwear', 85, 'Shade from every angle.', { wearSlot: 'head' }),
  item('wool-beanie', 'Beanie', 'headwear', 60, 'Pulled down to the eyebrows.', {
    wearSlot: 'head',
  }),
  item('straw-hat', 'Straw hat', 'headwear', 110, 'Holiday energy, worn to the shops.', {
    wearSlot: 'head',
  }),
  item('wide-brim-hat', 'Wide-brim hat', 'headwear', 190, 'Makes an entrance before you do.', {
    wearSlot: 'head',
  }),
  item('head-wrap', 'Head wrap', 'headwear', 130, 'Takes practice. Looks effortless.', {
    wearSlot: 'head',
  }),
  item('bandana-tie', 'Bandana', 'headwear', 40, 'Six uses. You will find a seventh.', {
    wearSlot: 'head',
  }),
  item('ear-warmers', 'Ear warmers', 'headwear', 55, 'The hat compromise.', { wearSlot: 'head' }),
  item('cycle-helmet', 'Helmet', 'headwear', 280, 'Unflattering and completely correct.', {
    wearSlot: 'head',
  }),
  item('party-crown', 'Paper crown', 'headwear', 15, 'Lasts one evening. Photographs for ever.', {
    wearSlot: 'head',
  }),
  item('visor-cap', 'Visor', 'headwear', 50, 'All brim, no top.', { wearSlot: 'head' }),
];

/**
 * Worn on the face, the neck or the paws.
 *
 * The slot is given per item rather than per category here: glasses go on the
 * face, a chain round the neck, gloves on the paws, and the catalogue would
 * be lying if it filed them all under one default.
 */
export const ACCESSORY: readonly CatalogueItem[] = [
  item(
    'reading-glasses',
    'Reading glasses',
    'accessory',
    120,
    'For small print and looking thoughtful.',
    { wearSlot: 'face' },
  ),
  item('round-glasses', 'Round glasses', 'accessory', 180, 'Change your whole face. Cheaply.', {
    wearSlot: 'face',
  }),
  item(
    'square-glasses',
    'Square glasses',
    'accessory',
    175,
    'Serious frames for unserious people.',
    { wearSlot: 'face' },
  ),
  item(
    'dark-sunglasses',
    'Dark shades',
    'accessory',
    160,
    'Indoors, at night. Nobody asks twice.',
    { wearSlot: 'face' },
  ),
  item(
    'mirror-shades',
    'Mirrored shades',
    'accessory',
    240,
    'They see themselves. You see everything.',
    { wearSlot: 'face' },
  ),
  item('sport-goggles', 'Goggles', 'accessory', 95, 'For pools and for ambition.', {
    wearSlot: 'face',
  }),
  item('gold-neck-chain', 'Gold chain', 'accessory', 420, 'Rent money, worn around the neck.', {
    wearSlot: 'neck',
  }),
  item('silver-chain', 'Silver chain', 'accessory', 230, 'Quieter money.', { wearSlot: 'neck' }),
  item('bead-necklace', 'Beads', 'accessory', 90, 'Handmade. Says so.', { wearSlot: 'neck' }),
  item('pendant-locket', 'Locket', 'accessory', 310, 'Something small kept close.', {
    wearSlot: 'neck',
  }),
  item('wool-scarf', 'Scarf', 'accessory', 140, 'Two loops. Always two.', { wearSlot: 'neck' }),
  item('silk-scarf', 'Silk scarf', 'accessory', 290, 'The one good thing in the drawer.', {
    wearSlot: 'neck',
  }),
  item('neck-tie', 'Tie', 'accessory', 150, 'Knotted once a year, badly.', { wearSlot: 'neck' }),
  item('bow-tie', 'Bow tie', 'accessory', 130, 'A whole personality, worn at the throat.', {
    wearSlot: 'neck',
  }),
  item(
    'rubber-glove-pair',
    'Rubber gloves',
    'accessory',
    45,
    'The washing up stops being personal.',
    { wearSlot: 'hands' },
  ),
  item('wool-gloves', 'Wool gloves', 'accessory', 75, 'One will go missing by February.', {
    wearSlot: 'hands',
  }),
  item('leather-gloves', 'Leather gloves', 'accessory', 260, 'Stiff until they are not.', {
    wearSlot: 'hands',
  }),
  item('work-gloves', 'Work gloves', 'accessory', 85, 'For the jobs nobody volunteers for.', {
    wearSlot: 'hands',
  }),
  item('wrist-watch', 'Watch', 'accessory', 680, 'You check your phone anyway.', {
    wearSlot: 'hands',
  }),
  item('smart-band', 'Fitness band', 'accessory', 390, 'Counts steps. Judges quietly.', {
    wearSlot: 'hands',
  }),
  item('beaded-bracelet', 'Bracelet', 'accessory', 110, 'Picked up somewhere. Never taken off.', {
    wearSlot: 'hands',
  }),
  item('umbrella-folding', 'Umbrella', 'accessory', 120, 'Half broken, fully committed.', {
    wearSlot: 'hands',
  }),
  /*
   * Bags go on the back, not in a paw. They were filed under `hands` while
   * the rig had nowhere else to put them, which put a backpack in the same
   * slot as the washing-up gloves and hung it off the right wrist. The
   * `back` socket is what `docs/refs/accessories/2026-12-10-bags.png` asks
   * for, and a bag worn there leaves the paws free for an umbrella.
   */
  item('tote-bag', 'Tote bag', 'accessory', 95, 'Holds more than it should.', { wearSlot: 'back' }),
  item('backpack-day', 'Backpack', 'accessory', 340, 'Everything you own, briefly.', {
    wearSlot: 'back',
  }),
  item('shoulder-bag', 'Shoulder bag', 'accessory', 420, 'Smart enough for work.', {
    wearSlot: 'back',
  }),
];

export const WARDROBE: readonly CatalogueItem[] = [
  ...CLOTHING,
  ...FOOTWEAR,
  ...HEADWEAR,
  ...ACCESSORY,
];
