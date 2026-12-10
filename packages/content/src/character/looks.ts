/**
 * What a player can put on their raccoon in Create Your Raccoon.
 *
 * The founder's board draws the creator as one dense panel: a hero raccoon
 * on the left and stacked rows on the right — name, style, accessories,
 * personality — each a label with its controls inline. His note on it was
 * "ours should have more options", so these are the lists those rows read.
 *
 * Nothing here is a second catalogue. Every entry is an item id that already
 * exists on a shelf, so the name comes from `buyables.ts` and the shape and
 * the colour of the thumbnail come from `garments.ts`. A style a player
 * picks here is the same garment the scene hangs on the rig, which is what
 * makes the row a real choice rather than a picture of one.
 *
 * Country-neutral by construction: every id is a cut and a colour, no print,
 * no flag, no team strip. `packages/world/src/neutrality.test.ts` guards the
 * world, and `character.test.ts` beside this file guards the lists.
 */

import { buyable } from '../buyables.js';
import { garmentFor, type GarmentCut } from '../garments.js';
import { PALETTE, PROPS } from '../palette.js';
import type { WearSlot } from '../wearables.js';
import { getCharacter, type CharacterId } from '../characters.js';

/** The id that means "nothing in this slot". Never an item id. */
export const NO_LOOK = 'none';

/**
 * A thing with no cut drawn for it: the corner shop's wearables, which the
 * scene builds out of primitives rather than out of a garment shape. The
 * screen picks one icon per glyph; the colour is what it is tinted with.
 */
export type LookGlyph =
  'shades' | 'chain' | 'headphones' | 'gloves' | 'umbrella' | 'slippers' | 'bare';

/** How a tile draws an option: a garment silhouette, or a glyph on a tint. */
export type LookArt =
  | {
      readonly kind: 'garment';
      readonly cut: GarmentCut;
      readonly colour: string;
      readonly trim: string;
    }
  | { readonly kind: 'glyph'; readonly glyph: LookGlyph; readonly colour: string };

export interface LookChoice {
  /** An item id, or `NO_LOOK`. Save files hold these. */
  readonly id: string;
  readonly name: string;
  /** Where it is worn, or null for `NO_LOOK`. */
  readonly slot: WearSlot | null;
  readonly art: LookArt;
}

/** Glyph and tint for the wearables that have no garment cut drawn. */
const GLYPHS: Readonly<Record<string, { readonly glyph: LookGlyph; readonly colour: string }>> = {
  'dark-shades': { glyph: 'shades', colour: PROPS.charcoal },
  'gold-chain': { glyph: 'chain', colour: PROPS.gold },
  'good-headphones': { glyph: 'headphones', colour: PROPS.steel },
  'rubber-gloves': { glyph: 'gloves', colour: PALETTE.accent },
  'rain-umbrella': { glyph: 'umbrella', colour: PROPS.linenBlue },
  'house-slippers': { glyph: 'slippers', colour: PROPS.rug },
};

/** The empty tile at the head of a row that may be left empty. */
function bare(name: string): LookChoice {
  return {
    id: NO_LOOK,
    name,
    slot: null,
    art: { kind: 'glyph', glyph: 'bare', colour: PROPS.rail },
  };
}

/**
 * One option, or undefined when no shelf sells the id.
 *
 * Undefined rather than a throw: a list that loses an entry shows one tile
 * fewer, where a throw at module load would take the whole game down over a
 * renamed jumper. `character.test.ts` is what makes sure it never happens.
 */
export function resolveLook(itemId: string): LookChoice | undefined {
  const sold = buyable(itemId);
  if (sold === undefined || sold.wearSlot === undefined) return undefined;
  const garment = garmentFor(itemId);
  if (garment !== undefined) {
    return {
      id: itemId,
      name: sold.name,
      slot: sold.wearSlot,
      art: { kind: 'garment', cut: garment.cut, colour: garment.colour, trim: garment.trim },
    };
  }
  const glyph = GLYPHS[itemId];
  if (glyph === undefined) return undefined;
  return {
    id: itemId,
    name: sold.name,
    slot: sold.wearSlot,
    art: { kind: 'glyph', glyph: glyph.glyph, colour: glyph.colour },
  };
}

function row(ids: readonly string[]): readonly LookChoice[] {
  const out: LookChoice[] = [];
  for (const id of ids) {
    const look = resolveLook(id);
    if (look !== undefined) out.push(look);
  }
  return out;
}

