/**
 * Work kit: the small pieces a job hands you for the length of a shift.
 *
 * Ruled on 14 December (`docs/DECISIONS.md`, "Cast costumes"): the approved
 * looks stay each character's own, a work costume is a second outfit worn
 * only on shift, and its small pieces — hard hat, hi-vis, apron, tabard,
 * lanyard, tool belt, white coat — are wearables on sockets. Barefoot stays
 * the default: safety boots are worn on the building site and nowhere else,
 * and the Night Nurse wears clogs on shift. The full costumes wait for the
 * founder's own art.
 *
 * **Kit is issued, not sold.** Nothing here is in the catalogue and nothing
 * here has a price: the site gives you a hat at the gate and takes it back
 * when you clock off. That is why these ids carry a `kit-` prefix and live
 * apart from `garments.ts`, whose test says every garment there is a thing
 * a shop sells. The shape of an entry is the same `GarmentDef`, so the scene
 * draws a hard hat by exactly the rule it draws a cap.
 *
 * The colours are `city/crowd.ts`'s `WORKWEAR` colours, so a raccoon in a
 * porter's tabard and the porter in the crowd are wearing one green, not
 * two that nearly match. No print, no badge, no insignia, no lettering: a
 * reflective band is a shape, and a staff card is a plain card.
 */

import { PALETTE, PROPS } from '../palette.js';
import { WORKWEAR, type WorkwearId } from '../city/crowd.js';
import type { GarmentDef } from '../garments.js';
import type { Outfit } from '../wearables.js';

/**
 * Which part of the body a piece is measured against and rides.
 *
 * - `head`: the crown, like any hat.
 * - `trunk`: the front and back of the chest, measured off the skin, so a
 *   tabard lies on a broad raccoon and a slim one alike.
 * - `waist`: the top of the hips, for a belt.
 * - `feet`: each foot on its own, so a boot steps with the foot inside it.
 */
export type KitRides = 'head' | 'trunk' | 'waist' | 'feet';

export interface WorkKitDef extends GarmentDef {
  readonly rides: KitRides;
}

/** A pale sole and a reflective grey: the two colours kit shares. */
const REFLECTIVE = PROPS.steel;
const SOLE = PROPS.rug;

/** Every piece of kit, issued at a door and handed back at the end of a shift. */
export const WORK_KIT: readonly WorkKitDef[] = [
  /* The site. A yellow hat for the crew, a white one for the foreman. */
  {
    itemId: 'kit-hard-hat',
    cut: 'hardHat',
    slot: 'head',
    colour: WORKWEAR['hi-vis'],
    trim: PROPS.charcoal,
    rides: 'head',
  },
  {
    itemId: 'kit-hard-hat-white',
    cut: 'hardHat',
    slot: 'head',
    colour: PALETTE.trimWhite,
    trim: PROPS.charcoal,
    rides: 'head',
  },
  {
    itemId: 'kit-hi-vis',
    cut: 'tabard',
    slot: 'body',
    colour: WORKWEAR['hi-vis'],
    trim: REFLECTIVE,
    rides: 'trunk',
  },
  {
    itemId: 'kit-tool-belt',
    cut: 'toolBelt',
    slot: 'legs',
    colour: PALETTE.woodWarm,
    trim: REFLECTIVE,
    rides: 'waist',
  },
  {
    itemId: 'kit-safety-boots',
    cut: 'boots',
    slot: 'feet',
    colour: PALETTE.woodWarm,
    trim: PROPS.charcoal,
    rides: 'feet',
  },
  /* The night rounds: the same tabard in the night vest's orange. */
  {
    itemId: 'kit-night-vest',
    cut: 'tabard',
    slot: 'body',
    colour: WORKWEAR['night-vest'],
    trim: REFLECTIVE,
    rides: 'trunk',
  },
  /* Behind a counter. */
  {
    itemId: 'kit-trade-apron',
    cut: 'apron',
    slot: 'body',
    colour: WORKWEAR['trade-apron'],
    trim: PALETTE.woodWarm,
    rides: 'trunk',
  },
  /* Porters and station staff. */
  {
    itemId: 'kit-porter-tabard',
    cut: 'tabard',
    slot: 'body',
    colour: WORKWEAR['porter-tabard'],
    trim: PROPS.linen,
    rides: 'trunk',
  },
  /* Service desks: the clerk, the usher, the hotel front desk. */
  {
    itemId: 'kit-service-coat',
    cut: 'whiteCoat',
    slot: 'body',
    colour: WORKWEAR['service-coat'],
    trim: PROPS.linen,
    rides: 'trunk',
  },
  /* The Mend: the pharmacist's and the doctor's coat. */
  {
    itemId: 'kit-white-coat',
    cut: 'whiteCoat',
    slot: 'body',
    colour: PALETTE.trimWhite,
    trim: PROPS.linenBlue,
    rides: 'trunk',
  },
  /* A staff card on a cord. A plain card: no name, no photo, no mark. */
  {
    itemId: 'kit-lanyard',
    cut: 'lanyard',
    slot: 'neck',
    colour: PROPS.linenDeep,
    trim: PALETTE.trimWhite,
    rides: 'trunk',
  },
  /* The Night Nurse's shift shoes. */
  {
    itemId: 'kit-clogs',
    cut: 'clogs',
    slot: 'feet',
    colour: PROPS.linenBlue,
    trim: SOLE,
    rides: 'feet',
  },
];

