/**
 * What a raccoon has on his feet, in the five kinds an option can care about.
 *
 * The founder, 14 December: "Slippers On" was offered while his raccoon
 * stood there in shoes, and once he was in slippers it was offered again.
 * An option has to fit what the player can see, so the feet are a fact the
 * rules can read: the raccoon's own art, unless something worn covers it.
 */

export type Footwear = 'none' | 'socks' | 'slippers' | 'sandals' | 'shoes';

/**
 * Every item worn on the feet, by kind. A feet item missing from here reads
 * as shoes (see `footwearOfItem`), and a test fails until it is added.
 */
export const FOOTWEAR_OF_ITEM: Readonly<Record<string, Footwear>> = {
  'house-slippers': 'slippers',
  'fur-slippers': 'slippers',
  'flip-flops': 'sandals',
  'rubber-sandals': 'sandals',
  'canvas-shoes': 'shoes',
  'running-trainers': 'shoes',
  'court-trainers': 'shoes',
  'chunky-trainers': 'shoes',
  'leather-loafers': 'shoes',
  'dress-shoes': 'shoes',
  'work-boots': 'shoes',
  'chelsea-boots': 'shoes',
  'wellington-boots': 'shoes',
  'hiking-boots': 'shoes',
  'heeled-shoes': 'shoes',
  'ballet-flats': 'shoes',
  'thick-socks': 'socks',
  'sport-socks': 'socks',
};

/** The kind of a worn feet item. Unknown items count as shoes: covered feet. */
export function footwearOfItem(itemId: string): Footwear {
  return FOOTWEAR_OF_ITEM[itemId] ?? 'shoes';
}