/** The ids each row offers, in the order they are drawn. */
export const STYLE_IDS = [
  'plain-tee',
  'striped-tee',
  'faded-tee',
  'gym-vest',
  'hooded-top',
  'zip-hoodie',
  'wool-jumper',
  'knit-cardigan',
  'fleece-top',
  'pyjama-set',
  'work-shirt',
  'linen-shirt',
  'denim-shirt',
  'track-top',
  'denim-jacket',
  'bomber-jacket',
  'leather-jacket',
  'smart-blazer',
  'full-suit',
  'waistcoat',
  'puffer-coat',
  'rain-coat',
  'poncho-wrap',
  'wool-overcoat',
  'dressing-gown',
  'dungarees',
  'boiler-suit',
  'hi-vis-vest',
  'rubber-apron',
] as const;

export const BOTTOMS_IDS = [
  'jeans-blue',
  'jeans-black',
  'smart-trousers',
  'tracksuit-bottoms',
  'cargo-trousers',
  'cotton-shorts',
  'swim-shorts',
] as const;

export const ACCESSORY_IDS = [
  'dark-shades',
  'good-headphones',
  'baseball-cap',
  'flat-cap-hat',
  'bucket-hat',
  'wool-beanie',
  'ear-warmers',
  'wool-scarf',
  'silk-scarf',
  'gold-chain',
  'rubber-gloves',
  'rain-umbrella',
  'house-slippers',
] as const;

/** The three rows the creator draws, each with its own empty tile first. */
export const CREATE_STYLES: readonly LookChoice[] = [bare('No top'), ...row(STYLE_IDS)];
export const CREATE_BOTTOMS: readonly LookChoice[] = [bare('Bare legs'), ...row(BOTTOMS_IDS)];
export const CREATE_ACCESSORIES: readonly LookChoice[] = [bare('None'), ...row(ACCESSORY_IDS)];

/** Every accessory the row knows, by id, for a draft to resolve. */
export function accessoriesIn(ids: readonly string[]): readonly LookChoice[] {
  const out: LookChoice[] = [];
  for (const look of CREATE_ACCESSORIES) {
    if (look.id !== NO_LOOK && ids.includes(look.id)) out.push(look);
  }
  return out;
}

/** The look a row starts on before a player has chosen anything. */
export const DEFAULT_STYLE_ID = 'hooded-top';
export const DEFAULT_BOTTOMS_ID = 'jeans-blue';
/** A new raccoon wears a pair of shades and nothing else he has to lose. */
export const DEFAULT_ACCESSORY_IDS: readonly string[] = ['dark-shades'];

/**
 * The accessories row fills one slot per tile, so several can be on at
 * once: shades and a cap and a chain is an outfit, and picking a cap has no
 * business taking the shades off. This is what the screen toggles against.
 */
export function toggleAccessory(chosen: readonly string[], id: string): readonly string[] {
  if (id === NO_LOOK) return [];
  const look = CREATE_ACCESSORIES.find((entry) => entry.id === id);
  if (look === undefined || look.slot === null) return chosen;
  if (chosen.includes(id)) return chosen.filter((entry) => entry !== id);
  // One thing per slot: a raccoon has one head.
  const freed = chosen.filter((entry) => {
    const worn = CREATE_ACCESSORIES.find((one) => one.id === entry);
    return worn !== undefined && worn.slot !== look.slot;
  });
  return [...freed, id];
}

/** The slot eyewear is worn in, which a raccoon with his own cannot fill twice. */
const EYEWEAR_SLOT: WearSlot = 'face';

/**
 * Whether a thing in this slot can be drawn on this raccoon.
 *
 * Never a pick the model cannot show: a raccoon whose art has glasses or
 * shades on already wears his own, and a second pair drawn over them sits
 * on his forehead. The renderer asks this at the point of drawing, whatever
 * path the thing came by, and the creator and the shop ask it before they
 * offer one.
 */
export function showsOn(characterId: CharacterId, slot: WearSlot): boolean {
  return !(slot === EYEWEAR_SLOT && getCharacter(characterId).ownEyewear);
}

/** The accessories this raccoon can actually be shown in. */
export function accessoriesFor(characterId: CharacterId): readonly LookChoice[] {
  return CREATE_ACCESSORIES.filter((look) => look.slot === null || showsOn(characterId, look.slot));
}

/**
 * A pick carried over to another raccoon, less what he cannot wear: switch
 * to the Boss in shades and the shades quietly come off, since he has his own.
 */
export function fitAccessories(
  characterId: CharacterId,
  ids: readonly string[],
): readonly string[] {
  const offered = accessoriesFor(characterId);
  return ids.filter((id) => offered.some((look) => look.id === id));
}

/** The option with this id, or the row's first tile when nothing matches. */
export function lookIn(row: readonly LookChoice[], id: string): LookChoice {
  const found = row.find((entry) => entry.id === id);
  if (found !== undefined) return found;
  const first = row[0];
  if (first === undefined) throw new Error('A look row is empty.');
  return first;
}