/** A piece of kit by id, or undefined for anything a shop sells. */
export function workKitFor(itemId: string): WorkKitDef | undefined {
  return WORK_KIT.find((entry) => entry.itemId === itemId);
}

/** Whether this id is issued kit rather than something a player owns. */
export function isWorkKit(itemId: string): boolean {
  return workKitFor(itemId) !== undefined;
}

/**
 * Who wears what on shift, beyond the crowd's five workwear colours.
 *
 * The building site and the Mend are the two places the ruling of
 * 14 December names; the rest are the crowd's own roles.
 */
export type CostumeId = WorkwearId | 'site-crew' | 'site-foreman' | 'mend-day' | 'mend-night';

/**
 * The work costumes, as outfits.
 *
 * An outfit is what is drawn **on top of** a character's own look for the
 * length of a shift. Nothing here replaces an approved model, and a slot a
 * costume leaves empty is the character's own.
 */
export const WORK_COSTUMES: Readonly<Record<CostumeId, Outfit>> = {
  'hi-vis': { head: 'kit-hard-hat', body: 'kit-hi-vis' },
  'trade-apron': { body: 'kit-trade-apron' },
  'service-coat': { body: 'kit-service-coat', neck: 'kit-lanyard' },
  'porter-tabard': { body: 'kit-porter-tabard', neck: 'kit-lanyard' },
  'night-vest': { body: 'kit-night-vest' },
  'site-crew': {
    head: 'kit-hard-hat',
    body: 'kit-hi-vis',
    legs: 'kit-tool-belt',
    feet: 'kit-safety-boots',
  },
  'site-foreman': {
    head: 'kit-hard-hat-white',
    body: 'kit-hi-vis',
    neck: 'kit-lanyard',
    feet: 'kit-safety-boots',
  },
  'mend-day': { body: 'kit-white-coat', neck: 'kit-lanyard' },
  'mend-night': { neck: 'kit-lanyard', feet: 'kit-clogs' },
};

/**
 * Whether an outfit may put boots on a raccoon.
 *
 * Barefoot is the default (decision of 10 December), and the ruling of
 * 14 December allows exactly two exceptions: safety boots on the building
 * site, and clogs for the Night Nurse on shift. This is the one place that
 * says so, and the test holds every costume to it.
 */
export const FOOTWEAR_ALLOWED: Readonly<Record<string, readonly CostumeId[]>> = {
  'kit-safety-boots': ['site-crew', 'site-foreman'],
  'kit-clogs': ['mend-night'],
};
